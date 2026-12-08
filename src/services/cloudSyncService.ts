/**
 * @file cloudSyncService.ts
 * @description Sincronización en la nube real con Firebase Authentication (Google) y
 * Cloud Firestore (`/users/{uid}` y `/bakerySaves/{uid}`) para Miga Mía.
 * - Exige conexión a internet activa (`navigator.onLine`) para leer o escribir progreso en la nube.
 * - Desactiva inicio de sesión externo dentro del portal CrazyGames (`AdManager.isCrazyGamesPortal()`).
 * - Preserva y migra progreso local existente hacia la nube en el primer inicio de sesión sin sobrescribir progreso superior.
 * - Optimiza cuota de Firestore con debounce (>= 4s), detección de escrituras sin cambios y mapas nativos (sin JSON.stringify).
 */

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type { BakerySaveData } from '../types/bakery';
import { AdManager } from './AdManager';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudSyncStatusSnapshot {
  state: CloudSyncState;
  isOnline: boolean;
  isSignedInCloud: boolean;
  lastSyncedAt: number | null;
  errorCode: string | null;
}

export interface CloudUserIdentity {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
}

export type CloudLoadResult =
  | { status: 'ok'; data: BakerySaveData | null; serverUpdatedAtMs: number | null }
  | { status: 'offline' }
  | { status: 'unauthenticated' }
  | { status: 'error'; message: string };

export type CloudSaveResult =
  | { status: 'ok'; skipped?: boolean }
  | { status: 'offline' }
  | { status: 'unauthenticated' }
  | { status: 'error'; message: string };

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const SAFE_COUNTRY_PATTERN = /^[a-zA-Z0-9_-]{2,16}$/;
const CLOUD_WRITE_DEBOUNCE_MS = 4500;
const CLOUD_NETWORK_TIMEOUT_MS = 8500;
const MAX_BAKERY_NAME_LEN = 64;
const MAX_DISPLAY_NAME_LEN = 80;
const MAX_EMAIL_LEN = 254;
const MAX_MONEY_VALUE = 1_000_000_000_000;
const MAX_XP_VALUE = 1_000_000_000_000;

function withNetworkTimeout<T>(promise: Promise<T>, label: string, timeoutMs = CLOUD_NETWORK_TIMEOUT_MS): Promise<T> {
  if (typeof window === 'undefined') return promise;
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`network_timeout_${label}`));
    }, timeoutMs);

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timerId);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timerId);
        reject(err);
      },
    );
  });
}
const MAX_TICKETS_VALUE = 1_000_000_000;
const MAX_LEVEL_VALUE = 10_000;

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function clampFinite(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeCountryCode(raw: unknown): string {
  const candidate = String(raw ?? 'mx')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  if (SAFE_COUNTRY_PATTERN.test(candidate)) return candidate;
  return 'mx';
}

function sanitizeBakeryName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, MAX_BAKERY_NAME_LEN);
}

/**
 * Convierte cualquier estructura de BakerySaveData en un mapa nativo seguro para Firestore
 * (elimina `undefined`, reemplaza NaN/Infinity y garantiza tipos JSON/Firestore nativos).
 */
function sanitizeForFirestore(value: unknown, depth = 0): unknown {
  if (depth > 12) return null;
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (let i = 0; i < value.length; i += 1) {
      const item = value[i];
      if (item !== undefined) {
        out.push(sanitizeForFirestore(item, depth + 1));
      }
    }
    return out;
  }
  if (typeof value === 'object') {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(src)) {
      const v = src[key];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      out[key] = sanitizeForFirestore(v, depth + 1);
    }
    return out;
  }
  return null;
}

function computeFastFingerprint(data: BakerySaveData): string {
  try {
    const str = JSON.stringify({ ...data, lastSavedAt: 0 });
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `${str.length}:${(h >>> 0).toString(16)}`;
  } catch {
    return `${Date.now()}`;
  }
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '').toLowerCase();
  const msg = String((err as { message?: unknown }).message || '').toLowerCase();
  return (
    code.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

function toCloudIdentity(fbUser: FirebaseUser | null): CloudUserIdentity | null {
  if (!fbUser || !fbUser.uid || !SAFE_ID_PATTERN.test(fbUser.uid)) return null;
  const email = (fbUser.email || '').trim().slice(0, MAX_EMAIL_LEN);
  const rawName = (fbUser.displayName || email.split('@')[0] || 'Panadero').trim();
  const displayName = (rawName || 'Panadero').slice(0, MAX_DISPLAY_NAME_LEN);
  return {
    uid: fbUser.uid,
    displayName,
    email,
    emailVerified: Boolean(fbUser.emailVerified),
  };
}

class CloudSyncController {
  private status: CloudSyncStatusSnapshot = {
    state: isNavigatorOnline() ? 'idle' : 'offline',
    isOnline: isNavigatorOnline(),
    isSignedInCloud: false,
    lastSyncedAt: null,
    errorCode: null,
  };
  private listeners = new Set<(snap: CloudSyncStatusSnapshot) => void>();
  private existingSaveDocUids = new Set<string>();
  private lastSyncedFingerprintByUid = new Map<string, string>();
  private pendingTimer: number | null = null;
  private pendingPayload: { uid: string; data: BakerySaveData } | null = null;
  private lastWriteStartedAt = 0;
  private activeWritePromise: Promise<CloudSaveResult> | null = null;
  private networkBound = false;

  constructor() {
    this.bindNetworkListeners();
  }

  private bindNetworkListeners(): void {
    if (this.networkBound || typeof window === 'undefined') return;
    this.networkBound = true;
    window.addEventListener('online', () => {
      this.updateStatus({
        isOnline: true,
        state: this.status.state === 'offline' ? 'idle' : this.status.state,
        errorCode: this.status.errorCode === 'offline' ? null : this.status.errorCode,
      });
      if (this.pendingPayload && this.isActiveFirebaseAccount(this.pendingPayload.uid)) {
        void this.flushPendingSave();
      }
    });
    window.addEventListener('offline', () => {
      this.updateStatus({
        isOnline: false,
        state: 'offline',
        errorCode: 'offline',
      });
    });
  }

  private updateStatus(patch: Partial<CloudSyncStatusSnapshot>): void {
    this.status = { ...this.status, ...patch };
    const snap = { ...this.status };
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // Ignore listener errors
      }
    });
  }

  public getStatus(): CloudSyncStatusSnapshot {
    return {
      ...this.status,
      isOnline: isNavigatorOnline(),
      isSignedInCloud: this.isFirebaseUserSignedIn(),
    };
  }

  public subscribeStatus(listener: (snap: CloudSyncStatusSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public isOnline(): boolean {
    return isNavigatorOnline();
  }

  public isExternalLoginDisabled(): boolean {
    return AdManager.isCrazyGamesPortal();
  }

  public getCurrentFirebaseIdentity(): CloudUserIdentity | null {
    if (this.isExternalLoginDisabled()) return null;
    return toCloudIdentity(auth.currentUser);
  }

  public isFirebaseUserSignedIn(): boolean {
    return Boolean(this.getCurrentFirebaseIdentity());
  }

  public isActiveFirebaseAccount(accountId: string | null | undefined): boolean {
    if (!accountId || this.isExternalLoginDisabled()) return false;
    const current = this.getCurrentFirebaseIdentity();
    return Boolean(current && current.uid === accountId);
  }

  public subscribeAuth(callback: (identity: CloudUserIdentity | null) => void): () => void {
    if (this.isExternalLoginDisabled()) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (fbUser) => {
      const identity = toCloudIdentity(fbUser);
      this.updateStatus({
        isSignedInCloud: Boolean(identity),
        state: !isNavigatorOnline()
          ? 'offline'
          : identity
            ? this.status.state
            : 'idle',
      });
      if (!identity) {
        this.clearPendingSave();
      }
      callback(identity);
    });
  }

  private async upsertUserProfile(identity: CloudUserIdentity): Promise<void> {
    if (!identity.emailVerified || !identity.email) return;
    if (!isNavigatorOnline()) return;
    const path = `users/${identity.uid}`;
    const userRef = doc(db, 'users', identity.uid);
    let exists = false;
    try {
      const existingSnap = await withNetworkTimeout(getDoc(userRef), 'profile_read');
      exists = existingSnap.exists();
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        handleFirestoreError(err, OperationType.GET, path);
      }
      throw err;
    }

    if (exists) {
      try {
        await withNetworkTimeout(
          updateDoc(userRef, {
            displayName: identity.displayName,
            email: identity.email,
            updatedAt: serverTimestamp(),
          }),
          'profile_update',
        );
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
        throw err;
      }
    } else {
      try {
        await withNetworkTimeout(
          setDoc(userRef, {
            uid: identity.uid,
            displayName: identity.displayName,
            email: identity.email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
          'profile_create',
        );
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
        throw err;
      }
    }
  }

  public async signInWithGoogle(): Promise<CloudUserIdentity> {
    if (this.isExternalLoginDisabled()) {
      throw new Error('crazygames_external_login_disabled');
    }
    if (!isNavigatorOnline()) {
      this.updateStatus({ isOnline: false, state: 'offline', errorCode: 'offline' });
      throw new Error('offline');
    }

    const cred = await signInWithPopup(auth, googleProvider);
    const identity = toCloudIdentity(cred.user);
    if (!identity) {
      throw new Error('invalid_firebase_user');
    }

    this.updateStatus({
      isOnline: true,
      isSignedInCloud: true,
      errorCode: null,
    });

    try {
      await this.upsertUserProfile(identity);
    } catch {
      // Non-fatal: save sync can still proceed once permissions/network allow
    }

    return identity;
  }

  public async signOutCloud(): Promise<void> {
    this.clearPendingSave();
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
    this.updateStatus({
      isSignedInCloud: false,
      state: isNavigatorOnline() ? 'idle' : 'offline',
      lastSyncedAt: null,
      errorCode: null,
    });
  }

  public async loadCloudSave(uid: string): Promise<CloudLoadResult> {
    if (this.isExternalLoginDisabled()) {
      return { status: 'unauthenticated' };
    }
    if (!isNavigatorOnline()) {
      this.updateStatus({ isOnline: false, state: 'offline', errorCode: 'offline' });
      return { status: 'offline' };
    }
    const current = this.getCurrentFirebaseIdentity();
    if (!current || current.uid !== uid || !SAFE_ID_PATTERN.test(uid)) {
      return { status: 'unauthenticated' };
    }

    this.updateStatus({ state: 'syncing', isOnline: true, errorCode: null });
    const path = `bakerySaves/${uid}`;
    try {
      const snap = await withNetworkTimeout(getDoc(doc(db, 'bakerySaves', uid)), 'save_read');
      if (!snap.exists()) {
        this.existingSaveDocUids.delete(uid);
        this.updateStatus({ state: 'synced', lastSyncedAt: Date.now(), errorCode: null });
        return { status: 'ok', data: null, serverUpdatedAtMs: null };
      }

      this.existingSaveDocUids.add(uid);
      const rawDoc = snap.data() as Record<string, unknown>;
      const saveState = rawDoc.saveState;
      const updatedAtRaw = rawDoc.updatedAt;
      const serverUpdatedAtMs =
        updatedAtRaw instanceof Timestamp
          ? updatedAtRaw.toMillis()
          : typeof rawDoc.clientSavedAt === 'number'
            ? rawDoc.clientSavedAt
            : null;

      if (!saveState || typeof saveState !== 'object' || Array.isArray(saveState)) {
        this.updateStatus({ state: 'synced', lastSyncedAt: Date.now(), errorCode: null });
        return { status: 'ok', data: null, serverUpdatedAtMs };
      }

      const hydrated = saveState as BakerySaveData;
      // Ensure top-level authoritative timestamp is reflected on lastSavedAt
      if (
        typeof serverUpdatedAtMs === 'number' &&
        Number.isFinite(serverUpdatedAtMs) &&
        serverUpdatedAtMs > (hydrated.lastSavedAt ?? 0)
      ) {
        hydrated.lastSavedAt = serverUpdatedAtMs;
      }

      this.lastSyncedFingerprintByUid.set(uid, computeFastFingerprint(hydrated));
      this.updateStatus({ state: 'synced', lastSyncedAt: Date.now(), errorCode: null });
      return { status: 'ok', data: hydrated, serverUpdatedAtMs };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        this.updateStatus({ state: 'error', errorCode: 'permission_denied' });
        handleFirestoreError(err, OperationType.GET, path);
      }
      const message = err instanceof Error ? err.message : String(err);
      const lowerMsg = message.toLowerCase();
      const offlineErr = lowerMsg.includes('offline') || lowerMsg.includes('network_timeout');
      this.updateStatus({
        state: offlineErr ? 'offline' : 'error',
        isOnline: lowerMsg.includes('offline') ? false : isNavigatorOnline(),
        errorCode: offlineErr ? 'offline' : 'load_failed',
      });
      return offlineErr ? { status: 'offline' } : { status: 'error', message };
    }
  }

  public async pushCloudSave(
    uid: string,
    saveData: BakerySaveData,
    options?: { force?: boolean },
  ): Promise<CloudSaveResult> {
    if (this.isExternalLoginDisabled()) {
      return { status: 'unauthenticated' };
    }
    if (!isNavigatorOnline()) {
      this.updateStatus({ isOnline: false, state: 'offline', errorCode: 'offline' });
      return { status: 'offline' };
    }
    const current = this.getCurrentFirebaseIdentity();
    if (!current || current.uid !== uid || !current.emailVerified || !SAFE_ID_PATTERN.test(uid)) {
      return { status: 'unauthenticated' };
    }

    const fingerprint = computeFastFingerprint(saveData);
    if (!options?.force && this.lastSyncedFingerprintByUid.get(uid) === fingerprint) {
      return { status: 'ok', skipped: true };
    }

    const sanitizedSaveState = sanitizeForFirestore(saveData) as Record<string, unknown>;
    if (!sanitizedSaveState || Object.keys(sanitizedSaveState).length === 0) {
      return { status: 'error', message: 'empty_save_state' };
    }

    const docPayload = {
      schemaVersion: Math.floor(clampFinite(saveData.version, 1, 100, 1)),
      money: clampFinite(saveData.money, 0, MAX_MONEY_VALUE, 0),
      level: Math.floor(clampFinite(saveData.level, 1, MAX_LEVEL_VALUE, 1)),
      xp: clampFinite(saveData.xp, 0, MAX_XP_VALUE, 0),
      goldenTickets: clampFinite(saveData.goldenTickets, 0, MAX_TICKETS_VALUE, 0),
      bakeryName: sanitizeBakeryName(saveData.bakeryName),
      currentCountryCode: sanitizeCountryCode(saveData.currentCountryCode),
      clientSavedAt: Math.floor(
        clampFinite(saveData.lastSavedAt || Date.now(), 0, Number.MAX_SAFE_INTEGER, Date.now()),
      ),
      saveState: sanitizedSaveState,
    };

    // Si ya hay una escritura en curso, encolar el snapshot más reciente sin empalmar peticiones
    if (this.activeWritePromise) {
      this.pendingPayload = { uid, data: saveData };
      return this.activeWritePromise;
    }

    this.lastWriteStartedAt = Date.now();
    this.updateStatus({ state: 'syncing', isOnline: true, errorCode: null });

    const path = `bakerySaves/${uid}`;
    const saveRef = doc(db, 'bakerySaves', uid);

    const runWrite = async (): Promise<CloudSaveResult> => {
      try {
        let docExists = this.existingSaveDocUids.has(uid);
        if (!docExists) {
          const checkSnap = await withNetworkTimeout(getDoc(saveRef), 'save_check');
          docExists = checkSnap.exists();
          if (docExists) {
            this.existingSaveDocUids.add(uid);
          }
        }

        if (docExists) {
          await withNetworkTimeout(
            updateDoc(saveRef, {
              ...docPayload,
              updatedAt: serverTimestamp(),
            }),
            'save_update',
          );
        } else {
          await withNetworkTimeout(
            setDoc(saveRef, {
              ownerId: uid,
              ...docPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
            'save_create',
          );
          this.existingSaveDocUids.add(uid);
        }

        this.lastSyncedFingerprintByUid.set(uid, fingerprint);
        this.updateStatus({ state: 'synced', lastSyncedAt: Date.now(), errorCode: null });
        return { status: 'ok' };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          this.updateStatus({ state: 'error', errorCode: 'permission_denied' });
          handleFirestoreError(
            err,
            this.existingSaveDocUids.has(uid) ? OperationType.UPDATE : OperationType.CREATE,
            path,
          );
        }
        const message = err instanceof Error ? err.message : String(err);
        const lowerMsg = message.toLowerCase();
        const offlineErr = lowerMsg.includes('offline') || lowerMsg.includes('network_timeout');
        this.updateStatus({
          state: offlineErr ? 'offline' : 'error',
          isOnline: lowerMsg.includes('offline') ? false : isNavigatorOnline(),
          errorCode: offlineErr ? 'offline' : 'save_failed',
        });
        return offlineErr ? { status: 'offline' } : { status: 'error', message };
      }
    };

    const promise = runWrite();
    this.activeWritePromise = promise;
    try {
      return await promise;
    } finally {
      if (this.activeWritePromise === promise) {
        this.activeWritePromise = null;
      }
      if (this.pendingPayload && isNavigatorOnline()) {
        void this.flushPendingSave();
      }
    }
  }

  public scheduleCloudSave(uid: string, saveData: BakerySaveData, immediate = false): void {
    if (!this.isActiveFirebaseAccount(uid)) return;
    if (!immediate) {
      const fp = computeFastFingerprint(saveData);
      if (this.lastSyncedFingerprintByUid.get(uid) === fp && !this.pendingPayload) {
        return;
      }
    }
    this.pendingPayload = { uid, data: saveData };

    if (!isNavigatorOnline()) {
      this.updateStatus({ isOnline: false, state: 'offline', errorCode: 'offline' });
      return;
    }

    if (immediate) {
      if (this.pendingTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
      }
      void this.flushPendingSave();
      return;
    }

    if (this.pendingTimer !== null) return;
    const elapsed = Date.now() - this.lastWriteStartedAt;
    const delay = Math.max(1200, CLOUD_WRITE_DEBOUNCE_MS - elapsed);

    if (typeof window !== 'undefined') {
      this.pendingTimer = window.setTimeout(() => {
        this.pendingTimer = null;
        void this.flushPendingSave();
      }, delay);
    }
  }

  public async flushPendingSave(): Promise<CloudSaveResult> {
    if (this.pendingTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    const payload = this.pendingPayload;
    if (!payload) return { status: 'ok', skipped: true };
    if (!this.isActiveFirebaseAccount(payload.uid)) {
      this.pendingPayload = null;
      return { status: 'unauthenticated' };
    }
    if (!isNavigatorOnline()) {
      this.updateStatus({ isOnline: false, state: 'offline', errorCode: 'offline' });
      return { status: 'offline' };
    }
    this.pendingPayload = null;
    return this.pushCloudSave(payload.uid, payload.data);
  }

  public clearPendingSave(): void {
    if (this.pendingTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.pendingPayload = null;
  }
}

export const cloudSyncService = new CloudSyncController();

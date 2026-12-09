/**
 * @file bakeryDirectoryService.ts
 * @description Servicio modular de identidad de panadería (`NombrePanadería#1234`),
 * verificación de unicidad, directorio público de búsqueda y lista de panaderías amigas
 * sincronizada con Cloud Firestore (`/bakeryProfiles/{uid}` y `/users/{uid}/friends/{friendId}`).
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export interface BakeryIdentityProfile {
  uid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  normalizedName: string;
  normalizedFullTag: string;
  cityCode: string;
  level: number;
  visibility: 'public';
  updatedAt: number;
}

export interface BakeryFriendContact {
  ownerId: string;
  friendUid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  addedAt: number;
}

export interface RegisterBakeryIdentityResult {
  ok: boolean;
  profile?: BakeryIdentityProfile;
  reason?: 'invalid_name' | 'invalid_tag' | 'tag_taken' | 'network_error';
  syncedToCloud: boolean;
}

export interface SearchBakeriesResult {
  ok: boolean;
  results: BakeryIdentityProfile[];
  source: 'firestore' | 'local_fallback';
  errorCode?: 'network_error' | 'unauthenticated';
}

const LOCAL_IDENTITY_STORAGE_PREFIX = 'migamia_bakery_identity_v1_';
const LOCAL_DIRECTORY_CACHE_KEY = 'migamia_bakery_directory_cache_v1';
const LOCAL_FRIENDS_STORAGE_PREFIX = 'migamia_bakery_friends_v1_';

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const TAG_CODE_PATTERN = /^\d{4}$/;
export const MIN_BAKERY_NAME_LENGTH = 2;
export const MAX_BAKERY_NAME_LENGTH = 24;
const NETWORK_TIMEOUT_MS = 8500;

/**
 * Semilla de panaderías de la comunidad disponibles como respaldo local
 * cuando el jugador prueba la búsqueda en modo invitado sin sesión activa.
 */
const COMMUNITY_SEED_PROFILES: ReadonlyArray<BakeryIdentityProfile> = [
  {
    uid: 'community_sol_1042',
    bakeryName: 'Horno del Sol',
    tagCode: '1042',
    fullTag: 'Horno del Sol#1042',
    normalizedName: 'horno del sol',
    normalizedFullTag: 'horno del sol#1042',
    cityCode: 'mx',
    level: 7,
    visibility: 'public',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_miga_2480',
    bakeryName: 'La Miga Dorada',
    tagCode: '2480',
    fullTag: 'La Miga Dorada#2480',
    normalizedName: 'la miga dorada',
    normalizedFullTag: 'la miga dorada#2480',
    cityCode: 'fr',
    level: 11,
    visibility: 'public',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_cafe_7715',
    bakeryName: 'Café & Canela',
    tagCode: '7715',
    fullTag: 'Café & Canela#7715',
    normalizedName: 'cafe & canela',
    normalizedFullTag: 'cafe & canela#7715',
    cityCode: 'co',
    level: 5,
    visibility: 'public',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_dulce_3391',
    bakeryName: 'Dulce Trigo',
    tagCode: '3391',
    fullTag: 'Dulce Trigo#3391',
    normalizedName: 'dulce trigo',
    normalizedFullTag: 'dulce trigo#3391',
    cityCode: 'es',
    level: 9,
    visibility: 'public',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_sakura_8804',
    bakeryName: 'Panadería Sakura',
    tagCode: '8804',
    fullTag: 'Panadería Sakura#8804',
    normalizedName: 'panaderia sakura',
    normalizedFullTag: 'panaderia sakura#8804',
    cityCode: 'jp',
    level: 14,
    visibility: 'public',
    updatedAt: 1733680000000,
  },
];

export function normalizeSearchText(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function cleanBakeryName(raw: string): string {
  return (raw || '').trim().replace(/\s+/g, ' ').slice(0, MAX_BAKERY_NAME_LENGTH);
}

export function isValidTagCode(code: string): boolean {
  return TAG_CODE_PATTERN.test((code || '').trim());
}

export function formatTagCodeInput(raw: string): string {
  return (raw || '').replace(/\D+/g, '').slice(0, 4);
}

export function generateRandomTagCode(): string {
  const num = Math.floor(Math.random() * 10000);
  return String(num).padStart(4, '0');
}

export function buildFullBakeryTag(bakeryName: string, tagCode: string): string {
  const cleanName = cleanBakeryName(bakeryName) || 'Miga Mía';
  const cleanTag = formatTagCodeInput(tagCode).padStart(4, '0');
  return `${cleanName}#${cleanTag}`;
}

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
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

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`firestore_timeout:${label}`));
    }, NETWORK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

function parseTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return Date.now();
}

function getActiveVerifiedFirebaseUid(): string | null {
  try {
    const currentUser = auth.currentUser;
    if (
      !currentUser ||
      !currentUser.uid ||
      !currentUser.emailVerified ||
      !SAFE_ID_PATTERN.test(currentUser.uid)
    ) {
      return null;
    }
    return currentUser.uid;
  } catch {
    return null;
  }
}

function readLocalDirectoryCache(): BakeryIdentityProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_DIRECTORY_CACHE_KEY);
    if (!raw) return [...COMMUNITY_SEED_PROFILES];
    const parsed = JSON.parse(raw) as BakeryIdentityProfile[];
    if (!Array.isArray(parsed)) return [...COMMUNITY_SEED_PROFILES];
    const byUid = new Map<string, BakeryIdentityProfile>();
    for (const seed of COMMUNITY_SEED_PROFILES) {
      byUid.set(seed.uid, seed);
    }
    for (const item of parsed) {
      if (item && typeof item.uid === 'string' && typeof item.fullTag === 'string') {
        byUid.set(item.uid, item);
      }
    }
    return Array.from(byUid.values());
  } catch {
    return [...COMMUNITY_SEED_PROFILES];
  }
}

function upsertLocalDirectoryCache(profile: BakeryIdentityProfile): void {
  try {
    const existing = readLocalDirectoryCache();
    const byUid = new Map<string, BakeryIdentityProfile>();
    for (const item of existing) {
      byUid.set(item.uid, item);
    }
    byUid.set(profile.uid, profile);
    localStorage.setItem(LOCAL_DIRECTORY_CACHE_KEY, JSON.stringify(Array.from(byUid.values())));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

function saveLocalIdentityProfile(accountId: string, profile: BakeryIdentityProfile): void {
  try {
    localStorage.setItem(`${LOCAL_IDENTITY_STORAGE_PREFIX}${accountId}`, JSON.stringify(profile));
    upsertLocalDirectoryCache(profile);
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

export function loadLocalIdentityProfile(accountId: string | null): BakeryIdentityProfile | null {
  if (!accountId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_IDENTITY_STORAGE_PREFIX}${accountId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BakeryIdentityProfile;
    if (
      !parsed ||
      typeof parsed.bakeryName !== 'string' ||
      !isValidTagCode(parsed.tagCode)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function readLocalFriends(accountId: string): BakeryFriendContact[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_FRIENDS_STORAGE_PREFIX}${accountId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BakeryFriendContact[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f) =>
        f &&
        typeof f.friendUid === 'string' &&
        typeof f.bakeryName === 'string' &&
        typeof f.tagCode === 'string',
    );
  } catch {
    return [];
  }
}

function writeLocalFriends(accountId: string, friends: BakeryFriendContact[]): void {
  try {
    localStorage.setItem(`${LOCAL_FRIENDS_STORAGE_PREFIX}${accountId}`, JSON.stringify(friends));
  } catch {
    // Ignorar errores de cuota
  }
}

function docToIdentityProfile(id: string, data: Record<string, unknown>): BakeryIdentityProfile | null {
  const uid = typeof data.uid === 'string' && data.uid ? data.uid : id;
  const bakeryName = typeof data.bakeryName === 'string' ? cleanBakeryName(data.bakeryName) : '';
  const tagCode = typeof data.tagCode === 'string' ? data.tagCode.trim() : '';
  if (!bakeryName || !isValidTagCode(tagCode)) return null;
  const fullTag =
    typeof data.fullTag === 'string' && data.fullTag.includes('#')
      ? data.fullTag
      : `${bakeryName}#${tagCode}`;
  const normalizedName =
    typeof data.normalizedName === 'string' && data.normalizedName
      ? data.normalizedName
      : normalizeSearchText(bakeryName);
  const normalizedFullTag =
    typeof data.normalizedFullTag === 'string' && data.normalizedFullTag
      ? data.normalizedFullTag
      : `${normalizedName}#${tagCode}`;
  const cityCode =
    typeof data.cityCode === 'string' && data.cityCode ? data.cityCode.toLowerCase() : 'mx';
  const level =
    typeof data.level === 'number' && Number.isFinite(data.level)
      ? Math.max(1, Math.floor(data.level))
      : 1;
  return {
    uid,
    bakeryName,
    tagCode,
    fullTag,
    normalizedName,
    normalizedFullTag,
    cityCode,
    level,
    visibility: 'public',
    updatedAt: parseTimestampMs(data.updatedAt),
  };
}

export const bakeryDirectoryService = {
  /**
   * Verifica si la combinación `NombrePanadería#1234` está disponible para este jugador.
   * Devuelve `true` si está libre o si ya pertenece al mismo `uid`.
   */
  async checkFullTagAvailability(
    bakeryName: string,
    tagCode: string,
    currentUid: string,
  ): Promise<{ available: boolean; source: 'firestore' | 'local' }> {
    const cleanedName = cleanBakeryName(bakeryName);
    const cleanedTag = formatTagCodeInput(tagCode);
    if (cleanedName.length < MIN_BAKERY_NAME_LENGTH || !isValidTagCode(cleanedTag)) {
      return { available: false, source: 'local' };
    }

    const normalizedName = normalizeSearchText(cleanedName);
    const normalizedFullTag = `${normalizedName}#${cleanedTag}`;

    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && isNavigatorOnline()) {
      const path = 'bakeryProfiles';
      try {
        const q = query(
          collection(db, 'bakeryProfiles'),
          where('visibility', '==', 'public'),
          where('normalizedFullTag', '==', normalizedFullTag),
          limit(5),
        );
        const snap = await withTimeout(getDocs(q), 'check_tag_availability');
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          if (docSnap.id !== fbUid && data.uid !== fbUid) {
            return { available: false, source: 'firestore' };
          }
        }
        return { available: true, source: 'firestore' };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Registrar contexto estructurado y continuar con verificación local
          }
        }
      }
    }

    const localProfiles = readLocalDirectoryCache();
    const conflict = localProfiles.some(
      (p) => p.normalizedFullTag === normalizedFullTag && p.uid !== currentUid && p.uid !== fbUid,
    );
    return { available: !conflict, source: 'local' };
  },

  /**
   * Registra o actualiza el perfil completo de la panadería (`bakeryName`, `tagCode`,
   * `fullTag: "${bakeryName}#${tagCode}"`, `uid`, `updatedAt`) en Firestore y caché local,
   * verificando disponibilidad previamente.
   */
  async registerOrUpdateBakeryProfile(params: {
    accountId: string;
    bakeryName: string;
    tagCode: string;
    cityCode?: string;
    level?: number;
  }): Promise<RegisterBakeryIdentityResult> {
    const cleanedName = cleanBakeryName(params.bakeryName);
    const cleanedTag = formatTagCodeInput(params.tagCode);

    if (
      cleanedName.length < MIN_BAKERY_NAME_LENGTH ||
      cleanedName.length > MAX_BAKERY_NAME_LENGTH
    ) {
      return { ok: false, reason: 'invalid_name', syncedToCloud: false };
    }
    if (!isValidTagCode(cleanedTag)) {
      return { ok: false, reason: 'invalid_tag', syncedToCloud: false };
    }

    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveUid = fbUid || params.accountId || 'guest';
    const availability = await this.checkFullTagAvailability(
      cleanedName,
      cleanedTag,
      effectiveUid,
    );
    if (!availability.available) {
      return { ok: false, reason: 'tag_taken', syncedToCloud: false };
    }

    const fullTag = `${cleanedName}#${cleanedTag}`;
    const normalizedName = normalizeSearchText(cleanedName);
    const normalizedFullTag = `${normalizedName}#${cleanedTag}`;
    const safeCity =
      (params.cityCode || 'mx')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 16) || 'mx';
    const safeLevel = Math.max(1, Math.min(10000, Math.floor(params.level || 1)));

    const profile: BakeryIdentityProfile = {
      uid: effectiveUid,
      bakeryName: cleanedName,
      tagCode: cleanedTag,
      fullTag,
      normalizedName,
      normalizedFullTag,
      cityCode: safeCity,
      level: safeLevel,
      visibility: 'public',
      updatedAt: Date.now(),
    };

    saveLocalIdentityProfile(params.accountId || 'guest', profile);
    if (fbUid && fbUid !== params.accountId) {
      saveLocalIdentityProfile(fbUid, profile);
    }

    if (fbUid && isNavigatorOnline()) {
      const path = `bakeryProfiles/${fbUid}`;
      const profileRef = doc(db, 'bakeryProfiles', fbUid);
      try {
        const existingSnap = await withTimeout(getDoc(profileRef), 'profile_get');
        const payload = {
          uid: fbUid,
          bakeryName: cleanedName,
          tagCode: cleanedTag,
          fullTag,
          normalizedName,
          normalizedFullTag,
          cityCode: safeCity,
          level: safeLevel,
          visibility: 'public' as const,
        };

        if (existingSnap.exists()) {
          await withTimeout(
            updateDoc(profileRef, {
              ...payload,
              updatedAt: serverTimestamp(),
            }),
            'profile_update',
          );
        } else {
          await withTimeout(
            setDoc(profileRef, {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
            'profile_create',
          );
        }
        return { ok: true, profile, syncedToCloud: true };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.WRITE, path);
          } catch {
            // Continuar reportando estado local/red
          }
        }
        return { ok: true, profile, syncedToCloud: false };
      }
    }

    return { ok: true, profile, syncedToCloud: false };
  },

  /**
   * Busca panaderías de otros jugadores por:
   * - Nombre de panadería (ej. `Horno del Sol` o `Miga`)
   * - Código de 4 dígitos (ej. `#1234` o `1234`)
   * - Formato completo `NombrePanadería#1234`
   */
  async searchBakeries(
    rawQuery: string,
    excludeUid?: string | null,
  ): Promise<SearchBakeriesResult> {
    const trimmed = (rawQuery || '').trim();
    const fbUid = getActiveVerifiedFirebaseUid();
    const selfUids = new Set<string>();
    if (excludeUid) selfUids.add(excludeUid);
    if (fbUid) selfUids.add(fbUid);

    // Parsear el formato de búsqueda:
    // 1) "#1234" o "1234" -> búsqueda por tagCode
    // 2) "Nombre#1234" -> búsqueda por fullTag (o nombre + tagCode)
    // 3) "Nombre" -> búsqueda por nombre
    let mode: 'recent' | 'tag_only' | 'full_tag' | 'name' = 'recent';
    let targetTag = '';
    let targetNormalizedName = '';
    let targetNormalizedFullTag = '';

    if (!trimmed) {
      mode = 'recent';
    } else if (/^#?\d{4}$/.test(trimmed)) {
      mode = 'tag_only';
      targetTag = trimmed.replace('#', '');
    } else if (trimmed.includes('#')) {
      const hashIdx = trimmed.lastIndexOf('#');
      const namePart = trimmed.slice(0, hashIdx).trim();
      const tagPart = trimmed.slice(hashIdx + 1).trim();
      if (!namePart && /^\d{4}$/.test(tagPart)) {
        mode = 'tag_only';
        targetTag = tagPart;
      } else if (namePart && /^\d{4}$/.test(tagPart)) {
        mode = 'full_tag';
        targetTag = tagPart;
        targetNormalizedName = normalizeSearchText(namePart);
        targetNormalizedFullTag = `${targetNormalizedName}#${targetTag}`;
      } else {
        mode = 'name';
        targetNormalizedName = normalizeSearchText(namePart || trimmed.replace('#', ' '));
      }
    } else {
      mode = 'name';
      targetNormalizedName = normalizeSearchText(trimmed);
    }

    const filterLocalMatches = (pool: BakeryIdentityProfile[]): BakeryIdentityProfile[] => {
      return pool
        .filter((p) => !selfUids.has(p.uid))
        .filter((p) => {
          if (mode === 'recent') return true;
          if (mode === 'tag_only') return p.tagCode === targetTag;
          if (mode === 'full_tag') {
            return (
              p.normalizedFullTag === targetNormalizedFullTag ||
              (p.tagCode === targetTag && p.normalizedName.includes(targetNormalizedName))
            );
          }
          return (
            p.normalizedName.includes(targetNormalizedName) ||
            p.normalizedFullTag.includes(targetNormalizedName) ||
            p.tagCode.includes(trimmed)
          );
        })
        .slice(0, 20);
    };

    if (!isNavigatorOnline()) {
      return {
        ok: false,
        results: filterLocalMatches(readLocalDirectoryCache()),
        source: 'local_fallback',
        errorCode: 'network_error',
      };
    }

    if (fbUid) {
      const path = 'bakeryProfiles';
      try {
        const colRef = collection(db, 'bakeryProfiles');
        const foundById = new Map<string, BakeryIdentityProfile>();

        const collectSnap = (snap: Awaited<ReturnType<typeof getDocs>>) => {
          for (const docSnap of snap.docs) {
            const parsed = docToIdentityProfile(
              docSnap.id,
              docSnap.data() as Record<string, unknown>,
            );
            if (parsed && !selfUids.has(parsed.uid)) {
              foundById.set(parsed.uid, parsed);
              upsertLocalDirectoryCache(parsed);
            }
          }
        };

        if (mode === 'tag_only') {
          const qTag = query(
            colRef,
            where('visibility', '==', 'public'),
            where('tagCode', '==', targetTag),
            limit(20),
          );
          collectSnap(await withTimeout(getDocs(qTag), 'search_tag'));
        } else if (mode === 'full_tag') {
          const qFull = query(
            colRef,
            where('visibility', '==', 'public'),
            where('normalizedFullTag', '==', targetNormalizedFullTag),
            limit(10),
          );
          const qTagFallback = query(
            colRef,
            where('visibility', '==', 'public'),
            where('tagCode', '==', targetTag),
            limit(20),
          );
          const [snapFull, snapTag] = await Promise.all([
            withTimeout(getDocs(qFull), 'search_full_tag'),
            withTimeout(getDocs(qTagFallback), 'search_tag_fallback'),
          ]);
          collectSnap(snapFull);
          for (const docSnap of snapTag.docs) {
            const parsed = docToIdentityProfile(
              docSnap.id,
              docSnap.data() as Record<string, unknown>,
            );
            if (
              parsed &&
              !selfUids.has(parsed.uid) &&
              parsed.normalizedName.includes(targetNormalizedName)
            ) {
              foundById.set(parsed.uid, parsed);
              upsertLocalDirectoryCache(parsed);
            }
          }
        } else if (mode === 'name') {
          const qExactName = query(
            colRef,
            where('visibility', '==', 'public'),
            where('normalizedName', '==', targetNormalizedName),
            limit(20),
          );
          const qDirectoryBatch = query(
            colRef,
            where('visibility', '==', 'public'),
            limit(25),
          );
          const [snapExact, snapBatch] = await Promise.all([
            withTimeout(getDocs(qExactName), 'search_exact_name'),
            withTimeout(getDocs(qDirectoryBatch), 'search_directory_batch'),
          ]);
          collectSnap(snapExact);
          for (const docSnap of snapBatch.docs) {
            const parsed = docToIdentityProfile(
              docSnap.id,
              docSnap.data() as Record<string, unknown>,
            );
            if (
              parsed &&
              !selfUids.has(parsed.uid) &&
              (parsed.normalizedName.includes(targetNormalizedName) ||
                parsed.normalizedFullTag.includes(targetNormalizedName))
            ) {
              foundById.set(parsed.uid, parsed);
              upsertLocalDirectoryCache(parsed);
            }
          }
        } else {
          const qRecent = query(colRef, where('visibility', '==', 'public'), limit(20));
          collectSnap(await withTimeout(getDocs(qRecent), 'search_recent'));
        }

        // Incluir también panaderías semilla de la comunidad si coinciden con la búsqueda
        for (const seedMatch of filterLocalMatches([...COMMUNITY_SEED_PROFILES])) {
          if (!foundById.has(seedMatch.uid)) {
            foundById.set(seedMatch.uid, seedMatch);
          }
        }

        return {
          ok: true,
          results: Array.from(foundById.values()).slice(0, 20),
          source: 'firestore',
        };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Continuar para informar error amigable en la UI
          }
        }
        return {
          ok: false,
          results: filterLocalMatches(readLocalDirectoryCache()),
          source: 'local_fallback',
          errorCode: 'network_error',
        };
      }
    }

    return {
      ok: true,
      results: filterLocalMatches(readLocalDirectoryCache()),
      source: 'local_fallback',
    };
  },

  /**
   * Obtiene la lista de amigos/contactos del jugador desde Firestore (o respaldo local).
   */
  async listFriends(accountId: string | null): Promise<{
    ok: boolean;
    friends: BakeryFriendContact[];
    errorCode?: 'network_error';
  }> {
    const safeAccount = accountId || 'guest';
    const fbUid = getActiveVerifiedFirebaseUid();
    const localList = readLocalFriends(fbUid || safeAccount);

    if (fbUid && isNavigatorOnline()) {
      const path = `users/${fbUid}/friends`;
      try {
        const q = query(
          collection(db, 'users', fbUid, 'friends'),
          where('ownerId', '==', fbUid),
          limit(50),
        );
        const snap = await withTimeout(getDocs(q), 'list_friends');
        const byFriendUid = new Map<string, BakeryFriendContact>();
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const friendUid =
            typeof data.friendUid === 'string' && data.friendUid ? data.friendUid : docSnap.id;
          const bakeryName =
            typeof data.bakeryName === 'string' ? cleanBakeryName(data.bakeryName) : 'Panadería';
          const tagCode =
            typeof data.tagCode === 'string' && isValidTagCode(data.tagCode)
              ? data.tagCode
              : '0000';
          const fullTag =
            typeof data.fullTag === 'string' && data.fullTag.includes('#')
              ? data.fullTag
              : `${bakeryName}#${tagCode}`;
          const cityCode =
            typeof data.cityCode === 'string' && data.cityCode ? data.cityCode : 'mx';
          const level =
            typeof data.level === 'number' && Number.isFinite(data.level)
              ? Math.max(1, Math.floor(data.level))
              : 1;
          byFriendUid.set(friendUid, {
            ownerId: fbUid,
            friendUid,
            bakeryName,
            tagCode,
            fullTag,
            cityCode,
            level,
            addedAt: parseTimestampMs(data.addedAt),
          });
        }
        const merged = Array.from(byFriendUid.values()).sort((a, b) => b.addedAt - a.addedAt);
        writeLocalFriends(fbUid, merged);
        return { ok: true, friends: merged };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Continuar con respaldo local
          }
        }
        return { ok: false, friends: localList, errorCode: 'network_error' };
      }
    }

    return { ok: true, friends: localList };
  },

  /**
   * Agrega una panadería a la lista de amigos/contactos en Firestore (`/users/{uid}/friends/{friendUid}`).
   */
  async addFriend(
    accountId: string | null,
    target: BakeryIdentityProfile,
  ): Promise<{
    ok: boolean;
    status: 'added' | 'already_added' | 'network_error' | 'invalid_target';
    contact?: BakeryFriendContact;
  }> {
    if (
      !target ||
      !target.uid ||
      !SAFE_ID_PATTERN.test(target.uid) ||
      !isValidTagCode(target.tagCode)
    ) {
      return { ok: false, status: 'invalid_target' };
    }

    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveOwnerId = fbUid || accountId || 'guest';
    if (target.uid === effectiveOwnerId) {
      return { ok: false, status: 'invalid_target' };
    }

    const existingLocal = readLocalFriends(effectiveOwnerId);
    if (
      existingLocal.some(
        (f) => f.friendUid === target.uid || f.fullTag.toLowerCase() === target.fullTag.toLowerCase(),
      )
    ) {
      return { ok: true, status: 'already_added' };
    }

    const cleanedName = cleanBakeryName(target.bakeryName) || 'Panadería';
    const cleanedTag = target.tagCode.trim();
    const fullTag = `${cleanedName}#${cleanedTag}`;
    const safeCity =
      (target.cityCode || 'mx')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 16) || 'mx';
    const safeLevel = Math.max(1, Math.min(10000, Math.floor(target.level || 1)));

    const newContact: BakeryFriendContact = {
      ownerId: effectiveOwnerId,
      friendUid: target.uid,
      bakeryName: cleanedName,
      tagCode: cleanedTag,
      fullTag,
      cityCode: safeCity,
      level: safeLevel,
      addedAt: Date.now(),
    };

    if (fbUid) {
      if (!isNavigatorOnline()) {
        return { ok: false, status: 'network_error' };
      }
      const path = `users/${fbUid}/friends/${target.uid}`;
      const friendRef = doc(db, 'users', fbUid, 'friends', target.uid);
      try {
        const snap = await withTimeout(getDoc(friendRef), 'check_friend');
        if (snap.exists()) {
          const updatedList = [
            newContact,
            ...existingLocal.filter((f) => f.friendUid !== target.uid),
          ];
          writeLocalFriends(effectiveOwnerId, updatedList);
          return { ok: true, status: 'already_added', contact: newContact };
        }

        await withTimeout(
          setDoc(friendRef, {
            ownerId: fbUid,
            friendUid: target.uid,
            bakeryName: cleanedName,
            tagCode: cleanedTag,
            fullTag,
            cityCode: safeCity,
            level: safeLevel,
            addedAt: serverTimestamp(),
          }),
          'add_friend',
        );
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.CREATE, path);
          } catch {
            // Continuar para informar error en UI
          }
        }
        return { ok: false, status: 'network_error' };
      }
    }

    const updatedLocal = [newContact, ...existingLocal];
    writeLocalFriends(effectiveOwnerId, updatedLocal);
    return { ok: true, status: 'added', contact: newContact };
  },

  /**
   * Elimina una panadería de la lista de contactos del jugador.
   */
  async removeFriend(
    accountId: string | null,
    friendUid: string,
  ): Promise<{ ok: boolean; errorCode?: 'network_error' }> {
    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveOwnerId = fbUid || accountId || 'guest';

    if (fbUid) {
      if (!isNavigatorOnline()) {
        return { ok: false, errorCode: 'network_error' };
      }
      const path = `users/${fbUid}/friends/${friendUid}`;
      try {
        await withTimeout(deleteDoc(doc(db, 'users', fbUid, 'friends', friendUid)), 'remove_friend');
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.DELETE, path);
          } catch {
            // Continuar
          }
        }
        return { ok: false, errorCode: 'network_error' };
      }
    }

    const nextLocal = readLocalFriends(effectiveOwnerId).filter((f) => f.friendUid !== friendUid);
    writeLocalFriends(effectiveOwnerId, nextLocal);
    return { ok: true };
  },
};

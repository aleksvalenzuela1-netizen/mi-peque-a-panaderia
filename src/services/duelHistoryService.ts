/**
 * @file duelHistoryService.ts
 * @description Historial de Duelos (Match History estilo LoL) sincronizado en Cloud Firestore
 * (`/bakeryProfiles/{uid}/duelHistory/{matchId}`) con respaldo local automático.
 * Permite consultar las últimas partidas en el modal de perfil de cualquier jugador y lanzar revanchas.
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BakeryAvatarPreset,
  deriveDefaultAvatarPreset,
  isValidAvatarPreset,
  sanitizeAvatarUrl,
} from './playerProfileService';

export interface DuelHistoryEntry {
  matchId: string;
  ownerUid: string;
  rivalUid: string;
  rivalBakeryName: string;
  rivalTagCode: string;
  rivalFullTag: string;
  rivalAvatarUrl: string;
  rivalAvatarPreset: BakeryAvatarPreset;
  rivalIsRealPlayer: boolean;
  outcome: 'win' | 'loss';
  playerScore: number;
  rivalScore: number;
  minigamesWon: number;
  minigamesTotal: number;
  accuracyPct: number;
  lpDelta: number;
  cityCode: string;
  playedAtMs: number;
}

export interface RecordDuelHistoryInput {
  rivalUid: string;
  rivalBakeryName: string;
  rivalTagCode: string;
  rivalFullTag: string;
  rivalAvatarUrl?: string;
  rivalAvatarPreset?: BakeryAvatarPreset;
  rivalIsRealPlayer: boolean;
  outcome: 'win' | 'loss';
  playerScore: number;
  rivalScore: number;
  minigamesWon: number;
  minigamesTotal: number;
  accuracyPct: number;
  lpDelta: number;
  cityCode: string;
}

const LOCAL_HISTORY_PREFIX = 'migamia_duel_history_v1_';
const MAX_LOCAL_ENTRIES = 20;
const CLOUD_QUERY_LIMIT = 15;
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function getActiveVerifiedFirebaseUid(): string | null {
  try {
    const user = auth.currentUser;
    if (
      !user ||
      !user.uid ||
      !user.emailVerified ||
      !SAFE_ID_PATTERN.test(user.uid)
    ) {
      return null;
    }
    return user.uid;
  } catch {
    return null;
  }
}

function getActiveSignedInFirebaseUid(): string | null {
  try {
    const user = auth.currentUser;
    if (!user || !user.uid || !SAFE_ID_PATTERN.test(user.uid)) {
      return null;
    }
    return user.uid;
  } catch {
    return null;
  }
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

function sanitizeTagCode(raw: string): string {
  const digits = (raw || '').replace(/\D+/g, '').slice(0, 4);
  return digits.length === 4 ? digits : '0000';
}

function sanitizeCityCode(raw: string): string {
  const clean = (raw || 'mx').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
  return clean.length >= 2 ? clean : 'mx';
}

function sanitizeUidField(raw: string): string {
  const clean = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return clean || 'rival_chef';
}

function sanitizeHistoryEntry(
  raw: Record<string, unknown>,
  fallbackId: string,
  fallbackOwnerUid: string,
): DuelHistoryEntry | null {
  const matchId =
    typeof raw.matchId === 'string' && SAFE_ID_PATTERN.test(raw.matchId)
      ? raw.matchId
      : fallbackId;
  if (!SAFE_ID_PATTERN.test(matchId)) return null;

  const ownerUid =
    typeof raw.ownerUid === 'string' && SAFE_ID_PATTERN.test(raw.ownerUid)
      ? raw.ownerUid
      : fallbackOwnerUid;

  const rivalBakeryName =
    String(raw.rivalBakeryName || 'Panadería Rival').trim().slice(0, 64) || 'Panadería Rival';
  const rivalTagCode = sanitizeTagCode(String(raw.rivalTagCode || '0000'));
  const rivalFullTag = (
    String(raw.rivalFullTag || `${rivalBakeryName}#${rivalTagCode}`).trim() ||
    `${rivalBakeryName}#${rivalTagCode}`
  ).slice(0, 70);
  const rivalUid = sanitizeUidField(String(raw.rivalUid || 'rival_chef'));
  const rivalAvatarUrl = sanitizeAvatarUrl(raw.rivalAvatarUrl);
  const rivalAvatarPreset: BakeryAvatarPreset = isValidAvatarPreset(raw.rivalAvatarPreset)
    ? raw.rivalAvatarPreset
    : deriveDefaultAvatarPreset(rivalFullTag);

  const parseMs = (val: unknown): number => {
    if (val instanceof Timestamp) return val.toMillis();
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) return Math.floor(val);
    return Date.now();
  };

  const minigamesTotal = Math.max(1, Math.min(10, Math.floor(Number(raw.minigamesTotal ?? 10))));
  const minigamesWon = Math.max(
    0,
    Math.min(minigamesTotal, Math.floor(Number(raw.minigamesWon ?? 0))),
  );

  return {
    matchId,
    ownerUid,
    rivalUid,
    rivalBakeryName,
    rivalTagCode,
    rivalFullTag,
    rivalAvatarUrl,
    rivalAvatarPreset,
    rivalIsRealPlayer: Boolean(raw.rivalIsRealPlayer),
    outcome: raw.outcome === 'win' ? 'win' : 'loss',
    playerScore: Math.max(0, Math.min(50000, Math.floor(Number(raw.playerScore ?? 0)))),
    rivalScore: Math.max(0, Math.min(50000, Math.floor(Number(raw.rivalScore ?? 0)))),
    minigamesWon,
    minigamesTotal,
    accuracyPct: Math.max(0, Math.min(100, Math.round(Number(raw.accuracyPct ?? 0)))),
    lpDelta: Math.max(-100, Math.min(100, Math.round(Number(raw.lpDelta ?? 0)))),
    cityCode: sanitizeCityCode(String(raw.cityCode || 'mx')),
    playedAtMs: parseMs(raw.playedAtMs ?? raw.createdAt),
  };
}

export function loadLocalDuelHistory(uidOrAccountId: string | null): DuelHistoryEntry[] {
  const key = `${LOCAL_HISTORY_PREFIX}${uidOrAccountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: DuelHistoryEntry[] = [];
    for (const item of parsed) {
      if (item && typeof item === 'object') {
        const clean = sanitizeHistoryEntry(
          item as Record<string, unknown>,
          String((item as Record<string, unknown>).matchId || ''),
          uidOrAccountId || 'guest',
        );
        if (clean) list.push(clean);
      }
    }
    return list.sort((a, b) => b.playedAtMs - a.playedAtMs).slice(0, MAX_LOCAL_ENTRIES);
  } catch {
    return [];
  }
}

function saveLocalDuelHistory(uidOrAccountId: string | null, entries: DuelHistoryEntry[]): void {
  const key = `${LOCAL_HISTORY_PREFIX}${uidOrAccountId || 'guest'}`;
  try {
    const sorted = [...entries]
      .sort((a, b) => b.playedAtMs - a.playedAtMs)
      .slice(0, MAX_LOCAL_ENTRIES);
    localStorage.setItem(key, JSON.stringify(sorted));
  } catch {
    // Ignorar cuota local
  }
}

function mergeHistoryLists(
  a: DuelHistoryEntry[],
  b: DuelHistoryEntry[],
): DuelHistoryEntry[] {
  const byId = new Map<string, DuelHistoryEntry>();
  for (const item of [...a, ...b]) {
    if (!byId.has(item.matchId)) {
      byId.set(item.matchId, item);
    }
  }
  return Array.from(byId.values())
    .sort((x, y) => y.playedAtMs - x.playedAtMs)
    .slice(0, MAX_LOCAL_ENTRIES);
}

export const duelHistoryService = {
  /**
   * Guarda un registro resumido del duelo en respaldo local y en Firestore
   * (`/bakeryProfiles/{uid}/duelHistory/{matchId}`) para consultarlo en el perfil.
   */
  async recordMatchHistory(
    accountId: string | null,
    input: RecordDuelHistoryInput,
  ): Promise<{ entry: DuelHistoryEntry; syncedToCloud: boolean }> {
    const fbUid = getActiveVerifiedFirebaseUid();
    const ownerUid = fbUid || (accountId && SAFE_ID_PATTERN.test(accountId) ? accountId : 'guest');
    const nowMs = Date.now();
    const matchId = `mh_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;

    const cleanName = (input.rivalBakeryName || 'Panadería Rival').trim().slice(0, 64) || 'Panadería Rival';
    const cleanTag = sanitizeTagCode(input.rivalTagCode);
    const cleanFullTag = (input.rivalFullTag || `${cleanName}#${cleanTag}`).trim().slice(0, 70);
    const cleanAvatarUrl = sanitizeAvatarUrl(input.rivalAvatarUrl);
    const cleanAvatarPreset: BakeryAvatarPreset = isValidAvatarPreset(input.rivalAvatarPreset)
      ? input.rivalAvatarPreset
      : deriveDefaultAvatarPreset(cleanFullTag);
    const totalGames = Math.max(1, Math.min(10, Math.floor(input.minigamesTotal || 10)));
    const wonGames = Math.max(0, Math.min(totalGames, Math.floor(input.minigamesWon || 0)));

    const entry: DuelHistoryEntry = {
      matchId,
      ownerUid,
      rivalUid: sanitizeUidField(input.rivalUid),
      rivalBakeryName: cleanName,
      rivalTagCode: cleanTag,
      rivalFullTag: cleanFullTag,
      rivalAvatarUrl: cleanAvatarUrl,
      rivalAvatarPreset: cleanAvatarPreset,
      rivalIsRealPlayer: Boolean(input.rivalIsRealPlayer),
      outcome: input.outcome === 'win' ? 'win' : 'loss',
      playerScore: Math.max(0, Math.min(50000, Math.floor(input.playerScore || 0))),
      rivalScore: Math.max(0, Math.min(50000, Math.floor(input.rivalScore || 0))),
      minigamesWon: wonGames,
      minigamesTotal: totalGames,
      accuracyPct: Math.max(0, Math.min(100, Math.round(input.accuracyPct || 0))),
      lpDelta: Math.max(-100, Math.min(100, Math.round(input.lpDelta || 0))),
      cityCode: sanitizeCityCode(input.cityCode),
      playedAtMs: nowMs,
    };

    const nextLocal = mergeHistoryLists([entry], loadLocalDuelHistory(accountId));
    saveLocalDuelHistory(accountId, nextLocal);
    if (fbUid && fbUid !== accountId) {
      saveLocalDuelHistory(fbUid, mergeHistoryLists([entry], loadLocalDuelHistory(fbUid)));
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { entry, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}/duelHistory/${matchId}`;
    try {
      await setDoc(doc(db, 'bakeryProfiles', fbUid, 'duelHistory', matchId), {
        matchId: entry.matchId,
        ownerUid: fbUid,
        rivalUid: entry.rivalUid,
        rivalBakeryName: entry.rivalBakeryName,
        rivalTagCode: entry.rivalTagCode,
        rivalFullTag: entry.rivalFullTag,
        rivalAvatarUrl: entry.rivalAvatarUrl,
        rivalAvatarPreset: entry.rivalAvatarPreset,
        rivalIsRealPlayer: entry.rivalIsRealPlayer,
        outcome: entry.outcome,
        playerScore: entry.playerScore,
        rivalScore: entry.rivalScore,
        minigamesWon: entry.minigamesWon,
        minigamesTotal: entry.minigamesTotal,
        accuracyPct: entry.accuracyPct,
        lpDelta: entry.lpDelta,
        cityCode: entry.cityCode,
        playedAtMs: entry.playedAtMs,
        createdAt: serverTimestamp(),
      });
      return { entry, syncedToCloud: true };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Respaldo local ya guardado
        }
      }
      return { entry, syncedToCloud: false };
    }
  },

  /**
   * Obtiene el historial de los últimos duelos de cualquier jugador desde Firestore
   * (`/bakeryProfiles/{targetUid}/duelHistory`), combinando con caché local cuando es tu propio perfil.
   */
  async loadPlayerMatchHistory(
    targetUid: string,
    options?: { isSelf?: boolean; accountId?: string | null },
  ): Promise<DuelHistoryEntry[]> {
    const isSelf = Boolean(options?.isSelf);
    const localSelf = isSelf
      ? mergeHistoryLists(
          loadLocalDuelHistory(options?.accountId ?? null),
          loadLocalDuelHistory(targetUid),
        )
      : [];

    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(targetUid)) {
      return localSelf;
    }

    const colPath = `bakeryProfiles/${targetUid}/duelHistory`;
    try {
      const qHist = query(
        collection(db, 'bakeryProfiles', targetUid, 'duelHistory'),
        orderBy('playedAtMs', 'desc'),
        limit(CLOUD_QUERY_LIMIT),
      );
      const snap = await getDocs(qHist);
      const cloudEntries: DuelHistoryEntry[] = [];
      for (const docSnap of snap.docs) {
        const parsed = sanitizeHistoryEntry(
          docSnap.data() as Record<string, unknown>,
          docSnap.id,
          targetUid,
        );
        if (parsed) cloudEntries.push(parsed);
      }

      if (isSelf) {
        const merged = mergeHistoryLists(cloudEntries, localSelf);
        saveLocalDuelHistory(options?.accountId ?? targetUid, merged);
        return merged;
      }
      return cloudEntries;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, colPath);
        } catch {
          // Fallback local
        }
      }
      return localSelf;
    }
  },
};

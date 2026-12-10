/**
 * @file multiplayerDuelService.ts
 * @description Servicio multijugador en tiempo real sobre Cloud Firestore (`onSnapshot`) para:
 * 1) Presencia en vivo (`En línea`, `En sala`, `En duelo`, `Desconectado`) en `/bakeryProfiles/{uid}`.
 * 2) Amistades bidireccionales en tiempo real (`/friendships/{friendshipId}`).
 * 3) Invitaciones de duelo bidireccionales y salas sincronizadas estilo Lobby competitivo (`/duelRooms/{roomId}`).
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BakeryAvatarPreset,
  deriveDefaultAvatarPreset,
  isValidAvatarPreset,
  sanitizeAvatarUrl,
} from './playerProfileService';
import {
  BakeryRankDivision,
  BakeryRankTier,
  DEFAULT_RANKED_STATS,
  deriveRivalRankedStats,
  PlayerRankedStats,
  previewMatchLpStake,
  sanitizeRankedStats,
} from './rankedEloService';

export type BakeryPresenceStatus = 'online' | 'in_lobby' | 'in_duel' | 'offline';

export type DuelLobbyModeId = 'precision_rush' | 'artisan_combo' | 'grand_bakeoff';

export type DuelRoomStatus =
  | 'invited'
  | 'lobby'
  | 'countdown'
  | 'active'
  | 'finished'
  | 'cancelled';

export interface DuelModeDefinition {
  id: DuelLobbyModeId;
  titleEs: string;
  titleEn: string;
  recipeRuleEs: string;
  recipeRuleEn: string;
  durationSec: number;
}

export const DUEL_MODES_CATALOG: Record<DuelLobbyModeId, DuelModeDefinition> = {
  precision_rush: {
    id: 'precision_rush',
    titleEs: 'Maratón Relámpago',
    titleEn: 'Flash 10-Stage',
    recipeRuleEs: '10 minijuegos de panadería · Ritmo ágil',
    recipeRuleEn: '10 bakery minigames · Fast-paced',
    durationSec: 150,
  },
  artisan_combo: {
    id: 'artisan_combo',
    titleEs: 'Duelo Artesanal',
    titleEn: 'Artisan 10-Stage',
    recipeRuleEs: '10 minijuegos completos · Masa, horno y repostería',
    recipeRuleEn: '10 full minigames · Dough, oven & pastry',
    durationSec: 180,
  },
  grand_bakeoff: {
    id: 'grand_bakeoff',
    titleEs: 'Gran Maestría',
    titleEn: 'Grand 10-Stage',
    recipeRuleEs: '10 pruebas gourmet extendidas · Máxima precisión',
    recipeRuleEn: '10 extended gourmet trials · Peak precision',
    durationSec: 210,
  },
};

export type DuelEmoteId =
  | 'good_bread'
  | 'burning'
  | 'hurry'
  | 'golden_point'
  | 'fire_icon'
  | 'croissant_icon'
  | 'vip_crown'
  | 'vip_champagne'
  | 'vip_diamond'
  | 'vip_star_chef';

export interface DuelEmoteDefinition {
  id: DuelEmoteId;
  icon: string;
  phraseEs: string;
  phraseEn: string;
  vipExclusive?: boolean;
}

export const DUEL_EMOTES_CATALOG: readonly DuelEmoteDefinition[] = [
  { id: 'good_bread', icon: '🥖', phraseEs: '¡Qué buen pan!', phraseEn: 'Great bread!' },
  { id: 'burning', icon: '🔥', phraseEs: '¡Se quema!', phraseEn: "It's burning!" },
  { id: 'hurry', icon: '⚡', phraseEs: '¡A toda prisa!', phraseEn: 'Full speed!' },
  { id: 'golden_point', icon: '✨', phraseEs: '¡Punto dorado!', phraseEn: 'Golden point!' },
  { id: 'fire_icon', icon: '🔥', phraseEs: '', phraseEn: '' },
  { id: 'croissant_icon', icon: '🥐', phraseEs: '', phraseEn: '' },
  { id: 'vip_crown', icon: '👑', phraseEs: '¡Majestuoso!', phraseEn: 'Majestic!', vipExclusive: true },
  { id: 'vip_champagne', icon: '🥂', phraseEs: '¡Brindis VIP!', phraseEn: 'VIP Toast!', vipExclusive: true },
  { id: 'vip_diamond', icon: '💎', phraseEs: '¡Obra de arte!', phraseEn: 'Masterpiece!', vipExclusive: true },
  { id: 'vip_star_chef', icon: '🌟', phraseEs: '¡Nivel Michelin!', phraseEn: 'Michelin Tier!', vipExclusive: true },
] as const;

export const VALID_DUEL_EMOTE_IDS: readonly DuelEmoteId[] = DUEL_EMOTES_CATALOG.map((e) => e.id);

export interface DuelEmoteEvent {
  emoteEventId: string;
  roomId: string;
  senderUid: string;
  emoteId: DuelEmoteId;
  sentAtMs: number;
}

export function isValidDuelEmoteId(val: unknown): val is DuelEmoteId {
  return typeof val === 'string' && VALID_DUEL_EMOTE_IDS.includes(val as DuelEmoteId);
}

export interface DuelRoomParticipant {
  uid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  rankTier: BakeryRankTier;
  rankDivision: BakeryRankDivision;
  lp: number;
  eloRating: number;
  wins: number;
  losses: number;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedTitle?: string;
}

export interface DuelRoomState {
  roomId: string;
  isLiveCloud: boolean;
  hostUid: string;
  hostBakeryName: string;
  hostTagCode: string;
  hostFullTag: string;
  hostCityCode: string;
  hostLevel: number;
  hostRankTier: BakeryRankTier;
  hostRankDivision: BakeryRankDivision;
  hostLp: number;
  hostElo: number;
  hostWins: number;
  hostLosses: number;
  hostReady: boolean;
  hostAvatarUrl?: string;
  hostAvatarPreset?: BakeryAvatarPreset;
  hostEquippedTitle?: string;

  guestUid: string;
  guestBakeryName: string;
  guestTagCode: string;
  guestFullTag: string;
  guestCityCode: string;
  guestLevel: number;
  guestRankTier: BakeryRankTier;
  guestRankDivision: BakeryRankDivision;
  guestLp: number;
  guestElo: number;
  guestWins: number;
  guestLosses: number;
  guestReady: boolean;
  guestAvatarUrl?: string;
  guestAvatarPreset?: BakeryAvatarPreset;
  guestEquippedTitle?: string;

  modeId: DuelLobbyModeId;
  durationSec: number;
  lpStake: number;
  cityCode: string;
  status: DuelRoomStatus;
  countdownStartedAt: number;
  hostLastSeenAt?: number;
  guestLastSeenAt?: number;
  hostDisconnectedAt?: number;
  guestDisconnectedAt?: number;
  forfeitWinnerUid?: string;
  updatedAt: number;
}

export const DUEL_RECONNECT_GRACE_MS = 20_000;
export const DUEL_HEARTBEAT_INTERVAL_MS = 6_000;
export const DUEL_STALE_HEARTBEAT_MS = 14_000;

export interface ActiveDuelRoomPointer {
  roomId: string;
  role: 'host' | 'guest';
  savedAt: number;
}

export interface RecoverableDuelRoomResult {
  room: DuelRoomState;
  role: 'host' | 'guest';
  remainingGraceSec: number;
}

export interface RoomDisconnectEvaluation {
  rivalDisconnected: boolean;
  rivalDisconnectedSinceMs: number;
  rivalGraceRemainingSec: number;
  rivalForfeitedByTimeout: boolean;
  forfeitWinnerUid: string;
}

const ACTIVE_DUEL_POINTER_PREFIX = 'migamia_active_duel_room_v1_';

export function saveActiveDuelRoomPointer(
  uidOrAccountId: string | null,
  roomId: string,
  role: 'host' | 'guest',
): void {
  if (!roomId || !uidOrAccountId) return;
  try {
    const payload: ActiveDuelRoomPointer = { roomId, role, savedAt: Date.now() };
    localStorage.setItem(`${ACTIVE_DUEL_POINTER_PREFIX}${uidOrAccountId}`, JSON.stringify(payload));
  } catch {
    // Ignorar cuota local
  }
}

export function loadActiveDuelRoomPointer(
  uidOrAccountId: string | null,
): ActiveDuelRoomPointer | null {
  if (!uidOrAccountId) return null;
  try {
    const raw = localStorage.getItem(`${ACTIVE_DUEL_POINTER_PREFIX}${uidOrAccountId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveDuelRoomPointer>;
    if (
      typeof parsed.roomId === 'string' &&
      parsed.roomId.length > 0 &&
      (parsed.role === 'host' || parsed.role === 'guest') &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt < 5 * 60 * 1000
    ) {
      return { roomId: parsed.roomId, role: parsed.role, savedAt: parsed.savedAt };
    }
  } catch {
    // Ignorar
  }
  return null;
}

export function clearActiveDuelRoomPointer(uidOrAccountId: string | null): void {
  if (!uidOrAccountId) return;
  try {
    localStorage.removeItem(`${ACTIVE_DUEL_POINTER_PREFIX}${uidOrAccountId}`);
  } catch {
    // Ignorar
  }
}

/**
 * Evalúa si el rival está desconectado (marca explícita o falta de latido > 14s)
 * y calcula los segundos restantes del margen de reconexión de 20 segundos.
 */
export function evaluateRoomDisconnectState(
  room: DuelRoomState,
  selfUid: string,
  nowMs = Date.now(),
): RoomDisconnectEvaluation {
  const isHost = room.hostUid === selfUid;
  const rivalDisconnectedAt = isHost
    ? (room.guestDisconnectedAt ?? 0)
    : (room.hostDisconnectedAt ?? 0);
  const rivalLastSeenAt = isHost
    ? (room.guestLastSeenAt ?? 0)
    : (room.hostLastSeenAt ?? 0);
  const forfeitWinnerUid = room.forfeitWinnerUid || '';

  if (forfeitWinnerUid) {
    return {
      rivalDisconnected: forfeitWinnerUid === selfUid,
      rivalDisconnectedSinceMs: rivalDisconnectedAt || nowMs,
      rivalGraceRemainingSec: 0,
      rivalForfeitedByTimeout: forfeitWinnerUid === selfUid,
      forfeitWinnerUid,
    };
  }

  // Solo contar desconexión en salas activas o en lobby/cuenta regresiva (no en invitaciones aún no aceptadas)
  if (!room.isLiveCloud || room.status === 'invited' || room.status === 'finished' || room.status === 'cancelled') {
    return {
      rivalDisconnected: false,
      rivalDisconnectedSinceMs: 0,
      rivalGraceRemainingSec: Math.ceil(DUEL_RECONNECT_GRACE_MS / 1000),
      rivalForfeitedByTimeout: false,
      forfeitWinnerUid: '',
    };
  }

  let disconnectOriginMs = 0;
  if (rivalDisconnectedAt > 0) {
    disconnectOriginMs = rivalDisconnectedAt;
  } else if (rivalLastSeenAt > 0 && nowMs - rivalLastSeenAt >= DUEL_STALE_HEARTBEAT_MS) {
    disconnectOriginMs = rivalLastSeenAt + DUEL_STALE_HEARTBEAT_MS;
  }

  if (disconnectOriginMs <= 0) {
    return {
      rivalDisconnected: false,
      rivalDisconnectedSinceMs: 0,
      rivalGraceRemainingSec: Math.ceil(DUEL_RECONNECT_GRACE_MS / 1000),
      rivalForfeitedByTimeout: false,
      forfeitWinnerUid: '',
    };
  }

  const elapsedSinceDrop = Math.max(0, nowMs - disconnectOriginMs);
  const remainingMs = Math.max(0, DUEL_RECONNECT_GRACE_MS - elapsedSinceDrop);
  return {
    rivalDisconnected: true,
    rivalDisconnectedSinceMs: disconnectOriginMs,
    rivalGraceRemainingSec: Math.ceil(remainingMs / 1000),
    rivalForfeitedByTimeout: remainingMs <= 0,
    forfeitWinnerUid: '',
  };
}

export interface BidirectionalFriendshipRecord {
  friendshipId: string;
  userA: string;
  userB: string;
  createdBy: string;
  userABakeryName: string;
  userATagCode: string;
  userAFullTag: string;
  userACityCode: string;
  userALevel: number;
  userBBakeryName: string;
  userBTagCode: string;
  userBFullTag: string;
  userBCityCode: string;
  userBLevel: number;
  createdAt: number;
}

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const NETWORK_TIMEOUT_MS = 8500;

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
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

function getActiveSignedInFirebaseUid(): string | null {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.uid || !SAFE_ID_PATTERN.test(currentUser.uid)) {
      return null;
    }
    return currentUser.uid;
  } catch {
    return null;
  }
}

function parseTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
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
    timerId = setTimeout(() => reject(new Error(`firestore_timeout:${label}`)), NETWORK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

/** Construye un ID determinístico ordenado alfabéticamente para amistades bidireccionales */
export function buildBidirectionalFriendshipId(uid1: string, uid2: string): string {
  const [a, b] = uid1 < uid2 ? [uid1, uid2] : [uid2, uid1];
  return `${a}__${b}`.slice(0, 128);
}

function sanitizeCity(code?: string): string {
  return (
    (code || 'mx')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 16) || 'mx'
  );
}

function sanitizeTagCode(code?: string): string {
  const digits = (code || '').replace(/\D+/g, '').slice(0, 4);
  return digits.length === 4 ? digits : digits.padStart(4, '0');
}

function parseDuelRoomDoc(id: string, data: Record<string, unknown>, isLiveCloud = true): DuelRoomState | null {
  const hostUid = typeof data.hostUid === 'string' ? data.hostUid : '';
  const guestUid = typeof data.guestUid === 'string' ? data.guestUid : '';
  if (!hostUid || !guestUid) return null;

  const hostRanked = sanitizeRankedStats({
    rankTier: data.hostRankTier as BakeryRankTier,
    rankDivision: data.hostRankDivision as BakeryRankDivision,
    lp: Number(data.hostLp ?? 0),
    eloRating: Number(data.hostElo ?? 1000),
    wins: Number(data.hostWins ?? 0),
    losses: Number(data.hostLosses ?? 0),
  });
  const guestRanked = sanitizeRankedStats({
    rankTier: data.guestRankTier as BakeryRankTier,
    rankDivision: data.guestRankDivision as BakeryRankDivision,
    lp: Number(data.guestLp ?? 0),
    eloRating: Number(data.guestElo ?? 1000),
    wins: Number(data.guestWins ?? 0),
    losses: Number(data.guestLosses ?? 0),
  });

  const modeId: DuelLobbyModeId =
    data.modeId === 'precision_rush' ||
    data.modeId === 'artisan_combo' ||
    data.modeId === 'grand_bakeoff'
      ? data.modeId
      : 'artisan_combo';

  const status: DuelRoomStatus =
    data.status === 'invited' ||
    data.status === 'lobby' ||
    data.status === 'countdown' ||
    data.status === 'active' ||
    data.status === 'finished' ||
    data.status === 'cancelled'
      ? data.status
      : 'lobby';

  return {
    roomId: typeof data.roomId === 'string' && data.roomId ? data.roomId : id,
    isLiveCloud,
    hostUid,
    hostBakeryName: String(data.hostBakeryName || 'Panadería'),
    hostTagCode: sanitizeTagCode(String(data.hostTagCode || '0000')),
    hostFullTag: String(data.hostFullTag || 'Panadería#0000'),
    hostCityCode: sanitizeCity(String(data.hostCityCode || 'mx')),
    hostLevel: Math.max(1, Math.floor(Number(data.hostLevel ?? 1))),
    hostRankTier: hostRanked.rankTier,
    hostRankDivision: hostRanked.rankDivision,
    hostLp: hostRanked.lp,
    hostElo: hostRanked.eloRating,
    hostWins: hostRanked.wins,
    hostLosses: hostRanked.losses,
    hostReady: Boolean(data.hostReady),
    hostAvatarUrl: sanitizeAvatarUrl(data.hostAvatarUrl),
    hostAvatarPreset: isValidAvatarPreset(data.hostAvatarPreset)
      ? data.hostAvatarPreset
      : deriveDefaultAvatarPreset(String(data.hostBakeryName || 'Panadería')),

    guestUid,
    guestBakeryName: String(data.guestBakeryName || 'Panadería Rival'),
    guestTagCode: sanitizeTagCode(String(data.guestTagCode || '0000')),
    guestFullTag: String(data.guestFullTag || 'Panadería Rival#0000'),
    guestCityCode: sanitizeCity(String(data.guestCityCode || 'mx')),
    guestLevel: Math.max(1, Math.floor(Number(data.guestLevel ?? 1))),
    guestRankTier: guestRanked.rankTier,
    guestRankDivision: guestRanked.rankDivision,
    guestLp: guestRanked.lp,
    guestElo: guestRanked.eloRating,
    guestWins: guestRanked.wins,
    guestLosses: guestRanked.losses,
    guestReady: Boolean(data.guestReady),
    guestAvatarUrl: sanitizeAvatarUrl(data.guestAvatarUrl),
    guestAvatarPreset: isValidAvatarPreset(data.guestAvatarPreset)
      ? data.guestAvatarPreset
      : deriveDefaultAvatarPreset(String(data.guestBakeryName || 'Panadería Rival')),

    modeId,
    durationSec: Math.max(25, Math.min(300, Math.floor(Number(data.durationSec ?? 180)))),
    lpStake: Math.max(8, Math.min(35, Math.floor(Number(data.lpStake ?? 12)))),
    cityCode: sanitizeCity(String(data.cityCode || 'mx')),
    status,
    countdownStartedAt: Math.max(0, Math.floor(Number(data.countdownStartedAt ?? 0))),
    hostLastSeenAt:
      typeof data.hostLastSeenAt === 'number' && Number.isFinite(data.hostLastSeenAt)
        ? Math.max(0, Math.floor(data.hostLastSeenAt))
        : 0,
    guestLastSeenAt:
      typeof data.guestLastSeenAt === 'number' && Number.isFinite(data.guestLastSeenAt)
        ? Math.max(0, Math.floor(data.guestLastSeenAt))
        : 0,
    hostDisconnectedAt:
      typeof data.hostDisconnectedAt === 'number' && Number.isFinite(data.hostDisconnectedAt)
        ? Math.max(0, Math.floor(data.hostDisconnectedAt))
        : 0,
    guestDisconnectedAt:
      typeof data.guestDisconnectedAt === 'number' && Number.isFinite(data.guestDisconnectedAt)
        ? Math.max(0, Math.floor(data.guestDisconnectedAt))
        : 0,
    forfeitWinnerUid:
      typeof data.forfeitWinnerUid === 'string' && data.forfeitWinnerUid.length <= 128
        ? data.forfeitWinnerUid
        : '',
    updatedAt: parseTimestampMs(data.updatedAt),
  };
}

let presenceWriteSeq = 0;
let lastPresenceUid = '';
let lastPresenceStatus: BakeryPresenceStatus | null = null;
let lastPresenceSentAt = 0;

export const multiplayerDuelService = {
  /**
   * Actualiza el estado de presencia del jugador en Firestore (`/bakeryProfiles/{uid}`)
   * solo en transiciones de estado (`online`, `in_lobby`, `in_duel`, `offline`),
   * con protección monotónica contra escrituras fuera de orden y sin lecturas extra (`getDoc`).
   */
  async setPresenceStatus(
    status: BakeryPresenceStatus,
    opts?: { force?: boolean },
  ): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) return;

    if (fbUid !== lastPresenceUid) {
      lastPresenceUid = fbUid;
      lastPresenceStatus = null;
      lastPresenceSentAt = 0;
    }

    const now = Date.now();
    if (!opts?.force && lastPresenceStatus === status && now - lastPresenceSentAt < 15000) {
      return;
    }

    const seq = ++presenceWriteSeq;
    lastPresenceStatus = status;
    lastPresenceSentAt = now;

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      await withTimeout(
        updateDoc(ref, {
          presenceStatus: status,
          lastActiveAt: now,
          updatedAt: serverTimestamp(),
        }),
        'presence_update',
      );
    } catch (err) {
      if (seq === presenceWriteSeq) {
        lastPresenceStatus = null;
        lastPresenceSentAt = 0;
      }
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Silencioso para no interrumpir juego
        }
      }
    }
  },

  /**
   * Guarda una amistad bidireccional en `/friendships/{uidA__uidB}` para que ambos jugadores
   * la vean reflejada en tiempo real vía `onSnapshot`.
   */
  async createBidirectionalFriendship(params: {
    self: {
      uid: string;
      bakeryName: string;
      tagCode: string;
      fullTag: string;
      cityCode: string;
      level: number;
    };
    target: {
      uid: string;
      bakeryName: string;
      tagCode: string;
      fullTag: string;
      cityCode: string;
      level: number;
    };
  }): Promise<boolean> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) return false;
    if (!SAFE_ID_PATTERN.test(params.target.uid) || params.target.uid === fbUid) return false;

    const selfData = {
      uid: fbUid,
      bakeryName: (params.self.bakeryName || 'Panadería').trim().slice(0, 64),
      tagCode: sanitizeTagCode(params.self.tagCode),
      fullTag: (params.self.fullTag || `${params.self.bakeryName}#${sanitizeTagCode(params.self.tagCode)}`).slice(0, 70),
      cityCode: sanitizeCity(params.self.cityCode),
      level: Math.max(1, Math.min(10000, Math.floor(params.self.level || 1))),
    };
    const targetData = {
      uid: params.target.uid,
      bakeryName: (params.target.bakeryName || 'Panadería').trim().slice(0, 64),
      tagCode: sanitizeTagCode(params.target.tagCode),
      fullTag: (params.target.fullTag || `${params.target.bakeryName}#${sanitizeTagCode(params.target.tagCode)}`).slice(0, 70),
      cityCode: sanitizeCity(params.target.cityCode),
      level: Math.max(1, Math.min(10000, Math.floor(params.target.level || 1))),
    };

    const [first, second] =
      selfData.uid < targetData.uid ? [selfData, targetData] : [targetData, selfData];
    const friendshipId = buildBidirectionalFriendshipId(first.uid, second.uid);
    const path = `friendships/${friendshipId}`;
    const ref = doc(db, 'friendships', friendshipId);

    try {
      const existingSnap = await withTimeout(getDoc(ref), 'friendship_check');
      if (existingSnap.exists()) return true;

      await withTimeout(
        setDoc(ref, {
          friendshipId,
          userA: first.uid,
          userB: second.uid,
          createdBy: fbUid,
          userABakeryName: first.bakeryName,
          userATagCode: first.tagCode,
          userAFullTag: first.fullTag,
          userACityCode: first.cityCode,
          userALevel: first.level,
          userBBakeryName: second.bakeryName,
          userBTagCode: second.tagCode,
          userBFullTag: second.fullTag,
          userBCityCode: second.cityCode,
          userBLevel: second.level,
          createdAt: serverTimestamp(),
        }),
        'friendship_create',
      );
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Seguir con respaldo de subcolección privada
        }
      }
      return false;
    }
  },

  /**
   * Elimina la amistad bidireccional en `/friendships/{friendshipId}`.
   */
  async removeBidirectionalFriendship(targetUid: string): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(targetUid)) return;

    const friendshipId = buildBidirectionalFriendshipId(fbUid, targetUid);
    const path = `friendships/${friendshipId}`;
    try {
      await withTimeout(deleteDoc(doc(db, 'friendships', friendshipId)), 'friendship_delete');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.DELETE, path);
        } catch {
          // Ignorar si ya no existía
        }
      }
    }
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) a todas las amistades bidireccionales del usuario
   * tanto como `userA` como `userB`.
   */
  subscribeToBidirectionalFriendships(
    onChange: (records: BidirectionalFriendshipRecord[]) => void,
  ): Unsubscribe {
    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline()) {
      return () => {};
    }

    const mapA = new Map<string, BidirectionalFriendshipRecord>();
    const mapB = new Map<string, BidirectionalFriendshipRecord>();

    const emitMerged = () => {
      const merged = new Map<string, BidirectionalFriendshipRecord>();
      for (const [k, v] of mapA.entries()) merged.set(k, v);
      for (const [k, v] of mapB.entries()) merged.set(k, v);
      onChange(Array.from(merged.values()).sort((a, b) => b.createdAt - a.createdAt));
    };

    const parseDoc = (id: string, d: Record<string, unknown>): BidirectionalFriendshipRecord | null => {
      if (typeof d.userA !== 'string' || typeof d.userB !== 'string') return null;
      return {
        friendshipId: String(d.friendshipId || id),
        userA: d.userA,
        userB: d.userB,
        createdBy: typeof d.createdBy === 'string' ? d.createdBy : '',
        userABakeryName: String(d.userABakeryName || 'Panadería'),
        userATagCode: sanitizeTagCode(String(d.userATagCode || '0000')),
        userAFullTag: String(d.userAFullTag || 'Panadería#0000'),
        userACityCode: sanitizeCity(String(d.userACityCode || 'mx')),
        userALevel: Math.max(1, Math.floor(Number(d.userALevel ?? 1))),
        userBBakeryName: String(d.userBBakeryName || 'Panadería'),
        userBTagCode: sanitizeTagCode(String(d.userBTagCode || '0000')),
        userBFullTag: String(d.userBFullTag || 'Panadería#0000'),
        userBCityCode: sanitizeCity(String(d.userBCityCode || 'mx')),
        userBLevel: Math.max(1, Math.floor(Number(d.userBLevel ?? 1))),
        createdAt: parseTimestampMs(d.createdAt),
      };
    };

    const qA = query(collection(db, 'friendships'), where('userA', '==', signedInUid), limit(50));
    const qB = query(collection(db, 'friendships'), where('userB', '==', signedInUid), limit(50));

    const unsubA = onSnapshot(
      qA,
      (snap) => {
        mapA.clear();
        for (const docSnap of snap.docs) {
          const parsed = parseDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
          if (parsed) mapA.set(parsed.friendshipId, parsed);
        }
        emitMerged();
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'friendships');
          } catch {
            // Mantener estado actual
          }
        }
      },
    );

    const unsubB = onSnapshot(
      qB,
      (snap) => {
        mapB.clear();
        for (const docSnap of snap.docs) {
          const parsed = parseDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
          if (parsed) mapB.set(parsed.friendshipId, parsed);
        }
        emitMerged();
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'friendships');
          } catch {
            // Mantener estado actual
          }
        }
      },
    );

    return () => {
      unsubA();
      unsubB();
    };
  },

  /**
   * Crea una invitación/sala de duelo sincronizada en Firestore (`/duelRooms/{roomId}`).
   * Para perfiles semilla de comunidad (`community_*`) o modo invitado/offline, crea la sala local inmediata
   * con el mismo formato para garantizar una experiencia sin fallos.
   */
  async createDuelInviteRoom(params: {
    host: DuelRoomParticipant;
    guest: Partial<DuelRoomParticipant> & {
      uid: string;
      bakeryName: string;
      tagCode: string;
      fullTag: string;
      cityCode: string;
      level: number;
    };
    modeId?: DuelLobbyModeId;
  }): Promise<DuelRoomState> {
    const modeId: DuelLobbyModeId = params.modeId ?? 'artisan_combo';
    const modeCfg = DUEL_MODES_CATALOG[modeId];

    const hostRanked: PlayerRankedStats = sanitizeRankedStats({
      rankTier: params.host.rankTier,
      rankDivision: params.host.rankDivision,
      lp: params.host.lp,
      eloRating: params.host.eloRating,
      wins: params.host.wins,
      losses: params.host.losses,
    });

    const fallbackGuestRanked = deriveRivalRankedStats(
      params.guest.level,
      params.guest.tagCode.charCodeAt(0) || 3,
    );
    const guestRanked: PlayerRankedStats = params.guest.rankTier
      ? sanitizeRankedStats({
          rankTier: params.guest.rankTier,
          rankDivision: params.guest.rankDivision,
          lp: params.guest.lp,
          eloRating: params.guest.eloRating,
          wins: params.guest.wins,
          losses: params.guest.losses,
        })
      : fallbackGuestRanked;

    const stake = previewMatchLpStake(hostRanked.eloRating, guestRanked.eloRating);
    const fbUid = getActiveVerifiedFirebaseUid();
    const isLocalSyntheticRival =
      params.guest.uid.startsWith('community_') ||
      params.guest.uid.startsWith('tag_') ||
      params.guest.uid.startsWith('ghost_');
    const canSyncCloud = Boolean(
      fbUid &&
        isNavigatorOnline() &&
        !isLocalSyntheticRival &&
        SAFE_ID_PATTERN.test(params.guest.uid) &&
        params.guest.uid !== fbUid,
    );

    const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const baseRoom: DuelRoomState = {
      roomId,
      isLiveCloud: canSyncCloud,
      hostUid: fbUid || params.host.uid || 'guest',
      hostBakeryName: (params.host.bakeryName || 'Miga Mía').trim().slice(0, 64),
      hostTagCode: sanitizeTagCode(params.host.tagCode),
      hostFullTag: (params.host.fullTag || `${params.host.bakeryName}#${sanitizeTagCode(params.host.tagCode)}`).slice(0, 70),
      hostCityCode: sanitizeCity(params.host.cityCode),
      hostLevel: Math.max(1, Math.min(10000, Math.floor(params.host.level || 1))),
      hostRankTier: hostRanked.rankTier,
      hostRankDivision: hostRanked.rankDivision,
      hostLp: hostRanked.lp,
      hostElo: hostRanked.eloRating,
      hostWins: hostRanked.wins,
      hostLosses: hostRanked.losses,
      hostReady: false,
      hostAvatarUrl: sanitizeAvatarUrl(params.host.avatarUrl),
      hostAvatarPreset: isValidAvatarPreset(params.host.avatarPreset)
        ? params.host.avatarPreset
        : deriveDefaultAvatarPreset(params.host.bakeryName || 'Miga Mía'),
      hostEquippedTitle: params.host.equippedTitle,

      guestUid: params.guest.uid,
      guestBakeryName: (params.guest.bakeryName || 'Panadería Rival').trim().slice(0, 64),
      guestTagCode: sanitizeTagCode(params.guest.tagCode),
      guestFullTag: (params.guest.fullTag || `${params.guest.bakeryName}#${sanitizeTagCode(params.guest.tagCode)}`).slice(0, 70),
      guestCityCode: sanitizeCity(params.guest.cityCode),
      guestLevel: Math.max(1, Math.min(10000, Math.floor(params.guest.level || 1))),
      guestRankTier: guestRanked.rankTier,
      guestRankDivision: guestRanked.rankDivision,
      guestLp: guestRanked.lp,
      guestElo: guestRanked.eloRating,
      guestWins: guestRanked.wins,
      guestLosses: guestRanked.losses,
      guestReady: false,
      guestAvatarUrl: sanitizeAvatarUrl(params.guest.avatarUrl),
      guestAvatarPreset: isValidAvatarPreset(params.guest.avatarPreset)
        ? params.guest.avatarPreset
        : deriveDefaultAvatarPreset(params.guest.bakeryName || 'Panadería Rival'),
      guestEquippedTitle: params.guest.equippedTitle,

      modeId,
      durationSec: modeCfg.durationSec,
      lpStake: stake.winLp,
      cityCode: sanitizeCity(params.host.cityCode),
      status: canSyncCloud ? 'invited' : 'lobby',
      countdownStartedAt: 0,
      updatedAt: Date.now(),
    };

    if (canSyncCloud && fbUid) {
      const path = `duelRooms/${roomId}`;
      try {
        await withTimeout(
          setDoc(doc(db, 'duelRooms', roomId), {
            roomId: baseRoom.roomId,
            hostUid: fbUid,
            hostBakeryName: baseRoom.hostBakeryName,
            hostTagCode: baseRoom.hostTagCode,
            hostFullTag: baseRoom.hostFullTag,
            hostCityCode: baseRoom.hostCityCode,
            hostLevel: baseRoom.hostLevel,
            hostRankTier: baseRoom.hostRankTier,
            hostRankDivision: baseRoom.hostRankDivision,
            hostLp: baseRoom.hostLp,
            hostElo: baseRoom.hostElo,
            hostWins: baseRoom.hostWins,
            hostLosses: baseRoom.hostLosses,
            hostReady: false,

            guestUid: baseRoom.guestUid,
            guestBakeryName: baseRoom.guestBakeryName,
            guestTagCode: baseRoom.guestTagCode,
            guestFullTag: baseRoom.guestFullTag,
            guestCityCode: baseRoom.guestCityCode,
            guestLevel: baseRoom.guestLevel,
            guestRankTier: baseRoom.guestRankTier,
            guestRankDivision: baseRoom.guestRankDivision,
            guestLp: baseRoom.guestLp,
            guestElo: baseRoom.guestElo,
            guestWins: baseRoom.guestWins,
            guestLosses: baseRoom.guestLosses,
            guestReady: false,

            modeId: baseRoom.modeId,
            durationSec: baseRoom.durationSec,
            lpStake: baseRoom.lpStake,
            cityCode: baseRoom.cityCode,
            status: 'invited',
            countdownStartedAt: 0,
            hostLastSeenAt: Date.now(),
            guestLastSeenAt: 0,
            hostDisconnectedAt: 0,
            guestDisconnectedAt: 0,
            forfeitWinnerUid: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
          'create_duel_room',
        );
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.CREATE, path);
          } catch {
            // Caer a sala local limpia
          }
        }
        return { ...baseRoom, isLiveCloud: false, status: 'lobby' };
      }
    }

    return baseRoom;
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) a invitaciones de duelo entrantes para el usuario actual.
   */
  subscribeToIncomingInvites(
    onInvites: (rooms: DuelRoomState[]) => void,
  ): Unsubscribe {
    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline()) {
      return () => {};
    }

    const q = query(
      collection(db, 'duelRooms'),
      where('guestUid', '==', signedInUid),
      where('status', '==', 'invited'),
      limit(10),
    );

    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const invites: DuelRoomState[] = [];
        for (const docSnap of snap.docs) {
          const parsed = parseDuelRoomDoc(docSnap.id, docSnap.data() as Record<string, unknown>, true);
          // Mostrar invitaciones recientes (últimos 10 minutos)
          if (parsed && now - parsed.updatedAt < 10 * 60 * 1000) {
            invites.push(parsed);
          }
        }
        invites.sort((a, b) => b.updatedAt - a.updatedAt);
        onInvites(invites);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'duelRooms');
          } catch {
            // Ignorar silenciosamente
          }
        }
      },
    );
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) al documento de una sala de duelo específica.
   */
  subscribeToDuelRoom(
    roomId: string,
    onRoom: (room: DuelRoomState | null) => void,
  ): Unsubscribe {
    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) {
      return () => {};
    }

    const path = `duelRooms/${roomId}`;
    return onSnapshot(
      doc(db, 'duelRooms', roomId),
      (snap) => {
        if (!snap.exists()) {
          onRoom(null);
          return;
        }
        onRoom(parseDuelRoomDoc(snap.id, snap.data() as Record<string, unknown>, true));
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.GET, path);
          } catch {
            // Mantener sala actual
          }
        }
      },
    );
  },

  /** Acepta una invitación entrante y mueve la sala de `invited` -> `lobby` */
  async acceptDuelInvite(
    roomId: string,
    guestStats?: PlayerRankedStats,
  ): Promise<boolean> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) return false;

    const cleanStats = sanitizeRankedStats(guestStats ?? DEFAULT_RANKED_STATS);
    const path = `duelRooms/${roomId}`;
    try {
      await withTimeout(
        updateDoc(doc(db, 'duelRooms', roomId), {
          status: 'lobby',
          guestRankTier: cleanStats.rankTier,
          guestRankDivision: cleanStats.rankDivision,
          guestLp: cleanStats.lp,
          guestElo: cleanStats.eloRating,
          guestWins: cleanStats.wins,
          guestLosses: cleanStats.losses,
          updatedAt: serverTimestamp(),
        }),
        'accept_invite',
      );
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar
        }
      }
      return false;
    }
  },

  /** Actualiza la confirmación "Listo" del anfitrión o invitado, y dispara `countdown` si ambos están listos */
  async setParticipantReady(
    room: DuelRoomState,
    role: 'host' | 'guest',
    ready: boolean,
  ): Promise<void> {
    if (!room.isLiveCloud) return;
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) return;

    const nextHostReady = role === 'host' ? ready : room.hostReady;
    const nextGuestReady = role === 'guest' ? ready : room.guestReady;
    const bothReady = nextHostReady && nextGuestReady;
    const nextStatus: DuelRoomStatus = bothReady
      ? 'countdown'
      : room.status === 'invited'
        ? 'invited'
        : 'lobby';

    const path = `duelRooms/${room.roomId}`;
    try {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (role === 'host') {
        updates.hostReady = ready;
      } else {
        updates.guestReady = ready;
      }
      if (bothReady) {
        updates.status = 'countdown';
        updates.countdownStartedAt = Date.now();
      } else if (room.status === 'countdown') {
        updates.status = nextStatus;
        updates.countdownStartedAt = 0;
      }
      await withTimeout(updateDoc(doc(db, 'duelRooms', room.roomId), updates), 'set_ready');
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar
        }
      }
    }
  },

  /** Cambia el modo/duración del duelo (solo anfitrión antes del inicio) */
  async updateRoomMode(roomId: string, modeId: DuelLobbyModeId): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) return;
    const cfg = DUEL_MODES_CATALOG[modeId];
    const path = `duelRooms/${roomId}`;
    try {
      await withTimeout(
        updateDoc(doc(db, 'duelRooms', roomId), {
          modeId,
          durationSec: cfg.durationSec,
          hostReady: false,
          guestReady: false,
          status: 'lobby',
          countdownStartedAt: 0,
          updatedAt: serverTimestamp(),
        }),
        'update_mode',
      );
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar
        }
      }
    }
  },

  /** Marca la sala como activa, finalizada o cancelada */
  async updateRoomStatus(roomId: string, status: 'active' | 'finished' | 'cancelled'): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) return;
    const path = `duelRooms/${roomId}`;
    try {
      await withTimeout(
        updateDoc(doc(db, 'duelRooms', roomId), {
          status,
          updatedAt: serverTimestamp(),
        }),
        'update_room_status',
      );
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar
        }
      }
    }
  },

  /**
   * Envía un latido ligero de conexión del participante activo en `/duelRooms/{roomId}`
   * y limpia cualquier marca previa de desconexión temporal al reconectarse.
   */
  async sendRoomHeartbeat(roomId: string, role: 'host' | 'guest'): Promise<boolean> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) return false;
    const path = `duelRooms/${roomId}`;
    const nowMs = Date.now();
    const payload =
      role === 'host'
        ? { hostLastSeenAt: nowMs, hostDisconnectedAt: 0, updatedAt: serverTimestamp() }
        : { guestLastSeenAt: nowMs, guestDisconnectedAt: 0, updatedAt: serverTimestamp() };
    try {
      await withTimeout(updateDoc(doc(db, 'duelRooms', roomId), payload), 'room_heartbeat');
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar si la sala ya cerró
        }
      }
      return false;
    }
  },

  /**
   * Registra la hora de desconexión temporal cuando el jugador pierde red o oculta/cierra la pestaña
   * para iniciar el margen de reconexión de 20 segundos.
   */
  async markParticipantDisconnected(roomId: string, role: 'host' | 'guest'): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !SAFE_ID_PATTERN.test(roomId)) return;
    const nowMs = Date.now();
    const payload =
      role === 'host'
        ? { hostDisconnectedAt: nowMs, updatedAt: serverTimestamp() }
        : { guestDisconnectedAt: nowMs, updatedAt: serverTimestamp() };
    try {
      await updateDoc(doc(db, 'duelRooms', roomId), payload);
    } catch {
      // Mejor esfuerzo al cerrar pestaña/perder conexión
    }
  },

  /**
   * Cierra limpiamente una sala tras vencer el margen de 20s de desconexión del rival,
   * otorgando la victoria por abandono al jugador conectado sin dejar salas colgadas.
   */
  async closeRoomWithForfeit(roomId: string, winnerUid: string): Promise<boolean> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (
      !fbUid ||
      !isNavigatorOnline() ||
      !SAFE_ID_PATTERN.test(roomId) ||
      !SAFE_ID_PATTERN.test(winnerUid)
    ) {
      return false;
    }
    const path = `duelRooms/${roomId}`;
    try {
      await withTimeout(
        updateDoc(doc(db, 'duelRooms', roomId), {
          status: 'finished',
          forfeitWinnerUid: winnerUid,
          updatedAt: serverTimestamp(),
        }),
        'room_forfeit_close',
      );
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Ignorar
        }
      }
      return false;
    }
  },

  /**
   * Busca si el jugador tiene una sala de duelo activa reciente a la que puede reconectarse
   * dentro del margen de 20 segundos tras cerrar/recargar pestaña o perder señal temporalmente.
   */
  async findRecoverableActiveRoom(
    accountId: string | null,
  ): Promise<RecoverableDuelRoomResult | null> {
    const fbUid = getActiveVerifiedFirebaseUid();
    const pointerKey = fbUid || accountId;
    const pointer = loadActiveDuelRoomPointer(pointerKey);
    if (!pointer || !fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(pointer.roomId)) {
      return null;
    }

    const path = `duelRooms/${pointer.roomId}`;
    try {
      const snap = await withTimeout(getDoc(doc(db, 'duelRooms', pointer.roomId)), 'recover_room');
      if (!snap.exists()) {
        clearActiveDuelRoomPointer(pointerKey);
        return null;
      }
      const room = parseDuelRoomDoc(snap.id, snap.data() as Record<string, unknown>, true);
      if (!room) {
        clearActiveDuelRoomPointer(pointerKey);
        return null;
      }
      const isParticipant = room.hostUid === fbUid || room.guestUid === fbUid;
      if (
        !isParticipant ||
        room.status === 'finished' ||
        room.status === 'cancelled' ||
        Boolean(room.forfeitWinnerUid)
      ) {
        clearActiveDuelRoomPointer(pointerKey);
        void this.setPresenceStatus('online');
        return null;
      }

      const role: 'host' | 'guest' = room.hostUid === fbUid ? 'host' : 'guest';
      const nowMs = Date.now();
      const selfDiscAt = role === 'host' ? (room.hostDisconnectedAt ?? 0) : (room.guestDisconnectedAt ?? 0);
      const elapsedFromPointer = Math.max(0, nowMs - pointer.savedAt);
      const elapsedFromDrop = selfDiscAt > 0 ? Math.max(0, nowMs - selfDiscAt) : 0;

      // Si ya pasaron más de 20s desde la desconexión o la sala lleva más de 4 minutos inactiva, cerrar limpio
      if (
        (selfDiscAt > 0 && elapsedFromDrop > DUEL_RECONNECT_GRACE_MS) ||
        nowMs - room.updatedAt > 4 * 60 * 1000 ||
        elapsedFromPointer > 4 * 60 * 1000
      ) {
        clearActiveDuelRoomPointer(pointerKey);
        void this.updateRoomStatus(room.roomId, 'cancelled');
        void this.setPresenceStatus('online');
        return null;
      }

      const remainingGraceSec =
        selfDiscAt > 0
          ? Math.max(1, Math.ceil((DUEL_RECONNECT_GRACE_MS - elapsedFromDrop) / 1000))
          : Math.ceil(DUEL_RECONNECT_GRACE_MS / 1000);

      return { room, role, remainingGraceSec };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // Ignorar
        }
      }
      return null;
    }
  },

  /**
   * Diagnóstico rápido / recuperación manual:
   * Cancela salas abiertas colgadas (`invited`, `lobby`, `countdown`, `active`) donde el jugador
   * sea anfitrión o invitado, limpia el puntero local y devuelve su presencia a `online`.
   */
  async releaseStuckRoomsAndPresence(accountId: string | null): Promise<{
    clearedRoomsCount: number;
    syncedToCloud: boolean;
  }> {
    const fbUid = getActiveVerifiedFirebaseUid();
    clearActiveDuelRoomPointer(accountId);
    if (fbUid) {
      clearActiveDuelRoomPointer(fbUid);
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { clearedRoomsCount: 0, syncedToCloud: false };
    }

    let clearedRoomsCount = 0;
    try {
      const roomsCol = collection(db, 'duelRooms');
      const [hostSnap, guestSnap] = await Promise.all([
        withTimeout(getDocs(query(roomsCol, where('hostUid', '==', fbUid), limit(10))), 'reset_host_rooms'),
        withTimeout(getDocs(query(roomsCol, where('guestUid', '==', fbUid), limit(10))), 'reset_guest_rooms'),
      ]);

      const roomIdsToCancel = new Set<string>();
      for (const docSnap of [...hostSnap.docs, ...guestSnap.docs]) {
        const status = docSnap.data()?.status;
        if (status !== 'finished' && status !== 'cancelled') {
          roomIdsToCancel.add(docSnap.id);
        }
      }

      await Promise.all(
        Array.from(roomIdsToCancel).map(async (roomId) => {
          try {
            await withTimeout(
              updateDoc(doc(db, 'duelRooms', roomId), {
                status: 'cancelled',
                updatedAt: serverTimestamp(),
              }),
              'cancel_stuck_room',
            );
            clearedRoomsCount += 1;
          } catch {
            // Si ya cambió de estado, continuar con el resto
          }
        }),
      );

      await this.setPresenceStatus('online');
      return { clearedRoomsCount, syncedToCloud: true };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'duelRooms');
        } catch {
          // Seguir reportando resultado limpio
        }
      }
      await this.setPresenceStatus('online');
      return { clearedRoomsCount, syncedToCloud: false };
    }
  },

  /**
   * Envía una reacción/emote rápido en tiempo real dentro de la sala del duelo
   * (`/duelRooms/{roomId}/emotes/{emoteEventId}`).
   */
  async sendDuelEmote(roomId: string, emoteId: DuelEmoteId): Promise<boolean> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId) || !isValidDuelEmoteId(emoteId)) {
      return false;
    }
    const emoteEventId = `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const path = `duelRooms/${roomId}/emotes/${emoteEventId}`;
    try {
      await withTimeout(
        setDoc(doc(db, 'duelRooms', roomId, 'emotes', emoteEventId), {
          emoteEventId,
          roomId,
          senderUid: fbUid,
          emoteId,
          sentAtMs: Date.now(),
          createdAt: serverTimestamp(),
        }),
        'send_duel_emote',
      );
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // No interrumpir duelo
        }
      }
      return false;
    }
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) a las reacciones/emotes enviados dentro de una sala de duelo.
   */
  subscribeToDuelEmotes(
    roomId: string,
    onEmotes: (events: DuelEmoteEvent[]) => void,
  ): Unsubscribe {
    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(roomId)) {
      return () => {};
    }

    const q = query(
      collection(db, 'duelRooms', roomId, 'emotes'),
      where('roomId', '==', roomId),
      limit(15),
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: DuelEmoteEvent[] = [];
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          if (typeof d.senderUid === 'string' && isValidDuelEmoteId(d.emoteId)) {
            list.push({
              emoteEventId: typeof d.emoteEventId === 'string' ? d.emoteEventId : docSnap.id,
              roomId,
              senderUid: d.senderUid,
              emoteId: d.emoteId,
              sentAtMs:
                typeof d.sentAtMs === 'number' && Number.isFinite(d.sentAtMs)
                  ? d.sentAtMs
                  : parseTimestampMs(d.createdAt),
            });
          }
        }
        list.sort((a, b) => a.sentAtMs - b.sentAtMs);
        onEmotes(list);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, `duelRooms/${roomId}/emotes`);
          } catch {
            // Silencioso para no bloquear el duelo
          }
        }
      },
    );
  },
};

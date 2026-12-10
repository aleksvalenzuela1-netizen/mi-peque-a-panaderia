/**
 * @file matchmakingService.ts
 * @description Servicio de Matchmaking Rápido Clasificatorio en tiempo real sobre Cloud Firestore:
 * - Cola en vivo `/matchmakingQueue/{uid}` (1 ticket por jugador, sin duplicados).
 * - Emparejamiento progresivo por rango y `eloRating` (amplía margen tras 10s, 15s y 25s).
 * - Emparejamiento atómico con `runTransaction` que crea `/duelRooms/{roomId}` en estado `lobby`,
 *   marca al rival como `matched` y elimina al anfitrión de la cola evitando salas duplicadas o fantasma.
 * - Limpieza automática de entradas canceladas o inactivas (heartbeat cada 12s, expiración a 45s).
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DUEL_MODES_CATALOG,
  DuelRoomState,
  multiplayerDuelService,
} from './multiplayerDuelService';
import {
  BakeryRankDivision,
  BakeryRankTier,
  DEFAULT_RANKED_STATS,
  getLadderStepIndex,
  isValidRankDivision,
  isValidRankTier,
  PlayerRankedStats,
  previewMatchLpStake,
  sanitizeRankedStats,
} from './rankedEloService';

export type MatchmakingTicketStatus = 'searching' | 'matched';

export interface MatchmakingQueueTicket {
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
  status: MatchmakingTicketStatus;
  matchedRoomId: string;
  matchedWithUid: string;
  joinedAtMs: number;
  lastHeartbeatAt: number;
  updatedAtMs: number;
}

export interface MatchmakingPlayerInput {
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  rankedStats: PlayerRankedStats;
}

export interface MatchmakingEloWindow {
  maxEloDiff: number;
  tierLabelEs: string;
  tierLabelEn: string;
  isExpanded: boolean;
}

export interface MatchmakingSearchHandle {
  cancel: () => Promise<void>;
}

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const HEARTBEAT_INTERVAL_MS = 12_000;
const STALE_TICKET_TTL_MS = 45_000;
const FALLBACK_CLAIM_DELAY_MS = 1_800;

/**
 * Calcula la ventana progresiva de ELO según los segundos en cola:
 * - 0-8s: ±150 ELO (misma liga / división cercana)
 * - 8-14s: ±360 ELO (rango ampliado + opción rápida Chef Fantasma)
 * - 14s+: cualquier ELO (cola abierta + rival rápido disponible)
 */
export const FAST_RIVAL_PROMPT_SEC = 8;

export function getMatchmakingEloWindow(elapsedSec: number): MatchmakingEloWindow {
  if (elapsedSec < FAST_RIVAL_PROMPT_SEC) {
    return {
      maxEloDiff: 150,
      tierLabelEs: '±150 ELO · Tu división',
      tierLabelEn: '±150 ELO · Your division',
      isExpanded: false,
    };
  }
  if (elapsedSec < 14) {
    return {
      maxEloDiff: 360,
      tierLabelEs: '±360 ELO · Rango ampliado (Rival rápido listo)',
      tierLabelEn: '±360 ELO · Expanded range (Fast rival ready)',
      isExpanded: true,
    };
  }
  return {
    maxEloDiff: 4000,
    tierLabelEs: 'Todos los rangos · Rival rápido disponible',
    tierLabelEn: 'All ranks · Fast rival available',
    isExpanded: true,
  };
}

export function buildQuickGhostChefRival(params: {
  cityCode?: string;
  level?: number;
  rankedStats?: PlayerRankedStats;
  lang?: 'es' | 'en';
}): {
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
  avatarPreset: 'chef_hat';
  isGhostChef: true;
  isLiveCloudRoom: false;
} {
  const safeRanked = sanitizeRankedStats(params.rankedStats);
  const ghostName = params.lang === 'en' ? 'Ghost Chef' : 'Chef Fantasma';
  const ghostTag = '0777';
  return {
    uid: `ghost_chef_${safeRanked.rankTier}_${safeRanked.rankDivision}`,
    bakeryName: ghostName,
    tagCode: ghostTag,
    fullTag: `${ghostName}#${ghostTag}`,
    cityCode: sanitizeCity(params.cityCode || 'mx'),
    level: Math.max(1, Math.floor(params.level || 1)),
    rankTier: safeRanked.rankTier,
    rankDivision: safeRanked.rankDivision,
    lp: safeRanked.lp,
    eloRating: safeRanked.eloRating,
    wins: Math.max(4, safeRanked.wins + 1),
    losses: Math.max(2, safeRanked.losses),
    avatarPreset: 'chef_hat',
    isGhostChef: true,
    isLiveCloudRoom: false,
  };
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

function parseTimestampMs(value: unknown, fallback = Date.now()): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return fallback;
}

function sanitizeTagCode(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  return digits.padStart(4, '0');
}

function sanitizeCity(raw: string): string {
  const cleaned = String(raw || 'mx').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'mx';
}

function parseQueueTicketDoc(
  docId: string,
  d: Record<string, unknown>,
): MatchmakingQueueTicket | null {
  const uid = typeof d.uid === 'string' && SAFE_ID_PATTERN.test(d.uid) ? d.uid : docId;
  if (!SAFE_ID_PATTERN.test(uid)) return null;

  const status: MatchmakingTicketStatus = d.status === 'matched' ? 'matched' : 'searching';
  const ranked = sanitizeRankedStats({
    rankTier: isValidRankTier(d.rankTier) ? d.rankTier : DEFAULT_RANKED_STATS.rankTier,
    rankDivision: isValidRankDivision(d.rankDivision)
      ? d.rankDivision
      : DEFAULT_RANKED_STATS.rankDivision,
    lp: Number(d.lp ?? 0),
    eloRating: Number(d.eloRating ?? 1000),
    wins: Number(d.wins ?? 0),
    losses: Number(d.losses ?? 0),
  });
  const bakeryName = String(d.bakeryName || 'Panadería').trim().slice(0, 64) || 'Panadería';
  const tagCode = sanitizeTagCode(String(d.tagCode || '0000'));
  const fullTag = String(d.fullTag || `${bakeryName}#${tagCode}`).slice(0, 70);
  const joinedAtMs = parseTimestampMs(d.joinedAt, Date.now());
  const lastHeartbeatAt =
    typeof d.lastHeartbeatAt === 'number' && Number.isFinite(d.lastHeartbeatAt)
      ? d.lastHeartbeatAt
      : joinedAtMs;

  return {
    uid,
    bakeryName,
    tagCode,
    fullTag,
    cityCode: sanitizeCity(String(d.cityCode || 'mx')),
    level: Math.max(1, Math.min(10000, Math.floor(Number(d.level ?? 1)))),
    rankTier: ranked.rankTier,
    rankDivision: ranked.rankDivision,
    lp: ranked.lp,
    eloRating: ranked.eloRating,
    wins: ranked.wins,
    losses: ranked.losses,
    status,
    matchedRoomId: typeof d.matchedRoomId === 'string' ? d.matchedRoomId : '',
    matchedWithUid: typeof d.matchedWithUid === 'string' ? d.matchedWithUid : '',
    joinedAtMs,
    lastHeartbeatAt,
    updatedAtMs: parseTimestampMs(d.updatedAt, joinedAtMs),
  };
}

function isTicketFresh(ticket: MatchmakingQueueTicket, nowMs: number): boolean {
  return ticket.status === 'searching' && nowMs - ticket.lastHeartbeatAt <= STALE_TICKET_TTL_MS;
}

/**
 * Ordena candidatos activos priorizando cercanía de rango/división, diferencia de ELO y tiempo en cola.
 */
function pickBestOpponent(
  selfUid: string,
  selfRanked: PlayerRankedStats,
  candidates: MatchmakingQueueTicket[],
  maxEloDiff: number,
  nowMs: number,
): MatchmakingQueueTicket | null {
  const selfStep = getLadderStepIndex(selfRanked.rankTier, selfRanked.rankDivision);
  const eligible = candidates.filter(
    (c) =>
      c.uid !== selfUid &&
      isTicketFresh(c, nowMs) &&
      Math.abs(c.eloRating - selfRanked.eloRating) <= maxEloDiff,
  );
  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const stepDiffA = Math.abs(getLadderStepIndex(a.rankTier, a.rankDivision) - selfStep);
    const stepDiffB = Math.abs(getLadderStepIndex(b.rankTier, b.rankDivision) - selfStep);
    if (stepDiffA !== stepDiffB) return stepDiffA - stepDiffB;

    const eloDiffA = Math.abs(a.eloRating - selfRanked.eloRating);
    const eloDiffB = Math.abs(b.eloRating - selfRanked.eloRating);
    if (eloDiffA !== eloDiffB) return eloDiffA - eloDiffB;

    return a.joinedAtMs - b.joinedAtMs;
  });

  return eligible[0] ?? null;
}

/**
 * Construye el objeto local `DuelRoomState` correspondiente a la sala creada atómicamente.
 */
function buildRoomStateFromTickets(
  roomId: string,
  host: MatchmakingQueueTicket,
  guest: MatchmakingQueueTicket,
): DuelRoomState {
  const modeId = 'artisan_combo' as const;
  const modeCfg = DUEL_MODES_CATALOG[modeId];
  const stake = previewMatchLpStake(host.eloRating, guest.eloRating);

  return {
    roomId,
    isLiveCloud: true,
    hostUid: host.uid,
    hostBakeryName: host.bakeryName,
    hostTagCode: host.tagCode,
    hostFullTag: host.fullTag,
    hostCityCode: host.cityCode,
    hostLevel: host.level,
    hostRankTier: host.rankTier,
    hostRankDivision: host.rankDivision,
    hostLp: host.lp,
    hostElo: host.eloRating,
    hostWins: host.wins,
    hostLosses: host.losses,
    hostReady: false,

    guestUid: guest.uid,
    guestBakeryName: guest.bakeryName,
    guestTagCode: guest.tagCode,
    guestFullTag: guest.fullTag,
    guestCityCode: guest.cityCode,
    guestLevel: guest.level,
    guestRankTier: guest.rankTier,
    guestRankDivision: guest.rankDivision,
    guestLp: guest.lp,
    guestElo: guest.eloRating,
    guestWins: guest.wins,
    guestLosses: guest.losses,
    guestReady: false,

    modeId,
    durationSec: modeCfg.durationSec,
    lpStake: stake.winLp,
    cityCode: host.cityCode,
    status: 'lobby',
    countdownStartedAt: 0,
    updatedAt: Date.now(),
  };
}

export const matchmakingService = {
  /**
   * Comprueba si el usuario actual puede usar el Matchmaking Clasificatorio en vivo con Firestore.
   */
  canUseLiveMatchmaking(): { ok: boolean; reason?: 'auth_required' | 'offline' } {
    if (!isNavigatorOnline()) return { ok: false, reason: 'offline' };
    if (!getActiveVerifiedFirebaseUid()) return { ok: false, reason: 'auth_required' };
    return { ok: true };
  },

  /**
   * Elimina de forma segura el ticket propio de `/matchmakingQueue/{uid}` (evita fantasmas).
   */
  async leaveQueue(): Promise<void> {
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid) return;
    const path = `matchmakingQueue/${fbUid}`;
    try {
      await deleteDoc(doc(db, 'matchmakingQueue', fbUid));
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.DELETE, path);
        } catch {
          // Ignorar al cancelar
        }
      }
    }
  },

  /**
   * Empareja atómicamente a `selfUid` con `opponentUid` en Firestore:
   * - Verifica que ambos tickets existan y sigan en `searching` y frescos.
   * - Crea `/duelRooms/{roomId}` en estado `lobby` (listo para "¡A HORNEAR! / LISTO").
   * - Marca al rival como `matched` con `matchedRoomId` y elimina el ticket propio.
   * Garantiza cero salas duplicadas y cero salas fantasma.
   */
  async claimMatchAtomically(
    selfUid: string,
    opponentUid: string,
  ): Promise<DuelRoomState | null> {
    if (!SAFE_ID_PATTERN.test(selfUid) || !SAFE_ID_PATTERN.test(opponentUid) || selfUid === opponentUid) {
      return null;
    }

    const roomId = `mm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const selfRef = doc(db, 'matchmakingQueue', selfUid);
    const oppRef = doc(db, 'matchmakingQueue', opponentUid);
    const roomRef = doc(db, 'duelRooms', roomId);

    try {
      const createdRoom = await runTransaction(db, async (tx) => {
        const [selfSnap, oppSnap] = await Promise.all([tx.get(selfRef), tx.get(oppRef)]);
        if (!selfSnap.exists() || !oppSnap.exists()) return null;

        const selfTicket = parseQueueTicketDoc(
          selfSnap.id,
          selfSnap.data() as Record<string, unknown>,
        );
        const oppTicket = parseQueueTicketDoc(
          oppSnap.id,
          oppSnap.data() as Record<string, unknown>,
        );
        if (!selfTicket || !oppTicket) return null;

        const nowMs = Date.now();
        if (!isTicketFresh(selfTicket, nowMs) || !isTicketFresh(oppTicket, nowMs)) {
          return null;
        }

        const roomState = buildRoomStateFromTickets(roomId, selfTicket, oppTicket);

        // 1. Crear sala competitiva en estado `lobby` lista para confirmar "Listo ✓"
        tx.set(roomRef, {
          roomId: roomState.roomId,
          hostUid: roomState.hostUid,
          hostBakeryName: roomState.hostBakeryName,
          hostTagCode: roomState.hostTagCode,
          hostFullTag: roomState.hostFullTag,
          hostCityCode: roomState.hostCityCode,
          hostLevel: roomState.hostLevel,
          hostRankTier: roomState.hostRankTier,
          hostRankDivision: roomState.hostRankDivision,
          hostLp: roomState.hostLp,
          hostElo: roomState.hostElo,
          hostWins: roomState.hostWins,
          hostLosses: roomState.hostLosses,
          hostReady: false,

          guestUid: roomState.guestUid,
          guestBakeryName: roomState.guestBakeryName,
          guestTagCode: roomState.guestTagCode,
          guestFullTag: roomState.guestFullTag,
          guestCityCode: roomState.guestCityCode,
          guestLevel: roomState.guestLevel,
          guestRankTier: roomState.guestRankTier,
          guestRankDivision: roomState.guestRankDivision,
          guestLp: roomState.guestLp,
          guestElo: roomState.guestElo,
          guestWins: roomState.guestWins,
          guestLosses: roomState.guestLosses,
          guestReady: false,

          modeId: roomState.modeId,
          durationSec: roomState.durationSec,
          lpStake: roomState.lpStake,
          cityCode: roomState.cityCode,
          status: 'lobby',
          countdownStartedAt: 0,
          hostLastSeenAt: nowMs,
          guestLastSeenAt: nowMs,
          hostDisconnectedAt: 0,
          guestDisconnectedAt: 0,
          forfeitWinnerUid: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 2. Notificar atómicamente al rival con el ID de la sala creada
        tx.update(oppRef, {
          status: 'matched',
          matchedRoomId: roomId,
          matchedWithUid: selfUid,
          updatedAt: serverTimestamp(),
        });

        // 3. Retirar inmediatamente al anfitrión de la cola
        tx.delete(selfRef);

        return roomState;
      });

      return createdRoom;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `matchmakingQueue/${opponentUid}`);
        } catch {
          // Otro jugador pudo reclamarlo simultáneamente; continuar búsqueda
        }
      }
      return null;
    }
  },

  /**
   * Inicia una sesión de búsqueda clasificatoria en tiempo real:
   * - Registra al jugador en `/matchmakingQueue/{uid}`.
   * - Escucha cambios en su ticket y en la cola activa con `onSnapshot`.
   * - Re-evalúa candidatos periódicamente al ampliarse el margen de ELO (10s, 15s, 25s).
   * - Renueva su heartbeat cada 12s y limpia su ticket si cancela o cierra la pestaña.
   */
  async startRankedSearch(
    player: MatchmakingPlayerInput,
    callbacks: {
      onQueueCountChange?: (activeCount: number) => void;
      onMatchFound: (room: DuelRoomState) => void;
      onError?: (code: 'auth_required' | 'offline' | 'network_error') => void;
    },
  ): Promise<MatchmakingSearchHandle | null> {
    const check = this.canUseLiveMatchmaking();
    if (!check.ok) {
      callbacks.onError?.(check.reason ?? 'network_error');
      return null;
    }

    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid) {
      callbacks.onError?.('auth_required');
      return null;
    }

    const cleanRanked = sanitizeRankedStats(player.rankedStats);
    const cleanName = (player.bakeryName || 'Miga Mía').trim().slice(0, 64) || 'Miga Mía';
    const cleanTagCode = sanitizeTagCode(player.tagCode);
    const cleanFullTag = (player.fullTag || `${cleanName}#${cleanTagCode}`).slice(0, 70);
    const cleanCity = sanitizeCity(player.cityCode);
    const cleanLevel = Math.max(1, Math.min(10000, Math.floor(player.level || 1)));

    const selfTicketRef = doc(db, 'matchmakingQueue', fbUid);
    const startedAtMs = Date.now();

    try {
      // Limpiar cualquier ticket residual previo del mismo usuario antes de entrar
      await deleteDoc(selfTicketRef).catch(() => {});
      await setDoc(selfTicketRef, {
        uid: fbUid,
        bakeryName: cleanName,
        tagCode: cleanTagCode,
        fullTag: cleanFullTag,
        cityCode: cleanCity,
        level: cleanLevel,
        rankTier: cleanRanked.rankTier,
        rankDivision: cleanRanked.rankDivision,
        lp: cleanRanked.lp,
        eloRating: cleanRanked.eloRating,
        wins: cleanRanked.wins,
        losses: cleanRanked.losses,
        status: 'searching',
        matchedRoomId: '',
        matchedWithUid: '',
        joinedAt: serverTimestamp(),
        lastHeartbeatAt: startedAtMs,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, `matchmakingQueue/${fbUid}`);
        } catch {
          // Reportar error amigable
        }
      }
      callbacks.onError?.('network_error');
      return null;
    }

    let disposed = false;
    let claiming = false;
    let latestPool: MatchmakingQueueTicket[] = [];
    let unsubSelf: Unsubscribe | null = null;
    let unsubPool: Unsubscribe | null = null;
    let heartbeatTimer: number | null = null;
    let expandScanTimer: number | null = null;
    let fallbackClaimTimer: number | null = null;

    const cleanupLocal = () => {
      if (unsubSelf) {
        unsubSelf();
        unsubSelf = null;
      }
      if (unsubPool) {
        unsubPool();
        unsubPool = null;
      }
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (expandScanTimer !== null) {
        window.clearInterval(expandScanTimer);
        expandScanTimer = null;
      }
      if (fallbackClaimTimer !== null) {
        window.clearTimeout(fallbackClaimTimer);
        fallbackClaimTimer = null;
      }
      window.removeEventListener('pagehide', onPageHide);
    };

    const onPageHide = () => {
      if (!disposed) {
        disposed = true;
        cleanupLocal();
        void matchmakingService.leaveQueue();
      }
    };
    window.addEventListener('pagehide', onPageHide);

    const resolveMatchFromRoomId = async (roomId: string) => {
      if (disposed || !SAFE_ID_PATTERN.test(roomId)) return;
      disposed = true;
      cleanupLocal();
      // Retirar nuestro ticket ya emparejado para dejar la cola limpia
      void matchmakingService.leaveQueue();

      try {
        const roomSnap = await getDoc(doc(db, 'duelRooms', roomId));
        if (roomSnap.exists()) {
          const d = roomSnap.data() as Record<string, unknown>;
          const hostRanked = sanitizeRankedStats({
            rankTier: isValidRankTier(d.hostRankTier) ? d.hostRankTier : 'masa_madre',
            rankDivision: isValidRankDivision(d.hostRankDivision) ? d.hostRankDivision : 'IV',
            lp: Number(d.hostLp ?? 0),
            eloRating: Number(d.hostElo ?? 1000),
            wins: Number(d.hostWins ?? 0),
            losses: Number(d.hostLosses ?? 0),
          });
          const guestRanked = sanitizeRankedStats({
            rankTier: isValidRankTier(d.guestRankTier) ? d.guestRankTier : 'masa_madre',
            rankDivision: isValidRankDivision(d.guestRankDivision) ? d.guestRankDivision : 'IV',
            lp: Number(d.guestLp ?? 0),
            eloRating: Number(d.guestElo ?? 1000),
            wins: Number(d.guestWins ?? 0),
            losses: Number(d.guestLosses ?? 0),
          });
          const modeId =
            d.modeId === 'precision_rush' ||
            d.modeId === 'artisan_combo' ||
            d.modeId === 'grand_bakeoff'
              ? d.modeId
              : 'artisan_combo';
          const room: DuelRoomState = {
            roomId: roomSnap.id,
            isLiveCloud: true,
            hostUid: String(d.hostUid || ''),
            hostBakeryName: String(d.hostBakeryName || 'Panadería'),
            hostTagCode: sanitizeTagCode(String(d.hostTagCode || '0000')),
            hostFullTag: String(d.hostFullTag || 'Panadería#0000'),
            hostCityCode: sanitizeCity(String(d.hostCityCode || 'mx')),
            hostLevel: Math.max(1, Math.floor(Number(d.hostLevel ?? 1))),
            hostRankTier: hostRanked.rankTier,
            hostRankDivision: hostRanked.rankDivision,
            hostLp: hostRanked.lp,
            hostElo: hostRanked.eloRating,
            hostWins: hostRanked.wins,
            hostLosses: hostRanked.losses,
            hostReady: Boolean(d.hostReady),

            guestUid: String(d.guestUid || ''),
            guestBakeryName: String(d.guestBakeryName || 'Panadería'),
            guestTagCode: sanitizeTagCode(String(d.guestTagCode || '0000')),
            guestFullTag: String(d.guestFullTag || 'Panadería#0000'),
            guestCityCode: sanitizeCity(String(d.guestCityCode || 'mx')),
            guestLevel: Math.max(1, Math.floor(Number(d.guestLevel ?? 1))),
            guestRankTier: guestRanked.rankTier,
            guestRankDivision: guestRanked.rankDivision,
            guestLp: guestRanked.lp,
            guestElo: guestRanked.eloRating,
            guestWins: guestRanked.wins,
            guestLosses: guestRanked.losses,
            guestReady: Boolean(d.guestReady),

            modeId,
            durationSec: Math.max(25, Math.floor(Number(d.durationSec ?? 180))),
            lpStake: Math.max(8, Math.floor(Number(d.lpStake ?? 12))),
            cityCode: sanitizeCity(String(d.cityCode || 'mx')),
            status: 'lobby',
            countdownStartedAt: Math.max(0, Math.floor(Number(d.countdownStartedAt ?? 0))),
            updatedAt: parseTimestampMs(d.updatedAt, Date.now()),
          };
          callbacks.onMatchFound(room);
          return;
        }
      } catch {
        // Fallback silencioso
      }
      callbacks.onError?.('network_error');
    };

    const attemptPairFromPool = async (allowFallbackLargerUid: boolean) => {
      if (disposed || claiming) return;
      const nowMs = Date.now();
      const elapsedSec = (nowMs - startedAtMs) / 1000;
      const { maxEloDiff } = getMatchmakingEloWindow(elapsedSec);
      const best = pickBestOpponent(fbUid, cleanRanked, latestPool, maxEloDiff, nowMs);
      if (!best) return;

      // Desempate determinista: el UID lexicográficamente menor reclama al instante;
      // el mayor espera 1.8s de respaldo por si el menor perdió conexión.
      const isPrimaryInitiator = fbUid < best.uid;
      if (!isPrimaryInitiator && !allowFallbackLargerUid) {
        if (fallbackClaimTimer === null) {
          fallbackClaimTimer = window.setTimeout(() => {
            fallbackClaimTimer = null;
            void attemptPairFromPool(true);
          }, FALLBACK_CLAIM_DELAY_MS);
        }
        return;
      }

      claiming = true;
      try {
        const room = await matchmakingService.claimMatchAtomically(fbUid, best.uid);
        if (room && !disposed) {
          disposed = true;
          cleanupLocal();
          void multiplayerDuelService.setPresenceStatus('in_lobby');
          callbacks.onMatchFound(room);
        }
      } finally {
        claiming = false;
      }
    };

    // 1. Escuchar nuestro propio ticket para detectar emparejamiento asignado por el rival
    unsubSelf = onSnapshot(
      selfTicketRef,
      (snap) => {
        if (disposed || !snap.exists()) return;
        const parsed = parseQueueTicketDoc(snap.id, snap.data() as Record<string, unknown>);
        if (parsed && parsed.status === 'matched' && parsed.matchedRoomId) {
          void resolveMatchFromRoomId(parsed.matchedRoomId);
        }
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.GET, `matchmakingQueue/${fbUid}`);
          } catch {
            // Silencioso
          }
        }
      },
    );

    // 2. Escuchar la cola activa (`status == 'searching'`) en tiempo real
    const poolQuery = query(
      collection(db, 'matchmakingQueue'),
      where('status', '==', 'searching'),
      limit(25),
    );
    unsubPool = onSnapshot(
      poolQuery,
      (snap) => {
        if (disposed) return;
        const nowMs = Date.now();
        const tickets: MatchmakingQueueTicket[] = [];
        for (const docSnap of snap.docs) {
          const parsed = parseQueueTicketDoc(
            docSnap.id,
            docSnap.data() as Record<string, unknown>,
          );
          if (parsed && isTicketFresh(parsed, nowMs)) {
            tickets.push(parsed);
          }
        }
        latestPool = tickets;
        callbacks.onQueueCountChange?.(tickets.length);
        void attemptPairFromPool(false);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'matchmakingQueue');
          } catch {
            // Silencioso
          }
        }
      },
    );

    // 3. Re-evaluar candidatos locales al ampliarse la ventana de ELO (sin lecturas extra)
    expandScanTimer = window.setInterval(() => {
      if (!disposed) {
        void attemptPairFromPool(false);
      }
    }, 3000);

    // 4. Heartbeat liviano cada 12s para mantener activo el ticket y descartar inactivos
    heartbeatTimer = window.setInterval(() => {
      if (disposed || !isNavigatorOnline()) return;
      void updateDoc(selfTicketRef, {
        lastHeartbeatAt: Date.now(),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Si ya fue emparejado o borrado, ignorar sin error
      });
    }, HEARTBEAT_INTERVAL_MS);

    return {
      cancel: async () => {
        if (disposed) return;
        disposed = true;
        cleanupLocal();
        await matchmakingService.leaveQueue();
        void multiplayerDuelService.setPresenceStatus('online');
      },
    };
  },
};

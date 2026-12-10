/**
 * @file weekendCupEventService.ts
 * @description Evento Especial de Fin de Semana ("Copa del Horno Dorado") con ciclo semanal,
 * contador regresivo en vivo, Puntos de Copa por jugar/ganar duelos, 3 hitos de recompensas
 * (cajas de monedas, planos de paredes/muebles premium y marco exclusivo de evento) y
 * sincronización persistente en Cloud Firestore (`/users/{uid}/weekendEvents/{eventId}`) + respaldo local.
 */

import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ShopItemId } from '../types/bakery';
import { BakeryAvatarFrameId } from './seasonRewardsService';

export type WeekendCupMilestoneId = 'cup_m1' | 'cup_m2' | 'cup_m3';

export const VALID_WEEKEND_CUP_MILESTONES: readonly WeekendCupMilestoneId[] = [
  'cup_m1',
  'cup_m2',
  'cup_m3',
] as const;

export interface WeekendCupMilestoneConfig {
  id: WeekendCupMilestoneId;
  order: 1 | 2 | 3;
  requiredDuels: number;
  requiredCupPoints: number;
  rewardCoins: number;
  blueprintItems: ShopItemId[];
  unlockFrameId?: BakeryAvatarFrameId;
  titleEs: string;
  titleEn: string;
  rewardSummaryEs: string;
  rewardSummaryEn: string;
}

export const WEEKEND_CUP_MILESTONES: readonly WeekendCupMilestoneConfig[] = [
  {
    id: 'cup_m1',
    order: 1,
    requiredDuels: 3,
    requiredCupPoints: 60,
    rewardCoins: 650,
    blueprintItems: ['wallArtisanBrick'],
    titleEs: 'Hito 1 · 3 Duelos',
    titleEn: 'Tier 1 · 3 Duels',
    rewardSummaryEs: '+$650 · Plano Pared Ladrillo Artesanal',
    rewardSummaryEn: '+$650 · Artisan Brick Wall Blueprint',
  },
  {
    id: 'cup_m2',
    order: 2,
    requiredDuels: 7,
    requiredCupPoints: 150,
    rewardCoins: 1600,
    blueprintItems: ['wallWindowCounter', 'objCafeTable'],
    titleEs: 'Hito 2 · 7 Duelos',
    titleEn: 'Tier 2 · 7 Duels',
    rewardSummaryEs: '+$1,600 · Pared Ventana + Mesa Café',
    rewardSummaryEn: '+$1,600 · Counter Window Wall + Cafe Table',
  },
  {
    id: 'cup_m3',
    order: 3,
    requiredDuels: 12,
    requiredCupPoints: 260,
    rewardCoins: 3200,
    blueprintItems: ['wallBakeryTile'],
    unlockFrameId: 'event_copa_horno_dorado',
    titleEs: 'Hito 3 · 12 Duelos',
    titleEn: 'Tier 3 · 12 Duels',
    rewardSummaryEs: '+$3,200 · Pared Azulejo + Marco Copa Dorada',
    rewardSummaryEn: '+$3,200 · Bakery Tile Wall + Golden Cup Frame',
  },
] as const;

export const MAX_WEEKEND_CUP_POINTS = 260;

export interface WeekendCupEventProgress {
  eventId: string;
  cupPoints: number;
  duelsPlayed: number;
  duelsWon: number;
  claimedMilestones: WeekendCupMilestoneId[];
  unlockedEventFrame: boolean;
  updatedAt: number;
}

export interface EvaluatedWeekendCupMilestone extends WeekendCupMilestoneConfig {
  unlocked: boolean;
  claimed: boolean;
  canClaim: boolean;
}

export interface WeekendCupTimeWindow {
  eventId: string;
  editionLabelEs: string;
  editionLabelEn: string;
  endsAtMs: number;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const LOCAL_CUP_PREFIX = 'migamia_weekend_cup_v1_';
const LOCAL_CUP_FRAME_PREFIX = 'migamia_weekend_cup_frame_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const EVENT_ID_PATTERN = /^copa_horno_[0-9]{4}_w[0-9]{2}$/;

/**
 * Calcula la edición activa de la Copa del Horno Dorado y el contador regresivo hasta el cierre
 * del ciclo semanal (lunes 00:00 UTC), garantizando una edición siempre jugable y sincronizable.
 */
export function getActiveWeekendCupWindow(nowMs = Date.now()): WeekendCupTimeWindow {
  const now = new Date(nowMs);
  // Calcular número de semana ISO (UTC)
  const temp = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7; // 1=Lun .. 7=Dom
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.max(
    1,
    Math.min(53, Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)),
  );
  const year = temp.getUTCFullYear();
  const weekPadded = String(weekNo).padStart(2, '0');
  const eventId = `copa_horno_${year}_w${weekPadded}`;

  // Próximo lunes 00:00 UTC como cierre de la edición semanal
  const daysUntilNextMonday = 8 - dayNum;
  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilNextMonday, 0, 0, 0, 0),
  );
  const endsAtMs = endDate.getTime();
  const remainingMs = Math.max(0, endsAtMs - nowMs);

  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return {
    eventId,
    editionLabelEs: `Edición Semana ${weekNo}`,
    editionLabelEn: `Week ${weekNo} Edition`,
    endsAtMs,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function isValidWeekendCupEventId(val: unknown): val is string {
  return typeof val === 'string' && EVENT_ID_PATTERN.test(val);
}

export function isValidWeekendCupMilestoneId(val: unknown): val is WeekendCupMilestoneId {
  return (
    typeof val === 'string' &&
    VALID_WEEKEND_CUP_MILESTONES.includes(val as WeekendCupMilestoneId)
  );
}

export function createDefaultWeekendCupProgress(eventId?: string): WeekendCupEventProgress {
  return {
    eventId: eventId || getActiveWeekendCupWindow().eventId,
    cupPoints: 0,
    duelsPlayed: 0,
    duelsWon: 0,
    claimedMilestones: [],
    unlockedEventFrame: false,
    updatedAt: Date.now(),
  };
}

function sanitizeProgress(
  raw: Partial<WeekendCupEventProgress> | null | undefined,
  eventId: string,
): WeekendCupEventProgress {
  const claimedSet = new Set<WeekendCupMilestoneId>();
  if (Array.isArray(raw?.claimedMilestones)) {
    for (const item of raw.claimedMilestones) {
      if (isValidWeekendCupMilestoneId(item)) claimedSet.add(item);
    }
  }
  const parseTs = (val: unknown): number => {
    if (val instanceof Timestamp) return val.toMillis();
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    return Date.now();
  };
  const cupPoints = Math.max(0, Math.min(99999, Math.floor(Number(raw?.cupPoints ?? 0)) || 0));
  const duelsPlayed = Math.max(0, Math.min(9999, Math.floor(Number(raw?.duelsPlayed ?? 0)) || 0));
  const duelsWon = Math.max(
    0,
    Math.min(duelsPlayed, Math.floor(Number(raw?.duelsWon ?? 0)) || 0),
  );
  const unlockedEventFrame =
    Boolean(raw?.unlockedEventFrame) || claimedSet.has('cup_m3');

  return {
    eventId,
    cupPoints,
    duelsPlayed,
    duelsWon,
    claimedMilestones: Array.from(claimedSet),
    unlockedEventFrame,
    updatedAt: parseTs(raw?.updatedAt),
  };
}

export function hasUnlockedWeekendCupFrameLocal(accountId: string | null): boolean {
  try {
    return localStorage.getItem(`${LOCAL_CUP_FRAME_PREFIX}${accountId || 'guest'}`) === '1';
  } catch {
    return false;
  }
}

export function markWeekendCupFrameUnlockedLocal(accountId: string | null): void {
  try {
    localStorage.setItem(`${LOCAL_CUP_FRAME_PREFIX}${accountId || 'guest'}`, '1');
  } catch {
    // Ignorar cuota local
  }
}

export function loadLocalWeekendCupProgress(
  accountId: string | null,
  eventId?: string,
): WeekendCupEventProgress {
  const activeId = eventId || getActiveWeekendCupWindow().eventId;
  const key = `${LOCAL_CUP_PREFIX}${accountId || 'guest'}_${activeId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return createDefaultWeekendCupProgress(activeId);
    const parsed = JSON.parse(raw) as Partial<WeekendCupEventProgress>;
    const clean = sanitizeProgress(parsed, activeId);
    if (clean.unlockedEventFrame) markWeekendCupFrameUnlockedLocal(accountId);
    return clean;
  } catch {
    return createDefaultWeekendCupProgress(activeId);
  }
}

export function saveLocalWeekendCupProgress(
  accountId: string | null,
  record: WeekendCupEventProgress,
): void {
  const clean = sanitizeProgress(record, record.eventId);
  const key = `${LOCAL_CUP_PREFIX}${accountId || 'guest'}_${clean.eventId}`;
  try {
    localStorage.setItem(key, JSON.stringify(clean));
    if (clean.unlockedEventFrame) markWeekendCupFrameUnlockedLocal(accountId);
  } catch {
    // Ignorar cuota local
  }
}

export function evaluateWeekendCupMilestones(
  progress: WeekendCupEventProgress,
): EvaluatedWeekendCupMilestone[] {
  return WEEKEND_CUP_MILESTONES.map((m) => {
    const unlocked =
      progress.duelsPlayed >= m.requiredDuels || progress.cupPoints >= m.requiredCupPoints;
    const claimed = progress.claimedMilestones.includes(m.id);
    return {
      ...m,
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
    };
  });
}

/**
 * Calcula los Puntos de Copa ganados al finalizar un duelo de 10 minijuegos:
 * - Participación: +15 pts
 * - Victoria: +10 pts extra (+25 pts total)
 * - Alta precisión (>= 85%): +5 pts extra
 */
export function calculateCupPointsForDuel(params: {
  won: boolean;
  accuracyPct: number;
}): number {
  let pts = 15;
  if (params.won) pts += 10;
  if (params.accuracyPct >= 85) pts += 5;
  return pts;
}

function getActiveVerifiedFirebaseUid(): string | null {
  try {
    const user = auth.currentUser;
    if (!user || !user.uid || !user.emailVerified || !SAFE_ID_PATTERN.test(user.uid)) {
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

function mergeProgressRecords(
  a: WeekendCupEventProgress,
  b: WeekendCupEventProgress,
): WeekendCupEventProgress {
  const claimed = Array.from(new Set([...a.claimedMilestones, ...b.claimedMilestones]));
  return {
    eventId: a.eventId,
    cupPoints: Math.max(a.cupPoints, b.cupPoints),
    duelsPlayed: Math.max(a.duelsPlayed, b.duelsPlayed),
    duelsWon: Math.max(a.duelsWon, b.duelsWon),
    claimedMilestones: claimed,
    unlockedEventFrame: a.unlockedEventFrame || b.unlockedEventFrame || claimed.includes('cup_m3'),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

async function persistWeekendCupToFirestore(
  fbUid: string,
  record: WeekendCupEventProgress,
): Promise<boolean> {
  if (!isValidWeekendCupEventId(record.eventId)) return false;
  const path = `users/${fbUid}/weekendEvents/${record.eventId}`;
  try {
    await setDoc(doc(db, 'users', fbUid, 'weekendEvents', record.eventId), {
      ownerId: fbUid,
      eventId: record.eventId,
      cupPoints: record.cupPoints,
      duelsPlayed: record.duelsPlayed,
      duelsWon: record.duelsWon,
      claimedMilestones: record.claimedMilestones,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        // Respaldo local ya guardado
      }
    }
    return false;
  }
}

export const weekendCupEventService = {
  async loadProgress(accountId: string | null): Promise<WeekendCupEventProgress> {
    const activeWindow = getActiveWeekendCupWindow();
    const localRec = loadLocalWeekendCupProgress(accountId, activeWindow.eventId);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return localRec;
    }

    const path = `users/${fbUid}/weekendEvents/${activeWindow.eventId}`;
    try {
      const snap = await getDoc(doc(db, 'users', fbUid, 'weekendEvents', activeWindow.eventId));
      if (!snap.exists()) {
        return localRec;
      }
      const cloudRec = sanitizeProgress(
        snap.data() as Partial<WeekendCupEventProgress>,
        activeWindow.eventId,
      );
      const merged = mergeProgressRecords(localRec, cloudRec);
      saveLocalWeekendCupProgress(accountId, merged);
      if (fbUid !== accountId) saveLocalWeekendCupProgress(fbUid, merged);
      if (
        merged.cupPoints > cloudRec.cupPoints ||
        merged.duelsPlayed > cloudRec.duelsPlayed ||
        merged.claimedMilestones.length > cloudRec.claimedMilestones.length
      ) {
        void persistWeekendCupToFirestore(fbUid, merged);
      }
      return merged;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // Respaldo local
        }
      }
      return localRec;
    }
  },

  async recordDuelCompletion(
    accountId: string | null,
    params: { won: boolean; accuracyPct: number },
  ): Promise<{
    pointsEarned: number;
    record: WeekendCupEventProgress;
    syncedToCloud: boolean;
  }> {
    const activeWindow = getActiveWeekendCupWindow();
    const current = loadLocalWeekendCupProgress(accountId, activeWindow.eventId);
    const pointsEarned = calculateCupPointsForDuel(params);
    const next: WeekendCupEventProgress = {
      ...current,
      cupPoints: Math.min(99999, current.cupPoints + pointsEarned),
      duelsPlayed: Math.min(9999, current.duelsPlayed + 1),
      duelsWon: Math.min(9999, current.duelsWon + (params.won ? 1 : 0)),
      updatedAt: Date.now(),
    };
    saveLocalWeekendCupProgress(accountId, next);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) saveLocalWeekendCupProgress(fbUid, next);

    let syncedToCloud = false;
    if (fbUid && isNavigatorOnline()) {
      syncedToCloud = await persistWeekendCupToFirestore(fbUid, next);
    }
    return { pointsEarned, record: next, syncedToCloud };
  },

  async claimMilestone(
    accountId: string | null,
    milestoneId: WeekendCupMilestoneId,
  ): Promise<{
    claimed: boolean;
    rewardCoins: number;
    blueprintItems: ShopItemId[];
    unlockedFrameId?: BakeryAvatarFrameId;
    record: WeekendCupEventProgress;
    syncedToCloud: boolean;
  }> {
    const current = await this.loadProgress(accountId);
    const evaluated = evaluateWeekendCupMilestones(current).find((m) => m.id === milestoneId);
    if (!evaluated || !evaluated.canClaim) {
      return {
        claimed: false,
        rewardCoins: 0,
        blueprintItems: [],
        record: current,
        syncedToCloud: false,
      };
    }

    const nextClaimed = Array.from(new Set([...current.claimedMilestones, milestoneId]));
    const next: WeekendCupEventProgress = {
      ...current,
      claimedMilestones: nextClaimed,
      unlockedEventFrame: current.unlockedEventFrame || Boolean(evaluated.unlockFrameId),
      updatedAt: Date.now(),
    };
    saveLocalWeekendCupProgress(accountId, next);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) saveLocalWeekendCupProgress(fbUid, next);

    let syncedToCloud = false;
    if (fbUid && isNavigatorOnline()) {
      syncedToCloud = await persistWeekendCupToFirestore(fbUid, next);
    }

    return {
      claimed: true,
      rewardCoins: evaluated.rewardCoins,
      blueprintItems: [...evaluated.blueprintItems],
      unlockedFrameId: evaluated.unlockFrameId,
      record: next,
      syncedToCloud,
    };
  },
};

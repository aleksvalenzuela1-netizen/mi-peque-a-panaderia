/**
 * @file seasonRewardsService.ts
 * @description Temporada Competitiva Activa (Temporada 1: Horno Dorado), marcos desbloqueables
 * para foto de perfil, registro del rango máximo alcanzado y cobro persistente en Firestore
 * (`/users/{uid}/seasonProgress/{seasonId}`) + respaldo local.
 */

import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { BakeryTitleId } from './duelMissionsAndTitlesService';
import {
  BakeryRankDivision,
  BakeryRankTier,
  getLadderStepIndex,
  isValidRankDivision,
  isValidRankTier,
  PlayerRankedStats,
  RANK_TIER_ORDER,
} from './rankedEloService';

export type BakeryAvatarFrameId =
  | 'classic'
  | 's1_masa_madre'
  | 's1_hornero'
  | 's1_artesanal'
  | 's1_pastelero'
  | 's1_gran_maestro'
  | 'event_copa_horno_dorado'
  | 'vip_solar_gold'
  | 'vip_imperial_aurora';

export const VALID_AVATAR_FRAMES: readonly BakeryAvatarFrameId[] = [
  'classic',
  's1_masa_madre',
  's1_hornero',
  's1_artesanal',
  's1_pastelero',
  's1_gran_maestro',
  'event_copa_horno_dorado',
  'vip_solar_gold',
  'vip_imperial_aurora',
] as const;

export const DEFAULT_EQUIPPED_FRAME: BakeryAvatarFrameId = 'classic';

export interface AvatarFrameMeta {
  id: BakeryAvatarFrameId;
  requiredTier: BakeryRankTier | null; // null = desbloqueado desde el inicio
  nameEs: string;
  nameEn: string;
  unlockHintEs: string;
  unlockHintEn: string;
  ringGradient: string;
  outerGlow: string;
  accentHex: string;
  ornament: 'none' | 'bronze' | 'steel' | 'gold' | 'emerald' | 'imperial';
  animated?: boolean;
  vipExclusive?: boolean;
  vipSkuId?: string;
}

export const AVATAR_FRAMES_CATALOG: readonly AvatarFrameMeta[] = [
  {
    id: 'classic',
    requiredTier: null,
    nameEs: 'Marco Artesanal',
    nameEn: 'Artisan Frame',
    unlockHintEs: 'Disponible desde el inicio.',
    unlockHintEn: 'Available from the start.',
    ringGradient: 'linear-gradient(135deg, #e5b869 0%, #b4783e 100%)',
    outerGlow: 'rgba(217, 155, 67, 0.25)',
    accentHex: '#d99b43',
    ornament: 'none',
  },
  {
    id: 's1_masa_madre',
    requiredTier: 'masa_madre',
    nameEs: 'Cobre Masa Madre',
    nameEn: 'Sourdough Copper',
    unlockHintEs: 'Temporada 1 · Alcanza Liga Masa Madre.',
    unlockHintEn: 'Season 1 · Reach Sourdough League.',
    ringGradient: 'linear-gradient(135deg, #f3be83 0%, #b46532 50%, #7c3d12 100%)',
    outerGlow: 'rgba(180, 101, 50, 0.4)',
    accentHex: '#c9763c',
    ornament: 'bronze',
  },
  {
    id: 's1_hornero',
    requiredTier: 'hornero',
    nameEs: 'Acero de Hornero',
    nameEn: 'Hearthmaster Steel',
    unlockHintEs: 'Temporada 1 · Alcanza Liga Hornero.',
    unlockHintEn: 'Season 1 · Reach Oven Master League.',
    ringGradient: 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 50%, #475569 100%)',
    outerGlow: 'rgba(148, 163, 184, 0.5)',
    accentHex: '#94a3b8',
    ornament: 'steel',
  },
  {
    id: 's1_artesanal',
    requiredTier: 'panadero_artesanal',
    nameEs: 'Laurel Horno Dorado',
    nameEn: 'Golden Hearth Laurel',
    unlockHintEs: 'Temporada 1 · Alcanza Panadero Artesanal.',
    unlockHintEn: 'Season 1 · Reach Artisan Baker League.',
    ringGradient: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 52%, #b45309 100%)',
    outerGlow: 'rgba(245, 158, 11, 0.55)',
    accentHex: '#f59e0b',
    ornament: 'gold',
  },
  {
    id: 's1_pastelero',
    requiredTier: 'maestro_pastelero',
    nameEs: 'Esmeralda Gourmet',
    nameEn: 'Gourmet Emerald',
    unlockHintEs: 'Temporada 1 · Alcanza Maestro Pastelero.',
    unlockHintEn: 'Season 1 · Reach Master Patissier League.',
    ringGradient: 'linear-gradient(135deg, #a7f3d0 0%, #10b981 48%, #047857 100%)',
    outerGlow: 'rgba(16, 185, 129, 0.52)',
    accentHex: '#10b981',
    ornament: 'emerald',
  },
  {
    id: 's1_gran_maestro',
    requiredTier: 'gran_maestro',
    nameEs: 'Corona Gran Maestro',
    nameEn: 'Grandmaster Crown',
    unlockHintEs: 'Temporada 1 · Alcanza Gran Maestro.',
    unlockHintEn: 'Season 1 · Reach Grandmaster Tier.',
    ringGradient: 'linear-gradient(135deg, #fde047 0%, #ef4444 48%, #991b1b 100%)',
    outerGlow: 'rgba(239, 68, 68, 0.58)',
    accentHex: '#f59e0b',
    ornament: 'imperial',
  },
  {
    id: 'event_copa_horno_dorado',
    requiredTier: null,
    nameEs: 'Copa Horno Dorado',
    nameEn: 'Golden Hearth Cup',
    unlockHintEs: 'Evento Fin de Semana · Completa el Hito 3 de la Copa.',
    unlockHintEn: 'Weekend Event · Claim Milestone 3 of the Golden Hearth Cup.',
    ringGradient: 'linear-gradient(135deg, #fef9c3 0%, #f59e0b 42%, #b45309 78%, #fde047 100%)',
    outerGlow: 'rgba(245, 158, 11, 0.65)',
    accentHex: '#fbbf24',
    ornament: 'imperial',
  },
  {
    id: 'vip_solar_gold',
    requiredTier: null,
    nameEs: 'Halo Solar Dorado (VIP)',
    nameEn: 'Solar Gold Halo (VIP)',
    unlockHintEs: 'Exclusivo VIP · Boutique Premium.',
    unlockHintEn: 'VIP Exclusive · Premium Boutique.',
    ringGradient:
      'conic-gradient(from 0deg, #fef08a 0deg, #f59e0b 90deg, #fffbeb 180deg, #d97706 270deg, #fef08a 360deg)',
    outerGlow: 'rgba(250, 204, 21, 0.78)',
    accentHex: '#fde047',
    ornament: 'gold',
    animated: true,
    vipExclusive: true,
    vipSkuId: 'vip_frame_solar_gold',
  },
  {
    id: 'vip_imperial_aurora',
    requiredTier: null,
    nameEs: 'Corona Imperial Animada (VIP)',
    nameEn: 'Animated Imperial Crown (VIP)',
    unlockHintEs: 'Exclusivo VIP · Boutique Premium.',
    unlockHintEn: 'VIP Exclusive · Premium Boutique.',
    ringGradient:
      'conic-gradient(from 0deg, #fde047 0deg, #e11d48 110deg, #fff7ed 180deg, #7c3aed 265deg, #fde047 360deg)',
    outerGlow: 'rgba(225, 29, 72, 0.72)',
    accentHex: '#fbbf24',
    ornament: 'imperial',
    animated: true,
    vipExclusive: true,
    vipSkuId: 'vip_frame_imperial_aurora',
  },
] as const;

export interface SeasonLeagueRewardTier {
  tier: BakeryRankTier;
  frameId: BakeryAvatarFrameId;
  titleId: BakeryTitleId;
  rewardCoins: number;
  labelEs: string;
  labelEn: string;
}

export const ACTIVE_SEASON_CONFIG = {
  seasonId: 's1_horno_dorado',
  seasonNumber: 1,
  titleEs: 'Temporada 1: Horno Dorado',
  titleEn: 'Season 1: Golden Hearth',
  subtitleEs: 'Sube de liga para desbloquear marcos de perfil, títulos exclusivos y monedas.',
  subtitleEn: 'Climb leagues to unlock profile frames, exclusive titles & bonus coins.',
  statusLabelEs: 'Temporada Activa',
  statusLabelEn: 'Active Season',
} as const;

export const SEASON_1_LEAGUE_REWARDS: readonly SeasonLeagueRewardTier[] = [
  {
    tier: 'masa_madre',
    frameId: 's1_masa_madre',
    titleId: 'panadero_madrugador',
    rewardCoins: 250,
    labelEs: 'Liga Masa Madre',
    labelEn: 'Sourdough League',
  },
  {
    tier: 'hornero',
    frameId: 's1_hornero',
    titleId: 'hornero_implacable',
    rewardCoins: 600,
    labelEs: 'Liga Hornero',
    labelEn: 'Oven Master League',
  },
  {
    tier: 'panadero_artesanal',
    frameId: 's1_artesanal',
    titleId: 'maestro_pastelero',
    rewardCoins: 1200,
    labelEs: 'Panadero Artesanal',
    labelEn: 'Artisan Baker League',
  },
  {
    tier: 'maestro_pastelero',
    frameId: 's1_pastelero',
    titleId: 'mano_de_oro',
    rewardCoins: 2200,
    labelEs: 'Maestro Pastelero',
    labelEn: 'Master Patissier',
  },
  {
    tier: 'gran_maestro',
    frameId: 's1_gran_maestro',
    titleId: 'leyenda_horno',
    rewardCoins: 4000,
    labelEs: 'Gran Maestro',
    labelEn: 'Grandmaster',
  },
] as const;

export interface SeasonProgressRecord {
  seasonId: string;
  peakRankTier: BakeryRankTier;
  peakRankDivision: BakeryRankDivision;
  claimedTiers: BakeryRankTier[];
  updatedAt: number;
}

export interface EvaluatedSeasonReward extends SeasonLeagueRewardTier {
  unlocked: boolean;
  claimed: boolean;
  canClaim: boolean;
  frameMeta: AvatarFrameMeta;
}

export interface EvaluatedAvatarFrame extends AvatarFrameMeta {
  unlocked: boolean;
}

const LOCAL_FRAME_PREFIX = 'migamia_equipped_frame_v1_';
const LOCAL_SEASON_PREFIX = 'migamia_season_progress_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidAvatarFrameId(val: unknown): val is BakeryAvatarFrameId {
  return typeof val === 'string' && VALID_AVATAR_FRAMES.includes(val as BakeryAvatarFrameId);
}

export function getAvatarFrameMeta(id?: BakeryAvatarFrameId | string | null): AvatarFrameMeta {
  if (isValidAvatarFrameId(id)) {
    return AVATAR_FRAMES_CATALOG.find((item) => item.id === id) ?? AVATAR_FRAMES_CATALOG[0];
  }
  return AVATAR_FRAMES_CATALOG[0];
}

export function getTierOrderIndex(tier: BakeryRankTier): number {
  const idx = RANK_TIER_ORDER.indexOf(tier);
  return idx >= 0 ? idx : 0;
}

export function loadLocalEquippedFrame(accountId: string | null): BakeryAvatarFrameId {
  const key = `${LOCAL_FRAME_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (isValidAvatarFrameId(raw)) return raw;
  } catch {
    // Fallback
  }
  return DEFAULT_EQUIPPED_FRAME;
}

export function saveLocalEquippedFrame(
  accountId: string | null,
  frameId: BakeryAvatarFrameId,
): void {
  const key = `${LOCAL_FRAME_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(key, isValidAvatarFrameId(frameId) ? frameId : DEFAULT_EQUIPPED_FRAME);
  } catch {
    // Ignorar cuota local
  }
}

export function createDefaultSeasonProgress(
  currentStats?: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
): SeasonProgressRecord {
  return {
    seasonId: ACTIVE_SEASON_CONFIG.seasonId,
    peakRankTier: currentStats?.rankTier ?? 'masa_madre',
    peakRankDivision: currentStats?.rankDivision ?? 'IV',
    claimedTiers: [],
    updatedAt: Date.now(),
  };
}

function sanitizeSeasonProgress(
  raw: Partial<SeasonProgressRecord> | null | undefined,
  fallbackStats?: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
): SeasonProgressRecord {
  const baseTier: BakeryRankTier = isValidRankTier(raw?.peakRankTier)
    ? raw.peakRankTier
    : fallbackStats?.rankTier ?? 'masa_madre';
  const baseDiv: BakeryRankDivision = isValidRankDivision(raw?.peakRankDivision)
    ? raw.peakRankDivision
    : baseTier === 'gran_maestro'
      ? 'APEX'
      : fallbackStats?.rankDivision ?? 'IV';

  let peakTier = baseTier;
  let peakDiv = baseDiv;
  if (fallbackStats) {
    const curIdx = getLadderStepIndex(fallbackStats.rankTier, fallbackStats.rankDivision);
    const savedIdx = getLadderStepIndex(baseTier, baseDiv);
    if (curIdx > savedIdx) {
      peakTier = fallbackStats.rankTier;
      peakDiv = fallbackStats.rankDivision;
    }
  }

  const claimedSet = new Set<BakeryRankTier>();
  if (Array.isArray(raw?.claimedTiers)) {
    for (const item of raw.claimedTiers) {
      if (isValidRankTier(item)) claimedSet.add(item);
    }
  }

  const parseTs = (val: unknown): number => {
    if (val instanceof Timestamp) return val.toMillis();
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    return Date.now();
  };

  return {
    seasonId: ACTIVE_SEASON_CONFIG.seasonId,
    peakRankTier: peakTier,
    peakRankDivision: peakTier === 'gran_maestro' ? 'APEX' : peakDiv,
    claimedTiers: Array.from(claimedSet),
    updatedAt: parseTs(raw?.updatedAt),
  };
}

export function loadLocalSeasonProgress(
  accountId: string | null,
  currentStats?: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
): SeasonProgressRecord {
  const key = `${LOCAL_SEASON_PREFIX}${accountId || 'guest'}_${ACTIVE_SEASON_CONFIG.seasonId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return createDefaultSeasonProgress(currentStats);
    const parsed = JSON.parse(raw) as Partial<SeasonProgressRecord>;
    return sanitizeSeasonProgress(parsed, currentStats);
  } catch {
    return createDefaultSeasonProgress(currentStats);
  }
}

export function saveLocalSeasonProgress(
  accountId: string | null,
  record: SeasonProgressRecord,
): void {
  const key = `${LOCAL_SEASON_PREFIX}${accountId || 'guest'}_${ACTIVE_SEASON_CONFIG.seasonId}`;
  try {
    localStorage.setItem(key, JSON.stringify(sanitizeSeasonProgress(record)));
  } catch {
    // Ignorar cuota local
  }
}

/**
 * Evalúa las 5 recompensas de Temporada 1 según el rango máximo alcanzado por el jugador.
 */
export function evaluateSeasonRewards(
  progress: SeasonProgressRecord,
  currentTier?: BakeryRankTier,
): EvaluatedSeasonReward[] {
  const peakIdx = Math.max(
    getTierOrderIndex(progress.peakRankTier),
    currentTier ? getTierOrderIndex(currentTier) : 0,
  );
  return SEASON_1_LEAGUE_REWARDS.map((item) => {
    const reqIdx = getTierOrderIndex(item.tier);
    const unlocked = peakIdx >= reqIdx;
    const claimed = progress.claimedTiers.includes(item.tier);
    return {
      ...item,
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
      frameMeta: getAvatarFrameMeta(item.frameId),
    };
  });
}

/**
 * Evalúa qué marcos de foto de perfil están desbloqueados para equipar.
 */
export function evaluatePlayerFrames(
  currentTier: BakeryRankTier,
  peakTier?: BakeryRankTier,
  unlockedEventFrames?: ReadonlyArray<string>,
): EvaluatedAvatarFrame[] {
  const highestIdx = Math.max(
    getTierOrderIndex(currentTier),
    peakTier ? getTierOrderIndex(peakTier) : 0,
  );
  const eventSet = new Set(unlockedEventFrames ?? []);
  return AVATAR_FRAMES_CATALOG.map((frame) => {
    if (frame.id === 'event_copa_horno_dorado' || frame.vipExclusive) {
      return {
        ...frame,
        unlocked: eventSet.has(frame.id) || Boolean(frame.vipSkuId && eventSet.has(frame.vipSkuId)),
      };
    }
    const unlocked =
      frame.requiredTier === null || highestIdx >= getTierOrderIndex(frame.requiredTier);
    return { ...frame, unlocked };
  });
}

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

function mergeSeasonRecords(
  a: SeasonProgressRecord,
  b: SeasonProgressRecord,
): SeasonProgressRecord {
  const idxA = getLadderStepIndex(a.peakRankTier, a.peakRankDivision);
  const idxB = getLadderStepIndex(b.peakRankTier, b.peakRankDivision);
  const useA = idxA >= idxB;
  return {
    seasonId: ACTIVE_SEASON_CONFIG.seasonId,
    peakRankTier: useA ? a.peakRankTier : b.peakRankTier,
    peakRankDivision: useA ? a.peakRankDivision : b.peakRankDivision,
    claimedTiers: Array.from(new Set([...a.claimedTiers, ...b.claimedTiers])),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

async function persistSeasonProgressToFirestore(
  fbUid: string,
  record: SeasonProgressRecord,
): Promise<boolean> {
  const path = `users/${fbUid}/seasonProgress/${ACTIVE_SEASON_CONFIG.seasonId}`;
  try {
    await setDoc(doc(db, 'users', fbUid, 'seasonProgress', ACTIVE_SEASON_CONFIG.seasonId), {
      ownerId: fbUid,
      seasonId: ACTIVE_SEASON_CONFIG.seasonId,
      peakRankTier: record.peakRankTier,
      peakRankDivision: record.peakRankDivision,
      claimedTiers: record.claimedTiers,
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

export const seasonRewardsService = {
  /**
   * Carga y sincroniza el progreso de Temporada 1 (rango máximo + ligas reclamadas).
   */
  async loadSeasonProgress(
    accountId: string | null,
    currentStats?: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
  ): Promise<SeasonProgressRecord> {
    const localRec = loadLocalSeasonProgress(accountId, currentStats);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return localRec;
    }

    const path = `users/${fbUid}/seasonProgress/${ACTIVE_SEASON_CONFIG.seasonId}`;
    try {
      const snap = await getDoc(
        doc(db, 'users', fbUid, 'seasonProgress', ACTIVE_SEASON_CONFIG.seasonId),
      );
      if (!snap.exists()) {
        // Si el jugador ya subió más allá del rango inicial, persistir su progreso inicial
        saveLocalSeasonProgress(accountId, localRec);
        return localRec;
      }
      const cloudRec = sanitizeSeasonProgress(
        snap.data() as Partial<SeasonProgressRecord>,
        currentStats,
      );
      const merged = mergeSeasonRecords(localRec, cloudRec);
      saveLocalSeasonProgress(accountId, merged);
      if (fbUid !== accountId) saveLocalSeasonProgress(fbUid, merged);

      // Si el rango actual superó al pico en la nube, actualizar pico en Firestore
      const cloudIdx = getLadderStepIndex(cloudRec.peakRankTier, cloudRec.peakRankDivision);
      const mergedIdx = getLadderStepIndex(merged.peakRankTier, merged.peakRankDivision);
      if (mergedIdx > cloudIdx) {
        void persistSeasonProgressToFirestore(fbUid, merged);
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

  /**
   * Actualiza el rango máximo de la temporada cuando el jugador sube de división o liga.
   */
  async syncPeakRank(
    accountId: string | null,
    currentStats: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
  ): Promise<SeasonProgressRecord> {
    const current = loadLocalSeasonProgress(accountId, currentStats);
    const nextIdx = getLadderStepIndex(currentStats.rankTier, currentStats.rankDivision);
    const curIdx = getLadderStepIndex(current.peakRankTier, current.peakRankDivision);
    if (nextIdx <= curIdx) {
      return current;
    }
    const updated: SeasonProgressRecord = {
      ...current,
      peakRankTier: currentStats.rankTier,
      peakRankDivision: currentStats.rankDivision,
      updatedAt: Date.now(),
    };
    saveLocalSeasonProgress(accountId, updated);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) saveLocalSeasonProgress(fbUid, updated);
    if (fbUid && isNavigatorOnline()) {
      await persistSeasonProgressToFirestore(fbUid, updated);
    }
    return updated;
  },

  /**
   * Reclama la recompensa de Temporada 1 correspondiente a una liga desbloqueada.
   */
  async claimLeagueReward(
    accountId: string | null,
    tier: BakeryRankTier,
    currentStats?: Pick<PlayerRankedStats, 'rankTier' | 'rankDivision'>,
  ): Promise<{
    claimed: boolean;
    rewardCoins: number;
    unlockedFrameId: BakeryAvatarFrameId;
    syncedToCloud: boolean;
    record: SeasonProgressRecord;
  }> {
    const current = await this.loadSeasonProgress(accountId, currentStats);
    const evaluated = evaluateSeasonRewards(current, currentStats?.rankTier).find(
      (item) => item.tier === tier,
    );
    if (!evaluated || !evaluated.canClaim) {
      return {
        claimed: false,
        rewardCoins: 0,
        unlockedFrameId: evaluated?.frameId ?? DEFAULT_EQUIPPED_FRAME,
        syncedToCloud: false,
        record: current,
      };
    }

    const next: SeasonProgressRecord = {
      ...current,
      claimedTiers: Array.from(new Set([...current.claimedTiers, tier])),
      updatedAt: Date.now(),
    };
    saveLocalSeasonProgress(accountId, next);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) saveLocalSeasonProgress(fbUid, next);

    let syncedToCloud = false;
    if (fbUid && isNavigatorOnline()) {
      syncedToCloud = await persistSeasonProgressToFirestore(fbUid, next);
    }

    return {
      claimed: true,
      rewardCoins: evaluated.rewardCoins,
      unlockedFrameId: evaluated.frameId,
      syncedToCloud,
      record: next,
    };
  },
};

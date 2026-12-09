/**
 * @file rankedEloService.ts
 * @description Sistema competitivo de Rangos, Divisiones y ELO (0 a 100 LP) con temática de panadería,
 * cálculo de ascensos/descensos, y sincronización persistente en Cloud Firestore (`/bakeryProfiles/{uid}`).
 */

import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export type BakeryRankTier =
  | 'masa_madre'
  | 'hornero'
  | 'panadero_artesanal'
  | 'maestro_pastelero'
  | 'gran_maestro';

export type BakeryRankDivision = 'IV' | 'III' | 'II' | 'I' | 'APEX';

export interface PlayerRankedStats {
  rankTier: BakeryRankTier;
  rankDivision: BakeryRankDivision;
  lp: number;
  eloRating: number;
  wins: number;
  losses: number;
}

export interface RankTierMeta {
  id: BakeryRankTier;
  nameEs: string;
  nameEn: string;
  subtitleEs: string;
  subtitleEn: string;
  hasDivisions: boolean;
  primaryColor: string;
  secondaryColor: string;
  borderColor: string;
  bgTint: string;
  textColor: string;
  baseElo: number;
}

export interface RankedDuelDeltaResult {
  before: PlayerRankedStats;
  after: PlayerRankedStats;
  lpDelta: number;
  eloDelta: number;
  rankChange: 'promoted' | 'demoted' | 'unchanged';
  barStartLp: number;
  barEndLp: number;
}

export const RANK_TIER_ORDER: readonly BakeryRankTier[] = [
  'masa_madre',
  'hornero',
  'panadero_artesanal',
  'maestro_pastelero',
  'gran_maestro',
] as const;

export const DIVISION_ORDER: readonly Exclude<BakeryRankDivision, 'APEX'>[] = [
  'IV',
  'III',
  'II',
  'I',
] as const;

export const RANK_TIERS_META: Record<BakeryRankTier, RankTierMeta> = {
  masa_madre: {
    id: 'masa_madre',
    nameEs: 'Masa Madre',
    nameEn: 'Sourdough',
    subtitleEs: 'Liga de Fermentación',
    subtitleEn: 'Fermentation League',
    hasDivisions: true,
    primaryColor: '#b46532',
    secondaryColor: '#e5a96d',
    borderColor: '#b46532',
    bgTint: '#fdf3e7',
    textColor: '#7c3d12',
    baseElo: 1000,
  },
  hornero: {
    id: 'hornero',
    nameEs: 'Hornero',
    nameEn: 'Oven Master',
    subtitleEs: 'Liga de Brasa y Corteza',
    subtitleEn: 'Hearth & Crust League',
    hasDivisions: true,
    primaryColor: '#64748b',
    secondaryColor: '#cbd5e1',
    borderColor: '#64748b',
    bgTint: '#f1f5f9',
    textColor: '#334155',
    baseElo: 1200,
  },
  panadero_artesanal: {
    id: 'panadero_artesanal',
    nameEs: 'Panadero Artesanal',
    nameEn: 'Artisan Baker',
    subtitleEs: 'Liga Dorada de Obradores',
    subtitleEn: 'Golden Hearth League',
    hasDivisions: true,
    primaryColor: '#d97706',
    secondaryColor: '#fcd34d',
    borderColor: '#d97706',
    bgTint: '#fffbeb',
    textColor: '#92400e',
    baseElo: 1450,
  },
  maestro_pastelero: {
    id: 'maestro_pastelero',
    nameEs: 'Maestro Pastelero',
    nameEn: 'Master Patissier',
    subtitleEs: 'Liga Esmeralda Gourmet',
    subtitleEn: 'Emerald Gourmet League',
    hasDivisions: true,
    primaryColor: '#059669',
    secondaryColor: '#6ee7b7',
    borderColor: '#059669',
    bgTint: '#ecfdf5',
    textColor: '#065f46',
    baseElo: 1750,
  },
  gran_maestro: {
    id: 'gran_maestro',
    nameEs: 'Chef de Élite · Gran Maestro',
    nameEn: 'Elite Chef · Grandmaster',
    subtitleEs: 'Cúspide Competitiva',
    subtitleEn: 'Apex Competitive Tier',
    hasDivisions: false,
    primaryColor: '#b91c1c',
    secondaryColor: '#fbbf24',
    borderColor: '#b91c1c',
    bgTint: '#fef2f2',
    textColor: '#991b1b',
    baseElo: 2100,
  },
};

export const DEFAULT_RANKED_STATS: PlayerRankedStats = {
  rankTier: 'masa_madre',
  rankDivision: 'IV',
  lp: 0,
  eloRating: 1000,
  wins: 0,
  losses: 0,
};

interface LadderStep {
  tier: BakeryRankTier;
  division: BakeryRankDivision;
}

const LADDER_STEPS: readonly LadderStep[] = [
  { tier: 'masa_madre', division: 'IV' },
  { tier: 'masa_madre', division: 'III' },
  { tier: 'masa_madre', division: 'II' },
  { tier: 'masa_madre', division: 'I' },
  { tier: 'hornero', division: 'IV' },
  { tier: 'hornero', division: 'III' },
  { tier: 'hornero', division: 'II' },
  { tier: 'hornero', division: 'I' },
  { tier: 'panadero_artesanal', division: 'IV' },
  { tier: 'panadero_artesanal', division: 'III' },
  { tier: 'panadero_artesanal', division: 'II' },
  { tier: 'panadero_artesanal', division: 'I' },
  { tier: 'maestro_pastelero', division: 'IV' },
  { tier: 'maestro_pastelero', division: 'III' },
  { tier: 'maestro_pastelero', division: 'II' },
  { tier: 'maestro_pastelero', division: 'I' },
  { tier: 'gran_maestro', division: 'APEX' },
];

const LOCAL_RANKED_STORAGE_PREFIX = 'migamia_ranked_elo_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function isValidRankTier(value: unknown): value is BakeryRankTier {
  return typeof value === 'string' && RANK_TIER_ORDER.includes(value as BakeryRankTier);
}

export function isValidRankDivision(value: unknown): value is BakeryRankDivision {
  return (
    value === 'IV' ||
    value === 'III' ||
    value === 'II' ||
    value === 'I' ||
    value === 'APEX'
  );
}

export function sanitizeRankedStats(raw?: Partial<PlayerRankedStats> | null): PlayerRankedStats {
  const rankTier: BakeryRankTier = isValidRankTier(raw?.rankTier)
    ? raw.rankTier
    : DEFAULT_RANKED_STATS.rankTier;
  const rankDivision: BakeryRankDivision =
    rankTier === 'gran_maestro'
      ? 'APEX'
      : isValidRankDivision(raw?.rankDivision) && raw.rankDivision !== 'APEX'
        ? raw.rankDivision
        : 'IV';
  const maxLp = rankTier === 'gran_maestro' ? 9999 : 99;
  const lp = Math.floor(clamp(Number(raw?.lp ?? 0), 0, maxLp));
  const eloRating = Math.floor(clamp(Number(raw?.eloRating ?? 1000), 400, 4000));
  const wins = Math.floor(clamp(Number(raw?.wins ?? 0), 0, 100000));
  const losses = Math.floor(clamp(Number(raw?.losses ?? 0), 0, 100000));

  return {
    rankTier,
    rankDivision,
    lp,
    eloRating,
    wins,
    losses,
  };
}

export function getLadderStepIndex(tier: BakeryRankTier, division: BakeryRankDivision): number {
  const idx = LADDER_STEPS.findIndex(
    (step) => step.tier === tier && (tier === 'gran_maestro' || step.division === division),
  );
  return idx >= 0 ? idx : 0;
}

export function formatRankLabel(
  tier: BakeryRankTier,
  division: BakeryRankDivision,
  lang: 'es' | 'en' = 'es',
): string {
  const meta = RANK_TIERS_META[tier] ?? RANK_TIERS_META.masa_madre;
  const baseName = lang === 'en' ? meta.nameEn : meta.nameEs;
  if (!meta.hasDivisions || division === 'APEX') {
    return baseName;
  }
  return `${baseName} ${division}`;
}

export function getShortRankLabel(
  tier: BakeryRankTier,
  division: BakeryRankDivision,
  lang: 'es' | 'en' = 'es',
): string {
  if (tier === 'gran_maestro') {
    return lang === 'en' ? 'Grandmaster' : 'Gran Maestro';
  }
  if (tier === 'panadero_artesanal') {
    return lang === 'en' ? `Artisan ${division}` : `Artesanal ${division}`;
  }
  if (tier === 'maestro_pastelero') {
    return lang === 'en' ? `Patissier ${division}` : `Pastelero ${division}`;
  }
  return formatRankLabel(tier, division, lang);
}

/**
 * Estima el rango/ELO coherente para un rival de ciudad o comunidad que aún no tenga estadísticas guardadas.
 */
export function deriveRivalRankedStats(level: number, seedHash = 0): PlayerRankedStats {
  const safeLv = Math.max(1, Math.floor(level || 1));
  const stepIdx = clamp(Math.floor((safeLv - 1) * 1.15) + (seedHash % 2), 0, LADDER_STEPS.length - 1);
  const step = LADDER_STEPS[stepIdx];
  const lp = step.tier === 'gran_maestro' ? 120 + (safeLv * 13) % 240 : (safeLv * 17 + seedHash * 11) % 88;
  const eloRating = clamp(960 + stepIdx * 78 + Math.round(lp * 0.6), 950, 2500);
  const wins = Math.max(1, safeLv * 2 + (seedHash % 5));
  const losses = Math.max(0, Math.floor(safeLv * 1.1));
  return {
    rankTier: step.tier,
    rankDivision: step.division,
    lp,
    eloRating,
    wins,
    losses,
  };
}

export const RANKED_WIN_LP_GAIN = 12;
export const RANKED_LOSS_LP_BASE = 8;
export const RANKED_TIE_LP_GAIN = 4;

/**
 * Calcula los puntos de liga (LP) en juego estimados antes de entrar al duelo (para mostrar en el Lobby).
 * Recompensa base: +12 LP por victoria y -8 LP por derrota (coherente con el ascenso a los 100 LP).
 */
export function previewMatchLpStake(
  playerElo: number,
  rivalElo: number,
): { winLp: number; lossLp: number } {
  const expected = 1 / (1 + Math.pow(10, (rivalElo - playerElo) / 400));
  const winLp = RANKED_WIN_LP_GAIN;
  const lossLp = Math.round(clamp(RANKED_LOSS_LP_BASE + (expected - 0.5) * 2, 7, 9));
  return { winLp, lossLp };
}

/**
 * Aplica el resultado de un duelo competitivo al rango y ELO del jugador:
 * - Victoria: +12 LP fijos por victoria. Al llegar o superar 100 LP asciende automáticamente de
 *   división/liga conservando el excedente exacto (ej. 96 LP + 12 LP = 108 -> sube y queda en 8 LP).
 * - Derrota: -8 LP base (-7 LP con alta precisión >= 88%, hasta -9 LP). Al bajar de 0 LP desciende
 *   de división (quedando en 75 LP), sin bajar jamás de Masa Madre IV · 0 LP.
 * - Empate: +4 LP y +2 ELO (también asciende conservando excedente si llega a 100 LP).
 */
export function computeRankedDuelOutcome(params: {
  current: PlayerRankedStats;
  rivalElo: number;
  outcome: 'win' | 'loss' | 'tie';
  accuracyPct: number;
}): RankedDuelDeltaResult {
  const before = sanitizeRankedStats(params.current);
  const expected = 1 / (1 + Math.pow(10, (params.rivalElo - before.eloRating) / 400));
  const currentIdx = getLadderStepIndex(before.rankTier, before.rankDivision);
  const perfBonus = params.accuracyPct >= 90 ? 3 : params.accuracyPct >= 80 ? 1 : 0;

  if (params.outcome === 'tie') {
    const lpDelta = RANKED_TIE_LP_GAIN;
    const eloDelta = 2;
    let nextIdx = currentIdx;
    let nextLp = before.lp + lpDelta;
    let rankChange: 'promoted' | 'demoted' | 'unchanged' = 'unchanged';

    if (before.rankTier !== 'gran_maestro' && nextLp >= 100 && currentIdx < LADDER_STEPS.length - 1) {
      nextIdx = currentIdx + 1;
      nextLp = nextLp - 100;
      rankChange = 'promoted';
    }

    const nextStep = LADDER_STEPS[nextIdx];
    const after: PlayerRankedStats = {
      rankTier: nextStep.tier,
      rankDivision: nextStep.division,
      lp: nextStep.tier === 'gran_maestro' ? Math.min(9999, nextLp) : Math.min(99, nextLp),
      eloRating: clamp(before.eloRating + eloDelta, 400, 4000),
      wins: before.wins,
      losses: before.losses,
    };

    return {
      before,
      after,
      lpDelta,
      eloDelta,
      rankChange,
      barStartLp: Math.min(100, before.lp),
      barEndLp: Math.min(100, after.lp),
    };
  }

  if (params.outcome === 'win') {
    const lpDelta = RANKED_WIN_LP_GAIN;
    const eloDelta = Math.round(clamp(16 + (1 - expected) * 8 + perfBonus, 12, 26));

    let nextIdx = currentIdx;
    let nextLp = before.lp + lpDelta;
    let rankChange: 'promoted' | 'demoted' | 'unchanged' = 'unchanged';

    if (before.rankTier !== 'gran_maestro' && nextLp >= 100 && currentIdx < LADDER_STEPS.length - 1) {
      nextIdx = currentIdx + 1;
      nextLp = nextLp - 100;
      rankChange = 'promoted';
    }

    const nextStep = LADDER_STEPS[nextIdx];
    const after: PlayerRankedStats = {
      rankTier: nextStep.tier,
      rankDivision: nextStep.division,
      lp: nextStep.tier === 'gran_maestro' ? Math.min(9999, nextLp) : Math.min(99, nextLp),
      eloRating: clamp(before.eloRating + eloDelta, 400, 4000),
      wins: before.wins + 1,
      losses: before.losses,
    };

    return {
      before,
      after,
      lpDelta,
      eloDelta,
      rankChange,
      barStartLp: Math.min(100, before.lp),
      barEndLp: Math.min(100, after.lp),
    };
  }

  // Derrota coherente con +12 LP por victoria: -7 a -9 LP (-8 LP base)
  const perfShield = params.accuracyPct >= 88 ? 1 : 0;
  const rawLossLp = RANKED_LOSS_LP_BASE + (expected - 0.5) * 2 - perfShield;
  const lpLossMagnitude = Math.round(clamp(rawLossLp, 7, 9));
  const eloDelta = -Math.round(clamp(14 * expected + 5, 8, 20));

  let nextIdx = currentIdx;
  let nextLp = before.lp - lpLossMagnitude;
  let rankChange: 'promoted' | 'demoted' | 'unchanged' = 'unchanged';

  if (nextLp < 0) {
    if (currentIdx > 0) {
      nextIdx = currentIdx - 1;
      nextLp = 75;
      rankChange = 'demoted';
    } else {
      // Nunca baja del rango mínimo inicial (Masa Madre IV · 0 LP)
      nextLp = 0;
      rankChange = 'unchanged';
    }
  }

  const nextStep = LADDER_STEPS[nextIdx];
  const after: PlayerRankedStats = {
    rankTier: nextStep.tier,
    rankDivision: nextStep.division,
    lp: nextStep.tier === 'gran_maestro' ? Math.min(9999, nextLp) : Math.min(99, nextLp),
    eloRating: clamp(before.eloRating + eloDelta, 600, 4000),
    wins: before.wins,
    losses: before.losses + 1,
  };

  return {
    before,
    after,
    lpDelta: -lpLossMagnitude,
    eloDelta,
    rankChange,
    barStartLp: Math.min(100, before.lp),
    barEndLp: Math.min(100, after.lp),
  };
}

export function loadLocalRankedStats(accountId: string | null): PlayerRankedStats {
  const key = `${LOCAL_RANKED_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_RANKED_STATS };
    const parsed = JSON.parse(raw) as Partial<PlayerRankedStats>;
    return sanitizeRankedStats(parsed);
  } catch {
    return { ...DEFAULT_RANKED_STATS };
  }
}

export function saveLocalRankedStats(accountId: string | null, stats: PlayerRankedStats): void {
  const key = `${LOCAL_RANKED_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(key, JSON.stringify(sanitizeRankedStats(stats)));
  } catch {
    // Ignorar errores de cuota local
  }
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

export const rankedEloService = {
  /**
   * Carga las estadísticas competitivas del perfil en Firestore (`/bakeryProfiles/{uid}`),
   * sincronizando con respaldo local para acceso instantáneo.
   */
  async loadPlayerRankedStats(accountId: string | null): Promise<PlayerRankedStats> {
    const localStats = loadLocalRankedStats(accountId);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return localStats;
    }

    const path = `bakeryProfiles/${fbUid}`;
    try {
      const snap = await getDoc(doc(db, 'bakeryProfiles', fbUid));
      if (!snap.exists()) {
        return localStats;
      }
      const d = snap.data();
      if (isValidRankTier(d.rankTier)) {
        const cloudStats = sanitizeRankedStats({
          rankTier: d.rankTier,
          rankDivision: d.rankDivision,
          lp: d.lp,
          eloRating: d.eloRating,
          wins: d.wins,
          losses: d.losses,
        });
        saveLocalRankedStats(accountId, cloudStats);
        if (fbUid !== accountId) saveLocalRankedStats(fbUid, cloudStats);
        return cloudStats;
      }
      return localStats;
    } catch (err) {
      const msg = String((err as { message?: unknown })?.message || '').toLowerCase();
      if (msg.includes('permission')) {
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // Mantener respaldo local
        }
      }
      return localStats;
    }
  },

  /**
   * Guarda el rango, división, LP, ELO y victorias/derrotas actualizados en Firestore (`/bakeryProfiles/{uid}`).
   */
  async savePlayerRankedStats(
    accountId: string | null,
    stats: PlayerRankedStats,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const clean = sanitizeRankedStats(stats);
    saveLocalRankedStats(accountId, clean);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalRankedStats(fbUid, clean);
    }

    if (!fbUid || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          rankTier: clean.rankTier,
          rankDivision: clean.rankDivision,
          lp: clean.lp,
          eloRating: clean.eloRating,
          wins: clean.wins,
          losses: clean.losses,
          updatedAt: serverTimestamp(),
        });
        return { ok: true, syncedToCloud: true };
      }
      return { ok: true, syncedToCloud: false };
    } catch (err) {
      const msg = String((err as { message?: unknown })?.message || '').toLowerCase();
      if (msg.includes('permission')) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Seguir con respaldo local
        }
      }
      return { ok: false, syncedToCloud: false };
    }
  },

  /**
   * Calcula y persiste el nuevo rango/LP tras finalizar un duelo competitivo.
   */
  async recordRankedDuelOutcome(params: {
    accountId: string | null;
    currentStats?: PlayerRankedStats | null;
    rivalElo: number;
    outcome: 'win' | 'loss' | 'tie';
    accuracyPct: number;
  }): Promise<RankedDuelDeltaResult & { syncedToCloud: boolean }> {
    const base = params.currentStats
      ? sanitizeRankedStats(params.currentStats)
      : loadLocalRankedStats(params.accountId);
    const delta = computeRankedDuelOutcome({
      current: base,
      rivalElo: params.rivalElo,
      outcome: params.outcome,
      accuracyPct: params.accuracyPct,
    });
    const saveRes = await this.savePlayerRankedStats(params.accountId, delta.after);
    return {
      ...delta,
      syncedToCloud: saveRes.syncedToCloud,
    };
  },
};

export { setDoc };

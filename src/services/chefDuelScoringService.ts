/**
 * @file chefDuelScoringService.ts
 * @description Motor modular de cálculo de puntuación para duelos cronometrados Chef-vs-Chef
 * (velocidad de entrega, precisión de ingredientes/pasos/punto de horneado, penalizaciones
 * por errores y reputación ganada) y persistencia segura de resultados en Cloud Firestore.
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export type BakeFinishGrade =
  | 'perfect_golden'
  | 'golden'
  | 'underbaked'
  | 'overbaked'
  | 'burned'
  | 'not_applicable';

export interface DuelOrderDeliverySample {
  roundIndex: number;
  kind: 'precision_bake' | 'combo_order' | 'thief_defense';
  /** Tiempo transcurrido desde que inició el pedido hasta su entrega (segundos) */
  elapsedSec: number;
  /** Tiempo límite asignado a ese pedido/ronda (segundos) */
  timeLimitSec: number;
  /** Ingredientes o acciones correctas en el pedido */
  correctIngredients: number;
  /** Errores o ingredientes incorrectos seleccionados */
  wrongIngredients: number;
  /** Pasos completados con éxito */
  completedSteps: number;
  /** Total de pasos requeridos por la receta/pedido */
  totalSteps: number;
  /** Calidad del punto de horneado o acabado */
  bakeGrade: BakeFinishGrade;
}

export interface DuelCombatantScoreBreakdown {
  displayName: string;
  fullTag: string;
  /** Tiempo total invertido en entregas (segundos) */
  totalElapsedSec: number;
  /** Tiempo promedio por pedido entregado (segundos) */
  avgOrderTimeSec: number;
  /** Puntos obtenidos por velocidad y bonificación por rapidez dentro del límite */
  speedScore: number;
  /** Bonificación extra por terminar antes del tiempo límite global */
  timeSavedBonus: number;
  /** Porcentaje global de precisión (0 a 100%) */
  accuracyPct: number;
  /** Puntos obtenidos por precisión (ingredientes, pasos y punto dorado) */
  accuracyScore: number;
  /** Total de ingredientes/pasos correctos */
  correctActionsCount: number;
  /** Total de errores cometidos (ingredientes incorrectos, quemados o tiempo agotado) */
  errorCount: number;
  /** Puntos restados por penalizaciones de error */
  penaltyPoints: number;
  /** Puntos de bonificación por racha consecutiva sin errores */
  streakBonus: number;
  /** Horneos en Punto Dorado / Perfecto logrados */
  goldenBakesCount: number;
  /** Pedidos/rondas completados con éxito */
  ordersCompleted: number;
  /** Puntuación final combinada del desafío */
  totalScore: number;
  /** Calificación cualitativa (S, A, B, C) */
  grade: 'S' | 'A' | 'B' | 'C';
  /** Puntos de reputación ganados (o ajustados) al finalizar el duelo */
  reputationEarned: number;
}

export interface ChefDuelFinalSummary {
  duelId: string;
  cityCode: string;
  challengeTitle: string;
  timeLimitSec: number;
  timeRemainingSec: number;
  outcome: 'win' | 'loss' | 'tie';
  player: DuelCombatantScoreBreakdown;
  rival: DuelCombatantScoreBreakdown;
  totalReputationAfter: number;
  createdAt: number;
}

export interface SaveDuelResultResponse {
  ok: boolean;
  syncedToFirestore: boolean;
  totalReputationAfter: number;
  errorCode?: 'network_error' | 'unauthenticated';
}

const LOCAL_DUEL_REPUTATION_PREFIX = 'migamia_chef_duel_rep_v1_';
const LOCAL_DUEL_HISTORY_PREFIX = 'migamia_chef_duel_history_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const NETWORK_TIMEOUT_MS = 8500;

/** Penalizaciones y pesos claros de puntuación */
export const DUEL_SCORING_WEIGHTS = {
  BASE_SPEED_MAX_PER_ORDER: 95,
  GLOBAL_TIME_SAVED_PER_SEC: 12,
  PERFECT_BAKE_ACCURACY_PTS: 145,
  GOLDEN_BAKE_ACCURACY_PTS: 105,
  SUBOPTIMAL_BAKE_ACCURACY_PTS: 35,
  COMBO_STEP_CORRECT_PTS: 42,
  WRONG_INGREDIENT_PENALTY: 28,
  BURNED_OR_TIMEOUT_PENALTY: 45,
  STREAK_BONUS_PER_STEP: 22,
} as const;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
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

function computeLetterGrade(accuracyPct: number, isWinner: boolean): 'S' | 'A' | 'B' | 'C' {
  if (isWinner && accuracyPct >= 90) return 'S';
  if (accuracyPct >= 80) return 'A';
  if (accuracyPct >= 62) return 'B';
  return 'C';
}

export function loadLocalDuelReputation(accountId: string | null): number {
  const key = `${LOCAL_DUEL_REPUTATION_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 100; // Reputación base inicial de chef
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 100;
  } catch {
    return 100;
  }
}

export function saveLocalDuelReputation(accountId: string | null, reputation: number): void {
  const key = `${LOCAL_DUEL_REPUTATION_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(key, String(Math.max(0, Math.floor(reputation))));
  } catch {
    // Ignorar errores de cuota
  }
}

function readLocalDuelHistory(accountId: string | null): ChefDuelFinalSummary[] {
  const key = `${LOCAL_DUEL_HISTORY_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChefDuelFinalSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalDuelHistory(accountId: string | null, list: ChefDuelFinalSummary[]): void {
  const key = `${LOCAL_DUEL_HISTORY_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, 25)));
  } catch {
    // Ignorar errores de cuota
  }
}

export const chefDuelScoringService = {
  /**
   * Calcula el puntaje detallado de un pedido individual evaluando:
   * 1) Velocidad desde que inicia el pedido hasta la entrega dentro del límite.
   * 2) Precisión de ingredientes, pasos completados y punto de horneado/acabado.
   * 3) Penalizaciones claras por errores o ingredientes incorrectos.
   */
  evaluateOrderDelivery(
    sample: DuelOrderDeliverySample,
    currentStreak: number,
  ): {
    speedPoints: number;
    accuracyPoints: number;
    penaltyPoints: number;
    streakBonusPoints: number;
    netOrderPoints: number;
    orderAccuracyPct: number;
  } {
    const safeLimit = Math.max(1.5, sample.timeLimitSec);
    const safeElapsed = clamp(sample.elapsedSec, 0.2, safeLimit * 1.5);
    const timeSavedRatio = clamp((safeLimit - safeElapsed) / safeLimit, 0, 1);

    // 1. Componente de velocidad: bonificación proporcional a la rapidez dentro del límite
    const completedRatio =
      sample.totalSteps > 0
        ? clamp(sample.completedSteps / sample.totalSteps, 0, 1)
        : 1;
    const speedPoints = Math.round(
      DUEL_SCORING_WEIGHTS.BASE_SPEED_MAX_PER_ORDER *
        (0.35 + 0.65 * timeSavedRatio) *
        completedRatio,
    );

    // 2. Componente de precisión: ingredientes correctos, pasos y punto de horneado
    let accuracyPoints = 0;
    let bakeQualityRatio = 1;

    if (sample.kind === 'precision_bake') {
      if (sample.bakeGrade === 'perfect_golden') {
        accuracyPoints = DUEL_SCORING_WEIGHTS.PERFECT_BAKE_ACCURACY_PTS;
        bakeQualityRatio = 1.0;
      } else if (sample.bakeGrade === 'golden') {
        accuracyPoints = DUEL_SCORING_WEIGHTS.GOLDEN_BAKE_ACCURACY_PTS;
        bakeQualityRatio = 0.88;
      } else if (sample.bakeGrade === 'underbaked' || sample.bakeGrade === 'overbaked') {
        accuracyPoints = DUEL_SCORING_WEIGHTS.SUBOPTIMAL_BAKE_ACCURACY_PTS;
        bakeQualityRatio = 0.48;
      } else {
        accuracyPoints = 0;
        bakeQualityRatio = 0;
      }
    } else {
      accuracyPoints =
        sample.correctIngredients * DUEL_SCORING_WEIGHTS.COMBO_STEP_CORRECT_PTS;
      bakeQualityRatio = completedRatio;
    }

    // 3. Penalizaciones por ingredientes incorrectos o quemado/tiempo agotado
    const wrongIngredientPenalty =
      sample.wrongIngredients * DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY;
    const failurePenalty =
      sample.bakeGrade === 'burned' || sample.completedSteps < sample.totalSteps
        ? DUEL_SCORING_WEIGHTS.BURNED_OR_TIMEOUT_PENALTY
        : 0;
    const penaltyPoints = wrongIngredientPenalty + failurePenalty;

    // 4. Bono por racha de precisión sin errores
    const streakBonusPoints =
      sample.wrongIngredients === 0 &&
      sample.completedSteps >= sample.totalSteps &&
      sample.bakeGrade !== 'burned' &&
      sample.bakeGrade !== 'underbaked' &&
      sample.bakeGrade !== 'overbaked' &&
      currentStreak > 1
        ? Math.min(110, (currentStreak - 1) * DUEL_SCORING_WEIGHTS.STREAK_BONUS_PER_STEP)
        : 0;

    const totalAttempts = Math.max(
      1,
      sample.correctIngredients + sample.wrongIngredients,
    );
    const ingredientPrecisionRatio = sample.correctIngredients / totalAttempts;
    const orderAccuracyPct = Math.round(
      clamp((ingredientPrecisionRatio * 0.6 + bakeQualityRatio * 0.4) * 100, 0, 100),
    );

    const netOrderPoints = Math.max(
      0,
      speedPoints + accuracyPoints + streakBonusPoints - penaltyPoints,
    );

    return {
      speedPoints,
      accuracyPoints,
      penaltyPoints,
      streakBonusPoints,
      netOrderPoints,
      orderAccuracyPct,
    };
  },

  /**
   * Construye el resumen final comparativo del duelo (Jugador vs Rival) combinando
   * velocidad, precisión, penalizaciones y reputación ganada.
   */
  calculateDuelSummary(params: {
    accountId: string | null;
    playerDisplayName: string;
    playerFullTag: string;
    rivalDisplayName: string;
    rivalFullTag?: string;
    cityCode: string;
    challengeTitle: string;
    timeLimitSec: number;
    timeRemainingSec: number;
    samples: DuelOrderDeliverySample[];
    bestStreak: number;
    livePlayerScore: number;
    liveRivalScore: number;
    rivalTargetScore: number;
  }): ChefDuelFinalSummary {
    const totalElapsedSec = Math.max(
      1,
      Math.round((params.timeLimitSec - params.timeRemainingSec) * 10) / 10,
    );

    let speedScoreSum = 0;
    let accuracyScoreSum = 0;
    let penaltyPointsSum = 0;
    let streakBonusSum = 0;
    let correctActionsCount = 0;
    let errorCount = 0;
    let goldenBakesCount = 0;
    let ordersCompleted = 0;
    let weightedAccuracySum = 0;
    let sampleTimeSum = 0;

    let runningStreak = 0;
    for (const sample of params.samples) {
      const isCleanSuccess =
        sample.wrongIngredients === 0 &&
        sample.completedSteps >= sample.totalSteps &&
        sample.bakeGrade !== 'burned' &&
        sample.bakeGrade !== 'underbaked' &&
        sample.bakeGrade !== 'overbaked';
      runningStreak = isCleanSuccess ? runningStreak + 1 : 0;

      const evalRes = this.evaluateOrderDelivery(sample, runningStreak);
      speedScoreSum += evalRes.speedPoints;
      accuracyScoreSum += evalRes.accuracyPoints;
      penaltyPointsSum += evalRes.penaltyPoints;
      streakBonusSum += evalRes.streakBonusPoints;
      correctActionsCount += sample.correctIngredients;
      errorCount +=
        sample.wrongIngredients +
        (sample.bakeGrade === 'burned' ||
        sample.bakeGrade === 'underbaked' ||
        sample.bakeGrade === 'overbaked' ||
        sample.completedSteps < sample.totalSteps
          ? 1
          : 0);
      if (sample.bakeGrade === 'perfect_golden' || sample.bakeGrade === 'golden') {
        goldenBakesCount += 1;
      }
      if (sample.completedSteps >= sample.totalSteps && sample.bakeGrade !== 'burned') {
        ordersCompleted += 1;
      }
      weightedAccuracySum += evalRes.orderAccuracyPct;
      sampleTimeSum += sample.elapsedSec;
    }

    const timeSavedBonus = Math.round(
      Math.max(0, params.timeRemainingSec) * DUEL_SCORING_WEIGHTS.GLOBAL_TIME_SAVED_PER_SEC,
    );

    const sampleCount = params.samples.length;
    const avgOrderTimeSec =
      sampleCount > 0
        ? Math.round((sampleTimeSum / sampleCount) * 10) / 10
        : totalElapsedSec;

    const rawAccuracyPct =
      sampleCount > 0
        ? Math.round(weightedAccuracySum / sampleCount)
        : correctActionsCount + errorCount > 0
          ? Math.round((correctActionsCount / (correctActionsCount + errorCount)) * 100)
          : 75;
    const playerAccuracyPct = clamp(rawAccuracyPct, 0, 100);

    // Alinear el desglose con el puntaje total alcanzado en la partida + bonificación de tiempo restante
    const computedFormulaTotal = Math.max(
      0,
      speedScoreSum + timeSavedBonus + accuracyScoreSum + streakBonusSum - penaltyPointsSum,
    );
    const playerTotalScore = Math.max(
      params.livePlayerScore + timeSavedBonus,
      computedFormulaTotal,
    );

    // Ajustar proporcionalmente speedScore y accuracyScore para que sumen exactamente playerTotalScore
    const positivePool = Math.max(
      1,
      speedScoreSum + timeSavedBonus + accuracyScoreSum + streakBonusSum,
    );
    const targetPositivePool = playerTotalScore + penaltyPointsSum;
    const scaleFactor = targetPositivePool / positivePool;

    const finalPlayerSpeedScore = Math.round(
      (speedScoreSum + timeSavedBonus) * scaleFactor,
    );
    const finalPlayerStreakBonus = Math.round(streakBonusSum * scaleFactor);
    const finalPlayerAccuracyScore = Math.max(
      0,
      targetPositivePool - finalPlayerSpeedScore - finalPlayerStreakBonus,
    );

    const rivalTotalScore = Math.max(params.liveRivalScore, 0);
    const outcome: 'win' | 'loss' | 'tie' =
      playerTotalScore > rivalTotalScore && playerTotalScore >= params.rivalTargetScore
        ? 'win'
        : playerTotalScore === rivalTotalScore && playerTotalScore >= params.rivalTargetScore
          ? 'tie'
          : playerTotalScore > rivalTotalScore
            ? 'win'
            : 'loss';

    // Calcular reputación ganada según resultado, velocidad y precisión
    const baseOutcomeRep = outcome === 'win' ? 28 : outcome === 'tie' ? 14 : 6;
    const precisionRepBonus =
      playerAccuracyPct >= 92
        ? 14
        : playerAccuracyPct >= 80
          ? 9
          : playerAccuracyPct >= 65
            ? 4
            : 0;
    const speedRepBonus =
      params.timeRemainingSec >= 8
        ? 10
        : params.timeRemainingSec >= 3
          ? 5
          : 2;
    const errorRepPenalty = Math.min(12, errorCount * 2);
    const playerReputationEarned = Math.max(
      2,
      baseOutcomeRep + precisionRepBonus + speedRepBonus - errorRepPenalty,
    );

    // Construir métricas comparativas coherentes para el chef rival
    const rivalOrdersCompleted = Math.max(
      2,
      Math.round(rivalTotalScore / 175),
    );
    const rivalElapsedSec =
      outcome === 'win'
        ? params.timeLimitSec
        : Math.max(
            Math.min(params.timeLimitSec, totalElapsedSec - 1.5),
            Math.round(params.timeLimitSec * 0.88 * 10) / 10,
          );
    const rivalAvgOrderTimeSec =
      Math.round((rivalElapsedSec / Math.max(1, rivalOrdersCompleted)) * 10) / 10;
    const rivalErrorCount = outcome === 'win' ? 2 : 1;
    const rivalPenaltyPoints = rivalErrorCount * DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY;
    const rivalAccuracyPct = clamp(
      outcome === 'win' ? Math.min(86, Math.max(68, playerAccuracyPct - 6)) : Math.max(82, playerAccuracyPct + 4),
      55,
      96,
    );
    const rivalSpeedScore = Math.round((rivalTotalScore + rivalPenaltyPoints) * 0.42);
    const rivalStreakBonus = Math.round((rivalTotalScore + rivalPenaltyPoints) * 0.1);
    const rivalAccuracyScore = Math.max(
      0,
      rivalTotalScore + rivalPenaltyPoints - rivalSpeedScore - rivalStreakBonus,
    );
    const rivalReputationEarned = outcome === 'loss' ? 26 : outcome === 'tie' ? 14 : 8;

    const currentRep = loadLocalDuelReputation(params.accountId);
    const totalReputationAfter = currentRep + playerReputationEarned;

    const playerBreakdown: DuelCombatantScoreBreakdown = {
      displayName: params.playerDisplayName,
      fullTag: params.playerFullTag,
      totalElapsedSec,
      avgOrderTimeSec,
      speedScore: finalPlayerSpeedScore,
      timeSavedBonus,
      accuracyPct: playerAccuracyPct,
      accuracyScore: finalPlayerAccuracyScore,
      correctActionsCount,
      errorCount,
      penaltyPoints: penaltyPointsSum,
      streakBonus: finalPlayerStreakBonus,
      goldenBakesCount,
      ordersCompleted,
      totalScore: playerTotalScore,
      grade: computeLetterGrade(playerAccuracyPct, outcome === 'win'),
      reputationEarned: playerReputationEarned,
    };

    const rivalBreakdown: DuelCombatantScoreBreakdown = {
      displayName: params.rivalDisplayName,
      fullTag: params.rivalFullTag || params.rivalDisplayName,
      totalElapsedSec: rivalElapsedSec,
      avgOrderTimeSec: rivalAvgOrderTimeSec,
      speedScore: rivalSpeedScore,
      timeSavedBonus: 0,
      accuracyPct: rivalAccuracyPct,
      accuracyScore: rivalAccuracyScore,
      correctActionsCount: rivalOrdersCompleted * 3,
      errorCount: rivalErrorCount,
      penaltyPoints: rivalPenaltyPoints,
      streakBonus: rivalStreakBonus,
      goldenBakesCount: Math.max(1, Math.floor(rivalOrdersCompleted / 2)),
      ordersCompleted: rivalOrdersCompleted,
      totalScore: rivalTotalScore,
      grade: computeLetterGrade(rivalAccuracyPct, outcome === 'loss'),
      reputationEarned: rivalReputationEarned,
    };

    return {
      duelId: `duel_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      cityCode: (params.cityCode || 'mx').toLowerCase(),
      challengeTitle: params.challengeTitle,
      timeLimitSec: params.timeLimitSec,
      timeRemainingSec: params.timeRemainingSec,
      outcome,
      player: playerBreakdown,
      rival: rivalBreakdown,
      totalReputationAfter,
      createdAt: Date.now(),
    };
  },

  /**
   * Guarda el resultado del duelo y la reputación actualizada en Firestore
   * (`/users/{uid}/duelResults/{duelId}`) y en almacenamiento local seguro.
   */
  async saveDuelResultToFirestore(
    accountId: string | null,
    summary: ChefDuelFinalSummary,
  ): Promise<SaveDuelResultResponse> {
    const safeAccount = accountId || 'guest';
    saveLocalDuelReputation(safeAccount, summary.totalReputationAfter);
    const prevHistory = readLocalDuelHistory(safeAccount);
    writeLocalDuelHistory(safeAccount, [
      summary,
      ...prevHistory.filter((item) => item.duelId !== summary.duelId),
    ]);

    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== safeAccount) {
      saveLocalDuelReputation(fbUid, summary.totalReputationAfter);
    }

    if (!fbUid) {
      return {
        ok: true,
        syncedToFirestore: false,
        totalReputationAfter: summary.totalReputationAfter,
      };
    }

    if (!isNavigatorOnline()) {
      return {
        ok: false,
        syncedToFirestore: false,
        totalReputationAfter: summary.totalReputationAfter,
        errorCode: 'network_error',
      };
    }

    const safeDuelId = summary.duelId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96) || `duel_${Date.now()}`;
    const path = `users/${fbUid}/duelResults/${safeDuelId}`;
    const duelRef = doc(db, 'users', fbUid, 'duelResults', safeDuelId);

    const payload = {
      ownerId: fbUid,
      duelId: safeDuelId,
      playerFullTag: (summary.player.fullTag || 'Panadería#0000').slice(0, 70),
      rivalName: (summary.rival.fullTag || summary.rival.displayName || 'Chef Rival').slice(0, 70),
      outcome: summary.outcome,
      playerTotalScore: Math.floor(clamp(summary.player.totalScore, 0, 1000000)),
      rivalTotalScore: Math.floor(clamp(summary.rival.totalScore, 0, 1000000)),
      playerSpeedScore: Math.floor(clamp(summary.player.speedScore, 0, 500000)),
      playerAccuracyScore: Math.floor(clamp(summary.player.accuracyScore, 0, 500000)),
      playerPenaltyPoints: Math.floor(clamp(summary.player.penaltyPoints, 0, 500000)),
      playerAccuracyPct: Math.floor(clamp(summary.player.accuracyPct, 0, 100)),
      playerElapsedSec: Math.round(clamp(summary.player.totalElapsedSec, 0, 3600) * 10) / 10,
      rivalAccuracyPct: Math.floor(clamp(summary.rival.accuracyPct, 0, 100)),
      rivalElapsedSec: Math.round(clamp(summary.rival.totalElapsedSec, 0, 3600) * 10) / 10,
      reputationEarned: Math.floor(clamp(summary.player.reputationEarned, -100, 500)),
      totalReputationAfter: Math.floor(clamp(summary.totalReputationAfter, 0, 1000000)),
      cityCode:
        (summary.cityCode || 'mx')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 16) || 'mx',
      createdAt: serverTimestamp(),
    };

    try {
      await withTimeout(setDoc(duelRef, payload), 'save_duel_result');
      return {
        ok: true,
        syncedToFirestore: true,
        totalReputationAfter: summary.totalReputationAfter,
      };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Continuar reportando estado en la UI
        }
      }
      return {
        ok: false,
        syncedToFirestore: false,
        totalReputationAfter: summary.totalReputationAfter,
        errorCode: 'network_error',
      };
    }
  },

  /**
   * Consulta el historial reciente de duelos del jugador desde Firestore (o respaldo local).
   */
  async listRecentDuelResults(accountId: string | null): Promise<ChefDuelFinalSummary[]> {
    const fbUid = getActiveVerifiedFirebaseUid();
    const localHistory = readLocalDuelHistory(fbUid || accountId);
    if (!fbUid || !isNavigatorOnline()) {
      return localHistory;
    }

    const path = `users/${fbUid}/duelResults`;
    try {
      const q = query(
        collection(db, 'users', fbUid, 'duelResults'),
        where('ownerId', '==', fbUid),
        limit(15),
      );
      const snap = await withTimeout(getDocs(q), 'list_duel_results');
      if (snap.empty) return localHistory;
      const items: ChefDuelFinalSummary[] = [];
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const createdAtMs =
          d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        const pScore = Number(d.playerTotalScore ?? 0);
        const rScore = Number(d.rivalTotalScore ?? 0);
        const outcome: 'win' | 'loss' | 'tie' =
          d.outcome === 'win' || d.outcome === 'loss' || d.outcome === 'tie'
            ? d.outcome
            : pScore >= rScore
              ? 'win'
              : 'loss';
        items.push({
          duelId: String(d.duelId || docSnap.id),
          cityCode: String(d.cityCode || 'mx'),
          challengeTitle: String(d.rivalName || 'Duelo Chef'),
          timeLimitSec: 40,
          timeRemainingSec: Math.max(0, 40 - Number(d.playerElapsedSec ?? 40)),
          outcome,
          player: {
            displayName: String(d.playerFullTag || 'Tu Panadería'),
            fullTag: String(d.playerFullTag || 'Tu Panadería'),
            totalElapsedSec: Number(d.playerElapsedSec ?? 35),
            avgOrderTimeSec: Number(d.playerElapsedSec ?? 35) / 4,
            speedScore: Number(d.playerSpeedScore ?? 0),
            timeSavedBonus: 0,
            accuracyPct: Number(d.playerAccuracyPct ?? 80),
            accuracyScore: Number(d.playerAccuracyScore ?? 0),
            correctActionsCount: 8,
            errorCount: Number(d.playerPenaltyPoints ?? 0) > 0 ? 1 : 0,
            penaltyPoints: Number(d.playerPenaltyPoints ?? 0),
            streakBonus: 0,
            goldenBakesCount: 2,
            ordersCompleted: 4,
            totalScore: pScore,
            grade: computeLetterGrade(Number(d.playerAccuracyPct ?? 80), outcome === 'win'),
            reputationEarned: Number(d.reputationEarned ?? 15),
          },
          rival: {
            displayName: String(d.rivalName || 'Chef Rival'),
            fullTag: String(d.rivalName || 'Chef Rival'),
            totalElapsedSec: Number(d.rivalElapsedSec ?? 40),
            avgOrderTimeSec: Number(d.rivalElapsedSec ?? 40) / 4,
            speedScore: Math.round(rScore * 0.4),
            timeSavedBonus: 0,
            accuracyPct: Number(d.rivalAccuracyPct ?? 78),
            accuracyScore: Math.round(rScore * 0.6),
            correctActionsCount: 7,
            errorCount: 1,
            penaltyPoints: 0,
            streakBonus: 0,
            goldenBakesCount: 2,
            ordersCompleted: 4,
            totalScore: rScore,
            grade: computeLetterGrade(Number(d.rivalAccuracyPct ?? 78), outcome === 'loss'),
            reputationEarned: 10,
          },
          totalReputationAfter: Number(d.totalReputationAfter ?? 120),
          createdAt: createdAtMs,
        });
      }
      return items.sort((a, b) => b.createdAt - a.createdAt);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          // Continuar con historial local
        }
      }
      return localHistory;
    }
  },
};

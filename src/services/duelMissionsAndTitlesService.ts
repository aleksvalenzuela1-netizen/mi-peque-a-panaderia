/**
 * @file duelMissionsAndTitlesService.ts
 * @description Sistema modular de:
 * 1) Títulos competitivos desbloqueables y equipables (guardados en `/bakeryProfiles/{uid}` y respaldo local).
 * 2) 3 Misiones Diarias de Duelo con progreso diario persistido en Cloud Firestore
 *    (`/users/{uid}/dailyDuelMissions/{YYYY-MM-DD}`) y recompensas de monedas + reputación.
 */

import { doc, getDoc, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { PlayerProfileViewData } from './playerProfileService';
import { getLadderStepIndex } from './rankedEloService';

export type BakeryTitleId =
  | 'aprendiz_masa'
  | 'panadero_madrugador'
  | 'hornero_implacable'
  | 'mano_de_oro'
  | 'maestro_pastelero'
  | 'leyenda_horno';

export const VALID_BAKERY_TITLES: readonly BakeryTitleId[] = [
  'aprendiz_masa',
  'panadero_madrugador',
  'hornero_implacable',
  'mano_de_oro',
  'maestro_pastelero',
  'leyenda_horno',
] as const;

export interface BakeryTitleDefinition {
  id: BakeryTitleId;
  labelEs: string;
  labelEn: string;
  unlockHintEs: string;
  unlockHintEn: string;
  accentLight: string;
  accentDark: string;
}

export const BAKERY_TITLES_CATALOG: readonly BakeryTitleDefinition[] = [
  {
    id: 'aprendiz_masa',
    labelEs: 'Aprendiz de Masa',
    labelEn: 'Dough Apprentice',
    unlockHintEs: 'Disponible desde el inicio de tu carrera competitiva.',
    unlockHintEn: 'Unlocked from the start of your competitive career.',
    accentLight: 'text-[#8a5632]',
    accentDark: 'text-[#e6c8a0]',
  },
  {
    id: 'panadero_madrugador',
    labelEs: 'Panadero Madrugador',
    labelEn: 'Early-Bird Baker',
    unlockHintEs: 'Completa tu primer Duelo de Hornos clasificatorio.',
    unlockHintEn: 'Complete your first ranked Hearth Duel.',
    accentLight: 'text-[#b45309]',
    accentDark: 'text-[#fcd34d]',
  },
  {
    id: 'hornero_implacable',
    labelEs: 'Hornero Implacable',
    labelEn: 'Relentless Hearthmaster',
    unlockHintEs: 'Consigue 3 victorias en duelos o llega a la liga Hornero.',
    unlockHintEn: 'Earn 3 duel wins or reach the Oven Master league.',
    accentLight: 'text-[#c2410c]',
    accentDark: 'text-[#fdba74]',
  },
  {
    id: 'mano_de_oro',
    labelEs: 'Mano de Oro',
    labelEn: 'Golden Touch',
    unlockHintEs: 'Alcanza 1,150+ ELO o logra 88%+ de precisión en duelo.',
    unlockHintEn: 'Reach 1,150+ ELO or achieve 88%+ accuracy in a duel.',
    accentLight: 'text-[#047857]',
    accentDark: 'text-[#6ee7b7]',
  },
  {
    id: 'maestro_pastelero',
    labelEs: 'Maestro Pastelero',
    labelEn: 'Master Patissier',
    unlockHintEs: 'Alcanza la liga Panadero Artesanal o suma 7 victorias.',
    unlockHintEn: 'Reach Artisan Baker league or earn 7 ranked wins.',
    accentLight: 'text-[#7c3aed]',
    accentDark: 'text-[#ddd6fe]',
  },
  {
    id: 'leyenda_horno',
    labelEs: 'Leyenda del Horno',
    labelEn: 'Hearth Legend',
    unlockHintEs: 'Suma 10 victorias clasificatorias o alcanza Gran Maestro.',
    unlockHintEn: 'Earn 10 ranked victories or reach Grandmaster tier.',
    accentLight: 'text-[#b91c1c]',
    accentDark: 'text-[#fca5a5]',
  },
] as const;

export const DEFAULT_EQUIPPED_TITLE: BakeryTitleId = 'aprendiz_masa';

export function isValidBakeryTitleId(value: unknown): value is BakeryTitleId {
  return typeof value === 'string' && VALID_BAKERY_TITLES.includes(value as BakeryTitleId);
}

export function getBakeryTitleMeta(id?: BakeryTitleId | string | null): BakeryTitleDefinition {
  if (isValidBakeryTitleId(id)) {
    return (
      BAKERY_TITLES_CATALOG.find((item) => item.id === id) ?? BAKERY_TITLES_CATALOG[0]
    );
  }
  return BAKERY_TITLES_CATALOG[0];
}

export function formatBakeryTitleLabel(
  id: BakeryTitleId | string | null | undefined,
  lang: 'es' | 'en' = 'es',
): string {
  const meta = getBakeryTitleMeta(id);
  return lang === 'en' ? meta.labelEn : meta.labelEs;
}

export interface EvaluatedBakeryTitle extends BakeryTitleDefinition {
  unlocked: boolean;
}

/**
 * Determina qué títulos están desbloqueados para el perfil competitivo actual.
 */
export function evaluatePlayerTitles(
  profile: Pick<
    PlayerProfileViewData,
    'rankTier' | 'rankDivision' | 'eloRating' | 'wins' | 'losses' | 'bestAccuracyPct'
  >,
): EvaluatedBakeryTitle[] {
  const wins = Math.max(0, profile.wins || 0);
  const totalMatches = wins + Math.max(0, profile.losses || 0);
  const ladderIdx = getLadderStepIndex(profile.rankTier, profile.rankDivision);
  const bestAcc = profile.bestAccuracyPct ?? 0;

  return BAKERY_TITLES_CATALOG.map((item) => {
    let unlocked = false;
    switch (item.id) {
      case 'aprendiz_masa':
        unlocked = true;
        break;
      case 'panadero_madrugador':
        unlocked = totalMatches >= 1;
        break;
      case 'hornero_implacable':
        unlocked = wins >= 3 || ladderIdx >= 4;
        break;
      case 'mano_de_oro':
        unlocked = bestAcc >= 88 || profile.eloRating >= 1150;
        break;
      case 'maestro_pastelero':
        unlocked = wins >= 7 || ladderIdx >= 8;
        break;
      case 'leyenda_horno':
        unlocked = wins >= 10 || ladderIdx >= 16;
        break;
    }
    return { ...item, unlocked };
  });
}

const LOCAL_TITLE_STORAGE_PREFIX = 'migamia_equipped_title_v1_';
const LOCAL_DAILY_MISSIONS_PREFIX = 'migamia_daily_duel_missions_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function loadLocalEquippedTitle(accountId: string | null): BakeryTitleId {
  const key = `${LOCAL_TITLE_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (isValidBakeryTitleId(raw)) return raw;
  } catch {
    // Fallback por defecto
  }
  return DEFAULT_EQUIPPED_TITLE;
}

export function saveLocalEquippedTitle(accountId: string | null, titleId: BakeryTitleId): void {
  const key = `${LOCAL_TITLE_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(key, isValidBakeryTitleId(titleId) ? titleId : DEFAULT_EQUIPPED_TITLE);
  } catch {
    // Ignorar cuota local
  }
}

/* ============================================================================
 * MISIONES DIARIAS COMPETITIVAS DE DUELO (3 MISIONES CON PERSISTENCIA FIRESTORE)
 * ==========================================================================*/

export type DailyDuelMissionId =
  | 'complete_1_duel'
  | 'win_2_duels'
  | 'high_accuracy_duel';

export interface DailyDuelMissionMeta {
  id: DailyDuelMissionId;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  target: number;
  rewardMoney: number;
  rewardReputation: number;
}

export const DAILY_DUEL_MISSIONS_CATALOG: readonly DailyDuelMissionMeta[] = [
  {
    id: 'complete_1_duel',
    titleEs: 'Calienta los Hornos',
    titleEn: 'Warm Up the Hearths',
    descEs: 'Completa 1 duelo competitivo de 10 minijuegos.',
    descEn: 'Complete 1 competitive 10-minigame duel.',
    target: 1,
    rewardMoney: 180,
    rewardReputation: 20,
  },
  {
    id: 'win_2_duels',
    titleEs: 'Doble Hornada Victoriosa',
    titleEn: 'Double Victory Batch',
    descEs: 'Gana 2 duelos clasificatorios hoy.',
    descEn: 'Win 2 ranked duels today.',
    target: 2,
    rewardMoney: 420,
    rewardReputation: 45,
  },
  {
    id: 'high_accuracy_duel',
    titleEs: 'Precisión Artesanal',
    titleEn: 'Artisan Precision',
    descEs: 'Termina un duelo con 85% o más de precisión global.',
    descEn: 'Finish a duel with 85%+ overall accuracy.',
    target: 1,
    rewardMoney: 300,
    rewardReputation: 35,
  },
] as const;

export interface DailyDuelMissionsRecord {
  dateKey: string;
  duelsCompleted: number;
  duelsWon: number;
  highAccuracyDuels: number;
  claimedIds: DailyDuelMissionId[];
  updatedAt: number;
}

export interface EvaluatedDailyMission extends DailyDuelMissionMeta {
  current: number;
  isCompleted: boolean;
  isClaimed: boolean;
  canClaim: boolean;
}

export function getTodayMissionDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyMissionsRecord(dateKey = getTodayMissionDateKey()): DailyDuelMissionsRecord {
  return {
    dateKey,
    duelsCompleted: 0,
    duelsWon: 0,
    highAccuracyDuels: 0,
    claimedIds: [],
    updatedAt: Date.now(),
  };
}

function isValidDailyMissionId(val: unknown): val is DailyDuelMissionId {
  return (
    val === 'complete_1_duel' ||
    val === 'win_2_duels' ||
    val === 'high_accuracy_duel'
  );
}

function sanitizeDailyMissionsRecord(
  raw: Partial<DailyDuelMissionsRecord> | null | undefined,
  dateKey: string,
): DailyDuelMissionsRecord {
  const claimedSet = new Set<DailyDuelMissionId>();
  if (Array.isArray(raw?.claimedIds)) {
    for (const item of raw.claimedIds) {
      if (isValidDailyMissionId(item)) claimedSet.add(item);
    }
  }
  const parseTs = (val: unknown): number => {
    if (val instanceof Timestamp) return val.toMillis();
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    return Date.now();
  };
  return {
    dateKey,
    duelsCompleted: Math.max(0, Math.min(999, Math.floor(Number(raw?.duelsCompleted ?? 0)))),
    duelsWon: Math.max(0, Math.min(999, Math.floor(Number(raw?.duelsWon ?? 0)))),
    highAccuracyDuels: Math.max(0, Math.min(999, Math.floor(Number(raw?.highAccuracyDuels ?? 0)))),
    claimedIds: Array.from(claimedSet),
    updatedAt: parseTs(raw?.updatedAt),
  };
}

export function evaluateDailyMissions(
  record: DailyDuelMissionsRecord,
): EvaluatedDailyMission[] {
  return DAILY_DUEL_MISSIONS_CATALOG.map((meta) => {
    const rawProgress =
      meta.id === 'complete_1_duel'
        ? record.duelsCompleted
        : meta.id === 'win_2_duels'
          ? record.duelsWon
          : record.highAccuracyDuels;
    const current = Math.min(meta.target, Math.max(0, rawProgress));
    const isCompleted = current >= meta.target;
    const isClaimed = record.claimedIds.includes(meta.id);
    return {
      ...meta,
      current,
      isCompleted,
      isClaimed,
      canClaim: isCompleted && !isClaimed,
    };
  });
}

function getLocalDailyStorageKey(accountId: string | null, dateKey: string): string {
  return `${LOCAL_DAILY_MISSIONS_PREFIX}${accountId || 'guest'}_${dateKey}`;
}

export function loadLocalDailyDuelMissions(
  accountId: string | null,
  dateKey = getTodayMissionDateKey(),
): DailyDuelMissionsRecord {
  try {
    const raw = localStorage.getItem(getLocalDailyStorageKey(accountId, dateKey));
    if (!raw) return createEmptyDailyMissionsRecord(dateKey);
    const parsed = JSON.parse(raw) as Partial<DailyDuelMissionsRecord>;
    return sanitizeDailyMissionsRecord(parsed, dateKey);
  } catch {
    return createEmptyDailyMissionsRecord(dateKey);
  }
}

export function saveLocalDailyDuelMissions(
  accountId: string | null,
  record: DailyDuelMissionsRecord,
): void {
  try {
    localStorage.setItem(
      getLocalDailyStorageKey(accountId, record.dateKey),
      JSON.stringify(sanitizeDailyMissionsRecord(record, record.dateKey)),
    );
  } catch {
    // Ignorar cuota local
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

function mergeDailyRecords(
  a: DailyDuelMissionsRecord,
  b: DailyDuelMissionsRecord,
): DailyDuelMissionsRecord {
  const claimed = Array.from(new Set([...a.claimedIds, ...b.claimedIds]));
  return {
    dateKey: a.dateKey,
    duelsCompleted: Math.max(a.duelsCompleted, b.duelsCompleted),
    duelsWon: Math.max(a.duelsWon, b.duelsWon),
    highAccuracyDuels: Math.max(a.highAccuracyDuels, b.highAccuracyDuels),
    claimedIds: claimed,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}

async function persistDailyRecordToFirestore(
  fbUid: string,
  record: DailyDuelMissionsRecord,
): Promise<boolean> {
  const path = `users/${fbUid}/dailyDuelMissions/${record.dateKey}`;
  try {
    await setDoc(doc(db, 'users', fbUid, 'dailyDuelMissions', record.dateKey), {
      ownerId: fbUid,
      dateKey: record.dateKey,
      duelsCompleted: record.duelsCompleted,
      duelsWon: record.duelsWon,
      highAccuracyDuels: record.highAccuracyDuels,
      claimedIds: record.claimedIds,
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

export const duelMissionsService = {
  /**
   * Carga las 3 misiones diarias competitivas del día actual fusionando respaldo local + Firestore.
   */
  async loadTodayMissions(accountId: string | null): Promise<DailyDuelMissionsRecord> {
    const dateKey = getTodayMissionDateKey();
    const localRec = loadLocalDailyDuelMissions(accountId, dateKey);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return localRec;
    }

    const path = `users/${fbUid}/dailyDuelMissions/${dateKey}`;
    try {
      const snap = await getDoc(doc(db, 'users', fbUid, 'dailyDuelMissions', dateKey));
      if (!snap.exists()) {
        return localRec;
      }
      const cloudRec = sanitizeDailyMissionsRecord(
        snap.data() as Partial<DailyDuelMissionsRecord>,
        dateKey,
      );
      const merged = mergeDailyRecords(localRec, cloudRec);
      saveLocalDailyDuelMissions(accountId, merged);
      if (fbUid !== accountId) saveLocalDailyDuelMissions(fbUid, merged);
      return merged;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // Usar local
        }
      }
      return localRec;
    }
  },

  /**
   * Registra el progreso tras finalizar cualquier duelo competitivo y sincroniza con Firestore.
   */
  async recordDuelCompletion(
    accountId: string | null,
    params: { outcome: 'win' | 'loss' | 'tie'; accuracyPct: number },
  ): Promise<DailyDuelMissionsRecord> {
    const dateKey = getTodayMissionDateKey();
    const current = await this.loadTodayMissions(accountId);
    const next: DailyDuelMissionsRecord = {
      ...current,
      dateKey,
      duelsCompleted: Math.min(999, current.duelsCompleted + 1),
      duelsWon:
        params.outcome === 'win'
          ? Math.min(999, current.duelsWon + 1)
          : current.duelsWon,
      highAccuracyDuels:
        params.accuracyPct >= 85
          ? Math.min(999, current.highAccuracyDuels + 1)
          : current.highAccuracyDuels,
      updatedAt: Date.now(),
    };

    saveLocalDailyDuelMissions(accountId, next);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalDailyDuelMissions(fbUid, next);
    }
    if (fbUid && isNavigatorOnline()) {
      await persistDailyRecordToFirestore(fbUid, next);
    }
    return next;
  },

  /**
   * Reclama una misión diaria completada (evitando doble cobro) y persiste en Firestore.
   */
  async claimMissionReward(
    accountId: string | null,
    missionId: DailyDuelMissionId,
  ): Promise<{
    claimed: boolean;
    rewardMoney: number;
    rewardReputation: number;
    syncedToCloud: boolean;
    record: DailyDuelMissionsRecord;
  }> {
    const current = await this.loadTodayMissions(accountId);
    const evaluated = evaluateDailyMissions(current).find((m) => m.id === missionId);
    if (!evaluated || !evaluated.canClaim) {
      return {
        claimed: false,
        rewardMoney: 0,
        rewardReputation: 0,
        syncedToCloud: false,
        record: current,
      };
    }

    const next: DailyDuelMissionsRecord = {
      ...current,
      claimedIds: Array.from(new Set([...current.claimedIds, missionId])),
      updatedAt: Date.now(),
    };
    saveLocalDailyDuelMissions(accountId, next);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalDailyDuelMissions(fbUid, next);
    }

    let syncedToCloud = false;
    if (fbUid && isNavigatorOnline()) {
      syncedToCloud = await persistDailyRecordToFirestore(fbUid, next);
    }

    return {
      claimed: true,
      rewardMoney: evaluated.rewardMoney,
      rewardReputation: evaluated.rewardReputation,
      syncedToCloud,
      record: next,
    };
  },
};

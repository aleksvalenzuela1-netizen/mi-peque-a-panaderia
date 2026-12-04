/**
 * @file leaderboardService.ts
 * @description Servicio de Ranking / Leaderboard compatible con CrazyGames SDK v3
 * y fallback persistente en localStorage cuando corre fuera del portal (Vercel / local).
 * - Envía puntuaciones clave (monedas acumuladas y noches superadas) de forma segura.
 * - Nunca falla ni lanza excepciones si el SDK no está disponible o está en modo disabled.
 */

export type LeaderboardMetricId = 'total_coins' | 'nights_survived' | 'perfect_bakes';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  isPlayer: boolean;
  badge: string;
}

export interface LeaderboardSubmissionStatus {
  metric: LeaderboardMetricId;
  bestScore: number;
  lastSubmittedAt: number | null;
  syncedVia: 'crazygames_sdk' | 'local_fallback';
}

interface StoredLeaderboardRecords {
  total_coins: number;
  nights_survived: number;
  perfect_bakes: number;
  lastSubmittedAt: number | null;
  syncedVia: 'crazygames_sdk' | 'local_fallback';
}

const STORAGE_KEY = 'migamia_leaderboard_v11';

const DEFAULT_RECORDS: StoredLeaderboardRecords = {
  total_coins: 0,
  nights_survived: 0,
  perfect_bakes: 0,
  lastSubmittedAt: null,
  syncedVia: 'local_fallback',
};

const BENCHMARK_BAKERS: Record<LeaderboardMetricId, ReadonlyArray<{ id: string; name: string; score: number; badge: string }>> = {
  total_coins: [
    { id: 'npc_1', name: 'Chef Marcel', score: 25000, badge: 'París' },
    { id: 'npc_2', name: 'Maestra Lucía', score: 12000, badge: 'CDMX' },
    { id: 'npc_3', name: 'Lorenzo B.', score: 5400, badge: 'Roma' },
    { id: 'npc_4', name: 'Hana Tanaka', score: 2200, badge: 'Tokio' },
    { id: 'npc_5', name: 'Mateo Sol', score: 850, badge: 'Madrid' },
  ],
  nights_survived: [
    { id: 'npc_n1', name: 'Chef Marcel', score: 28, badge: 'París' },
    { id: 'npc_n2', name: 'Maestra Lucía', score: 16, badge: 'CDMX' },
    { id: 'npc_n3', name: 'Lorenzo B.', score: 10, badge: 'Roma' },
    { id: 'npc_n4', name: 'Hana Tanaka', score: 6, badge: 'Tokio' },
    { id: 'npc_n5', name: 'Mateo Sol', score: 3, badge: 'Madrid' },
  ],
  perfect_bakes: [
    { id: 'npc_p1', name: 'Chef Marcel', score: 45, badge: 'París' },
    { id: 'npc_p2', name: 'Maestra Lucía', score: 24, badge: 'CDMX' },
    { id: 'npc_p3', name: 'Lorenzo B.', score: 14, badge: 'Roma' },
    { id: 'npc_p4', name: 'Hana Tanaka', score: 7, badge: 'Tokio' },
    { id: 'npc_p5', name: 'Mateo Sol', score: 3, badge: 'Madrid' },
  ],
};

function loadRecords(): StoredLeaderboardRecords {
  if (typeof window === 'undefined') return { ...DEFAULT_RECORDS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<StoredLeaderboardRecords>;
    return {
      total_coins: Math.max(0, Math.floor(Number(parsed.total_coins) || 0)),
      nights_survived: Math.max(0, Math.floor(Number(parsed.nights_survived) || 0)),
      perfect_bakes: Math.max(0, Math.floor(Number(parsed.perfect_bakes) || 0)),
      lastSubmittedAt: typeof parsed.lastSubmittedAt === 'number' ? parsed.lastSubmittedAt : null,
      syncedVia: parsed.syncedVia === 'crazygames_sdk' ? 'crazygames_sdk' : 'local_fallback',
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

function saveRecords(records: StoredLeaderboardRecords): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

interface CrazyGamesExtendedSDK {
  environment?: string;
  user?: {
    addScore?: (score: number) => Promise<void> | void;
    submitScore?: (score: number) => Promise<void> | void;
  };
  data?: {
    setItem?: (key: string, value: string) => void;
  };
  game?: {
    happytime?: () => void;
  };
}

class LeaderboardServiceImpl {
  private records: StoredLeaderboardRecords = loadRecords();
  private lastSdkPushAt = 0;

  public getRecords(): StoredLeaderboardRecords {
    return { ...this.records };
  }

  public isCrazyGamesActive(): boolean {
    if (typeof window === 'undefined') return false;
    const sdk = window.CrazyGames?.SDK as CrazyGamesExtendedSDK | undefined;
    return Boolean(
      sdk && (sdk.environment === 'crazygames' || sdk.environment === 'local'),
    );
  }

  /**
   * Registra y sincroniza puntuaciones clave (monedas acumuladas, noches superadas, horneos perfectos).
   * Usa CrazyGames SDK v3 cuando corre dentro del portal (user.addScore / data.setItem)
   * y conserva siempre un respaldo seguro en localStorage fuera del portal.
   */
  public submitScores(
    payload: {
      totalCoins: number;
      nightsSurvived: number;
      perfectBakes: number;
    },
    forceSdkSync = false,
  ): StoredLeaderboardRecords {
    const nextCoins = Math.max(this.records.total_coins, Math.max(0, Math.floor(payload.totalCoins)));
    const nextNights = Math.max(
      this.records.nights_survived,
      Math.max(0, Math.floor(payload.nightsSurvived)),
    );
    const nextPerfect = Math.max(
      this.records.perfect_bakes,
      Math.max(0, Math.floor(payload.perfectBakes)),
    );

    const improved =
      nextCoins > this.records.total_coins ||
      nextNights > this.records.nights_survived ||
      nextPerfect > this.records.perfect_bakes;

    this.records.total_coins = nextCoins;
    this.records.nights_survived = nextNights;
    this.records.perfect_bakes = nextPerfect;

    const now = Date.now();
    const shouldPush = forceSdkSync || (improved && now - this.lastSdkPushAt > 12_000);

    if (shouldPush) {
      let pushedToCrazyGames = false;
      if (typeof window !== 'undefined') {
        const sdk = window.CrazyGames?.SDK as CrazyGamesExtendedSDK | undefined;
        if (sdk && (sdk.environment === 'crazygames' || sdk.environment === 'local')) {
          try {
            // 1) Enviar puntuación compuesta/principal al leaderboard oficial de CrazyGames SDK v3 si está habilitado
            const compositeScore = nextCoins + nextNights * 250 + nextPerfect * 50;
            if (typeof sdk.user?.addScore === 'function') {
              void Promise.resolve(sdk.user.addScore(compositeScore)).catch(() => {});
              pushedToCrazyGames = true;
            } else if (typeof sdk.user?.submitScore === 'function') {
              void Promise.resolve(sdk.user.submitScore(compositeScore)).catch(() => {});
              pushedToCrazyGames = true;
            }

            // 2) Persistir métricas clave en CrazyGames Cloud Data API cuando esté disponible
            if (typeof sdk.data?.setItem === 'function') {
              sdk.data.setItem('migamia_best_coins', String(nextCoins));
              sdk.data.setItem('migamia_best_nights', String(nextNights));
              sdk.data.setItem('migamia_best_perfect_bakes', String(nextPerfect));
              pushedToCrazyGames = true;
            }
          } catch {
            pushedToCrazyGames = false;
          }
        }
      }

      this.lastSdkPushAt = now;
      this.records.lastSubmittedAt = now;
      this.records.syncedVia = pushedToCrazyGames ? 'crazygames_sdk' : 'local_fallback';
    }

    saveRecords(this.records);
    return { ...this.records };
  }

  public triggerHappytime(): void {
    if (typeof window === 'undefined') return;
    try {
      const sdk = window.CrazyGames?.SDK as CrazyGamesExtendedSDK | undefined;
      if (sdk && (sdk.environment === 'crazygames' || sdk.environment === 'local')) {
        sdk.game?.happytime?.();
      }
    } catch {
      // Ignorar fuera de CrazyGames
    }
  }

  public getBoardEntries(
    metric: LeaderboardMetricId,
    playerName: string,
    liveScore: number,
  ): { entries: LeaderboardEntry[]; playerRank: number } {
    const bestScore = Math.max(this.records[metric], Math.max(0, Math.floor(liveScore)));
    const all: LeaderboardEntry[] = [
      ...BENCHMARK_BAKERS[metric].map((b) => ({
        ...b,
        isPlayer: false,
      })),
      {
        id: 'player_self',
        name: playerName.trim() || 'Tu Panadería',
        score: bestScore,
        isPlayer: true,
        badge: 'Tú',
      },
    ];

    all.sort((a, b) => b.score - a.score);
    const playerRank = Math.max(1, all.findIndex((e) => e.isPlayer) + 1);
    return { entries: all, playerRank };
  }
}

export const leaderboardService = new LeaderboardServiceImpl();

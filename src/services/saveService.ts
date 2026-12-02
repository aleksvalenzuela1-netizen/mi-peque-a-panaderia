/**
 * @file saveService.ts
 * @description Persistencia automática en localStorage separada por cuenta/perfil
 * (`bakery_save_${accountId}` y `bakery_save_guest`), preferencias globales de audio/idioma
 * y cálculo de ganancias fuera de línea (hasta 8 horas máximas) para Boulangerie Sol.
 */

import {
  BakerySaveData,
  DAILY_STREAK_REWARDS,
  DailyStreakState,
  DailyStreakStatus,
  OfflineEarningsReport,
  ProductId,
  PRODUCTS_CATALOG,
} from '../types/bakery';

const SAVE_KEY_PREFIX = 'bakery_save_';
const TUTORIAL_KEY_PREFIX = 'bakery_tutorial_seen_';
const DAILY_STREAK_KEY_PREFIX = 'bakery_daily_streak_';

// Preferencias globales del dispositivo (se mantienen entre sesiones)
const MUTE_STORAGE_KEY = 'boulangerie_sol_muted_v1';
const MUSIC_VOL_STORAGE_KEY = 'boulangerie_sol_music_vol_v1';
const SFX_VOL_STORAGE_KEY = 'boulangerie_sol_sfx_vol_v1';
const LANGUAGE_STORAGE_KEY = 'boulangerie_sol_lang_v1';

export const MAX_OFFLINE_SECONDS = 8 * 60 * 60; // 8 horas máximo
export const MIN_OFFLINE_SECONDS = 15;          // Mínimo 15 segundos para mostrar bienvenida

function getSaveKey(accountId: string): string {
  return `${SAVE_KEY_PREFIX}${accountId}`;
}

function getTutorialKey(accountId: string): string {
  return `${TUTORIAL_KEY_PREFIX}${accountId}`;
}

function getDailyStreakKey(accountId: string): string {
  return `${DAILY_STREAK_KEY_PREFIX}${accountId}`;
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(prev);
}

export const saveService = {
  loadLanguage(): 'es' | 'en' {
    try {
      return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'es';
    } catch {
      return 'es';
    }
  },

  saveLanguage(lang: 'es' | 'en'): void {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignorar
    }
  },

  loadGame(accountId: string | null): BakerySaveData | null {
    if (!accountId) return null;
    try {
      const raw = localStorage.getItem(getSaveKey(accountId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as BakerySaveData;
      if (!parsed || typeof parsed.money !== 'number' || typeof parsed.lastSavedAt !== 'number') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  saveGame(accountId: string | null, data: BakerySaveData): void {
    if (!accountId) return;
    try {
      localStorage.setItem(getSaveKey(accountId), JSON.stringify(data));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  },

  clearSave(accountId: string | null): void {
    if (!accountId) return;
    try {
      localStorage.removeItem(getSaveKey(accountId));
      localStorage.removeItem(getTutorialKey(accountId));
      localStorage.removeItem(getDailyStreakKey(accountId));
    } catch {
      // Ignorar
    }
  },

  loadDailyStreak(accountId: string | null): DailyStreakState {
    if (!accountId) return { streakCount: 0, lastClaimDate: null };
    try {
      const raw = localStorage.getItem(getDailyStreakKey(accountId));
      if (!raw) return { streakCount: 0, lastClaimDate: null };
      const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
      const count =
        typeof parsed.streakCount === 'number' && Number.isFinite(parsed.streakCount)
          ? Math.max(0, Math.min(7, Math.floor(parsed.streakCount)))
          : 0;
      const lastDate =
        typeof parsed.lastClaimDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastClaimDate)
          ? parsed.lastClaimDate
          : null;
      return { streakCount: count, lastClaimDate: lastDate };
    } catch {
      return { streakCount: 0, lastClaimDate: null };
    }
  },

  saveDailyStreak(accountId: string | null, state: DailyStreakState): void {
    if (!accountId) return;
    try {
      localStorage.setItem(getDailyStreakKey(accountId), JSON.stringify(state));
    } catch {
      // Ignorar
    }
  },

  getDailyStreakStatus(accountId: string | null, now = new Date()): DailyStreakStatus {
    const saved = this.loadDailyStreak(accountId);
    const todayKey = getLocalDateKey(now);
    const yesterdayKey = getPreviousDateKey(now);

    if (saved.lastClaimDate === todayKey) {
      const claimedDay = Math.max(1, Math.min(7, saved.streakCount));
      return {
        streakCount: claimedDay,
        lastClaimDate: saved.lastClaimDate,
        canClaimToday: false,
        nextRewardDay: claimedDay,
        todayReward: DAILY_STREAK_REWARDS[claimedDay - 1],
      };
    }

    const continued = saved.lastClaimDate === yesterdayKey && saved.streakCount > 0;
    const nextDay = continued ? (saved.streakCount >= 7 ? 1 : saved.streakCount + 1) : 1;
    const effectiveCount = continued ? (saved.streakCount >= 7 ? 0 : saved.streakCount) : 0;

    return {
      streakCount: effectiveCount,
      lastClaimDate: saved.lastClaimDate,
      canClaimToday: true,
      nextRewardDay: nextDay,
      todayReward: DAILY_STREAK_REWARDS[nextDay - 1],
    };
  },

  recordDailyStreakClaim(accountId: string | null, now = new Date()): DailyStreakStatus {
    const status = this.getDailyStreakStatus(accountId, now);
    if (!accountId || !status.canClaimToday) return status;

    const todayKey = getLocalDateKey(now);
    const nextState: DailyStreakState = {
      streakCount: status.nextRewardDay,
      lastClaimDate: todayKey,
    };
    this.saveDailyStreak(accountId, nextState);
    return this.getDailyStreakStatus(accountId, now);
  },

  loadMuted(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  },

  saveMuted(muted: boolean): void {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
    } catch {
      // Ignorar
    }
  },

  loadMusicVolume(): number {
    try {
      const raw = localStorage.getItem(MUSIC_VOL_STORAGE_KEY);
      if (raw === null) return 55;
      const n = Number(raw);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 55;
    } catch {
      return 55;
    }
  },

  saveMusicVolume(vol: number): void {
    try {
      const clamped = Math.max(0, Math.min(100, Math.round(vol)));
      localStorage.setItem(MUSIC_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignorar
    }
  },

  loadSfxVolume(): number {
    try {
      const raw = localStorage.getItem(SFX_VOL_STORAGE_KEY);
      if (raw === null) return 80;
      const n = Number(raw);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 80;
    } catch {
      return 80;
    }
  },

  saveSfxVolume(vol: number): void {
    try {
      const clamped = Math.max(0, Math.min(100, Math.round(vol)));
      localStorage.setItem(SFX_VOL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignorar
    }
  },

  loadTutorialSeen(accountId: string | null): boolean {
    if (!accountId) return false;
    try {
      return localStorage.getItem(getTutorialKey(accountId)) === 'true';
    } catch {
      return false;
    }
  },

  saveTutorialSeen(accountId: string | null, seen: boolean): void {
    if (!accountId) return;
    try {
      localStorage.setItem(getTutorialKey(accountId), seen ? 'true' : 'false');
    } catch {
      // Ignorar
    }
  },

  /**
   * Calcula las ganancias acumuladas mientras el jugador estuvo fuera,
   * limitadas a un máximo de 8 horas (28,800 segundos).
   */
  calculateOfflineEarnings(saved: BakerySaveData, nowMs = Date.now()): OfflineEarningsReport | null {
    const rawElapsedSec = Math.floor((nowMs - saved.lastSavedAt) / 1000);
    if (!Number.isFinite(rawElapsedSec) || rawElapsedSec < MIN_OFFLINE_SECONDS) {
      return null;
    }

    const wasCapped = rawElapsedSec > MAX_OFFLINE_SECONDS;
    const elapsedSeconds = Math.min(rawElapsedSec, MAX_OFFLINE_SECONDS);

    // Precio promedio ponderado de las recetas desbloqueadas
    const unlockedProducts = (Object.keys(PRODUCTS_CATALOG) as ProductId[]).filter(
      (pid) => saved.products?.[pid]?.unlocked,
    );
    const avgPrice =
      unlockedProducts.length > 0
        ? unlockedProducts.reduce(
            (sum, pid) => sum + (saved.products[pid]?.price ?? PRODUCTS_CATALOG[pid].fairPrice),
            0,
          ) / unlockedProducts.length
        : 4.5;

    // Ritmo de producción y ventas por minuto según nivel, equipo y personal
    const popFactor = Math.max(0.45, 0.55 + ((saved.popularity ?? 50) / 100) * 1.15);
    const ovenBonus = (saved.upgrades?.ovenSpeed ?? 1) * 0.45;
    const bakerBonus = (saved.upgrades?.bakerAssistant ?? 0) * 0.85;
    const botBonus = (saved.upgrades?.cashierBot ?? 0) * 0.65;
    const seatingBonus = Math.max(0, (saved.upgrades?.cafeSeating ?? 1) - 1) * 0.3;
    const levelBonus = Math.max(0, (saved.level ?? 1) - 1) * 0.25;
    const openFactor = saved.isOpen ? 1.0 : 0.4;

    const loavesPerMinute =
      (1.1 + ovenBonus + bakerBonus + botBonus + seatingBonus + levelBonus) *
      popFactor *
      openFactor;

    const netMargin = 0.58; // Descuenta harina y costos operativos estimados
    const earningsPerSecond = (loavesPerMinute / 60) * avgPrice * netMargin;
    const amount = Math.max(1, Math.round(earningsPerSecond * elapsedSeconds * 100) / 100);

    return {
      elapsedSeconds,
      amount,
      wasCapped,
    };
  },
};

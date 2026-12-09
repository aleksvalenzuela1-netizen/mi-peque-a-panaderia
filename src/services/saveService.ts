/**
 * @file saveService.ts
 * @description Persistencia automática en localStorage separada por cuenta/perfil
 * (`bakery_save_${accountId}` y `bakery_save_guest`), preferencias globales de audio/idioma
 * y cálculo de ganancias fuera de línea (hasta 8 horas máximas) para Boulangerie Sol.
 */

import {
  AccessibilitySettings,
  BakeryFloorZoneId,
  BakerySaveData,
  CityPlacementSaveState,
  DAILY_STREAK_REWARDS,
  DailyStreakState,
  DailyStreakStatus,
  FloatingLabelScale,
  FpsLimit,
  GRAPHICS_QUALITY_PRESETS,
  GraphicsQuality,
  GraphicsSettings,
  OfflineEarningsReport,
  ProductId,
  PRODUCTS_CATALOG,
  ResolutionScale,
} from '../types/bakery';

import { AdManager } from './AdManager';
import { cloudSyncService } from './cloudSyncService';

const SAVE_KEY_PREFIX = 'bakery_save_';
const CITY_STATE_KEY_PREFIX = 'migamia_state_';
const TUTORIAL_KEY_PREFIX = 'bakery_tutorial_seen_';
const GUIDED60_KEY_PREFIX = 'bakery_guided60_done_';
const LAST_SEEN_BUILD_STORAGE_KEY = 'migamia_last_seen_build';
const DAILY_STREAK_KEY_PREFIX = 'bakery_daily_streak_';
const CLOUD_CANONICAL_SAVE_KEY = 'migamia_cloud_save_v1';
const BACKUP_CODE_PREFIX = 'MIGAMIA1:';

// Preferencias globales del dispositivo (se mantienen entre sesiones)
const MUTE_STORAGE_KEY = 'boulangerie_sol_muted_v1';
const MUSIC_MUTE_STORAGE_KEY = 'boulangerie_sol_music_muted_v1';
const MUSIC_VOL_STORAGE_KEY = 'boulangerie_sol_music_vol_v1';
const SFX_VOL_STORAGE_KEY = 'boulangerie_sol_sfx_vol_v1';
const LANGUAGE_STORAGE_KEY = 'boulangerie_sol_lang_v1';
const GRAPHICS_SETTINGS_STORAGE_KEY = 'bakery_graphics_settings_v1';
const ACCESSIBILITY_SETTINGS_STORAGE_KEY = 'bakery_accessibility_settings_v1';
const HUD_SCALE_STORAGE_KEY = 'bakery_hud_scale_v1';

// Caché en memoria para evitar re-parsear localStorage y reescribir 20 ciudades sin cambios en cada guardado
const cachedSaveBaselineByAccount = new Map<string, BakerySaveData>();
const cachedStructuralFingerprintByAccount = new Map<string, { fp: string; writtenAt: number }>();
const cachedCitySerializedByKey = new Map<string, string>();
const cachedCrazyGamesSerializedByAccount = new Map<string, string>();

function computeSaveStructuralFingerprint(serializedWithoutTimestamp: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < serializedWithoutTimestamp.length; i += 1) {
    h ^= serializedWithoutTimestamp.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${serializedWithoutTimestamp.length}:${(h >>> 0).toString(16)}`;
}

function invalidateAccountSaveCaches(accountId: string): void {
  cachedSaveBaselineByAccount.delete(accountId);
  cachedStructuralFingerprintByAccount.delete(accountId);
  cachedCrazyGamesSerializedByAccount.delete(accountId);
  const cityPrefix = `${accountId}:`;
  for (const key of cachedCitySerializedByKey.keys()) {
    if (key.startsWith(cityPrefix)) {
      cachedCitySerializedByKey.delete(key);
    }
  }
}

export const HUD_SCALE_MIN = 0.7;
export const HUD_SCALE_MAX = 1.2;
export const HUD_SCALE_STEP = 0.05;
export const HUD_SCALE_DESKTOP_DEFAULT = 1.0;
export const HUD_SCALE_MOBILE_DEFAULT = 0.8;

const VALID_QUALITIES: ReadonlyArray<GraphicsQuality> = ['low', 'medium', 'high'];
const VALID_RESOLUTIONS: ReadonlyArray<ResolutionScale> = [0.5, 0.75, 1.0];
const VALID_FPS: ReadonlyArray<FpsLimit> = [30, 60];
const VALID_FLOATING_SCALES: ReadonlyArray<FloatingLabelScale> = ['compact', 'normal', 'large'];

export function getDefaultAccessibilitySettings(): AccessibilitySettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    reducedCameraMotion: prefersReduced,
    floatingLabelScale: 'normal',
  };
}

export function isCompactMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const w = typeof window.innerWidth === 'number' ? window.innerWidth : 1280;
  const h = typeof window.innerHeight === 'number' ? window.innerHeight : 720;
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return w <= 820 || h <= 520 || (mobileUa && w <= 960);
}

export function clampHudScale(scale: number): number {
  if (!Number.isFinite(scale)) return HUD_SCALE_DESKTOP_DEFAULT;
  const clamped = Math.max(HUD_SCALE_MIN, Math.min(HUD_SCALE_MAX, scale));
  return Math.round(clamped * 100) / 100;
}

function getCrazyGamesDataStore(): {
  getItem?: (key: string) => unknown;
  setItem?: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const w = window as unknown as {
      CrazyGames?: {
        SDK?: {
          environment?: string;
          data?: {
            getItem?: (key: string) => unknown;
            setItem?: (key: string, value: string) => void;
            removeItem?: (key: string) => void;
          };
        };
      };
    };
    const sdk = w.CrazyGames?.SDK;
    if (!sdk) return null;
    if (sdk.environment !== 'crazygames' && sdk.environment !== 'local') {
      return null;
    }
    if (!AdManager.isCrazyGamesSDKEnabled()) return null;
    return sdk.data ?? null;
  } catch {
    return null;
  }
}

function computeChecksum(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeUtf8Base64(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function getDefaultGraphicsSettings(): GraphicsSettings {
  if (typeof window !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isLikelyMobile =
      /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
      (typeof window.innerWidth === 'number' && window.innerWidth <= 820);
    const cores =
      typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency > 0
        ? navigator.hardwareConcurrency
        : 8;
    const navWithMem = navigator as Navigator & { deviceMemory?: number };
    const mem =
      typeof navWithMem.deviceMemory === 'number' && navWithMem.deviceMemory > 0
        ? navWithMem.deviceMemory
        : 8;
    if (cores <= 2 || mem <= 2) {
      return { ...GRAPHICS_QUALITY_PRESETS.low };
    }
    if (isLikelyMobile || cores <= 4 || mem <= 4) {
      return { ...GRAPHICS_QUALITY_PRESETS.medium };
    }
  }
  return { ...GRAPHICS_QUALITY_PRESETS.high };
}

export const MAX_OFFLINE_SECONDS = 8 * 60 * 60; // 8 horas máximo
export const MIN_OFFLINE_SECONDS = 15;          // Mínimo 15 segundos para mostrar bienvenida

function getSaveKey(accountId: string): string {
  return `${SAVE_KEY_PREFIX}${accountId}`;
}

export function getCityStateStorageKey(accountId: string, cityCode: string): string {
  const safeUser = String(accountId || 'guest').trim() || 'guest';
  const safeCity = String(cityCode || 'mx').trim().toLowerCase() || 'mx';
  return `${CITY_STATE_KEY_PREFIX}${safeUser}_${safeCity}`;
}

function getTutorialKey(accountId: string): string {
  return `${TUTORIAL_KEY_PREFIX}${accountId}`;
}

function getGuided60Key(accountId: string): string {
  return `${GUIDED60_KEY_PREFIX}${accountId}`;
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

const SAVE_BACKUP_KEY_PREFIX = 'bakery_save_backup_';

function getBackupSaveKey(accountId: string): string {
  return `${SAVE_BACKUP_KEY_PREFIX}${accountId}`;
}

function getLegacySaveKeys(accountId: string): string[] {
  const keys = [
    `migamia_save_${accountId}`,
    `miga_mia_save_${accountId}`,
    `boulangerie_sol_save_${accountId}`,
  ];
  if (accountId === 'guest') {
    keys.push(
      'boulangerie_sol_save_v1',
      'boulangerie_sol_save',
      'miga_mia_save_v1',
      'miga_mia_save',
      'bakery_save_default',
    );
  }
  return keys;
}

function safeNumber(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeSaveData(rawObj: unknown): BakerySaveData | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const parsed = rawObj as Partial<BakerySaveData> & Record<string, unknown>;

  // Validar que al menos contiene señales de una partida real (dinero, nivel, xp o productos)
  const hasAnySignal =
    parsed.money !== undefined ||
    parsed.level !== undefined ||
    parsed.xp !== undefined ||
    parsed.products !== undefined ||
    parsed.placedObjects !== undefined ||
    parsed.bakeryName !== undefined;
  if (!hasAnySignal) return null;

  const level = Math.max(1, Math.floor(safeNumber(parsed.level, 1)));
  const xp = Math.max(0, Math.floor(safeNumber(parsed.xp, 0)));
  const money = Math.max(0, Math.round(safeNumber(parsed.money, 180) * 100) / 100);
  const goldenTickets = Math.max(0, Math.floor(safeNumber(parsed.goldenTickets, 0)));
  const flourKg = Math.max(0, Math.round(safeNumber(parsed.flourKg, 20)));
  const maxFlourKg = Math.max(20, Math.round(safeNumber(parsed.maxFlourKg, 30)));
  const popularity = Math.max(0, Math.min(100, Math.round(safeNumber(parsed.popularity, 65))));
  const bakeryRating = Math.max(
    1,
    Math.min(5, Math.round(safeNumber(parsed.bakeryRating, 3.2) * 100) / 100),
  );
  const lastSavedAt = safeNumber(parsed.lastSavedAt, Date.now());

  const defaultUpgrades: BakerySaveData['upgrades'] = {
    ovenSpeed: 0,
    displayCapacity: 0,
    bakerAssistant: 0,
    cashierBot: 0,
    autoRestock: 0,
    tartaRecipe: 0,
    cafeSeating: 0,
    sanitationCare: 0,
  };
  const upgrades = {
    ...defaultUpgrades,
    ...(parsed.upgrades && typeof parsed.upgrades === 'object' ? parsed.upgrades : {}),
  };

  const defaultEconomy: BakerySaveData['economy'] = {
    totalRevenue: 0,
    totalIngredientCost: 0,
    totalOperatingCost: 0,
    totalUpgradeSpend: 0,
    customersServed: 0,
    customersLost: 0,
    vipServed: 0,
    goldenTicketsEarned: 0,
    batchesBaked: 0,
    upgradesBought: 0,
    flourPacksBought: 0,
    dayTimeSeconds: 0,
    dayNumber: Math.max(1, Math.floor(safeNumber(parsed.dayNumber, 1))),
    currentHappyStreak: 0,
    bestHappyStreak: 0,
    totalBreadsBaked: 0,
    patioGuestsServed: 0,
    deliveriesCompleted: 0,
    takeawayOrdersCompleted: 0,
  };
  const economy = {
    ...defaultEconomy,
    ...(parsed.economy && typeof parsed.economy === 'object' ? parsed.economy : {}),
  };
  const minFlourSpend =
    Math.max(0, Math.floor(safeNumber(economy.flourPacksBought, 0))) * 20;
  if (safeNumber(economy.totalIngredientCost, 0) < minFlourSpend) {
    const diff = minFlourSpend - Math.max(0, safeNumber(economy.totalIngredientCost, 0));
    economy.totalIngredientCost = minFlourSpend;
    if (safeNumber(economy.totalOperatingCost, 0) >= diff) {
      economy.totalOperatingCost = Math.max(
        0,
        Math.round((safeNumber(economy.totalOperatingCost, 0) - diff) * 100) / 100,
      );
    }
  }

  const defaultBoosts = { doubleRevenue: 0, turboOven: 0, vipMagnet: 0 };
  const activeBoosts = {
    ...defaultBoosts,
    ...(parsed.activeBoosts && typeof parsed.activeBoosts === 'object' ? parsed.activeBoosts : {}),
  };

  return {
    ...(parsed as BakerySaveData),
    version: Math.max(1, Math.floor(safeNumber(parsed.version, 4))),
    lastSavedAt,
    isOpen: typeof parsed.isOpen === 'boolean' ? parsed.isOpen : true,
    money,
    goldenTickets,
    level,
    xp,
    flourKg,
    maxFlourKg,
    popularity,
    bakeryRating,
    upgrades,
    unlockedRewards: Array.isArray(parsed.unlockedRewards) ? parsed.unlockedRewards : [],
    activeBoosts,
    products:
      parsed.products && typeof parsed.products === 'object'
        ? parsed.products
        : {},
    economy,
    storyMissions: Array.isArray(parsed.storyMissions) ? parsed.storyMissions : [],
    dailyMissions: Array.isArray(parsed.dailyMissions) ? parsed.dailyMissions : [],
    sideMissions: Array.isArray(parsed.sideMissions) ? parsed.sideMissions : [],
    dailyBaseStats: {
      breadSold: safeNumber(parsed.dailyBaseStats?.breadSold, economy.customersServed),
      batchesBaked: safeNumber(parsed.dailyBaseStats?.batchesBaked, economy.batchesBaked),
      flourBought: safeNumber(parsed.dailyBaseStats?.flourBought, economy.flourPacksBought),
      vipServed: safeNumber(parsed.dailyBaseStats?.vipServed, economy.vipServed),
    },
    activeSkinId: parsed.activeSkinId ?? 'classic_brick',
    unlockedSkins: Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins
      : ['classic_brick'],
    unlockedSecretRecipes: Array.isArray(parsed.unlockedSecretRecipes)
      ? parsed.unlockedSecretRecipes
      : [],
    goldenCrumbs: Math.max(0, Math.floor(safeNumber(parsed.goldenCrumbs, 0))),
    prestigeResetCount: Math.max(0, Math.floor(safeNumber(parsed.prestigeResetCount, 0))),
    perfectBakesCount: Math.max(0, Math.floor(safeNumber(parsed.perfectBakesCount, 0))),
    nightsSurvived: Math.max(
      0,
      Math.floor(safeNumber(parsed.nightsSurvived, Math.max(0, economy.dayNumber - 1))),
    ),
    lifetimeRevenueAllCycles: Math.max(
      economy.totalRevenue,
      safeNumber(parsed.lifetimeRevenueAllCycles, economy.totalRevenue),
    ),
    principalBakers: parsed.principalBakers,
    serviceStreak: Math.max(0, Math.floor(safeNumber(parsed.serviceStreak, 0))),
    perfectFreshCharges: Math.max(0, Math.floor(safeNumber(parsed.perfectFreshCharges, 0))),
    perfectFreshProductId: parsed.perfectFreshProductId ?? null,
    floorStyleId: parsed.floorStyleId ?? 'classic_checker',
    unlockedFloorStyles: Array.isArray(parsed.unlockedFloorStyles) && parsed.unlockedFloorStyles.length > 0
      ? Array.from(new Set(['classic_checker', ...parsed.unlockedFloorStyles]))
      : ['classic_checker'],
    cleanliness: Math.max(0, Math.min(100, Math.round(safeNumber(parsed.cleanliness, 100)))),
    promoterSkinId: parsed.promoterSkinId ?? 'classic_flyer',
    unlockedPromoterSkins:
      Array.isArray(parsed.unlockedPromoterSkins) && parsed.unlockedPromoterSkins.length > 0
        ? Array.from(new Set(['classic_flyer', ...parsed.unlockedPromoterSkins]))
        : ['classic_flyer'],
    hudScale:
      typeof parsed.hudScale === 'number' && Number.isFinite(parsed.hudScale)
        ? clampHudScale(parsed.hudScale)
        : undefined,
    lastSeenChangelogVersion:
      typeof parsed.lastSeenChangelogVersion === 'string' &&
      parsed.lastSeenChangelogVersion.trim().length > 0
        ? parsed.lastSeenChangelogVersion.trim()
        : undefined,
    unlockedFloorZones: Array.isArray(parsed.unlockedFloorZones)
      ? Array.from(
          new Set(
            parsed.unlockedFloorZones.filter(
              (z): z is 'coffee_bar' | 'second_oven' | 'cold_pastry_case' | 'vip_tables_zone' =>
                z === 'coffee_bar' ||
                z === 'second_oven' ||
                z === 'cold_pastry_case' ||
                z === 'vip_tables_zone',
            ),
          ),
        )
      : [],
    pendingCashPiles: Array.isArray(parsed.pendingCashPiles)
      ? parsed.pendingCashPiles
          .filter(
            (p) =>
              p &&
              typeof p === 'object' &&
              typeof p.amount === 'number' &&
              Number.isFinite(p.amount) &&
              p.amount > 0,
          )
          .map((p) => ({
            id: typeof p.id === 'string' && p.id ? p.id : `cash_${Date.now()}`,
            source: p.source === 'table' ? ('table' as const) : ('register' as const),
            x: safeNumber(p.x, 2.75),
            y: safeNumber(p.y, 0.96),
            z: safeNumber(p.z, 0.75),
            amount: Math.round(Math.max(0.01, p.amount) * 100) / 100,
            billCount: Math.max(1, Math.min(24, Math.floor(safeNumber(p.billCount, 2)))),
            createdAt: safeNumber(p.createdAt, Date.now()),
          }))
      : [],
    hiredStaff: Array.isArray(parsed.hiredStaff)
      ? parsed.hiredStaff
          .filter((mem) => mem && typeof mem === 'object')
          .map((mem) => {
            const safeLv = Math.max(1, Math.min(10, Math.floor(safeNumber(mem.level, 1))));
            return {
              ...mem,
              level: safeLv,
              speedLevel: Math.max(1, Math.min(10, Math.floor(safeNumber(mem.speedLevel, safeLv)))),
              capacityLevel: Math.max(
                1,
                Math.min(10, Math.floor(safeNumber(mem.capacityLevel, safeLv))),
              ),
            };
          })
      : [],
  };
}

function readNormalizedKey(storageKey: string): BakerySaveData | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    return normalizeSaveData(JSON.parse(raw));
  } catch {
    return null;
  }
}

function readCloudSaveForAccount(accountId: string): BakerySaveData | null {
  try {
    const store = getCrazyGamesDataStore();
    if (!store?.getItem) return null;
    const candidates: BakerySaveData[] = [];
    const keys = [getSaveKey(accountId), CLOUD_CANONICAL_SAVE_KEY];
    for (const key of keys) {
      const raw = store.getItem(key);
      if (typeof raw !== 'string' || !raw) continue;
      try {
        const parsed = JSON.parse(raw) as unknown;
        // Verificar que el guardado canónico corresponda al mismo perfil o que no esté atado a otro perfil distinto
        if (key === CLOUD_CANONICAL_SAVE_KEY && parsed && typeof parsed === 'object') {
          const ownerId = (parsed as { __accountId?: string }).__accountId;
          if (ownerId && ownerId !== accountId && accountId !== 'guest') {
            continue;
          }
        }
        const normalized = normalizeSaveData(parsed);
        if (normalized) candidates.push(normalized);
      } catch {
        // Ignorar entradas corruptas
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => pickBetterSaveOrder(b, a));
    return candidates[0];
  } catch {
    return null;
  }
}

function writeCloudSaveForAccount(accountId: string, data: BakerySaveData): void {
  try {
    const store = getCrazyGamesDataStore();
    if (!store?.setItem) return;
    if (isFreshUninitializedSave(data)) return;

    if (!cachedCrazyGamesSerializedByAccount.has(accountId)) {
      const existingCloud = readCloudSaveForAccount(accountId);
      if (existingCloud && !isFreshUninitializedSave(existingCloud)) {
        if (isSaveStrictlyHigher(existingCloud, data)) {
          return;
        }
      }
    }

    const payload = JSON.stringify({
      ...data,
      __accountId: accountId,
    });
    // CrazyGames SDK.data tiene límite de tamaño por clave (~1MB); validar antes de escribir
    if (payload.length > 900_000) return;
    if (cachedCrazyGamesSerializedByAccount.get(accountId) === payload) return;
    cachedCrazyGamesSerializedByAccount.set(accountId, payload);
    store.setItem(getSaveKey(accountId), payload);
    store.setItem(CLOUD_CANONICAL_SAVE_KEY, payload);
  } catch {
    // Ignorar si el SDK no está disponible o falla cuota
  }
}

function hasSavedCityBranchProgress(cityState?: CityPlacementSaveState | null): boolean {
  return Boolean(
    cityState &&
      (cityState.hasBranchProgress === true ||
        (typeof cityState.level === 'number' && Number.isFinite(cityState.level))),
  );
}

function getCityBranchProgressScore(cityState?: CityPlacementSaveState | null): number {
  if (!cityState || !hasSavedCityBranchProgress(cityState)) return 0;
  const lv = Math.max(1, Math.floor(safeNumber(cityState.level, 1)));
  const xp = Math.max(0, Math.floor(safeNumber(cityState.xp, 0)));
  const zones = Array.isArray(cityState.unlockedFloorZones) ? cityState.unlockedFloorZones.length * 80 : 0;
  const owned = Array.isArray(cityState.ownedShopItems) ? cityState.ownedShopItems.length * 20 : 0;
  const staff = Array.isArray(cityState.hiredStaff)
    ? cityState.hiredStaff.reduce((acc, s) => {
        if (!s) return acc;
        const spd = Math.max(1, Number(s.speedLevel ?? s.level ?? 1) || 1);
        const cap = Math.max(1, Number(s.capacityLevel ?? s.level ?? 1) || 1);
        return acc + 40 + (spd - 1) * 25 + (cap - 1) * 25;
      }, 0)
    : 0;
  const masteredBonus = cityState.cityMastered ? 50000 : 0;
  return lv * 100000 + xp * 10 + zones + owned + staff + masteredBonus;
}

function getEmpireMaxLevel(data: BakerySaveData): number {
  let maxLv = Math.max(1, Math.floor(safeNumber(data.level, 1)));
  if (data.cityLayouts && typeof data.cityLayouts === 'object') {
    for (const entry of Object.values(data.cityLayouts)) {
      if (entry && typeof entry.level === 'number' && Number.isFinite(entry.level)) {
        maxLv = Math.max(maxLv, Math.floor(entry.level));
      }
    }
  }
  if (Array.isArray(data.conqueredCountries) && data.conqueredCountries.length > 0) {
    maxLv = Math.max(maxLv, 6);
  }
  return maxLv;
}

function mergeCityLayoutsSafely(
  base?: Record<string, CityPlacementSaveState>,
  incoming?: Record<string, CityPlacementSaveState>,
  activeCityCode?: string,
): Record<string, CityPlacementSaveState> {
  const merged: Record<string, CityPlacementSaveState> = {};
  const activeKey = (activeCityCode || '').toLowerCase();

  if (base && typeof base === 'object') {
    for (const [rawCode, entry] of Object.entries(base)) {
      if (!rawCode || !entry) continue;
      const code = rawCode.toLowerCase();
      merged[code] = entry.cityCode === code ? entry : { ...entry, cityCode: code };
    }
  }

  if (incoming && typeof incoming === 'object') {
    for (const [rawCode, entry] of Object.entries(incoming)) {
      if (!rawCode || !entry) continue;
      const code = rawCode.toLowerCase();
      const nextEntry = entry.cityCode === code ? entry : { ...entry, cityCode: code };
      const prev = merged[code];
      if (!prev || code === activeKey) {
        merged[code] = nextEntry;
        continue;
      }
      const prevHasBranch = hasSavedCityBranchProgress(prev);
      const nextHasBranch = hasSavedCityBranchProgress(nextEntry);
      if (nextHasBranch && !prevHasBranch) {
        merged[code] = nextEntry;
      } else if (!nextHasBranch && prevHasBranch) {
        // Nunca degradar una ciudad con progreso completo por una entrada solo de distribución
        continue;
      } else if (
        (nextEntry.savedAt ?? 0) > (prev.savedAt ?? 0) ||
        ((nextEntry.savedAt ?? 0) === (prev.savedAt ?? 0) &&
          getCityBranchProgressScore(nextEntry) >= getCityBranchProgressScore(prev))
      ) {
        merged[code] = nextEntry;
      }
    }
  }

  return merged;
}

export function getSaveProgressScore(data: BakerySaveData): number {
  const activeCity = (data.currentCountryCode || 'mx').toLowerCase();
  const floorZonesScore = (data.unlockedFloorZones?.length ?? 0) * 80;
  const staffScore = Array.isArray(data.hiredStaff)
    ? data.hiredStaff.reduce((acc, s) => {
        if (!s) return acc;
        const spd = Math.max(1, Number(s.speedLevel ?? s.level ?? 1) || 1);
        const cap = Math.max(1, Number(s.capacityLevel ?? s.level ?? 1) || 1);
        return acc + 40 + (spd - 1) * 25 + (cap - 1) * 25;
      }, 0)
    : 0;
  const principalScore = data.principalBakers
    ? Object.values(data.principalBakers).reduce((acc, b) => {
        if (!b) return acc;
        const extra =
          Math.max(0, (b.speedLevel ?? 1) - 1) +
          Math.max(0, (b.carryLevel ?? 1) - 1) +
          Math.max(0, (b.charismaLevel ?? 1) - 1);
        return acc + extra * 25;
      }, 0)
    : 0;
  const activeBranchScore =
    (data.level ?? 1) * 100000 +
    (data.xp ?? 0) * 10 +
    (data.ownedShopItems?.length ?? 0) * 20 +
    floorZonesScore +
    staffScore +
    (data.cityMastered ? 50000 : 0);

  // Sumar también el progreso independiente guardado en las demás ciudades
  let otherCitiesScore = 0;
  if (data.cityLayouts && typeof data.cityLayouts === 'object') {
    for (const [rawCode, entry] of Object.entries(data.cityLayouts)) {
      if (!rawCode || !entry) continue;
      if (rawCode.toLowerCase() === activeCity) continue;
      otherCitiesScore += getCityBranchProgressScore(entry);
    }
  }

  const conqueredScore = (data.conqueredCountries?.length ?? 0) * 600000;
  const visitedScore = Math.max(0, (data.visitedCountries?.length ?? 1) - 1) * 5000;
  const prestigeScore = (data.prestigeResetCount ?? 0) * 200000;

  return (
    activeBranchScore +
    otherCitiesScore +
    conqueredScore +
    visitedScore +
    prestigeScore +
    (data.economy?.customersServed ?? 0) * 5 +
    principalScore
  );
}

function pickBetterSaveOrder(a: BakerySaveData, b: BakerySaveData): number {
  const aFresh = isFreshUninitializedSave(a);
  const bFresh = isFreshUninitializedSave(b);
  if (aFresh !== bFresh) return aFresh ? -1 : 1;
  const aMaxLv = getEmpireMaxLevel(a);
  const bMaxLv = getEmpireMaxLevel(b);
  if (aMaxLv !== bMaxLv) return aMaxLv - bMaxLv;
  const scoreDiff = getSaveProgressScore(a) - getSaveProgressScore(b);
  if (scoreDiff !== 0) return scoreDiff;
  return (a.lastSavedAt ?? 0) - (b.lastSavedAt ?? 0);
}

export function isSaveStrictlyHigher(candidate: BakerySaveData, baseline: BakerySaveData): boolean {
  if (isFreshUninitializedSave(candidate)) return false;
  if (isFreshUninitializedSave(baseline)) return true;
  const candMaxLv = getEmpireMaxLevel(candidate);
  const baseMaxLv = getEmpireMaxLevel(baseline);
  if (candMaxLv > baseMaxLv) return true;
  if (candMaxLv < baseMaxLv) return false;
  return getSaveProgressScore(candidate) > getSaveProgressScore(baseline);
}

function isFreshUninitializedSave(data: BakerySaveData): boolean {
  if ((data.conqueredCountries?.length ?? 0) > 0) return false;
  if ((data.visitedCountries?.length ?? 0) > 1) return false;
  if ((data.prestigeResetCount ?? 0) > 0) return false;
  if (getEmpireMaxLevel(data) > 1) return false;

  const name = (data.bakeryName ?? '').trim().toLowerCase();
  const hasRegisteredTag =
    typeof data.bakeryTagCode === 'string' && /^\d{4}$/.test(data.bakeryTagCode.trim());
  const isDefaultName = (!name || name === 'miga mia' || name === 'miga mía') && !hasRegisteredTag;
  const customers = data.economy?.customersServed ?? 0;
  const batches = data.economy?.batchesBaked ?? 0;
  const ownedCount = data.ownedShopItems?.length ?? 0;
  const floorZonesCount = data.unlockedFloorZones?.length ?? 0;
  const hiredCount = data.hiredStaff?.length ?? 0;
  const level = data.level ?? 1;
  const xp = data.xp ?? 0;
  const placedCount = data.placedObjects ? Object.keys(data.placedObjects).length : 0;

  return (
    level <= 1 &&
    xp <= 0 &&
    customers <= 0 &&
    batches <= 0 &&
    ownedCount <= 2 &&
    floorZonesCount === 0 &&
    hiredCount === 0 &&
    placedCount <= 6 &&
    isDefaultName
  );
}

/**
 * Busca el mejor progreso local existente en este dispositivo (ej. invitado o cuenta local previa)
 * para migrarlo hacia arriba la primera vez que el jugador inicia sesión en la nube con Google.
 */
function findBestLocalSaveForMigration(targetAccountId: string): {
  sourceAccountId: string;
  data: BakerySaveData;
} | null {
  try {
    const candidates: Array<{ sourceAccountId: string; data: BakerySaveData }> = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (!key.startsWith(SAVE_KEY_PREFIX) || key.startsWith(SAVE_BACKUP_KEY_PREFIX)) {
        continue;
      }
      const sourceAccountId = key.slice(SAVE_KEY_PREFIX.length);
      if (!sourceAccountId || sourceAccountId === targetAccountId) continue;
      const loaded = saveService.loadGame(sourceAccountId);
      if (loaded && !isFreshUninitializedSave(loaded)) {
        candidates.push({ sourceAccountId, data: loaded });
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => pickBetterSaveOrder(b.data, a.data));
    return candidates[0];
  } catch {
    return null;
  }
}

function hydrateLocalCacheFromCloud(accountId: string, cloudSave: BakerySaveData): void {
  try {
    invalidateAccountSaveCaches(accountId);
    const serialized = JSON.stringify(cloudSave);
    localStorage.setItem(getSaveKey(accountId), serialized);
    localStorage.setItem(getBackupSaveKey(accountId), serialized);
    cachedSaveBaselineByAccount.set(accountId, cloudSave);
    if (cloudSave.cityLayouts) {
      for (const [cityCode, cityState] of Object.entries(cloudSave.cityLayouts)) {
        if (cityState) {
          saveService.saveCityState(accountId, cityCode, cityState);
        }
      }
    }
    if (typeof cloudSave.hudScale === 'number') {
      saveService.saveHudScale(cloudSave.hudScale);
    }
  } catch {
    // Ignorar errores de cuota
  }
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

  saveCityState(
    accountId: string | null,
    cityCode: string,
    state: CityPlacementSaveState,
  ): void {
    if (!accountId || !cityCode) return;
    try {
      const normalizedCity = cityCode.toLowerCase();
      const cacheKey = `${accountId}:${normalizedCity}`;
      const serialized = JSON.stringify(state);
      if (cachedCitySerializedByKey.get(cacheKey) === serialized) {
        return;
      }
      cachedCitySerializedByKey.set(cacheKey, serialized);
      localStorage.setItem(getCityStateStorageKey(accountId, normalizedCity), serialized);
    } catch {
      // Ignorar errores de cuota
    }
  },

  loadCityState(
    accountId: string | null,
    cityCode: string,
  ): CityPlacementSaveState | null {
    if (!accountId || !cityCode) return null;
    try {
      const raw = localStorage.getItem(getCityStateStorageKey(accountId, cityCode));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CityPlacementSaveState;
      if (!parsed || typeof parsed !== 'object' || !parsed.placedObjects) {
        return null;
      }
      return JSON.parse(JSON.stringify(parsed)) as CityPlacementSaveState;
    } catch {
      return null;
    }
  },

  loadGame(accountId: string | null): BakerySaveData | null {
    if (!accountId) return null;
    try {
      const primaryKey = getSaveKey(accountId);
      const backupKey = getBackupSaveKey(accountId);
      let parsed = readNormalizedKey(primaryKey);
      const backup = readNormalizedKey(backupKey);

      // Si el guardado principal falta o se vio sobrescrito/degradado respecto al respaldo, recuperar respaldo
      if (!parsed && backup) {
        parsed = backup;
      } else if (
        parsed &&
        backup &&
        (isFreshUninitializedSave(parsed) || isSaveStrictlyHigher(backup, parsed))
      ) {
        parsed = backup;
      }

      // Buscar claves heredadas si todavía no hay partida en la clave actual
      if (!parsed) {
        for (const legacyKey of getLegacySaveKeys(accountId)) {
          const legacy = readNormalizedKey(legacyKey);
          if (legacy) {
            parsed = legacy;
            break;
          }
        }
      }

      // Comparar también contra la nube de CrazyGames SDK v3 si está disponible para nunca empezar en nivel 1
      const cloudSave = readCloudSaveForAccount(accountId);
      if (cloudSave && !isFreshUninitializedSave(cloudSave)) {
        if (!parsed || isSaveStrictlyHigher(cloudSave, parsed)) {
          parsed = cloudSave;
        }
      }

      if (!parsed) return null;

      const cityLayouts: Record<string, CityPlacementSaveState> = mergeCityLayoutsSafely(
        undefined,
        parsed.cityLayouts,
      );
      const prefix = `${CITY_STATE_KEY_PREFIX}${accountId}_`;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          const cityCode = k.slice(prefix.length).toLowerCase();
          const loadedCity = this.loadCityState(accountId, cityCode);
          if (loadedCity) {
            const existingCityLayout = cityLayouts[cityCode];
            const loadedHasBranch = hasSavedCityBranchProgress(loadedCity);
            const existingHasBranch = hasSavedCityBranchProgress(existingCityLayout);
            if (
              !existingCityLayout ||
              (loadedHasBranch && !existingHasBranch) ||
              (loadedHasBranch === existingHasBranch &&
                (loadedCity.savedAt ?? 0) > (existingCityLayout.savedAt ?? 0))
            ) {
              cityLayouts[cityCode] = { ...loadedCity, cityCode };
            }
          }
        }
      }
      const activeCity = (parsed.currentCountryCode || 'mx').toLowerCase();
      parsed.currentCountryCode = activeCity;
      const localActiveCity = this.loadCityState(accountId, activeCity);
      const layoutActiveCity = cityLayouts[activeCity];
      const activeCityState =
        localActiveCity && layoutActiveCity
          ? hasSavedCityBranchProgress(localActiveCity) && !hasSavedCityBranchProgress(layoutActiveCity)
            ? localActiveCity
            : !hasSavedCityBranchProgress(localActiveCity) && hasSavedCityBranchProgress(layoutActiveCity)
              ? layoutActiveCity
              : (localActiveCity.savedAt ?? 0) > (layoutActiveCity.savedAt ?? 0)
                ? localActiveCity
                : layoutActiveCity
          : localActiveCity ?? layoutActiveCity;
      if (activeCityState) {
        cityLayouts[activeCity] = { ...activeCityState, cityCode: activeCity };
        const parsedHasPlaced =
          Boolean(parsed.placedObjects) && Object.keys(parsed.placedObjects ?? {}).length > 0;
        const cityIsNewerOrEqual =
          (activeCityState.savedAt ?? 0) >= (parsed.lastSavedAt ?? 0) - 2000;
        if (
          activeCityState.placedObjects &&
          Object.keys(activeCityState.placedObjects).length > 0 &&
          (!parsedHasPlaced || cityIsNewerOrEqual)
        ) {
          parsed.placedObjects = JSON.parse(JSON.stringify(activeCityState.placedObjects));
        }
        const placedKeys = new Set(Object.keys(parsed.placedObjects ?? {}));
        // Preservar ítems del almacén excluyendo cualquier objeto ya colocado en el piso
        const mergedStoredShop = Array.from(
          new Set([
            ...(parsed.storedShopItems ?? []),
            ...(activeCityState.storedShopItems ?? []),
          ]),
        ).filter((id) => !placedKeys.has(id));
        parsed.storedShopItems = mergedStoredShop;

        const mergedStoredMovable = Array.from(
          new Set([
            ...(parsed.storedMovableObjects ?? []),
            ...(activeCityState.storedMovableObjects ?? []),
          ]),
        ).filter((id) => !placedKeys.has(id));
        parsed.storedMovableObjects = mergedStoredMovable;

        if (activeCityState.ownedShopItems && activeCityState.ownedShopItems.length > 0) {
          const mergedOwned = new Set([
            ...(parsed.ownedShopItems ?? []),
            ...activeCityState.ownedShopItems,
          ]);
          parsed.ownedShopItems = Array.from(mergedOwned);
        }
        if (activeCityState.wallColorId) {
          parsed.wallColorId = activeCityState.wallColorId;
        }
        if (activeCityState.unlockedWallColors && activeCityState.unlockedWallColors.length > 0) {
          const mergedWalls = new Set([
            ...(parsed.unlockedWallColors ?? []),
            ...activeCityState.unlockedWallColors,
          ]);
          parsed.unlockedWallColors = Array.from(mergedWalls);
        }
        if (activeCityState.floorStyleId) {
          parsed.floorStyleId = activeCityState.floorStyleId;
        }
        if (activeCityState.unlockedFloorStyles && activeCityState.unlockedFloorStyles.length > 0) {
          const mergedFloors = new Set([
            'classic_checker' as const,
            ...(parsed.unlockedFloorStyles ?? []),
            ...activeCityState.unlockedFloorStyles,
          ]);
          parsed.unlockedFloorStyles = Array.from(mergedFloors);
        }
        if (typeof activeCityState.expansionLevel === 'number') {
          parsed.expansionLevel = Math.max(parsed.expansionLevel ?? 0, activeCityState.expansionLevel);
        }
        if (typeof activeCityState.patioLeftUnlocked === 'boolean') {
          parsed.patioLeftUnlocked = Boolean(parsed.patioLeftUnlocked || activeCityState.patioLeftUnlocked);
        }
        if (typeof activeCityState.patioRightUnlocked === 'boolean') {
          parsed.patioRightUnlocked = Boolean(parsed.patioRightUnlocked || activeCityState.patioRightUnlocked);
        }
        if (typeof activeCityState.parkingUnlocked === 'boolean') {
          parsed.parkingUnlocked = Boolean(parsed.parkingUnlocked || activeCityState.parkingUnlocked);
        }
        if (
          Array.isArray(activeCityState.unlockedFloorZones) &&
          activeCityState.unlockedFloorZones.length > 0
        ) {
          const validZones = activeCityState.unlockedFloorZones.filter(
            (z): z is BakeryFloorZoneId =>
              z === 'coffee_bar' ||
              z === 'second_oven' ||
              z === 'cold_pastry_case' ||
              z === 'vip_tables_zone',
          );
          parsed.unlockedFloorZones = Array.from(
            new Set<BakeryFloorZoneId>([...(parsed.unlockedFloorZones ?? []), ...validZones]),
          );
        }
        parsed.layoutPresets = JSON.parse(JSON.stringify(activeCityState.layoutPresets ?? parsed.layoutPresets ?? {}));
        parsed.activeLayoutPreset = activeCityState.activeLayoutPreset ?? parsed.activeLayoutPreset ?? null;
        if (!parsed.cityItemLevels) parsed.cityItemLevels = {};
        if (activeCityState.itemLevels) {
          parsed.cityItemLevels[activeCity] = {
            ...(parsed.cityItemLevels[activeCity] ?? {}),
            ...(JSON.parse(JSON.stringify(activeCityState.itemLevels)) as Record<string, number>),
          };
        }
      }
      parsed.cityLayouts = cityLayouts;
      cachedSaveBaselineByAccount.set(accountId, parsed);
      return parsed;
    } catch {
      return null;
    }
  },

  saveGame(
    accountId: string | null,
    data: BakerySaveData,
    options?: { flushCloud?: boolean; forceWrite?: boolean },
  ): void {
    if (!accountId) return;
    try {
      const normalized = normalizeSaveData(data);
      if (!normalized) return;

      if (this.hasCustomHudScale()) {
        normalized.hudScale = this.loadHudScale();
      }
      const seenChangelog = this.loadLastSeenChangelogVersion(accountId);
      if (seenChangelog) {
        normalized.lastSeenChangelogVersion = seenChangelog;
      }

      const primaryKey = getSaveKey(accountId);
      const backupKey = getBackupSaveKey(accountId);
      let existing = cachedSaveBaselineByAccount.get(accountId) ?? null;
      if (!existing) {
        existing =
          readNormalizedKey(primaryKey) ??
          readNormalizedKey(backupKey) ??
          readCloudSaveForAccount(accountId);
      }

      let cityChanged = false;
      const incomingCity = (normalized.currentCountryCode || 'mx').toLowerCase();
      if (existing) {
        const existingIsReal = !isFreshUninitializedSave(existing);
        const incomingIsFresh = isFreshUninitializedSave(normalized);
        const existingLevel = existing.level ?? 1;
        const incomingLevel = normalized.level ?? 1;
        const existingScore = getSaveProgressScore(existing);
        const incomingScore = getSaveProgressScore(normalized);

        const existingCity = (existing.currentCountryCode || 'mx').toLowerCase();
        cityChanged = incomingCity !== existingCity;
        const isIntentionalPrestigeOrRelocation =
          (normalized.prestigeResetCount ?? 0) > (existing.prestigeResetCount ?? 0) ||
          (normalized.conqueredCountries?.length ?? 0) > (existing.conqueredCountries?.length ?? 0) ||
          cityChanged;
        const isLiveSameSessionUpdate =
          incomingCity === existingCity &&
          incomingLevel === existingLevel &&
          (normalized.xp ?? 0) >= (existing.xp ?? 0) &&
          (normalized.economy?.customersServed ?? 0) >= (existing.economy?.customersServed ?? 0);

        // 1. Protección contra regresión: nunca sobrescribir progreso real con un estado inicial o de menor avance
        if (existingIsReal && !isIntentionalPrestigeOrRelocation) {
          if (
            incomingIsFresh ||
            incomingLevel < existingLevel ||
            (!isLiveSameSessionUpdate && incomingScore < existingScore)
          ) {
            return;
          }
        }

        // Conservar el progreso independiente de otras ciudades guardadas previamente
        normalized.cityLayouts = mergeCityLayoutsSafely(
          existing.cityLayouts,
          normalized.cityLayouts,
          incomingCity,
        );

        // 2. Proteger colocaciones si la lectura entrante viene accidentalmente vacía
        const existingPlacedCount = existing.placedObjects ? Object.keys(existing.placedObjects).length : 0;
        const incomingPlacedCount = normalized.placedObjects ? Object.keys(normalized.placedObjects).length : 0;
        if (existingPlacedCount > 0 && incomingPlacedCount === 0 && existingCity === incomingCity) {
          normalized.placedObjects = JSON.parse(JSON.stringify(existing.placedObjects));
        }

        const normalizedPlacedKeys = new Set(Object.keys(normalized.placedObjects ?? {}));

        // 3. Proteger almacén y equipamiento únicamente dentro de la MISMA ciudad (nunca mezclar entre sucursales)
        if (existingCity === incomingCity && existing.storedShopItems && existing.storedShopItems.length > 0) {
          const mergedStored = Array.from(
            new Set([...(normalized.storedShopItems ?? []), ...existing.storedShopItems]),
          ).filter((id) => !normalizedPlacedKeys.has(id));
          normalized.storedShopItems = mergedStored;
        }

        if (existingCity === incomingCity && existing.storedMovableObjects && existing.storedMovableObjects.length > 0) {
          const mergedMovable = Array.from(
            new Set([...(normalized.storedMovableObjects ?? []), ...existing.storedMovableObjects]),
          ).filter((id) => !normalizedPlacedKeys.has(id));
          normalized.storedMovableObjects = mergedMovable;
        }

        if (existingCity === incomingCity && existing.ownedShopItems && existing.ownedShopItems.length > 0) {
          const mergedOwned = Array.from(
            new Set([...(normalized.ownedShopItems ?? []), ...existing.ownedShopItems]),
          );
          normalized.ownedShopItems = mergedOwned;
        }

        if (
          existingCity === incomingCity &&
          existing.unlockedFloorZones &&
          existing.unlockedFloorZones.length > 0
        ) {
          normalized.unlockedFloorZones = Array.from(
            new Set<BakeryFloorZoneId>([
              ...(normalized.unlockedFloorZones ?? []),
              ...existing.unlockedFloorZones,
            ]),
          );
        }
      }

      const serialized = JSON.stringify(normalized);
      const savedAtRegex = /"lastSavedAt":\d+/g;
      const structuralFp = computeSaveStructuralFingerprint(serialized.replace(savedAtRegex, '"lastSavedAt":0'));
      const prevCache = cachedStructuralFingerprintByAccount.get(accountId);
      const nowMs = Date.now();
      const shouldFlushCloudNow = Boolean(cityChanged || options?.flushCloud);

      // Si no cambió nada estructuralmente ni ha pasado suficiente tiempo, evitar escrituras redundantes en disco
      if (
        !options?.forceWrite &&
        !shouldFlushCloudNow &&
        prevCache &&
        prevCache.fp === structuralFp &&
        nowMs - prevCache.writtenAt < 15_000
      ) {
        return;
      }

      cachedSaveBaselineByAccount.set(accountId, normalized);
      cachedStructuralFingerprintByAccount.set(accountId, { fp: structuralFp, writtenAt: nowMs });

      localStorage.setItem(primaryKey, serialized);

      // Mantener respaldo automático en cuanto haya progreso del jugador
      if (!isFreshUninitializedSave(normalized)) {
        localStorage.setItem(backupKey, serialized);
        writeCloudSaveForAccount(accountId, normalized);
        if (cloudSyncService.isActiveFirebaseAccount(accountId)) {
          cloudSyncService.scheduleCloudSave(accountId, normalized, shouldFlushCloudNow);
        }
      }

      // Escribir solo la sucursal activa o las ciudades cuyo estado realmente cambió (ahorra hasta 19 escrituras síncronas)
      if (normalized.cityLayouts) {
        const prevLayouts = existing?.cityLayouts;
        for (const [cityCode, cityState] of Object.entries(normalized.cityLayouts)) {
          if (!cityState) continue;
          const lowerCode = cityCode.toLowerCase();
          const prevCity = prevLayouts?.[lowerCode];
          if (
            lowerCode === incomingCity ||
            !prevCity ||
            (cityState.savedAt ?? 0) !== (prevCity.savedAt ?? 0)
          ) {
            this.saveCityState(accountId, lowerCode, cityState);
          }
        }
      }
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  },

  /**
   * Fuerza el envío inmediato del progreso activo a Cloud Firestore si hay sesión cloud y conexión.
   */
  async flushCloudSave(
    accountId: string | null,
    currentData?: BakerySaveData | null,
  ): Promise<boolean> {
    if (!accountId || !cloudSyncService.isActiveFirebaseAccount(accountId)) return false;
    if (!cloudSyncService.isOnline()) return false;
    const source = currentData ?? this.loadGame(accountId);
    if (!source) {
      const pending = await cloudSyncService.flushPendingSave();
      return pending.status === 'ok';
    }
    const normalized = normalizeSaveData(source);
    if (!normalized || isFreshUninitializedSave(normalized)) return false;
    if (this.hasCustomHudScale()) {
      normalized.hudScale = this.loadHudScale();
    }
    const seenChangelog = this.loadLastSeenChangelogVersion(accountId);
    if (seenChangelog) {
      normalized.lastSeenChangelogVersion = seenChangelog;
    }
    const res = await cloudSyncService.pushCloudSave(accountId, normalized, { force: true });
    return res.status === 'ok';
  },

  /**
   * Sincroniza progreso con la nube:
   * - Dentro de CrazyGames: usa CrazyGames SDK v3 Cloud Data (intacto).
   * - En web/móvil independiente con cuenta Google (Firebase): exige internet activo,
   *   carga el progreso más reciente/alto desde Firestore o migra progreso local hacia arriba en el primer acceso.
   */
  async syncFromCloud(
    accountId: string | null,
    currentInMemory?: BakerySaveData | null,
  ): Promise<BakerySaveData | null> {
    if (!accountId) return null;
    try {
      // 1) Rama Firebase Cloud Firestore para cuentas Google en web/móvil fuera de CrazyGames
      if (cloudSyncService.isActiveFirebaseAccount(accountId)) {
        if (!cloudSyncService.isOnline()) {
          return null;
        }
        const loadRes = await cloudSyncService.loadCloudSave(accountId);
        if (loadRes.status !== 'ok') {
          return null;
        }

        const cloudSave = loadRes.data ? normalizeSaveData(loadRes.data) : null;
        const cloudIsReal = Boolean(cloudSave && !isFreshUninitializedSave(cloudSave));

        const inMemNorm = currentInMemory ? normalizeSaveData(currentInMemory) : null;
        const localForAccount = this.loadGame(accountId);
        let localBest: BakerySaveData | null = null;

        if (inMemNorm && !isFreshUninitializedSave(inMemNorm)) {
          localBest = inMemNorm;
        }
        if (localForAccount && !isFreshUninitializedSave(localForAccount)) {
          if (
            !localBest ||
            isSaveStrictlyHigher(localForAccount, localBest) ||
            (!isSaveStrictlyHigher(localBest, localForAccount) &&
              (localForAccount.lastSavedAt ?? 0) > (localBest.lastSavedAt ?? 0))
          ) {
            localBest = localForAccount;
          }
        }

        // Migración ascendente en el primer inicio de sesión si la nube aún no tiene partida
        let migratedFromOtherProfile = false;
        if (!cloudIsReal && !localBest) {
          const migrationCandidate = findBestLocalSaveForMigration(accountId);
          if (migrationCandidate) {
            localBest = migrationCandidate.data;
            migratedFromOtherProfile = true;
          }
        }

        if (cloudIsReal && cloudSave) {
          const cloudSavedAt = cloudSave.lastSavedAt ?? 0;
          const localSavedAt = localBest?.lastSavedAt ?? 0;
          const localStrictlyHigher = Boolean(
            localBest && isSaveStrictlyHigher(localBest, cloudSave),
          );
          const cloudStrictlyHigher = Boolean(
            !localBest || isSaveStrictlyHigher(cloudSave, localBest),
          );

          // La nube prevalece si no hay progreso local, si tiene mayor nivel/avance,
          // o si tiene timestamp más reciente (ej. compras/gastos/reacomodo hechos en otro dispositivo).
          const cloudShouldWin =
            !localBest ||
            cloudStrictlyHigher ||
            (!localStrictlyHigher && cloudSavedAt >= localSavedAt);

          if (cloudShouldWin) {
            hydrateLocalCacheFromCloud(accountId, cloudSave);
            return cloudSave;
          }

          // Local tiene progreso más avanzado o más reciente que la nube -> subirlo
          if (localBest) {
            hydrateLocalCacheFromCloud(accountId, localBest);
            await cloudSyncService.pushCloudSave(accountId, localBest, { force: true });
            return localBest;
          }
          return null;
        }

        // No existe partida real en la nube todavía: subir progreso local existente (o migrado)
        if (localBest && !isFreshUninitializedSave(localBest)) {
          if (this.hasCustomHudScale()) {
            localBest.hudScale = this.loadHudScale();
          }
          const seenChangelog = this.loadLastSeenChangelogVersion(accountId);
          if (seenChangelog) {
            localBest.lastSeenChangelogVersion = seenChangelog;
          }
          hydrateLocalCacheFromCloud(accountId, localBest);
          await cloudSyncService.pushCloudSave(accountId, localBest, { force: true });
          return migratedFromOtherProfile ? localBest : null;
        }
        return null;
      }

      // 2) Rama CrazyGames SDK v3 Cloud Data (intacta)
      const enabled = await AdManager.ensureCrazyGamesInitialized();
      if (!enabled) return null;
      const cloudSave = readCloudSaveForAccount(accountId);
      if (!cloudSave || isFreshUninitializedSave(cloudSave)) {
        // Si no hay nube pero sí progreso local real, subir respaldo a nube
        const localBest = currentInMemory ?? this.loadGame(accountId);
        if (localBest && !isFreshUninitializedSave(localBest)) {
          writeCloudSaveForAccount(accountId, localBest);
        }
        return null;
      }

      const baseline = currentInMemory ?? readNormalizedKey(getSaveKey(accountId));
      if (!baseline || isSaveStrictlyHigher(cloudSave, baseline)) {
        hydrateLocalCacheFromCloud(accountId, cloudSave);
        return cloudSave;
      }

      // Si local supera a la nube, actualizar la nube sin perder progreso
      if (baseline && !isFreshUninitializedSave(baseline) && isSaveStrictlyHigher(baseline, cloudSave)) {
        writeCloudSaveForAccount(accountId, baseline);
      }
      return null;
    } catch {
      return null;
    }
  },

  hasAnySaveForAccount(accountId: string | null): boolean {
    if (!accountId) return false;
    const saved = this.loadGame(accountId);
    return Boolean(saved && !isFreshUninitializedSave(saved));
  },

  isCloudSyncAvailable(): boolean {
    return (
      cloudSyncService.isFirebaseUserSignedIn() ||
      Boolean(getCrazyGamesDataStore()?.setItem)
    );
  },

  /**
   * Exporta un código portable compacto (Base64 + checksum) para transferir progreso entre laptop y celular.
   */
  exportBackupCode(accountId: string | null, currentData?: BakerySaveData | null): string | null {
    try {
      const source = currentData ?? (accountId ? this.loadGame(accountId) : null);
      if (!source) return null;
      const normalized = normalizeSaveData(source);
      if (!normalized) return null;
      if (this.hasCustomHudScale()) {
        normalized.hudScale = this.loadHudScale();
      }
      const seenChangelog = this.loadLastSeenChangelogVersion(accountId);
      if (seenChangelog) {
        normalized.lastSeenChangelogVersion = seenChangelog;
      }
      const json = JSON.stringify(normalized);
      const b64 = encodeUtf8Base64(json);
      const checksum = computeChecksum(b64);
      return `${BACKUP_CODE_PREFIX}${checksum}:${b64}`;
    } catch {
      return null;
    }
  },

  /**
   * Valida e importa un código de respaldo portable en la cuenta activa (restauración intencional segura).
   */
  importBackupCode(
    accountId: string | null,
    rawCode: string,
  ): {
    ok: boolean;
    data?: BakerySaveData;
    errorCode?: 'empty' | 'invalid_format' | 'corrupted' | 'invalid_save';
  } {
    const cleaned = rawCode.replace(/\s+/g, '').trim();
    if (!cleaned) {
      return { ok: false, errorCode: 'empty' };
    }
    if (!cleaned.startsWith(BACKUP_CODE_PREFIX)) {
      return { ok: false, errorCode: 'invalid_format' };
    }
    const rest = cleaned.slice(BACKUP_CODE_PREFIX.length);
    const sepIdx = rest.indexOf(':');
    if (sepIdx !== 8) {
      return { ok: false, errorCode: 'invalid_format' };
    }
    const expectedChecksum = rest.slice(0, 8).toLowerCase();
    const b64 = rest.slice(9);
    if (!b64 || computeChecksum(b64) !== expectedChecksum) {
      return { ok: false, errorCode: 'corrupted' };
    }

    try {
      const json = decodeUtf8Base64(b64);
      const parsed = JSON.parse(json) as unknown;
      const normalized = normalizeSaveData(parsed);
      if (!normalized) {
        return { ok: false, errorCode: 'invalid_save' };
      }

      const targetAccount = accountId || 'guest';
      const serialized = JSON.stringify(normalized);
      localStorage.setItem(getSaveKey(targetAccount), serialized);
      localStorage.setItem(getBackupSaveKey(targetAccount), serialized);
      if (normalized.cityLayouts) {
        for (const [cityCode, cityState] of Object.entries(normalized.cityLayouts)) {
          if (cityState) {
            this.saveCityState(targetAccount, cityCode, cityState);
          }
        }
      }
      writeCloudSaveForAccount(targetAccount, normalized);
      if (
        cloudSyncService.isActiveFirebaseAccount(targetAccount) &&
        !isFreshUninitializedSave(normalized)
      ) {
        cloudSyncService.scheduleCloudSave(targetAccount, normalized, true);
      }
      if (typeof normalized.hudScale === 'number') {
        this.saveHudScale(normalized.hudScale);
      }

      return { ok: true, data: normalized };
    } catch {
      return { ok: false, errorCode: 'corrupted' };
    }
  },

  getDefaultHudScale(): number {
    return isCompactMobileViewport() ? HUD_SCALE_MOBILE_DEFAULT : HUD_SCALE_DESKTOP_DEFAULT;
  },

  hasCustomHudScale(): boolean {
    try {
      const raw = localStorage.getItem(HUD_SCALE_STORAGE_KEY);
      if (!raw) return false;
      const n = Number(raw);
      return Number.isFinite(n) && n >= HUD_SCALE_MIN && n <= HUD_SCALE_MAX;
    } catch {
      return false;
    }
  },

  loadHudScale(): number {
    try {
      const raw = localStorage.getItem(HUD_SCALE_STORAGE_KEY);
      if (raw !== null) {
        const n = Number(raw);
        if (Number.isFinite(n) && n >= HUD_SCALE_MIN && n <= HUD_SCALE_MAX) {
          return clampHudScale(n);
        }
      }
    } catch {
      // Ignorar
    }
    return this.getDefaultHudScale();
  },

  saveHudScale(scale: number): number {
    const clamped = clampHudScale(scale);
    try {
      localStorage.setItem(HUD_SCALE_STORAGE_KEY, String(clamped));
      const store = getCrazyGamesDataStore();
      store?.setItem?.(HUD_SCALE_STORAGE_KEY, String(clamped));
    } catch {
      // Ignorar
    }
    return clamped;
  },

  resetHudScale(): number {
    try {
      localStorage.removeItem(HUD_SCALE_STORAGE_KEY);
      const store = getCrazyGamesDataStore();
      store?.removeItem?.(HUD_SCALE_STORAGE_KEY);
    } catch {
      // Ignorar
    }
    return this.getDefaultHudScale();
  },

  loadLastSeenChangelogVersion(_accountId?: string | null): string | null {
    try {
      const localVal = localStorage.getItem(LAST_SEEN_BUILD_STORAGE_KEY)?.trim();
      return localVal || null;
    } catch {
      // Ignorar errores de almacenamiento
    }
    return null;
  },

  saveLastSeenChangelogVersion(accountId: string | null, version: string): void {
    const cleanVersion = version.trim();
    if (!cleanVersion) return;
    const targetAccount = accountId || 'guest';
    try {
      localStorage.setItem(LAST_SEEN_BUILD_STORAGE_KEY, cleanVersion);
      getCrazyGamesDataStore()?.setItem?.(LAST_SEEN_BUILD_STORAGE_KEY, cleanVersion);

      // Reflejar de forma no destructiva en el guardado existente si ya existe progreso
      const primaryKey = getSaveKey(targetAccount);
      const backupKey = getBackupSaveKey(targetAccount);
      const existingPrimary = readNormalizedKey(primaryKey);
      if (existingPrimary && existingPrimary.lastSeenChangelogVersion !== cleanVersion) {
        existingPrimary.lastSeenChangelogVersion = cleanVersion;
        const serialized = JSON.stringify(existingPrimary);
        localStorage.setItem(primaryKey, serialized);
        if (!isFreshUninitializedSave(existingPrimary)) {
          localStorage.setItem(backupKey, serialized);
          writeCloudSaveForAccount(targetAccount, existingPrimary);
          if (cloudSyncService.isActiveFirebaseAccount(targetAccount)) {
            cloudSyncService.scheduleCloudSave(targetAccount, existingPrimary);
          }
        }
      }
    } catch {
      // Ignorar errores de cuota
    }
  },

  hasSeenChangelogVersion(_accountId: string | null, version: string): boolean {
    const cleanVersion = version.trim();
    if (!cleanVersion) return true;
    return this.loadLastSeenChangelogVersion() === cleanVersion;
  },

  clearSave(accountId: string | null): void {
    if (!accountId) return;
    try {
      invalidateAccountSaveCaches(accountId);
      if (cloudSyncService.isActiveFirebaseAccount(accountId)) {
        cloudSyncService.clearPendingSave();
      }
      localStorage.removeItem(getSaveKey(accountId));
      localStorage.removeItem(getBackupSaveKey(accountId));
      localStorage.removeItem(getTutorialKey(accountId));
      localStorage.removeItem(getGuided60Key(accountId));
      localStorage.removeItem(getDailyStreakKey(accountId));
      const prefix = `${CITY_STATE_KEY_PREFIX}${accountId}_`;
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          keysToRemove.push(k);
        }
      }
      for (let i = 0; i < keysToRemove.length; i++) {
        localStorage.removeItem(keysToRemove[i]);
      }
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

  loadMusicMuted(): boolean {
    try {
      return localStorage.getItem(MUSIC_MUTE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  },

  saveMusicMuted(muted: boolean): void {
    try {
      localStorage.setItem(MUSIC_MUTE_STORAGE_KEY, muted ? 'true' : 'false');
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

  loadGraphicsSettings(): GraphicsSettings {
    const fallback = getDefaultGraphicsSettings();
    try {
      const raw = localStorage.getItem(GRAPHICS_SETTINGS_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
      if (!parsed || typeof parsed !== 'object') return fallback;

      const quality: GraphicsQuality = VALID_QUALITIES.includes(parsed.quality as GraphicsQuality)
        ? (parsed.quality as GraphicsQuality)
        : fallback.quality;
      const preset = GRAPHICS_QUALITY_PRESETS[quality];
      const resolutionScale: ResolutionScale = VALID_RESOLUTIONS.includes(
        parsed.resolutionScale as ResolutionScale,
      )
        ? (parsed.resolutionScale as ResolutionScale)
        : preset.resolutionScale;
      const shadowsEnabled =
        typeof parsed.shadowsEnabled === 'boolean' ? parsed.shadowsEnabled : preset.shadowsEnabled;
      const particlesEnabled =
        typeof parsed.particlesEnabled === 'boolean'
          ? parsed.particlesEnabled
          : preset.particlesEnabled;
      const fpsLimit: FpsLimit = VALID_FPS.includes(parsed.fpsLimit as FpsLimit)
        ? (parsed.fpsLimit as FpsLimit)
        : preset.fpsLimit;

      return {
        quality,
        resolutionScale,
        shadowsEnabled,
        particlesEnabled,
        fpsLimit,
      };
    } catch {
      return fallback;
    }
  },

  saveGraphicsSettings(settings: GraphicsSettings): void {
    try {
      localStorage.setItem(GRAPHICS_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar
    }
  },

  loadAccessibilitySettings(): AccessibilitySettings {
    const fallback = getDefaultAccessibilitySettings();
    try {
      const raw = localStorage.getItem(ACCESSIBILITY_SETTINGS_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
      if (!parsed || typeof parsed !== 'object') return fallback;
      const reducedCameraMotion =
        typeof parsed.reducedCameraMotion === 'boolean'
          ? parsed.reducedCameraMotion
          : fallback.reducedCameraMotion;
      const floatingLabelScale: FloatingLabelScale = VALID_FLOATING_SCALES.includes(
        parsed.floatingLabelScale as FloatingLabelScale,
      )
        ? (parsed.floatingLabelScale as FloatingLabelScale)
        : fallback.floatingLabelScale;
      return {
        reducedCameraMotion,
        floatingLabelScale,
      };
    } catch {
      return fallback;
    }
  },

  saveAccessibilitySettings(settings: AccessibilitySettings): void {
    try {
      localStorage.setItem(ACCESSIBILITY_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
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

  loadGuided60Done(accountId: string | null): boolean {
    if (!accountId) return false;
    try {
      return localStorage.getItem(getGuided60Key(accountId)) === 'true';
    } catch {
      return false;
    }
  },

  saveGuided60Done(accountId: string | null, done: boolean): void {
    if (!accountId) return;
    try {
      localStorage.setItem(getGuided60Key(accountId), done ? 'true' : 'false');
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

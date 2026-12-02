/**
 * @file bakery.ts
 * @description Tipos centrales, constantes de diseño, catálogo de productos, mejoras,
 * sistema de niveles/XP, misiones diarias/historia y recompensas AdMob para "Boulangerie Sol".
 */

export type GamePhase = 'title' | 'intro' | 'playing' | 'paused';
export type SimSpeed = 0 | 1 | 2 | 3;
export type DockTab = 'bake' | 'upgrades' | 'finances' | 'achievements';

export type CoreProductId =
  | 'baguette'
  | 'croissant'
  | 'hogaza'
  | 'tarta'
  | 'brioche'
  | 'canela';

export type CountryRecipeId =
  | 'recipe_mx'
  | 'recipe_fr'
  | 'recipe_jp'
  | 'recipe_it'
  | 'recipe_de'
  | 'recipe_ar'
  | 'recipe_br'
  | 'recipe_es'
  | 'recipe_ca'
  | 'recipe_kr'
  | 'recipe_tr'
  | 'recipe_ma'
  | 'recipe_in'
  | 'recipe_au'
  | 'recipe_gb'
  | 'recipe_gr'
  | 'recipe_th'
  | 'recipe_pt'
  | 'recipe_se'
  | 'recipe_pe';

export type ProductId = CoreProductId | CountryRecipeId;

export const CORE_PRODUCT_IDS: CoreProductId[] = [
  'baguette',
  'croissant',
  'hogaza',
  'brioche',
  'tarta',
  'canela',
];

export const COUNTRY_RECIPE_IDS: CountryRecipeId[] = [
  'recipe_mx',
  'recipe_fr',
  'recipe_jp',
  'recipe_it',
  'recipe_de',
  'recipe_ar',
  'recipe_br',
  'recipe_es',
  'recipe_ca',
  'recipe_kr',
  'recipe_tr',
  'recipe_ma',
  'recipe_in',
  'recipe_au',
  'recipe_gb',
  'recipe_gr',
  'recipe_th',
  'recipe_pt',
  'recipe_se',
  'recipe_pe',
];

export function isCountryRecipeId(pid: ProductId): pid is CountryRecipeId {
  return pid.startsWith('recipe_');
}

export function getCountryRecipeId(countryCode: string): CountryRecipeId {
  const candidate = `recipe_${countryCode}` as CountryRecipeId;
  return COUNTRY_RECIPE_IDS.includes(candidate) ? candidate : 'recipe_mx';
}

export interface ProductConfig {
  id: ProductId;
  name: string;
  shortName: string;
  flourCost: number;      // kg de harina por lote
  batchSize: number;      // unidades producidas por lote
  baseBakeTime: number;   // segundos base para hornear un lote
  fairPrice: number;      // precio percibido como justo por los clientes (€)
  minPrice: number;
  maxPrice: number;
  priceStep: number;
  colorHex: string;       // color identificativo en UI / 3D
  unlockedByDefault: boolean;
  unlockLevel?: number;   // nivel requerido si se desbloquea por XP
  countryCode?: string;   // país de origen si es receta emblemática mundial
}

export interface ProductState {
  id: ProductId;
  stock: number;
  price: number;
  unlocked: boolean;
  totalSold: number;
  autoBakeEnabled: boolean;
  targetStock: number;
}

export interface OvenBatch {
  id: string;
  productId: ProductId;
  elapsed: number;
  duration: number;
  batchSize: number;
  ovenIndex: number; // 0 = horno izquierdo, 1 = horno derecho
}

export type UpgradeId =
  | 'ovenSpeed'
  | 'displayCapacity'
  | 'bakerAssistant'
  | 'cashierBot'
  | 'autoRestock'
  | 'tartaRecipe'
  | 'cafeSeating';

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  category: 'equipment' | 'staff' | 'automation';
  requiredLevel: number; // nivel de panadería requerido para desbloquear
}

export type StationId = 'oven' | 'display' | 'register' | 'flour' | 'seating';

export type CustomerState =
  | 'entering'
  | 'browsing'
  | 'queuing'
  | 'paying'
  | 'sitting'
  | 'leaving_happy'
  | 'leaving_angry';

export type CustomerMood = 'neutral' | 'happy' | 'impatient' | 'angry';
export type CustomerTier = 'regular' | 'frequent' | 'critic';

export interface CustomerEntity {
  id: string;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  rotY: number;
  speed: number;
  state: CustomerState;
  mood: CustomerMood;
  tier: CustomerTier;
  desiredProduct: ProductId;
  carriedProduct: ProductId | null;
  waitTimer: number;
  maxPatience: number;
  actionTimer: number;
  actionDuration: number;
  seatIndex: number;
  coatColor: number;
  hairColor: number;
  walkPhase: number;
  path?: Array<{ x: number; z: number }>;
  reservedCellKey?: string | null;
  stuckTimer?: number;
  lastCheckX?: number;
  lastCheckZ?: number;
  doorWaitTimer?: number;
  leaveReason?: 'no_stock' | 'too_expensive' | 'timeout' | 'served';
}

export interface StaffVisualState {
  bakerActive: boolean;
  bakerX: number;
  bakerZ: number;
  bakerRotY: number;
  bakerTask: 'idle' | 'baking' | 'restocking';
  bakerWalkPhase: number;
  cashierActive: boolean;
  cashierX: number;
  cashierZ: number;
  cashierWorking: boolean;
  cashierBobPhase: number;
}

export type GoldenRewardId =
  | 'doubleRevenueBoost'
  | 'turboOvenBoost'
  | 'vipMagnetBoost'
  | 'decorFloralArch'
  | 'decorBrassLamp'
  | 'decorGoldenMonument'
  | 'perkBulkFlour'
  | 'perkSecretRecipe';

export interface GoldenRewardConfig {
  id: GoldenRewardId;
  name: string;
  description: string;
  cost: number;
  category: 'boost' | 'decor' | 'perk';
  durationSeconds?: number;
}

export type ShopItemCategory = 'tool' | 'ornament' | 'machine';

export type ShopItemId =
  | 'toolPrecisionScale'
  | 'toolThermalPeels'
  | 'toolArtisanMolds'
  | 'toolFlourSieve'
  | 'ornamentBunting'
  | 'ornamentChalkEasel'
  | 'ornamentDeluxePlanters'
  | 'ornamentWallLanterns'
  | 'machineDoughMixer'
  | 'machineConvectionOven'
  | 'machineDoughSheeter'
  | 'machineCoolingRack';

export interface ShopItemConfig {
  id: ShopItemId;
  category: ShopItemCategory;
  name: string;
  description: string;
  costMoney: number;
  requiredLevel: number;
  has3DModel?: boolean;
}

export interface PlacedItemTransform {
  gx: number;
  gz: number;
  /** Rotación en pasos de 90° (0, 1, 2, 3 -> 0°, 90°, 180°, 270°) */
  rotSteps: number;
}

export interface BakeryExpansionMetrics {
  steps: number;
  extraHalfW: number;
  extraBackZ: number;
  floorWidth: number;
  floorDepth: number;
  centerZ: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minGx: number;
  maxGx: number;
  minGz: number;
  maxGz: number;
}

export function getBakeryExpansionMetrics(level: number): BakeryExpansionMetrics {
  const steps = Math.min(8, Math.max(0, Math.floor(level) - 1));
  const extraHalfW = steps * 0.6;
  const extraBackZ = steps * 0.5;
  const floorWidth = 11.0 + extraHalfW * 2;
  const floorDepth = 9.0 + extraBackZ;
  const minX = -(5.5 + extraHalfW);
  const maxX = 5.5 + extraHalfW;
  const minZ = -(4.5 + extraBackZ);
  const maxZ = 4.5;
  const minGx = Math.ceil(minX + 0.65);
  const maxGx = Math.floor(maxX - 0.65);
  const minGz = Math.ceil(minZ + 0.65);
  const maxGz = Math.floor(maxZ - 0.85);
  return {
    steps,
    extraHalfW,
    extraBackZ,
    floorWidth,
    floorDepth,
    centerZ: -extraBackZ / 2,
    minX,
    maxX,
    minZ,
    maxZ,
    minGx,
    maxGx,
    minGz,
    maxGz,
  };
}

export type PlacementValidationReason = 'ok' | 'out_of_bounds' | 'occupied' | 'blocks_path';

/** Celdas sólidas de mobiliario fijo estructural que bloquean el paso de los NPCs */
const STRUCTURAL_BLOCKING_CELL_KEYS = new Set<string>([
  // Hornos base
  '-4,-3', '-3,-3', '-2,-3', '-1,-3', '0,-3',
  // Almacén de harina
  '-4,-1', '-4,0',
  // Vitrinas de pan y mostrador/caja registradora
  '-3,1', '-2,1', '-1,1', '0,1', '1,1', '2,1', '3,1',
  '-2,0', '-1,0', '0,0', '1,0', '2,0', '3,0',
]);

/** Celdas transitables pero reservadas (puerta y punto de pago en mostrador) donde no se puede colocar mobiliario */
const RESERVED_NO_PLACE_CELL_KEYS = new Set<string>([
  // Umbral de puerta de entrada
  '-1,3', '0,3', '1,3',
  // Punto de cobro frente a la caja registradora
  '3,2',
]);

export function isStructuralBlockingCell(gx: number, gz: number): boolean {
  return STRUCTURAL_BLOCKING_CELL_KEYS.has(`${gx},${gz}`);
}

export function isFixedOccupiedCell(gx: number, gz: number): boolean {
  const key = `${gx},${gz}`;
  return STRUCTURAL_BLOCKING_CELL_KEYS.has(key) || RESERVED_NO_PLACE_CELL_KEYS.has(key);
}

export const DEFAULT_SHOP_ITEM_PLACEMENTS: Record<ShopItemId, PlacedItemTransform> = {
  toolPrecisionScale: { gx: -3, gz: -1, rotSteps: 0 },
  toolThermalPeels: { gx: -2, gz: -2, rotSteps: 0 },
  toolFlourSieve: { gx: -3, gz: -2, rotSteps: 0 },
  toolArtisanMolds: { gx: 0, gz: -2, rotSteps: 0 },
  ornamentBunting: { gx: -2, gz: 3, rotSteps: 0 },
  ornamentChalkEasel: { gx: 2, gz: 3, rotSteps: 0 },
  ornamentDeluxePlanters: { gx: -3, gz: 3, rotSteps: 0 },
  ornamentWallLanterns: { gx: 3, gz: 3, rotSteps: 0 },
  machineDoughMixer: { gx: 2, gz: -3, rotSteps: 0 },
  machineConvectionOven: { gx: 3, gz: -3, rotSteps: 0 },
  machineDoughSheeter: { gx: 4, gz: -2, rotSteps: 3 },
  machineCoolingRack: { gx: -4, gz: -2, rotSteps: 1 },
};

export interface ActiveBoosts {
  doubleRevenue: number; // segundos restantes
  turboOven: number;     // segundos restantes
  vipMagnet: number;     // segundos restantes
}

export type MissionType = 'story' | 'daily' | 'side';

export type MissionMetric =
  | 'breadSold'
  | 'batchesBaked'
  | 'upgradesBought'
  | 'flourBought'
  | 'vipServed'
  | 'levelReached'
  | 'baguettesSold'
  | 'croissantsSold'
  | 'hogazasSold'
  | 'shopItemsBought'
  | 'ornamentsBought'
  | 'machinesBought'
  | 'happyStreak';

export interface MissionItem {
  id: string;
  type: MissionType;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  rewardMoney: number;
  rewardXp: number;
  rewardTickets: number;
  claimed: boolean;
}

export type AchievementMetric =
  | 'breadSold'
  | 'levelReached'
  | 'upgradesBought'
  | 'vipServed'
  | 'revenueEarned';

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  target: number;
  progress: number;
  rewardMoney: number;
  rewardXp: number;
  rewardTickets: number;
  claimed: boolean;
}

export type AdRewardType = 'double_revenue' | 'free_tickets' | 'offline_double';

export interface OfflineEarningsReport {
  elapsedSeconds: number;
  amount: number;
  wasCapped: boolean;
}

export interface DailyStreakReward {
  day: number; // 1..7
  money: number;
  tickets: number;
  isGrand?: boolean;
}

export interface DailyStreakState {
  streakCount: number;        // 0..7 días reclamados en el ciclo actual
  lastClaimDate: string | null; // YYYY-MM-DD local
}

export interface DailyStreakStatus {
  streakCount: number;
  lastClaimDate: string | null;
  canClaimToday: boolean;
  nextRewardDay: number; // 1..7
  todayReward: DailyStreakReward;
}

export const DAILY_STREAK_REWARDS: DailyStreakReward[] = [
  { day: 1, money: 75, tickets: 0 },
  { day: 2, money: 130, tickets: 0 },
  { day: 3, money: 210, tickets: 0 },
  { day: 4, money: 300, tickets: 0 },
  { day: 5, money: 430, tickets: 0 },
  { day: 6, money: 600, tickets: 0 },
  { day: 7, money: 980, tickets: 0, isGrand: true },
];

export interface BakerySaveData {
  version: number;
  lastSavedAt: number;
  isOpen: boolean;
  money: number;
  goldenTickets: number;
  level: number;
  xp: number;
  flourKg: number;
  maxFlourKg: number;
  popularity: number;
  upgrades: Record<UpgradeId, number>;
  unlockedRewards: GoldenRewardId[];
  ownedShopItems?: ShopItemId[];
  placedItems?: Partial<Record<ShopItemId, PlacedItemTransform>>;
  activeBoosts: ActiveBoosts;
  products: Partial<Record<ProductId, ProductState>>;
  economy: EconomyMetrics;
  storyMissions: MissionItem[];
  dailyMissions: MissionItem[];
  sideMissions?: MissionItem[];
  claimedAchievements?: string[];
  currentCountryCode?: string;
  visitedCountries?: string[];
  conqueredCountries?: string[];
  dailyBaseStats: {
    breadSold: number;
    batchesBaked: number;
    flourBought: number;
    vipServed: number;
  };
}

export interface NoticeSpec {
  key: string;
  params?: Record<string, string | number>;
}

export interface SimEvent {
  id: string;
  type:
    | 'sale'
    | 'bake_done'
    | 'angry'
    | 'upgrade'
    | 'restock'
    | 'tip'
    | 'vip_ticket'
    | 'level_up';
  x: number;
  y: number;
  z: number;
  amount?: number;
  label?: string;
  eventKey?: string;
  eventParams?: Record<string, string | number>;
}

export interface EconomyMetrics {
  totalRevenue: number;
  totalIngredientCost: number;
  totalOperatingCost: number;
  totalUpgradeSpend: number;
  customersServed: number;
  customersLost: number;
  vipServed: number;
  goldenTicketsEarned: number;
  batchesBaked: number;
  upgradesBought: number;
  flourPacksBought: number;
  dayTimeSeconds: number;
  dayNumber: number;
  currentHappyStreak?: number;
  bestHappyStreak?: number;
}

export interface CityDuelConfig {
  fromLevel: number;
  targetLevel: number;
  countryCode: string;
  cityName: string;
  countryName: string;
  rivalName: string;
  rivalTitle: string;
  rivalQuote: string;
  challengeTitle: string;
  duelDurationSeconds: number;
  rivalTargetScore: number;
  rewardMoney: number;
  rewardTickets: number;
  avatarPalette: {
    coatColor: string;
    apronColor: string;
    scarfColor: string;
    skinColor: string;
    hairColor: string;
  };
}

export interface BakerySnapshot {
  isOpen: boolean;
  speed: SimSpeed;
  money: number;
  goldenTickets: number;
  level: number;
  xp: number;
  xpToNext: number;
  duelReady: boolean;
  duelTriggerNonce: number;
  cityChallenge: CityDuelConfig;
  currentCountryCode: string;
  visitedCountries: string[];
  conqueredCountries: string[];
  flourKg: number;
  maxFlourKg: number;
  popularity: number; // 0..100
  ovenLevel: number;
  maxOvenSlots: number;
  displayLevel: number;
  maxStockPerProduct: number;
  upgrades: Record<UpgradeId, number>;
  unlockedRewards: GoldenRewardId[];
  ownedShopItems: ShopItemId[];
  placedItems: Partial<Record<ShopItemId, PlacedItemTransform>>;
  activeBoosts: ActiveBoosts;
  missions: MissionItem[];
  claimableMissionCount: number;
  achievements: AchievementItem[];
  claimableAchievementCount: number;
  products: Record<ProductId, ProductState>;
  activeBatches: OvenBatch[];
  economy: EconomyMetrics;
  customerCount: number;
  queueLength: number;
  lastNotice: string | null;
  lastNoticeSpec: NoticeSpec | null;
}

/**
 * Coordenadas compartidas entre la simulación lógica y los modelos 3D.
 * Centro de la panadería en (0, 0, 0). Entrada al frente (+Z).
 */
export const BAKERY_LAYOUT = {
  entranceOutside: { x: 0, z: 6.2 },
  entranceDoor: { x: 0, z: 4.35 },
  displaySpots: {
    baguette: { x: -2.5, z: 2.0 },
    croissant: { x: -1.85, z: 2.0 },
    brioche: { x: -1.2, z: 2.0 },
    hogaza: { x: -0.1, z: 2.0 },
    tarta: { x: 0.55, z: 2.0 },
    canela: { x: 1.2, z: 2.0 },
  },
  registerPaySpot: { x: 2.75, z: 2.1 },
  queueSlots: [
    { x: 2.75, z: 2.95 },
    { x: 2.25, z: 3.55 },
    { x: 1.55, z: 3.85 },
    { x: 0.85, z: 3.95 },
  ],
  ovens: [
    { x: -3.2, z: -3.15 },
    { x: -0.7, z: -3.15 },
  ],
  flourRack: { x: -4.25, z: -0.7 },
  bakerHome: { x: -1.9, z: -1.7 },
  bakerRestockSpot: { x: -1.0, z: -0.35 },
  cashierSpot: { x: 2.75, z: -0.25 },
  seats: [
    { x: 3.8, z: 3.1, rotY: -Math.PI * 0.6 },
    { x: -3.8, z: 3.1, rotY: Math.PI * 0.6 },
    { x: 4.1, z: 1.4, rotY: -Math.PI * 0.5 },
  ],
} as const;

export function getDisplaySpotForProduct(pid: ProductId): { x: number; z: number } {
  if (pid in BAKERY_LAYOUT.displaySpots) {
    return BAKERY_LAYOUT.displaySpots[pid as CoreProductId];
  }
  const idx = COUNTRY_RECIPE_IDS.indexOf(pid as CountryRecipeId);
  const coreKey = CORE_PRODUCT_IDS[Math.max(0, idx) % CORE_PRODUCT_IDS.length];
  return BAKERY_LAYOUT.displaySpots[coreKey];
}

export const PRODUCTS_CATALOG: Record<ProductId, ProductConfig> = {
  baguette: {
    id: 'baguette',
    name: 'Baguette Clásica',
    shortName: 'Baguette',
    flourCost: 2,
    batchSize: 4,
    baseBakeTime: 4.5,
    fairPrice: 3.5,
    minPrice: 2.0,
    maxPrice: 7.0,
    priceStep: 0.5,
    colorHex: '#d9913b',
    unlockedByDefault: true,
    unlockLevel: 1,
  },
  croissant: {
    id: 'croissant',
    name: 'Croissant Mantequilla',
    shortName: 'Croissant',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.0,
    fairPrice: 4.5,
    minPrice: 2.5,
    maxPrice: 9.0,
    priceStep: 0.5,
    colorHex: '#e5a93c',
    unlockedByDefault: true,
    unlockLevel: 1,
  },
  hogaza: {
    id: 'hogaza',
    name: 'Hogaza Masa Madre',
    shortName: 'Hogaza',
    flourCost: 4,
    batchSize: 3,
    baseBakeTime: 8.5,
    fairPrice: 7.0,
    minPrice: 4.0,
    maxPrice: 14.0,
    priceStep: 0.5,
    colorHex: '#a8602c',
    unlockedByDefault: true,
    unlockLevel: 1,
  },
  brioche: {
    id: 'brioche',
    name: 'Brioche Dorada',
    shortName: 'Brioche',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.5,
    fairPrice: 6.5,
    minPrice: 3.5,
    maxPrice: 13.0,
    priceStep: 0.5,
    colorHex: '#eab354',
    unlockedByDefault: false,
    unlockLevel: 2,
  },
  tarta: {
    id: 'tarta',
    name: 'Tarta de Frutas',
    shortName: 'Tarta',
    flourCost: 5,
    batchSize: 3,
    baseBakeTime: 10.5,
    fairPrice: 11.0,
    minPrice: 6.0,
    maxPrice: 20.0,
    priceStep: 1.0,
    colorHex: '#c94c4c',
    unlockedByDefault: false,
    unlockLevel: 1,
  },
  canela: {
    id: 'canela',
    name: 'Rol de Canela',
    shortName: 'Canela',
    flourCost: 5,
    batchSize: 4,
    baseBakeTime: 9.0,
    fairPrice: 9.0,
    minPrice: 5.0,
    maxPrice: 16.0,
    priceStep: 0.5,
    colorHex: '#b86832',
    unlockedByDefault: false,
    unlockLevel: 4,
  },
  // --- 20 Recetas Emblemáticas de Alto Margen por País ---
  recipe_mx: {
    id: 'recipe_mx',
    name: 'Concha de Vainilla',
    shortName: 'Concha',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.5,
    fairPrice: 9.5,
    minPrice: 5.5,
    maxPrice: 18.0,
    priceStep: 0.5,
    colorHex: '#c95d2b',
    unlockedByDefault: false,
    countryCode: 'mx',
  },
  recipe_fr: {
    id: 'recipe_fr',
    name: 'Pain au Chocolat',
    shortName: 'Pain Chocolat',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.8,
    fairPrice: 10.5,
    minPrice: 6.0,
    maxPrice: 19.0,
    priceStep: 0.5,
    colorHex: '#3f628a',
    unlockedByDefault: false,
    countryCode: 'fr',
  },
  recipe_jp: {
    id: 'recipe_jp',
    name: 'Melonpan Dorado',
    shortName: 'Melonpan',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.6,
    fairPrice: 11.0,
    minPrice: 6.5,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#c95c7c',
    unlockedByDefault: false,
    countryCode: 'jp',
  },
  recipe_it: {
    id: 'recipe_it',
    name: 'Focaccia de Romero',
    shortName: 'Focaccia',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.4,
    fairPrice: 12.0,
    minPrice: 7.0,
    maxPrice: 22.0,
    priceStep: 0.5,
    colorHex: '#c77c28',
    unlockedByDefault: false,
    countryCode: 'it',
  },
  recipe_de: {
    id: 'recipe_de',
    name: 'Pretzel Bávaro',
    shortName: 'Pretzel',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.2,
    fairPrice: 10.0,
    minPrice: 6.0,
    maxPrice: 19.0,
    priceStep: 0.5,
    colorHex: '#4f7350',
    unlockedByDefault: false,
    countryCode: 'de',
  },
  recipe_ar: {
    id: 'recipe_ar',
    name: 'Medialuna de Manteca',
    shortName: 'Medialuna',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.4,
    fairPrice: 10.0,
    minPrice: 6.0,
    maxPrice: 19.0,
    priceStep: 0.5,
    colorHex: '#4784b5',
    unlockedByDefault: false,
    countryCode: 'ar',
  },
  recipe_br: {
    id: 'recipe_br',
    name: 'Pão de Queijo',
    shortName: 'Pão Queijo',
    flourCost: 3,
    batchSize: 5,
    baseBakeTime: 6.0,
    fairPrice: 9.0,
    minPrice: 5.5,
    maxPrice: 17.0,
    priceStep: 0.5,
    colorHex: '#2a8c5a',
    unlockedByDefault: false,
    countryCode: 'br',
  },
  recipe_es: {
    id: 'recipe_es',
    name: 'Ensaimada Artesanal',
    shortName: 'Ensaimada',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.5,
    fairPrice: 12.5,
    minPrice: 7.0,
    maxPrice: 22.0,
    priceStep: 0.5,
    colorHex: '#c94c38',
    unlockedByDefault: false,
    countryCode: 'es',
  },
  recipe_ca: {
    id: 'recipe_ca',
    name: 'Bagel de Arce',
    shortName: 'Bagel Arce',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.5,
    fairPrice: 10.5,
    minPrice: 6.0,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#567896',
    unlockedByDefault: false,
    countryCode: 'ca',
  },
  recipe_kr: {
    id: 'recipe_kr',
    name: 'Pan de Crema de Leche',
    shortName: 'Pan Crema',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.8,
    fairPrice: 11.5,
    minPrice: 6.5,
    maxPrice: 21.0,
    priceStep: 0.5,
    colorHex: '#5f8778',
    unlockedByDefault: false,
    countryCode: 'kr',
  },
  recipe_tr: {
    id: 'recipe_tr',
    name: 'Simit de Ajonjolí',
    shortName: 'Simit',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.2,
    fairPrice: 10.0,
    minPrice: 6.0,
    maxPrice: 19.0,
    priceStep: 0.5,
    colorHex: '#b87624',
    unlockedByDefault: false,
    countryCode: 'tr',
  },
  recipe_ma: {
    id: 'recipe_ma',
    name: 'Khobz con Almendra',
    shortName: 'Khobz',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.2,
    fairPrice: 12.0,
    minPrice: 7.0,
    maxPrice: 22.0,
    priceStep: 0.5,
    colorHex: '#b84c35',
    unlockedByDefault: false,
    countryCode: 'ma',
  },
  recipe_in: {
    id: 'recipe_in',
    name: 'Bollo de Azafrán',
    shortName: 'Azafrán',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.8,
    fairPrice: 11.5,
    minPrice: 6.5,
    maxPrice: 21.0,
    priceStep: 0.5,
    colorHex: '#c95e6a',
    unlockedByDefault: false,
    countryCode: 'in',
  },
  recipe_au: {
    id: 'recipe_au',
    name: 'Tarta de Crema Costera',
    shortName: 'Tarta Crema',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.5,
    fairPrice: 13.0,
    minPrice: 7.5,
    maxPrice: 24.0,
    priceStep: 0.5,
    colorHex: '#37829c',
    unlockedByDefault: false,
    countryCode: 'au',
  },
  recipe_gb: {
    id: 'recipe_gb',
    name: 'Scone con Mermelada',
    shortName: 'Scone',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.4,
    fairPrice: 10.5,
    minPrice: 6.0,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#5c527a',
    unlockedByDefault: false,
    countryCode: 'gb',
  },
  recipe_gr: {
    id: 'recipe_gr',
    name: 'Tsoureki de Miel',
    shortName: 'Tsoureki',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.6,
    fairPrice: 13.0,
    minPrice: 7.5,
    maxPrice: 24.0,
    priceStep: 0.5,
    colorHex: '#2d73b8',
    unlockedByDefault: false,
    countryCode: 'gr',
  },
  recipe_th: {
    id: 'recipe_th',
    name: 'Bollo de Pandan',
    shortName: 'Pandan',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.6,
    fairPrice: 11.0,
    minPrice: 6.5,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#9e6b24',
    unlockedByDefault: false,
    countryCode: 'th',
  },
  recipe_pt: {
    id: 'recipe_pt',
    name: 'Pastel de Nata',
    shortName: 'Pastel Nata',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.6,
    fairPrice: 11.5,
    minPrice: 6.5,
    maxPrice: 21.0,
    priceStep: 0.5,
    colorHex: '#c98827',
    unlockedByDefault: false,
    countryCode: 'pt',
  },
  recipe_se: {
    id: 'recipe_se',
    name: 'Kanelbulle de Canela',
    shortName: 'Kanelbulle',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.8,
    fairPrice: 11.0,
    minPrice: 6.5,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#486d8a',
    unlockedByDefault: false,
    countryCode: 'se',
  },
  recipe_pe: {
    id: 'recipe_pe',
    name: 'Pan Chuta Andino',
    shortName: 'Pan Chuta',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.4,
    fairPrice: 12.5,
    minPrice: 7.0,
    maxPrice: 22.0,
    priceStep: 0.5,
    colorHex: '#a84732',
    unlockedByDefault: false,
    countryCode: 'pe',
  },
};

export const UPGRADES_CATALOG: UpgradeConfig[] = [
  {
    id: 'ovenSpeed',
    name: 'Hornos de Convección',
    description: 'Hornea +7% más rápido por nivel y añade ranura extra en Niv. 3 y 5.',
    maxLevel: 5,
    costs: [225, 370, 615, 1010],
    category: 'equipment',
    requiredLevel: 1,
  },
  {
    id: 'displayCapacity',
    name: 'Vitrinas Panorámicas',
    description: 'Amplía la vitrina +1 unidad por nivel (+2 en Niv. 5) y +6 kg de harina.',
    maxLevel: 5,
    costs: [190, 310, 510, 840],
    category: 'equipment',
    requiredLevel: 1,
  },
  {
    id: 'bakerAssistant',
    name: 'Maestro Panadero',
    description: 'Empleado 3D que hornea y repone vitrinas con ritmo progresivo (+8%/niv.).',
    maxLevel: 3,
    costs: [375, 620, 1020],
    category: 'staff',
    requiredLevel: 2,
  },
  {
    id: 'cashierBot',
    name: 'Asistente PanBot',
    description: 'Acelera el cobro en caja +18% por nivel y recoge propinas de mesa.',
    maxLevel: 3,
    costs: [325, 535, 885],
    category: 'staff',
    requiredLevel: 2,
  },
  {
    id: 'autoRestock',
    name: 'Suministro Automático',
    description: 'Compra harina al agotarse y activa auto-horneado por receta.',
    maxLevel: 1,
    costs: [275],
    category: 'automation',
    requiredLevel: 3,
  },
  {
    id: 'tartaRecipe',
    name: 'Recetario Gourmet',
    description: 'Desbloquea la Tarta de Frutas de alto margen en vitrina.',
    maxLevel: 1,
    costs: [300],
    category: 'equipment',
    requiredLevel: 1,
  },
  {
    id: 'cafeSeating',
    name: 'Terraza y Mesas Café',
    description: 'Suma +1.5s de paciencia y +€0.35 de propina base en mesa por nivel.',
    maxLevel: 3,
    costs: [215, 350],
    category: 'equipment',
    requiredLevel: 1,
  },
];

export const SHOP_ITEMS_CATALOG: ShopItemConfig[] = [
  // Objetos útiles (colocables en 3D dentro del local)
  {
    id: 'toolPrecisionScale',
    category: 'tool',
    name: 'Báscula de Precisión',
    description: 'Porciones exactas sin merma: +5% valor en todas las ventas.',
    costMoney: 280,
    requiredLevel: 1,
    has3DModel: true,
  },
  {
    id: 'toolThermalPeels',
    category: 'tool',
    name: 'Palas Térmicas de Cedro',
    description: 'Carga y descarga ágil en el horno: +6% velocidad de horneado.',
    costMoney: 360,
    requiredLevel: 1,
    has3DModel: true,
  },
  {
    id: 'toolFlourSieve',
    category: 'tool',
    name: 'Tamizador de Latón',
    description: 'Aprovecha cada grano: +6 kg extra por saco de harina y +15 kg almacén.',
    costMoney: 420,
    requiredLevel: 1,
    has3DModel: true,
  },
  {
    id: 'toolArtisanMolds',
    category: 'tool',
    name: 'Moldes Artesanales de Cobre',
    description: 'Acabado de boutique: +5% tolerancia de precio y +1 pan extra en lotes grandes.',
    costMoney: 520,
    requiredLevel: 2,
    has3DModel: true,
  },
  // Adornos 3D
  {
    id: 'ornamentBunting',
    category: 'ornament',
    name: 'Guirnaldas Festivas',
    description: 'Adorno 3D sobre la fachada que aporta +4% popularidad y +5% propinas.',
    costMoney: 320,
    requiredLevel: 1,
    has3DModel: true,
  },
  {
    id: 'ornamentChalkEasel',
    category: 'ornament',
    name: 'Pizarra Caballete Exterior',
    description: 'Menú artesanal 3D en la acera que aumenta +6% el flujo de clientes.',
    costMoney: 440,
    requiredLevel: 1,
    has3DModel: true,
  },
  {
    id: 'ornamentDeluxePlanters',
    category: 'ornament',
    name: 'Jardineras Florales de Lujo',
    description: 'Macetas 3D junto a la entrada: +5% popularidad y +1.5s de paciencia.',
    costMoney: 580,
    requiredLevel: 2,
    has3DModel: true,
  },
  {
    id: 'ornamentWallLanterns',
    category: 'ornament',
    name: 'Faroles de Latón Cálido',
    description: 'Iluminación 3D elegante: +8% propinas en mesa y +4% probabilidad VIP.',
    costMoney: 740,
    requiredLevel: 2,
    has3DModel: true,
  },
  // Maquinaria industrial 3D
  {
    id: 'machineDoughMixer',
    category: 'machine',
    name: 'Amasadora Espiral Industrial',
    description: 'Máquina 3D en cocina: ahorra 1 kg de harina en recetas grandes y acelera +8% al panadero.',
    costMoney: 1150,
    requiredLevel: 2,
    has3DModel: true,
  },
  {
    id: 'machineCoolingRack',
    category: 'machine',
    name: 'Estante de Enfriamiento Rápido',
    description: 'Torre metálica 3D: añade +2 uds de capacidad por vitrina y +4% valor por frescura.',
    costMoney: 1450,
    requiredLevel: 2,
    has3DModel: true,
  },
  {
    id: 'machineConvectionOven',
    category: 'machine',
    name: 'Horno Industrial de Convección',
    description: 'Unidad 3D de acero: suma +1 ranura de horneado simultáneo y +8% velocidad.',
    costMoney: 1680,
    requiredLevel: 3,
    has3DModel: true,
  },
  {
    id: 'machineDoughSheeter',
    category: 'machine',
    name: 'Laminadora Industrial de Masa',
    description: 'Mesa laminadora 3D: hojaldre uniforme que da +7% valor de venta y +5% velocidad.',
    costMoney: 2150,
    requiredLevel: 3,
    has3DModel: true,
  },
];

export const FLOUR_PACK_KG = 25;
export const FLOUR_PACK_COST = 20;

export const GOLDEN_SHOP_CATALOG: GoldenRewardConfig[] = [
  {
    id: 'doubleRevenueBoost',
    name: 'Hora Dorada (2× Ganancias)',
    description: 'Duplica todos los ingresos por ventas durante 2 minutos.',
    cost: 3,
    category: 'boost',
    durationSeconds: 120,
  },
  {
    id: 'turboOvenBoost',
    name: 'Fuego Maestro (2× Horneado)',
    description: 'Los hornos cocinan el doble de rápido durante 2 minutos.',
    cost: 2,
    category: 'boost',
    durationSeconds: 120,
  },
  {
    id: 'vipMagnetBoost',
    name: 'Convocatoria Gourmet',
    description: 'Atrae más clientes y duplica la llegada de VIPs por 2 minutos.',
    cost: 2,
    category: 'boost',
    durationSeconds: 120,
  },
  {
    id: 'decorFloralArch',
    name: 'Arco Floral de Entrada',
    description: 'Decora la fachada en 3D con flores cálidas (+5% popularidad base).',
    cost: 4,
    category: 'decor',
  },
  {
    id: 'decorBrassLamp',
    name: 'Araña de Latón Artesanal',
    description: 'Ilumina el interior en 3D y aumenta +25% las propinas en mesa.',
    cost: 5,
    category: 'decor',
  },
  {
    id: 'decorGoldenMonument',
    name: 'Escultura Croissant Dorado',
    description: 'Monumento exterior en 3D que aumenta la llegada de clientes VIP.',
    cost: 7,
    category: 'decor',
  },
  {
    id: 'perkBulkFlour',
    name: 'Molino Exclusivo (+15kg)',
    description: 'Cada compra de harina entrega 40 kg en vez de 25 kg al mismo precio.',
    cost: 6,
    category: 'perk',
  },
  {
    id: 'perkSecretRecipe',
    name: 'Receta Secreta del Abuelo',
    description: 'Los clientes toleran +20% más precio y los VIP dejan +1 Billete extra.',
    cost: 8,
    category: 'perk',
  },
];

export const STORY_MISSIONS_TEMPLATES: Omit<MissionItem, 'progress' | 'claimed'>[] = [
  {
    id: 'story_sell_10',
    type: 'story',
    title: 'Primeros Clientes',
    description: 'Vende 10 panes en el mostrador.',
    metric: 'breadSold',
    target: 10,
    rewardMoney: 110,
    rewardXp: 13,
    rewardTickets: 0,
  },
  {
    id: 'story_upgrade_1',
    type: 'story',
    title: 'Equipamiento Moderno',
    description: 'Compra 1 mejora para tu panadería.',
    metric: 'upgradesBought',
    target: 1,
    rewardMoney: 140,
    rewardXp: 14,
    rewardTickets: 0,
  },
  {
    id: 'story_bake_8',
    type: 'story',
    title: 'Horno en Marcha',
    description: 'Completa 8 hornadas de pan fresco.',
    metric: 'batchesBaked',
    target: 8,
    rewardMoney: 165,
    rewardXp: 18,
    rewardTickets: 0,
  },
  {
    id: 'story_sell_30',
    type: 'story',
    title: 'Favorita del Barrio',
    description: 'Alcanza 30 panes vendidos en total.',
    metric: 'breadSold',
    target: 30,
    rewardMoney: 250,
    rewardXp: 23,
    rewardTickets: 0,
  },
  {
    id: 'story_vip_3',
    type: 'story',
    title: 'Paladar Exigente',
    description: 'Atiende con éxito a 3 clientes VIP.',
    metric: 'vipServed',
    target: 3,
    rewardMoney: 320,
    rewardXp: 28,
    rewardTickets: 0,
  },
  {
    id: 'story_level_4',
    type: 'story',
    title: 'Maestría Artesanal',
    description: 'Alcanza el Nivel 4 de panadería.',
    metric: 'levelReached',
    target: 4,
    rewardMoney: 520,
    rewardXp: 42,
    rewardTickets: 0,
  },
];

export const SIDE_MISSIONS_TEMPLATES: Omit<MissionItem, 'progress' | 'claimed'>[] = [
  {
    id: 'side_baguettes_18',
    type: 'side',
    title: 'Maestro de la Baguette',
    description: 'Vende 18 Baguettes Clásicas en el mostrador.',
    metric: 'baguettesSold',
    target: 18,
    rewardMoney: 160,
    rewardXp: 10,
    rewardTickets: 0,
  },
  {
    id: 'side_croissants_16',
    type: 'side',
    title: 'Hojaldre de Oro',
    description: 'Vende 16 Croissants de Mantequilla.',
    metric: 'croissantsSold',
    target: 16,
    rewardMoney: 200,
    rewardXp: 12,
    rewardTickets: 0,
  },
  {
    id: 'side_streak_12',
    type: 'side',
    title: 'Servicio Impecable',
    description: 'Atiende una racha de 12 clientes felices seguidos.',
    metric: 'happyStreak',
    target: 12,
    rewardMoney: 250,
    rewardXp: 14,
    rewardTickets: 0,
  },
  {
    id: 'side_shop_items_2',
    type: 'side',
    title: 'Equipando el Obrador',
    description: 'Compra 2 artículos en la Tienda (objetos, adornos o máquinas).',
    metric: 'shopItemsBought',
    target: 2,
    rewardMoney: 290,
    rewardXp: 15,
    rewardTickets: 0,
  },
  {
    id: 'side_ornaments_2',
    type: 'side',
    title: 'Fachada con Encanto',
    description: 'Instala 2 adornos 3D en tu panadería.',
    metric: 'ornamentsBought',
    target: 2,
    rewardMoney: 380,
    rewardXp: 18,
    rewardTickets: 0,
  },
  {
    id: 'side_machine_1',
    type: 'side',
    title: 'Salto Industrial',
    description: 'Adquiere tu primera máquina industrial en la Tienda.',
    metric: 'machinesBought',
    target: 1,
    rewardMoney: 580,
    rewardXp: 24,
    rewardTickets: 0,
  },
];

export const ACHIEVEMENTS_CATALOG: Omit<AchievementItem, 'progress' | 'claimed'>[] = [
  {
    id: 'ach_sell_25',
    title: 'Panadero Prometedor',
    description: 'Vende 25 panes en total.',
    metric: 'breadSold',
    target: 25,
    rewardMoney: 145,
    rewardXp: 11,
    rewardTickets: 0,
  },
  {
    id: 'ach_sell_50',
    title: 'Aroma de Barrio',
    description: 'Vende 50 panes en total.',
    metric: 'breadSold',
    target: 50,
    rewardMoney: 280,
    rewardXp: 18,
    rewardTickets: 0,
  },
  {
    id: 'ach_sell_150',
    title: 'Horno Incansable',
    description: 'Vende 150 panes en total.',
    metric: 'breadSold',
    target: 150,
    rewardMoney: 620,
    rewardXp: 35,
    rewardTickets: 0,
  },
  {
    id: 'ach_level_3',
    title: 'Prestigio Creciente',
    description: 'Alcanza el Nivel 3 de panadería.',
    metric: 'levelReached',
    target: 3,
    rewardMoney: 310,
    rewardXp: 14,
    rewardTickets: 0,
  },
  {
    id: 'ach_level_5',
    title: 'Maestro de la Ciudad',
    description: 'Alcanza el Nivel 5 de panadería.',
    metric: 'levelReached',
    target: 5,
    rewardMoney: 720,
    rewardXp: 28,
    rewardTickets: 0,
  },
  {
    id: 'ach_upgrades_4',
    title: 'Taller Moderno',
    description: 'Instala 4 mejoras de equipo o personal.',
    metric: 'upgradesBought',
    target: 4,
    rewardMoney: 280,
    rewardXp: 16,
    rewardTickets: 0,
  },
  {
    id: 'ach_upgrades_8',
    title: 'Panadería Automatizada',
    description: 'Instala 8 mejoras en total.',
    metric: 'upgradesBought',
    target: 8,
    rewardMoney: 550,
    rewardXp: 28,
    rewardTickets: 0,
  },
  {
    id: 'ach_vip_5',
    title: 'Favorito de la Crítica',
    description: 'Atiende con éxito a 5 clientes VIP.',
    metric: 'vipServed',
    target: 5,
    rewardMoney: 390,
    rewardXp: 21,
    rewardTickets: 0,
  },
  {
    id: 'ach_revenue_1000',
    title: 'Caja Fuerte Llena',
    description: 'Genera €1,000 en ingresos totales.',
    metric: 'revenueEarned',
    target: 1000,
    rewardMoney: 450,
    rewardXp: 27,
    rewardTickets: 0,
  },
];

const XP_LEVEL_THRESHOLDS = [350, 840, 1960, 4480, 10080];

/**
 * Curva exponencial progresiva de XP para subir de nivel (+40% exigencia).
 * Nivel 1: 350 XP, Nivel 2: 840 XP, Nivel 3: 1,960 XP, Nivel 4: 4,480 XP, etc.
 */
export function getXpRequiredForLevel(level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv <= XP_LEVEL_THRESHOLDS.length) {
    return XP_LEVEL_THRESHOLDS[safeLv - 1];
  }
  const base = XP_LEVEL_THRESHOLDS[XP_LEVEL_THRESHOLDS.length - 1];
  const extraSteps = safeLv - XP_LEVEL_THRESHOLDS.length;
  return Math.round((base * Math.pow(2.25, extraSteps)) / 100) * 100;
}

const CITY_DUEL_PRESETS: Omit<CityDuelConfig, 'fromLevel' | 'targetLevel' | 'countryCode' | 'countryName'>[] = [
  {
    cityName: 'Barrio del Sol',
    rivalName: 'Chef Marcel Dupuis',
    rivalTitle: 'Rey de la Masa Madre',
    rivalQuote:
      'Veamos si ese viejo horno tuyo resiste el ritmo de una mañana en el Barrio del Sol.',
    challengeTitle: 'Prueba del Horno de Barrio',
    duelDurationSeconds: 35,
    rivalTargetScore: 780,
    rewardMoney: 150,
    rewardTickets: 2,
    avatarPalette: {
      coatColor: '#fffdf9',
      apronColor: '#d47d2c',
      scarfColor: '#8f2f24',
      skinColor: '#f5cbb0',
      hairColor: '#5b3922',
    },
  },
  {
    cityName: 'Distrito Ribera',
    rivalName: 'Maestra Lucía Valdés',
    rivalTitle: 'Virtuosa del Hojaldre',
    rivalQuote:
      'En la Ribera nadie perdona un croissant crudo ni un pedido equivocado. ¡Demuestra tu temple!',
    challengeTitle: 'Desafío de Vitrina y Tiempo',
    duelDurationSeconds: 38,
    rivalTargetScore: 1050,
    rewardMoney: 260,
    rewardTickets: 3,
    avatarPalette: {
      coatColor: '#fdf8f0',
      apronColor: '#3f6e8c',
      scarfColor: '#d49a2c',
      skinColor: '#f1c2a0',
      hairColor: '#2d1c16',
    },
  },
  {
    cityName: 'Avenida Central',
    rivalName: 'Maestro Lorenzo Bellini',
    rivalTitle: 'Escultor del Brioche',
    rivalQuote:
      'La Avenida Central exige precisión milimétrica y velocidad de maestro. ¿Listo para el reto?',
    challengeTitle: 'Duelo de Alta Demanda',
    duelDurationSeconds: 40,
    rivalTargetScore: 1320,
    rewardMoney: 420,
    rewardTickets: 4,
    avatarPalette: {
      coatColor: '#fffaf2',
      apronColor: '#2f6a48',
      scarfColor: '#b84336',
      skinColor: '#eab794',
      hairColor: '#4a362a',
    },
  },
  {
    cityName: 'Bulevar Real',
    rivalName: 'Chef Camille Laurent',
    rivalTitle: 'Estrella de la Ciudad',
    rivalQuote:
      'Solo los mejores panaderos de la ciudad logran brillar bajo las luces del Bulevar Real.',
    challengeTitle: 'Copa Dorada de Repostería',
    duelDurationSeconds: 42,
    rivalTargetScore: 1620,
    rewardMoney: 620,
    rewardTickets: 5,
    avatarPalette: {
      coatColor: '#fffdf9',
      apronColor: '#6d3b96',
      scarfColor: '#e0a43b',
      skinColor: '#f6d0b6',
      hairColor: '#7b3924',
    },
  },
  {
    cityName: 'Capital Gastronómica',
    rivalName: 'Gran Maestro Henri Moreau',
    rivalTitle: 'Leyenda Panadera',
    rivalQuote:
      'Has llegado a la élite culinaria. Supera mi récord si quieres coronar tu panadería.',
    challengeTitle: 'Gran Final de Maestros',
    duelDurationSeconds: 45,
    rivalTargetScore: 1920,
    rewardMoney: 880,
    rewardTickets: 6,
    avatarPalette: {
      coatColor: '#2b1d14',
      apronColor: '#c98827',
      scarfColor: '#fdf8f0',
      skinColor: '#f0c4a6',
      hairColor: '#cfc8be',
    },
  },
];

export function getCityChallengeForLevel(currentLevel: number): CityDuelConfig {
  const safeLv = Math.max(1, Math.floor(currentLevel));
  const idx = Math.min(safeLv - 1, CITY_DUEL_PRESETS.length - 1);
  const preset = CITY_DUEL_PRESETS[idx];
  const extraTiers = Math.max(0, safeLv - CITY_DUEL_PRESETS.length);

  return {
    ...preset,
    countryCode: 'mx',
    countryName: 'México',
    fromLevel: safeLv,
    targetLevel: safeLv + 1,
    rivalTargetScore: preset.rivalTargetScore + extraTiers * 260,
    rewardMoney: preset.rewardMoney + extraTiers * 250,
    rewardTickets: 0,
  };
}


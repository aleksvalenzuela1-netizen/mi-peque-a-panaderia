/**
 * @file bakery.ts
 * @description Tipos centrales, constantes de diseño, catálogo de productos, mejoras,
 * sistema de niveles/XP, misiones diarias/historia y recompensas AdMob para "Boulangerie Sol".
 */

import {
  BakerySkinId,
  DynamicWeatherId,
  GlobalExportOrder,
  PerfectBakeOpportunity,
  PrincipalBakerId,
  PrincipalBakerProfile,
  SecretRecipeId,
  VipCriticOrder,
  VipRewardChestPayload,
} from '../data/expansionV11';

export type GamePhase = 'title' | 'naming' | 'intro' | 'playing' | 'paused';
export type SimSpeed = 0 | 1 | 2 | 3;
export type DockTab =
  | 'bake'
  | 'upgrades'
  | 'finances'
  | 'achievements'
  | 'staff'
  | 'recipes'
  | 'storage';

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

export type SpecialtyProductId =
  | 'cafe_espresso'
  | 'cappuccino'
  | 'matcha_latte'
  | 'pan_chocolate'
  | 'pretzel_artesanal';

export type ProductId = CoreProductId | CountryRecipeId | SpecialtyProductId;

export const SPECIALTY_PRODUCT_IDS: SpecialtyProductId[] = [
  'cafe_espresso',
  'cappuccino',
  'matcha_latte',
  'pan_chocolate',
  'pretzel_artesanal',
];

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
  fairPrice: number;      // precio percibido como justo por los clientes ($)
  minPrice: number;
  maxPrice: number;
  priceStep: number;
  colorHex: string;       // color identificativo en UI / 3D
  unlockedByDefault: boolean;
  unlockLevel?: number;   // nivel requerido si se desbloquea por XP
  countryCode?: string;   // país de origen si es receta emblemática mundial
  isBeverage?: boolean;
  researchCost?: number;
  requiredMachineId?: ShopItemId; // máquina requerida en la panadería para preparar/ofrecer
}

export const SALON_SEATING_UNLOCK_LEVEL = 2;
export const STAFF_SECURITY_UNLOCK_LEVEL = 3;
export const CATERING_UNLOCK_LEVEL = 4;
export const TABLE_CHAIR_MAX_QUANTITY = 10;

export type PricingTier = 'budget' | 'standard' | 'premium';

export const PRICING_TIER_MULTIPLIERS: Record<PricingTier, number> = {
  budget: 0.85,
  standard: 1.0,
  premium: 1.25,
};

export function computePriceForTier(cfg: ProductConfig, tier: PricingTier): number {
  const raw = cfg.fairPrice * PRICING_TIER_MULTIPLIERS[tier];
  const step = Math.max(0.25, cfg.priceStep || 0.5);
  const snapped = Math.round(raw / step) * step;
  const clamped = Math.max(cfg.minPrice, Math.min(cfg.maxPrice, snapped));
  return Number(clamped.toFixed(2));
}

export function getPricingTierFromRatio(price: number, fairPrice: number): PricingTier {
  const ratio = price / Math.max(0.5, fairPrice);
  if (ratio <= 0.91) return 'budget';
  if (ratio >= 1.15) return 'premium';
  return 'standard';
}

export interface ProductState {
  id: ProductId;
  stock: number;
  goldenStock?: number;
  price: number;
  unlocked: boolean;
  totalSold: number;
  autoBakeEnabled: boolean;
  targetStock: number;
  researched: boolean;
  masteryLevel: number;
  masteryXp: number;
  masteryXpNext: number;
}

export interface CateringOrderItem {
  productId: ProductId;
  count: number;
}

export interface CateringOrder {
  id: string;
  title: string;
  description: string;
  items: CateringOrderItem[];
  rewardMoney: number;
  rewardXp: number;
  timeRemaining: number;
  totalDuration: number;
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
  | 'cafeSeating'
  | 'sanitationCare';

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
export type CustomerReaction = 'order' | 'impatient' | 'celebrate' | 'angry' | 'returning';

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
  progressCheckTimer?: number;
  doorLaneOffset?: number;
  doorWaitTimer?: number;
  doorCrossTimer?: number;
  leaveReason?: 'no_stock' | 'too_expensive' | 'timeout' | 'served';
  reaction?: CustomerReaction | null;
  reactionTimer?: number;
  isReturningRegular?: boolean;
  castNameEs?: string;
  castNameEn?: string;
  isSpecialVip?: boolean;
  seatYOffset?: number;
  waitingForBake?: boolean;
  hasWaitedInSeat?: boolean;
  seatedTableId?: MovableObjectId | null;
  hasSalonCombo?: boolean;
  salonDrinkId?: ProductId | null;
}

export type PatioSide = 'left' | 'right';

export interface PatioGridBounds {
  side: PatioSide;
  minGx: number;
  maxGx: number;
  minGz: number;
  maxGz: number;
  gateGx: number;
  gateX: number;
  gateZ: number;
}

export interface DeliveryRiderEntity {
  id: string;
  slotIndex: 0 | 1;
  phase: 'arriving' | 'picking' | 'leaving';
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  rotY: number;
  speed: number;
  waitTimer: number;
  wheelPhase: number;
  productId: ProductId | null;
  accentColor: number;
}

export const PATIO_COSTS: Record<PatioSide, number> = {
  left: 680,
  right: 1280,
};

export const PARKING_COST = 1550;

export const SEATING_SHOP_ITEM_IDS: ReadonlyArray<ShopItemId> = [
  'objCafeTable',
  'objPaddedChair',
  'objWroughtIronChair',
  'objOakBistroTable',
  'objRoundCafeTable',
  'objRusticWoodenTable',
  'objTuftedBench',
  'objCornerBench',
  'objCushionedBooth',
  'objCopperBarStool',
  'objVelvetBarStool',
];

export const PATIO_ALLOWED_CORE_IDS: ReadonlySet<CoreMovableId> = new Set<CoreMovableId>([
  'station_table_0',
  'station_table_1',
  'station_table_2',
  'station_plant_a',
  'station_plant_b',
  'station_plant_c',
  'decorBrassLamp',
  'decorGoldenMonument',
  'machVendingSnacks' as CoreMovableId,
]);

export function getBaseMovableId(id: MovableObjectId): MovableObjectId {
  const raw = String(id);
  const sepIdx = raw.indexOf('__');
  return (sepIdx > 0 ? raw.slice(0, sepIdx) : raw) as MovableObjectId;
}

export function getMovableInstanceNumber(id: MovableObjectId): number {
  const raw = String(id);
  const sepIdx = raw.indexOf('__');
  if (sepIdx <= 0) return 1;
  const n = Number(raw.slice(sepIdx + 2));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export function makeShopItemInstanceId(baseId: ShopItemId, instanceNum: number): ShopItemId {
  const safeNum = Math.max(1, Math.floor(instanceNum));
  return (safeNum <= 1 ? baseId : `${baseId}__${safeNum}`) as ShopItemId;
}

export function canPlaceMovableInPatio(id: MovableObjectId): boolean {
  const baseId = getBaseMovableId(id);
  if ((PATIO_ALLOWED_CORE_IDS as Set<string>).has(baseId)) return true;
  if (
    baseId === 'station_oven_0' ||
    baseId === 'station_oven_1' ||
    baseId === 'station_display_0' ||
    baseId === 'station_display_1' ||
    baseId === 'machArtisanOven' ||
    baseId === 'machArtisanDisplay' ||
    baseId === 'station_register' ||
    baseId === 'station_flour'
  ) {
    return false;
  }
  if (baseId.startsWith('obj') || baseId.startsWith('orn') || baseId.startsWith('machVending') || isTabletopMovable(baseId)) {
    return true;
  }
  return false;
}

/** Objetos permitidos en la banqueta frontal (incluye máquina expendedora y mobiliario exterior) */
export function canPlaceMovableOnSidewalk(id: MovableObjectId): boolean {
  return canPlaceMovableInPatio(id);
}

export type PromoterSkinId =
  | 'classic_flyer'
  | 'coffee_mascot'
  | 'bread_mascot'
  | 'seasonal_uniform';

export interface PromoterSkinConfig {
  id: PromoterSkinId;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  cost: number;
  trafficBonusPct: number;
  tipBonusPct: number;
  trafficPts: number;
  tipPts: number;
  accentHex: string;
}

export const PROMOTER_SKINS_CATALOG: PromoterSkinConfig[] = [
  {
    id: 'classic_flyer',
    nameEs: 'Promotor Clásico',
    nameEn: 'Classic Flyer',
    descEs: 'Uniforme de calle con letrero de ofertas del día (+2 pts Popularidad · +2 pts Propinas).',
    descEn: 'Street uniform with daily specials sandwich board (+2 Popularity pts · +2 Tips pts).',
    cost: 0,
    trafficBonusPct: 4,
    tipBonusPct: 3,
    trafficPts: 2,
    tipPts: 2,
    accentHex: '#d97706',
  },
  {
    id: 'coffee_mascot',
    nameEs: 'Botarga Taza Café',
    nameEn: 'Coffee Cup Mascot',
    descEs: 'Disfraz gigante de café humeante (+4 pts Popularidad · +3 pts Propinas).',
    descEn: 'Giant steaming coffee mascot suit (+4 Popularity pts · +3 Tips pts).',
    cost: 280,
    trafficBonusPct: 6,
    tipBonusPct: 4,
    trafficPts: 4,
    tipPts: 3,
    accentHex: '#78350f',
  },
  {
    id: 'bread_mascot',
    nameEs: 'Botarga Bollo Dorado',
    nameEn: 'Golden Bread Mascot',
    descEs: 'Botarga de bollo recién horneado (+6 pts Popularidad · +4 pts Propinas).',
    descEn: 'Fresh golden bread mascot suit (+6 Popularity pts · +4 Tips pts).',
    cost: 420,
    trafficBonusPct: 10,
    tipBonusPct: 6,
    trafficPts: 6,
    tipPts: 4,
    accentHex: '#f59e0b',
  },
  {
    id: 'seasonal_uniform',
    nameEs: 'Uniforme de Temporada',
    nameEn: 'Seasonal Parade Suit',
    descEs: 'Traje festivo con banderines (+8 pts Popularidad · +6 pts Propinas).',
    descEn: 'Festive parade costume with banners (+8 Popularity pts · +6 Tips pts).',
    cost: 620,
    trafficBonusPct: 15,
    tipBonusPct: 10,
    trafficPts: 8,
    tipPts: 6,
    accentHex: '#e11d48',
  },
];

export const STAFF_HIRE_COSTS = {
  waiter: 120,
  baker: 240,
  barista: 210,
  server: 185,
  cleaner: 160,
  promoter: 680,
  operator: 300,
  guard: 200,
} as const;

export interface StaffVisualState {
  bakerActive: boolean;
  bakerX: number;
  bakerZ: number;
  bakerRotY: number;
  bakerTask: 'idle' | 'baking' | 'restocking' | 'sitting';
  bakerWalkPhase: number;
  cashierActive: boolean;
  cashierX: number;
  cashierZ: number;
  cashierRotY: number;
  cashierWorking: boolean;
  cashierBobPhase: number;
  cashierWalkPhase: number;
  cashierTask: 'idle' | 'counter' | 'delivering';
  baristaActive: boolean;
  baristaX: number;
  baristaZ: number;
  baristaRotY: number;
  baristaTask: 'idle' | 'brewing' | 'serving';
  baristaWalkPhase: number;
  serverActive: boolean;
  serverX: number;
  serverZ: number;
  serverRotY: number;
  serverTask: 'idle' | 'serving' | 'walking';
  serverWalkPhase: number;
  cleanerActive: boolean;
  cleanerX: number;
  cleanerZ: number;
  cleanerRotY: number;
  cleanerTask: 'idle' | 'cleaning' | 'patrolling';
  cleanerWalkPhase: number;
  promoterActive: boolean;
  promoterX: number;
  promoterZ: number;
  promoterRotY: number;
  promoterTask: 'idle' | 'promoting';
  promoterSkinId: PromoterSkinId;
  guardActive: boolean;
  guardOnDuty: boolean;
  guardX: number;
  guardZ: number;
  guardRotY: number;
  guardTask: 'idle' | 'patrolling' | 'intercepting';
  guardWalkPhase: number;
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
  | 'objCafeTable'
  | 'objOakBistroTable'
  | 'objRoundCafeTable'
  | 'objRusticWoodenTable'
  | 'objPaddedChair'
  | 'objWroughtIronChair'
  | 'objTuftedBench'
  | 'objCornerBench'
  | 'objCushionedBooth'
  | 'objCopperBarStool'
  | 'objVelvetBarStool'
  | 'objPastryDisplayIsland'
  | 'objTrayOrganizer'
  | 'objSpiceCrateRack'
  | 'objCutleryCondimentBar'
  | 'objTastingBar'
  | 'objMenuStandPodium'
  | 'objWickerBreadShelf'
  | 'objFlourBinCart'
  | 'objGlassPastryCase'
  | 'objPackagingStation'
  | 'objBoutiqueCheckoutDesk'
  | 'ornamentBunting'
  | 'ornamentChalkEasel'
  | 'ornamentDeluxePlanters'
  | 'ornamentWallLanterns'
  | 'ornTerracottaOlivePot'
  | 'ornWovenBreadBaskets'
  | 'ornLavenderPlanterBox'
  | 'ornBrassTableLamp'
  | 'ornArtisanPaintingFrame'
  | 'ornMiniGarlandStand'
  | 'ornVintageWallClock'
  | 'ornGoldenWheatSheaf'
  | 'ornRoseVasePedestal'
  | 'ornHangingHerbRack'
  | 'ornCeramicCookieJars'
  | 'ornNeonCroissantSign'
  | 'ornParisianStreetLamp'
  | 'ornChocolateFountain'
  | 'ornMasterTrophyCase'
  | 'ornVintagePendulumClock'
  | 'ornFramedPastryArt'
  | 'ornWoodenBakerySign'
  | 'ornAromaticFlowerPlanter'
  | 'ornWarmPendantLamp'
  | 'ornMenuChalkboard'
  | 'machArtisanOven'
  | 'machArtisanDisplay'
  | 'machineDoughMixer'
  | 'machineConvectionOven'
  | 'machineDoughSheeter'
  | 'machineCoolingRack'
  | 'machChilledJuiceDispenser'
  | 'machGrainMill'
  | 'machBreadSlicer'
  | 'machPlanetaryBeatMixer'
  | 'machEspressoBarista'
  | 'machCreamWhipper'
  | 'machGlazeWarmer'
  | 'machStoneDeckOven'
  | 'machPastryRollerMini'
  | 'machColdGelatoDisplay'
  | 'machFermentationProofer'
  | 'machCocoaRoaster'
  | 'machCupcakeDepositor'
  | 'machSteamRotaryOven'
  | 'machColdBlastChiller'
  | 'machVendingSnacks';

export type PlacementKind = 'floor' | 'tabletop';

export interface ShopItemConfig {
  id: ShopItemId;
  category: ShopItemCategory;
  name: string;
  description: string;
  costMoney: number;
  requiredLevel: number;
  has3DModel?: boolean;
  bonusBadgeEs?: string;
  bonusBadgeEn?: string;
  isSeating?: boolean;
  placementKind?: PlacementKind;
  maxQuantity?: number;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ResolutionScale = 0.5 | 0.75 | 1.0;
export type FpsLimit = 30 | 60;

export interface GraphicsSettings {
  quality: GraphicsQuality;
  resolutionScale: ResolutionScale;
  shadowsEnabled: boolean;
  particlesEnabled: boolean;
  fpsLimit: FpsLimit;
}

export const GRAPHICS_QUALITY_PRESETS: Record<GraphicsQuality, GraphicsSettings> = {
  low: {
    quality: 'low',
    resolutionScale: 0.5,
    shadowsEnabled: false,
    particlesEnabled: false,
    fpsLimit: 30,
  },
  medium: {
    quality: 'medium',
    resolutionScale: 0.75,
    shadowsEnabled: true,
    particlesEnabled: true,
    fpsLimit: 60,
  },
  high: {
    quality: 'high',
    resolutionScale: 1.0,
    shadowsEnabled: true,
    particlesEnabled: true,
    fpsLimit: 60,
  },
};

export type CoreMovableId =
  | 'station_oven_0'
  | 'station_oven_1'
  | 'station_display_0'
  | 'station_display_1'
  | 'station_register'
  | 'station_flour'
  | 'station_table_0'
  | 'station_table_1'
  | 'station_table_2'
  | 'station_plant_a'
  | 'station_plant_b'
  | 'station_plant_c'
  | 'decorBrassLamp'
  | 'decorGoldenMonument';

export type MovableObjectId = ShopItemId | CoreMovableId;

export interface PlacedItemTransform {
  gx: number;
  gz: number;
  /** Rotación en pasos de 90° (0, 1, 2, 3 -> 0°, 90°, 180°, 270°) */
  rotSteps: number;
  /** Identificador canónico del artículo o estación */
  itemId?: MovableObjectId;
  /** Identificador único de instancia para persistencia exacta */
  instanceId?: string;
  /** ID de la mesa o mostrador padre si es un objeto de sobremesa (`tabletop`) */
  parentTableId?: MovableObjectId | null;
  /** Altura Y de la superficie de la mesa cuando está colocado sobre una mesa */
  surfaceY?: number;
}

export interface GridOffset {
  dx: number;
  dz: number;
}

export const MAX_EXPANSION_LEVEL = 12;

export interface ExpansionStageConfig {
  stage: number; // 1..12
  costMoney: number;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

export const EXPANSION_STAGES: ExpansionStageConfig[] = [
  {
    stage: 1,
    costMoney: 280,
    titleEs: 'Ampliación I · Salón Acogedor',
    titleEn: 'Expansion I · Cozy Hall',
    descEs: 'Añade +25 celdas útiles para mesas, vitrinas y adornos.',
    descEn: 'Adds +25 usable tiles for tables, displays, and decor.',
  },
  {
    stage: 2,
    costMoney: 620,
    titleEs: 'Ampliación II · Obrador Amplio',
    titleEn: 'Expansion II · Wide Kitchen',
    descEs: 'Suma +29 celdas extra para mover equipos con soltura.',
    descEn: 'Adds +29 extra tiles for comfortable equipment layout.',
  },
  {
    stage: 3,
    costMoney: 1150,
    titleEs: 'Ampliación III · Galería Gourmet',
    titleEn: 'Expansion III · Gourmet Gallery',
    descEs: 'Expande +33 celdas con pasillos anchos y mejor flujo.',
    descEn: 'Expands +33 tiles with wider aisles and smooth flow.',
  },
  {
    stage: 4,
    costMoney: 1950,
    titleEs: 'Ampliación IV · Salón Panorámico',
    titleEn: 'Expansion IV · Panoramic Lounge',
    descEs: 'Añade +37 celdas para grandes hornos y zona café.',
    descEn: 'Adds +37 tiles for large ovens and a café corner.',
  },
  {
    stage: 5,
    costMoney: 3100,
    titleEs: 'Ampliación V · Gran Boutique',
    titleEn: 'Expansion V · Grand Boutique',
    descEs: 'Suma +41 celdas para toda tu maquinaria industrial.',
    descEn: 'Adds +41 tiles to house all industrial machinery.',
  },
  {
    stage: 6,
    costMoney: 4800,
    titleEs: 'Ampliación VI · Palacio del Pan',
    titleEn: 'Expansion VI · Bread Palace',
    descEs: 'Suma +24 celdas y amplía terrazas para mayor aforo.',
    descEn: 'Adds +24 tiles and expands terraces for larger capacity.',
  },
  {
    stage: 7,
    costMoney: 6800,
    titleEs: 'Ampliación VII · Bistró Imperial',
    titleEn: 'Expansion VII · Imperial Bistro',
    descEs: 'Añade +45 celdas útiles para cabinas, barras y cafetería.',
    descEn: 'Adds +45 usable tiles for booths, bars, and coffee stations.',
  },
  {
    stage: 8,
    costMoney: 9200,
    titleEs: 'Ampliación VIII · Ala de Repostería',
    titleEn: 'Expansion VIII · Pastry Wing',
    descEs: 'Suma +49 celdas para vitrinas refrigeradas y utensilios.',
    descEn: 'Adds +49 tiles for chilled displays and pastry tools.',
  },
  {
    stage: 9,
    costMoney: 12200,
    titleEs: 'Ampliación IX · Claustro Artesanal',
    titleEn: 'Expansion IX · Artisan Cloister',
    descEs: 'Expande +53 celdas para colecciones completas de adornos.',
    descEn: 'Expands +53 tiles for complete ornament collections.',
  },
  {
    stage: 10,
    costMoney: 15800,
    titleEs: 'Ampliación X · Gran Salón Real',
    titleEn: 'Expansion X · Royal Grand Hall',
    descEs: 'Añade +57 celdas de salón principal y zona gourmet.',
    descEn: 'Adds +57 tiles of main dining hall and gourmet zone.',
  },
  {
    stage: 11,
    costMoney: 20000,
    titleEs: 'Ampliación XI · Galería Gastronómica',
    titleEn: 'Expansion XI · Culinary Gallery',
    descEs: 'Suma +61 celdas para exhibir todo el catálogo sin límites.',
    descEn: 'Adds +61 tiles to showcase the full catalog comfortably.',
  },
  {
    stage: 12,
    costMoney: 25000,
    titleEs: 'Ampliación XII · Catedral del Pan',
    titleEn: 'Expansion XII · Bread Cathedral',
    descEs: 'Expansión máxima (Etapa 12/12) con amplitud monumental.',
    descEn: 'Maximum expansion (Stage 12/12) with monumental floor space.',
  },
];

export type WallColorId =
  | 'cream_vanilla'
  | 'warm_butter'
  | 'blush_macaron'
  | 'mint_sorbet'
  | 'sky_artisan'
  | 'peach_brioche'
  | 'sage_olive'
  | 'lavender_sugar'
  | 'pistachio_cream'
  | 'terracotta_soft'
  | 'honey_mustard'
  | 'coastal_teal'
  | 'cocoa_latte'
  | 'berry_velvet'
  | 'midnight_bistro';

export interface WallColorConfig {
  id: WallColorId;
  hex: string;
  hexNum: number;
  nameEs: string;
  nameEn: string;
  costMoney: number;
}

export const WALL_COLORS_CATALOG: WallColorConfig[] = [
  { id: 'cream_vanilla', hex: '#FFF5E4', hexNum: 0xfff5e4, nameEs: 'Crema Vainilla', nameEn: 'Vanilla Cream', costMoney: 0 },
  { id: 'warm_butter', hex: '#FFE9B8', hexNum: 0xffe9b8, nameEs: 'Mantequilla', nameEn: 'Soft Butter', costMoney: 40 },
  { id: 'blush_macaron', hex: '#FAD7D4', hexNum: 0xfad7d4, nameEs: 'Rosa Macaron', nameEn: 'Macaron Blush', costMoney: 65 },
  { id: 'mint_sorbet', hex: '#D5F2E6', hexNum: 0xd5f2e6, nameEs: 'Menta Sorbete', nameEn: 'Mint Sorbet', costMoney: 95 },
  { id: 'sky_artisan', hex: '#D7ECFA', hexNum: 0xd7ecfa, nameEs: 'Azul Cielo', nameEn: 'Artisan Sky', costMoney: 130 },
  { id: 'peach_brioche', hex: '#FAD4B4', hexNum: 0xfad4b4, nameEs: 'Durazno', nameEn: 'Peach Brioche', costMoney: 170 },
  { id: 'sage_olive', hex: '#D9E6C8', hexNum: 0xd9e6c8, nameEs: 'Verde Salvia', nameEn: 'Sage Herb', costMoney: 215 },
  { id: 'lavender_sugar', hex: '#E8DCFA', hexNum: 0xe8dcfa, nameEs: 'Lavanda', nameEn: 'Sugar Lavender', costMoney: 265 },
  { id: 'pistachio_cream', hex: '#CBEAC6', hexNum: 0xcbeac6, nameEs: 'Pistacho', nameEn: 'Soft Pistachio', costMoney: 320 },
  { id: 'terracotta_soft', hex: '#E8A889', hexNum: 0xe8a889, nameEs: 'Terracota', nameEn: 'Terracotta', costMoney: 380 },
  { id: 'honey_mustard', hex: '#F2CF78', hexNum: 0xf2cf78, nameEs: 'Miel Dorada', nameEn: 'Golden Honey', costMoney: 450 },
  { id: 'coastal_teal', hex: '#9FD9D4', hexNum: 0x9fd9d4, nameEs: 'Turquesa Café', nameEn: 'Cafe Teal', costMoney: 530 },
  { id: 'cocoa_latte', hex: '#D8BEA8', hexNum: 0xd8bea8, nameEs: 'Capuchino', nameEn: 'Cocoa Latte', costMoney: 620 },
  { id: 'berry_velvet', hex: '#E6A9B8', hexNum: 0xe6a9b8, nameEs: 'Frambuesa', nameEn: 'Berry Velvet', costMoney: 720 },
  { id: 'midnight_bistro', hex: '#7E97B8', hexNum: 0x7e97b8, nameEs: 'Azul Bistró', nameEn: 'Bistro Navy', costMoney: 840 },
];

export function getWallColorConfig(id?: string | null): WallColorConfig {
  return WALL_COLORS_CATALOG.find((c) => c.id === id) ?? WALL_COLORS_CATALOG[0];
}

export type FloorStyleId =
  | 'classic_checker'
  | 'warm_wood'
  | 'light_marble'
  | 'talavera_mosaic'
  | 'modern_slate';

export interface FloorStyleConfig {
  id: FloorStyleId;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  nameEs: string;
  nameEn: string;
  costMoney: number;
}

export const FLOOR_STYLES_CATALOG: FloorStyleConfig[] = [
  {
    id: 'classic_checker',
    primaryHex: '#FCF7EC',
    secondaryHex: '#CF8253',
    accentHex: '#18A89A',
    nameEs: 'Ajedrez Clásico',
    nameEn: 'Classic Checker',
    costMoney: 0,
  },
  {
    id: 'warm_wood',
    primaryHex: '#D79A5A',
    secondaryHex: '#B6783D',
    accentHex: '#7A471D',
    nameEs: 'Madera Cálida',
    nameEn: 'Warm Oak Wood',
    costMoney: 85,
  },
  {
    id: 'light_marble',
    primaryHex: '#F4F1EC',
    secondaryHex: '#D8CFC2',
    accentHex: '#B6A896',
    nameEs: 'Mármol Claro',
    nameEn: 'Light Marble',
    costMoney: 190,
  },
  {
    id: 'talavera_mosaic',
    primaryHex: '#F7F4EA',
    secondaryHex: '#1E5F9E',
    accentHex: '#D97724',
    nameEs: 'Mosaico Talavera',
    nameEn: 'Talavera Mosaic',
    costMoney: 340,
  },
  {
    id: 'modern_slate',
    primaryHex: '#475569',
    secondaryHex: '#334155',
    accentHex: '#94A3B8',
    nameEs: 'Pizarra Moderna',
    nameEn: 'Modern Slate',
    costMoney: 520,
  },
];

export function getFloorStyleConfig(id?: string | null): FloorStyleConfig {
  return FLOOR_STYLES_CATALOG.find((f) => f.id === id) ?? FLOOR_STYLES_CATALOG[0];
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

export function getBakeryExpansionMetrics(expansionLevel: number): BakeryExpansionMetrics {
  const steps = Math.min(MAX_EXPANSION_LEVEL, Math.max(0, Math.floor(expansionLevel)));
  const extraHalfW = Math.min(0.25, steps * 0.02);
  const extraBackZ = steps * 0.75;
  const floorWidth = 11.0 + extraHalfW * 2;
  const floorDepth = 9.0 + extraBackZ;
  const minX = -(5.5 + extraHalfW);
  const maxX = 5.5 + extraHalfW;
  const minZ = -(4.5 + extraBackZ);
  const maxZ = 4.5;
  const minGx = Math.max(-7, Math.ceil(minX + 0.65));
  const maxGx = Math.min(7, Math.floor(maxX - 0.65));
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

export function getPatioGridBounds(
  _expansionLevel: number,
  side: PatioSide,
): PatioGridBounds {
  if (side === 'left') {
    const minGx = -12;
    const maxGx = -8;
    const gateGx = -11;
    return {
      side: 'left',
      minGx,
      maxGx,
      minGz: -3,
      maxGz: 3,
      gateGx,
      gateX: -9.5,
      gateZ: 4.5,
    };
  }
  const minGx = 8;
  const maxGx = 12;
  const gateGx = 11;
  return {
    side: 'right',
    minGx,
    maxGx,
    minGz: -3,
    maxGz: 3,
    gateGx,
    gateX: 9.5,
    gateZ: 4.5,
  };
}

export interface SidewalkGridBounds {
  minGx: number;
  maxGx: number;
  minGz: number;
  maxGz: number;
}

/** Límites de celdas válidas sobre la banqueta frontal (sin alterar terrazas, pasto ni barandales) */
export function getSidewalkGridBounds(_expansionLevel: number): SidewalkGridBounds {
  return {
    minGx: -7,
    maxGx: 7,
    minGz: 6,
    maxGz: 7,
  };
}

/** Celdas reservadas en la banqueta frente a la puerta principal para mantener paso libre */
export function isSidewalkBlockedCell(gx: number, gz: number): boolean {
  return gz >= 5 && gz <= 7 && gx >= -1 && gx <= 1;
}

export type PlacementValidationReason =
  | 'ok'
  | 'out_of_bounds'
  | 'occupied'
  | 'blocks_path'
  | 'requires_table';

/** Objetos pequeños de sobremesa que deben colocarse sobre una mesa o mostrador válido */
export const TABLETOP_SHOP_ITEM_IDS: ReadonlySet<ShopItemId> = new Set<ShopItemId>([
  'ornBrassTableLamp',
  'ornGoldenWheatSheaf',
  'ornTerracottaOlivePot',
  'objCutleryCondimentBar',
  'objMenuStandPodium',
  'ornWovenBreadBaskets',
  'ornCeramicCookieJars',
  'ornChocolateFountain',
  'toolPrecisionScale',
  'toolArtisanMolds',
]);

/** Mesas, barras y mostradores válidos como superficie padre para objetos `tabletop` */
export const TABLE_SURFACE_BASE_IDS: ReadonlySet<MovableObjectId> = new Set<MovableObjectId>([
  'station_table_0',
  'station_table_1',
  'station_table_2',
  'station_register',
  'objCafeTable',
  'objOakBistroTable',
  'objRoundCafeTable',
  'objRusticWoodenTable',
  'objCushionedBooth',
  'objTastingBar',
  'objPackagingStation',
  'objBoutiqueCheckoutDesk',
  'objPastryDisplayIsland',
]);

export function isTabletopMovable(id: MovableObjectId): boolean {
  const baseId = getBaseMovableId(id);
  return TABLETOP_SHOP_ITEM_IDS.has(baseId as ShopItemId);
}

export function isTableSurfaceMovable(id: MovableObjectId): boolean {
  const baseId = getBaseMovableId(id);
  return TABLE_SURFACE_BASE_IDS.has(baseId);
}

export function getTableSurfaceHeight(tableId: MovableObjectId): number {
  const baseId = getBaseMovableId(tableId);
  switch (baseId) {
    case 'station_register':
    case 'objBoutiqueCheckoutDesk':
      return 0.9;
    case 'objTastingBar':
      return 0.96;
    case 'objPastryDisplayIsland':
      return 0.86;
    case 'objPackagingStation':
      return 0.8;
    case 'objCushionedBooth':
      return 0.76;
    case 'station_table_0':
    case 'station_table_1':
    case 'station_table_2':
    case 'objCafeTable':
    case 'objOakBistroTable':
    case 'objRoundCafeTable':
    case 'objRusticWoodenTable':
    default:
      return 0.78;
  }
}

export const ARTISAN_OVEN_MAX_QUANTITY = 4;
export const ARTISAN_DISPLAY_MAX_QUANTITY = 4;

/**
 * Límite progresivo por nivel para Horno Artesanal y Vitrina Artesanal:
 * Nivel 1 -> 1, Nivel 2–3 -> 2, Nivel 4–5 -> 3, Nivel 6+ -> 4.
 */
export function getArtisanMachineAllowedByLevel(level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv >= 6) return 4;
  if (safeLv >= 4) return 3;
  if (safeLv >= 2) return 2;
  return 1;
}

export function getNextArtisanMachineUnlockLevel(ownedCount: number): number | null {
  if (ownedCount < 1) return 1;
  if (ownedCount === 1) return 2;
  if (ownedCount === 2) return 4;
  if (ownedCount === 3) return 6;
  return null;
}

export function isProgressiveArtisanMachine(id: MovableObjectId): boolean {
  const baseId = getBaseMovableId(id);
  return baseId === 'machArtisanOven' || baseId === 'machArtisanDisplay';
}

export function getShopItemLevelCap(id: ShopItemId, level: number): number {
  const baseId = getBaseMovableId(id) as ShopItemId;
  if (baseId === 'machArtisanOven' || baseId === 'machArtisanDisplay') {
    return getArtisanMachineAllowedByLevel(level);
  }
  return getShopItemMaxQuantity(baseId);
}

/**
 * Límites máximos lógicos de unidades comprables para cada artículo de:
 * - "Máquinas" (1 a 3 unidades para maquinaria grande/especializada, 4 para Horno/Vitrina Artesanal progresivos)
 * - "Utensilios" (2 a 5 unidades según el objeto de trabajo)
 */
const MACHINE_MAX_QUANTITIES: Partial<Record<ShopItemId, number>> = {
  machVendingSnacks: 2,
  machArtisanOven: ARTISAN_OVEN_MAX_QUANTITY, // 4 (progresivo por nivel)
  machArtisanDisplay: ARTISAN_DISPLAY_MAX_QUANTITY, // 4 (progresivo por nivel)
  objGlassPastryCase: 3,
  machChilledJuiceDispenser: 2,
  machGrainMill: 2,
  machBreadSlicer: 2,
  machCreamWhipper: 3,
  machPlanetaryBeatMixer: 3,
  machGlazeWarmer: 2,
  machStoneDeckOven: 2,
  machEspressoBarista: 2,
  machColdGelatoDisplay: 2,
  machineDoughMixer: 2,
  machineCoolingRack: 3,
  machPastryRollerMini: 2,
  machFermentationProofer: 2,
  machCocoaRoaster: 1,
  machCupcakeDepositor: 2,
  machineDoughSheeter: 2,
  machineConvectionOven: 2,
  machSteamRotaryOven: 1,
  machColdBlastChiller: 2,
};

const UTENSIL_MAX_QUANTITIES: Partial<Record<ShopItemId, number>> = {
  objTrayOrganizer: 3,
  objSpiceCrateRack: 3,
  toolPrecisionScale: 4,
  toolThermalPeels: 4,
  toolFlourSieve: 3,
  objMenuStandPodium: 2,
  objWickerBreadShelf: 3,
  objFlourBinCart: 3,
  toolArtisanMolds: 5,
};

export function getShopItemMaxQuantity(id: ShopItemId): number {
  const baseId = getBaseMovableId(id) as ShopItemId;
  const machineCap = MACHINE_MAX_QUANTITIES[baseId];
  if (typeof machineCap === 'number') {
    return machineCap;
  }
  const utensilCap = UTENSIL_MAX_QUANTITIES[baseId];
  if (typeof utensilCap === 'number') {
    return utensilCap;
  }
  if (
    baseId === 'objCafeTable' ||
    baseId === 'objPaddedChair' ||
    baseId === 'objWroughtIronChair' ||
    baseId === 'objCopperBarStool' ||
    baseId === 'objVelvetBarStool' ||
    baseId === 'objOakBistroTable' ||
    baseId === 'objRoundCafeTable' ||
    baseId === 'objRusticWoodenTable' ||
    baseId === 'objTuftedBench' ||
    baseId === 'objCornerBench' ||
    baseId === 'objCushionedBooth'
  ) {
    return TABLE_CHAIR_MAX_QUANTITY;
  }
  if (
    TABLETOP_SHOP_ITEM_IDS.has(baseId) ||
    baseId === 'ornLavenderPlanterBox' ||
    baseId === 'ornAromaticFlowerPlanter' ||
    baseId === 'ornamentDeluxePlanters'
  ) {
    return 8;
  }
  if (
    baseId === 'objTastingBar' ||
    baseId === 'objPackagingStation' ||
    baseId === 'objBoutiqueCheckoutDesk' ||
    baseId === 'objPastryDisplayIsland'
  ) {
    return 4;
  }
  if (baseId.startsWith('mach') || baseId.startsWith('machine')) {
    return 2;
  }
  return 6;
}

export function getShopItemAllInstanceIds(id: ShopItemId): ShopItemId[] {
  const baseId = getBaseMovableId(id) as ShopItemId;
  const maxQ = getShopItemMaxQuantity(baseId);
  const list: ShopItemId[] = [baseId];
  for (let i = 2; i <= maxQ; i++) {
    list.push(makeShopItemInstanceId(baseId, i));
  }
  return list;
}

export function hasOwnedShopBaseItem(
  ownedShopItems: Iterable<ShopItemId>,
  baseItemId: ShopItemId,
): boolean {
  const targetBase = getBaseMovableId(baseItemId);
  for (const id of ownedShopItems) {
    if (getBaseMovableId(id) === targetBase) return true;
  }
  return false;
}

export const MAX_CITY_LEVEL = 6;
export const PRESTIGE_BONUS_PER_CITY_PCT = 15;

export function isProductEligibleForOrders(
  pid: ProductId,
  level: number,
  productState: ProductState | undefined,
  ownedShopItems: Iterable<ShopItemId>,
  currentCountryCode?: string,
): boolean {
  const cfg = PRODUCTS_CATALOG[pid];
  if (!cfg || !productState || !productState.unlocked) return false;
  const isSpec = SPECIALTY_PRODUCT_IDS.includes(pid as SpecialtyProductId);
  if (isSpec && !productState.researched) return false;
  const isActiveCityRecipe =
    Boolean(currentCountryCode) && pid === getCountryRecipeId(currentCountryCode as string);
  const reqLevel = isActiveCityRecipe ? 1 : (cfg.unlockLevel ?? 1);
  if (level < reqLevel) return false;
  if (cfg.requiredMachineId && !hasOwnedShopBaseItem(ownedShopItems, cfg.requiredMachineId)) {
    return false;
  }
  return true;
}

/** Celdas transitables reservadas frente al umbral de la puerta (siempre libres para entrar/salir sin atascos) */
export const RESERVED_DOOR_CELL_KEYS = new Set<string>(['-1,3', '0,3', '1,3']);

export function isDoorReservedCell(gx: number, gz: number): boolean {
  return RESERVED_DOOR_CELL_KEYS.has(`${gx},${gz}`);
}

/** Rota un desplazamiento local de celda en pasos de 90° (coincide con group.rotation.y = rotSteps * PI/2) */
export function rotateGridOffset(dx: number, dz: number, rotSteps: number): GridOffset {
  const r = ((Math.round(rotSteps) % 4) + 4) % 4;
  if (r === 1) return { dx: dz, dz: -dx };
  if (r === 2) return { dx: -dx, dz: -dz };
  if (r === 3) return { dx: -dz, dz: dx };
  return { dx, dz };
}

/** Huella local en celdas de cuadrícula para cada objeto movible */
export const MOVABLE_OBJECT_FOOTPRINTS: Partial<Record<MovableObjectId, ReadonlyArray<GridOffset>>> = {
  station_oven_0: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  station_oven_1: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  machArtisanOven: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  station_display_0: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  station_display_1: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  machArtisanDisplay: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  station_register: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  station_flour: [
    { dx: 0, dz: 0 },
    { dx: 0, dz: 1 },
  ],
};

export function getObjectFootprintCells(
  id: MovableObjectId,
  placement: PlacedItemTransform,
): Array<{ gx: number; gz: number }> {
  const baseId = getBaseMovableId(id);
  const local = MOVABLE_OBJECT_FOOTPRINTS[id] ?? MOVABLE_OBJECT_FOOTPRINTS[baseId] ?? [{ dx: 0, dz: 0 }];
  return local.map((off) => {
    const rot = rotateGridOffset(off.dx, off.dz, placement.rotSteps);
    return {
      gx: Math.round(placement.gx) + rot.dx,
      gz: Math.round(placement.gz) + rot.dz,
    };
  });
}

export function getObjectWorldCenter(
  id: MovableObjectId,
  placement: PlacedItemTransform,
): { x: number; z: number; rotY: number } {
  const cells = getObjectFootprintCells(id, placement);
  let sx = 0;
  let sz = 0;
  for (let i = 0; i < cells.length; i++) {
    sx += cells[i].gx;
    sz += cells[i].gz;
  }
  const n = Math.max(1, cells.length);
  const rotSteps = ((Math.round(placement.rotSteps) % 4) + 4) % 4;
  return {
    x: sx / n,
    z: sz / n,
    rotY: (rotSteps * Math.PI) / 2,
  };
}

export const CORE_MOVABLE_IDS: CoreMovableId[] = [
  'station_oven_0',
  'station_oven_1',
  'station_display_0',
  'station_display_1',
  'station_register',
  'station_flour',
  'station_table_0',
  'station_table_1',
  'station_table_2',
  'station_plant_a',
  'station_plant_b',
  'station_plant_c',
  'decorBrassLamp',
  'decorGoldenMonument',
];

export const DEFAULT_CORE_PLACEMENTS: Record<CoreMovableId, PlacedItemTransform> = {
  station_oven_0: { gx: -4, gz: -3, rotSteps: 0 },
  station_oven_1: { gx: -1, gz: -3, rotSteps: 0 },
  station_display_0: { gx: -3, gz: 1, rotSteps: 0 },
  station_display_1: { gx: -1, gz: 1, rotSteps: 0 },
  station_register: { gx: 2, gz: 1, rotSteps: 0 },
  station_flour: { gx: -4, gz: -1, rotSteps: 0 },
  station_table_0: { gx: 4, gz: 3, rotSteps: 0 },
  station_table_1: { gx: -4, gz: 3, rotSteps: 0 },
  station_table_2: { gx: 4, gz: 1, rotSteps: 0 },
  station_plant_a: { gx: 4, gz: -3, rotSteps: 0 },
  station_plant_b: { gx: -4, gz: 2, rotSteps: 0 },
  station_plant_c: { gx: 4, gz: 2, rotSteps: 0 },
  decorBrassLamp: { gx: 1, gz: -2, rotSteps: 0 },
  decorGoldenMonument: { gx: 1, gz: -3, rotSteps: 0 },
};

/** Solo las estaciones esenciales del arranque limpio (Horno, Vitrina y Mesa de Café unificados se colocan como machArtisanOven / machArtisanDisplay / objCafeTable) */
export const INITIAL_CORE_PLACEMENTS: Partial<Record<CoreMovableId, PlacedItemTransform>> = {
  station_register: DEFAULT_CORE_PLACEMENTS.station_register,
  station_flour: DEFAULT_CORE_PLACEMENTS.station_flour,
  station_plant_a: DEFAULT_CORE_PLACEMENTS.station_plant_a,
};

export const DEFAULT_SHOP_ITEM_PLACEMENTS: Record<ShopItemId, PlacedItemTransform> = {
  machArtisanOven: { gx: -4, gz: -3, rotSteps: 0 },
  machArtisanDisplay: { gx: -3, gz: 1, rotSteps: 0 },
  objCafeTable: { gx: 4, gz: 3, rotSteps: 0 },
  toolPrecisionScale: { gx: -3, gz: -1, rotSteps: 0 },
  toolThermalPeels: { gx: -2, gz: -2, rotSteps: 0 },
  toolFlourSieve: { gx: -3, gz: -2, rotSteps: 0 },
  toolArtisanMolds: { gx: 0, gz: -2, rotSteps: 0 },
  objOakBistroTable: { gx: 3, gz: 2, rotSteps: 0 },
  objRoundCafeTable: { gx: -3, gz: 2, rotSteps: 0 },
  objRusticWoodenTable: { gx: 0, gz: 2, rotSteps: 0 },
  objPaddedChair: { gx: 2, gz: 2, rotSteps: 0 },
  objWroughtIronChair: { gx: -2, gz: 1, rotSteps: 0 },
  objTuftedBench: { gx: -2, gz: 2, rotSteps: 0 },
  objCornerBench: { gx: -4, gz: 2, rotSteps: 1 },
  objCushionedBooth: { gx: 4, gz: 2, rotSteps: 3 },
  objCopperBarStool: { gx: 3, gz: 0, rotSteps: 0 },
  objVelvetBarStool: { gx: 2, gz: 0, rotSteps: 0 },
  objPastryDisplayIsland: { gx: 0, gz: 1, rotSteps: 0 },
  objTrayOrganizer: { gx: -2, gz: -1, rotSteps: 0 },
  objSpiceCrateRack: { gx: -1, gz: -2, rotSteps: 0 },
  objCutleryCondimentBar: { gx: 1, gz: 2, rotSteps: 0 },
  objTastingBar: { gx: 3, gz: -1, rotSteps: 0 },
  objMenuStandPodium: { gx: -1, gz: 2, rotSteps: 0 },
  objWickerBreadShelf: { gx: -3, gz: 0, rotSteps: 0 },
  objFlourBinCart: { gx: -4, gz: 0, rotSteps: 0 },
  objGlassPastryCase: { gx: 0, gz: 0, rotSteps: 0 },
  objPackagingStation: { gx: 1, gz: 0, rotSteps: 0 },
  objBoutiqueCheckoutDesk: { gx: 2, gz: 0, rotSteps: 0 },
  ornamentBunting: { gx: -2, gz: 3, rotSteps: 0 },
  ornamentChalkEasel: { gx: 2, gz: 3, rotSteps: 0 },
  ornamentDeluxePlanters: { gx: -3, gz: 3, rotSteps: 0 },
  ornamentWallLanterns: { gx: 3, gz: 3, rotSteps: 0 },
  ornTerracottaOlivePot: { gx: -4, gz: 1, rotSteps: 0 },
  ornWovenBreadBaskets: { gx: -2, gz: 0, rotSteps: 0 },
  ornLavenderPlanterBox: { gx: 4, gz: 0, rotSteps: 0 },
  ornBrassTableLamp: { gx: 2, gz: -1, rotSteps: 0 },
  ornArtisanPaintingFrame: { gx: -1, gz: -1, rotSteps: 0 },
  ornMiniGarlandStand: { gx: 0, gz: 2, rotSteps: 0 },
  ornVintageWallClock: { gx: 0, gz: -1, rotSteps: 0 },
  ornGoldenWheatSheaf: { gx: 1, gz: -1, rotSteps: 0 },
  ornRoseVasePedestal: { gx: -1, gz: 0, rotSteps: 0 },
  ornHangingHerbRack: { gx: -3, gz: -3, rotSteps: 0 },
  ornCeramicCookieJars: { gx: 2, gz: -2, rotSteps: 0 },
  ornNeonCroissantSign: { gx: 3, gz: -2, rotSteps: 0 },
  ornParisianStreetLamp: { gx: 4, gz: -1, rotSteps: 0 },
  ornChocolateFountain: { gx: 1, gz: 1, rotSteps: 0 },
  ornMasterTrophyCase: { gx: 0, gz: -3, rotSteps: 0 },
  ornVintagePendulumClock: { gx: -4, gz: -1, rotSteps: 1 },
  ornFramedPastryArt: { gx: 1, gz: -1, rotSteps: 0 },
  ornWoodenBakerySign: { gx: -1, gz: 3, rotSteps: 0 },
  ornAromaticFlowerPlanter: { gx: 3, gz: 1, rotSteps: 0 },
  ornWarmPendantLamp: { gx: -2, gz: 1, rotSteps: 0 },
  ornMenuChalkboard: { gx: 1, gz: 3, rotSteps: 0 },
  machineDoughMixer: { gx: 2, gz: -3, rotSteps: 0 },
  machineConvectionOven: { gx: 3, gz: -3, rotSteps: 0 },
  machineDoughSheeter: { gx: 4, gz: -2, rotSteps: 3 },
  machineCoolingRack: { gx: -4, gz: -2, rotSteps: 1 },
  machChilledJuiceDispenser: { gx: 4, gz: -3, rotSteps: 0 },
  machGrainMill: { gx: -3, gz: -3, rotSteps: 0 },
  machBreadSlicer: { gx: 2, gz: -2, rotSteps: 0 },
  machPlanetaryBeatMixer: { gx: 1, gz: -2, rotSteps: 0 },
  machEspressoBarista: { gx: 3, gz: -1, rotSteps: 0 },
  machCreamWhipper: { gx: 0, gz: -2, rotSteps: 0 },
  machGlazeWarmer: { gx: -1, gz: -2, rotSteps: 0 },
  machStoneDeckOven: { gx: -2, gz: -3, rotSteps: 0 },
  machPastryRollerMini: { gx: 3, gz: -2, rotSteps: 0 },
  machColdGelatoDisplay: { gx: 1, gz: 0, rotSteps: 0 },
  machFermentationProofer: { gx: -3, gz: -2, rotSteps: 0 },
  machCocoaRoaster: { gx: 4, gz: -1, rotSteps: 0 },
  machCupcakeDepositor: { gx: 2, gz: -1, rotSteps: 0 },
  machSteamRotaryOven: { gx: -1, gz: -4, rotSteps: 0 },
  machColdBlastChiller: { gx: 3, gz: -4, rotSteps: 0 },
  machVendingSnacks: { gx: -2, gz: -3, rotSteps: 0 },
};

export const BASE_SHOP_ITEM_IDS: ShopItemId[] = Object.keys(
  DEFAULT_SHOP_ITEM_PLACEMENTS,
) as ShopItemId[];

// Pre-registrar instancias adicionales (2..maxQuantity) para mesas, sillas, adornos y equipos
for (let i = 0; i < BASE_SHOP_ITEM_IDS.length; i++) {
  const baseId = BASE_SHOP_ITEM_IDS[i];
  const basePlacement = DEFAULT_SHOP_ITEM_PLACEMENTS[baseId];
  const maxQ = Math.max(6, getShopItemMaxQuantity(baseId));
  for (let inst = 2; inst <= maxQ; inst++) {
    const instId = makeShopItemInstanceId(baseId, inst);
    DEFAULT_SHOP_ITEM_PLACEMENTS[instId] = {
      gx: basePlacement.gx,
      gz: basePlacement.gz,
      rotSteps: basePlacement.rotSteps,
      itemId: instId,
      instanceId: instId,
    };
  }
}

export const DEFAULT_MOVABLE_PLACEMENTS: Record<MovableObjectId, PlacedItemTransform> = {
  ...DEFAULT_CORE_PLACEMENTS,
  ...DEFAULT_SHOP_ITEM_PLACEMENTS,
};

export function isShopItemId(id: MovableObjectId): id is ShopItemId {
  const baseId = getBaseMovableId(id);
  return id in DEFAULT_SHOP_ITEM_PLACEMENTS || baseId in DEFAULT_SHOP_ITEM_PLACEMENTS;
}

export const STORE_ITEM_FEE_USD = 0;
export const MAX_MOVABLE_ITEM_LEVEL = 25;

export function getMovableItemBonusPct(level: number): number {
  const clampedLv = Math.max(1, Math.min(MAX_MOVABLE_ITEM_LEVEL, Math.floor(level || 1)));
  return Math.round(clampedLv * 0.8 * 10) / 10;
}

export type MovableItemUpgradeCategory = 'decor' | 'furniture' | 'machine';
export type MovableItemStatKind =
  | 'bake_speed'
  | 'capacity'
  | 'patience'
  | 'tips'
  | 'traffic'
  | 'sale_value';

export function getMovableItemUpgradeCategory(id: MovableObjectId): MovableItemUpgradeCategory {
  const baseId = getBaseMovableId(id);
  if (
    baseId === 'station_oven_0' ||
    baseId === 'station_oven_1' ||
    baseId === 'station_register'
  ) {
    return 'machine';
  }
  if (
    baseId === 'station_plant_a' ||
    baseId === 'station_plant_b' ||
    baseId === 'station_plant_c' ||
    baseId === 'decorBrassLamp' ||
    baseId === 'decorGoldenMonument'
  ) {
    return 'decor';
  }
  if (isShopItemId(baseId)) {
    const cfg = SHOP_ITEMS_CATALOG.find((it) => it.id === baseId);
    if (cfg?.category === 'machine') return 'machine';
    if (cfg?.category === 'ornament') return 'decor';
    return 'furniture';
  }
  return 'furniture';
}

export function getMovableItemUpgradeCost(id: MovableObjectId, currentLevel: number): number | null {
  const cur = Math.floor(currentLevel || 1);
  if (cur >= MAX_MOVABLE_ITEM_LEVEL) return null;
  const lv = Math.max(1, Math.min(MAX_MOVABLE_ITEM_LEVEL - 1, cur));
  const category = getMovableItemUpgradeCategory(id);
  const baseCost = category === 'decor' ? 28 : category === 'furniture' ? 42 : 65;
  const stepMult = Math.pow(1.135, lv - 1) + (lv - 1) * 0.18;
  return Math.max(25, Math.round((baseCost * stepMult) / 5) * 5);
}

export function getMovableItemUpgradeStatInfo(rawId: MovableObjectId): {
  statKind: MovableItemStatKind;
  unitKind: 'point';
  ptsPerLevel: number;
  perLevelEs: string;
  perLevelEn: string;
  shortStatEs: string;
  shortStatEn: string;
} {
  const id = getBaseMovableId(rawId);
  if (
    id === 'station_oven_0' ||
    id === 'station_oven_1' ||
    id === 'machArtisanOven' ||
    id === 'toolThermalPeels' ||
    id === 'objTrayOrganizer' ||
    id === 'machineDoughMixer' ||
    id === 'machineConvectionOven' ||
    id === 'machineDoughSheeter' ||
    id === 'machPlanetaryBeatMixer' ||
    id === 'machStoneDeckOven' ||
    id === 'machPastryRollerMini' ||
    id === 'machFermentationProofer' ||
    id === 'machSteamRotaryOven'
  ) {
    return {
      statKind: 'bake_speed',
      unitKind: 'point',
      ptsPerLevel: 2,
      perLevelEs: '+2 pts Velocidad por nivel (hasta Niv. 25 · +50 pts)',
      perLevelEn: '+2 Speed pts per level (up to Lv 25 · +50 pts)',
      shortStatEs: 'pts Velocidad',
      shortStatEn: 'Speed pts',
    };
  }
  if (
    id === 'station_display_0' ||
    id === 'station_display_1' ||
    id === 'machArtisanDisplay' ||
    id === 'station_flour' ||
    id === 'toolFlourSieve' ||
    id === 'objFlourBinCart' ||
    id === 'objGlassPastryCase' ||
    id === 'objPastryDisplayIsland' ||
    id === 'machineCoolingRack' ||
    id === 'machGrainMill' ||
    id === 'machColdGelatoDisplay' ||
    id === 'machColdBlastChiller'
  ) {
    return {
      statKind: 'capacity',
      unitKind: 'point',
      ptsPerLevel: 3,
      perLevelEs: '+3 pts Capacidad por nivel (hasta Niv. 25 · +75 pts)',
      perLevelEn: '+3 Capacity pts per level (up to Lv 25 · +75 pts)',
      shortStatEs: 'pts Capacidad',
      shortStatEn: 'Capacity pts',
    };
  }
  if (
    id === 'station_table_0' ||
    id === 'station_table_1' ||
    id === 'station_table_2' ||
    id === 'objCafeTable' ||
    id === 'objPaddedChair' ||
    id === 'objWroughtIronChair' ||
    id === 'objOakBistroTable' ||
    id === 'objRoundCafeTable' ||
    id === 'objRusticWoodenTable' ||
    id === 'objTuftedBench' ||
    id === 'objCornerBench' ||
    id === 'objCushionedBooth' ||
    id === 'ornamentDeluxePlanters' ||
    id === 'ornLavenderPlanterBox' ||
    id === 'ornAromaticFlowerPlanter' ||
    id === 'ornVintageWallClock' ||
    id === 'ornVintagePendulumClock' ||
    id === 'machChilledJuiceDispenser'
  ) {
    return {
      statKind: 'patience',
      unitKind: 'point',
      ptsPerLevel: 2,
      perLevelEs: '+2 pts Paciencia por nivel (hasta Niv. 25 · +50 pts)',
      perLevelEn: '+2 Patience pts per level (up to Lv 25 · +50 pts)',
      shortStatEs: 'pts Paciencia',
      shortStatEn: 'Patience pts',
    };
  }
  if (
    id === 'decorBrassLamp' ||
    id === 'objCopperBarStool' ||
    id === 'objVelvetBarStool' ||
    id === 'objCutleryCondimentBar' ||
    id === 'ornamentBunting' ||
    id === 'ornamentWallLanterns' ||
    id === 'ornBrassTableLamp' ||
    id === 'ornWarmPendantLamp' ||
    id === 'ornArtisanPaintingFrame' ||
    id === 'ornFramedPastryArt' ||
    id === 'ornCeramicCookieJars' ||
    id === 'ornChocolateFountain' ||
    id === 'machEspressoBarista'
  ) {
    return {
      statKind: 'tips',
      unitKind: 'point',
      ptsPerLevel: 3,
      perLevelEs: '+3 pts Propinas/Carisma por nivel (hasta Niv. 25 · +75 pts)',
      perLevelEn: '+3 Tips/Charisma pts per level (up to Lv 25 · +75 pts)',
      shortStatEs: 'pts Propinas/Carisma',
      shortStatEn: 'Tips/Charisma pts',
    };
  }
  if (
    id === 'station_plant_a' ||
    id === 'station_plant_b' ||
    id === 'station_plant_c' ||
    id === 'decorGoldenMonument' ||
    id === 'objMenuStandPodium' ||
    id === 'objWickerBreadShelf' ||
    id === 'ornamentChalkEasel' ||
    id === 'ornTerracottaOlivePot' ||
    id === 'ornWovenBreadBaskets' ||
    id === 'ornMiniGarlandStand' ||
    id === 'ornGoldenWheatSheaf' ||
    id === 'ornRoseVasePedestal' ||
    id === 'ornNeonCroissantSign' ||
    id === 'ornWoodenBakerySign' ||
    id === 'ornMenuChalkboard' ||
    id === 'ornParisianStreetLamp' ||
    id === 'ornMasterTrophyCase' ||
    id === 'machCocoaRoaster'
  ) {
    return {
      statKind: 'traffic',
      unitKind: 'point',
      ptsPerLevel: 4,
      perLevelEs: '+4 pts Confort/Popularidad por nivel (hasta Niv. 25 · +100 pts)',
      perLevelEn: '+4 Comfort/Popularity pts per level (up to Lv 25 · +100 pts)',
      shortStatEs: 'pts Confort/Popularidad',
      shortStatEn: 'Comfort/Popularity pts',
    };
  }
  return {
    statKind: 'sale_value',
    unitKind: 'point',
    ptsPerLevel: 3,
    perLevelEs: '+3 pts Calidad/Valor por nivel (hasta Niv. 25 · +75 pts)',
    perLevelEn: '+3 Quality/Value pts per level (up to Lv 25 · +75 pts)',
    shortStatEs: 'pts Calidad/Valor',
    shortStatEn: 'Quality/Value pts',
  };
}

export function getMovableItemStatPoints(
  rawId: MovableObjectId,
  level: number,
): {
  currentPts: number;
  nextPts: number | null;
  deltaPts: number;
  maxPts: number;
  ptsPerLevel: number;
  shortStatEs: string;
  shortStatEn: string;
} {
  const info = getMovableItemUpgradeStatInfo(rawId);
  const clamped = Math.max(1, Math.min(MAX_MOVABLE_ITEM_LEVEL, Math.floor(level || 1)));
  const currentPts = clamped * info.ptsPerLevel;
  const maxPts = MAX_MOVABLE_ITEM_LEVEL * info.ptsPerLevel;
  const nextPts = clamped < MAX_MOVABLE_ITEM_LEVEL ? (clamped + 1) * info.ptsPerLevel : null;
  return {
    currentPts,
    nextPts,
    deltaPts: info.ptsPerLevel,
    maxPts,
    ptsPerLevel: info.ptsPerLevel,
    shortStatEs: info.shortStatEs,
    shortStatEn: info.shortStatEn,
  };
}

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
  | 'breadsBaked'
  | 'patioGuestsServed'
  | 'deliveriesCompleted'
  | 'citiesUnlocked'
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

export type AdRewardType =
  | 'double_revenue'
  | 'free_tickets'
  | 'offline_double'
  | 'session_mission_double'
  | 'bonus_flour'
  | 'duel_retry';

export type SessionMissionKind =
  | 'serve_orders'
  | 'fast_orders'
  | 'reach_combo'
  | 'bake_batches'
  | 'relocate_objects'
  | 'rush_orders';

export type SessionMissionRewardKind = 'coins' | 'turbo_oven' | 'double_revenue';

export interface SessionMissionItem {
  id: string;
  slotIndex: number;
  kind: SessionMissionKind;
  target: number;
  progress: number;
  rewardKind: SessionMissionRewardKind;
  rewardMoney: number;
  rewardBoostSeconds?: number;
  completed: boolean;
}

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

export interface TakeawayOrderItem {
  productId: ProductId;
  required: number;
}

export type TakeawaySpecialTouchKind =
  | 'glaze'
  | 'coffee_pairing'
  | 'cinnamon_dust'
  | 'espresso_shot';

export interface TakeawaySpecialTouch {
  kind: TakeawaySpecialTouchKind;
  completed: boolean;
  bonusMoney: number;
  bonusXp: number;
}

export interface TakeawayComboOrder {
  id: string;
  items: TakeawayOrderItem[];
  totalUnits: number;
  remaining: number;
  duration: number;
  rewardMoney: number;
  rewardXp: number;
  specialTouch?: TakeawaySpecialTouch | null;
}

export type LayoutPresetSlotId = 1 | 2 | 3;
export const LAYOUT_PRESET_SLOTS: ReadonlyArray<LayoutPresetSlotId> = [1, 2, 3];

export interface FurnitureLayoutPreset {
  slotId: LayoutPresetSlotId;
  savedAt: number;
  placedObjects: Partial<Record<MovableObjectId, PlacedItemTransform>>;
  storedShopItems: ShopItemId[];
  storedMovableObjects?: MovableObjectId[];
  wallColorId?: WallColorId;
  floorStyleId?: FloorStyleId;
}

/**
 * Estado completo de distribución y niveles por usuario y por ciudad
 * persistido en `migamia_state_<userId>_<cityId>`.
 */
export interface CityPlacementSaveState {
  cityCode: string;
  savedAt: number;
  placedObjects: Partial<Record<MovableObjectId, PlacedItemTransform>>;
  placedItems?: Partial<Record<ShopItemId, PlacedItemTransform>>;
  storedShopItems: ShopItemId[];
  storedMovableObjects: MovableObjectId[];
  ownedShopItems?: ShopItemId[];
  itemLevels: Partial<Record<MovableObjectId, number>>;
  wallColorId: WallColorId;
  unlockedWallColors?: WallColorId[];
  floorStyleId?: FloorStyleId;
  unlockedFloorStyles?: FloorStyleId[];
  expansionLevel?: number;
  patioLeftUnlocked?: boolean;
  patioRightUnlocked?: boolean;
  parkingUnlocked?: boolean;
  layoutPresets: Partial<Record<LayoutPresetSlotId, FurnitureLayoutPreset>>;
  activeLayoutPreset: LayoutPresetSlotId | null;
}

export interface BakerySaveData {
  version: number;
  lastSavedAt: number;
  bakeryName?: string;
  expansionLevel?: number;
  patioLeftUnlocked?: boolean;
  patioRightUnlocked?: boolean;
  parkingUnlocked?: boolean;
  wallColorId?: WallColorId;
  unlockedWallColors?: WallColorId[];
  floorStyleId?: FloorStyleId;
  unlockedFloorStyles?: FloorStyleId[];
  cleanliness?: number;
  isOpen: boolean;
  money: number;
  goldenTickets: number;
  level: number;
  xp: number;
  flourKg: number;
  maxFlourKg: number;
  popularity: number;
  bakeryRating?: number;
  upgrades: Record<UpgradeId, number>;
  unlockedRewards: GoldenRewardId[];
  ownedShopItems?: ShopItemId[];
  storedShopItems?: ShopItemId[];
  storedMovableObjects?: MovableObjectId[];
  cityItemLevels?: Record<string, Partial<Record<MovableObjectId, number>>>;
  cityLayouts?: Record<string, CityPlacementSaveState>;
  placedItems?: Partial<Record<ShopItemId, PlacedItemTransform>>;
  placedObjects?: Partial<Record<MovableObjectId, PlacedItemTransform>>;
  layoutPresets?: Partial<Record<LayoutPresetSlotId, FurnitureLayoutPreset>>;
  activeLayoutPreset?: LayoutPresetSlotId | null;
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
  seenUnlockedCountries?: string[];
  cityMastered?: boolean;
  dailyBaseStats: {
    breadSold: number;
    batchesBaked: number;
    flourBought: number;
    vipServed: number;
  };
  dailyFeaturedProductId?: ProductId;
  vipSpawnTimer?: number;
  activeTakeawayOrder?: TakeawayComboOrder | null;
  takeawaySpawnTimer?: number;
  cateringOrder?: CateringOrder | null;
  hiredStaff?: HiredStaffMember[];
  securityUpgrades?: Partial<Record<SecurityUpgradeId, number>>;
  clockSeconds?: number;
  dayNumber?: number;
  // Expansión v1.1: Skins, clima dinámico, recetas secretas, Migas de Oro y métricas de ranking
  activeSkinId?: BakerySkinId;
  unlockedSkins?: BakerySkinId[];
  unlockedSecretRecipes?: SecretRecipeId[];
  goldenCrumbs?: number;
  prestigeResetCount?: number;
  perfectBakesCount?: number;
  nightsSurvived?: number;
  thievesFoiled?: number;
  nightsSecured?: number;
  lifetimeRevenueAllCycles?: number;
  // Expansión v1.2: Panaderos principales, Racha de Servicio y Horneo Perfecto x3
  principalBakers?: Record<PrincipalBakerId, PrincipalBakerProfile>;
  serviceStreak?: number;
  perfectFreshCharges?: number;
  perfectFreshProductId?: ProductId | null;
  promoterSkinId?: PromoterSkinId;
  unlockedPromoterSkins?: PromoterSkinId[];
  staffEnergy?: number;
  staffLastDayInRed?: boolean;
  extendedShiftEnabled?: boolean;
  dayExtendedShiftPaid?: boolean;
  dayExtendedShiftCost?: number;
}

export type StaffMoraleMood = 'optimal' | 'steady' | 'tired';

export interface VipReviewPayload {
  nonce: number;
  tier: 'frequent' | 'critic';
  reviewerNameEs: string;
  reviewerNameEn: string;
  productId: ProductId;
  tipAmount: number;
  reputationGain: number;
  reviewVariant: number;
}

export type CustomerReviewSentiment = 'great' | 'good' | 'ok' | 'poor';
export type CustomerReviewReason =
  | 'fast_fresh'
  | 'spotless'
  | 'tasty'
  | 'slow_wait'
  | 'no_stock'
  | 'messy';

export interface CustomerReviewPayload {
  nonce: number;
  sentiment: CustomerReviewSentiment;
  reason: CustomerReviewReason;
  customerNameEs: string;
  customerNameEn: string;
  productId: ProductId;
  ratingDelta: number;
  tipAmount: number;
}

export interface UrgentOrderSummary {
  productId: ProductId;
  waitingCount: number;
  stock: number;
  outOfStock: boolean;
  maxWaitPct: number;
  isRegisterWaiting: boolean;
}

export interface NoticeSpec {
  key: string;
  params?: Record<string, string | number>;
}

export interface SimEvent {
  id: string;
  type:
    | 'sale'
    | 'vending_sale'
    | 'bake_done'
    | 'angry'
    | 'upgrade'
    | 'restock'
    | 'tip'
    | 'vip_ticket'
    | 'level_up'
    | 'thief_alert'
    | 'security_reward'
    | 'recipe_unlock'
    | 'achievement'
    | 'clean_sparkle'
    | 'review_bubble';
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
  totalBreadsBaked?: number;
  patioGuestsServed?: number;
  deliveriesCompleted?: number;
  takeawayOrdersCompleted?: number;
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
  duelTier?: 1 | 2 | 3 | 4 | 5 | 6;
  tierNameEs?: string;
  tierNameEn?: string;
  tierObjectiveEs?: string;
  tierObjectiveEn?: string;
  isCityFinale?: boolean;
  avatarPalette: {
    coatColor: string;
    apronColor: string;
    scarfColor: string;
    skinColor: string;
    hairColor: string;
  };
}

export interface BakerySnapshot {
  bakeryName: string;
  expansionLevel: number;
  maxExpansionLevel: number;
  patioLeftUnlocked: boolean;
  patioRightUnlocked: boolean;
  parkingUnlocked: boolean;
  activeDeliveryCount: number;
  wallColorId: WallColorId;
  unlockedWallColors: WallColorId[];
  floorStyleId: FloorStyleId;
  unlockedFloorStyles: FloorStyleId[];
  cleanliness: number; // 0..100
  cleanlinessDecayPerSec: number;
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
  unlockedCountries: string[];
  unseenUnlockedCountries: string[];
  prestigeBonusPct: number;
  canRelocateCity: boolean;
  cityMastered: boolean;
  flourKg: number;
  maxFlourKg: number;
  popularity: number; // 0..100
  bakeryRating: number; // 1.0..5.0
  ovenLevel: number;
  maxOvenSlots: number;
  displayLevel: number;
  maxStockPerProduct: number;
  upgrades: Record<UpgradeId, number>;
  unlockedRewards: GoldenRewardId[];
  ownedShopItems: ShopItemId[];
  storedShopItems: ShopItemId[];
  storedMovableObjects: MovableObjectId[];
  cityItemLevels: Record<string, Partial<Record<MovableObjectId, number>>>;
  placedItems: Partial<Record<ShopItemId, PlacedItemTransform>>;
  placedObjects: Partial<Record<MovableObjectId, PlacedItemTransform>>;
  layoutPresets: Partial<Record<LayoutPresetSlotId, FurnitureLayoutPreset>>;
  activeLayoutPreset: LayoutPresetSlotId | null;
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
  comboStreak: number;
  comboMultiplier: number;
  rushHourActive: boolean;
  rushHourRemaining: number;
  rushHourDuration: number;
  rushHourNonce: number;
  sessionMissions: SessionMissionItem[];
  dailyFeaturedProductId: ProductId;
  activeTakeawayOrder: TakeawayComboOrder | null;
  cateringOrder: CateringOrder | null;
  lastVipReview: VipReviewPayload | null;
  vipReviewNonce: number;
  lastCustomerReview: CustomerReviewPayload | null;
  customerReviewNonce: number;
  urgentOrders: UrgentOrderSummary[];
  urgentProductCounts: Partial<Record<ProductId, number>>;
  lastNotice: string | null;
  lastNoticeSpec: NoticeSpec | null;
  clockTimeStr: string;
  inGameHour: number;
  timeOfDay: 'morning' | 'afternoon' | 'night' | 'madrugada';
  dayNumber: number;
  dailyRentCost: number;
  lastDaySummary: EndOfDaySummary | null;
  lastDaySummaryNonce: number;
  hiredStaff: HiredStaffMember[];
  securityUpgrades: Record<SecurityUpgradeId, number>;
  activeThief: ThiefEntity | null;
  waitingCounterCount: number;
  waitingTableServiceCount: number;
  hasBakerStaff: boolean;
  hasCashierStaff: boolean;
  hasBaristaStaff: boolean;
  hasServerStaff: boolean;
  hasCleanerStaff: boolean;
  hasPromoterStaff: boolean;
  hasGuardStaff: boolean;
  promoterSkinId: PromoterSkinId;
  unlockedPromoterSkins: PromoterSkinId[];
  // Expansión v1.1
  activeSkinId: BakerySkinId;
  unlockedSkins: BakerySkinId[];
  weatherId: DynamicWeatherId;
  weatherRemainingSeconds: number;
  weatherDurationSeconds: number;
  unlockedSecretRecipes: SecretRecipeId[];
  secretRecipeBonusPct: number;
  goldenCrumbs: number;
  goldenCrumbsBonusPct: number;
  prestigeResetCount: number;
  earnableGoldenCrumbs: number;
  perfectBakesCount: number;
  perfectBakeOpportunity: PerfectBakeOpportunity | null;
  nightsSurvived: number;
  lifetimeRevenueAllCycles: number;
  // Expansión v1.2: Panaderos principales, Crítico VIP, Súper Panadería Central, Racha y x3
  principalBakers: Record<PrincipalBakerId, PrincipalBakerProfile>;
  activeVipCritic: VipCriticOrder | null;
  pendingVipChest: VipRewardChestPayload | null;
  superBakeryUnlocked: boolean;
  activeExportOrder: GlobalExportOrder | null;
  serviceStreak: number;
  serviceStreakTipMult: number;
  perfectFreshCharges: number;
  perfectFreshProductId: ProductId | null;
  thievesFoiled: number;
  nightsSecured: number;
  staffVisualState: Pick<
    StaffVisualState,
    | 'bakerTask'
    | 'cashierTask'
    | 'baristaTask'
    | 'serverTask'
    | 'cleanerTask'
    | 'promoterTask'
    | 'promoterSkinId'
    | 'guardTask'
    | 'guardOnDuty'
  >;
  // Energía y Ánimo del Personal + Turno Extendido
  staffEnergy: number;
  staffMood: StaffMoraleMood;
  staffSpeedMultiplier: number;
  staffMoraleBoostSeconds: number;
  staffLastDayInRed: boolean;
  staffBreakCost: number;
  extendedShiftEnabled: boolean;
  extendedShiftActiveNow: boolean;
  extendedShiftDailyCost: number;
}

export interface StaffWageBreakdownItem {
  role: StaffRole;
  labelEs: string;
  labelEn: string;
  count: number;
  wage: number;
}

export interface EndOfDaySummary {
  dayNumber: number;
  grossSales: number;
  bakerySales: number;
  cafeSales: number;
  vendingSales?: number;
  staffWages: number;
  staffWageBreakdown: StaffWageBreakdownItem[];
  staffActiveCount?: number;
  dailyRent: number;
  electricCost?: number;
  waterCost?: number;
  permitsCost?: number;
  totalOperatingExpenses?: number;
  theftLosses: number;
  ingredientCosts: number;
  netProfit: number;
  totalCashInBox?: number;
  expansionLevel?: number;
  unitsSold?: number;
  tipsEarned?: number;
  dailyMissionsCompleted?: number;
  dailyMissionsTotal?: number;
  thievesFoiled?: number;
  securityBonus?: number;
  nightSecured?: boolean;
  extendedShiftCost?: number;
  staffMoraleMood?: StaffMoraleMood;
  customerComments?: string[];
  customerCommentsEn?: string[];
}

export type StaffRole =
  | 'waiter'
  | 'baker'
  | 'barista'
  | 'server'
  | 'cleaner'
  | 'promoter'
  | 'operator'
  | 'guard';

export interface HiredStaffMember {
  id: string;
  name: string;
  role: StaffRole;
  level: number;
  hiredCost: number;
  upkeepCost: number;
  traitName: string;
  bonusPercent: number;
}

export type SecurityUpgradeId = 'alarm' | 'cameras' | 'reinforced_locks' | 'guard';

export interface ThiefEntity {
  id: string;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  remainingTime: number;
  duration: number;
  stolenItemName?: string;
  state: 'entering' | 'stealing' | 'escaping' | 'caught' | 'fled';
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
    fairPrice: 4.0,
    minPrice: 2.5,
    maxPrice: 8.0,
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
    fairPrice: 5.5,
    minPrice: 3.0,
    maxPrice: 10.5,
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
    fairPrice: 8.5,
    minPrice: 4.5,
    maxPrice: 15.5,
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
    fairPrice: 9.5,
    minPrice: 5.5,
    maxPrice: 17.5,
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
    baseBakeTime: 10.0,
    fairPrice: 13.5,
    minPrice: 7.5,
    maxPrice: 24.0,
    priceStep: 1.0,
    colorHex: '#c94c4c',
    unlockedByDefault: false,
    unlockLevel: 5,
  },
  canela: {
    id: 'canela',
    name: 'Rol de Canela',
    shortName: 'Canela',
    flourCost: 5,
    batchSize: 4,
    baseBakeTime: 8.8,
    fairPrice: 14.0,
    minPrice: 8.0,
    maxPrice: 25.0,
    priceStep: 0.5,
    colorHex: '#b86832',
    unlockedByDefault: false,
    unlockLevel: 4,
  },
  cafe_espresso: {
    id: 'cafe_espresso',
    name: 'Café Espresso',
    shortName: 'Espresso',
    flourCost: 1,
    batchSize: 6,
    baseBakeTime: 3.0,
    fairPrice: 6.0,
    minPrice: 3.5,
    maxPrice: 12.0,
    priceStep: 0.5,
    colorHex: '#4a2e18',
    unlockedByDefault: false,
    unlockLevel: 2,
    isBeverage: true,
    researchCost: 150,
    requiredMachineId: 'machEspressoBarista',
  },
  cappuccino: {
    id: 'cappuccino',
    name: 'Cappuccino Crema',
    shortName: 'Cappuccino',
    flourCost: 2,
    batchSize: 5,
    baseBakeTime: 4.2,
    fairPrice: 9.5,
    minPrice: 5.0,
    maxPrice: 18.0,
    priceStep: 0.5,
    colorHex: '#c49a6c',
    unlockedByDefault: false,
    unlockLevel: 2,
    isBeverage: true,
    researchCost: 280,
    requiredMachineId: 'machEspressoBarista',
  },
  matcha_latte: {
    id: 'matcha_latte',
    name: 'Matcha Latte',
    shortName: 'Matcha',
    flourCost: 2,
    batchSize: 4,
    baseBakeTime: 5.0,
    fairPrice: 12.5,
    minPrice: 7.0,
    maxPrice: 22.0,
    priceStep: 0.5,
    colorHex: '#739e55',
    unlockedByDefault: false,
    unlockLevel: 5,
    isBeverage: true,
    researchCost: 450,
    requiredMachineId: 'machEspressoBarista',
  },
  pan_chocolate: {
    id: 'pan_chocolate',
    name: 'Pan de Chocolate',
    shortName: 'Chocolatín',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.0,
    fairPrice: 11.0,
    minPrice: 6.0,
    maxPrice: 20.0,
    priceStep: 0.5,
    colorHex: '#61381a',
    unlockedByDefault: false,
    unlockLevel: 5,
    isBeverage: false,
    researchCost: 320,
    requiredMachineId: 'machCocoaRoaster',
  },
  pretzel_artesanal: {
    id: 'pretzel_artesanal',
    name: 'Pretzel Salado',
    shortName: 'Pretzel',
    flourCost: 3,
    batchSize: 5,
    baseBakeTime: 5.5,
    fairPrice: 10.5,
    minPrice: 5.5,
    maxPrice: 19.0,
    priceStep: 0.5,
    colorHex: '#b87333',
    unlockedByDefault: false,
    unlockLevel: 6,
    isBeverage: false,
    researchCost: 380,
  },
  // --- 20 Recetas Emblemáticas de Alto Margen por País (ordenadas por ruta mundial) ---
  recipe_mx: {
    id: 'recipe_mx',
    name: 'Concha de Vainilla',
    shortName: 'Concha',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.5,
    fairPrice: 12.0,
    minPrice: 7.0,
    maxPrice: 22.0,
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
    fairPrice: 13.5,
    minPrice: 7.5,
    maxPrice: 24.0,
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
    fairPrice: 15.0,
    minPrice: 8.5,
    maxPrice: 27.0,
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
    fairPrice: 16.5,
    minPrice: 9.5,
    maxPrice: 29.0,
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
    fairPrice: 16.0,
    minPrice: 9.0,
    maxPrice: 28.0,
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
    fairPrice: 16.5,
    minPrice: 9.5,
    maxPrice: 29.0,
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
    fairPrice: 14.5,
    minPrice: 8.5,
    maxPrice: 26.0,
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
    fairPrice: 18.0,
    minPrice: 10.5,
    maxPrice: 32.0,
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
    fairPrice: 17.5,
    minPrice: 10.0,
    maxPrice: 31.0,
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
    fairPrice: 18.5,
    minPrice: 10.5,
    maxPrice: 33.0,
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
    fairPrice: 17.5,
    minPrice: 10.0,
    maxPrice: 31.0,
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
    fairPrice: 19.5,
    minPrice: 11.0,
    maxPrice: 35.0,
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
    fairPrice: 19.0,
    minPrice: 11.0,
    maxPrice: 34.0,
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
    fairPrice: 21.0,
    minPrice: 12.0,
    maxPrice: 38.0,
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
    fairPrice: 19.0,
    minPrice: 11.0,
    maxPrice: 34.0,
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
    fairPrice: 21.5,
    minPrice: 12.0,
    maxPrice: 38.0,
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
    fairPrice: 20.5,
    minPrice: 11.5,
    maxPrice: 36.0,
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
    fairPrice: 21.5,
    minPrice: 12.0,
    maxPrice: 38.0,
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
    fairPrice: 22.0,
    minPrice: 12.5,
    maxPrice: 39.0,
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
    fairPrice: 23.5,
    minPrice: 13.5,
    maxPrice: 42.0,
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
    description: 'Hornea +5.6% más rápido por nivel y añade ranura extra en Niv. 3 y 5.',
    maxLevel: 5,
    costs: [210, 380, 680, 1180],
    category: 'equipment',
    requiredLevel: 1,
  },
  {
    id: 'displayCapacity',
    name: 'Vitrinas Panorámicas',
    description: 'Amplía la vitrina +8 uds por nivel y +5 kg de harina.',
    maxLevel: 5,
    costs: [175, 320, 560, 960],
    category: 'equipment',
    requiredLevel: 1,
  },
  {
    id: 'bakerAssistant',
    name: 'Maestro Panadero',
    description: 'Empleado 3D que hornea y repone vitrinas con ritmo progresivo (+6.4%/niv.).',
    maxLevel: 3,
    costs: [420, 740, 1280],
    category: 'staff',
    requiredLevel: 3,
  },
  {
    id: 'cashierBot',
    name: 'Asistente PanBot',
    description: 'Acelera el cobro en caja +14.4% por nivel y mejora eficiencia.',
    maxLevel: 3,
    costs: [360, 640, 1100],
    category: 'staff',
    requiredLevel: 3,
  },
  {
    id: 'autoRestock',
    name: 'Suministro Automático',
    description: 'Compra harina al agotarse y activa auto-horneado por receta.',
    maxLevel: 1,
    costs: [350],
    category: 'automation',
    requiredLevel: 3,
  },
  {
    id: 'tartaRecipe',
    name: 'Recetario Gourmet',
    description: 'Desbloquea la Tarta de Frutas de alto margen en vitrina.',
    maxLevel: 1,
    costs: [310],
    category: 'equipment',
    requiredLevel: 5,
  },
  {
    id: 'cafeSeating',
    name: 'Terraza y Mesas Café',
    description: 'Suma +1.2s de paciencia y +$0.44 de propina base en mesa por nivel.',
    maxLevel: 3,
    costs: [210, 390],
    category: 'equipment',
    requiredLevel: 2,
  },
  {
    id: 'sanitationCare',
    name: 'Higiene y Mantenimiento',
    description: 'Reduce 12.8% el ensuciado del local por nivel y aporta +2.4% propinas.',
    maxLevel: 5,
    costs: [95, 195, 340, 560, 880],
    category: 'equipment',
    requiredLevel: 1,
  },
];

export const SHOP_ITEMS_CATALOG: ShopItemConfig[] = [
  // Objetos útiles y mobiliario funcional (ordenados por utilidad y nivel, precios únicos)
  {
    id: 'objCafeTable',
    category: 'tool',
    name: 'Mesa de Café',
    description: 'Mesa clásica de café con silla y florero para clientes del salón: +2 pts Paciencia.',
    costMoney: 140,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '+2 pts Paciencia',
    bonusBadgeEn: '+2 Patience pts',
  },
  {
    id: 'objPaddedChair',
    category: 'tool',
    name: 'Silla Acolchada Artesanal',
    description: 'Asiento cómodo de roble y tela: +0.4s de paciencia para los clientes.',
    costMoney: 130,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Asiento · +0.4s Paciencia',
    bonusBadgeEn: '🪑 Seat · +0.4s Patience',
  },
  {
    id: 'objWroughtIronChair',
    category: 'tool',
    name: 'Silla de Hierro Forjado',
    description: 'Silla bistró con cojín crema para salón o terraza: +0.5s paciencia y +2% propina.',
    costMoney: 145,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Asiento · +0.5s Paciencia · +2% Propina',
    bonusBadgeEn: '🪑 Seat · +0.5s Patience · +2% Tips',
  },
  {
    id: 'objOakBistroTable',
    category: 'tool',
    name: 'Mesa Bistró de Roble',
    description: 'Mesa clásica de madera para disfrutar pan caliente: +0.4s paciencia y +2% propina.',
    costMoney: 165,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Mesa 2 Asientos · +0.4s Paciencia · +2% Propina',
    bonusBadgeEn: '🪑 2-Seat Table · +0.4s Patience · +2% Tips',
  },
  {
    id: 'objCopperBarStool',
    category: 'tool',
    name: 'Taburete Alto de Cobre',
    description: 'Asiento compacto de barra: suma +3% en propinas de clientes rápidos.',
    costMoney: 205,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Taburete · +3% Propinas',
    bonusBadgeEn: '🪑 Stool · +3% Tips',
  },
  {
    id: 'objVelvetBarStool',
    category: 'tool',
    name: 'Taburete de Barra Nogal',
    description: 'Taburete alto tapizado con aro de latón: +4% propinas y +0.4s paciencia.',
    costMoney: 230,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Taburete · +4% Propina · +0.4s Paciencia',
    bonusBadgeEn: '🪑 Stool · +4% Tips · +0.4s Patience',
  },
  {
    id: 'objRoundCafeTable',
    category: 'tool',
    name: 'Mesa Redonda Café',
    description: 'Velador parisino de mármol: +0.5s de paciencia y +2% popularidad.',
    costMoney: 250,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Mesa 2 Asientos · +0.5s Paciencia · +2% Pop.',
    bonusBadgeEn: '🪑 2-Seat Table · +0.5s Patience · +2% Pop.',
  },
  {
    id: 'objTuftedBench',
    category: 'tool',
    name: 'Banco Tapizado de Espera',
    description: 'Banco acolchado para esperar o degustar: +0.8s de paciencia en clientes.',
    costMoney: 300,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Banca 2 Asientos · +0.8s Paciencia',
    bonusBadgeEn: '🪑 2-Seat Bench · +0.8s Patience',
  },
  {
    id: 'objRusticWoodenTable',
    category: 'tool',
    name: 'Mesa Rústica de Madera',
    description: 'Mesa robusta de obrador con bancos laterales: +0.7s paciencia y +3% propina.',
    costMoney: 330,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Mesa 2 Asientos · +0.7s Paciencia · +3% Propina',
    bonusBadgeEn: '🪑 2-Seat Table · +0.7s Patience · +3% Tips',
  },
  {
    id: 'objTrayOrganizer',
    category: 'tool',
    name: 'Organizador de Bandejas',
    description: 'Mueble con bandejas listas para hornear: +3% velocidad de horneado.',
    costMoney: 355,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+3% Velocidad de Horneado',
    bonusBadgeEn: '+3% Baking Speed',
  },
  {
    id: 'objSpiceCrateRack',
    category: 'tool',
    name: 'Cajas de Especias y Canela',
    description: 'Estante organizador aromático: +3% valor en todas las ventas.',
    costMoney: 415,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+3% Valor de Venta',
    bonusBadgeEn: '+3% Sale Value',
  },
  {
    id: 'objCornerBench',
    category: 'tool',
    name: 'Banca Esquinera de Roble',
    description: 'Asiento esquinero acolchado para interior o patio: +1.0s paciencia y +0.08⭐.',
    costMoney: 445,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Banca 2 Asientos · +1.0s Paciencia · +0.08⭐',
    bonusBadgeEn: '🪑 2-Seat Bench · +1.0s Patience · +0.08⭐',
  },
  {
    id: 'toolPrecisionScale',
    category: 'tool',
    name: 'Báscula de Precisión',
    description: 'Porciones exactas sin merma: +5% valor en todas las ventas.',
    costMoney: 480,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+5% Valor de Venta',
    bonusBadgeEn: '+5% Sale Value',
  },
  {
    id: 'toolThermalPeels',
    category: 'tool',
    name: 'Palas Térmicas de Cedro',
    description: 'Carga y descarga ágil en el horno: +6% velocidad de horneado.',
    costMoney: 550,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+6% Velocidad de Horneado',
    bonusBadgeEn: '+6% Baking Speed',
  },
  {
    id: 'toolFlourSieve',
    category: 'tool',
    name: 'Tamizador de Latón',
    description: 'Aprovecha cada grano: +6 kg extra por saco de harina y +15 kg almacén.',
    costMoney: 625,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+6 kg/Saco · +15 kg Almacén',
    bonusBadgeEn: '+6 kg/Sack · +15 kg Storage',
  },
  {
    id: 'objCushionedBooth',
    category: 'tool',
    name: 'Cabina Acolchada Bistró',
    description: 'Cabina doble tapizada de lujo con mesa: +1.2s paciencia, +5% propina y +0.10⭐.',
    costMoney: 660,
    requiredLevel: 2,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Cabina 2 Asientos · +1.2s Paciencia · +5% Propina',
    bonusBadgeEn: '🪑 2-Seat Booth · +1.2s Patience · +5% Tips',
  },
  {
    id: 'objCutleryCondimentBar',
    category: 'tool',
    name: 'Mueble de Servilletas y Azúcar',
    description: 'Estación de apoyo para clientes: +4% en propinas de mesa.',
    costMoney: 700,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Propinas en Mesa',
    bonusBadgeEn: '+4% Table Tips',
  },
  {
    id: 'objTastingBar',
    category: 'tool',
    name: 'Barra de Degustación',
    description: 'Barra alta para probar piezas recién salidas: +3% valor en ventas.',
    costMoney: 780,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3% Valor de Venta',
    bonusBadgeEn: '+3% Sale Value',
  },
  {
    id: 'objMenuStandPodium',
    category: 'tool',
    name: 'Atril de Carta Artesanal',
    description: 'Presenta los precios del día con orden: +4% popularidad y +2% flujo.',
    costMoney: 860,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+2% Flujo · +4% Popularidad',
    bonusBadgeEn: '+2% Traffic · +4% Popularity',
  },
  {
    id: 'objWickerBreadShelf',
    category: 'tool',
    name: 'Estante de Pan con Cestas',
    description: 'Anaquel amplio para exhibir hogazas: +3% flujo de clientes.',
    costMoney: 950,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3% Flujo de Clientes',
    bonusBadgeEn: '+3% Foot Traffic',
  },
  {
    id: 'objFlourBinCart',
    category: 'tool',
    name: 'Carro Tolva de Harina',
    description: 'Contenedor móvil rodante: suma +10 kg extra de almacenamiento de harina.',
    costMoney: 1040,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+10 kg Almacén de Harina',
    bonusBadgeEn: '+10 kg Flour Storage',
  },
  {
    id: 'toolArtisanMolds',
    category: 'tool',
    name: 'Moldes Artesanales de Cobre',
    description: 'Acabado de boutique: +5% tolerancia de precio y +1 pan extra en lotes grandes.',
    costMoney: 1140,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+5% Tolerancia Precio · +1 Pan/Lote',
    bonusBadgeEn: '+5% Price Tolerance · +1 Loaf/Batch',
  },
  {
    id: 'objPastryDisplayIsland',
    category: 'tool',
    name: 'Isla Central de Pastelería',
    description: 'Isla panorámica de mármol y campanas de cristal: +2 capacidad vitrina y +4% flujo.',
    costMoney: 1190,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+2 Cap. Vitrina · +4% Flujo',
    bonusBadgeEn: '+2 Display Cap. · +4% Traffic',
  },
  {
    id: 'objGlassPastryCase',
    category: 'tool',
    name: 'Vitrina Exhibidora de Cristal',
    description: 'Vitrina extra para repostería fina: +1 unidad de capacidad por producto.',
    costMoney: 1260,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+1 Cap. Vitrina por Receta',
    bonusBadgeEn: '+1 Display Cap. per Recipe',
  },
  {
    id: 'objPackagingStation',
    category: 'tool',
    name: 'Mostrador de Empaque',
    description: 'Mesa con cajas, cintas y bolsas listas: +4% velocidad de cobro.',
    costMoney: 1390,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Velocidad de Cobro',
    bonusBadgeEn: '+4% Checkout Speed',
  },
  {
    id: 'objBoutiqueCheckoutDesk',
    category: 'tool',
    name: 'Mostrador Boutique de Caja',
    description: 'Mueble elegante de cobro adicional: +5% valor de venta y +3% propinas.',
    costMoney: 1560,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+5% Valor Venta · +3% Propinas',
    bonusBadgeEn: '+5% Sale Value · +3% Tips',
  },

  // Adornos 3D (ordenados por impacto visual/bono y nivel, precios únicos)
  {
    id: 'ornTerracottaOlivePot',
    category: 'ornament',
    name: 'Olivo en Maceta Terracota',
    description: 'Planta mediterránea en barro cocido que aporta +2% popularidad.',
    costMoney: 150,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+2% Popularidad · +0.06⭐',
    bonusBadgeEn: '+2% Popularity · +0.06⭐',
  },
  {
    id: 'ornWovenBreadBaskets',
    category: 'ornament',
    name: 'Canastas Trenzadas de Mimbre',
    description: 'Arreglo decorativo con espigas y cestas: +2% flujo de clientes.',
    costMoney: 185,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+2% Flujo de Clientes',
    bonusBadgeEn: '+2% Foot Traffic',
  },
  {
    id: 'ornLavenderPlanterBox',
    category: 'ornament',
    name: 'Jardinera de Lavanda',
    description: 'Aroma relajante de flores moradas: +0.6s de paciencia en clientes.',
    costMoney: 225,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+0.6s Paciencia de Clientes',
    bonusBadgeEn: '+0.6s Customer Patience',
  },
  {
    id: 'ornVintagePendulumClock',
    category: 'ornament',
    name: 'Reloj de Pared Vintage',
    description: 'Reloj regulador clásico con esfera dorada y péndulo: +0.7s paciencia y +0.06⭐.',
    costMoney: 245,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+0.7s Paciencia · +0.06⭐',
    bonusBadgeEn: '+0.7s Patience · +0.06⭐',
  },
  {
    id: 'ornBrassTableLamp',
    category: 'ornament',
    name: 'Lámpara de Mesa en Latón',
    description: 'Luz cálida de velador sobre pedestal: +3% propinas en mesa.',
    costMoney: 270,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+3% Propinas en Mesa',
    bonusBadgeEn: '+3% Table Tips',
  },
  {
    id: 'ornArtisanPaintingFrame',
    category: 'ornament',
    name: 'Caballete con Cuadro Panadero',
    description: 'Pintura artística de espigas y trigo: +3% en propinas.',
    costMoney: 320,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+3% Propinas en Mesa',
    bonusBadgeEn: '+3% Table Tips',
  },
  {
    id: 'ornFramedPastryArt',
    category: 'ornament',
    name: 'Cuadro de Repostería Fina',
    description: 'Tríptico ilustrado de croissants y tartas en marco dorado: +4% propinas y +0.06⭐.',
    costMoney: 350,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+4% Propinas · +0.06⭐',
    bonusBadgeEn: '+4% Tips · +0.06⭐',
  },
  {
    id: 'ornMiniGarlandStand',
    category: 'ornament',
    name: 'Poste con Guirnalda Cálida',
    description: 'Guirnalda luminosa interior que suma +3% popularidad.',
    costMoney: 375,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+3% Popularidad · +0.06⭐',
    bonusBadgeEn: '+3% Popularity · +0.06⭐',
  },
  {
    id: 'ornVintageWallClock',
    category: 'ornament',
    name: 'Reloj Retro de Pie',
    description: 'Reloj clásico de estación en latón: +0.6s de paciencia para visitantes.',
    costMoney: 430,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+0.6s Paciencia de Clientes',
    bonusBadgeEn: '+0.6s Customer Patience',
  },
  {
    id: 'ornamentBunting',
    category: 'ornament',
    name: 'Guirnaldas Festivas',
    description: 'Adorno 3D festivo que aporta +4% popularidad y +5% propinas.',
    costMoney: 495,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+5% Propinas · +4% Popularidad',
    bonusBadgeEn: '+5% Tips · +4% Popularity',
  },
  {
    id: 'ornWoodenBakerySign',
    category: 'ornament',
    name: 'Letrero Tallado de Panadería',
    description: 'Rótulo artesanal en madera noble con emblema dorado: +5% flujo y +0.07⭐.',
    costMoney: 525,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+5% Flujo Clientes · +0.07⭐',
    bonusBadgeEn: '+5% Foot Traffic · +0.07⭐',
  },
  {
    id: 'ornamentChalkEasel',
    category: 'ornament',
    name: 'Pizarra Caballete Exterior',
    description: 'Menú artesanal 3D que aumenta +6% el flujo de clientes.',
    costMoney: 565,
    requiredLevel: 1,
    has3DModel: true,
    bonusBadgeEs: '+6% Flujo de Clientes',
    bonusBadgeEn: '+6% Foot Traffic',
  },
  {
    id: 'ornGoldenWheatSheaf',
    category: 'ornament',
    name: 'Haz de Trigo Dorado',
    description: 'Decoración tradicional de cosecha en jarrón: +3% popularidad.',
    costMoney: 635,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3% Popularidad · +0.06⭐',
    bonusBadgeEn: '+3% Popularity · +0.06⭐',
  },
  {
    id: 'ornAromaticFlowerPlanter',
    category: 'ornament',
    name: 'Jardinera Floral Aromática',
    description: 'Macetero escalonado de cedro con jazmín y flores frescas: +0.9s paciencia y +0.08⭐.',
    costMoney: 670,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+0.9s Paciencia · +0.08⭐',
    bonusBadgeEn: '+0.9s Patience · +0.08⭐',
  },
  {
    id: 'ornHangingHerbRack',
    category: 'ornament',
    name: 'Arco de Hierbas Aromáticas',
    description: 'Ramilletes de romero y laurel secos: +2% tolerancia de precio.',
    costMoney: 710,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+2% Tolerancia de Precio',
    bonusBadgeEn: '+2% Price Tolerance',
  },
  {
    id: 'ornCeramicCookieJars',
    category: 'ornament',
    name: 'Pedestal con Frascos Dulces',
    description: 'Tarros de cristal y cerámica con galletas: +4% propinas en mesa.',
    costMoney: 790,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Propinas en Mesa',
    bonusBadgeEn: '+4% Table Tips',
  },
  {
    id: 'ornWarmPendantLamp',
    category: 'ornament',
    name: 'Lámpara Colgante Cálida',
    description: 'Luminaria suspendida de latón y cristal ámbar: +6% propinas y +0.09⭐.',
    costMoney: 835,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+6% Propinas · +0.09⭐',
    bonusBadgeEn: '+6% Tips · +0.09⭐',
  },
  {
    id: 'ornRoseVasePedestal',
    category: 'ornament',
    name: 'Florero de Rosas en Pedestal',
    description: 'Ramo fresco sobre columna de mármol: +3% probabilidad de clientes VIP.',
    costMoney: 875,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3% Llegada de VIPs',
    bonusBadgeEn: '+3% VIP Arrival Chance',
  },
  {
    id: 'ornNeonCroissantSign',
    category: 'ornament',
    name: 'Letrero Luminoso Croissant',
    description: 'Insignia brillante de neón cálido: +5% flujo de clientes.',
    costMoney: 965,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+5% Flujo de Clientes',
    bonusBadgeEn: '+5% Foot Traffic',
  },
  {
    id: 'ornMenuChalkboard',
    category: 'ornament',
    name: 'Pizarra de Especialidades',
    description: 'Doble pizarra gourmet con recetas del día: +6% flujo y +3% valor en ventas.',
    costMoney: 1015,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+6% Flujo · +3% Valor Venta',
    bonusBadgeEn: '+6% Traffic · +3% Sale Value',
  },
  {
    id: 'ornamentDeluxePlanters',
    category: 'ornament',
    name: 'Jardineras Florales de Lujo',
    description: 'Macetas 3D de entrada: +5% popularidad y +1.5s de paciencia.',
    costMoney: 1070,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+1.5s Paciencia · +5% Pop.',
    bonusBadgeEn: '+1.5s Patience · +5% Pop.',
  },
  {
    id: 'ornParisianStreetLamp',
    category: 'ornament',
    name: 'Farolillo Bistró Clásico',
    description: 'Farol ornamental doble de hierro y oro: +4% probabilidad VIP.',
    costMoney: 1190,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+4% Llegada de VIPs',
    bonusBadgeEn: '+4% VIP Arrival Chance',
  },
  {
    id: 'ornChocolateFountain',
    category: 'ornament',
    name: 'Fuente Decorativa de Cacao',
    description: 'Cascada de chocolate artesanal: +5% propinas y +3% clientes VIP.',
    costMoney: 1310,
    requiredLevel: 5,
    has3DModel: true,
    bonusBadgeEs: '+5% Propinas · +3% VIPs',
    bonusBadgeEn: '+5% Tips · +3% VIPs',
  },
  {
    id: 'ornamentWallLanterns',
    category: 'ornament',
    name: 'Faroles de Latón Cálido',
    description: 'Iluminación 3D elegante: +8% propinas en mesa y +4% probabilidad VIP.',
    costMoney: 1450,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+8% Propinas · +4% VIPs',
    bonusBadgeEn: '+8% Tips · +4% VIPs',
  },
  {
    id: 'ornMasterTrophyCase',
    category: 'ornament',
    name: 'Vitrina de Trofeos Artesanales',
    description: 'Expositor de galardones culinarios: +5% popularidad y +4% VIP.',
    costMoney: 1640,
    requiredLevel: 4,
    has3DModel: true,
    bonusBadgeEs: '+5% Pop. · +4% VIPs · +0.10⭐',
    bonusBadgeEn: '+5% Pop. · +4% VIPs · +0.10⭐',
  },

  // Maquinaria industrial y equipo 3D (ordenados por impacto productivo y nivel, precios únicos)
  {
    id: 'machVendingSnacks',
    category: 'machine',
    name: 'Máquina Expendedora de Snacks',
    description:
      'Máquina refrigerada 3D de refrescos, papitas y galletas: vende automáticamente snacks, genera ingresos extra y otorga +0.4s de paciencia a los clientes en fila (máx. 2 unidades).',
    costMoney: 940,
    requiredLevel: 2,
    has3DModel: true,
    maxQuantity: 2,
    bonusBadgeEs: '🥤 Snacks & Refrescos · +0.4s Paciencia',
    bonusBadgeEn: '🥤 Drinks & Snacks · +0.4s Patience',
  },
  {
    id: 'machArtisanOven',
    category: 'machine',
    name: 'Horno Artesanal',
    description:
      'Horno de ladrillo y cobre movible libremente: suma +1 lote simultáneo de horneado (máx. 4 según nivel: Nv.1→1, Nv.2→2, Nv.4→3, Nv.6→4).',
    costMoney: 220,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: ARTISAN_OVEN_MAX_QUANTITY,
    bonusBadgeEs: '🔥 +1 Ranura de Horno · Máx. 4',
    bonusBadgeEn: '🔥 +1 Oven Slot · Max 4',
  },
  {
    id: 'machArtisanDisplay',
    category: 'machine',
    name: 'Vitrina Artesanal',
    description:
      'Vitrina de roble, mármol y cristal movible libremente: amplía +8 uds el stock máximo por producto (máx. 4 según nivel).',
    costMoney: 190,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: ARTISAN_DISPLAY_MAX_QUANTITY,
    bonusBadgeEs: '🥐 +8 Stock Máx. · Máx. 4',
    bonusBadgeEn: '🥐 +8 Max Stock · Max 4',
  },
  {
    id: 'machChilledJuiceDispenser',
    category: 'machine',
    name: 'Dispensador de Bebidas Frías',
    description: 'Refresca a los clientes con jugos artesanales: +4% propinas y +0.5s paciencia.',
    costMoney: 590,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Propinas · +0.5s Paciencia',
    bonusBadgeEn: '+4% Tips · +0.5s Patience',
  },
  {
    id: 'machGrainMill',
    category: 'machine',
    name: 'Molino de Grano Fresco',
    description: 'Muele trigo al instante: +4 kg extra por saco y +10 kg capacidad de almacén.',
    costMoney: 680,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4 kg/Saco · +10 kg Almacén',
    bonusBadgeEn: '+4 kg/Sack · +10 kg Storage',
  },
  {
    id: 'machBreadSlicer',
    category: 'machine',
    name: 'Rebanadora Automática de Pan',
    description: 'Corte uniforme y rápido en mostrador: +4% velocidad de atención en caja.',
    costMoney: 770,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Velocidad de Caja',
    bonusBadgeEn: '+4% Checkout Speed',
  },
  {
    id: 'machCreamWhipper',
    category: 'machine',
    name: 'Montadora de Nata y Crema',
    description: 'Rellenos aireados de pastelería: +3% tolerancia de precio.',
    costMoney: 860,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3% Tolerancia de Precio',
    bonusBadgeEn: '+3% Price Tolerance',
  },
  {
    id: 'machPlanetaryBeatMixer',
    category: 'machine',
    name: 'Batidora Planetaria Pro',
    description: 'Bate cremas y masas suaves: +4% velocidad de horneado y +2% valor.',
    costMoney: 960,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+4% Vel. Horno · +2% Valor',
    bonusBadgeEn: '+4% Bake Speed · +2% Value',
  },
  {
    id: 'machGlazeWarmer',
    category: 'machine',
    name: 'Templador de Glaseado y Choco',
    description: 'Baño brillante perfecto en cada pieza: +4% valor de venta.',
    costMoney: 1070,
    requiredLevel: 5,
    has3DModel: true,
    bonusBadgeEs: '+4% Valor de Venta',
    bonusBadgeEn: '+4% Sale Value',
  },
  {
    id: 'machStoneDeckOven',
    category: 'machine',
    name: 'Horno de Piedra Artesanal',
    description: 'Suela refractaria tradicional: +5% velocidad de horneado.',
    costMoney: 1190,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+5% Velocidad de Horneado',
    bonusBadgeEn: '+5% Baking Speed',
  },
  {
    id: 'machEspressoBarista',
    category: 'machine',
    name: 'Máquina de Cafetería / Espresso',
    description:
      'Estación 3D de cafetería en cobre y latón: prepara bebidas de café, eleva el ticket promedio y la satisfacción.',
    costMoney: 680,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+3 pts Propinas · +3 pts Ticket Café',
    bonusBadgeEn: '+3 Tips pts · +3 Cafe Ticket pts',
  },
  {
    id: 'machColdGelatoDisplay',
    category: 'machine',
    name: 'Exhibidor Refrigerado Frío',
    description: 'Mantiene postres y cremas frescos: +1 capacidad por vitrina y +3% valor.',
    costMoney: 1460,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+1 Cap. Vitrina · +3% Valor',
    bonusBadgeEn: '+1 Display Cap. · +3% Value',
  },
  {
    id: 'machineDoughMixer',
    category: 'machine',
    name: 'Amasadora Espiral Industrial',
    description: 'Máquina 3D en cocina: ahorra 1 kg de harina en recetas grandes y acelera +8% al panadero.',
    costMoney: 1620,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '-1 kg Harina · +8% Vel. Panadero',
    bonusBadgeEn: '-1 kg Flour · +8% Baker Speed',
  },
  {
    id: 'machineCoolingRack',
    category: 'machine',
    name: 'Estante de Enfriamiento Rápido',
    description: 'Torre metálica 3D: añade +2 uds de capacidad por vitrina y +4% valor por frescura.',
    costMoney: 1790,
    requiredLevel: 2,
    has3DModel: true,
    bonusBadgeEs: '+2 Cap. Vitrina · +4% Valor',
    bonusBadgeEn: '+2 Display Cap. · +4% Value',
  },
  {
    id: 'machPastryRollerMini',
    category: 'machine',
    name: 'Laminadora Compacta de Mesa',
    description: 'Estira masas finas con precisión: +4% valor y +3% velocidad de horneado.',
    costMoney: 1980,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+4% Valor · +3% Vel. Horno',
    bonusBadgeEn: '+4% Value · +3% Bake Speed',
  },
  {
    id: 'machFermentationProofer',
    category: 'machine',
    name: 'Cámara Fermentadora Controlada',
    description: 'Humedad y calor exactos para levar: +6% velocidad de horneado.',
    costMoney: 2180,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+6% Velocidad de Horneado',
    bonusBadgeEn: '+6% Baking Speed',
  },
  {
    id: 'machCocoaRoaster',
    category: 'machine',
    name: 'Tostadora de Cacao y Café',
    description: 'Tueste artesanal irresistible: desbloquea especialidades de chocolate, +5% VIPs y +3% flujo.',
    costMoney: 2400,
    requiredLevel: 5,
    has3DModel: true,
    bonusBadgeEs: '+5% VIPs · +3% Flujo · Cacao',
    bonusBadgeEn: '+5% VIPs · +3% Traffic · Cocoa',
  },
  {
    id: 'machCupcakeDepositor',
    category: 'machine',
    name: 'Dosificadora de Masa Fina',
    description: 'Porciones idénticas en molde: +5% valor en todas las ventas.',
    costMoney: 2650,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+5% Valor de Venta',
    bonusBadgeEn: '+5% Sale Value',
  },
  {
    id: 'machineDoughSheeter',
    category: 'machine',
    name: 'Laminadora Industrial de Masa',
    description: 'Mesa laminadora 3D: hojaldre uniforme que da +7% valor de venta y +5% velocidad.',
    costMoney: 2920,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+7% Valor · +5% Vel. Horno',
    bonusBadgeEn: '+7% Value · +5% Bake Speed',
  },
  {
    id: 'machineConvectionOven',
    category: 'machine',
    name: 'Horno Industrial de Convección',
    description: 'Unidad 3D de acero: suma +1 ranura de horneado simultáneo y +8% velocidad.',
    costMoney: 3220,
    requiredLevel: 3,
    has3DModel: true,
    bonusBadgeEs: '+1 Ranura Horno · +8% Vel.',
    bonusBadgeEn: '+1 Oven Slot · +8% Speed',
  },
  {
    id: 'machSteamRotaryOven',
    category: 'machine',
    name: 'Horno Rotativo a Vapor',
    description: 'Cocción envolvente con corteza dorada: +8% velocidad de horneado.',
    costMoney: 3550,
    requiredLevel: 4,
    has3DModel: true,
    bonusBadgeEs: '+8% Velocidad de Horneado',
    bonusBadgeEn: '+8% Baking Speed',
  },
  {
    id: 'machColdBlastChiller',
    category: 'machine',
    name: 'Abatidor Rápido de Frescura',
    description: 'Conservación ultra rápida de repostería: +1 capacidad vitrina y +5% valor.',
    costMoney: 3920,
    requiredLevel: 4,
    has3DModel: true,
    bonusBadgeEs: '+1 Cap. Vitrina · +5% Valor',
    bonusBadgeEn: '+1 Display Cap. · +5% Value',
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
    rewardMoney: 120,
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
    rewardMoney: 160,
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
    rewardMoney: 210,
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
    rewardMoney: 320,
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
    rewardMoney: 450,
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
    rewardMoney: 720,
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
    rewardMoney: 180,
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
    rewardMoney: 240,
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
    rewardMoney: 310,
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
    rewardMoney: 380,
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
    rewardMoney: 490,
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
    rewardMoney: 760,
    rewardXp: 24,
    rewardTickets: 0,
  },
];

export const ACHIEVEMENTS_CATALOG: Omit<AchievementItem, 'progress' | 'claimed'>[] = [
  {
    id: 'ach_bake_100',
    title: 'Maestro del Horno',
    description: 'Hornea 100 panes en total.',
    metric: 'breadsBaked',
    target: 100,
    rewardMoney: 380,
    rewardXp: 16,
    rewardTickets: 0,
  },
  {
    id: 'ach_patio_50',
    title: 'Anfitrión de Terraza',
    description: 'Atiende a 50 clientes sentados en el patio o mesas.',
    metric: 'patioGuestsServed',
    target: 50,
    rewardMoney: 520,
    rewardXp: 22,
    rewardTickets: 0,
  },
  {
    id: 'ach_deliveries_20',
    title: 'Ruta de Reparto',
    description: 'Completa 20 entregas con repartidores.',
    metric: 'deliveriesCompleted',
    target: 20,
    rewardMoney: 490,
    rewardXp: 20,
    rewardTickets: 0,
  },
  {
    id: 'ach_cities_3',
    title: 'Sabor Sin Fronteras',
    description: 'Desbloquea 3 ciudades en el mapa mundial.',
    metric: 'citiesUnlocked',
    target: 3,
    rewardMoney: 580,
    rewardXp: 24,
    rewardTickets: 0,
  },
  {
    id: 'ach_sell_25',
    title: 'Panadero Prometedor',
    description: 'Vende 25 panes en total.',
    metric: 'breadSold',
    target: 25,
    rewardMoney: 160,
    rewardXp: 11,
    rewardTickets: 0,
  },
  {
    id: 'ach_sell_50',
    title: 'Aroma de Barrio',
    description: 'Vende 50 panes en total.',
    metric: 'breadSold',
    target: 50,
    rewardMoney: 320,
    rewardXp: 18,
    rewardTickets: 0,
  },
  {
    id: 'ach_sell_150',
    title: 'Horno Incansable',
    description: 'Vende 150 panes en total.',
    metric: 'breadSold',
    target: 150,
    rewardMoney: 750,
    rewardXp: 35,
    rewardTickets: 0,
  },
  {
    id: 'ach_level_3',
    title: 'Prestigio Creciente',
    description: 'Alcanza el Nivel 3 de panadería.',
    metric: 'levelReached',
    target: 3,
    rewardMoney: 380,
    rewardXp: 14,
    rewardTickets: 0,
  },
  {
    id: 'ach_level_5',
    title: 'Maestro de la Ciudad',
    description: 'Alcanza el Nivel 5 de panadería.',
    metric: 'levelReached',
    target: 5,
    rewardMoney: 920,
    rewardXp: 28,
    rewardTickets: 0,
  },
  {
    id: 'ach_upgrades_4',
    title: 'Taller Moderno',
    description: 'Instala 4 mejoras de equipo o personal.',
    metric: 'upgradesBought',
    target: 4,
    rewardMoney: 340,
    rewardXp: 16,
    rewardTickets: 0,
  },
  {
    id: 'ach_vip_5',
    title: 'Favorito de la Crítica',
    description: 'Atiende con éxito a 5 clientes VIP.',
    metric: 'vipServed',
    target: 5,
    rewardMoney: 480,
    rewardXp: 21,
    rewardTickets: 0,
  },
  {
    id: 'ach_revenue_1000',
    title: 'Caja Fuerte Llena',
    description: 'Genera $1,000 en ingresos totales.',
    metric: 'revenueEarned',
    target: 1000,
    rewardMoney: 560,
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
    rewardMoney: 320,
    rewardTickets: 0,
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
    rivalTargetScore: 1100,
    rewardMoney: 550,
    rewardTickets: 0,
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
    rivalTargetScore: 1460,
    rewardMoney: 860,
    rewardTickets: 0,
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
    rivalTargetScore: 1840,
    rewardMoney: 1250,
    rewardTickets: 0,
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
    rivalTargetScore: 2240,
    rewardMoney: 1750,
    rewardTickets: 0,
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
    rivalTargetScore: preset.rivalTargetScore + extraTiers * 320,
    rewardMoney: preset.rewardMoney + extraTiers * 480,
    rewardTickets: 0,
  };
}


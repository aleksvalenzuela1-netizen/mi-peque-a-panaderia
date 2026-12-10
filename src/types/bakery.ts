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
import {
  ChefOutfitId,
  FacadePlanterStyleId,
  FacadeSignStyleId,
} from '../services/chefStyleService';

export type GamePhase = 'title' | 'naming' | 'intro' | 'playing' | 'paused';
export type SimSpeed = 0 | 1 | 2 | 3;
export type DockTab =
  | 'bake'
  | 'upgrades'
  | 'contracts'
  | 'finances'
  | 'achievements'
  | 'staff'
  | 'recipes'
  | 'storage'
  | 'career';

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

export type LeagueProductId =
  | 'league_masa_madre'
  | 'league_croissant_oro'
  | 'league_milhojas_vainilla'
  | 'league_pastel_opera';

export type ProductId = CoreProductId | CountryRecipeId | SpecialtyProductId | LeagueProductId;

export const LEAGUE_PRODUCT_IDS: LeagueProductId[] = [
  'league_masa_madre',
  'league_croissant_oro',
  'league_milhojas_vainilla',
  'league_pastel_opera',
];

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

export function isLeagueRecipeId(pid: ProductId): pid is LeagueProductId {
  return pid.startsWith('league_');
}

export function getCountryRecipeId(countryCode: string): CountryRecipeId {
  const candidate = `recipe_${countryCode}` as CountryRecipeId;
  return COUNTRY_RECIPE_IDS.includes(candidate) ? candidate : 'recipe_mx';
}

export type LeagueRecipeRankTier =
  | 'masa_madre'
  | 'hornero'
  | 'panadero_artesanal'
  | 'maestro_pastelero'
  | 'gran_maestro';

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
  requiredRankTier?: LeagueRecipeRankTier; // liga competitiva requerida para desbloquear receta exclusiva
  bonusXpPerSale?: number; // XP extra por venta en caja
  bonusRatingPerSale?: number; // reputación/estrella extra al atender clientes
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

export type OvenBakeStage = 'baking' | 'golden' | 'overbaking';

export interface OvenBatch {
  id: string;
  productId: ProductId;
  elapsed: number;
  duration: number;
  batchSize: number;
  ovenIndex: number; // 0 = horno izquierdo, 1 = horno derecho
  /** Tiempo transcurrido desde que terminó el horneado base (para Punto Dorado y riesgo de pasarse) */
  holdElapsed?: number;
  /** Duración de la ventana óptima 'Punto Dorado' antes de empezar a pasarse (s) */
  goldenWindowSec?: number;
  /** Segundos extra en zona de riesgo antes de retirarse automáticamente con merma */
  burnWindowSec?: number;
  bakeStage?: OvenBakeStage;
}

export function getOvenBatchStage(batch: OvenBatch): OvenBakeStage {
  if (batch.bakeStage) return batch.bakeStage;
  if (batch.elapsed < batch.duration) return 'baking';
  const hold = Math.max(0, batch.holdElapsed ?? 0);
  const goldenWin = Math.max(2, batch.goldenWindowSec ?? 7.5);
  return hold <= goldenWin ? 'golden' : 'overbaking';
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
export type CustomerPersonality =
  | 'sweet_craving'
  | 'birthday'
  | 'generous_foodie'
  | 'coffee_lover';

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
  personality?: CustomerPersonality | null;
  /** Modo de visita: Caja Rápida / Llevar en bolsa o Consumo en Local en mesa */
  visitMode?: CustomerVisitMode;
  attractedBySpecialBoard?: boolean;
  regularNeighborId?: string;
  regularLoyaltyLevel?: number;
  regularCustomOrder?: boolean;
  boughtClearance?: boolean;
}

export type CustomerVisitMode = 'express_takeaway' | 'dine_in';

export type ShiftMiniGoalKind =
  | 'sell_pieces'
  | 'keep_stocked'
  | 'serve_express'
  | 'serve_dine_in'
  | 'clean_streak';

export interface ShiftMiniGoal {
  id: string;
  kind: ShiftMiniGoalKind;
  target: number;
  progress: number;
  completed: boolean;
  rewardMoney: number;
  rewardXp: number;
  completedAtMs?: number;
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
  'objOakBistroTable',
  'objRoundCafeTable',
  'objCornerBench',
  'objCushionedBooth',
];

export const PATIO_ALLOWED_CORE_IDS: ReadonlySet<CoreMovableId> = new Set<CoreMovableId>([
  'station_table_0',
  'station_table_1',
  'station_table_2',
  'station_plant_a',
  'station_plant_b',
  'station_plant_c',
  'decorFloralArch',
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
    baseId === 'station_flour' ||
    baseId === 'zone_coffee_bar' ||
    baseId === 'zone_cold_pastry_case' ||
    baseId === 'zone_vip_tables'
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

export type ShopItemCategory = 'tool' | 'ornament' | 'machine' | 'wall';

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
  | 'machVendingSnacks'
  | 'wallRusticBlock'
  | 'wallArtisanBrick'
  | 'wallWarmStucco'
  | 'wallBakeryTile'
  | 'wallWindowCounter'
  | 'vipWallBlackMarbleGold'
  | 'vipOvenCrystalCopper'
  | 'vipGalaDisplayCase'
  | 'vipNeonSign';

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
  vipOnly?: boolean;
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

export type FloatingLabelScale = 'compact' | 'normal' | 'large';

export interface AccessibilitySettings {
  reducedCameraMotion: boolean;
  floatingLabelScale: FloatingLabelScale;
}

export function getFloatingLabelScaleMultiplier(scale: FloatingLabelScale): number {
  if (scale === 'compact') return 0.8;
  if (scale === 'large') return 1.25;
  return 1.0;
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
  | 'decorFloralArch'
  | 'decorBrassLamp'
  | 'decorGoldenMonument'
  | 'zone_coffee_bar'
  | 'zone_cold_pastry_case'
  | 'zone_vip_tables';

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

export type AwningStyleId =
  | 'classic_boulangerie'
  | 'paris_navy_gold'
  | 'mint_pistachio'
  | 'terracotta_artisan'
  | 'lavender_provence'
  | 'espresso_amber'
  | 'kyoto_matcha'
  | 'fiesta_marigold';

export interface AwningStyleConfig {
  id: AwningStyleId;
  stripePrimaryHex: string;
  stripeSecondaryHex: string;
  trimHex: string;
  trimShadowHex: string;
  signBgTopHex: string;
  signBgBottomHex: string;
  signBorderHex: string;
  signSubtitleHex: string;
  signFrameHexNum: number;
  nameEs: string;
  nameEn: string;
  costMoney: number;
}

export const AWNING_STYLES_CATALOG: AwningStyleConfig[] = [
  {
    id: 'classic_boulangerie',
    stripePrimaryHex: '#ef4d42',
    stripeSecondaryHex: '#fffaf0',
    trimHex: '#f8bd34',
    trimShadowHex: '#d97706',
    signBgTopHex: '#4f1e0c',
    signBgBottomHex: '#260b04',
    signBorderHex: '#ffe066',
    signSubtitleHex: '#6ef2de',
    signFrameHexNum: 0x6b3a1d,
    nameEs: 'Rojo Clásico',
    nameEn: 'Classic Crimson',
    costMoney: 0,
  },
  {
    id: 'paris_navy_gold',
    stripePrimaryHex: '#1e3a5f',
    stripeSecondaryHex: '#fcf6e8',
    trimHex: '#f2c14e',
    trimShadowHex: '#b47b14',
    signBgTopHex: '#132642',
    signBgBottomHex: '#0a1526',
    signBorderHex: '#f8d57e',
    signSubtitleHex: '#93c5fd',
    signFrameHexNum: 0x1e293b,
    nameEs: 'París Azul Oro',
    nameEn: 'Paris Navy Gold',
    costMoney: 110,
  },
  {
    id: 'mint_pistachio',
    stripePrimaryHex: '#159a87',
    stripeSecondaryHex: '#f5fffb',
    trimHex: '#fcd34d',
    trimShadowHex: '#0f766e',
    signBgTopHex: '#103b35',
    signBgBottomHex: '#07221f',
    signBorderHex: '#86efac',
    signSubtitleHex: '#fde68a',
    signFrameHexNum: 0x115e59,
    nameEs: 'Menta Pistache',
    nameEn: 'Mint Pistachio',
    costMoney: 175,
  },
  {
    id: 'terracotta_artisan',
    stripePrimaryHex: '#c85a32',
    stripeSecondaryHex: '#f9ecd9',
    trimHex: '#e6a945',
    trimShadowHex: '#9a3412',
    signBgTopHex: '#4c2113',
    signBgBottomHex: '#2b1008',
    signBorderHex: '#fdba74',
    signSubtitleHex: '#fef08a',
    signFrameHexNum: 0x7c2d12,
    nameEs: 'Terracota Sol',
    nameEn: 'Sun Terracotta',
    costMoney: 240,
  },
  {
    id: 'lavender_provence',
    stripePrimaryHex: '#7c5aa6',
    stripeSecondaryHex: '#faf5ff',
    trimHex: '#f4c95d',
    trimShadowHex: '#5b3c85',
    signBgTopHex: '#2f1c47',
    signBgBottomHex: '#1b0f2c',
    signBorderHex: '#e9d5ff',
    signSubtitleHex: '#f9a8d4',
    signFrameHexNum: 0x4c1d95,
    nameEs: 'Lavanda Provenza',
    nameEn: 'Provence Lavender',
    costMoney: 320,
  },
  {
    id: 'espresso_amber',
    stripePrimaryHex: '#3b2417',
    stripeSecondaryHex: '#f3dfbe',
    trimHex: '#f59e0b',
    trimShadowHex: '#92400e',
    signBgTopHex: '#26140b',
    signBgBottomHex: '#120804',
    signBorderHex: '#fbbf24',
    signSubtitleHex: '#fdba74',
    signFrameHexNum: 0x3f2314,
    nameEs: 'Bistró Espresso',
    nameEn: 'Espresso Bistro',
    costMoney: 410,
  },
  {
    id: 'kyoto_matcha',
    stripePrimaryHex: '#4f7738',
    stripeSecondaryHex: '#f8f5e6',
    trimHex: '#d99b38',
    trimShadowHex: '#365314',
    signBgTopHex: '#1d2f17',
    signBgBottomHex: '#0f1a0c',
    signBorderHex: '#bef264',
    signSubtitleHex: '#fde047',
    signFrameHexNum: 0x365314,
    nameEs: 'Matcha Kioto',
    nameEn: 'Kyoto Matcha',
    costMoney: 520,
  },
  {
    id: 'fiesta_marigold',
    stripePrimaryHex: '#c81d4e',
    stripeSecondaryHex: '#ffcf48',
    trimHex: '#14b8a6',
    trimShadowHex: '#881337',
    signBgTopHex: '#4a0d24',
    signBgBottomHex: '#290613',
    signBorderHex: '#fde047',
    signSubtitleHex: '#5eead4',
    signFrameHexNum: 0x881337,
    nameEs: 'Fiesta Cempasúchil',
    nameEn: 'Marigold Fiesta',
    costMoney: 640,
  },
];

export function getAwningStyleConfig(id?: string | null): AwningStyleConfig {
  return AWNING_STYLES_CATALOG.find((a) => a.id === id) ?? AWNING_STYLES_CATALOG[0];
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

/** Objetos de sobremesa retirados: los objetos se colocan de forma limpia directamente en el suelo */
export const TABLETOP_SHOP_ITEM_IDS: ReadonlySet<ShopItemId> = new Set<ShopItemId>();

/** Mesas, barras y mostradores */
export const TABLE_SURFACE_BASE_IDS: ReadonlySet<MovableObjectId> = new Set<MovableObjectId>([
  'station_table_0',
  'station_table_1',
  'station_table_2',
  'station_register',
  'objCafeTable',
  'objOakBistroTable',
  'objRoundCafeTable',
  'objCushionedBooth',
  'objPackagingStation',
  'objPastryDisplayIsland',
]);

export function isTabletopMovable(_id: MovableObjectId): boolean {
  return false;
}

export function isTableSurfaceMovable(id: MovableObjectId): boolean {
  const baseId = getBaseMovableId(id);
  return TABLE_SURFACE_BASE_IDS.has(baseId);
}

export function getTableSurfaceHeight(tableId: MovableObjectId): number {
  const baseId = getBaseMovableId(tableId);
  switch (baseId) {
    case 'station_register':
      return 0.9;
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
  if (baseId === 'objOakBistroTable') {
    return TABLE_CHAIR_MAX_QUANTITY + 10; // +10 al cupo máximo de compra (10 + 10 = 20)
  }
  if (
    baseId === 'objCafeTable' ||
    baseId === 'objRoundCafeTable' ||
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
    baseId === 'objPackagingStation' ||
    baseId === 'objPastryDisplayIsland'
  ) {
    return 4;
  }
  if (baseId.startsWith('wall')) {
    return 12;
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
  if (cfg.requiredRankTier) {
    // Recetas exclusivas de Liga: disponibles en horno y vitrina apenas se desbloquea su liga
    return true;
  }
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
  decorFloralArch: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  zone_coffee_bar: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  zone_cold_pastry_case: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
  ],
  zone_vip_tables: [
    { dx: 0, dz: 0 },
    { dx: 1, dz: 0 },
    { dx: 0, dz: 1 },
    { dx: 1, dz: 1 },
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
  'decorFloralArch',
  'decorBrassLamp',
  'decorGoldenMonument',
  'zone_coffee_bar',
  'zone_cold_pastry_case',
  'zone_vip_tables',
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
  decorFloralArch: { gx: -3, gz: 6, rotSteps: 0 },
  decorBrassLamp: { gx: 1, gz: -2, rotSteps: 0 },
  decorGoldenMonument: { gx: 1, gz: -3, rotSteps: 0 },
  zone_coffee_bar: { gx: 1, gz: -3, rotSteps: 0 },
  zone_cold_pastry_case: { gx: 3, gz: -3, rotSteps: 0 },
  zone_vip_tables: { gx: -4, gz: 2, rotSteps: 0 },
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
  wallRusticBlock: { gx: -1, gz: -1, rotSteps: 0 },
  wallArtisanBrick: { gx: 0, gz: -1, rotSteps: 0 },
  wallWarmStucco: { gx: 1, gz: -1, rotSteps: 0 },
  wallBakeryTile: { gx: 2, gz: -1, rotSteps: 0 },
  wallWindowCounter: { gx: 0, gz: 0, rotSteps: 0 },
  vipWallBlackMarbleGold: { gx: -2, gz: -1, rotSteps: 0 },
  vipOvenCrystalCopper: { gx: -2, gz: -2, rotSteps: 0 },
  vipGalaDisplayCase: { gx: 2, gz: 0, rotSteps: 0 },
  vipNeonSign: { gx: 3, gz: 1, rotSteps: 0 },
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

/**
 * Costo económico por reubicar/rotar un mueble, estación o área desbloqueada en Modo Edición.
 * Escala según tamaño de huella, categoría e importancia operativa de la pieza.
 */
export function getMovableRelocationCost(id: MovableObjectId): number {
  const baseId = getBaseMovableId(id);
  const instNum = getMovableInstanceNumber(id);
  const footprintSize =
    (MOVABLE_OBJECT_FOOTPRINTS[id] ?? MOVABLE_OBJECT_FOOTPRINTS[baseId] ?? [{ dx: 0, dz: 0 }])
      .length;

  // Áreas especiales desbloqueadas (mayor tamaño e impacto)
  if (baseId === 'zone_vip_tables') return 65;
  if (baseId === 'zone_coffee_bar' || baseId === 'zone_cold_pastry_case') return 55;

  // Estaciones esenciales del local
  if (baseId === 'station_register') return 40;
  if (
    baseId === 'machArtisanOven' ||
    baseId === 'station_oven_0' ||
    baseId === 'station_oven_1'
  ) {
    return instNum >= 2 ? 42 : 35;
  }
  if (
    baseId === 'machArtisanDisplay' ||
    baseId === 'station_display_0' ||
    baseId === 'station_display_1'
  ) {
    return instNum >= 2 ? 32 : 28;
  }
  if (baseId === 'station_flour') return 22;

  // Decoración y plantas
  if (
    baseId === 'station_plant_a' ||
    baseId === 'station_plant_b' ||
    baseId === 'station_plant_c' ||
    baseId === 'decorFloralArch' ||
    baseId === 'decorBrassLamp' ||
    baseId === 'decorGoldenMonument' ||
    baseId.startsWith('orn')
  ) {
    return footprintSize >= 2 ? 14 : 8;
  }

  // Maquinaria y vitrinas de tienda
  if (baseId.startsWith('mach') || baseId.startsWith('machine')) {
    return footprintSize >= 2 ? 32 : 24;
  }

  // Mobiliario de salón, cabinas y barras
  if (
    baseId === 'objCushionedBooth' ||
    baseId === 'objCornerBench' ||
    baseId === 'objGlassPastryCase' ||
    baseId === 'objPastryDisplayIsland' ||
    baseId === 'objPackagingStation'
  ) {
    return 22;
  }
  if (
    baseId === 'objCafeTable' ||
    baseId === 'objOakBistroTable' ||
    baseId === 'objRoundCafeTable' ||
    baseId === 'station_table_0' ||
    baseId === 'station_table_1' ||
    baseId === 'station_table_2'
  ) {
    return 15;
  }
  if (baseId.startsWith('wall')) return 10;
  if (baseId.startsWith('tool')) return 12;
  return footprintSize >= 2 ? 20 : 12;
}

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
    baseId === 'station_register' ||
    baseId === 'zone_coffee_bar' ||
    baseId === 'zone_cold_pastry_case'
  ) {
    return 'machine';
  }
  if (
    baseId === 'station_plant_a' ||
    baseId === 'station_plant_b' ||
    baseId === 'station_plant_c' ||
    baseId === 'decorFloralArch' ||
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
    id === 'machColdBlastChiller' ||
    id === 'zone_cold_pastry_case'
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
    id === 'objOakBistroTable' ||
    id === 'objRoundCafeTable' ||
    id === 'objCornerBench' ||
    id === 'objCushionedBooth' ||
    id === 'ornamentDeluxePlanters' ||
    id === 'ornLavenderPlanterBox' ||
    id === 'ornAromaticFlowerPlanter' ||
    id === 'machChilledJuiceDispenser' ||
    id === 'zone_vip_tables'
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
    id === 'objCutleryCondimentBar' ||
    id === 'ornamentBunting' ||
    id === 'ornWarmPendantLamp' ||
    id === 'ornArtisanPaintingFrame' ||
    id === 'ornCeramicCookieJars' ||
    id === 'ornChocolateFountain' ||
    id === 'machEspressoBarista' ||
    id === 'zone_coffee_bar'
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
    id === 'decorFloralArch' ||
    id === 'decorGoldenMonument' ||
    id === 'objWickerBreadShelf' ||
    id === 'ornamentChalkEasel' ||
    id === 'ornTerracottaOlivePot' ||
    id === 'ornWovenBreadBaskets' ||
    id === 'ornMiniGarlandStand' ||
    id === 'ornGoldenWheatSheaf' ||
    id === 'ornRoseVasePedestal' ||
    id === 'ornMenuChalkboard' ||
    id === 'ornParisianStreetLamp' ||
    id === 'ornMasterTrophyCase' ||
    id === 'wallArtisanBrick' ||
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
  if (id === 'wallRusticBlock') {
    return {
      statKind: 'capacity',
      unitKind: 'point',
      ptsPerLevel: 2,
      perLevelEs: '+2 pts Estructura/Capacidad por nivel (hasta Niv. 25 · +50 pts)',
      perLevelEn: '+2 Structure/Capacity pts per level (up to Lv 25 · +50 pts)',
      shortStatEs: 'pts Capacidad',
      shortStatEn: 'Capacity pts',
    };
  }
  if (id === 'wallWarmStucco') {
    return {
      statKind: 'patience',
      unitKind: 'point',
      ptsPerLevel: 3,
      perLevelEs: '+3 pts Paciencia/Confort por nivel (hasta Niv. 25 · +75 pts)',
      perLevelEn: '+3 Patience/Comfort pts per level (up to Lv 25 · +75 pts)',
      shortStatEs: 'pts Paciencia',
      shortStatEn: 'Patience pts',
    };
  }
  if (id === 'wallBakeryTile') {
    return {
      statKind: 'tips',
      unitKind: 'point',
      ptsPerLevel: 4,
      perLevelEs: '+4 pts Propinas/Higiene por nivel (hasta Niv. 25 · +100 pts)',
      perLevelEn: '+4 Tips/Hygiene pts per level (up to Lv 25 · +100 pts)',
      shortStatEs: 'pts Propinas/Carisma',
      shortStatEn: 'Tips/Charisma pts',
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
  | 'duel_retry'
  | 'end_of_day_double'
  | 'rush_speed_boost';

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
  awningStyleId?: AwningStyleId;
}

/**
 * Estado completo de distribución y niveles por usuario y por ciudad
 * persistido en `migamia_state_<userId>_<cityId>`.
 */
export interface CityBranchSummary {
  level: number;
  money: number;
  mastered: boolean;
  hasSavedProgress: boolean;
  xp?: number;
  staffCount?: number;
  zonesCount?: number;
  placedCount?: number;
  expansionLevel?: number;
}

export interface CityPlacementSaveState {
  cityCode: string;
  savedAt: number;
  /** Indica que esta ciudad cuenta con progreso completo e independiente de sucursal */
  hasBranchProgress?: boolean;
  // Progreso independiente de la sucursal
  level?: number;
  xp?: number;
  cityMastered?: boolean;
  money?: number;
  flourKg?: number;
  maxFlourKg?: number;
  popularity?: number;
  bakeryRating?: number;
  cleanliness?: number;
  isOpen?: boolean;
  upgrades?: Record<UpgradeId, number>;
  hiredStaff?: HiredStaffMember[];
  securityUpgrades?: Partial<Record<SecurityUpgradeId, number>>;
  products?: Partial<Record<ProductId, ProductState>>;
  dayNumber?: number;
  clockSeconds?: number;
  dailyFeaturedProductId?: ProductId;
  dailyMissions?: MissionItem[];
  sideMissions?: MissionItem[];
  activeTakeawayOrder?: TakeawayComboOrder | null;
  cateringOrder?: CateringOrder | null;
  staffEnergy?: number;
  staffLastDayInRed?: boolean;
  extendedShiftEnabled?: boolean;
  dayExtendedShiftPaid?: boolean;
  dayExtendedShiftCost?: number;
  serviceStreak?: number;
  perfectFreshCharges?: number;
  perfectFreshProductId?: ProductId | null;
  pendingCashPiles?: CashPileEntity[];
  // Distribución, mobiliario y mejoras físicas del local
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
  awningStyleId?: AwningStyleId;
  unlockedAwningStyles?: AwningStyleId[];
  shiftMiniGoals?: ShiftMiniGoal[];
  expansionLevel?: number;
  patioLeftUnlocked?: boolean;
  patioRightUnlocked?: boolean;
  parkingUnlocked?: boolean;
  unlockedFloorZones?: BakeryFloorZoneId[];
  layoutPresets: Partial<Record<LayoutPresetSlotId, FurnitureLayoutPreset>>;
  activeLayoutPreset: LayoutPresetSlotId | null;
  equipmentWear?: EquipmentWearState;
  localContracts?: LocalContractsState;
  reputationMetrics?: ReputationMetrics;
  dailySpecialBoard?: DailySpecialBoardState;
  regularNeighbors?: RegularNeighborState[];
  activeClearanceProductIds?: ProductId[];
  productWasteStats?: Partial<Record<ProductId, ProductWasteStat>>;
}

export interface BakerySaveData {
  version: number;
  lastSavedAt: number;
  bakeryName?: string;
  bakeryTagCode?: string;
  bakeryFullTag?: string;
  expansionLevel?: number;
  patioLeftUnlocked?: boolean;
  patioRightUnlocked?: boolean;
  parkingUnlocked?: boolean;
  wallColorId?: WallColorId;
  unlockedWallColors?: WallColorId[];
  floorStyleId?: FloorStyleId;
  unlockedFloorStyles?: FloorStyleId[];
  awningStyleId?: AwningStyleId;
  unlockedAwningStyles?: AwningStyleId[];
  chefOutfitId?: ChefOutfitId;
  unlockedChefOutfits?: ChefOutfitId[];
  facadeSignStyleId?: FacadeSignStyleId;
  unlockedFacadeSignStyles?: FacadeSignStyleId[];
  facadePlanterStyleId?: FacadePlanterStyleId;
  unlockedFacadePlanterStyles?: FacadePlanterStyleId[];
  shiftMiniGoals?: ShiftMiniGoal[];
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
  hudScale?: number;
  lastSeenChangelogVersion?: string;
  /** Zonas del piso desbloqueadas directamente en el local 3D */
  unlockedFloorZones?: BakeryFloorZoneId[];
  /** Pilas físicas de efectivo pendientes sobre mostrador o mesas */
  pendingCashPiles?: CashPileEntity[];
  /** Récords acumulados de trayectoria entre sesiones y sucursales */
  careerBreadsBaked?: number;
  careerCustomersServed?: number;
  careerBestStreak?: number;
  /** Racha de días consecutivos con actividad/metas y mejor combo relámpago */
  dailyPlayStreak?: number;
  bestFlashCombo?: number;
  /** Desgaste por estación y contratos recurrentes de clientes locales */
  equipmentWear?: EquipmentWearState;
  localContracts?: LocalContractsState;
  reputationMetrics?: ReputationMetrics;
  dailySpecialBoard?: DailySpecialBoardState;
  cityRegularNeighbors?: Record<string, RegularNeighborState[]>;
  activeClearanceProductIds?: ProductId[];
  productWasteStats?: Partial<Record<ProductId, ProductWasteStat>>;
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
  | 'messy'
  | 'sweet_craving'
  | 'birthday'
  | 'generous_tip'
  | 'coffee_lover'
  | 'spoilage_high'
  | 'thief_escaped'
  | 'queue_abandoned'
  | 'hygiene_inspection_pass'
  | 'hygiene_inspection_fail';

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
    | 'review_bubble'
    | 'cash_pickup'
    | 'floor_zone_unlock'
    | 'bread_place'
    | 'shift_goal_complete'
    | 'contract_complete'
    | 'maintenance_done';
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
  bakeryTagCode: string;
  bakeryFullTag: string;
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
  awningStyleId: AwningStyleId;
  unlockedAwningStyles: AwningStyleId[];
  chefOutfitId: ChefOutfitId;
  unlockedChefOutfits: ChefOutfitId[];
  facadeSignStyleId: FacadeSignStyleId;
  unlockedFacadeSignStyles: FacadeSignStyleId[];
  facadePlanterStyleId: FacadePlanterStyleId;
  unlockedFacadePlanterStyles: FacadePlanterStyleId[];
  shiftMiniGoals: ShiftMiniGoal[];
  expressCustomerCount: number;
  dineInCustomerCount: number;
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
  highestCityLevel?: number;
  cityProgressSummary?: Record<string, CityBranchSummary>;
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
  festiveStreakRemaining: number;
  festiveStreakNonce: number;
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
  /** Zonas desbloqueables en el piso y efectivo físico pendiente de recoger */
  unlockedFloorZones: BakeryFloorZoneId[];
  pendingCashTotal: number;
  pendingCashPilesCount: number;
  /** Profundidad estratégica: alta demanda, recetas estrella por estación, red de ciudades y trayectoria */
  isHighDemandNow: boolean;
  priorityRecommendation: PriorityProductRecommendation | null;
  chainBonus: CityChainBonusSummary;
  careerStats: CareerStatsSummary;
  /** Retención: racha diaria progresiva y oleadas de Hora Feliz / pedidos relámpago con combo */
  dailyPlayStreak: number;
  dailyPlayStreakBonusPct: number;
  happyHourCombo: HappyHourComboState;
  /** Estado de merma/frescura del turno y tope seguro de clientes activos */
  wasteSummary: BakeryWasteSummary;
  maxActiveCustomers: number;
  /** Contratos recurrentes de clientes locales y estado de desgaste/mantenimiento de equipo */
  localContracts: LocalContractsSnapshot;
  equipmentWearSummary: EquipmentWearSummary;
  /** Temporadas rotativas de especialidades y reputación local detallada */
  seasonalTheme: SeasonalSpecialtySnapshot;
  reputationSummary: ReputationSummary;
  /** Higiene del salón (pisos + mesas) e inspecciones sanitarias */
  hygieneState: HygieneSummary;
  /** Pizarra exterior de Especial del Día editable por el jugador */
  dailySpecialBoard: DailySpecialBoardState;
  /** Clientes habituales / vecinos frecuentes de la ciudad actual con su nivel de lealtad */
  neighborhoodRegulars: RegularNeighborState[];
  /** Margen neto real, merma acumulada y riesgo por producto/receta */
  productEconomics: Partial<Record<ProductId, ProductMarginWasteSnapshot>>;
  bestMarginProductId: ProductId | null;
  activeClearanceProductIds: ProductId[];
}

export type DailySpecialPromoMode = 'discount_15' | 'combo_bonus';

export interface DailySpecialBoardState {
  productIds: ProductId[];
  promoMode: DailySpecialPromoMode;
  updatedAtDay: number;
  attractedCountToday: number;
  clearedStockCountToday: number;
}

export interface RegularNeighborState {
  id: string;
  nameEs: string;
  nameEn: string;
  roleEs: string;
  roleEn: string;
  favoriteProductId: ProductId;
  loyaltyLevel: number;
  loyaltyXp: number;
  loyaltyXpNext: number;
  visitsCount: number;
  happyVisitsCount: number;
  fixedTipBonus: number;
  customOrderBonusPct: number;
  coatColor: number;
  hairColor: number;
  lastSeenDay: number;
}

export type HygieneInspectionStatus = 'none' | 'warning' | 'passed' | 'failed';

export interface HygieneSummary {
  effectiveCleanliness: number;
  floorCleanliness: number;
  dirtyTableIds: MovableObjectId[];
  dirtyTablesCount: number;
  inspectionStatus: HygieneInspectionStatus;
  inspectionRemainingSec: number;
  inspectionFine: number;
  inspectionNonce: number;
  inspectionsPassed: number;
  inspectionsFailed: number;
}

export type EquipmentStationKey = 'ovens' | 'coffeeBar' | 'displays' | 'register';

export type EquipmentWearState = Record<EquipmentStationKey, number>;

export interface EquipmentStationStatus {
  key: EquipmentStationKey;
  wear: number; // 0..100
  status: 'optimal' | 'preventive' | 'worn' | 'critical';
  efficiencyPct: number; // 70..100
  maintenanceCost: number;
  isPreventiveDiscount: boolean;
}

export interface EquipmentWearSummary {
  stations: EquipmentStationStatus[];
  worstStation: EquipmentStationKey;
  worstWear: number;
  averageWear: number;
  totalMaintenanceCost: number;
  needsAttention: boolean;
}

export interface LocalContractOffer {
  id: string;
  cityCode: string;
  clientId: string;
  clientNameEs: string;
  clientNameEn: string;
  clientTypeEs: string;
  clientTypeEn: string;
  productId: ProductId;
  requiredQty: number;
  deliveredQty: number;
  deadlineDay: number;
  deadlineHour: number; // 0..23
  baseRewardMoney: number;
  rewardXp: number;
  softPenaltyMoney: number;
}

export interface LocalContractsState {
  offers: LocalContractOffer[];
  activeContract: LocalContractOffer | null;
  loyaltyStreak: number;
  completedToday: number;
  totalCompleted: number;
  missedTotal: number;
  lastOfferDay: number;
}

export interface LocalContractsSnapshot extends LocalContractsState {
  loyaltyBonusPct: number;
  effectiveActiveReward: number;
  hoursRemaining: number | null;
}

export type SeasonalThemeId =
  | 'sweet_harvest'
  | 'iced_coffee_fest'
  | 'celebration_loaves'
  | 'golden_spices';

export interface SeasonalThemeConfig {
  id: SeasonalThemeId;
  icon: string;
  nameEs: string;
  nameEn: string;
  shortEs: string;
  shortEn: string;
  descriptionEs: string;
  descriptionEn: string;
  accentHex: string;
  bgHex: string;
  tipBonusPct: number;
  specialGuestBoostPct: number;
  guestPersonalityBias?: CustomerPersonality | null;
  favoredProducts: ProductId[];
  includesCitySignature?: boolean;
  daysPerCycle: number;
}

export interface SeasonalSpecialtySnapshot {
  theme: SeasonalThemeConfig;
  dayInCycle: number;
  daysRemainingInSeason: number;
  isSeasonHighlightActive: boolean;
}

export type ReputationTierId = 'emerging' | 'neighborhood' | 'renowned' | 'gourmet_icon';

export interface ReputationReviewEntry {
  id: string;
  dayNumber: number;
  sentiment: CustomerReviewSentiment;
  reason: CustomerReviewReason;
  customerNameEs: string;
  customerNameEn: string;
  productId: ProductId;
  delta: number;
}

export interface ReputationMetrics {
  freshServiceCount: number;
  cleanNightsCount: number;
  abandonedQueueCount: number;
  spoilageEventsCount: number;
  theftsSufferedCount: number;
  recentReviews: ReputationReviewEntry[];
}

export interface ReputationSummary {
  rating: number;
  score: number;
  tierId: ReputationTierId;
  tierNameEs: string;
  tierNameEn: string;
  tierLabelEs: string;
  tierLabelEn: string;
  nextTierHintEs: string;
  nextTierHintEn: string;
  tipBonusPct: number;
  demandingBonusPct: number;
  patienceFactor: number;
  metrics: ReputationMetrics;
}

export interface NavigationObstacleBox {
  id: MovableObjectId;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ProductWasteStat {
  wasteUnits: number;
  wasteCost: number;
  goldenUnits: number;
  rescuedUnits: number;
}

export interface ProductMarginWasteSnapshot {
  productId: ProductId;
  unitIngredientCost: number;
  effectiveUnitPrice: number;
  netProfitPerUnit: number;
  netMarginPct: number;
  wasteUnits: number;
  wasteCost: number;
  wasteRatePct: number;
  goldenRatePct: number;
  rescuedUnits: number;
  freshnessRiskPct: number;
  isExpiringSoon: boolean;
  isClearanceEligible: boolean;
  isClearanceActive: boolean;
}

export interface BakeryWasteSummary {
  dayWasteUnits: number;
  dayWasteCost: number;
  atRiskProductsCount: number;
  highestRiskProductId: ProductId | null;
  highestRiskPct: number;
  isFinalStretch: boolean;
  activeClearanceCount: number;
  rescuedUnitsToday: number;
}

export interface EndOfDayAlmostThereGoal {
  kind: 'level' | 'floor_zone' | 'shift_goal' | 'mission' | 'expansion';
  titleEs: string;
  titleEn: string;
  remainingTextEs: string;
  remainingTextEn: string;
  progressPct: number;
}

export interface FlashCravingOrder {
  id: string;
  productId: ProductId;
  required: number;
  remainingSeconds: number;
  totalSeconds: number;
  rewardMoney: number;
  rewardXp: number;
}

export interface HappyHourComboState {
  active: boolean;
  remainingSeconds: number;
  durationSeconds: number;
  comboCount: number;
  tipMultiplier: number;
  xpMultiplier: number;
  comboTimer: number;
  comboMaxTimer: number;
  bestComboToday: number;
  flashOrder: FlashCravingOrder | null;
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
  /** Retención: racha diaria progresiva, mejor combo y gancho "Casi lo logras" */
  dailyStreakCount?: number;
  dailyStreakBonusPct?: number;
  dailyStreakBonusAmount?: number;
  almostThereGoal?: EndOfDayAlmostThereGoal | null;
  bestFlashCombo?: number;
  /** Merma natural y sobrantes no vendidos del turno */
  wasteUnits?: number;
  wasteCost?: number;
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
  /** Mejoras individuales de velocidad (1..10) y capacidad (1..10) */
  speedLevel?: number;
  capacityLevel?: number;
}

export const MAX_HELPER_SKILL_LEVEL = 10;

export function getHelperSkillUpgradeCost(currentLevel: number, baseHireCost = 120): number | null {
  const lv = Math.max(1, Math.floor(currentLevel));
  if (lv >= MAX_HELPER_SKILL_LEVEL) return null;
  const base = Math.max(45, Math.round(baseHireCost * 0.38));
  return Math.round((base * Math.pow(1.38, lv - 1)) / 5) * 5;
}

export type BakeryFloorZoneId =
  | 'coffee_bar'
  | 'second_oven'
  | 'cold_pastry_case'
  | 'vip_tables_zone';

export interface FloorZoneConfig {
  id: BakeryFloorZoneId;
  order: number;
  cost: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  accentHex: number;
  icon: string;
  nameEs: string;
  nameEn: string;
  shortNameEs: string;
  shortNameEn: string;
  descEs: string;
  descEn: string;
}

export const FLOOR_ZONES_CATALOG: ReadonlyArray<FloorZoneConfig> = [
  {
    id: 'coffee_bar',
    order: 1,
    cost: 180,
    x: 1.65,
    z: -3.05,
    width: 1.85,
    depth: 1.25,
    accentHex: 0xd97706,
    icon: '☕',
    nameEs: 'Barra de Café de Olla y Espresso',
    nameEn: 'Café de Olla & Espresso Bar',
    shortNameEs: 'Barra de Café',
    shortNameEn: 'Coffee Bar',
    descEs: 'Sirve café recién hecho, +25% en bebidas y barista +22% más ágil.',
    descEn: 'Serves fresh coffee, +25% drink earnings, and +22% faster barista.',
  },
  {
    id: 'second_oven',
    order: 2,
    cost: 280,
    x: -0.7,
    z: -3.15,
    width: 2.0,
    depth: 1.38,
    accentHex: 0xea580c,
    icon: '🔥',
    nameEs: 'Segundo Horno Artesanal',
    nameEn: 'Second Artisan Oven',
    shortNameEs: '2º Horno',
    shortNameEn: '2nd Oven',
    descEs: 'Suma un segundo horno (+1 tanda a la vez y +15% más rápido al hornear).',
    descEn: 'Adds a second oven (+1 simultaneous batch and +15% faster baking).',
  },
  {
    id: 'cold_pastry_case',
    order: 3,
    cost: 390,
    x: 3.95,
    z: -2.95,
    width: 1.85,
    depth: 1.25,
    accentHex: 0x0ea5e9,
    icon: '🍰',
    nameEs: 'Vitrina de Pasteles Fríos',
    nameEn: 'Cold Pastry Display',
    shortNameEs: 'Pasteles Fríos',
    shortNameEn: 'Cold Pastries',
    descEs: '+8 piezas extra en vitrina, +20% ganancia en postres y horneo más ágil.',
    descEn: '+8 extra display stock per item, +20% dessert value, and faster pastry baking.',
  },
  {
    id: 'vip_tables_zone',
    order: 4,
    cost: 520,
    x: -4.05,
    z: 1.45,
    width: 1.75,
    depth: 1.75,
    accentHex: 0xc026d3,
    icon: '⭐',
    nameEs: 'Zona de Mesas VIP',
    nameEn: 'VIP Lounge Tables',
    shortNameEs: 'Mesas VIP',
    shortNameEn: 'VIP Tables',
    descEs: '+22% clientes VIP, mesas preferentes y mejores propinas (+45% en zona VIP).',
    descEn: '+22% VIP guests, prime lounge seating, and richer tips (+45% at VIP tables).',
  },
];

export interface StationStarRecipeConfig {
  zoneId: Exclude<BakeryFloorZoneId, 'vip_tables_zone'>;
  labelEs: string;
  labelEn: string;
  stationShortEs: string;
  stationShortEn: string;
  comboDescEs: string;
  comboDescEn: string;
  highDemandBonusPct: number;
  /** Productos que activan esta receta estrella cuando la estación está desbloqueada */
  productIds: ReadonlyArray<ProductId>;
  includesCityRecipe?: boolean;
}

export const STATION_STAR_RECIPES: ReadonlyArray<StationStarRecipeConfig> = [
  {
    zoneId: 'second_oven',
    labelEs: 'Horneado de Autor (2º Horno)',
    labelEn: 'Artisan Hearth Star (2nd Oven)',
    stationShortEs: '2º Horno',
    stationShortEn: '2nd Oven',
    comboDescEs: 'Tandas dobles (-10% harina en 2ª charola) y +30% precio en alta demanda.',
    comboDescEn: 'Double batches (-10% flour on 2nd tray) & +30% price in high demand.',
    highDemandBonusPct: 30,
    productIds: ['baguette', 'hogaza', 'croissant', 'pretzel_artesanal'],
    includesCityRecipe: true,
  },
  {
    zoneId: 'coffee_bar',
    labelEs: 'Combo Café de Olla y Espresso',
    labelEn: 'Café de Olla & Espresso Star',
    stationShortEs: 'Barra Café',
    stationShortEn: 'Coffee Bar',
    comboDescEs: '+35% en bebidas en alta demanda y +15% extra en combos café + pan dulce.',
    comboDescEn: '+35% drink value in high demand & +15% extra on coffee + sweet bread combos.',
    highDemandBonusPct: 35,
    productIds: ['cafe_espresso', 'cappuccino', 'matcha_latte'],
  },
  {
    zoneId: 'cold_pastry_case',
    labelEs: 'Pastelería Fría Estrella',
    labelEn: 'Cold Pastry Showcase Star',
    stationShortEs: 'Pasteles Fríos',
    stationShortEn: 'Cold Pastries',
    comboDescEs: '+35% en pasteles fríos y repostería dulce durante horas pico o fila activa.',
    comboDescEn: '+35% on chilled pastries and sweets during rush hours or busy queues.',
    highDemandBonusPct: 35,
    productIds: ['tarta', 'brioche', 'canela', 'pan_chocolate'],
  },
];

export function getStationStarRecipeForProduct(
  pid: ProductId,
  unlockedZones: ReadonlyArray<BakeryFloorZoneId> | ReadonlySet<BakeryFloorZoneId>,
): StationStarRecipeConfig | null {
  const hasZone = (z: BakeryFloorZoneId) =>
    Array.isArray(unlockedZones)
      ? unlockedZones.includes(z)
      : (unlockedZones as ReadonlySet<BakeryFloorZoneId>).has(z);
  for (const cfg of STATION_STAR_RECIPES) {
    if (!hasZone(cfg.zoneId)) continue;
    if (cfg.productIds.includes(pid) || (cfg.includesCityRecipe && pid.startsWith('recipe_'))) {
      return cfg;
    }
  }
  return null;
}

export interface PriorityProductRecommendation {
  productId: ProductId;
  reason: 'urgent_out_of_stock' | 'star_high_demand' | 'featured_high_demand' | 'low_stock_star';
  bonusPct: number;
  stationZoneId: BakeryFloorZoneId | null;
  waitingCount: number;
  isHighDemand: boolean;
}

export interface CityChainBonusSummary {
  unlockedCities: number;
  activeBranches: number;
  developedBranches: number;
  incomeBonusPct: number;
  prestigeBonusPct: number;
  nextMilestoneEs: string;
  nextMilestoneEn: string;
}

export interface CareerStatsSummary {
  totalBreadsBaked: number;
  totalCustomersServed: number;
  bestServiceStreak: number;
  lifetimeRevenue: number;
  totalBatchesBaked: number;
  perfectBakesCount: number;
  nightsSurvived: number;
  unlockedCitiesCount: number;
  developedBranchesCount: number;
  topProductId: ProductId | null;
  topProductSold: number;
}

export interface CashPileEntity {
  id: string;
  source: 'register' | 'table';
  x: number;
  y: number;
  z: number;
  amount: number;
  billCount: number;
  createdAt: number;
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
  if (pid === 'league_masa_madre') return BAKERY_LAYOUT.displaySpots.hogaza;
  if (pid === 'league_croissant_oro') return BAKERY_LAYOUT.displaySpots.croissant;
  if (pid === 'league_milhojas_vainilla') return BAKERY_LAYOUT.displaySpots.brioche;
  if (pid === 'league_pastel_opera') return BAKERY_LAYOUT.displaySpots.tarta;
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
  // --- 4 Recetas Artesanales Exclusivas de Liga Competitiva (Alto Margen + XP + Reputación) ---
  league_masa_madre: {
    id: 'league_masa_madre',
    name: 'Pan de Masa Madre Rústico',
    shortName: 'Masa Madre Rústico',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.2,
    fairPrice: 16.5,
    minPrice: 10.0,
    maxPrice: 30.0,
    priceStep: 0.5,
    colorHex: '#b8682e',
    unlockedByDefault: false,
    requiredRankTier: 'masa_madre',
    bonusXpPerSale: 6,
    bonusRatingPerSale: 0.03,
  },
  league_croissant_oro: {
    id: 'league_croissant_oro',
    name: 'Croissant de Mantequilla Dorada',
    shortName: 'Croissant Oro',
    flourCost: 3,
    batchSize: 4,
    baseBakeTime: 6.6,
    fairPrice: 22.0,
    minPrice: 13.0,
    maxPrice: 38.0,
    priceStep: 0.5,
    colorHex: '#eab308',
    unlockedByDefault: false,
    requiredRankTier: 'hornero',
    bonusXpPerSale: 9,
    bonusRatingPerSale: 0.04,
  },
  league_milhojas_vainilla: {
    id: 'league_milhojas_vainilla',
    name: 'Milhojas de Vainilla',
    shortName: 'Milhojas',
    flourCost: 4,
    batchSize: 4,
    baseBakeTime: 7.4,
    fairPrice: 28.5,
    minPrice: 17.0,
    maxPrice: 48.0,
    priceStep: 0.5,
    colorHex: '#f59e0b',
    unlockedByDefault: false,
    requiredRankTier: 'panadero_artesanal',
    bonusXpPerSale: 12,
    bonusRatingPerSale: 0.05,
  },
  league_pastel_opera: {
    id: 'league_pastel_opera',
    name: 'Pastel Ópera de Oro',
    shortName: 'Pastel Ópera',
    flourCost: 4,
    batchSize: 3,
    baseBakeTime: 8.2,
    fairPrice: 36.0,
    minPrice: 22.0,
    maxPrice: 62.0,
    priceStep: 1.0,
    colorHex: '#d97706',
    unlockedByDefault: false,
    requiredRankTier: 'maestro_pastelero',
    bonusXpPerSale: 16,
    bonusRatingPerSale: 0.06,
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
    id: 'objOakBistroTable',
    category: 'tool',
    name: 'Mesa Bistró de Roble',
    description: 'Mesa clásica de madera para disfrutar pan caliente: +0.4s paciencia y +2% propina (hasta 20 unidades).',
    costMoney: 165,
    requiredLevel: 1,
    has3DModel: true,
    isSeating: true,
    bonusBadgeEs: '🪑 Mesa 2 Asientos · +0.4s Paciencia · +2% Propina',
    bonusBadgeEn: '🪑 2-Seat Table · +0.4s Patience · +2% Tips',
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

  // Paredes y Muros Arquitectónicos 3D (construcción, división de zonas y acabados de panadería)
  {
    id: 'wallRusticBlock',
    category: 'wall',
    name: 'Pared de Block Rústico',
    description:
      'Muro estructural 3D en block de piedra porosa y mortero artesanal con coronamiento de roble: delimita el obrador y otorga +2 pts de Capacidad/Estructura (hasta 12 tramos).',
    costMoney: 95,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    bonusBadgeEs: '🧱 Block Rústico PBR · +2 pts Estructura',
    bonusBadgeEn: '🧱 Rustic Block PBR · +2 Structure pts',
  },
  {
    id: 'wallArtisanBrick',
    category: 'wall',
    name: 'Ladrillo Artesanal',
    description:
      'Pared 3D de ladrillo cocido a fuego lento con zócalo crema y remate de terracota: realza el carácter tradicional del horno y suma +4 pts de Popularidad (hasta 12 tramos).',
    costMoney: 140,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    bonusBadgeEs: '🧱 Ladrillo Cocido PBR · +4 pts Popularidad',
    bonusBadgeEn: '🧱 Kiln Brick PBR · +4 Popularity pts',
  },
  {
    id: 'wallWarmStucco',
    category: 'wall',
    name: 'Estuco Cálido',
    description:
      'Muro 3D con revoque artesanal a la llana en tono vainilla-arena y lambrín inferior de nogal: ambiente acogedor que aporta +3 pts de Paciencia/Confort (hasta 12 tramos).',
    costMoney: 185,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    bonusBadgeEs: '🏛️ Estuco Artesanal · +3 pts Paciencia',
    bonusBadgeEn: '🏛️ Warm Stucco · +3 Patience pts',
  },
  {
    id: 'wallBakeryTile',
    category: 'wall',
    name: 'Azulejo / Cerámica de Panadería',
    description:
      'Pared 3D revestida en azulejo biselado esmaltado crema con cenefa terracota-turquesa y filete de latón: máxima higiene y brillo que suma +4 pts en Propinas (hasta 12 tramos).',
    costMoney: 240,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    bonusBadgeEs: '✨ Cerámica Esmaltada · +4 pts Propinas',
    bonusBadgeEn: '✨ Glazed Bakery Tile · +4 Tips pts',
  },
  {
    id: 'wallWindowCounter',
    category: 'wall',
    name: 'Pared con Ventanal / Mostrador',
    description:
      'Muro 3D con barra pasaplatos de mármol y roble, ventanal acristalado de ebanistería e iluminación cálida: conecta cocina y salón aportando +3 pts de Valor de Venta (hasta 12 tramos).',
    costMoney: 320,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    bonusBadgeEs: '🪟 Ventanal + Mostrador · +3 pts Valor Venta',
    bonusBadgeEn: '🪟 Window + Counter · +3 Sale Value pts',
  },
  {
    id: 'vipWallBlackMarbleGold',
    category: 'wall',
    name: 'Pared de Mármol Negro con Vetas de Oro',
    description:
      'Muro arquitectónico VIP tallado en mármol negro pulido con vetas de oro de 24k y molduras de latón cepillado. Exclusivo Boutique VIP (100% decorativo).',
    costMoney: 0,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 12,
    vipOnly: true,
    bonusBadgeEs: '👑 Exclusivo VIP · Mármol Negro & Oro',
    bonusBadgeEn: '👑 VIP Exclusive · Black Marble & Gold',
  },
  {
    id: 'vipOvenCrystalCopper',
    category: 'ornament',
    name: 'Horno de Cristal y Cobre Pulido',
    description:
      'Pieza escultórica VIP de exhibición en cobre martillado a espejo, bóveda de cristal panorámico y hogar cálido. Exclusivo Boutique VIP (100% decorativo).',
    costMoney: 0,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 2,
    vipOnly: true,
    bonusBadgeEs: '👑 Exclusivo VIP · Cobre & Cristal',
    bonusBadgeEn: '👑 VIP Exclusive · Copper & Crystal',
  },
  {
    id: 'vipGalaDisplayCase',
    category: 'ornament',
    name: 'Vitrina Iluminada de Gala',
    description:
      'Vitrina de alta repostería sobre pedestal de mármol negro con herrajes dorados e iluminación cálida de galería. Exclusivo Boutique VIP (100% decorativo).',
    costMoney: 0,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 2,
    vipOnly: true,
    bonusBadgeEs: '👑 Exclusivo VIP · Vitrina de Gala',
    bonusBadgeEn: '👑 VIP Exclusive · Gala Showcase',
  },
  {
    id: 'vipNeonSign',
    category: 'ornament',
    name: 'Letrero Neón VIP',
    description:
      'Tótem de nogal oscuro y latón dorado con emblema luminoso VIP en neón ámbar de alta nitidez. Exclusivo Boutique VIP (100% decorativo).',
    costMoney: 0,
    requiredLevel: 1,
    has3DModel: true,
    maxQuantity: 2,
    vipOnly: true,
    bonusBadgeEs: '👑 Exclusivo VIP · Neón Dorado',
    bonusBadgeEn: '👑 VIP Exclusive · Golden Neon',
  },
];

export const FLOUR_PACK_KG = 25;
export const FLOUR_PACK_COST = 28;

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
  const safeLv = Math.max(1, Math.min(999, Math.floor(Number.isFinite(level) ? level : 1)));
  if (safeLv <= XP_LEVEL_THRESHOLDS.length) {
    return XP_LEVEL_THRESHOLDS[safeLv - 1];
  }
  const base = XP_LEVEL_THRESHOLDS[XP_LEVEL_THRESHOLDS.length - 1];
  const extraSteps = safeLv - XP_LEVEL_THRESHOLDS.length;
  // Escala exponencial controlada hasta nivel 10, luego curva suave acotada para evitar Infinity en nivel 100+
  if (extraSteps <= 5) {
    return Math.round((base * Math.pow(2.0, extraSteps)) / 100) * 100;
  }
  const cap10 = Math.round((base * Math.pow(2.0, 5)) / 100) * 100;
  const tailSteps = extraSteps - 5;
  return Math.min(25_000_000, cap10 + tailSteps * 45_000 + Math.round(Math.pow(tailSteps, 1.35) * 4_500));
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

export const SEASONAL_THEMES_CATALOG: ReadonlyArray<SeasonalThemeConfig> = [
  {
    id: 'sweet_harvest',
    icon: '🥐',
    nameEs: 'Temporada de Pan Dulce Artesanal',
    nameEn: 'Artisan Sweet Pastry Season',
    shortEs: 'Pan Dulce',
    shortEn: 'Sweet Pastry',
    descriptionEs: 'Mayor demanda de pan dulce y pastelería suave con propinas extra.',
    descriptionEn: 'Higher cravings for sweet pastries and brioche with bonus tips.',
    accentHex: '#be185d',
    bgHex: '#fdf2f8',
    tipBonusPct: 18,
    specialGuestBoostPct: 14,
    guestPersonalityBias: 'sweet_craving',
    favoredProducts: ['croissant', 'canela', 'brioche', 'pan_chocolate', 'tarta'],
    daysPerCycle: 2,
  },
  {
    id: 'iced_coffee_fest',
    icon: '☕',
    nameEs: 'Época de Café Frío y Barra',
    nameEn: 'Iced Coffee & Café Season',
    shortEs: 'Café y Barra',
    shortEn: 'Coffee Season',
    descriptionEs: 'Más amantes del café y visitas en mesa que dejan mejores propinas en bebidas.',
    descriptionEn: 'More coffee enthusiasts and dine-in guests tipping extra on drinks.',
    accentHex: '#0369a1',
    bgHex: '#f0f9ff',
    tipBonusPct: 20,
    specialGuestBoostPct: 16,
    guestPersonalityBias: 'coffee_lover',
    favoredProducts: ['cafe_espresso', 'cappuccino', 'matcha_latte'],
    daysPerCycle: 2,
  },
  {
    id: 'celebration_loaves',
    icon: '🎉',
    nameEs: 'Festival del Pan de Celebración',
    nameEn: 'Celebration Loaves Festival',
    shortEs: 'Pan de Fiesta',
    shortEn: 'Celebration',
    descriptionEs: 'Atrae paladares festivos y gourmets con propinas extra en hogazas y receta local.',
    descriptionEn: 'Draws festive and gourmet guests paying extra tips on loaves & city specialties.',
    accentHex: '#b45309',
    bgHex: '#fffbeb',
    tipBonusPct: 18,
    specialGuestBoostPct: 15,
    guestPersonalityBias: 'birthday',
    favoredProducts: ['baguette', 'hogaza', 'tarta', 'pretzel_artesanal'],
    includesCitySignature: true,
    daysPerCycle: 2,
  },
  {
    id: 'golden_spices',
    icon: '✨',
    nameEs: 'Ciclo de Especias y Masa Dorada',
    nameEn: 'Golden Spice & Crust Cycle',
    shortEs: 'Especias',
    shortEn: 'Golden Spice',
    descriptionEs: 'Destacan sabores especiados, canela, cacao y masa rústica recién horneada.',
    descriptionEn: 'Spiced cinnamon, rich cocoa, and rustic golden loaves draw generous tips.',
    accentHex: '#7c2d12',
    bgHex: '#fff7ed',
    tipBonusPct: 16,
    specialGuestBoostPct: 12,
    guestPersonalityBias: 'generous_foodie',
    favoredProducts: ['canela', 'hogaza', 'brioche', 'pan_chocolate'],
    daysPerCycle: 2,
  },
];

export function getSeasonalThemeForDay(
  dayNumber: number,
  countryCode: string,
): SeasonalThemeConfig {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  let cityHash = 0;
  const code = (countryCode || 'mx').toLowerCase();
  for (let i = 0; i < code.length; i++) {
    cityHash += code.charCodeAt(i);
  }
  const daysPerCycle = 2;
  const cycleIdx = Math.floor((safeDay - 1) / daysPerCycle);
  const themeIdx = (cycleIdx + (cityHash % SEASONAL_THEMES_CATALOG.length)) % SEASONAL_THEMES_CATALOG.length;
  return SEASONAL_THEMES_CATALOG[themeIdx] ?? SEASONAL_THEMES_CATALOG[0];
}

export function isProductInSeason(
  productId: ProductId,
  seasonOrId: SeasonalThemeConfig | SeasonalThemeId,
  countryCode?: string,
): boolean {
  const cfg =
    typeof seasonOrId === 'string'
      ? SEASONAL_THEMES_CATALOG.find((s) => s.id === seasonOrId)
      : seasonOrId;
  if (!cfg) return false;
  if (cfg.favoredProducts.includes(productId)) return true;
  if (cfg.includesCitySignature) {
    if (countryCode) {
      if (productId === getCountryRecipeId(countryCode)) return true;
    } else if (isCountryRecipeId(productId)) {
      return true;
    }
  }
  return false;
}

export function createDefaultReputationMetrics(): ReputationMetrics {
  return {
    freshServiceCount: 0,
    cleanNightsCount: 0,
    abandonedQueueCount: 0,
    spoilageEventsCount: 0,
    theftsSufferedCount: 0,
    recentReviews: [],
  };
}

export function getReputationSummary(
  rawRating: number,
  metrics?: ReputationMetrics,
): ReputationSummary {
  const rating = Math.round(Math.max(1, Math.min(5, rawRating || 3.2)) * 100) / 100;
  let tierId: ReputationTierId = 'emerging';
  let tierNameEs = 'Panadería Emergente';
  let tierNameEn = 'Rising Bakery';
  let nextTierHintEs = 'Alcanza 3.60★ para Favorita del Barrio (+8% propinas).';
  let nextTierHintEn = 'Reach 3.60★ for Neighborhood Favorite (+8% tips).';
  let tipBonusPct = 0;
  let demandingBonusPct = 0;
  let patienceFactor = 1.0;

  if (rating >= 4.75) {
    tierId = 'gourmet_icon';
    tierNameEs = 'Ícono Gourmet Local';
    tierNameEn = 'Local Gourmet Icon';
    nextTierHintEs = '¡Máximo prestigio local alcanzado! Clientes gourmet dejan mejores propinas.';
    nextTierHintEn = 'Peak local prestige reached! Gourmet guests leave top tips.';
    tipBonusPct = 24;
    demandingBonusPct = 22;
    patienceFactor = 0.93;
  } else if (rating >= 4.2) {
    tierId = 'renowned';
    tierNameEs = 'Prestigio Reconocido';
    tierNameEn = 'Renowned Craft';
    nextTierHintEs = 'Alcanza 4.75★ para Ícono Gourmet Local (+24% propinas).';
    nextTierHintEn = 'Reach 4.75★ for Local Gourmet Icon (+24% tips).';
    tipBonusPct = 16;
    demandingBonusPct = 15;
    patienceFactor = 0.96;
  } else if (rating >= 3.6) {
    tierId = 'neighborhood';
    tierNameEs = 'Favorita del Barrio';
    tierNameEn = 'Neighborhood Favorite';
    nextTierHintEs = 'Alcanza 4.20★ para Prestigio Reconocido (+16% propinas).';
    nextTierHintEn = 'Reach 4.20★ for Renowned Craft (+16% tips).';
    tipBonusPct = 8;
    demandingBonusPct = 8;
    patienceFactor = 0.98;
  }

  const safeMetrics: ReputationMetrics = metrics
    ? {
        freshServiceCount: Math.max(0, Math.floor(metrics.freshServiceCount || 0)),
        cleanNightsCount: Math.max(0, Math.floor(metrics.cleanNightsCount || 0)),
        abandonedQueueCount: Math.max(0, Math.floor(metrics.abandonedQueueCount || 0)),
        spoilageEventsCount: Math.max(0, Math.floor(metrics.spoilageEventsCount || 0)),
        theftsSufferedCount: Math.max(0, Math.floor(metrics.theftsSufferedCount || 0)),
        recentReviews: Array.isArray(metrics.recentReviews) ? metrics.recentReviews.slice(0, 4) : [],
      }
    : createDefaultReputationMetrics();

  return {
    rating,
    score: rating,
    tierId,
    tierNameEs,
    tierNameEn,
    tierLabelEs: tierNameEs,
    tierLabelEn: tierNameEn,
    nextTierHintEs,
    nextTierHintEn,
    tipBonusPct,
    demandingBonusPct,
    patienceFactor,
    metrics: safeMetrics,
  };
}



/**
 * @file BakerySimulation.ts
 * @description Simulación lógica completa de "Miga Mia" / "Boulangerie Sol":
 * - Flujo continuo de clientes y navegación con umbral de puerta único
 * - Colocación exacta de objetos, sobremesa (tabletop) y presets de diseño clonados
 * - Sistema de contratación y asignación de personal con rasgos aleatorios
 * - Sistema antirrobo aleatorio y alertas en tiempo real
 * - Ciclo de 24 horas continuo (6 min por día) con resumen diario a las 00:00
 * - Investigación de recetas y bebidas de especialidad con maestría por niveles (Nv. 1-5)
 * - Encargos especiales / catering masivo para eventos de la ciudad
 * - Persistencia por usuario y por ciudad con retrocompatibilidad
 */

import {
  ACHIEVEMENTS_CATALOG,
  AchievementItem,
  ActiveBoosts,
  AdRewardType,
  AWNING_STYLES_CATALOG,
  AwningStyleId,
  BAKERY_LAYOUT,
  BakeryExpansionMetrics,
  BakeryFloorZoneId,
  BakerySaveData,
  BakerySnapshot,
  BakeryWasteSummary,
  CareerStatsSummary,
  CashPileEntity,
  CityChainBonusSummary,
  FLOOR_ZONES_CATALOG,
  getHelperSkillUpgradeCost,
  getStationStarRecipeForProduct,
  MAX_HELPER_SKILL_LEVEL,
  canPlaceMovableInPatio,
  canPlaceMovableOnSidewalk,
  CATERING_UNLOCK_LEVEL,
  CateringOrder,
  CateringOrderItem,
  CityBranchSummary,
  CityDuelConfig,
  CityPlacementSaveState,
  CORE_MOVABLE_IDS,
  CORE_PRODUCT_IDS,
  CoreMovableId,
  COUNTRY_RECIPE_IDS,
  CountryRecipeId,
  CustomerEntity,
  CustomerReaction,
  CustomerReviewPayload,
  CustomerReviewReason,
  CustomerReviewSentiment,
  CustomerState,
  CustomerPersonality,
  CustomerTier,
  CustomerVisitMode,
  DailySpecialBoardState,
  DailySpecialPromoMode,
  DEFAULT_CORE_PLACEMENTS,
  DEFAULT_MOVABLE_PLACEMENTS,
  DEFAULT_SHOP_ITEM_PLACEMENTS,
  DeliveryRiderEntity,
  EndOfDayAlmostThereGoal,
  EndOfDaySummary,
  EquipmentStationKey,
  EquipmentStationStatus,
  EquipmentWearState,
  EquipmentWearSummary,
  EXPANSION_STAGES,
  FlashCravingOrder,
  FLOOR_STYLES_CATALOG,
  FloorStyleId,
  HappyHourComboState,
  FLOUR_PACK_COST,
  FLOUR_PACK_KG,
  FurnitureLayoutPreset,
  getBakeryExpansionMetrics,
  getBaseMovableId,
  getCountryRecipeId,
  getDisplaySpotForProduct,
  getMovableInstanceNumber,
  getMovableItemBonusPct,
  getMovableItemUpgradeCost,
  getMovableItemUpgradeStatInfo,
  getMovableRelocationCost,
  getNextArtisanMachineUnlockLevel,
  getObjectFootprintCells,
  getObjectWorldCenter,
  getPatioGridBounds,
  getShopItemAllInstanceIds,
  getShopItemLevelCap,
  getShopItemMaxQuantity,
  getSidewalkGridBounds,
  getTableSurfaceHeight,
  getXpRequiredForLevel,
  GoldenRewardId,
  GOLDEN_SHOP_CATALOG,
  hasOwnedShopBaseItem,
  HiredStaffMember,
  INITIAL_CORE_PLACEMENTS,
  isDoorReservedCell,
  isProductEligibleForOrders,
  isProgressiveArtisanMachine,
  isShopItemId,
  isSidewalkBlockedCell,
  isTableSurfaceMovable,
  isTabletopMovable,
  LAYOUT_PRESET_SLOTS,
  LayoutPresetSlotId,
  LocalContractOffer,
  LocalContractsSnapshot,
  LocalContractsState,
  MAX_CITY_LEVEL,
  MAX_EXPANSION_LEVEL,
  MAX_MOVABLE_ITEM_LEVEL,
  MissionItem,
  MovableItemStatKind,
  MovableObjectId,
  NavigationObstacleBox,
  NoticeSpec,
  OvenBakeStage,
  OvenBatch,
  getOvenBatchStage,
  HygieneInspectionStatus,
  HygieneSummary,
  PARKING_COST,
  PATIO_COSTS,
  PatioSide,
  PlacedItemTransform,
  PlacementValidationReason,
  PRESTIGE_BONUS_PER_CITY_PCT,
  PriorityProductRecommendation,
  RegularNeighborState,
  computePriceForTier,
  createDefaultReputationMetrics,
  getPricingTierFromRatio,
  getReputationSummary,
  getSeasonalThemeForDay,
  isProductInSeason,
  PricingTier,
  LEAGUE_PRODUCT_IDS,
  LeagueProductId,
  LeagueRecipeRankTier,
  ProductId,
  ProductMarginWasteSnapshot,
  PRODUCTS_CATALOG,
  ProductState,
  ProductWasteStat,
  PROMOTER_SKINS_CATALOG,
  PromoterSkinId,
  ReputationMetrics,
  ReputationSummary,
  SALON_SEATING_UNLOCK_LEVEL,
  SeasonalSpecialtySnapshot,
  STATION_STAR_RECIPES,
  SecurityUpgradeId,
  SessionMissionItem,
  ShiftMiniGoal,
  ShiftMiniGoalKind,
  ShopItemId,
  SHOP_ITEMS_CATALOG,
  SIDE_MISSIONS_TEMPLATES,
  SimEvent,
  SimSpeed,
  SpecialtyProductId,
  SPECIALTY_PRODUCT_IDS,
  STAFF_HIRE_COSTS,
  STAFF_SECURITY_UNLOCK_LEVEL,
  StaffMoraleMood,
  StaffRole,
  StaffVisualState,
  StaffWageBreakdownItem,
  STORE_ITEM_FEE_USD,
  STORY_MISSIONS_TEMPLATES,
  TakeawayComboOrder,
  TakeawaySpecialTouchKind,
  ThiefEntity,
  UpgradeId,
  UPGRADES_CATALOG,
  UrgentOrderSummary,
  WallColorId,
  WALL_COLORS_CATALOG,
} from '../types/bakery';
import { BAKERY_CAST } from '../data/bakeryCast';
import {
  getLoyaltyTierSpec,
  normalizeRegularNeighborsList,
  REGULAR_LOYALTY_TIERS,
} from '../data/neighborhoodRegulars';
import {
  buildCityChallengeForWorld,
  getCityMarketProfile,
  getUnlockedCitiesForLevel,
  getWorldCityByCode,
  STARTING_COUNTRY_CODE,
  WORLD_CITIES,
} from '../data/worldCities';
import { WorldTravelSummary } from '../components/WorldTravelOverlay';
import { StorySceneChoiceEffect } from '../types/story';
import { adjustStockSafe, clampStockValue } from '../utils/inventorySafe';
import {
  BAKER_UNIFORM_STYLES,
  BAKERY_SKINS_CATALOG,
  BakerySkinId,
  BakerUniformStyleId,
  calculateEarnableGoldenCrumbs,
  DYNAMIC_WEATHER_CONFIG,
  DynamicWeatherId,
  getBakerySkinConfig,
  getBakerGoldenChancePct,
  getBakerSecondsPerBread,
  getBakerTrayExtraBreads,
  getBaristaBrewSeconds,
  getBaristaTicketBonusPct,
  getBaristaTipBonusPct,
  getCashierQueuePatienceBonusPct,
  getCashierServeSeconds,
  getCashierTipBonusPct,
  getPrincipalSkillUpgradeCost,
  getServiceStreakTipMultiplier,
  GlobalExportOrder,
  GOLDEN_CRUMB_BONUS_PCT_PER_UNIT,
  MAX_PRINCIPAL_SKILL_LEVEL,
  PerfectBakeOpportunity,
  PrincipalBakerId,
  PrincipalBakerProfile,
  SECRET_RECIPES_CATALOG,
  SecretRecipeId,
  VipCriticOrder,
  VipRewardChestPayload,
} from '../data/expansionV11';
import { leaderboardService } from '../services/leaderboardService';
import {
  CHEF_OUTFITS_CATALOG,
  ChefOutfitId,
  DEFAULT_CHEF_OUTFIT,
  DEFAULT_FACADE_PLANTER_STYLE,
  DEFAULT_FACADE_SIGN_STYLE,
  FACADE_PLANTER_STYLES_CATALOG,
  FACADE_SIGN_STYLES_CATALOG,
  FacadePlanterStyleId,
  FacadeSignStyleId,
  isValidChefOutfitId,
  isValidFacadePlanterStyleId,
  isValidFacadeSignStyleId,
  meetsStyleUnlockRequirement,
} from '../services/chefStyleService';
import { BakeryRankTier } from '../services/rankedEloService';

const MAX_CUSTOMERS = 12;
const MAX_REGISTER_QUEUE = 6;
const MAX_DELIVERY_RIDERS = 2;
const SECONDS_PER_FULL_DAY = 360; // 6 minutos reales = 24 horas en el juego
const OPERATING_COST_INTERVAL = 30; // Cada 30s de simulación

const STAFF_TRAITS: Array<{ name: string; bonusPercent: number }> = [
  { name: 'Rápido', bonusPercent: 8 },
  { name: 'Eficiente', bonusPercent: 10 },
  { name: 'Carismático', bonusPercent: 12 },
  { name: 'Experto', bonusPercent: 15 },
  { name: 'Puntual', bonusPercent: 6 },
  { name: 'Meticuloso', bonusPercent: 9 },
];

export class BakerySimulation {
  // --- Metadatos y progresión ---
  bakeryName = 'Miga Mia';
  bakeryTagCode = '';
  currentCountryCode: string = STARTING_COUNTRY_CODE;
  /** Incrementa en cada cambio de ciudad/mapa o carga de partida para limpiar y reencuadrar la escena 3D */
  cityTransitionNonce = 0;
  visitedCountries: string[] = [STARTING_COUNTRY_CODE];
  conqueredCountries: string[] = [];
  seenUnlockedCountries: string[] = [STARTING_COUNTRY_CODE];

  level = 1;
  xp = 0;
  cityMastered = false;
  money = 190;
  goldenTickets = 5;
  flourKg = 25;
  maxFlourKg = 60;
  popularity = 65;
  bakeryRating = 3.2;

  isOpen = true;
  speed: SimSpeed = 1;
  expansionLevel = 0;
  patioLeftUnlocked = false;
  patioRightUnlocked = false;
  parkingUnlocked = false;
  wallColorId: WallColorId = 'cream_vanilla';
  unlockedWallColors: Set<WallColorId> = new Set(['cream_vanilla']);
  floorStyleId: FloorStyleId = 'classic_checker';
  unlockedFloorStyles: Set<FloorStyleId> = new Set(['classic_checker']);
  awningStyleId: AwningStyleId = 'classic_boulangerie';
  unlockedAwningStyles: Set<AwningStyleId> = new Set(['classic_boulangerie']);
  chefOutfitId: ChefOutfitId = DEFAULT_CHEF_OUTFIT;
  unlockedChefOutfits: Set<ChefOutfitId> = new Set([DEFAULT_CHEF_OUTFIT]);
  facadeSignStyleId: FacadeSignStyleId = DEFAULT_FACADE_SIGN_STYLE;
  unlockedFacadeSignStyles: Set<FacadeSignStyleId> = new Set([DEFAULT_FACADE_SIGN_STYLE]);
  facadePlanterStyleId: FacadePlanterStyleId = DEFAULT_FACADE_PLANTER_STYLE;
  unlockedFacadePlanterStyles: Set<FacadePlanterStyleId> = new Set([DEFAULT_FACADE_PLANTER_STYLE]);
  shiftMiniGoals: ShiftMiniGoal[] = [];
  cleanliness = 100;
  unlockedFloorZones: Set<BakeryFloorZoneId> = new Set();
  cashPiles: CashPileEntity[] = [];
  private cashPileCounter = 0;

  // --- Mejoras y Tienda ---
  upgrades: Record<UpgradeId, number> = {
    ovenSpeed: 0,
    displayCapacity: 0,
    bakerAssistant: 0,
    cashierBot: 0,
    autoRestock: 0,
    tartaRecipe: 0,
    cafeSeating: 0,
    sanitationCare: 0,
  };
  unlockedRewards: Set<GoldenRewardId> = new Set();
  ownedShopItems: Set<ShopItemId> = new Set();
  storedShopItems: ShopItemId[] = [];
  storedMovableObjects: MovableObjectId[] = [];
  placedObjects: Map<MovableObjectId, PlacedItemTransform> = new Map();
  cityItemLevels: Record<string, Partial<Record<MovableObjectId, number>>> = {};
  cityLayouts: Record<string, CityPlacementSaveState> = {};
  layoutPresets: Partial<Record<LayoutPresetSlotId, FurnitureLayoutPreset>> = {};
  activeLayoutPreset: LayoutPresetSlotId | null = null;
  placementVersion = 1;

  // --- Productos y Recetas ---
  products: Record<ProductId, ProductState> = {} as Record<ProductId, ProductState>;
  activeBatches: OvenBatch[] = [];
  batchCounter = 0;
  dailyFeaturedProductId: ProductId = 'croissant';
  dailySpecialBoard: DailySpecialBoardState = {
    productIds: ['baguette'],
    promoMode: 'discount_15',
    updatedAtDay: 1,
    attractedCountToday: 0,
    clearedStockCountToday: 0,
  };
  cityRegularNeighbors: Record<string, RegularNeighborState[]> = {};

  // --- Encargos Especiales / Catering ---
  cateringOrder: CateringOrder | null = null;
  cateringSpawnTimer = 45;

  // --- Pedidos para llevar (Takeaway) ---
  activeTakeawayOrder: TakeawayComboOrder | null = null;
  takeawaySpawnTimer = 14;

  // --- Personal y Seguridad Antirrobo ---
  hiredStaff: HiredStaffMember[] = [];
  securityUpgrades: Record<SecurityUpgradeId, number> = {
    alarm: 0,
    cameras: 0,
    reinforced_locks: 0,
    guard: 0,
  };
  activeThief: ThiefEntity | null = null;
  thiefSpawnTimer = 75;

  // --- Reloj de 24 horas y ciclo día/noche ---
  clockSeconds = 120; // 08:00 AM al inicio
  dayNumber = 1;
  dayGrossSales = 0;
  dayBakerySales = 0;
  dayCafeSales = 0;
  dayVendingSales = 0;
  private vendingSaleTimer = 14;
  private vendingCycleIndex = 0;
  dayStaffWages = 0;
  dayTheftLosses = 0;
  dayIngredientCosts = 0;
  dayUnitsSold = 0;
  dayTipsEarned = 0;
  dayThievesFoiled = 0;
  daySecurityBonus = 0;
  nightHadTheftLoss = false;
  lastDaySummary: EndOfDaySummary | null = null;
  lastDaySummaryNonce = 0;

  // --- Energía/Ánimo del Personal y Turno Extendido ---
  staffEnergy = 100;
  staffMoraleBoostSeconds = 0;
  staffLastDayInRed = false;
  extendedShiftEnabled = false;
  dayExtendedShiftPaid = false;
  dayExtendedShiftCost = 0;

  // --- Entidades en pantalla ---
  customers: CustomerEntity[] = [];
  deliveryRiders: DeliveryRiderEntity[] = [];
  pendingEvents: SimEvent[] = [];
  staff: StaffVisualState = {
    bakerActive: false,
    bakerX: BAKERY_LAYOUT.bakerHome.x,
    bakerZ: BAKERY_LAYOUT.bakerHome.z,
    bakerRotY: 0,
    bakerTask: 'idle',
    bakerWalkPhase: 0,
    cashierActive: false,
    cashierX: BAKERY_LAYOUT.cashierSpot.x,
    cashierZ: BAKERY_LAYOUT.cashierSpot.z,
    cashierRotY: 0,
    cashierWorking: false,
    cashierBobPhase: 0,
    cashierWalkPhase: 0,
    cashierTask: 'idle',
    baristaActive: false,
    baristaX: 3.0,
    baristaZ: -0.35,
    baristaRotY: 0,
    baristaTask: 'idle',
    baristaWalkPhase: 0,
    serverActive: false,
    serverX: 1.85,
    serverZ: 1.45,
    serverRotY: 0,
    serverTask: 'idle',
    serverWalkPhase: 0,
    cleanerActive: false,
    cleanerX: -2.95,
    cleanerZ: 1.85,
    cleanerRotY: 0.4,
    cleanerTask: 'idle',
    cleanerWalkPhase: 0,
    promoterActive: false,
    promoterX: -2.45,
    promoterZ: 5.78,
    promoterRotY: 0.25,
    promoterTask: 'idle',
    promoterSkinId: 'classic_flyer',
    guardActive: false,
    guardOnDuty: false,
    guardX: -3.4,
    guardZ: 5.15,
    guardRotY: Math.PI / 2,
    guardTask: 'idle',
    guardWalkPhase: 0,
  };

  promoterSkinId: PromoterSkinId = 'classic_flyer';
  unlockedPromoterSkins: Set<PromoterSkinId> = new Set(['classic_flyer']);

  private bakerAiPhase: 'idle' | 'to_oven' | 'baking' | 'to_display' = 'idle';
  private bakerTargetOvenIdx = 0;
  private bakerTargetProduct: ProductId | null = null;
  private bakerPendingRestock = false;
  private bakerWaitTimer = 0;
  private cashierTargetCustomerId: string | null = null;
  private baristaBrewTimer = 0;
  private coffeeBarAutoTimer = 0;
  private serverWorkTimer = 0;
  private serverTargetCustomerId: string | null = null;
  private cleanerPatrolIdx = 0;
  private cleanerSweepTimer = 0;
  private cleanerCooldown = 0;
  private guardPatrolDir = 1;

  // --- Expansión v1.1: Skins, Clima Dinámico, Recetas Secretas, QTE y Prestigio ---
  activeSkinId: BakerySkinId = 'classic_brick';
  unlockedSkins: Set<BakerySkinId> = new Set(['classic_brick']);
  weatherId: DynamicWeatherId = 'sunny';
  weatherRemainingSeconds = DYNAMIC_WEATHER_CONFIG.sunny.defaultDurationSec;
  weatherDurationSeconds = DYNAMIC_WEATHER_CONFIG.sunny.defaultDurationSec;
  unlockedSecretRecipes: Set<SecretRecipeId> = new Set();
  goldenCrumbs = 0;
  prestigeResetCount = 0;
  perfectBakesCount = 0;
  perfectBakeOpportunity: PerfectBakeOpportunity | null = null;
  private perfectBakeCooldown = 0;
  nightsSurvived = 0;
  thievesFoiled = 0;
  nightsSecured = 0;
  lifetimeRevenueAllCycles = 0;
  careerBreadsBaked = 0;
  careerCustomersServed = 0;
  careerBestStreak = 0;
  dailyPlayStreak = 0;
  bestFlashCombo = 0;
  private dayBestFlashCombo = 0;
  private flashComboCount = 0;
  private flashComboTimer = 0;
  private readonly flashComboMaxTimer = 14;
  private activeFlashOrder: FlashCravingOrder | null = null;
  private flashOrderCooldown = 14;
  private flashOrderSeq = 0;
  private productStockAgeSec: Partial<Record<ProductId, number>> = {};
  private activeClearanceProductIds: Set<ProductId> = new Set();
  private productWasteStats: Partial<Record<ProductId, ProductWasteStat>> = {};
  private dayClearanceRescuedUnits = 0;
  private dayWasteUnits = 0;
  private dayWasteCost = 0;
  private wasteNoticeCooldown = 0;
  private lastClockHour = 8;

  // --- Contratos locales recurrentes y desgaste/mantenimiento preventivo de estaciones ---
  equipmentWear: EquipmentWearState = {
    ovens: 0,
    coffeeBar: 0,
    displays: 0,
    register: 0,
  };
  localContracts: LocalContractsState = {
    offers: [],
    activeContract: null,
    loyaltyStreak: 0,
    completedToday: 0,
    totalCompleted: 0,
    missedTotal: 0,
    lastOfferDay: 1,
  };
  private localContractSeq = 1;

  // --- Reputación local detallada, temporadas rotativas y caché de colisiones ---
  reputationMetrics: ReputationMetrics = createDefaultReputationMetrics();
  private reputationReviewSeq = 1;
  private navCacheVersion = -1;
  private navOccupiedCells: Set<string> = new Set();
  private navObstacleBoxes: NavigationObstacleBox[] = [];

  // --- Higiene por mesa e inspecciones sanitarias sorpresa ---
  private tableDirtMap: Map<MovableObjectId, number> = new Map();
  private hygieneInspectionStatus: HygieneInspectionStatus = 'none';
  private hygieneInspectionTimer = 0;
  private hygieneInspectionCooldown = 95;
  private hygieneInspectionFine = 0;
  private hygieneInspectionNonce = 0;
  private hygieneInspectionsPassed = 0;
  private hygieneInspectionsFailed = 0;
  private tableTrafficDirtTimer = 0;

  // --- Expansión v1.2: Panaderos Principales, Crítico VIP, Súper Panadería Central, Racha y x3 ---
  principalBakers: Record<PrincipalBakerId, PrincipalBakerProfile> = {
    master_baker: {
      id: 'master_baker',
      speedLevel: 1,
      carryLevel: 1,
      charismaLevel: 1,
      uniformStyle: 'match_skin',
    },
    master_cashier: {
      id: 'master_cashier',
      speedLevel: 1,
      carryLevel: 1,
      charismaLevel: 1,
      uniformStyle: 'match_skin',
    },
    master_barista: {
      id: 'master_barista',
      speedLevel: 1,
      carryLevel: 1,
      charismaLevel: 1,
      uniformStyle: 'match_skin',
    },
  };
  activeVipCritic: VipCriticOrder | null = null;
  pendingVipChest: VipRewardChestPayload | null = null;
  private vipCriticSpawnTimer = 38;
  activeExportOrder: GlobalExportOrder | null = null;
  private exportOrderSpawnTimer = 18;
  serviceStreak = 0;
  festiveStreakRemaining = 0;
  festiveStreakNonce = 0;
  private lastBatchFinishMs = 0;
  perfectFreshCharges = 0;
  perfectFreshProductId: ProductId | null = null;

  // --- Métricas económicas y misiones ---
  economy = {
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
    dayNumber: 1,
    currentHappyStreak: 0,
    bestHappyStreak: 0,
    totalBreadsBaked: 0,
    patioGuestsServed: 0,
    deliveriesCompleted: 0,
    takeawayOrdersCompleted: 0,
  };

  storyMissions: MissionItem[] = [];
  dailyMissions: MissionItem[] = [];
  sideMissions: MissionItem[] = [];
  achievements: AchievementItem[] = [];
  sessionMissions: SessionMissionItem[] = [];

  // --- Duelo y avisos ---
  duelTriggerNonce = 0;
  rushHourNonce = 0;
  vipReviewNonce = 0;
  lastVipReview = null;
  customerReviewNonce = 0;
  lastCustomerReview: CustomerReviewPayload | null = null;
  lastNotice: string | null = null;
  lastNoticeSpec: NoticeSpec | null = null;

  activeBoosts: ActiveBoosts = {
    doubleRevenue: 0,
    turboOven: 0,
    vipMagnet: 0,
  };

  comboStreak = 0;
  comboMultiplier = 1;
  rushHourActive = false;
  rushHourRemaining = 0;
  rushHourDuration = 25;
  rushHourCooldown = 120;

  private customerSpawnTimer = 1.5;
  private deliverySpawnTimer = 15;
  private operatingCostTimer = OPERATING_COST_INTERVAL;

  constructor() {
    this.initDefaultProducts();
    this.initDefaultPlacements();
    this.initMissionsAndAchievements();
    this.syncLevelUnlocks();
    this.updateDailyFeaturedProduct();
  }

  /**
   * Comprueba si un producto/receta/bebida puede ser solicitado por clientes,
   * pedidos para llevar, catering o misiones: exige nivel alcanzado, receta
   * desbloqueada/investigada y máquina requerida comprada.
   */
  isProductOrderable(pid: ProductId): boolean {
    return isProductEligibleForOrders(
      pid,
      this.level,
      this.products[pid],
      this.ownedShopItems,
      this.currentCountryCode,
    );
  }

  getPrestigeBonusPct(): number {
    return this.conqueredCountries.length * PRESTIGE_BONUS_PER_CITY_PCT;
  }

  isHighDemandActive(): boolean {
    if (this.rushHourActive || this.weatherId === 'festival') return true;
    let activeQueue = 0;
    for (let i = 0; i < this.customers.length; i++) {
      const st = this.customers[i].state;
      if (st === 'queuing' || st === 'paying') {
        activeQueue++;
        if (activeQueue >= 2) return true;
      }
    }
    return false;
  }

  getCityChainBonusSummary(
    precomputedSummary?: Record<string, CityBranchSummary>,
    precomputedUnlocked?: string[],
  ): CityChainBonusSummary {
    const unlockedCities = (precomputedUnlocked ?? this.getUnlockedCountryCodes()).length;
    const summary = precomputedSummary ?? this.buildCityProgressSummary();
    const branches = Object.values(summary);
    const activeBranches = Math.max(1, branches.length);
    const developedBranches = branches.filter(
      (b) =>
        b.level >= 2 ||
        (b.staffCount ?? 0) >= 1 ||
        (b.zonesCount ?? 0) >= 1 ||
        (b.expansionLevel ?? 0) >= 1,
    ).length;

    const cityUnlockBonus = Math.min(40, Math.max(0, unlockedCities - 1) * 4);
    const branchDevBonus = Math.min(30, developedBranches * 3);
    const incomeBonusPct = cityUnlockBonus + branchDevBonus;
    const prestigeBonusPct = Math.round(incomeBonusPct * 0.5);

    const nextMilestoneEs =
      unlockedCities <= 1
        ? 'Desbloquea tu 2ª ciudad (+4% cadena) o mejora tu sucursal actual (+3%).'
        : developedBranches < unlockedCities
          ? `Mejora ${unlockedCities - developedBranches} sucursal(es) desbloqueada(s) a Nv.2 o con zona/equipo (+3% c/u).`
          : 'Desbloquea nuevas ciudades en el mapa para seguir acumulando +4% por sucursal.';
    const nextMilestoneEn =
      unlockedCities <= 1
        ? 'Unlock a 2nd city (+4% chain) or develop your current branch (+3%).'
        : developedBranches < unlockedCities
          ? `Upgrade ${unlockedCities - developedBranches} unlocked branch(es) to Lv.2 or add a zone/staff (+3% each).`
          : 'Unlock more cities on the map to keep stacking +4% per branch.';

    return {
      unlockedCities,
      activeBranches,
      developedBranches,
      incomeBonusPct,
      prestigeBonusPct,
      nextMilestoneEs,
      nextMilestoneEn,
    };
  }

  private computePriorityRecommendation(
    safeProducts: Record<ProductId, ProductState>,
    urgentOrders: UrgentOrderSummary[],
  ): PriorityProductRecommendation | null {
    const isHighDemand = this.isHighDemandActive();
    const maxStock = this.getMaxStockPerProduct();

    // 1. Prioridad máxima: producto agotado que clientes en fila están esperando ya
    const urgentOos = urgentOrders.find((u) => u.outOfStock && this.isProductOrderable(u.productId));
    if (urgentOos) {
      const starCfg = getStationStarRecipeForProduct(urgentOos.productId, this.unlockedFloorZones);
      const featuredBonus = urgentOos.productId === this.dailyFeaturedProductId ? 35 : 0;
      const starBonus = starCfg && isHighDemand ? starCfg.highDemandBonusPct : 0;
      return {
        productId: urgentOos.productId,
        reason: 'urgent_out_of_stock',
        bonusPct: Math.max(featuredBonus, starBonus),
        stationZoneId: starCfg?.zoneId ?? null,
        waitingCount: urgentOos.waitingCount,
        isHighDemand,
      };
    }

    // 2. Receta estrella de estación desbloqueada con alta demanda activa
    const orderableIds = this.getOrderableProductIds();
    const starCandidates = orderableIds
      .map((pid) => ({
        pid,
        star: getStationStarRecipeForProduct(pid, this.unlockedFloorZones),
        stock: safeProducts[pid]?.stock ?? 0,
        price: safeProducts[pid]?.price ?? PRODUCTS_CATALOG[pid].fairPrice,
      }))
      .filter((item): item is typeof item & { star: NonNullable<typeof item.star> } => item.star !== null);

    if (isHighDemand && starCandidates.length > 0) {
      const needStockStars = starCandidates
        .filter((item) => item.stock < maxStock)
        .sort((a, b) => {
          const scoreA = a.star.highDemandBonusPct * 1.4 + a.price * 3 - a.stock * 4;
          const scoreB = b.star.highDemandBonusPct * 1.4 + b.price * 3 - b.stock * 4;
          return scoreB - scoreA;
        });
      const pick = needStockStars[0] ?? starCandidates[0];
      return {
        productId: pick.pid,
        reason: 'star_high_demand',
        bonusPct:
          pick.star.highDemandBonusPct + (pick.pid === this.dailyFeaturedProductId ? 35 : 0),
        stationZoneId: pick.star.zoneId,
        waitingCount: urgentOrders.find((u) => u.productId === pick.pid)?.waitingCount ?? 0,
        isHighDemand: true,
      };
    }

    // 3. Producto estrella del día durante alta demanda o con stock bajo
    if (
      this.dailyFeaturedProductId &&
      this.isProductOrderable(this.dailyFeaturedProductId) &&
      (isHighDemand || (safeProducts[this.dailyFeaturedProductId]?.stock ?? 0) < Math.ceil(maxStock * 0.65))
    ) {
      const starCfg = getStationStarRecipeForProduct(
        this.dailyFeaturedProductId,
        this.unlockedFloorZones,
      );
      return {
        productId: this.dailyFeaturedProductId,
        reason: 'featured_high_demand',
        bonusPct: 35 + (starCfg && isHighDemand ? starCfg.highDemandBonusPct : 0),
        stationZoneId: starCfg?.zoneId ?? null,
        waitingCount:
          urgentOrders.find((u) => u.productId === this.dailyFeaturedProductId)?.waitingCount ?? 0,
        isHighDemand,
      };
    }

    // 4. Receta estrella de estación con menor inventario disponible para preparar antes de la siguiente oleada
    if (starCandidates.length > 0) {
      starCandidates.sort((a, b) => a.stock - b.stock || b.price - a.price);
      const pick = starCandidates[0];
      return {
        productId: pick.pid,
        reason: 'low_stock_star',
        bonusPct: pick.star.highDemandBonusPct,
        stationZoneId: pick.star.zoneId,
        waitingCount: urgentOrders.find((u) => u.productId === pick.pid)?.waitingCount ?? 0,
        isHighDemand,
      };
    }

    return null;
  }

  private buildCareerStatsSummary(chainBonus: CityChainBonusSummary): CareerStatsSummary {
    let topProductId: ProductId | null = null;
    let topProductSold = 0;
    for (const [pid, st] of Object.entries(this.products)) {
      const sold = Math.max(0, Math.floor(st?.totalSold ?? 0));
      if (sold > topProductSold) {
        topProductSold = sold;
        topProductId = pid as ProductId;
      }
    }

    const totalBreadsBaked = Math.max(
      this.careerBreadsBaked,
      Math.floor(this.economy.totalBreadsBaked ?? 0),
    );
    const totalCustomersServed = Math.max(
      this.careerCustomersServed,
      Math.floor(this.economy.customersServed ?? 0),
    );
    const bestServiceStreak = Math.max(
      this.careerBestStreak,
      this.serviceStreak,
      Math.floor(this.economy.bestHappyStreak ?? 0),
    );
    const lifetimeRevenue =
      Math.round(Math.max(this.lifetimeRevenueAllCycles, this.economy.totalRevenue) * 100) / 100;

    return {
      totalBreadsBaked,
      totalCustomersServed,
      bestServiceStreak,
      lifetimeRevenue,
      totalBatchesBaked: Math.max(0, Math.floor(this.economy.batchesBaked ?? 0)),
      perfectBakesCount: Math.max(0, Math.floor(this.perfectBakesCount)),
      nightsSurvived: Math.max(0, Math.floor(this.nightsSurvived)),
      unlockedCitiesCount: chainBonus.unlockedCities,
      developedBranchesCount: chainBonus.developedBranches,
      topProductId,
      topProductSold,
    };
  }

  canRelocateCity(): boolean {
    return this.level >= MAX_CITY_LEVEL && this.cityMastered;
  }

  getOrderableProductIds(): ProductId[] {
    return (Object.keys(this.products) as ProductId[]).filter((pid) =>
      this.isProductOrderable(pid),
    );
  }

  private syncLevelUnlocks(): void {
    // Desbloquear panes base progresivos al alcanzar su nivel (ej. Brioche Nv.2, Rol de Canela Nv.4)
    for (const pid of CORE_PRODUCT_IDS) {
      if (pid === 'tarta') continue; // Tarta requiere mejora Recetario Gourmet (Nv. 5)
      const cfg = PRODUCTS_CATALOG[pid];
      const pState = this.products[pid];
      if (!cfg || !pState) continue;
      const reqLevel = cfg.unlockLevel ?? 1;
      if (!pState.unlocked && this.level >= reqLevel) {
        pState.unlocked = true;
        pState.researched = true;
        pState.stock = Math.max(pState.stock, cfg.batchSize);
      }
    }

    // Si ya compró la mejora Recetario Gourmet y cumple nivel 5, asegurar Tarta desbloqueada
    if ((this.upgrades.tartaRecipe ?? 0) > 0 && this.level >= (PRODUCTS_CATALOG.tarta.unlockLevel ?? 5)) {
      this.products.tarta.unlocked = true;
      this.products.tarta.researched = true;
    }

    // Si posee la Máquina de Cafetería / Espresso, activar automáticamente Café Espresso listo para preparar/servir
    if (hasOwnedShopBaseItem(this.ownedShopItems, 'machEspressoBarista') && this.products.cafe_espresso) {
      if (!this.products.cafe_espresso.unlocked || !this.products.cafe_espresso.researched) {
        this.products.cafe_espresso.unlocked = true;
        this.products.cafe_espresso.researched = true;
        const maxStock = this.getMaxStockPerProduct();
        this.products.cafe_espresso.stock = clampStockValue(
          Math.max(this.products.cafe_espresso.stock, 4),
          maxStock,
        );
      }
    }

    // Nunca permitir catering antes del Nivel 4 ni con productos que el jugador no pueda producir
    if (this.level < CATERING_UNLOCK_LEVEL) {
      this.cateringOrder = null;
    } else if (
      this.cateringOrder &&
      this.cateringOrder.items.some((it) => !this.isProductOrderable(it.productId))
    ) {
      this.cateringOrder = null;
    }

    // Nunca permitir pedidos para llevar con productos bloqueados o sin máquina
    if (
      this.activeTakeawayOrder &&
      this.activeTakeawayOrder.items.some((it) => !this.isProductOrderable(it.productId))
    ) {
      this.activeTakeawayOrder = null;
    }

    // Nunca destacar un producto no elegible
    if (!this.isProductOrderable(this.dailyFeaturedProductId)) {
      this.updateDailyFeaturedProduct();
    }

    // Nunca mantener un ladrón activo antes del Nivel 3 (cuando desbloquea seguridad)
    if (this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.activeThief = null;
    }

    // Ampliación de espacio progresiva según el nivel de panadería alcanzado
    const minExpansionForLevel = Math.min(
      MAX_EXPANSION_LEVEL,
      Math.max(0, (this.level - 1) * 2),
    );
    if (this.expansionLevel < minExpansionForLevel) {
      this.expansionLevel = minExpansionForLevel;
      this.syncUnlockedCoreObjects();
    }
  }

  private isMissionEligibleForCurrentLevel(mission: MissionItem): boolean {
    if (mission.metric === 'machinesBought' && this.level < 2) {
      return false;
    }
    return true;
  }

  private syncMissionsProgress(): void {
    const ownedShopCount = this.ownedShopItems.size;
    let ornamentsCount = 0;
    let machinesCount = 0;
    for (const id of this.ownedShopItems) {
      const base = getBaseMovableId(id);
      const cfg = SHOP_ITEMS_CATALOG.find((it) => it.id === base);
      if (cfg?.category === 'ornament') ornamentsCount++;
      if (cfg?.category === 'machine') machinesCount++;
    }

    const computeMetric = (metric: MissionItem['metric']): number => {
      switch (metric) {
        case 'breadSold':
          return this.economy.customersServed;
        case 'batchesBaked':
          return this.economy.batchesBaked;
        case 'upgradesBought':
          return this.economy.upgradesBought;
        case 'flourBought':
          return this.economy.flourPacksBought;
        case 'vipServed':
          return this.economy.vipServed;
        case 'levelReached':
          return this.level;
        case 'baguettesSold':
          return this.products.baguette?.totalSold ?? 0;
        case 'croissantsSold':
          return this.products.croissant?.totalSold ?? 0;
        case 'happyStreak':
          return this.economy.bestHappyStreak;
        case 'shopItemsBought':
          return ownedShopCount;
        case 'ornamentsBought':
          return ornamentsCount;
        case 'machinesBought':
          return machinesCount;
        default:
          return 0;
      }
    };

    for (const list of [this.storyMissions, this.sideMissions, this.dailyMissions]) {
      for (const m of list) {
        if (!m.claimed) {
          m.progress = Math.min(m.target, computeMetric(m.metric));
        }
      }
    }

    for (const sm of this.sessionMissions) {
      if (sm.completed) continue;
      if (sm.kind === 'serve_orders') {
        sm.progress = Math.min(sm.target, this.economy.customersServed);
      } else if (sm.kind === 'bake_batches') {
        sm.progress = Math.min(sm.target, this.economy.batchesBaked);
      } else if (sm.kind === 'reach_combo') {
        sm.progress = Math.min(sm.target, this.comboStreak);
      }
    }
  }

  // ==========================================
  // INICIALIZACIÓN
  // ==========================================

  private initDefaultProducts(): void {
    const pids = Object.keys(PRODUCTS_CATALOG) as ProductId[];
    for (const pid of pids) {
      const cfg = PRODUCTS_CATALOG[pid];
      const isSpec = SPECIALTY_PRODUCT_IDS.includes(pid as SpecialtyProductId);
      this.products[pid] = {
        id: pid,
        stock: cfg.unlockedByDefault ? 8 : 0,
        goldenStock: 0,
        price: cfg.fairPrice,
        unlocked: cfg.unlockedByDefault,
        totalSold: 0,
        autoBakeEnabled: cfg.unlockedByDefault,
        targetStock: 8,
        researched: !isSpec,
        masteryLevel: 1,
        masteryXp: 0,
        masteryXpNext: 100,
      };
    }
  }

  private initDefaultPlacements(): void {
    this.placedObjects.clear();
    for (const [id, tf] of Object.entries(INITIAL_CORE_PLACEMENTS)) {
      if (!tf) continue;
      this.placedObjects.set(id as MovableObjectId, {
        ...tf,
        itemId: id as MovableObjectId,
        instanceId: id,
        parentTableId: null,
      });
    }
    this.ensureStarterArtisanEquipment();
    this.sanitizeStorageConsistency();
  }

  /**
   * Unifica hornos y vitrinas heredados (station_oven_0/1, station_display_0/1)
   * hacia machArtisanOven / machArtisanDisplay sin perder posición ni nivel,
   * y garantiza exactamente 1 Horno Artesanal y 1 Vitrina Artesanal al iniciar.
   */
  private ensureStarterArtisanEquipment(): void {
    const city = this.currentCountryCode;
    const migrateLegacy = (
      legacyId: CoreMovableId,
      targetId: ShopItemId,
    ): void => {
      const legacyTf = this.placedObjects.get(legacyId);
      if (legacyTf) {
        this.placedObjects.delete(legacyId);
        this.ownedShopItems.add(targetId);
        if (!this.placedObjects.has(targetId)) {
          this.placedObjects.set(targetId, {
            ...legacyTf,
            itemId: targetId,
            instanceId: targetId,
          });
        }
      }
      if (this.storedMovableObjects.includes(legacyId)) {
        this.storedMovableObjects = this.storedMovableObjects.filter((x) => x !== legacyId);
        this.ownedShopItems.add(targetId);
        if (!this.placedObjects.has(targetId) && !this.storedShopItems.includes(targetId)) {
          this.storedShopItems.push(targetId);
        }
      }
      const legacyLv = this.cityItemLevels[city]?.[legacyId];
      if (legacyLv && legacyLv > 1) {
        if (!this.cityItemLevels[city]) this.cityItemLevels[city] = {};
        this.cityItemLevels[city][targetId] = Math.max(
          this.cityItemLevels[city][targetId] ?? 1,
          legacyLv,
        );
        delete this.cityItemLevels[city][legacyId];
      }
    };

    migrateLegacy('station_oven_0', 'machArtisanOven');
    migrateLegacy('station_oven_1', 'machArtisanOven__2' as ShopItemId);
    migrateLegacy('station_display_0', 'machArtisanDisplay');
    migrateLegacy('station_display_1', 'machArtisanDisplay__2' as ShopItemId);
    migrateLegacy('station_table_0', 'objCafeTable');
    migrateLegacy('station_table_1', 'objCafeTable__2' as ShopItemId);
    migrateLegacy('station_table_2', 'objCafeTable__3' as ShopItemId);

    // Garantizar al menos 1 Horno Artesanal inicial (respetando si el jugador lo guardó en el Almacén)
    if (this.getOwnedArtisanOvenIds().length === 0) {
      this.ownedShopItems.add('machArtisanOven');
    }
    const ownedOvens = this.getOwnedArtisanOvenIds();
    const hasPlacedOrStoredOven = ownedOvens.some(
      (id) => this.placedObjects.has(id) || this.storedShopItems.includes(id),
    );
    if (!hasPlacedOrStoredOven) {
      const firstOven = ownedOvens[0] ?? 'machArtisanOven';
      const tf =
        this.findAvailablePlacementForObject(firstOven) ??
        DEFAULT_SHOP_ITEM_PLACEMENTS.machArtisanOven;
      this.placedObjects.set(firstOven, {
        ...tf,
        itemId: firstOven,
        instanceId: firstOven,
        parentTableId: null,
      });
    }

    // Garantizar al menos 1 Vitrina Artesanal inicial (respetando si el jugador la guardó en el Almacén)
    if (this.getOwnedArtisanDisplayIds().length === 0) {
      this.ownedShopItems.add('machArtisanDisplay');
    }
    const ownedDisplays = this.getOwnedArtisanDisplayIds();
    const hasPlacedOrStoredDisplay = ownedDisplays.some(
      (id) => this.placedObjects.has(id) || this.storedShopItems.includes(id),
    );
    if (!hasPlacedOrStoredDisplay) {
      const firstDisp = ownedDisplays[0] ?? 'machArtisanDisplay';
      const tf =
        this.findAvailablePlacementForObject(firstDisp) ??
        DEFAULT_SHOP_ITEM_PLACEMENTS.machArtisanDisplay;
      this.placedObjects.set(firstDisp, {
        ...tf,
        itemId: firstDisp,
        instanceId: firstDisp,
        parentTableId: null,
      });
    }

    // Garantizar al menos 1 Mesa de Café inicial en el salón (o en bodega si el jugador la guardó)
    const ownedCafeTables = getShopItemAllInstanceIds('objCafeTable').filter((id) =>
      this.ownedShopItems.has(id),
    );
    if (ownedCafeTables.length === 0) {
      this.ownedShopItems.add('objCafeTable');
      const tf =
        this.findAvailablePlacementForObject('objCafeTable') ??
        DEFAULT_SHOP_ITEM_PLACEMENTS.objCafeTable;
      this.placedObjects.set('objCafeTable', {
        ...tf,
        itemId: 'objCafeTable',
        instanceId: 'objCafeTable',
        parentTableId: null,
      });
    } else if (
      !ownedCafeTables.some(
        (id) => this.placedObjects.has(id) || this.storedShopItems.includes(id),
      )
    ) {
      const firstTable = ownedCafeTables[0] ?? 'objCafeTable';
      const tf =
        this.findAvailablePlacementForObject(firstTable) ??
        DEFAULT_SHOP_ITEM_PLACEMENTS.objCafeTable;
      this.placedObjects.set(firstTable, {
        ...tf,
        itemId: firstTable,
        instanceId: firstTable,
        parentTableId: null,
      });
    }
  }

  getOwnedArtisanOvenIds(): ShopItemId[] {
    return getShopItemAllInstanceIds('machArtisanOven').filter((id) =>
      this.ownedShopItems.has(id),
    );
  }

  getOwnedArtisanDisplayIds(): ShopItemId[] {
    return getShopItemAllInstanceIds('machArtisanDisplay').filter((id) =>
      this.ownedShopItems.has(id),
    );
  }

  private syncUnlockedCoreObjects(): void {
    // Limpiar decoraciones VIP si realmente no fueron desbloqueadas con Billetes Dorados
    const vipRewardObjects: CoreMovableId[] = [
      'decorFloralArch',
      'decorBrassLamp',
      'decorGoldenMonument',
    ];
    for (const vipId of vipRewardObjects) {
      const rewardKey = vipId as GoldenRewardId;
      if (this.unlockedRewards.has(rewardKey)) {
        if (!this.placedObjects.has(vipId) && !this.storedMovableObjects.includes(vipId)) {
          const tf = this.findAvailablePlacementForObject(vipId);
          if (tf) {
            this.setMovableObjectPlacement(vipId, tf);
          } else {
            this.storedMovableObjects.push(vipId);
          }
        }
      } else {
        this.placedObjects.delete(vipId);
        this.storedMovableObjects = this.storedMovableObjects.filter((id) => id !== vipId);
      }
    }

    // Desbloquear Mesas de Café adicionales si la mejora cafeSeating está activa
    const extraCafeTables: Array<{ id: ShopItemId; unlocked: boolean }> = [
      { id: 'objCafeTable__2' as ShopItemId, unlocked: (this.upgrades.cafeSeating ?? 0) >= 1 },
      { id: 'objCafeTable__3' as ShopItemId, unlocked: (this.upgrades.cafeSeating ?? 0) >= 2 },
    ];
    for (const entry of extraCafeTables) {
      if (entry.unlocked && !this.ownedShopItems.has(entry.id)) {
        this.ownedShopItems.add(entry.id);
        if (!this.placedObjects.has(entry.id) && !this.storedShopItems.includes(entry.id)) {
          const tf = this.findAvailablePlacementForObject(entry.id);
          if (tf) {
            this.setMovableObjectPlacement(entry.id, tf);
          } else {
            this.storedShopItems.push(entry.id);
          }
        }
      }
    }

    const conditionalCore: Array<{ id: CoreMovableId; unlocked: boolean }> = [
      { id: 'station_plant_b', unlocked: this.expansionLevel >= 1 },
      { id: 'station_plant_c', unlocked: this.expansionLevel >= 2 },
    ];

    for (const entry of conditionalCore) {
      if (
        entry.unlocked &&
        !this.placedObjects.has(entry.id) &&
        !this.storedMovableObjects.includes(entry.id)
      ) {
        const tf = this.findAvailablePlacementForObject(entry.id);
        if (tf) {
          this.setMovableObjectPlacement(entry.id, tf);
        }
      }
    }

    // Unificar 2º Horno desbloqueado por parcela con machArtisanOven__2 para que sea 100% movible, rotable y mejorable
    if (this.unlockedFloorZones.has('second_oven')) {
      const secondOvenId = 'machArtisanOven__2' as ShopItemId;
      if (!this.ownedShopItems.has(secondOvenId)) {
        this.ownedShopItems.add(secondOvenId);
      }
      if (!this.placedObjects.has(secondOvenId) && !this.storedShopItems.includes(secondOvenId)) {
        const preferred = DEFAULT_CORE_PLACEMENTS.station_oven_1;
        const tf =
          this.validatePlacementCell(preferred.gx, preferred.gz, secondOvenId, preferred.rotSteps) === 'ok'
            ? preferred
            : this.findAvailablePlacementForObject(secondOvenId);
        if (tf) {
          this.setMovableObjectPlacement(secondOvenId, tf);
        } else {
          this.storedShopItems.push(secondOvenId);
        }
      }
    }

    // Sincronizar áreas desbloqueadas del piso como objetos movibles por ciudad
    const zoneCoreEntries: Array<{ zone: BakeryFloorZoneId; id: CoreMovableId }> = [
      { zone: 'coffee_bar', id: 'zone_coffee_bar' },
      { zone: 'cold_pastry_case', id: 'zone_cold_pastry_case' },
      { zone: 'vip_tables_zone', id: 'zone_vip_tables' },
    ];
    for (const entry of zoneCoreEntries) {
      if (this.unlockedFloorZones.has(entry.zone)) {
        if (
          !this.placedObjects.has(entry.id) &&
          !this.storedMovableObjects.includes(entry.id)
        ) {
          const tf = this.findAvailablePlacementForObject(entry.id);
          if (tf) {
            this.setMovableObjectPlacement(entry.id, tf);
          } else {
            this.storedMovableObjects.push(entry.id);
          }
        }
      } else {
        this.placedObjects.delete(entry.id);
        this.storedMovableObjects = this.storedMovableObjects.filter((id) => id !== entry.id);
      }
    }
  }

  private initMissionsAndAchievements(): void {
    this.storyMissions = STORY_MISSIONS_TEMPLATES.map((t) => ({
      ...t,
      progress: 0,
      claimed: false,
    }));
    this.sideMissions = SIDE_MISSIONS_TEMPLATES.map((t) => ({
      ...t,
      progress: 0,
      claimed: false,
    }));
    this.initDailyMissionsForDay(this.dayNumber);
    this.initShiftMiniGoalsForDay(this.dayNumber);
    this.refreshLocalContractOffers(true);
    this.achievements = ACHIEVEMENTS_CATALOG.map((a) => ({
      ...a,
      progress: 0,
      claimed: false,
    }));
    this.sessionMissions = [
      {
        id: 'sess_1',
        slotIndex: 0,
        kind: 'serve_orders',
        target: 10,
        progress: 0,
        rewardKind: 'coins',
        rewardMoney: 120,
        completed: false,
      },
      {
        id: 'sess_2',
        slotIndex: 1,
        kind: 'bake_batches',
        target: 4,
        progress: 0,
        rewardKind: 'turbo_oven',
        rewardMoney: 80,
        rewardBoostSeconds: 60,
        completed: false,
      },
    ];
  }

  private initShiftMiniGoalsForDay(day: number): void {
    const safeDay = Math.max(1, Math.floor(day));
    const lvl = Math.max(1, Math.floor(this.level));
    const cityHash = (this.currentCountryCode || 'mx')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const rot = (safeDay + cityHash) % 4;
    const hasTables = this.hasAnySalonTables();

    const makeGoal = (kind: ShiftMiniGoalKind, slot: number): ShiftMiniGoal => {
      switch (kind) {
        case 'sell_pieces': {
          const target = Math.min(30, 12 + (lvl - 1) * 3);
          return {
            id: `shift_${safeDay}_${slot}_sell`,
            kind,
            target,
            progress: 0,
            completed: false,
            rewardMoney: 45 + lvl * 15,
            rewardXp: 8,
          };
        }
        case 'keep_stocked':
          return {
            id: `shift_${safeDay}_${slot}_stocked`,
            kind,
            target: 30,
            progress: 0,
            completed: false,
            rewardMoney: 40 + lvl * 12,
            rewardXp: 7,
          };
        case 'serve_express': {
          const target = Math.min(12, 5 + Math.floor(lvl * 0.8));
          return {
            id: `shift_${safeDay}_${slot}_express`,
            kind,
            target,
            progress: 0,
            completed: false,
            rewardMoney: 50 + lvl * 14,
            rewardXp: 8,
          };
        }
        case 'serve_dine_in': {
          const target = Math.min(8, 3 + Math.floor(lvl * 0.6));
          return {
            id: `shift_${safeDay}_${slot}_dinein`,
            kind,
            target,
            progress: 0,
            completed: false,
            rewardMoney: 60 + lvl * 16,
            rewardXp: 10,
          };
        }
        case 'clean_streak':
        default:
          return {
            id: `shift_${safeDay}_${slot}_clean`,
            kind: 'clean_streak',
            target: 25,
            progress: 0,
            completed: false,
            rewardMoney: 38 + lvl * 10,
            rewardXp: 6,
          };
      }
    };

    const primaryKind: ShiftMiniGoalKind =
      rot === 0 || rot === 2
        ? 'sell_pieces'
        : hasTables && rot === 3
          ? 'serve_dine_in'
          : 'serve_express';
    const secondaryPool: ShiftMiniGoalKind[] = hasTables
      ? ['keep_stocked', 'serve_dine_in', 'clean_streak', 'serve_express']
      : ['keep_stocked', 'serve_express', 'clean_streak'];
    const secondaryKind =
      secondaryPool.find((k, idx) => k !== primaryKind && idx === rot % secondaryPool.length) ??
      secondaryPool.find((k) => k !== primaryKind) ??
      'keep_stocked';

    this.shiftMiniGoals = [makeGoal(primaryKind, 0), makeGoal(secondaryKind, 1)];
  }

  private advanceShiftMiniGoal(kind: ShiftMiniGoalKind, delta: number): void {
    if (delta <= 0 || this.shiftMiniGoals.length === 0) return;
    for (let i = 0; i < this.shiftMiniGoals.length; i++) {
      const g = this.shiftMiniGoals[i];
      if (g.completed || g.kind !== kind) continue;
      g.progress = Math.min(g.target, g.progress + delta);
      if (g.progress >= g.target) {
        g.progress = g.target;
        g.completed = true;
        g.completedAtMs = Date.now();
        this.money = Math.round((this.money + g.rewardMoney) * 100) / 100;
        this.dayTipsEarned += g.rewardMoney;
        this.economy.totalRevenue += g.rewardMoney;
        this.lifetimeRevenueAllCycles += g.rewardMoney;
        this.addXp(g.rewardXp);
        const cashSpot = this.getRegisterCashSpot();
        this.pendingEvents.push({
          id: `shift_goal_${g.id}_${Date.now()}`,
          type: 'shift_goal_complete',
          x: cashSpot.x,
          y: 1.9,
          z: cashSpot.z,
          amount: g.rewardMoney,
          eventKey: g.kind,
          eventParams: { xp: g.rewardXp },
        });
      }
    }
  }

  // ==========================================
  // DESGASTE DE EQUIPO Y MANTENIMIENTO PREVENTIVO
  // ==========================================

  private getWearCareFactor(): number {
    return Math.max(0.62, 1 - (this.upgrades.sanitationCare ?? 0) * 0.055);
  }

  private accumulateEquipmentWear(station: EquipmentStationKey, baseDelta: number): void {
    if (baseDelta <= 0) return;
    const prev = Math.max(0, Math.min(100, this.equipmentWear[station] ?? 0));
    const next = Math.min(100, Math.round((prev + baseDelta * this.getWearCareFactor()) * 10) / 10);
    this.equipmentWear[station] = next;
  }

  private getEquipmentSpeedMultiplier(station: EquipmentStationKey): number {
    const wear = Math.max(0, Math.min(100, this.equipmentWear[station] ?? 0));
    if (wear >= 85) return 0.7;
    if (wear >= 65) return 0.85;
    return 1.0;
  }

  getStationMaintenanceCost(station: EquipmentStationKey): number {
    const wear = Math.max(0, Math.min(100, this.equipmentWear[station] ?? 0));
    if (wear < 5) return 0;
    const effLv = this.getEffectiveEconomyLevel();
    const baseScale = 9 + (effLv - 1) * 4.5;
    const preventiveFactor = wear < 65 ? 0.75 : wear >= 85 ? 1.2 : 1.0;
    return Math.max(4, Math.round(baseScale * (wear / 100) * 1.45 * preventiveFactor));
  }

  getEquipmentWearSummary(): EquipmentWearSummary {
    const keys: EquipmentStationKey[] = ['ovens', 'coffeeBar', 'displays', 'register'];
    const stations: EquipmentStationStatus[] = keys.map((key) => {
      const wear = Math.round(Math.max(0, Math.min(100, this.equipmentWear[key] ?? 0)));
      const status: EquipmentStationStatus['status'] =
        wear >= 85 ? 'critical' : wear >= 65 ? 'worn' : wear >= 15 ? 'preventive' : 'optimal';
      const efficiencyPct = Math.round(this.getEquipmentSpeedMultiplier(key) * 100);
      const maintenanceCost = this.getStationMaintenanceCost(key);
      return {
        key,
        wear,
        status,
        efficiencyPct,
        maintenanceCost,
        isPreventiveDiscount: wear >= 5 && wear < 65,
      };
    });

    let worstStation: EquipmentStationKey = 'ovens';
    let worstWear = -1;
    let sumWear = 0;
    let totalMaintenanceCost = 0;
    for (const s of stations) {
      sumWear += s.wear;
      totalMaintenanceCost += s.maintenanceCost;
      if (s.wear > worstWear) {
        worstWear = s.wear;
        worstStation = s.key;
      }
    }
    return {
      stations,
      worstStation,
      worstWear: Math.max(0, worstWear),
      averageWear: Math.round(sumWear / stations.length),
      totalMaintenanceCost,
      needsAttention: worstWear >= 65,
    };
  }

  maintainEquipment(station: EquipmentStationKey): { ok: boolean; cost: number } {
    const wear = Math.max(0, Math.min(100, this.equipmentWear[station] ?? 0));
    if (wear < 5) return { ok: false, cost: 0 };
    const cost = this.getStationMaintenanceCost(station);
    if (this.money < cost) {
      this.setNotice(`Requiere $${cost} para dar mantenimiento a este equipo.`);
      return { ok: false, cost };
    }
    this.money = Math.max(0, Math.round((this.money - cost) * 100) / 100);
    this.economy.totalOperatingCost =
      Math.round((this.economy.totalOperatingCost + cost) * 100) / 100;
    const wasPreventive = wear < 65;
    this.equipmentWear[station] = 0;

    const spot =
      station === 'ovens'
        ? this.getOvenWorldPos(0)
        : station === 'coffeeBar'
          ? this.getEspressoMachineStandSpot()
          : station === 'displays'
            ? this.getDisplayWorldPos(0)
            : this.getCashierStandSpot();
    this.pendingEvents.push({
      id: `maint_${station}_${Date.now()}`,
      type: 'maintenance_done',
      x: spot.x,
      y: 1.55,
      z: spot.z,
      amount: cost,
      eventKey: wasPreventive ? 'preventive' : 'repair',
      eventParams: { station },
    });
    const labelsEs: Record<EquipmentStationKey, string> = {
      ovens: 'Hornos',
      coffeeBar: 'Barra de Café',
      displays: 'Vitrinas',
      register: 'Caja',
    };
    this.setNotice(
      wasPreventive
        ? `¡Mantenimiento preventivo en ${labelsEs[station]}! 100% eficiencia (-$${cost}).`
        : `¡${labelsEs[station]} reparada al 100%! Eficiencia restaurada (-$${cost}).`,
    );
    return { ok: true, cost };
  }

  maintainAllEquipment(): { ok: boolean; cost: number; repairedCount: number } {
    const summary = this.getEquipmentWearSummary();
    const targets = summary.stations.filter((s) => s.maintenanceCost > 0);
    if (targets.length === 0) return { ok: false, cost: 0, repairedCount: 0 };
    const totalCost = summary.totalMaintenanceCost;
    if (this.money < totalCost) {
      this.setNotice(`Requiere $${totalCost} para mantener todo el equipo.`);
      return { ok: false, cost: totalCost, repairedCount: 0 };
    }
    this.money = Math.max(0, Math.round((this.money - totalCost) * 100) / 100);
    this.economy.totalOperatingCost =
      Math.round((this.economy.totalOperatingCost + totalCost) * 100) / 100;
    for (const st of targets) {
      this.equipmentWear[st.key] = 0;
    }
    const spot = this.getCashierStandSpot();
    this.pendingEvents.push({
      id: `maint_all_${Date.now()}`,
      type: 'maintenance_done',
      x: spot.x,
      y: 1.75,
      z: spot.z,
      amount: totalCost,
      eventKey: 'all',
      eventParams: { count: targets.length },
    });
    this.setNotice(
      `¡${targets.length} estaciones al 100% tras mantenimiento general (-$${totalCost})!`,
    );
    return { ok: true, cost: totalCost, repairedCount: targets.length };
  }

  // ==========================================
  // ENCARGOS / CONTRATOS RECURRENTES LOCALES
  // ==========================================

  private getLocalClientPoolForCity(
    cityCode: string,
  ): Array<{ id: string; nameEs: string; nameEn: string; typeEs: string; typeEn: string }> {
    const city = getWorldCityByCode(cityCode);
    const cityLabelEs = city.cityEs;
    const cityLabelEn = city.cityEn;
    const pools: Record<
      string,
      Array<{ id: string; nameEs: string; nameEn: string; typeEs: string; typeEn: string }>
    > = {
      mx: [
        { id: 'c_alameda', nameEs: 'Cafetería Alameda', nameEn: 'Alameda Coffee House', typeEs: 'Café aliado', typeEn: 'Partner Café' },
        { id: 'c_azul', nameEs: 'Hotel Casa Azul', nameEn: 'Casa Azul Boutique Hotel', typeEs: 'Hotelería', typeEn: 'Boutique Hotel' },
        { id: 'c_coyoacan', nameEs: 'Librería Coyoacán', nameEn: 'Coyoacán Bookshop', typeEs: 'Vecino cultural', typeEn: 'Local Bookshop' },
      ],
      fr: [
        { id: 'c_seine', nameEs: 'Bistrot de la Seine', nameEn: 'Seine Corner Bistro', typeEs: 'Bistró vecino', typeEn: 'Local Bistro' },
        { id: 'c_mont', nameEs: 'Hôtel Montmartre', nameEn: 'Hôtel Montmartre', typeEs: 'Hotelería', typeEn: 'Boutique Hotel' },
        { id: 'c_ode', nameEs: 'Librairie Odéon', nameEn: 'Odéon Bookshop', typeEs: 'Vecino cultural', typeEn: 'Local Bookshop' },
      ],
      jp: [
        { id: 'c_shibuya', nameEs: 'Salón de Té Shibuya', nameEn: 'Shibuya Tea Room', typeEs: 'Café aliado', typeEn: 'Partner Café' },
        { id: 'c_ginza', nameEs: 'Galería Ginza', nameEn: 'Ginza Art Gallery', typeEs: 'Vecino frecuente', typeEn: 'Neighborhood Studio' },
        { id: 'c_ryokan', nameEs: 'Ryokan Sakuras', nameEn: 'Sakura Ryokan Inn', typeEs: 'Hospedaje', typeEn: 'Local Inn' },
      ],
      it: [
        { id: 'c_roma', nameEs: 'Enoteca Navona', nameEn: 'Navona Enoteca', typeEs: 'Restaurante vecino', typeEn: 'Local Eatery' },
        { id: 'c_trast', nameEs: 'Hotel Trastevere', nameEn: 'Trastevere Suites', typeEs: 'Hotelería', typeEn: 'Boutique Hotel' },
        { id: 'c_arte', nameEs: 'Estudio Borghese', nameEn: 'Borghese Studio', typeEs: 'Vecino frecuente', typeEn: 'Local Studio' },
      ],
    };
    const preset = pools[cityCode.toLowerCase()];
    if (preset) return preset;
    return [
      { id: `${cityCode}_cafe`, nameEs: `Café Central ${cityLabelEs}`, nameEn: `${cityLabelEn} Central Café`, typeEs: 'Café aliado', typeEn: 'Partner Café' },
      { id: `${cityCode}_hotel`, nameEs: `Hotel Plaza ${cityLabelEs}`, nameEn: `${cityLabelEn} Plaza Hotel`, typeEs: 'Hotelería', typeEn: 'Boutique Hotel' },
      { id: `${cityCode}_book`, nameEs: `Librería Barrio ${cityLabelEs}`, nameEn: `${cityLabelEn} Corner Books`, typeEs: 'Vecino frecuente', typeEn: 'Neighborhood Regular' },
    ];
  }

  private computeContractDeadline(hoursAhead: number): { deadlineDay: number; deadlineHour: number } {
    const curHour = Math.floor(this.getInGameHour());
    const totalHour = curHour + Math.max(4, Math.round(hoursAhead));
    if (totalHour >= 24) {
      return {
        deadlineDay: this.dayNumber + Math.floor(totalHour / 24),
        deadlineHour: totalHour % 24,
      };
    }
    return {
      deadlineDay: this.dayNumber,
      deadlineHour: totalHour,
    };
  }

  private buildLocalContractOffer(
    slot: number,
    pid: ProductId,
    client: { id: string; nameEs: string; nameEn: string; typeEs: string; typeEn: string },
  ): LocalContractOffer {
    const cfg = PRODUCTS_CATALOG[pid];
    const cityCode = (this.currentCountryCode || 'mx').toLowerCase();
    const effLv = Math.min(8, Math.max(1, this.level));
    const batch = Math.max(2, cfg?.batchSize ?? 3);
    const requiredQty = Math.max(
      3,
      Math.min(12, Math.round(batch * (1.1 + effLv * 0.14) + slot)),
    );
    const unitFair = cfg?.fairPrice ?? 3.5;
    const marginMult = 1.3 + slot * 0.06;
    const baseRewardMoney = Math.max(14, Math.round(requiredQty * unitFair * marginMult));
    const rewardXp = 6 + requiredQty + slot * 2;
    const softPenaltyMoney = Math.max(5, Math.round(baseRewardMoney * 0.16));
    const { deadlineDay, deadlineHour } = this.computeContractDeadline(6 + slot * 2);

    return {
      id: `lc_${cityCode}_${this.dayNumber}_${this.localContractSeq++}`,
      cityCode,
      clientId: client.id,
      clientNameEs: client.nameEs,
      clientNameEn: client.nameEn,
      clientTypeEs: client.typeEs,
      clientTypeEn: client.typeEn,
      productId: pid,
      requiredQty,
      deliveredQty: 0,
      deadlineDay,
      deadlineHour,
      baseRewardMoney,
      rewardXp,
      softPenaltyMoney,
    };
  }

  refreshLocalContractOffers(force = false): void {
    const cityCode = (this.currentCountryCode || 'mx').toLowerCase();
    if (
      !force &&
      this.localContracts.lastOfferDay === this.dayNumber &&
      this.localContracts.offers.length >= 2 &&
      this.localContracts.offers[0]?.cityCode === cityCode
    ) {
      return;
    }
    const eligible = this.getOrderableProductIds();
    const poolIds = eligible.length > 0 ? [...eligible] : (['baguette'] as ProductId[]);
    const clients = this.getLocalClientPoolForCity(cityCode);
    const offers: LocalContractOffer[] = [];
    for (let slot = 0; slot < Math.min(3, clients.length); slot++) {
      const pid = poolIds[(slot + this.dayNumber) % poolIds.length];
      offers.push(this.buildLocalContractOffer(slot, pid, clients[slot]));
    }
    this.localContracts.offers = offers;
    this.localContracts.lastOfferDay = this.dayNumber;
  }

  acceptLocalContract(offerId: string): boolean {
    if (this.localContracts.activeContract) {
      this.setNotice('Ya tienes un contrato local activo. Entrégalo primero.');
      return false;
    }
    const idx = this.localContracts.offers.findIndex((o) => o.id === offerId);
    if (idx === -1) return false;
    const chosen = { ...this.localContracts.offers[idx] };
    // Recalcular ventana horaria cómoda desde la hora actual al momento de aceptar
    const { deadlineDay, deadlineHour } = this.computeContractDeadline(6 + idx * 2);
    chosen.deadlineDay = deadlineDay;
    chosen.deadlineHour = deadlineHour;
    chosen.deliveredQty = 0;

    this.localContracts.offers.splice(idx, 1);
    this.localContracts.activeContract = chosen;
    const hh = chosen.deadlineHour < 10 ? `0${chosen.deadlineHour}:00` : `${chosen.deadlineHour}:00`;
    this.setNotice(
      `Contrato aceptado: ${chosen.clientNameEs} (${chosen.requiredQty}× ${PRODUCTS_CATALOG[chosen.productId]?.shortName ?? chosen.productId}) antes de las ${hh}.`,
    );
    return true;
  }

  deliverToLocalContract(): {
    ok: boolean;
    delivered: number;
    completed: boolean;
    rewardMoney: number;
  } {
    const c = this.localContracts.activeContract;
    if (!c) return { ok: false, delivered: 0, completed: false, rewardMoney: 0 };
    const pState = this.products[c.productId];
    if (!pState || pState.stock <= 0) {
      this.setNotice(
        `Sin stock de ${PRODUCTS_CATALOG[c.productId]?.shortName ?? c.productId} para entregar el contrato.`,
      );
      return { ok: false, delivered: 0, completed: false, rewardMoney: 0 };
    }
    const remaining = Math.max(0, c.requiredQty - c.deliveredQty);
    if (remaining <= 0) return { ok: false, delivered: 0, completed: false, rewardMoney: 0 };
    const toDeliver = Math.min(remaining, Math.floor(pState.stock));
    if (toDeliver <= 0) return { ok: false, delivered: 0, completed: false, rewardMoney: 0 };

    const stockRes = adjustStockSafe(pState.stock, -toDeliver, this.getMaxStockPerProduct());
    if (!stockRes.ok || stockRes.actualDelta === 0) {
      return { ok: false, delivered: 0, completed: false, rewardMoney: 0 };
    }
    pState.stock = stockRes.next;
    pState.goldenStock = Math.min(pState.stock, pState.goldenStock ?? 0);
    const delivered = Math.abs(stockRes.actualDelta);
    pState.totalSold += delivered;
    this.dayUnitsSold += delivered;
    c.deliveredQty += delivered;

    if (c.deliveredQty < c.requiredQty) {
      this.setNotice(
        `Entrega parcial a ${c.clientNameEs}: ${c.deliveredQty}/${c.requiredQty} piezas.`,
      );
      return { ok: true, delivered, completed: false, rewardMoney: 0 };
    }

    // Contrato completado: pagar base + bono de fidelidad progresivo (+8% por racha, máx +64%)
    const loyaltyPct = Math.min(64, this.localContracts.loyaltyStreak * 8);
    const rewardMoney = Math.round(c.baseRewardMoney * (1 + loyaltyPct / 100) * 100) / 100;
    const isBev = Boolean(PRODUCTS_CATALOG[c.productId]?.isBeverage);
    this.money = Math.round((this.money + rewardMoney) * 100) / 100;
    this.dayGrossSales += rewardMoney;
    if (isBev) {
      this.dayCafeSales += rewardMoney;
    } else {
      this.dayBakerySales += rewardMoney;
    }
    this.economy.totalRevenue += rewardMoney;
    this.lifetimeRevenueAllCycles += rewardMoney;
    const totalXp = c.rewardXp + Math.min(12, this.localContracts.loyaltyStreak * 2);
    this.addXp(totalXp);
    this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.03) * 100) / 100);
    this.localContracts.loyaltyStreak += 1;
    this.localContracts.completedToday += 1;
    this.localContracts.totalCompleted += 1;
    this.localContracts.activeContract = null;
    if (this.localContracts.offers.length < 2) {
      this.refreshLocalContractOffers(true);
    }

    const spot = this.getRegisterCashSpot();
    this.pendingEvents.push({
      id: `lc_done_${Date.now()}`,
      type: 'contract_complete',
      x: spot.x,
      y: 1.85,
      z: spot.z,
      amount: rewardMoney,
      label: c.clientNameEs,
      eventParams: { xp: totalXp, streak: this.localContracts.loyaltyStreak },
    });
    this.setNotice(
      `¡Contrato cumplido con ${c.clientNameEs}! +$${rewardMoney} (Fidelidad ×${this.localContracts.loyaltyStreak}).`,
    );
    return { ok: true, delivered, completed: true, rewardMoney };
  }

  cancelLocalContract(): boolean {
    const c = this.localContracts.activeContract;
    if (!c) return false;
    const softCancelFee = Math.min(this.money, Math.max(0, Math.round(c.softPenaltyMoney * 0.5)));
    this.money = Math.max(0, Math.round((this.money - softCancelFee) * 100) / 100);
    this.localContracts.activeContract = null;
    this.localContracts.loyaltyStreak = 0;
    this.refreshLocalContractOffers(true);
    this.setNotice(
      softCancelFee > 0
        ? `Contrato con ${c.clientNameEs} cancelado (-$${softCancelFee} suave; racha reiniciada).`
        : `Contrato con ${c.clientNameEs} cancelado (racha de fidelidad reiniciada).`,
    );
    return true;
  }

  private checkLocalContractDeadline(currentInGameHour: number): void {
    const c = this.localContracts.activeContract;
    if (!c) return;
    const expired =
      this.dayNumber > c.deadlineDay ||
      (this.dayNumber === c.deadlineDay && currentInGameHour >= c.deadlineHour);
    if (!expired) return;

    const paidPenalty = Math.min(this.money, Math.max(0, c.softPenaltyMoney));
    this.money = Math.max(0, Math.round((this.money - paidPenalty) * 100) / 100);
    this.localContracts.activeContract = null;
    this.localContracts.loyaltyStreak = 0;
    this.localContracts.missedTotal += 1;
    this.refreshLocalContractOffers(true);
    this.setNotice(
      paidPenalty > 0
        ? `Venció el contrato con ${c.clientNameEs}: -$${paidPenalty} y racha reiniciada.`
        : `Venció el contrato con ${c.clientNameEs}: racha de fidelidad reiniciada.`,
    );
  }

  private getLocalContractsSnapshot(): LocalContractsSnapshot {
    const loyaltyStreak = Math.max(0, Math.floor(this.localContracts.loyaltyStreak));
    const loyaltyBonusPct = Math.min(64, loyaltyStreak * 8);
    const active = this.localContracts.activeContract;
    const effectiveActiveReward = active
      ? Math.round(active.baseRewardMoney * (1 + loyaltyBonusPct / 100) * 100) / 100
      : 0;
    let hoursRemaining: number | null = null;
    if (active) {
      const curHour = this.getInGameHour();
      const diffHours = (active.deadlineDay - this.dayNumber) * 24 + (active.deadlineHour - curHour);
      hoursRemaining = Math.max(0, Math.round(diffHours * 10) / 10);
    }
    return {
      offers: this.localContracts.offers.map((o) => ({ ...o })),
      activeContract: active ? { ...active } : null,
      loyaltyStreak,
      completedToday: this.localContracts.completedToday,
      totalCompleted: this.localContracts.totalCompleted,
      missedTotal: this.localContracts.missedTotal,
      lastOfferDay: this.localContracts.lastOfferDay,
      loyaltyBonusPct,
      effectiveActiveReward,
      hoursRemaining,
    };
  }

  private initDailyMissionsForDay(day: number): void {
    const safeDay = Math.max(1, Math.floor(day));
    const scale = Math.min(3, 1 + Math.floor((safeDay - 1) / 3));
    this.dailyMissions = [
      {
        id: `daily_sell_${safeDay}`,
        type: 'daily',
        title: `Meta del Día ${safeDay}: Ventas`,
        description: `Vende ${8 * scale} panes durante la jornada.`,
        metric: 'breadSold',
        target: 8 * scale,
        progress: 0,
        rewardMoney: 95 * scale,
        rewardXp: 12,
        rewardTickets: 0,
        claimed: false,
      },
      {
        id: `daily_bake_${safeDay}`,
        type: 'daily',
        title: `Hornadas del Día ${safeDay}`,
        description: `Hornea ${4 * scale} lotes de pan hoy.`,
        metric: 'batchesBaked',
        target: 4 * scale,
        progress: 0,
        rewardMoney: 85 * scale,
        rewardXp: 10,
        rewardTickets: 0,
        claimed: false,
      },
      {
        id: `daily_flour_${safeDay}`,
        type: 'daily',
        title: `Abasto del Día ${safeDay}`,
        description: `Compra ${2 * scale} sacos de harina.`,
        metric: 'flourBought',
        target: 2 * scale,
        progress: 0,
        rewardMoney: 75 * scale,
        rewardXp: 10,
        rewardTickets: 0,
        claimed: false,
      },
    ];
  }

  // ==========================================
  // INVESTIGACIÓN DE RECETAS & MAESTRÍA
  // ==========================================

  researchRecipe(productId: ProductId): boolean {
    const pState = this.products[productId];
    if (!pState) return false;
    if (pState.researched) return false;

    const cfg = PRODUCTS_CATALOG[productId];
    const reqLevel = cfg.unlockLevel ?? 1;
    if (this.level < reqLevel) {
      this.setNotice(`Requiere Nivel ${reqLevel} para investigar ${cfg.name}`);
      return false;
    }

    if (cfg.requiredMachineId && !hasOwnedShopBaseItem(this.ownedShopItems, cfg.requiredMachineId)) {
      const machineCfg = SHOP_ITEMS_CATALOG.find((it) => it.id === cfg.requiredMachineId);
      const machineName = machineCfg?.name ?? 'la máquina requerida';
      this.setNotice(`Requiere comprar ${machineName} en la Tienda primero`);
      return false;
    }

    const cost = cfg.researchCost ?? 180;
    if (this.money < cost) {
      this.setNotice(`Dinero insuficiente: requiere $${cost}`);
      return false;
    }

    this.money -= cost;
    pState.researched = true;
    pState.unlocked = true;
    pState.stock = cfg.batchSize;
    pState.masteryLevel = 1;
    pState.masteryXp = 0;
    pState.masteryXpNext = 120;

    this.addXp(35);
    this.pendingEvents.push({
      id: `ev_research_${Date.now()}`,
      type: 'recipe_unlock',
      x: 0,
      y: 1.5,
      z: 2.0,
      label: `¡${cfg.name} investigado!`,
    });
    this.setNotice(`¡Receta desbloqueada: ${cfg.name}!`);
    return true;
  }

  addRecipeMastery(productId: ProductId, xpGain: number): void {
    const pState = this.products[productId];
    if (!pState || !pState.researched || pState.masteryLevel >= 5) return;

    pState.masteryXp += xpGain;
    while (pState.masteryXp >= pState.masteryXpNext && pState.masteryLevel < 5) {
      pState.masteryXp -= pState.masteryXpNext;
      pState.masteryLevel++;
      pState.masteryXpNext = Math.round(pState.masteryXpNext * 1.75);
      // Cada nivel de maestría aumenta el valor de venta base un +3%
      pState.price = Math.round((pState.price * 1.03) * 10) / 10;
      this.pendingEvents.push({
        id: `ev_mastery_${Date.now()}`,
        type: 'upgrade',
        x: 0,
        y: 1.8,
        z: 2.0,
        label: `¡Maestría ${PRODUCTS_CATALOG[productId].shortName} Nv.${pState.masteryLevel}!`,
      });
    }
  }

  // ==========================================
  // ENCARGOS ESPECIALES / CATERING MASIVO
  // ==========================================

  private spawnCateringOrder(): void {
    if (this.cateringOrder) return;
    if (this.level < CATERING_UNLOCK_LEVEL) return;

    const available = this.getOrderableProductIds();
    if (available.length < 2) return;

    // Escoger 2 o 3 productos elegibles que el jugador realmente puede producir
    const shuffled = [...available].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(3, available.length));
    const items: CateringOrderItem[] = selected.map((pid) => ({
      productId: pid,
      count: Math.floor(4 + Math.random() * 5), // 4 a 8 unidades cada uno
    }));

    const hasBeverages = selected.some((pid) => PRODUCTS_CATALOG[pid]?.isBeverage);
    const totalUnits = items.reduce((sum, it) => sum + it.count, 0);
    const estValue = items.reduce((sum, it) => {
      const cfg = PRODUCTS_CATALOG[it.productId];
      return sum + (cfg?.fairPrice ?? 6) * it.count;
    }, 0);

    const rewardMoney = Math.round(estValue * 1.65 + 60);
    const rewardXp = Math.round(totalUnits * 4 + 30);
    const totalDuration = 150; // 2.5 minutos

    this.cateringOrder = {
      id: `catering_${Date.now()}`,
      title: 'Banquete para Evento Local',
      description: hasBeverages
        ? `Entrega un lote especial de ${totalUnits} panes y bebidas para la reunión del ayuntamiento.`
        : `Entrega un lote especial de ${totalUnits} panes artesanales para la reunión del ayuntamiento.`,
      items,
      rewardMoney,
      rewardXp,
      timeRemaining: totalDuration,
      totalDuration,
    };

    this.setNotice('¡Nuevo Encargo Especial de la Ciudad recibido!');
  }

  fulfillCateringOrder(): { completed: boolean; earnedMoney: number; earnedXp: number } {
    if (!this.cateringOrder) {
      return { completed: false, earnedMoney: 0, earnedXp: 0 };
    }

    const maxStock = this.getMaxStockPerProduct();

    // Verificar si hay stock suficiente antes de deducir
    for (const it of this.cateringOrder.items) {
      const currentStock = clampStockValue(this.products[it.productId]?.stock ?? 0, maxStock);
      if (currentStock < it.count) {
        this.setNotice(
          `Stock insuficiente de ${PRODUCTS_CATALOG[it.productId].shortName} (${currentStock}/${it.count})`,
        );
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
    }

    // Deducir stock de forma segura (jamás negativo) y otorgar recompensas
    for (const it of this.cateringOrder.items) {
      const st = this.products[it.productId];
      const res = adjustStockSafe(st.stock, -it.count, maxStock);
      if (!res.ok) {
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
      st.stock = res.next;
      const deltaUnits = Math.abs(res.actualDelta);
      st.totalSold += deltaUnits;
      this.dayUnitsSold += deltaUnits;
      this.addRecipeMastery(it.productId, deltaUnits * 12);
    }

    const { rewardMoney, rewardXp } = this.cateringOrder;
    const revenueMult =
      1 + (this.getSecretRecipeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const totalRewardMoney = Math.round(rewardMoney * revenueMult * 100) / 100;

    if (totalRewardMoney > 0) {
      this.money += totalRewardMoney;
      this.dayGrossSales += totalRewardMoney;
      this.dayBakerySales += totalRewardMoney;
      this.economy.totalRevenue += totalRewardMoney;
      this.lifetimeRevenueAllCycles += totalRewardMoney;
    }
    this.addXp(rewardXp);
    this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.08) * 100) / 100);

    if (totalRewardMoney > 0) {
      this.pendingEvents.push({
        id: `ev_catering_${Date.now()}`,
        type: 'sale',
        x: 0,
        y: 1.8,
        z: 3.5,
        amount: totalRewardMoney,
        label: `¡Encargo entregado! +$${totalRewardMoney.toFixed(0)}`,
      });
    }

    this.cateringOrder = null;
    this.cateringSpawnTimer = 90 + Math.random() * 60;
    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(false);
    this.setNotice(`¡Encargo de la ciudad completado con éxito! +$${totalRewardMoney.toFixed(0)}`);
    return { completed: true, earnedMoney: totalRewardMoney, earnedXp: rewardXp };
  }

  // ==========================================
  // PERSONAL (STAFF) Y SEGURIDAD ANTIRROBO
  // ==========================================

  hireStaff(role: StaffRole): boolean {
    if (role === 'guard' && this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.setNotice(`El Velador Nocturno se desbloquea en el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`);
      return false;
    }
    if (role === 'waiter' && this.hasCashierStaff()) {
      this.setNotice('Ya contrataste al Cajero / Recepcionista. Mejóralo con monedas.');
      return false;
    }
    if (role === 'baker' && this.hasBakerStaff()) {
      this.setNotice('Ya contrataste al Panadero de Hornos. Mejóralo con monedas.');
      return false;
    }
    if (role === 'server' && this.hasServerStaff()) {
      this.setNotice('Ya contrataste al Mesero de Salón. Entrénalo con monedas.');
      return false;
    }
    if (role === 'cleaner' && this.hasCleanerStaff()) {
      this.setNotice('Ya contrataste al Personal de Aseo. Entrénalo con monedas.');
      return false;
    }
    if (role === 'promoter' && this.hasPromoterStaff()) {
      this.setNotice('Ya contrataste al Promotor Exterior. Entrénalo o cambia su botarga.');
      return false;
    }
    if (role === 'barista' && this.hasBaristaStaff()) {
      this.setNotice('Ya contrataste al Barista / Encargado de Cafetería. Mejóralo con monedas.');
      return false;
    }
    const cost =
      STAFF_HIRE_COSTS[role as keyof typeof STAFF_HIRE_COSTS] ?? 180;
    if (this.money < cost) {
      this.setNotice(`Dinero insuficiente: requiere $${cost}`);
      return false;
    }

    const perk = STAFF_TRAITS[Math.floor(Math.random() * STAFF_TRAITS.length)];
    const roleName =
      role === 'waiter'
        ? 'Cajero / Recepcionista'
        : role === 'baker'
          ? 'Panadero de Hornos'
          : role === 'barista'
            ? 'Barista de Cafetería'
            : role === 'server'
              ? 'Mesero de Salón'
              : role === 'cleaner'
                ? 'Personal de Aseo'
                : role === 'promoter'
                  ? 'Promotor con Botarga'
                  : role === 'guard'
                    ? 'Velador Nocturno'
                    : 'Operario';
    const member: HiredStaffMember = {
      id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: role === 'guard' ? `${roleName} #${this.hiredStaff.filter((s) => s.role === 'guard').length + 1}` : roleName,
      role,
      level: 1,
      hiredCost: cost,
      upkeepCost: Math.round(cost * 0.12),
      traitName: perk.name,
      bonusPercent: perk.bonusPercent,
      speedLevel: 1,
      capacityLevel: 1,
    };

    this.money -= cost;
    this.hiredStaff.push(member);
    if (role === 'barista' && this.products.cafe_espresso) {
      this.products.cafe_espresso.unlocked = true;
      this.products.cafe_espresso.researched = true;
      const maxStock = this.getMaxStockPerProduct();
      if (this.products.cafe_espresso.stock <= 0) {
        this.products.cafe_espresso.stock = clampStockValue(3, maxStock);
      }
    }
    this.syncStaffVisuals();
    this.setNotice(`¡Contratado: ${member.name} (${perk.name} +${Math.max(2, Math.round(perk.bonusPercent / 2))} pts)!`);
    return true;
  }

  selectOrBuyPromoterSkin(skinId: PromoterSkinId): boolean {
    const cfg = PROMOTER_SKINS_CATALOG.find((s) => s.id === skinId);
    if (!cfg) return false;
    if (this.unlockedPromoterSkins.has(skinId)) {
      this.promoterSkinId = skinId;
      this.syncStaffVisuals();
      this.setNotice(`¡Botarga equipada: ${cfg.nameEs}!`);
      return true;
    }
    if (this.money < cfg.cost) {
      this.setNotice(`Requiere $${cfg.cost} para desbloquear ${cfg.nameEs}`);
      return false;
    }
    this.money -= cfg.cost;
    this.unlockedPromoterSkins.add(skinId);
    this.promoterSkinId = skinId;
    this.syncStaffVisuals();
    this.setNotice(`¡Botarga comprada y equipada: ${cfg.nameEs}!`);
    return true;
  }

  trainStaff(staffId: string): boolean {
    const mem = this.hiredStaff.find((s) => s.id === staffId);
    if (!mem || mem.level >= 5) return false;
    if (mem.role === 'guard' && this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.setNotice(`La seguridad se desbloquea en el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`);
      return false;
    }
    const trainCost = Math.round(mem.hiredCost * 0.65 * mem.level);
    if (this.money < trainCost) {
      this.setNotice(`Requiere $${trainCost} para entrenar`);
      return false;
    }
    this.money -= trainCost;
    mem.level++;
    mem.bonusPercent += 4;
    mem.speedLevel = Math.min(MAX_HELPER_SKILL_LEVEL, Math.max(mem.speedLevel ?? 1, mem.level));
    mem.capacityLevel = Math.min(MAX_HELPER_SKILL_LEVEL, Math.max(mem.capacityLevel ?? 1, mem.level));
    mem.upkeepCost = Math.round(mem.upkeepCost * 1.25);
    this.staffEnergy = Math.min(100, this.staffEnergy + 16);
    this.staffLastDayInRed = false;
    this.setNoticeSpec('staff_trained', { name: mem.name, level: mem.level });
    return true;
  }

  upgradeStaffSkill(staffId: string, skill: 'speed' | 'capacity'): boolean {
    const mem = this.hiredStaff.find((s) => s.id === staffId);
    if (!mem) return false;
    const key = skill === 'speed' ? 'speedLevel' : 'capacityLevel';
    const curLv = Math.max(1, Math.floor(mem[key] ?? mem.level ?? 1));
    const cost = getHelperSkillUpgradeCost(curLv, mem.hiredCost);
    if (cost === null || curLv >= MAX_HELPER_SKILL_LEVEL) return false;
    if (this.money < cost) {
      this.setNoticeSpec('staff_skill_no_money', { cost, skill });
      return false;
    }
    this.money = Math.max(0, Math.round((this.money - cost) * 100) / 100);
    this.economy.totalUpgradeSpend += cost;
    this.economy.upgradesBought++;
    const nextLv = Math.min(MAX_HELPER_SKILL_LEVEL, curLv + 1);
    mem[key] = nextLv;
    mem.bonusPercent += 3;
    this.staffEnergy = Math.min(100, this.staffEnergy + 14);
    this.staffLastDayInRed = false;

    // Sincronizar con el perfil del empleado principal si corresponde
    if (mem.role === 'baker') {
      if (skill === 'speed') {
        this.principalBakers.master_baker.speedLevel = Math.max(
          this.principalBakers.master_baker.speedLevel,
          nextLv,
        );
      } else {
        this.principalBakers.master_baker.carryLevel = Math.max(
          this.principalBakers.master_baker.carryLevel,
          nextLv,
        );
      }
    } else if (mem.role === 'waiter') {
      if (skill === 'speed') {
        this.principalBakers.master_cashier.speedLevel = Math.max(
          this.principalBakers.master_cashier.speedLevel,
          nextLv,
        );
      } else {
        this.principalBakers.master_cashier.carryLevel = Math.max(
          this.principalBakers.master_cashier.carryLevel,
          nextLv,
        );
      }
    } else if (mem.role === 'barista') {
      if (skill === 'speed') {
        this.principalBakers.master_barista.speedLevel = Math.max(
          this.principalBakers.master_barista.speedLevel,
          nextLv,
        );
      } else {
        this.principalBakers.master_barista.carryLevel = Math.max(
          this.principalBakers.master_barista.carryLevel,
          nextLv,
        );
      }
    }

    this.setNoticeSpec('staff_skill_upgraded', { name: mem.name, skill, level: nextLv });
    return true;
  }

  isFloorZoneUnlocked(zoneId: BakeryFloorZoneId): boolean {
    if (zoneId === 'second_oven' && this.getOwnedArtisanOvenIds().length >= 2) {
      return true;
    }
    return this.unlockedFloorZones.has(zoneId);
  }

  unlockFloorZone(zoneId: BakeryFloorZoneId): boolean {
    if (this.isFloorZoneUnlocked(zoneId)) return false;
    const cfg = FLOOR_ZONES_CATALOG.find((z) => z.id === zoneId);
    if (!cfg) return false;
    if (this.money < cfg.cost) {
      this.setNoticeSpec('floor_zone_no_money', { zoneId, cost: cfg.cost });
      return false;
    }
    this.money = Math.max(0, Math.round((this.money - cfg.cost) * 100) / 100);
    this.economy.totalUpgradeSpend += cfg.cost;
    this.economy.upgradesBought++;
    this.unlockedFloorZones.add(zoneId);
    this.popularity = Math.min(100, this.popularity + 4);
    this.addXp(18);
    this.syncUnlockedCoreObjects();
    this.recalculateActiveNavigationPaths();
    this.placementVersion++;

    if (zoneId === 'coffee_bar' && this.products.cafe_espresso) {
      this.products.cafe_espresso.unlocked = true;
      this.products.cafe_espresso.researched = true;
      const maxStock = this.getMaxStockPerProduct();
      if (this.products.cafe_espresso.stock < 4) {
        this.products.cafe_espresso.stock = clampStockValue(4, maxStock);
      }
    } else if (zoneId === 'cold_pastry_case' && this.products.tarta) {
      this.products.tarta.unlocked = true;
      this.products.tarta.researched = true;
      const maxStock = this.getMaxStockPerProduct();
      if (this.products.tarta.stock < 4) {
        this.products.tarta.stock = clampStockValue(4, maxStock);
      }
    }

    const placedId: MovableObjectId | null =
      zoneId === 'coffee_bar'
        ? 'zone_coffee_bar'
        : zoneId === 'cold_pastry_case'
          ? 'zone_cold_pastry_case'
          : zoneId === 'vip_tables_zone'
            ? 'zone_vip_tables'
            : ('machArtisanOven__2' as ShopItemId);
    const placedTf = placedId ? this.placedObjects.get(placedId) : undefined;
    const fxPos = placedId && placedTf ? getObjectWorldCenter(placedId, placedTf) : { x: cfg.x, z: cfg.z };

    this.pendingEvents.push({
      id: `zone_${zoneId}_${Date.now()}`,
      type: 'floor_zone_unlock',
      x: fxPos.x,
      y: 1.45,
      z: fxPos.z,
      eventKey: 'floor_zone_unlock',
      eventParams: { zoneId },
    });
    this.setNoticeSpec('floor_zone_unlocked', { zoneId });
    return true;
  }

  spawnCashPile(source: 'register' | 'table', x: number, z: number, amount: number): void {
    const cleanAmt = Math.round(Math.max(0.01, amount) * 100) / 100;
    if (cleanAmt <= 0) return;
    const billsToAdd = Math.max(1, Math.min(8, Math.ceil(cleanAmt / 5)));
    const existing = this.cashPiles.find(
      (p) => p.source === source && Math.hypot(p.x - x, p.z - z) < 0.9,
    );
    if (existing) {
      existing.amount = Math.round((existing.amount + cleanAmt) * 100) / 100;
      existing.billCount = Math.min(24, existing.billCount + billsToAdd);
      existing.createdAt = Date.now();
      return;
    }
    this.cashPiles.push({
      id: `cash_${Date.now()}_${this.cashPileCounter++}`,
      source,
      x,
      y: source === 'register' ? 0.98 : 0.78,
      z,
      amount: cleanAmt,
      billCount: Math.min(24, billsToAdd),
      createdAt: Date.now(),
    });
  }

  collectCashPile(
    pileId: string,
    collectorX?: number,
    collectorZ?: number,
    collectorRole: 'cashier' | 'server' | 'baker' | 'barista' | 'manual' = 'manual',
  ): number {
    const idx = this.cashPiles.findIndex((p) => p.id === pileId);
    if (idx === -1) return 0;
    const [pile] = this.cashPiles.splice(idx, 1);
    const amount = Math.round(Math.max(0, pile.amount) * 100) / 100;
    if (amount <= 0) return 0;
    this.money = Math.round((this.money + amount) * 100) / 100;
    const cashierSpot = this.getCashierStandSpot();
    const tx = collectorX ?? cashierSpot.x;
    const tz = collectorZ ?? cashierSpot.z;
    this.pendingEvents.push({
      id: `cash_pick_${Date.now()}_${this.cashPileCounter++}`,
      type: 'cash_pickup',
      x: pile.x,
      y: pile.y + 0.22,
      z: pile.z,
      amount,
      eventParams: {
        targetX: tx,
        targetZ: tz,
        billCount: pile.billCount,
        collectorRole,
        source: pile.source,
      },
    });
    return amount;
  }

  collectAllCashPiles(): number {
    let total = 0;
    while (this.cashPiles.length > 0) {
      total += this.collectCashPile(this.cashPiles[0].id);
    }
    return Math.round(total * 100) / 100;
  }

  private updateCashPilesProximity(): void {
    if (this.cashPiles.length === 0) return;
    const now = Date.now();

    // Lista de personajes activos del equipo que pueden recoger pilas al acercarse
    const collectors: Array<{
      x: number;
      z: number;
      radius: number;
      role: 'cashier' | 'server' | 'baker' | 'barista';
    }> = [];
    if (this.staff.cashierActive) {
      const capLv = Math.max(
        this.principalBakers.master_cashier.carryLevel,
        this.hiredStaff.find((s) => s.role === 'waiter')?.capacityLevel ?? 1,
      );
      collectors.push({
        x: this.staff.cashierX,
        z: this.staff.cashierZ,
        radius: 2.1 + (capLv - 1) * 0.26,
        role: 'cashier',
      });
    }
    if (this.staff.serverActive) {
      const capLv = this.hiredStaff.find((s) => s.role === 'server')?.capacityLevel ?? 1;
      collectors.push({
        x: this.staff.serverX,
        z: this.staff.serverZ,
        radius: 1.8 + (capLv - 1) * 0.28,
        role: 'server',
      });
    }
    if (this.staff.bakerActive) {
      const capLv = Math.max(
        this.principalBakers.master_baker.carryLevel,
        this.hiredStaff.find((s) => s.role === 'baker')?.capacityLevel ?? 1,
      );
      collectors.push({
        x: this.staff.bakerX,
        z: this.staff.bakerZ,
        radius: 1.45 + (capLv - 1) * 0.14,
        role: 'baker',
      });
    }
    if (this.staff.baristaActive) {
      const capLv = Math.max(
        this.principalBakers.master_barista.carryLevel,
        this.hiredStaff.find((s) => s.role === 'barista')?.capacityLevel ?? 1,
      );
      collectors.push({
        x: this.staff.baristaX,
        z: this.staff.baristaZ,
        radius: 1.55 + (capLv - 1) * 0.14,
        role: 'barista',
      });
    }

    const cashierSpot = this.getCashierStandSpot();
    for (let i = this.cashPiles.length - 1; i >= 0; i--) {
      const pile = this.cashPiles[i];
      const ageMs = now - pile.createdAt;
      // Breve pausa de 650ms para que el jugador vea crecer la pila antes de ser recogida
      if (ageMs < 650) continue;

      let picked = false;
      for (let c = 0; c < collectors.length; c++) {
        const col = collectors[c];
        if (Math.hypot(col.x - pile.x, col.z - pile.z) <= col.radius) {
          this.collectCashPile(pile.id, col.x, col.z, col.role);
          picked = true;
          break;
        }
      }
      if (!picked && ageMs > 9500) {
        // Recolección automática de respaldo si no hay personal cerca para que jamás se pierdan ganancias
        this.collectCashPile(pile.id, cashierSpot.x, cashierSpot.z, 'manual');
      }
    }
  }

  getStaffMood(): StaffMoraleMood {
    if (this.staffEnergy >= 78) return 'optimal';
    if (this.staffEnergy >= 55) return 'steady';
    return 'tired';
  }

  getStaffSpeedMultiplier(): number {
    if (this.staffMoraleBoostSeconds > 0) return 1.1;
    const mood = this.getStaffMood();
    if (mood === 'optimal') return 1.0;
    if (mood === 'steady') return 0.93;
    return 0.85;
  }

  getStaffBreakCost(): number {
    const activeCount = Math.max(
      1,
      this.hiredStaff.filter((s) => s.role !== 'guard').length +
        (this.upgrades.bakerAssistant > 0 ? 1 : 0) +
        (this.upgrades.cashierBot > 0 ? 1 : 0),
    );
    return 15 + activeCount * 5;
  }

  giveStaffCoffeeBreak(): boolean {
    const cost = this.getStaffBreakCost();
    if (this.money < cost) {
      this.setNotice(`Requiere $${cost} para dar un respiro con café al personal`);
      return false;
    }
    this.money = Math.max(0, Math.round((this.money - cost) * 100) / 100);
    this.dayIngredientCosts = Math.round((this.dayIngredientCosts + cost) * 100) / 100;
    this.economy.totalIngredientCost =
      Math.round((this.economy.totalIngredientCost + cost) * 100) / 100;
    this.staffEnergy = 100;
    this.staffLastDayInRed = false;
    this.staffMoraleBoostSeconds = 90;
    const regSpot = BAKERY_LAYOUT.registerPaySpot;
    this.pendingEvents.push({
      id: `staff_break_${Date.now()}`,
      type: 'clean_sparkle',
      x: regSpot.x,
      y: 1.75,
      z: regSpot.z - 0.4,
      amount: 100,
      label: '☕ ¡Ánimo 100% (+10% vel.)!',
    });
    this.setNotice('¡Respiro y café para el equipo! Energía al 100% y +10% de velocidad.');
    return true;
  }

  private getEffectiveEconomyLevel(): number {
    const lv = Math.max(1, Math.floor(Number.isFinite(this.level) ? this.level : 1));
    if (lv <= 15) return lv;
    return 15 + Math.min(18, Math.round(Math.log2(lv - 14) * 3.2));
  }

  getMaxActiveCustomers(): number {
    const safeLv = Math.max(1, Math.floor(Number.isFinite(this.level) ? this.level : 1));
    const expansionBonus = Math.min(3, Math.floor(this.expansionLevel / 2));
    const rushBonus = this.rushHourActive ? 1 : 0;
    let base: number;
    if (safeLv === 1) {
      base = 3;
    } else if (safeLv === 2) {
      base = 4;
    } else if (safeLv === 3) {
      base = 5;
    } else if (safeLv <= 6) {
      base = 5 + Math.floor((safeLv - 2) * 0.75);
    } else {
      base = Math.min(9, 7 + Math.floor(Math.log2(safeLv - 5) * 0.7));
    }
    return Math.max(3, Math.min(MAX_CUSTOMERS, base + expansionBonus + rushBonus));
  }

  private getBaseCustomerSpawnInterval(): number {
    const safeLv = Math.max(1, Math.floor(Number.isFinite(this.level) ? this.level : 1));
    let base: number;
    if (safeLv === 1) {
      base = 7.4;
    } else if (safeLv === 2) {
      base = 6.0;
    } else if (safeLv === 3) {
      base = 5.1;
    } else if (safeLv <= 6) {
      base = 4.5 - (safeLv - 4) * 0.4;
    } else {
      base = Math.max(2.6, 3.6 - Math.min(1.0, Math.log2(safeLv - 5) * 0.24));
    }
    return this.rushHourActive ? Math.max(2.1, base * 0.78) : base;
  }

  getExtendedShiftDailyCost(): number {
    const staffCount = Math.max(1, this.hiredStaff.filter((s) => s.role !== 'guard').length);
    return 26 + this.getEffectiveEconomyLevel() * 5 + staffCount * 5;
  }

  isExtendedShiftWindowActive(): boolean {
    if (!this.extendedShiftEnabled) return false;
    const hr = this.getInGameHour();
    return hr >= 20 || hr < 2;
  }

  toggleExtendedShift(): boolean {
    if (!this.extendedShiftEnabled) {
      const cost = this.getExtendedShiftDailyCost();
      if (!this.dayExtendedShiftPaid) {
        if (this.money < cost) {
          this.setNotice(`Requiere $${cost} para activar el Turno Extendido (20:00–02:00)`);
          return false;
        }
        this.money = Math.max(0, Math.round((this.money - cost) * 100) / 100);
        this.dayExtendedShiftPaid = true;
        this.dayExtendedShiftCost += cost;
        this.economy.totalOperatingCost =
          Math.round((this.economy.totalOperatingCost + cost) * 100) / 100;
      }
      this.extendedShiftEnabled = true;
      const regSpot = BAKERY_LAYOUT.registerPaySpot;
      this.pendingEvents.push({
        id: `ext_shift_${Date.now()}`,
        type: 'upgrade',
        x: regSpot.x,
        y: 1.75,
        z: regSpot.z,
        label: '🌙 Turno Extendido 20:00–02:00',
      });
      this.setNotice(
        `¡Turno Extendido (20:00–02:00) activo! Más clientes nocturnos y propinas extra (-$${cost}/día).`,
      );
      return true;
    }
    this.extendedShiftEnabled = false;
    this.setNotice('Turno Extendido desactivado. Horario habitual restablecido.');
    return true;
  }

  fireStaff(staffId: string): boolean {
    const idx = this.hiredStaff.findIndex((s) => s.id === staffId);
    if (idx === -1) return false;
    const mem = this.hiredStaff[idx];
    this.hiredStaff.splice(idx, 1);
    this.syncStaffVisuals();
    this.setNotice(`${mem.name} ha sido despedido.`);
    return true;
  }

  buySecurityUpgrade(upgradeId: SecurityUpgradeId): boolean {
    if (this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.setNotice(`La seguridad se desbloquea en el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`);
      return false;
    }
    const currentLv = this.securityUpgrades[upgradeId] ?? 0;
    if (currentLv >= 3) return false;
    const baseCost = upgradeId === 'alarm' ? 140 : upgradeId === 'cameras' ? 220 : upgradeId === 'reinforced_locks' ? 310 : 450;
    const cost = Math.round(baseCost * (currentLv + 1));
    if (this.money < cost) {
      this.setNotice(`Requiere $${cost} para mejorar seguridad`);
      return false;
    }
    this.money -= cost;
    this.securityUpgrades[upgradeId] = currentLv + 1;
    this.syncStaffVisuals();
    this.setNoticeSpec('security_upgraded', { upgradeId, level: currentLv + 1 });
    return true;
  }

  catchThief(caughtByGuard = false): void {
    if (!this.activeThief || this.activeThief.state !== 'stealing') return;
    this.activeThief.state = 'caught';
    const baseReward = 50 + Math.floor(Math.random() * 40);
    const guardBonus = caughtByGuard ? 15 : 10;
    const reward = baseReward + guardBonus;
    this.money += reward;
    this.thievesFoiled++;
    this.dayThievesFoiled++;
    this.daySecurityBonus += reward;
    this.addXp(caughtByGuard ? 12 : 8);
    this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.04) * 100) / 100);
    this.pendingEvents.push({
      id: `ev_thief_${Date.now()}`,
      type: 'security_reward',
      x: this.activeThief.x,
      y: 1.65,
      z: this.activeThief.z,
      amount: reward,
      eventKey: caughtByGuard ? 'thief_caught_guard' : 'thief_caught_manual',
    });
    this.setNoticeSpec(caughtByGuard ? 'thief_caught_guard' : 'thief_caught', {
      amount: reward,
    });
    this.activeThief = null;
    this.thiefSpawnTimer = 80 + Math.random() * 60;
  }

  private updateThief(dt: number): void {
    // Los incidentes de robo y seguridad comienzan en el Nivel 3
    if (this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.activeThief = null;
      return;
    }
    const conqueredTier = this.conqueredCountries.length;
    const currentHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
    const isNightShift = currentHour >= 21 || currentHour < 5;
    const nightPressureMult = isNightShift ? Math.min(1.35, 1.1 + conqueredTier * 0.08) : 1;

    // Si no hay ladrón, evaluar spawn aleatorio con cadencia cómoda en sesiones largas
    if (!this.activeThief) {
      this.thiefSpawnTimer -= dt * (this.speed > 0 ? this.speed : 0) * nightPressureMult;
      if (this.thiefSpawnTimer <= 0) {
        const hiredGuardCount = this.hiredStaff.filter((s) => s.role === 'guard').length;
        const guardDeterrence = isNightShift
          ? hiredGuardCount * 0.25 + this.securityUpgrades.guard * 0.2
          : hiredGuardCount * 0.1 + this.securityUpgrades.guard * 0.14;
        const securityShield =
          this.securityUpgrades.alarm * 0.16 +
          this.securityUpgrades.cameras * 0.22 +
          this.securityUpgrades.reinforced_locks * 0.22 +
          guardDeterrence;
        const baseChance = Math.min(0.86, 0.65 + conqueredTier * 0.05 + (isNightShift ? 0.06 : 0));
        const chance = Math.max(0.12, baseChance - securityShield);
        if (Math.random() < chance && this.money > 25) {
          // Margen cómodo de reacción incluso a 2x/3x y en ciudades avanzadas
          const securityTimeBonus =
            this.securityUpgrades.alarm * 3.5 + this.securityUpgrades.reinforced_locks * 3.0;
          const stealDuration =
            Math.max(
              28.0,
              34 - conqueredTier * 0.9 - (isNightShift && conqueredTier > 0 ? 0.8 : 0),
            ) + securityTimeBonus;
          const regSpot = this.getCashierStandSpot();
          const startX = Math.random() < 0.5 ? -3.6 : 3.6;
          this.activeThief = {
            id: `thief_${Date.now()}`,
            x: startX,
            z: 5.7,
            targetX: regSpot.x,
            targetZ: regSpot.z + 1.0,
            remainingTime: stealDuration,
            duration: stealDuration,
            state: 'stealing',
          };
          this.pendingEvents.push({
            id: `ev_thief_alert_${Date.now()}`,
            type: 'thief_alert',
            x: startX,
            y: 1.7,
            z: 5.2,
          });
          this.setNoticeSpec(
            conqueredTier > 0 && isNightShift ? 'thief_alert_expert' : 'thief_alert',
          );
        } else {
          const minCooldown = Math.max(68, 105 - conqueredTier * 6);
          this.thiefSpawnTimer = minCooldown + Math.random() * 45;
        }
      }
      return;
    }

    // Mover ladrón visiblemente hacia el acceso / caja (nunca avanza en pausa)
    const thiefTimeScale =
      this.speed === 0 ? 0 : this.speed === 1 ? 1 : this.speed === 2 ? 1.12 : 1.22;
    const dx = this.activeThief.targetX - this.activeThief.x;
    const dz = this.activeThief.targetZ - this.activeThief.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.25 && thiefTimeScale > 0) {
      const step = Math.min(dist, 1.15 * dt * thiefTimeScale);
      this.activeThief.x += (dx / dist) * step;
      this.activeThief.z += (dz / dist) * step;
    }

    // Temporizador justo respecto al tiempo real del jugador (jamás corre en pausa ni castiga en 2x/3x)
    if (thiefTimeScale > 0) {
      this.activeThief.remainingTime -= dt * thiefTimeScale;
    }
    if (this.activeThief.remainingTime <= 0) {
      // El ladrón escapa con dinero (mayor botín en ciudades avanzadas)
      const baseSteal = 35 + conqueredTier * 12;
      const loss = Math.min(this.money, Math.floor(baseSteal + Math.random() * 45));
      this.money -= loss;
      this.dayTheftLosses += loss;
      this.nightHadTheftLoss = true;
      this.reputationMetrics.theftsSufferedCount += 1;
      this.bakeryRating = Math.max(1, Math.round((this.bakeryRating - 0.05) * 100) / 100);
      this.pushReputationReviewEntry(
        'poor',
        'thief_escaped',
        'Vecino alerta',
        'Concerned Neighbor',
        'baguette',
        -0.05,
      );
      this.setNoticeSpec('thief_escaped_cash', { amount: loss });
      this.activeThief = null;
      const nextCooldown = Math.max(65, 95 - conqueredTier * 6);
      this.thiefSpawnTimer = nextCooldown + Math.random() * 45;
    }
  }

  private hasBakerStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'baker') || this.upgrades.bakerAssistant > 0;
  }

  private hasCashierStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'waiter') || this.upgrades.cashierBot > 0;
  }

  private hasServerStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'server');
  }

  private hasCleanerStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'cleaner');
  }

  private hasPromoterStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'promoter');
  }

  private hasBaristaStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'barista');
  }

  private getOrientedStationFrontSpot(
    id: MovableObjectId,
    localX: number,
    localZ: number,
  ): { x: number; z: number; rotY: number } | null {
    const tf = this.placedObjects.get(id);
    if (!tf) return null;
    const center = getObjectWorldCenter(id, tf);
    const rad = (tf.rotSteps * Math.PI) / 2;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rawX = center.x + localX * cos + localZ * sin;
    const rawZ = center.z - localX * sin + localZ * cos;
    const m = getBakeryExpansionMetrics(this.expansionLevel);
    const x = Math.max(m.minGx - 0.35, Math.min(m.maxGx + 0.35, rawX));
    const z = Math.max(m.minGz - 0.35, Math.min(m.maxGz + 0.85, rawZ));
    return {
      x,
      z,
      rotY: Math.atan2(center.x - x, center.z - z),
    };
  }

  hasEspressoMachinePlaced(): boolean {
    if (this.placedObjects.has('zone_coffee_bar') || this.unlockedFloorZones.has('coffee_bar')) {
      return true;
    }
    for (const id of this.placedObjects.keys()) {
      if (getBaseMovableId(id) === 'machEspressoBarista') return true;
    }
    return this.ownedShopItems.has('machEspressoBarista');
  }

  getEspressoMachineStandSpot(): { x: number; z: number; rotY: number } {
    for (const [id] of this.placedObjects.entries()) {
      if (getBaseMovableId(id) === 'machEspressoBarista') {
        const spot = this.getOrientedStationFrontSpot(id, 0, 0.72);
        if (spot) return spot;
      }
    }
    const coffeeBarSpot = this.getOrientedStationFrontSpot('zone_coffee_bar', 0, 0.88);
    if (coffeeBarSpot) return coffeeBarSpot;
    if (this.unlockedFloorZones.has('coffee_bar')) {
      return {
        x: 1.65,
        z: -2.18,
        rotY: Math.PI,
      };
    }
    return {
      x: 2.35,
      z: -1.45,
      rotY: Math.PI,
    };
  }

  private getColdPastryCaseWorldPos(): { x: number; z: number } {
    const tf = this.placedObjects.get('zone_cold_pastry_case');
    if (tf) {
      const center = getObjectWorldCenter('zone_cold_pastry_case', tf);
      return { x: center.x, z: center.z };
    }
    return { x: 3.95, z: -2.95 };
  }

  private hasGuardStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'guard') || this.securityUpgrades.guard > 0;
  }

  private syncStaffVisuals(): void {
    this.staff.bakerActive = this.hasBakerStaff();
    this.staff.cashierActive = this.hasCashierStaff();
    this.staff.serverActive = this.hasServerStaff();
    this.staff.cleanerActive = this.hasCleanerStaff();
    this.staff.promoterActive = this.hasPromoterStaff();
    this.staff.promoterSkinId = this.promoterSkinId;
    this.staff.baristaActive = this.hasBaristaStaff();
    this.staff.guardActive = this.hasGuardStaff();
    const hour = this.getInGameHour();
    this.staff.guardOnDuty = this.staff.guardActive && (hour >= 21 || hour < 5);
  }

  private normalizeReputationMetrics(raw?: Partial<ReputationMetrics> | null): ReputationMetrics {
    const base = createDefaultReputationMetrics();
    if (!raw || typeof raw !== 'object') return base;
    const recent = Array.isArray(raw.recentReviews)
      ? raw.recentReviews
          .filter((r) => r && typeof r === 'object' && typeof r.reason === 'string')
          .slice(0, 4)
          .map((r, idx) => ({
            id: typeof r.id === 'string' ? r.id : `rep_rev_${idx}`,
            dayNumber: Math.max(1, Math.floor(Number(r.dayNumber) || 1)),
            sentiment: (r.sentiment === 'great' || r.sentiment === 'good' || r.sentiment === 'ok' || r.sentiment === 'poor'
              ? r.sentiment
              : 'good') as CustomerReviewSentiment,
            reason: r.reason as CustomerReviewReason,
            customerNameEs: typeof r.customerNameEs === 'string' ? r.customerNameEs : 'Cliente',
            customerNameEn: typeof r.customerNameEn === 'string' ? r.customerNameEn : 'Guest',
            productId: (r.productId || 'baguette') as ProductId,
            delta: Number.isFinite(Number(r.delta)) ? Number(r.delta) : 0,
          }))
      : [];
    return {
      freshServiceCount: Math.max(0, Math.floor(Number(raw.freshServiceCount) || 0)),
      cleanNightsCount: Math.max(0, Math.floor(Number(raw.cleanNightsCount) || 0)),
      abandonedQueueCount: Math.max(0, Math.floor(Number(raw.abandonedQueueCount) || 0)),
      spoilageEventsCount: Math.max(0, Math.floor(Number(raw.spoilageEventsCount) || 0)),
      theftsSufferedCount: Math.max(0, Math.floor(Number(raw.theftsSufferedCount) || 0)),
      recentReviews: recent,
    };
  }

  private pushReputationReviewEntry(
    sentiment: CustomerReviewSentiment,
    reason: CustomerReviewReason,
    customerNameEs: string,
    customerNameEn: string,
    productId: ProductId,
    delta: number,
  ): void {
    this.reputationReviewSeq++;
    this.reputationMetrics.recentReviews = [
      {
        id: `reprev_${this.dayNumber}_${this.reputationReviewSeq}`,
        dayNumber: this.dayNumber,
        sentiment,
        reason,
        customerNameEs,
        customerNameEn,
        productId,
        delta: Math.round(delta * 100) / 100,
      },
      ...this.reputationMetrics.recentReviews,
    ].slice(0, 4);
  }

  private getSeasonalSnapshot(): SeasonalSpecialtySnapshot {
    const theme = getSeasonalThemeForDay(this.dayNumber, this.currentCountryCode);
    const dayInCycle = ((Math.max(1, this.dayNumber) - 1) % 2) + 1;
    const daysRemainingInSeason = Math.max(1, 3 - dayInCycle);
    return {
      theme,
      dayInCycle,
      daysRemainingInSeason,
      isSeasonHighlightActive: true,
    };
  }

  private getReputationSummarySnapshot(): ReputationSummary {
    return getReputationSummary(this.bakeryRating, this.reputationMetrics);
  }

  /**
   * Avanza hacia (tx, tz) con límite de paso y deslizamiento suave alrededor de
   * muebles/estaciones reubicados para evitar choques o atascos en 1x/2x/3x.
   */
  private moveTowardPoint(
    x: number,
    z: number,
    tx: number,
    tz: number,
    maxStep: number,
    arrivalThreshold = 0.16,
    avoidObstacles = false,
    actorRadius = 0.21,
  ): { x: number; z: number; rotY: number; arrived: boolean } {
    const dx = tx - x;
    const dz = tz - z;
    const dist = Math.hypot(dx, dz);
    if (dist <= arrivalThreshold || maxStep >= dist) {
      return {
        x: tx,
        z: tz,
        rotY: dist > 0.001 ? Math.atan2(dx, dz) : 0,
        arrived: true,
      };
    }

    const ux = dx / dist;
    const uz = dz / dist;
    let nx = x + ux * maxStep;
    let nz = z + uz * maxStep;

    if (avoidObstacles) {
      this.ensureNavCache();
      const boxes = this.navObstacleBoxes;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const minX = b.minX - actorRadius;
        const maxX = b.maxX + actorRadius;
        const minZ = b.minZ - actorRadius;
        const maxZ = b.maxZ + actorRadius;
        // Ignorar cajas que ya contienen origen o que están junto al destino objetivo
        if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) continue;
        if (tx >= b.minX - 0.55 && tx <= b.maxX + 0.55 && tz >= b.minZ - 0.55 && tz <= b.maxZ + 0.55) {
          continue;
        }
        if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
          const penLeft = nx - minX;
          const penRight = maxX - nx;
          const penTop = nz - minZ;
          const penBottom = maxZ - nz;
          const minPenX = penLeft < penRight ? penLeft : penRight;
          const minPenZ = penTop < penBottom ? penTop : penBottom;
          const cx = (minX + maxX) * 0.5;
          const cz = (minZ + maxZ) * 0.5;
          if (minPenZ <= minPenX) {
            const slideDirX = Math.abs(tx - x) > 0.12 ? Math.sign(tx - x) : nx >= cx ? 1 : -1;
            nx = x + slideDirX * maxStep * 0.96;
            nz = z;
          } else {
            const slideDirZ = Math.abs(tz - z) > 0.12 ? Math.sign(tz - z) : nz >= cz ? 1 : -1;
            nx = x;
            nz = z + slideDirZ * maxStep * 0.96;
          }
          break;
        }
      }
      const m = getBakeryExpansionMetrics(this.expansionLevel);
      const minWalkX = this.patioLeftUnlocked ? m.minGx - 3.6 : m.minGx - 0.48;
      const maxWalkX = this.patioRightUnlocked ? m.maxGx + 3.6 : m.maxGx + 0.48;
      nx = Math.max(minWalkX, Math.min(maxWalkX, nx));
      nz = Math.max(m.minGz - 0.48, Math.min(m.maxGz + 2.6, nz));
    }

    const stepDx = nx - x;
    const stepDz = nz - z;
    return {
      x: nx,
      z: nz,
      rotY: Math.hypot(stepDx, stepDz) > 0.0005 ? Math.atan2(stepDx, stepDz) : Math.atan2(dx, dz),
      arrived: false,
    };
  }

  private getRegisterCustomerPaySpot(): { x: number; z: number; rotY: number } {
    const oriented = this.getOrientedStationFrontSpot('station_register', 0, 1.08);
    if (oriented) return oriented;
    return {
      x: BAKERY_LAYOUT.registerPaySpot.x,
      z: BAKERY_LAYOUT.registerPaySpot.z,
      rotY: Math.PI,
    };
  }

  private getQueueSlotPosition(rank: number): { x: number; z: number; rotY: number } {
    const paySpot = this.getRegisterCustomerPaySpot();
    if (rank <= 0) return paySpot;
    const regTf = this.placedObjects.get('station_register');
    const isDefaultRegister =
      !regTf ||
      (Math.abs(regTf.gx - 2) < 0.85 && Math.abs(regTf.gz - 1) < 0.95 && regTf.rotSteps === 0);
    if (isDefaultRegister && rank - 1 < BAKERY_LAYOUT.queueSlots.length) {
      const slot = BAKERY_LAYOUT.queueSlots[rank - 1];
      return {
        x: slot.x,
        z: slot.z,
        rotY: Math.atan2(paySpot.x - slot.x, paySpot.z - slot.z),
      };
    }
    // Fila orgánica siguiendo la orientación real de la caja dentro del salón expandido
    const m = getBakeryExpansionMetrics(this.expansionLevel);
    const spacing = 0.72;
    const stepBack = Math.min(rank, 5);
    const dirX = paySpot.x >= 0 ? -0.45 : 0.45;
    const qx = Math.max(
      m.minGx - 0.2,
      Math.min(m.maxGx + 0.2, paySpot.x + dirX * Math.max(0, stepBack - 1) * spacing),
    );
    const qz = Math.max(
      m.minGz,
      Math.min(m.maxGz + 0.85, paySpot.z + Math.min(stepBack, 2) * 0.68),
    );
    return {
      x: qx,
      z: qz,
      rotY: Math.atan2(paySpot.x - qx, paySpot.z - qz),
    };
  }

  private resolveBestBrowseTarget(
    desiredProduct: ProductId,
    excludeCustomerId?: string,
  ): { x: number; z: number; rotY: number } {
    const isBeverage = Boolean(PRODUCTS_CATALOG[desiredProduct]?.isBeverage);
    const isColdSweet =
      desiredProduct === 'tarta' ||
      desiredProduct === 'canela' ||
      desiredProduct === 'brioche' ||
      desiredProduct === 'pan_chocolate' ||
      desiredProduct.startsWith('recipe_');

    const m = getBakeryExpansionMetrics(this.expansionLevel);
    const candidates: Array<{ x: number; z: number; lookX: number; lookZ: number; priority: number }> =
      [];

    // 1) Estación de café de olla / espresso para bebidas (sigue su ubicación real movida)
    if (isBeverage && (this.placedObjects.has('zone_coffee_bar') || this.hasEspressoMachinePlaced())) {
      const coffeeSpot = this.getEspressoMachineStandSpot();
      const offsets = [0, -0.55, 0.55];
      for (const ox of offsets) {
        const cx = Math.max(m.minGx - 0.3, Math.min(m.maxGx + 0.3, coffeeSpot.x + ox));
        const cz = Math.max(m.minGz, Math.min(m.maxGz + 0.65, coffeeSpot.z + 0.55));
        candidates.push({ x: cx, z: cz, lookX: coffeeSpot.x, lookZ: coffeeSpot.z - 0.65, priority: 0 });
      }
    }

    // 2) Vitrina de pasteles fríos para postres/pan dulce siguiendo su ubicación real en el local
    if (isColdSweet && this.placedObjects.has('zone_cold_pastry_case')) {
      const coldCenter = this.getColdPastryCaseWorldPos();
      const coldFront = this.getOrientedStationFrontSpot('zone_cold_pastry_case', 0, 0.96);
      const baseFrontX = coldFront ? coldFront.x : coldCenter.x;
      const baseFrontZ = coldFront ? coldFront.z : coldCenter.z + 0.96;
      const coldOffsets = [-0.52, 0, 0.52];
      for (const ox of coldOffsets) {
        candidates.push({
          x: Math.max(m.minGx - 0.3, Math.min(m.maxGx + 0.3, baseFrontX + ox)),
          z: Math.max(m.minGz, Math.min(m.maxGz + 0.65, baseFrontZ)),
          lookX: coldCenter.x,
          lookZ: coldCenter.z,
          priority: 0,
        });
      }
    }

    // 3) Vitrinas colocadas en la panadería (respetando su posición y rotación real en modo edición)
    const placedDisplays = this.getOwnedArtisanDisplayIds().filter((id) =>
      this.placedObjects.has(id),
    );
    if (placedDisplays.length > 0) {
      const spreadOffsets = [-0.62, 0, 0.62];
      for (let di = 0; di < placedDisplays.length; di++) {
        const dispId = placedDisplays[di];
        const disp = this.getDisplayWorldPos(di);
        const front = this.getOrientedStationFrontSpot(dispId, 0, 0.98);
        const fx = front ? front.x : disp.x;
        const fz = front ? front.z : disp.z + 0.98;
        for (const ox of spreadOffsets) {
          const cx = Math.max(m.minGx - 0.3, Math.min(m.maxGx + 0.3, fx + ox));
          const cz = Math.max(m.minGz, Math.min(m.maxGz + 0.75, fz));
          candidates.push({
            x: cx,
            z: cz,
            lookX: disp.x,
            lookZ: disp.z,
            priority: isBeverage && candidates.length > 0 ? 1.2 : 0.2,
          });
        }
      }
    }

    // Respaldo al layout clásico si no hubo candidatos colocados
    if (candidates.length === 0) {
      const fallback = getDisplaySpotForProduct(desiredProduct);
      const offsets = [0, -0.52, 0.52];
      for (const ox of offsets) {
        candidates.push({
          x: Math.max(-4.3, Math.min(4.3, fallback.x + ox)),
          z: fallback.z,
          lookX: fallback.x,
          lookZ: fallback.z - 0.9,
          priority: 0,
        });
      }
    }

    let best = candidates[0];
    let bestScore = Infinity;
    for (let ci = 0; ci < candidates.length; ci++) {
      const cand = candidates[ci];
      let crowdPenalty = 0;
      for (let i = 0; i < this.customers.length; i++) {
        const other = this.customers[i];
        if (other.id === excludeCustomerId) continue;
        if (other.state !== 'entering' && other.state !== 'browsing') continue;
        const ox = other.state === 'entering' ? other.targetX : other.x;
        const oz = other.state === 'entering' ? other.targetZ : other.z;
        const d = Math.hypot(ox - cand.x, oz - cand.z);
        if (d < 0.72) {
          crowdPenalty += 3.5 - d * 2.5;
        }
      }
      // Preferir posiciones libres y de mayor afinidad a la estación del producto
      const score = cand.priority + crowdPenalty + (ci % 3) * 0.08;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    return {
      x: best.x,
      z: best.z,
      rotY: Math.atan2(best.lookX - best.x, best.lookZ - best.z),
    };
  }

  private pickBestAlternativeProduct(c: CustomerEntity, maxPriceRatio = 1.45): ProductId | null {
    let bestId: ProductId | null = null;
    let bestScore = -Infinity;
    const orderables = this.getOrderableProductIds();
    for (let i = 0; i < orderables.length; i++) {
      const pid = orderables[i];
      if (pid === c.desiredProduct) continue;
      const st = this.products[pid];
      const cfg = PRODUCTS_CATALOG[pid];
      if (!st || !cfg || st.stock <= 0) continue;
      const ratio = st.price / Math.max(0.5, cfg.fairPrice);
      if (ratio > maxPriceRatio) continue;
      let score = Math.min(12, st.stock) * 1.4 - (ratio - 1) * 4;
      if (c.personality === 'coffee_lover' && cfg.isBeverage) score += 6;
      if (
        (c.personality === 'sweet_craving' || c.personality === 'birthday') &&
        (pid === 'croissant' ||
          pid === 'canela' ||
          pid === 'brioche' ||
          pid === 'tarta' ||
          pid === 'pan_chocolate' ||
          pid.startsWith('recipe_'))
      ) {
        score += 5;
      }
      if (score > bestScore) {
        bestScore = score;
        bestId = pid;
      }
    }
    return bestId;
  }

  private updateStaff(dt: number): void {
    this.syncStaffVisuals();
    const timeScale = this.speed;
    if (timeScale === 0) return;

    if (this.staffMoraleBoostSeconds > 0) {
      this.staffMoraleBoostSeconds = Math.max(0, this.staffMoraleBoostSeconds - dt * timeScale);
    }

    const queueLoad = this.customers.filter(
      (c) => c.state === 'queuing' || c.state === 'paying',
    ).length;
    if (this.cleanliness >= 72 && !this.staffLastDayInRed && queueLoad <= 4) {
      this.staffEnergy = Math.min(100, this.staffEnergy + dt * timeScale * 1.65);
    } else if (this.staffMoraleBoostSeconds <= 0) {
      let drainRate = 0;
      if (this.cleanliness < 45) drainRate += 0.9;
      else if (this.cleanliness < 68) drainRate += 0.35;
      if (queueLoad >= 6) drainRate += 0.55;
      else if (queueLoad >= 5) drainRate += 0.25;
      if (this.staffLastDayInRed) drainRate += 0.45;
      if (this.isExtendedShiftWindowActive() && this.cleanliness < 78) drainRate += 0.2;
      const minEnergyFloor = this.staffLastDayInRed || this.cleanliness < 40 ? 45 : 58;
      if (drainRate > 0) {
        this.staffEnergy = Math.max(minEnergyFloor, this.staffEnergy - drainRate * dt * timeScale);
      }
    }

    const moraleMult = this.getStaffSpeedMultiplier();

    // 1) PANADERO DE HORNOS NPC: elige el horno libre más cercano, prioriza demanda real y surte la vitrina más útil
    if (this.staff.bakerActive) {
      const bakerMembers = this.hiredStaff.filter((s) => s.role === 'baker');
      const bakerSkillSpeed = Math.max(
        this.principalBakers.master_baker.speedLevel,
        bakerMembers[0]?.speedLevel ?? 1,
      );
      const bakerSkillCap = Math.max(
        this.principalBakers.master_baker.carryLevel,
        bakerMembers[0]?.capacityLevel ?? 1,
      );
      const bakerSpeedMult =
        1 +
        Math.min(
          1.85,
          bakerMembers.reduce((sum, b) => sum + b.level * 0.085, 0) +
            (bakerSkillSpeed - 1) * 0.15 +
            this.upgrades.bakerAssistant * 0.1,
        );
      const secondOvenFlowMult = this.unlockedFloorZones.has('second_oven') ? 1.1 : 1;
      const walkSpeed = 1.95 * bakerSpeedMult * secondOvenFlowMult * moraleMult;
      const restockPause = Math.max(0.15, (0.44 - (bakerSkillSpeed - 1) * 0.036) / moraleMult);
      const bakeStartPause = Math.max(0.18, (0.48 - (bakerSkillSpeed - 1) * 0.038) / moraleMult);

      if (this.bakerWaitTimer > 0) {
        this.bakerWaitTimer = Math.max(0, this.bakerWaitTimer - dt * timeScale);
      } else if (this.bakerAiPhase === 'to_display' || this.bakerPendingRestock) {
        this.bakerAiPhase = 'to_display';
        // Elegir la vitrina más útil (vitrina fría si está desbloqueada y conviene, o la vitrina colocada más cercana)
        const sweetStockLow =
          (this.products.tarta?.stock ?? 0) <= 3 ||
          (this.products.canela?.stock ?? 0) <= 3 ||
          (this.products.brioche?.stock ?? 0) <= 3;
        const targetColdCase =
          this.placedObjects.has('zone_cold_pastry_case') &&
          (sweetStockLow || this.economy.batchesBaked % 3 === 1);
        let disp: { x: number; z: number };
        let tx: number;
        let tz: number;
        if (targetColdCase) {
          disp = this.getColdPastryCaseWorldPos();
          const front = this.getOrientedStationFrontSpot('zone_cold_pastry_case', 0, 0.9);
          tx = front ? front.x : disp.x;
          tz = front ? front.z : disp.z + 0.9;
        } else {
          const placedDisplays = this.getOwnedArtisanDisplayIds().filter((id) =>
            this.placedObjects.has(id),
          );
          let bestDispId: MovableObjectId = placedDisplays[0] ?? 'machArtisanDisplay';
          let bestDisp = this.getDisplayWorldPos(0);
          let bestDist = Math.hypot(
            bestDisp.x - this.staff.bakerX,
            bestDisp.z - 0.85 - this.staff.bakerZ,
          );
          for (let di = 1; di < placedDisplays.length; di++) {
            const cand = this.getDisplayWorldPos(di);
            const d = Math.hypot(cand.x - this.staff.bakerX, cand.z - 0.85 - this.staff.bakerZ);
            if (d < bestDist) {
              bestDist = d;
              bestDisp = cand;
              bestDispId = placedDisplays[di];
            }
          }
          disp = bestDisp;
          const backSpot = this.getOrientedStationFrontSpot(bestDispId, 0, -0.85);
          tx = backSpot ? backSpot.x : disp.x;
          tz = backSpot ? backSpot.z : disp.z - 0.85;
        }
        const stepRes = this.moveTowardPoint(
          this.staff.bakerX,
          this.staff.bakerZ,
          tx,
          tz,
          walkSpeed * dt * timeScale,
          0.22,
          true,
        );
        this.staff.bakerX = stepRes.x;
        this.staff.bakerZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.bakerRotY = stepRes.rotY;
          this.staff.bakerTask = 'restocking';
          this.staff.bakerWalkPhase += dt * (6.8 + (bakerSkillSpeed - 1) * 0.45) * timeScale;
        } else {
          this.bakerPendingRestock = false;
          this.bakerAiPhase = 'idle';
          this.staff.bakerTask = 'restocking';
          this.bakerWaitTimer = restockPause;
          this.pendingEvents.push({
            id: `bread_place_${Date.now()}`,
            type: 'bread_place',
            x: disp.x,
            y: 1.15,
            z: disp.z,
          });
        }
      } else if (this.bakerAiPhase === 'to_oven' && this.bakerTargetProduct) {
        const ownedOvens = this.getOwnedArtisanOvenIds().filter((id) => this.placedObjects.has(id));
        const ovenKey = ownedOvens[this.bakerTargetOvenIdx] ?? ownedOvens[0] ?? 'machArtisanOven';
        const ovenSpot = this.getOrientedStationFrontSpot(ovenKey, 0, 0.92);
        const ovenPos = this.getOvenWorldPos(this.bakerTargetOvenIdx);
        const tx = ovenSpot ? ovenSpot.x : ovenPos.x;
        const tz = ovenSpot ? ovenSpot.z : ovenPos.z + 0.85;
        const stepRes = this.moveTowardPoint(
          this.staff.bakerX,
          this.staff.bakerZ,
          tx,
          tz,
          walkSpeed * dt * timeScale,
          0.22,
          true,
        );
        this.staff.bakerX = stepRes.x;
        this.staff.bakerZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.bakerRotY = stepRes.rotY;
          this.staff.bakerTask = 'baking';
          this.staff.bakerWalkPhase += dt * (6.8 + (bakerSkillSpeed - 1) * 0.45) * timeScale;
        } else {
          this.staff.bakerRotY = Math.atan2(ovenPos.x - this.staff.bakerX, ovenPos.z - this.staff.bakerZ);
          const started = this.startBake(this.bakerTargetProduct, this.bakerTargetOvenIdx);
          this.bakerTargetProduct = null;
          this.bakerAiPhase = 'idle';
          this.staff.bakerTask = started ? 'baking' : 'idle';
          this.bakerWaitTimer = started ? bakeStartPause : 0.32;
        }
      } else {
        const maxSlots = this.getMaxOvenSlots();
        const maxStock = this.getMaxStockPerProduct();
        if (this.activeBatches.length < maxSlots) {
          const busySet = new Set(this.activeBatches.map((b) => b.ovenIndex));
          // Elegir el horno libre más cercano al panadero para eliminar caminatas innecesarias
          let freeOvenIdx = -1;
          let freeOvenDist = Infinity;
          for (let idx = 0; idx < maxSlots; idx++) {
            if (busySet.has(idx)) continue;
            const pos = this.getOvenWorldPos(idx);
            const d = Math.hypot(pos.x - this.staff.bakerX, pos.z + 0.85 - this.staff.bakerZ);
            if (d < freeOvenDist) {
              freeOvenDist = d;
              freeOvenIdx = idx;
            }
          }
          if (freeOvenIdx >= 0) {
            const trayExtra = getBakerTrayExtraBreads(bakerSkillCap);
            const activeDemandCounts = new Map<ProductId, number>();
            for (let ci = 0; ci < this.customers.length; ci++) {
              const cust = this.customers[ci];
              if (
                cust.state === 'entering' ||
                cust.state === 'browsing' ||
                cust.state === 'queuing' ||
                cust.state === 'paying'
              ) {
                activeDemandCounts.set(
                  cust.desiredProduct,
                  (activeDemandCounts.get(cust.desiredProduct) ?? 0) + 1,
                );
              }
            }
            const highDemandNow = this.isHighDemandActive();
            const candidates = this.getOrderableProductIds()
              .filter((pid) => {
                const cfg = PRODUCTS_CATALOG[pid];
                const st = this.products[pid];
                if (!cfg || !st) return false;
                const bakingForPid = this.activeBatches.filter((b) => b.productId === pid).length;
                const projectedStock = st.stock + bakingForPid * (cfg.batchSize + trayExtra);
                return projectedStock < maxStock && this.flourKg >= cfg.flourCost;
              })
              .sort((a, b) => {
                const stockA = this.products[a]?.stock ?? 0;
                const stockB = this.products[b]?.stock ?? 0;
                const demandA = activeDemandCounts.get(a) ?? 0;
                const demandB = activeDemandCounts.get(b) ?? 0;
                const urgentA = stockA <= 1 && demandA > 0 ? 1 : 0;
                const urgentB = stockB <= 1 && demandB > 0 ? 1 : 0;
                if (urgentA !== urgentB) return urgentB - urgentA;
                if (highDemandNow) {
                  const starA =
                    stockA < maxStock * 0.45 &&
                    Boolean(getStationStarRecipeForProduct(a, this.unlockedFloorZones))
                      ? 1
                      : 0;
                  const starB =
                    stockB < maxStock * 0.45 &&
                    Boolean(getStationStarRecipeForProduct(b, this.unlockedFloorZones))
                      ? 1
                      : 0;
                  if (starA !== starB) return starB - starA;
                }
                if (demandA !== demandB && (stockA <= 3 || stockB <= 3)) {
                  return demandB - demandA;
                }
                return stockA - stockB;
              });

            if (candidates.length > 0) {
              this.bakerTargetOvenIdx = freeOvenIdx;
              this.bakerTargetProduct = candidates[0];
              this.bakerAiPhase = 'to_oven';
            }
          }
        }

        if (this.bakerAiPhase === 'idle') {
          // Si una tanda está en Punto Dorado, en riesgo de pasarse o por salir pronto, ir junto a ese horno
          let stageOvenIdx = 0;
          let soonestRem = Infinity;
          for (let bi = 0; bi < this.activeBatches.length; bi++) {
            const b = this.activeBatches[bi];
            const rem = b.duration - b.elapsed;
            if (rem < soonestRem) {
              soonestRem = rem;
              stageOvenIdx = b.ovenIndex;
            }
          }
          const home = this.getOvenWorldPos(stageOvenIdx);
          const hx = home.x + (soonestRem <= 2.8 ? 0 : 0.65);
          const hz = home.z + 0.92;
          const stepRes = this.moveTowardPoint(
            this.staff.bakerX,
            this.staff.bakerZ,
            hx,
            hz,
            walkSpeed * 0.78 * dt * timeScale,
            0.24,
            true,
          );
          this.staff.bakerX = stepRes.x;
          this.staff.bakerZ = stepRes.z;
          if (!stepRes.arrived) {
            this.staff.bakerRotY = stepRes.rotY;
            this.staff.bakerTask = 'baking';
            this.staff.bakerWalkPhase += dt * 5.8 * timeScale;
          } else {
            this.staff.bakerRotY = Math.PI;
            this.staff.bakerTask = 'idle';
          }
        }
      }
    }

    // 2) CAJERO / RECEPCIONISTA NPC: dedicado a la caja registradora y recolección rápida de efectivo en mostrador
    if (this.staff.cashierActive) {
      this.staff.cashierBobPhase += dt * 4.5 * timeScale;
      const waiterMembers = this.hiredStaff.filter((s) => s.role === 'waiter');
      const cashierSkillSpeed = Math.max(
        this.principalBakers.master_cashier.speedLevel,
        waiterMembers[0]?.speedLevel ?? 1,
      );
      const waiterSpeedMult =
        1 +
        Math.min(
          1.45,
          waiterMembers.reduce((sum, w) => sum + w.level * 0.08, 0) +
            (cashierSkillSpeed - 1) * 0.13 +
            this.upgrades.cashierBot * 0.096,
        );
      const walkSpeed = 2.0 * waiterSpeedMult * moraleMult;
      const cashierHome = this.getCashierStandSpot();
      // Atiende a clientes que ya están en caja incluso si la panadería acaba de cerrar
      const payingCustomer = this.customers.find((c) => c.state === 'paying');

      if (payingCustomer) {
        this.cashierTargetCustomerId = payingCustomer.id;
        const stepRes = this.moveTowardPoint(
          this.staff.cashierX,
          this.staff.cashierZ,
          cashierHome.x,
          cashierHome.z,
          walkSpeed * dt * timeScale,
          0.18,
        );
        this.staff.cashierX = stepRes.x;
        this.staff.cashierZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.cashierRotY = stepRes.rotY;
          this.staff.cashierWalkPhase += dt * (7 + (cashierSkillSpeed - 1) * 0.4) * timeScale;
        } else {
          this.staff.cashierRotY = cashierHome.rotY;
        }
        this.staff.cashierTask = 'counter';
        this.staff.cashierWorking = true;
      } else {
        this.cashierTargetCustomerId = null;
        const stepRes = this.moveTowardPoint(
          this.staff.cashierX,
          this.staff.cashierZ,
          cashierHome.x,
          cashierHome.z,
          walkSpeed * 0.85 * dt * timeScale,
          0.16,
        );
        this.staff.cashierX = stepRes.x;
        this.staff.cashierZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.cashierRotY = stepRes.rotY;
          this.staff.cashierWalkPhase += dt * 5.8 * timeScale;
          this.staff.cashierTask = 'counter';
          this.staff.cashierWorking = false;
        } else {
          this.staff.cashierRotY = cashierHome.rotY;
          this.staff.cashierTask = 'idle';
          this.staff.cashierWorking = false;
          // Recoger inmediatamente billetes acumulados en mostrador mientras no hay cola
          const nowMs = Date.now();
          const registerPile = this.cashPiles.find(
            (p) => p.source === 'register' && nowMs - p.createdAt >= 480,
          );
          if (registerPile) {
            this.collectCashPile(registerPile.id, this.staff.cashierX, this.staff.cashierZ);
          }
        }
      }
    }

    // 2.5) BARISTA / ENCARGADO DE CAFETERÍA NPC: atiende la barra de café priorizando pedidos activos de clientes
    if (this.staff.baristaActive) {
      const baristaMember = this.hiredStaff.find((s) => s.role === 'barista');
      const baristaLv = baristaMember?.level ?? 1;
      const baristaSpeedLv = Math.max(
        this.principalBakers.master_barista?.speedLevel ?? 1,
        baristaMember?.speedLevel ?? baristaLv,
      );
      const baristaCapLv = Math.max(
        this.principalBakers.master_barista?.carryLevel ?? 1,
        baristaMember?.capacityLevel ?? baristaLv,
      );
      const walkSpeed = (2.0 + (baristaLv - 1) * 0.14 + (baristaSpeedLv - 1) * 0.2) * moraleMult;
      const spot = this.getEspressoMachineStandSpot();
      const stepRes = this.moveTowardPoint(
        this.staff.baristaX,
        this.staff.baristaZ,
        spot.x,
        spot.z,
        walkSpeed * dt * timeScale,
        0.18,
      );
      this.staff.baristaX = stepRes.x;
      this.staff.baristaZ = stepRes.z;

      if (!stepRes.arrived) {
        this.staff.baristaRotY = stepRes.rotY;
        this.staff.baristaWalkPhase += dt * (7 + (baristaSpeedLv - 1) * 0.4) * timeScale;
        this.staff.baristaTask = 'brewing';
      } else {
        this.staff.baristaRotY = spot.rotY;
        const maxStock = this.getMaxStockPerProduct();
        const coffeeIds: ProductId[] = ['cafe_espresso', 'cappuccino', 'matcha_latte'];
        const coffeeDemand = new Map<ProductId, number>();
        for (let ci = 0; ci < this.customers.length; ci++) {
          const cust = this.customers[ci];
          if (
            cust.state === 'entering' ||
            cust.state === 'browsing' ||
            cust.state === 'queuing' ||
            cust.state === 'paying'
          ) {
            if (PRODUCTS_CATALOG[cust.desiredProduct]?.isBeverage) {
              coffeeDemand.set(
                cust.desiredProduct,
                (coffeeDemand.get(cust.desiredProduct) ?? 0) + 1,
              );
            }
          }
        }
        const brewable = coffeeIds
          .filter((pid) => {
            const st = this.products[pid];
            if (!st) return false;
            const unlocked =
              (st.unlocked && st.researched) ||
              (pid === 'cafe_espresso' && (this.hasEspressoMachinePlaced() || this.hasBaristaStaff()));
            return unlocked && clampStockValue(st.stock, maxStock) < maxStock;
          })
          .sort((a, b) => {
            const stockA = this.products[a]?.stock ?? 0;
            const stockB = this.products[b]?.stock ?? 0;
            const demA = coffeeDemand.get(a) ?? 0;
            const demB = coffeeDemand.get(b) ?? 0;
            const urgA = stockA <= 1 && demA > 0 ? 1 : 0;
            const urgB = stockB <= 1 && demB > 0 ? 1 : 0;
            if (urgA !== urgB) return urgB - urgA;
            if (demA !== demB && (stockA <= 3 || stockB <= 3)) return demB - demA;
            return stockA - stockB;
          });

        if (brewable.length > 0 && this.hasEspressoMachinePlaced()) {
          this.staff.baristaTask = 'brewing';
          this.baristaBrewTimer += dt * timeScale;
          const coffeeZoneSpeedMult = this.unlockedFloorZones.has('coffee_bar') ? 0.76 : 1.0;
          const coffeeWearMult = this.getEquipmentSpeedMultiplier('coffeeBar');
          const brewInterval = Math.max(
            0.65,
            (getBaristaBrewSeconds(baristaSpeedLv) * 1.35 * coffeeZoneSpeedMult) /
              (moraleMult * coffeeWearMult),
          );
          if (this.baristaBrewTimer >= brewInterval) {
            this.baristaBrewTimer = 0;
            const targetCoffeeId = brewable[0];
            const st = this.products[targetCoffeeId];
            if (st) {
              st.unlocked = true;
              st.researched = true;
              const cupsPerBatch = 1 + Math.floor(baristaCapLv / 3);
              const addRes = adjustStockSafe(st.stock, cupsPerBatch, maxStock);
              if (addRes.ok && addRes.actualDelta > 0) {
                st.stock = addRes.next;
                this.staff.baristaTask = 'serving';
                this.accumulateEquipmentWear('coffeeBar', 0.85);
              }
            }
          }
        } else {
          this.baristaBrewTimer = 0;
          this.staff.baristaTask = this.hasEspressoMachinePlaced() ? 'serving' : 'idle';
        }
      }
    } else if (this.unlockedFloorZones.has('coffee_bar') && this.isOpen && this.products.cafe_espresso) {
      // Producción pasiva equilibrada en la Barra de Café de Olla aún antes de contratar barista
      const maxStock = this.getMaxStockPerProduct();
      const autoCap = Math.min(maxStock, Math.max(6, Math.ceil(maxStock * 0.5)));
      if (this.products.cafe_espresso.stock < autoCap) {
        this.coffeeBarAutoTimer += dt * timeScale * this.getEquipmentSpeedMultiplier('coffeeBar');
        if (this.coffeeBarAutoTimer >= 9.5) {
          this.coffeeBarAutoTimer = 0;
          this.products.cafe_espresso.unlocked = true;
          this.products.cafe_espresso.researched = true;
          const addRes = adjustStockSafe(this.products.cafe_espresso.stock, 1, autoCap);
          if (addRes.ok && addRes.actualDelta > 0) {
            this.products.cafe_espresso.stock = addRes.next;
            this.accumulateEquipmentWear('coffeeBar', 0.65);
          }
        }
      } else {
        this.coffeeBarAutoTimer = 0;
      }
    }

    // 3) MESERO DE SALÓN NPC: mantiene objetivo firme sin titubear, prioriza VIP/mesa más cercana y recoge billetes
    if (this.staff.serverActive) {
      const serverMember = this.hiredStaff.find((s) => s.role === 'server');
      const serverLv = serverMember?.level ?? 1;
      const serverSpeedLv = serverMember?.speedLevel ?? serverLv;
      const serverCapLv = serverMember?.capacityLevel ?? serverLv;
      const serverWalkSpeed = (2.0 + (serverLv - 1) * 0.16 + (serverSpeedLv - 1) * 0.24) * moraleMult;

      const waitingSeated = this.customers.filter(
        (c) =>
          c.state === 'sitting' &&
          c.seatedTableId &&
          !c.hasWaitedInSeat &&
          Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.42,
      );
      // Conservar objetivo ya en curso para evitar cambios bruscos a mitad de camino
      let seatedNeedingDelivery = this.serverTargetCustomerId
        ? waitingSeated.find((c) => c.id === this.serverTargetCustomerId)
        : undefined;
      if (!seatedNeedingDelivery && waitingSeated.length > 0) {
        seatedNeedingDelivery = [...waitingSeated].sort((a, b) => {
          const vipA = a.isSpecialVip || a.tier === 'critic' ? 1 : 0;
          const vipB = b.isSpecialVip || b.tier === 'critic' ? 1 : 0;
          if (vipA !== vipB) return vipB - vipA;
          const distA = Math.hypot(a.targetX - this.staff.serverX, a.targetZ - this.staff.serverZ);
          const distB = Math.hypot(b.targetX - this.staff.serverX, b.targetZ - this.staff.serverZ);
          return distA - distB;
        })[0];
      }

      const nowMs = Date.now();
      let pendingTableCash: CashPileEntity | undefined;
      if (!seatedNeedingDelivery) {
        const eligiblePiles = this.cashPiles.filter(
          (p) =>
            (p.source === 'table' && nowMs - p.createdAt >= 480) ||
            (p.source === 'register' && (!this.staff.cashierActive || nowMs - p.createdAt >= 1200)),
        );
        let bestPileDist = Infinity;
        for (let pi = 0; pi < eligiblePiles.length; pi++) {
          const p = eligiblePiles[pi];
          const d = Math.hypot(p.x - this.staff.serverX, p.z - this.staff.serverZ);
          if (d < bestPileDist) {
            bestPileDist = d;
            pendingTableCash = p;
          }
        }
      }

      if (seatedNeedingDelivery) {
        if (this.serverTargetCustomerId !== seatedNeedingDelivery.id) {
          this.serverTargetCustomerId = seatedNeedingDelivery.id;
          this.serverWorkTimer = 0;
        }
        const isVipTarget = Boolean(
          seatedNeedingDelivery.isSpecialVip || seatedNeedingDelivery.tier === 'critic',
        );
        const vipWalkBoost =
          this.unlockedFloorZones.has('vip_tables_zone') && isVipTarget ? 1.12 : 1.0;
        // Acercarse por el lado interior caminable de la mesa (evita quedar pegado a muros)
        const toCenterX = 0 - seatedNeedingDelivery.targetX;
        const toCenterZ = 1.1 - seatedNeedingDelivery.targetZ;
        const toCenterLen = Math.hypot(toCenterX, toCenterZ) || 1;
        const tx = Math.max(
          -4.35,
          Math.min(4.35, seatedNeedingDelivery.targetX + (toCenterX / toCenterLen) * 0.72),
        );
        const tz = Math.max(
          -2.1,
          Math.min(3.85, seatedNeedingDelivery.targetZ + (toCenterZ / toCenterLen) * 0.72),
        );
        const stepRes = this.moveTowardPoint(
          this.staff.serverX,
          this.staff.serverZ,
          tx,
          tz,
          serverWalkSpeed * vipWalkBoost * dt * timeScale,
          0.24,
          true,
        );
        this.staff.serverX = stepRes.x;
        this.staff.serverZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.serverRotY = stepRes.rotY;
          this.staff.serverWalkPhase += dt * (7 + (serverSpeedLv - 1) * 0.45) * timeScale;
          this.staff.serverTask = 'walking';
        } else {
          this.staff.serverRotY = Math.atan2(
            seatedNeedingDelivery.x - this.staff.serverX,
            seatedNeedingDelivery.z - this.staff.serverZ,
          );
          this.staff.serverTask = 'serving';
          this.serverWorkTimer += dt * timeScale;
          const vipServeMult = this.unlockedFloorZones.has('vip_tables_zone') ? 0.82 : 1.0;
          const serveDelay = Math.max(
            0.24,
            ((1.15 - (serverSpeedLv - 1) * 0.095) * vipServeMult) / moraleMult,
          );
          if (this.serverWorkTimer >= serveDelay) {
            this.serveTableCustomer(seatedNeedingDelivery.id, true);
            this.serverWorkTimer = 0;
            this.serverTargetCustomerId = null;
          }
        }
      } else if (pendingTableCash) {
        this.serverTargetCustomerId = null;
        this.serverWorkTimer = 0;
        const grabRadius = 0.68 + (serverCapLv - 1) * 0.12;
        const stepRes = this.moveTowardPoint(
          this.staff.serverX,
          this.staff.serverZ,
          pendingTableCash.x,
          pendingTableCash.z,
          serverWalkSpeed * 1.08 * dt * timeScale,
          grabRadius,
          true,
        );
        this.staff.serverX = stepRes.x;
        this.staff.serverZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.serverRotY = stepRes.rotY;
          this.staff.serverWalkPhase += dt * (7.5 + (serverSpeedLv - 1) * 0.4) * timeScale;
          this.staff.serverTask = 'walking';
        } else {
          this.collectCashPile(pendingTableCash.id, this.staff.serverX, this.staff.serverZ);
          this.staff.serverTask = 'serving';
        }
      } else {
        this.serverTargetCustomerId = null;
        this.serverWorkTimer = 0;
        const vipSpot = this.placedObjects.has('zone_vip_tables')
          ? this.getOrientedStationFrontSpot('zone_vip_tables', 0, 1.15)
          : null;
        const serverHomeX = vipSpot ? vipSpot.x : 1.85;
        const serverHomeZ = vipSpot ? vipSpot.z : 1.35;
        const stepRes = this.moveTowardPoint(
          this.staff.serverX,
          this.staff.serverZ,
          serverHomeX,
          serverHomeZ,
          serverWalkSpeed * 0.8 * dt * timeScale,
          0.18,
          true,
        );
        this.staff.serverX = stepRes.x;
        this.staff.serverZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.serverRotY = stepRes.rotY;
          this.staff.serverWalkPhase += dt * 5.5 * timeScale;
          this.staff.serverTask = 'walking';
        } else {
          this.staff.serverRotY = 0;
          this.staff.serverTask = 'idle';
        }
      }
    }

    // Recolección física por proximidad de pilas de efectivo en mostrador y mesas
    this.updateCashPilesProximity();

    // 4) PERSONAL DE ASEO NPC: patrulla el punto libre menos congestionado manteniendo limpieza impecable
    if (this.staff.cleanerActive) {
      const cleanerMember = this.hiredStaff.find((s) => s.role === 'cleaner');
      const cleanerLv = cleanerMember?.level ?? 1;
      const cleanerSpeedLv = cleanerMember?.speedLevel ?? cleanerLv;
      const cleanerCapLv = cleanerMember?.capacityLevel ?? cleanerLv;
      const cleanerSpeed =
        (1.75 + (cleanerLv - 1) * 0.14 + (cleanerSpeedLv - 1) * 0.2) * moraleMult;
      const patrolPoints: Array<{ x: number; z: number }> = [
        { x: -1.4, z: 2.3 },
        { x: 1.5, z: 2.4 },
        { x: 2.3, z: -0.35 },
        { x: -1.8, z: -1.2 },
        { x: -0.3, z: 3.15 },
      ];

      if (this.cleanerCooldown > 0) {
        this.cleanerCooldown = Math.max(0, this.cleanerCooldown - dt * timeScale);
      }

      const dirtyTables = this.getDirtyTableIds();
      if ((this.cleanliness < 97 || dirtyTables.length > 0) && this.cleanerCooldown <= 0) {
        let targetPt = patrolPoints[this.cleanerPatrolIdx % patrolPoints.length];
        let cleaningTableId: MovableObjectId | null = null;
        if (dirtyTables.length > 0) {
          let bestTableDist = Infinity;
          for (const tid of dirtyTables) {
            const tf = this.placedObjects.get(tid);
            if (!tf) continue;
            const c = getObjectWorldCenter(tid, tf);
            const d = Math.hypot(c.x - this.staff.cleanerX, c.z - this.staff.cleanerZ);
            if (d < bestTableDist) {
              bestTableDist = d;
              cleaningTableId = tid;
              targetPt = { x: c.x, z: c.z + 0.52 };
            }
          }
        }
        const stepRes = this.moveTowardPoint(
          this.staff.cleanerX,
          this.staff.cleanerZ,
          targetPt.x,
          targetPt.z,
          cleanerSpeed * dt * timeScale,
          0.25,
          true,
        );
        this.staff.cleanerX = stepRes.x;
        this.staff.cleanerZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.cleanerRotY = stepRes.rotY;
          this.staff.cleanerWalkPhase += dt * (6.5 + (cleanerSpeedLv - 1) * 0.35) * timeScale;
          this.staff.cleanerTask = 'patrolling';
        } else {
          this.staff.cleanerTask = 'cleaning';
          this.cleanerSweepTimer += dt * timeScale;
          const sweepDur = Math.max(0.45, (1.45 - (cleanerSpeedLv - 1) * 0.12) / moraleMult);
          if (this.cleanerSweepTimer >= sweepDur) {
            this.cleanerSweepTimer = 0;
            if (cleaningTableId) {
              this.tableDirtMap.delete(cleaningTableId);
            }
            // Elegir siguiente punto de patrulla más cercano y con menos clientes alrededor
            let nextIdx = (this.cleanerPatrolIdx + 1) % patrolPoints.length;
            let bestScore = Infinity;
            for (let pi = 0; pi < patrolPoints.length; pi++) {
              if (pi === this.cleanerPatrolIdx % patrolPoints.length) continue;
              const cand = patrolPoints[pi];
              let crowd = 0;
              for (let ci = 0; ci < this.customers.length; ci++) {
                const cust = this.customers[ci];
                if (Math.hypot(cust.x - cand.x, cust.z - cand.z) < 1.15) crowd += 2.2;
              }
              const score = Math.hypot(cand.x - this.staff.cleanerX, cand.z - this.staff.cleanerZ) + crowd;
              if (score < bestScore) {
                bestScore = score;
                nextIdx = pi;
              }
            }
            this.cleanerPatrolIdx = nextIdx;
            this.cleanerCooldown = Math.max(0.75, 3.1 - (cleanerSpeedLv - 1) * 0.28);
            const restored = 14 + cleanerLv * 3 + (cleanerCapLv - 1) * 4;
            this.cleanliness = Math.min(100, this.cleanliness + restored);
            this.pendingEvents.push({
              id: `clean_staff_${Date.now()}`,
              type: 'clean_sparkle',
              x: this.staff.cleanerX,
              y: 1.25,
              z: this.staff.cleanerZ,
              amount: restored,
              label: cleaningTableId ? '✨ Mesa limpia' : '✨ Aseo',
            });
          }
        }
      } else {
        this.cleanerSweepTimer = 0;
        const homeX = -2.95;
        const homeZ = 1.85;
        const stepRes = this.moveTowardPoint(
          this.staff.cleanerX,
          this.staff.cleanerZ,
          homeX,
          homeZ,
          cleanerSpeed * 0.75 * dt * timeScale,
          0.2,
          true,
        );
        this.staff.cleanerX = stepRes.x;
        this.staff.cleanerZ = stepRes.z;
        if (!stepRes.arrived) {
          this.staff.cleanerRotY = stepRes.rotY;
          this.staff.cleanerWalkPhase += dt * 5 * timeScale;
          this.staff.cleanerTask = 'patrolling';
        } else {
          this.staff.cleanerTask = 'idle';
        }
      }
    }

    // 5) PROMOTOR EXTERIOR CON BOTARGA: anima afuera atrayendo clientes
    if (this.staff.promoterActive) {
      this.staff.promoterX = -2.45;
      this.staff.promoterZ = 5.78;
      this.staff.promoterTask = this.isOpen ? 'promoting' : 'idle';
      this.staff.promoterRotY = 0.25 + Math.sin(this.clockSeconds * 2.2) * 0.22;
      this.staff.promoterSkinId = this.promoterSkinId;
    }

    // 6) VELADOR / GUARDIA NOCTURNO NPC: patrulla la entrada/esquina entre 21:00 y 05:00 y detiene ladrones
    if (this.staff.guardActive) {
      const hour = this.getInGameHour();
      const isNightShift = hour >= 21 || hour < 5;
      const thiefActive = Boolean(this.activeThief && this.activeThief.state === 'stealing');
      this.staff.guardOnDuty = isNightShift || thiefActive;

      if (this.staff.guardOnDuty) {
        const guardMembers = this.hiredStaff.filter((s) => s.role === 'guard');
        const guardBoost =
          1 +
          Math.min(
            0.85,
            guardMembers.reduce((sum, g) => sum + g.level * 0.14, 0) +
              this.securityUpgrades.guard * 0.15,
          );

        if (this.activeThief && this.activeThief.state === 'stealing') {
          const sprintSpeed = 3.25 * guardBoost;
          const stepRes = this.moveTowardPoint(
            this.staff.guardX,
            this.staff.guardZ,
            this.activeThief.x,
            this.activeThief.z,
            sprintSpeed * dt * timeScale,
            1.08,
          );
          this.staff.guardTask = 'intercepting';
          if (stepRes.arrived) {
            this.catchThief(true);
          } else {
            this.staff.guardX = stepRes.x;
            this.staff.guardZ = stepRes.z;
            this.staff.guardRotY = stepRes.rotY;
            this.staff.guardWalkPhase += dt * 10 * timeScale;
          }
        } else {
          // Patrulla constante de esquina a esquina frente a la entrada (z = 5.15)
          const patrolZ = 5.15;
          const patrolSpeed = 1.35 * guardBoost;
          const dzBack = patrolZ - this.staff.guardZ;
          if (Math.abs(dzBack) > 0.12) {
            this.staff.guardZ += Math.sign(dzBack) * Math.min(Math.abs(dzBack), patrolSpeed * dt * timeScale);
          }
          this.staff.guardX += this.guardPatrolDir * patrolSpeed * dt * timeScale;
          if (this.staff.guardX >= 4.5) {
            this.staff.guardX = 4.5;
            this.guardPatrolDir = -1;
          } else if (this.staff.guardX <= -4.5) {
            this.staff.guardX = -4.5;
            this.guardPatrolDir = 1;
          }
          this.staff.guardRotY = this.guardPatrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          this.staff.guardTask = 'patrolling';
          this.staff.guardWalkPhase += dt * 6 * timeScale;
        }
      } else {
        this.staff.guardTask = 'idle';
      }
    }
  }

  // ==========================================
  // RELOJ DE 24 HORAS & DÍA/NOCHE
  // ==========================================

  private update24HourClock(dt: number): void {
    if (this.speed === 0) return;
    const prevHour = this.lastClockHour;
    // 360 segundos reales = 24 horas in-game. 1s real = 4 in-game minutos.
    this.clockSeconds =
      (this.clockSeconds + dt * (1440 / SECONDS_PER_FULL_DAY) * this.speed * (60 / 1440)) %
      SECONDS_PER_FULL_DAY;

    const currentInGameHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
    this.lastClockHour = currentInGameHour;

    // Verificar expiración de contratos locales activos antes de cambiar de día
    this.checkLocalContractDeadline(currentInGameHour);

    // Al amanecer (06:00) tras superar la madrugada, contar una noche superada y premiar seguridad nocturna
    if (prevHour < 6 && currentInGameHour >= 6) {
      this.nightsSurvived++;
      if (!this.nightHadTheftLoss) {
        this.nightsSecured++;
        this.reputationMetrics.cleanNightsCount += 1;
        const secTierCount =
          this.securityUpgrades.alarm +
          this.securityUpgrades.cameras +
          this.securityUpgrades.reinforced_locks +
          this.securityUpgrades.guard;
        if (this.level >= STAFF_SECURITY_UNLOCK_LEVEL || this.hasGuardStaff() || secTierCount > 0) {
          const dawnBonus = (this.hasGuardStaff() ? 25 : 10) + secTierCount * 12;
          this.money += dawnBonus;
          this.daySecurityBonus += dawnBonus;
          this.addXp(10);
          this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.03) * 100) / 100);
          this.pendingEvents.push({
            id: `ev_dawn_sec_${Date.now()}`,
            type: 'security_reward',
            x: BAKERY_LAYOUT.entranceDoor.x,
            y: 1.85,
            z: BAKERY_LAYOUT.entranceDoor.z - 0.6,
            amount: dawnBonus,
            label: `🛡️ Noche segura +$${dawnBonus}`,
          });
          this.setNotice(`¡Noche tranquila superada! Bono de seguridad: +$${dawnBonus} y +0.03⭐`);
        } else {
          this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.01) * 100) / 100);
        }
      }
      this.nightHadTheftLoss = false;
      this.checkSecretRecipeUnlocks();
      this.syncLeaderboard(false);
    }

    // A las 00:00 (rollover de medianoche)
    if (prevHour > currentInGameHour) {
      this.triggerEndOfDayRollover();
    }
  }

  getDailyRentCost(): number {
    const cityIdx = Math.max(
      0,
      WORLD_CITIES.findIndex((c) => c.code === this.currentCountryCode),
    );
    const effLv = this.getEffectiveEconomyLevel();
    const baseRent = 24 + (effLv - 1) * 11 + this.expansionLevel * 16;
    const cityMult = 1 + cityIdx * 0.14;
    return Math.round(baseRent * cityMult);
  }

  private triggerEndOfDayRollover(): void {
    // Recoger cualquier pila física pendiente antes del corte del día para no perder ingresos
    this.collectAllCashPiles();

    // Merma natural de cierre (00:00): solo sobre el excedente > 2 piezas para nunca borrar el progreso
    let overnightTotalLost = 0;
    for (const st of Object.values(this.products)) {
      if (!st || !st.unlocked) continue;
      if (st.stock > 2) {
        const surplus = st.stock - 2;
        const isColdProtected =
          this.unlockedFloorZones.has('cold_pastry_case') &&
          (st.id === 'tarta' ||
            st.id === 'brioche' ||
            st.id === 'canela' ||
            st.id === 'croissant' ||
            st.id === 'pan_chocolate' ||
            st.id.startsWith('recipe_'));
        const rate = isColdProtected ? 0.2 : 0.32;
        const overnightLost = Math.min(surplus, Math.max(1, Math.round(surplus * rate)));
        st.stock = Math.max(2, st.stock - overnightLost);
        st.goldenStock = Math.min(st.stock, st.goldenStock ?? 0);
        const unitCost =
          Math.round((PRODUCTS_CATALOG[st.id]?.fairPrice ?? 3) * 0.42 * 100) / 100;
        const overWasteCost = Math.round(overnightLost * unitCost * 100) / 100;
        this.dayWasteUnits += overnightLost;
        overnightTotalLost += overnightLost;
        this.dayWasteCost = Math.round((this.dayWasteCost + overWasteCost) * 100) / 100;
        this.recordProductWaste(st.id, overnightLost, overWasteCost);
      }
      this.productStockAgeSec[st.id] = 0;
    }
    if (overnightTotalLost >= 4) {
      this.reputationMetrics.spoilageEventsCount += 1;
      this.bakeryRating = Math.max(1, Math.round((this.bakeryRating - 0.02) * 100) / 100);
      this.pushReputationReviewEntry(
        'poor',
        'spoilage_high',
        'Inspector local',
        'Local Inspector',
        'baguette',
        -0.02,
      );
    }

    // Calcular salarios del personal desglosados por puesto
    const roleLabels: Record<StaffRole, { es: string; en: string }> = {
      waiter: { es: 'Cajero / Recepcionista', en: 'Cashier / Receptionist' },
      baker: { es: 'Panadero de Hornos', en: 'Oven Baker' },
      barista: { es: 'Barista de Cafetería', en: 'Coffee Barista' },
      server: { es: 'Mesero de Salón', en: 'Salon Waiter' },
      cleaner: { es: 'Personal de Aseo', en: 'Cleaning Staff' },
      promoter: { es: 'Promotor con Botarga', en: 'Mascot Promoter' },
      guard: { es: 'Velador Nocturno', en: 'Night Guard' },
      operator: { es: 'Operador de Máquina', en: 'Machine Operator' },
    };
    const groupedMap = new Map<StaffRole, { count: number; totalWage: number }>();
    for (const s of this.hiredStaff) {
      const prev = groupedMap.get(s.role) ?? { count: 0, totalWage: 0 };
      prev.count += 1;
      prev.totalWage += s.upkeepCost;
      groupedMap.set(s.role, prev);
    }
    const staffWageBreakdown: StaffWageBreakdownItem[] = [];
    for (const [role, info] of groupedMap.entries()) {
      const lbl = roleLabels[role] ?? { es: 'Personal', en: 'Staff' };
      staffWageBreakdown.push({
        role,
        labelEs: lbl.es,
        labelEn: lbl.en,
        count: info.count,
        wage: Math.round(info.totalWage * 100) / 100,
      });
    }

    const staffWages = Math.round(
      this.hiredStaff.reduce((sum, s) => sum + s.upkeepCost, 0) * 100,
    ) / 100;

    // Desglose detallado de gastos operativos realistas (acotados de forma segura en nivel 100+)
    const cityIdx = Math.max(
      0,
      WORLD_CITIES.findIndex((c) => c.code === this.currentCountryCode),
    );
    const cityMult = 1 + cityIdx * 0.14;
    const effLv = this.getEffectiveEconomyLevel();

    // 1. Renta del local (escala con nivel acotado y ampliación del salón)
    const dailyRent = Math.round((24 + (effLv - 1) * 11 + this.expansionLevel * 16) * cityMult);

    // 2. Luz / Electricidad (escala según cantidad de máquinas eléctricas instaladas)
    const placedMachineCount = Array.from(this.placedObjects.keys()).filter((id) => {
      const base = getBaseMovableId(id);
      return base.startsWith('mach') || base.startsWith('machine') || base === 'machVendingSnacks';
    }).length;
    const electricCost = Math.round((14 + placedMachineCount * 7 + (this.hasEspressoMachinePlaced() ? 6 : 0)) * cityMult);

    // 3. Agua (escala según producción, bebidas y limpieza)
    const activeProductionCount = this.activeBatches.length + (this.hasBaristaStaff() ? 2 : 0);
    const waterCost = Math.round((10 + activeProductionCount * 4 + (100 - this.cleanliness) * 0.1) * cityMult);

    // 4. Permisos operativos y sanitarios (proporcional al tamaño/etapa del negocio)
    const permitsCost = Math.round((12 + this.expansionLevel * 6 + effLv * 3.5) * cityMult);

    const totalOperatingExpenses = staffWages + dailyRent + electricCost + waterCost + permitsCost;

    const unpaidExtendedShift =
      this.extendedShiftEnabled && !this.dayExtendedShiftPaid
        ? this.getExtendedShiftDailyCost()
        : 0;
    const extendedShiftCost = Math.round((this.dayExtendedShiftCost + unpaidExtendedShift) * 100) / 100;
    this.dayStaffWages = staffWages;
    const totalEndDeductions = totalOperatingExpenses + unpaidExtendedShift;
    this.money = Math.max(0, Math.round((this.money - totalEndDeductions) * 100) / 100);
    this.economy.totalOperatingCost =
      Math.round(
        (this.economy.totalOperatingCost + totalEndDeductions + this.dayTheftLosses) * 100,
      ) / 100;

    const tipsEarned = Math.round(this.dayTipsEarned * 100) / 100;
    const cafeSales = Math.round(this.dayCafeSales * 100) / 100;
    const vendingSales = Math.round(this.dayVendingSales * 100) / 100;
    const rawBakerySales =
      this.dayBakerySales > 0
        ? this.dayBakerySales
        : Math.max(0, this.dayGrossSales - cafeSales - tipsEarned - vendingSales);
    const bakerySales = Math.round(rawBakerySales * 100) / 100;
    const grossSales = Math.round((bakerySales + cafeSales + tipsEarned + vendingSales) * 100) / 100;
    const ingredientCosts = Math.round(this.dayIngredientCosts * 100) / 100;
    const securityBonus = Math.round(this.daySecurityBonus * 100) / 100;

    const netProfit =
      Math.round(
        (grossSales +
          securityBonus -
          ingredientCosts -
          staffWages -
          dailyRent -
          electricCost -
          waterCost -
          permitsCost -
          extendedShiftCost -
          this.dayTheftLosses) *
          100,
      ) / 100;

    if (netProfit < 0 || this.cleanliness < 50) {
      this.staffLastDayInRed = netProfit < 0;
      this.staffEnergy = Math.max(44, Math.round(this.staffEnergy - (netProfit < 0 ? 18 : 12)));
    } else {
      this.staffLastDayInRed = false;
      if (this.cleanliness >= 72) {
        this.staffEnergy = Math.min(100, Math.round(this.staffEnergy + 20));
      }
    }

    const commentPairs: Array<{ es: string; en: string }> = [];
    if (this.dayUnitsSold >= 12) {
      commentPairs.push({
        es: '¡El pan recién horneado voló hoy! Crujiente, calientito y con un aroma increíble.',
        en: 'The freshly baked bread flew off the shelves today! Crispy, warm, and smelled amazing.',
      });
    } else if (this.dayUnitsSold > 0) {
      commentPairs.push({
        es: 'Qué rico el pan de hoy, volveré mañana por otro par para el café.',
        en: 'Today’s bread was delicious, I will definitely come back tomorrow for more.',
      });
    } else {
      commentPairs.push({
        es: 'Pasé frente al local y huele delicioso, ¡espero alcanzar pan recién salido mañana!',
        en: 'Walked past the shop and it smells wonderful—hope to catch fresh bread tomorrow!',
      });
    }

    if (vendingSales > 0) {
      commentPairs.push({
        es: 'Súper práctica la máquina expendedora para llevar un refresco o galletas al paso.',
        en: 'The vending machine is super handy for grabbing a quick drink or snack on the go.',
      });
    } else if (cafeSales > 0) {
      commentPairs.push({
        es: 'Excelente ambiente y el café recién preparado combina perfecto con la repostería.',
        en: 'Great atmosphere and the freshly brewed coffee pairs wonderfully with the pastries.',
      });
    }

    if (this.cleanliness >= 78) {
      commentPairs.push({
        es: 'Todo impecable, muy acogedora la panadería y el servicio fue muy atento.',
        en: 'Everything was spotless, such a cozy bakery and super attentive service.',
      });
    } else if (this.cleanliness < 52) {
      commentPairs.push({
        es: 'El pan estuvo muy bueno, aunque un poco más de limpieza haría el salón perfecto.',
        en: 'The bread tasted great, though a bit more tidying would make the shop shine.',
      });
    } else {
      const fillerPool: Array<{ es: string; en: string }> = [
        {
          es: 'La fila estuvo algo movida, pero valió totalmente la pena la espera.',
          en: 'The line got a bit busy, but it was totally worth the wait.',
        },
        {
          es: '¡Qué gran variedad de panes! Me encanta venir a ver qué sale del horno.',
          en: 'Such a great variety of breads! I love dropping by to see what is fresh.',
        },
        {
          es: 'Muy bonito el diseño del local, se siente como la panadería favorita del barrio.',
          en: 'Love the shop layout—it feels like the neighborhood’s favorite bakery.',
        },
      ];
      commentPairs.push(fillerPool[(this.dayNumber - 1) % fillerPool.length]);
    }

    if (this.dayWasteUnits >= 5) {
      commentPairs.unshift({
        es: 'Quedó bastante pan sin vender al cierre; conviene calcular tandas más medidas mañana.',
        en: 'Quite a few unsold pieces were left at closing—smaller, timed batches will cut waste tomorrow.',
      });
    }

    const selectedPairs = commentPairs.slice(0, 3);
    const customerComments = selectedPairs.map((p) => p.es);
    const customerCommentsEn = selectedPairs.map((p) => p.en);

    const dailyMissionsCompleted = this.dailyMissions.filter(
      (m) => m.claimed || m.progress >= m.target,
    ).length;
    const shiftGoalsCompleted = this.shiftMiniGoals.filter(
      (g) => g.completed || g.progress >= g.target,
    ).length;
    const hadActiveShift =
      this.dayUnitsSold > 0 || shiftGoalsCompleted > 0 || dailyMissionsCompleted > 0;
    if (hadActiveShift) {
      this.dailyPlayStreak = Math.min(999, this.dailyPlayStreak + 1);
    }
    const dailyStreakBonusPct = this.getDailyPlayStreakBonusPct();
    const dailyStreakBonusAmount =
      hadActiveShift && this.dailyPlayStreak > 0
        ? Math.round(
            (Math.min(28, this.dailyPlayStreak * 2.5) +
              grossSales * (dailyStreakBonusPct / 100) * 0.12) *
              100,
          ) / 100
        : 0;
    if (dailyStreakBonusAmount > 0) {
      this.money = Math.round((this.money + dailyStreakBonusAmount) * 100) / 100;
      this.economy.totalRevenue += dailyStreakBonusAmount;
      this.lifetimeRevenueAllCycles += dailyStreakBonusAmount;
    }
    const almostThereGoal = this.computeAlmostThereGoal();

    this.lastDaySummary = {
      dayNumber: this.dayNumber,
      grossSales,
      bakerySales,
      cafeSales,
      vendingSales,
      staffWages,
      staffWageBreakdown,
      staffActiveCount: this.hiredStaff.length,
      dailyRent,
      electricCost,
      waterCost,
      permitsCost,
      totalOperatingExpenses,
      theftLosses: this.dayTheftLosses,
      ingredientCosts,
      netProfit: Math.round((netProfit + dailyStreakBonusAmount) * 100) / 100,
      totalCashInBox: this.money,
      expansionLevel: this.expansionLevel,
      unitsSold: this.dayUnitsSold,
      tipsEarned,
      dailyMissionsCompleted,
      dailyMissionsTotal: this.dailyMissions.length,
      thievesFoiled: this.dayThievesFoiled,
      securityBonus,
      nightSecured: !this.nightHadTheftLoss && this.dayTheftLosses <= 0,
      extendedShiftCost,
      staffMoraleMood: this.getStaffMood(),
      customerComments,
      customerCommentsEn,
      dailyStreakCount: this.dailyPlayStreak,
      dailyStreakBonusPct,
      dailyStreakBonusAmount,
      almostThereGoal,
      bestFlashCombo: this.dayBestFlashCombo,
      wasteUnits: this.dayWasteUnits,
      wasteCost: this.dayWasteCost,
    };
    this.lastDaySummaryNonce++;

    const prevSeason = getSeasonalThemeForDay(this.dayNumber, this.currentCountryCode);
    this.dayNumber++;
    this.economy.dayNumber = this.dayNumber;
    const nextSeason = getSeasonalThemeForDay(this.dayNumber, this.currentCountryCode);
    this.dayGrossSales = 0;
    this.dayBakerySales = 0;
    this.dayCafeSales = 0;
    this.dayVendingSales = 0;
    this.dayStaffWages = 0;
    this.dayTheftLosses = 0;
    this.dayIngredientCosts = 0;
    this.dayUnitsSold = 0;
    this.dayTipsEarned = 0;
    this.dayThievesFoiled = 0;
    this.dayWasteUnits = 0;
    this.dayWasteCost = 0;
    this.daySecurityBonus = 0;
    this.dayExtendedShiftPaid = false;
    this.dayExtendedShiftCost = 0;
    this.dayBestFlashCombo = 0;

    // Limpieza de estados transitorios del día anterior para iniciar la nueva jornada sin pendientes atorados
    if (this.activeThief) {
      this.activeThief = null;
    }
    this.thiefSpawnTimer = Math.max(this.thiefSpawnTimer, 45);
    this.perfectBakeOpportunity = null;
    this.activeFlashOrder = null;
    this.flashOrderCooldown = 14;
    this.dayWasteUnits = 0;
    this.dayWasteCost = 0;
    this.dayClearanceRescuedUnits = 0;
    this.activeClearanceProductIds.clear();
    this.wasteNoticeCooldown = 0;
    this.productStockAgeSec = {};
    if (this.activeVipCritic && this.activeVipCritic.remainingSeconds <= 15) {
      this.activeVipCritic = null;
    }
    if (this.cateringOrder && this.cateringOrder.timeRemaining <= 15) {
      this.cateringOrder = null;
      this.cateringSpawnTimer = Math.max(this.cateringSpawnTimer, 45);
    }
    // Podar clientes que ya estaban saliendo lejos para mantener la escena ligera al amanecer
    for (let ci = this.customers.length - 1; ci >= 0; ci--) {
      const cust = this.customers[ci];
      if (cust.state === 'leaving_happy' || cust.state === 'leaving_angry') {
        this.customers.splice(ci, 1);
      }
    }
    this.pendingEvents = [];
    this.navCacheVersion = -1;

    this.initDailyMissionsForDay(this.dayNumber);
    this.initShiftMiniGoalsForDay(this.dayNumber);
    this.localContracts.completedToday = 0;
    this.refreshLocalContractOffers(true);
    this.dailySpecialBoard.attractedCountToday = 0;
    this.dailySpecialBoard.clearedStockCountToday = 0;
    this.updateDailyFeaturedProduct();
    this.syncLeaderboard(false);
    if (prevSeason.id !== nextSeason.id) {
      this.setNotice(
        `¡Fin del Día ${this.dayNumber - 1}! Neta: $${netProfit.toFixed(2)} · Inicia ${nextSeason.nameEs} (+${nextSeason.tipBonusPct}% propinas).`,
      );
    } else {
      this.setNotice(`¡Fin del Día ${this.dayNumber - 1}! Ganancia neta: $${netProfit.toFixed(2)}`);
    }
  }

  getClockTimeStr(): string {
    const totalMinutes = Math.floor((this.clockSeconds / SECONDS_PER_FULL_DAY) * 1440);
    const hrs = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    const hh = hrs < 10 ? `0${hrs}` : `${hrs}`;
    const mm = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hh}:${mm}`;
  }

  getInGameHour(): number {
    return (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
  }

  getTimeOfDay(): 'morning' | 'afternoon' | 'night' | 'madrugada' {
    const hrs = this.getInGameHour();
    if (hrs >= 6 && hrs < 17) return 'morning';
    if (hrs >= 17 && hrs < 20) return 'afternoon';
    if (hrs >= 20 && hrs < 24) return 'night';
    return 'madrugada';
  }

  // ==========================================
  // GESTIÓN DE ESPACIO, GRID & SOBREMESA
  // ==========================================

  getGridZone(gx: number, gz: number): 'interior' | 'patio_left' | 'patio_right' | 'sidewalk' | null {
    const m = getBakeryExpansionMetrics(this.expansionLevel);
    if (gx >= m.minGx && gx <= m.maxGx && gz >= m.minGz && gz <= m.maxGz) {
      return 'interior';
    }
    if (this.patioLeftUnlocked) {
      const pl = getPatioGridBounds(this.expansionLevel, 'left');
      if (gx >= pl.minGx && gx <= pl.maxGx && gz >= pl.minGz && gz <= pl.maxGz) {
        return 'patio_left';
      }
    }
    if (this.patioRightUnlocked) {
      const pr = getPatioGridBounds(this.expansionLevel, 'right');
      if (gx >= pr.minGx && gx <= pr.maxGx && gz >= pr.minGz && gz <= pr.maxGz) {
        return 'patio_right';
      }
    }
    const sw = getSidewalkGridBounds(this.expansionLevel);
    if (gx >= sw.minGx && gx <= sw.maxGx && gz >= sw.minGz && gz <= sw.maxGz) {
      return 'sidewalk';
    }
    return null;
  }

  findTableSurfaceAtCell(gx: number, gz: number, excludeId?: MovableObjectId): MovableObjectId | null {
    for (const [id, tf] of this.placedObjects.entries()) {
      if (id === excludeId) continue;
      if (!isTableSurfaceMovable(id)) continue;
      const cells = getObjectFootprintCells(id, tf);
      if (cells.some((c) => c.gx === gx && c.gz === gz)) {
        return id;
      }
    }
    return null;
  }

  private ensureNavCache(): void {
    if (this.navCacheVersion === this.placementVersion) return;
    this.navOccupiedCells.clear();
    this.navObstacleBoxes.length = 0;

    for (const [id, tf] of this.placedObjects.entries()) {
      if (isTabletopMovable(id) && Boolean(tf.parentTableId)) continue;
      const cells = getObjectFootprintCells(id, tf);
      if (cells.length === 0) continue;
      let minGx = Infinity;
      let maxGx = -Infinity;
      let minGz = Infinity;
      let maxGz = -Infinity;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        this.navOccupiedCells.add(`${c.gx},${c.gz}`);
        if (c.gx < minGx) minGx = c.gx;
        if (c.gx > maxGx) maxGx = c.gx;
        if (c.gz < minGz) minGz = c.gz;
        if (c.gz > maxGz) maxGz = c.gz;
      }
      this.navObstacleBoxes.push({
        id,
        minX: minGx - 0.42,
        maxX: maxGx + 0.42,
        minZ: minGz - 0.42,
        maxZ: maxGz + 0.42,
      });
    }
    this.navCacheVersion = this.placementVersion;
  }

  getNavigationObstacleBoxes(): readonly NavigationObstacleBox[] {
    this.ensureNavCache();
    return this.navObstacleBoxes;
  }

  isCellOccupied(gx: number, gz: number, excludeId?: MovableObjectId): boolean {
    this.ensureNavCache();
    const key = `${gx},${gz}`;
    if (!this.navOccupiedCells.has(key)) return false;
    if (!excludeId || !this.placedObjects.has(excludeId)) return true;

    for (const [id, tf] of this.placedObjects.entries()) {
      if (id === excludeId) continue;
      if (isTabletopMovable(id) && Boolean(tf.parentTableId)) continue;
      const cells = getObjectFootprintCells(id, tf);
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].gx === gx && cells[i].gz === gz) {
          return true;
        }
      }
    }
    return false;
  }

  validatePlacementCell(
    gx: number,
    gz: number,
    itemId: MovableObjectId,
    rotSteps: number,
  ): PlacementValidationReason {
    const zone = this.getGridZone(gx, gz);
    if (!zone) return 'out_of_bounds';

    // Restricciones para patio exterior y banqueta frontal
    if (zone === 'patio_left' || zone === 'patio_right') {
      if (!canPlaceMovableInPatio(itemId)) {
        return 'out_of_bounds';
      }
    }
    if (zone === 'sidewalk') {
      if (!canPlaceMovableOnSidewalk(itemId)) {
        return 'out_of_bounds';
      }
      if (isSidewalkBlockedCell(gx, gz)) {
        return 'blocks_path';
      }
    }

    // Regla flexible para objetos como Barra de Cubiertos o accesorios:
    // Pueden colocarse sobre una mesa libre O directamente en cualquier celda libre del suelo
    if (isTabletopMovable(itemId)) {
      const tableId = this.findTableSurfaceAtCell(gx, gz, itemId);
      if (tableId) {
        for (const [otherId, otherTf] of this.placedObjects.entries()) {
          if (otherId === itemId) continue;
          if (
            isTabletopMovable(otherId) &&
            Boolean(otherTf.parentTableId) &&
            otherTf.gx === gx &&
            otherTf.gz === gz
          ) {
            return 'occupied';
          }
        }
        return 'ok';
      }
    }

    // El umbral de la puerta debe permanecer libre
    if (isDoorReservedCell(gx, gz) || isSidewalkBlockedCell(gx, gz)) {
      return 'blocks_path';
    }

    // Huella física normal en el suelo
    const draftTransform: PlacedItemTransform = { gx, gz, rotSteps };
    const footprint = getObjectFootprintCells(itemId, draftTransform);
    for (const cell of footprint) {
      const cellZone = this.getGridZone(cell.gx, cell.gz);
      if (!cellZone || cellZone !== zone) {
        return 'out_of_bounds';
      }
      if ((cellZone === 'patio_left' || cellZone === 'patio_right') && !canPlaceMovableInPatio(itemId)) {
        return 'out_of_bounds';
      }
      if (cellZone === 'sidewalk' && !canPlaceMovableOnSidewalk(itemId)) {
        return 'out_of_bounds';
      }
      if (isDoorReservedCell(cell.gx, cell.gz) || isSidewalkBlockedCell(cell.gx, cell.gz)) {
        return 'blocks_path';
      }
      if (this.isCellOccupied(cell.gx, cell.gz, itemId)) {
        return 'occupied';
      }
    }

    return 'ok';
  }

  /**
   * Sincroniza y sanea de forma coherente y no destructiva:
   * - Objetos colocados en el local (placedObjects)
   * - Objetos guardados en almacén (storedShopItems / storedMovableObjects)
   * - Registro de pertenencia (ownedShopItems)
   * - Límites máximos por equipo (getShopItemMaxQuantity)
   *
   * Reglas:
   * 1. Mutua exclusión: un objeto colocado nunca está en el almacén.
   * 2. No duplicidad: storedShopItems y storedMovableObjects no contienen IDs repetidos.
   * 3. Respeto al límite máximo: total = colocados + en almacén <= maxQty.
   * 4. No destructivo: si existieran instancias no canónicas o sobrantes por partidas antiguas,
   *    se transfiere su mayor nivel a la instancia canónica y se reembolsa el dinero al jugador.
   */
  sanitizeStorageConsistency(): void {
    const city = this.currentCountryCode;
    if (!this.cityItemLevels[city]) {
      this.cityItemLevels[city] = {};
    }

    // 1. Deduplicar listas de almacén
    this.storedShopItems = Array.from(new Set(this.storedShopItems));
    this.storedMovableObjects = Array.from(new Set(this.storedMovableObjects));

    // 2. Mutua exclusión: retirar del almacén cualquier objeto colocado en el escenario
    this.storedShopItems = this.storedShopItems.filter((id) => !this.placedObjects.has(id));
    this.storedMovableObjects = this.storedMovableObjects.filter((id) => !this.placedObjects.has(id));

    // =========================================================================
    // A. Migración limpia de Mesas Rústicas de Roble -> Mesas Bistró de Roble (máx 20)
    // =========================================================================
    const canonicalBistroIds = getShopItemAllInstanceIds('objOakBistroTable');
    const existingBistroPlaced = Array.from(this.placedObjects.keys()).filter(
      (id) => getBaseMovableId(id) === 'objOakBistroTable',
    ) as ShopItemId[];
    const existingBistroStored = this.storedShopItems.filter(
      (id) => getBaseMovableId(id) === 'objOakBistroTable',
    );
    const usedBistroSet = new Set<ShopItemId>([
      ...existingBistroPlaced,
      ...existingBistroStored,
    ]);
    const getNextAvailableBistroId = (): ShopItemId | null => {
      for (const bId of canonicalBistroIds) {
        if (!usedBistroSet.has(bId)) {
          usedBistroSet.add(bId);
          return bId;
        }
      }
      return null;
    };

    // 1) Mesas rústicas colocadas en el escenario
    const placedRusticIds = Array.from(this.placedObjects.keys()).filter(
      (id) => getBaseMovableId(id) === 'objRusticWoodenTable',
    ) as ShopItemId[];
    for (const rId of placedRusticIds) {
      const tf = this.placedObjects.get(rId);
      const rLevel = this.cityItemLevels[city]?.[rId] ?? 1;
      this.placedObjects.delete(rId);
      this.ownedShopItems.delete(rId as ShopItemId);
      if (this.cityItemLevels[city]?.[rId]) {
        delete this.cityItemLevels[city][rId];
      }

      const newBistroId = getNextAvailableBistroId();
      if (newBistroId && tf) {
        this.placedObjects.set(newBistroId, {
          ...tf,
          itemId: newBistroId,
          instanceId: newBistroId,
          parentTableId: null,
          surfaceY: 0,
        });
        this.ownedShopItems.add(newBistroId);
        const curLv = this.cityItemLevels[city]?.[newBistroId] ?? 1;
        this.cityItemLevels[city][newBistroId] = Math.max(curLv, rLevel);
      } else {
        // Reembolso del costo de compra ($330) si no cupiera en el tope
        this.money += 330;
      }
    }

    // 2) Mesas rústicas almacenadas
    const storedRusticIds = this.storedShopItems.filter(
      (id) => getBaseMovableId(id) === 'objRusticWoodenTable',
    );
    for (const rId of storedRusticIds) {
      const rLevel = this.cityItemLevels[city]?.[rId] ?? 1;
      this.storedShopItems = this.storedShopItems.filter((x) => x !== rId);
      this.ownedShopItems.delete(rId);
      if (this.cityItemLevels[city]?.[rId]) {
        delete this.cityItemLevels[city][rId];
      }

      const newBistroId = getNextAvailableBistroId();
      if (newBistroId) {
        this.storedShopItems.push(newBistroId);
        this.ownedShopItems.add(newBistroId);
        const curLv = this.cityItemLevels[city]?.[newBistroId] ?? 1;
        this.cityItemLevels[city][newBistroId] = Math.max(curLv, rLevel);
      } else {
        this.money += 330;
      }
    }

    // Limpiar residuos en ownedShopItems
    for (const ownedId of Array.from(this.ownedShopItems)) {
      if (getBaseMovableId(ownedId) === 'objRusticWoodenTable') {
        this.ownedShopItems.delete(ownedId);
        if (this.cityItemLevels[city]?.[ownedId]) {
          delete this.cityItemLevels[city][ownedId];
        }
      }
    }

    // =========================================================================
    // B. Purga segura y reembolso de objetos de pared, objetos de mesa y taburetes
    // =========================================================================
    const REMOVED_ITEM_REFUNDS: Record<string, number> = {
      objCopperBarStool: 205,
      objVelvetBarStool: 230,
      objPaddedChair: 130,
      objWroughtIronChair: 145,
      objTuftedBench: 300,
      objTastingBar: 780,
      objBoutiqueCheckoutDesk: 1560,
      objMenuStandPodium: 860,
      ornBrassTableLamp: 270,
      ornVintagePendulumClock: 245,
      ornVintageWallClock: 430,
      ornFramedPastryArt: 350,
      ornWoodenBakerySign: 525,
      ornNeonCroissantSign: 965,
      ornamentWallLanterns: 1450,
    };

    const refundedIds = new Set<string>();

    for (const [remBase, refundCost] of Object.entries(REMOVED_ITEM_REFUNDS)) {
      // 1) Placed
      for (const pId of Array.from(this.placedObjects.keys())) {
        if (getBaseMovableId(pId) === remBase) {
          if (!refundedIds.has(pId)) {
            refundedIds.add(pId);
            this.money += refundCost;
          }
          this.placedObjects.delete(pId);
          this.ownedShopItems.delete(pId as ShopItemId);
          if (this.cityItemLevels[city]?.[pId]) {
            delete this.cityItemLevels[city][pId];
          }
        }
      }

      // 2) Stored Shop Items
      for (const sId of [...this.storedShopItems]) {
        if (getBaseMovableId(sId) === remBase) {
          if (!refundedIds.has(sId)) {
            refundedIds.add(sId);
            this.money += refundCost;
          }
          this.storedShopItems = this.storedShopItems.filter((x) => x !== sId);
          this.ownedShopItems.delete(sId);
          if (this.cityItemLevels[city]?.[sId]) {
            delete this.cityItemLevels[city][sId];
          }
        }
      }

      // 3) Stored Movable Objects
      for (const mId of [...this.storedMovableObjects]) {
        if (getBaseMovableId(mId) === remBase) {
          if (!refundedIds.has(mId)) {
            refundedIds.add(mId);
            this.money += refundCost;
          }
          this.storedMovableObjects = this.storedMovableObjects.filter((x) => x !== mId);
          this.ownedShopItems.delete(mId as ShopItemId);
          if (this.cityItemLevels[city]?.[mId]) {
            delete this.cityItemLevels[city][mId];
          }
        }
      }

      // 4) Lingering ownedShopItems
      for (const oId of Array.from(this.ownedShopItems)) {
        if (getBaseMovableId(oId) === remBase) {
          this.ownedShopItems.delete(oId);
          if (this.cityItemLevels[city]?.[oId]) {
            delete this.cityItemLevels[city][oId];
          }
        }
      }
    }

    // =========================================================================
    // C. Limpieza en presets de diseño de mobiliario (layoutPresets)
    // =========================================================================
    for (const preset of Object.values(this.layoutPresets)) {
      if (!preset) continue;
      if (preset.placedObjects) {
        for (const pId of Object.keys(preset.placedObjects)) {
          const base = getBaseMovableId(pId as MovableObjectId);
          if (base === 'objRusticWoodenTable' || REMOVED_ITEM_REFUNDS[base]) {
            delete preset.placedObjects[pId as MovableObjectId];
          }
        }
      }
      if (preset.storedShopItems) {
        preset.storedShopItems = preset.storedShopItems.filter((id) => {
          const base = getBaseMovableId(id);
          return base !== 'objRusticWoodenTable' && !REMOVED_ITEM_REFUNDS[base];
        });
      }
      if (preset.storedMovableObjects) {
        preset.storedMovableObjects = preset.storedMovableObjects.filter((id) => {
          const base = getBaseMovableId(id);
          return base !== 'objRusticWoodenTable' && !REMOVED_ITEM_REFUNDS[base];
        });
      }
    }

    // =========================================================================
    // D. Reset de referencias obsoletas parentTableId y surfaceY en objetos colocados
    // =========================================================================
    for (const tf of this.placedObjects.values()) {
      if (tf.parentTableId) {
        tf.parentTableId = null;
      }
      if (tf.surfaceY && tf.surfaceY !== 0) {
        tf.surfaceY = 0;
      }
    }

    // 3. Revisar cada artículo del catálogo de tienda
    for (const cfg of SHOP_ITEMS_CATALOG) {
      const baseId = cfg.id;
      const maxQty = getShopItemMaxQuantity(baseId);
      const canonicalIds = getShopItemAllInstanceIds(baseId);
      const canonicalSet = new Set<ShopItemId>(canonicalIds);

      const placedForBase = Array.from(this.placedObjects.keys()).filter(
        (id) => getBaseMovableId(id) === baseId,
      ) as ShopItemId[];

      const storedForBase = this.storedShopItems.filter(
        (id) => getBaseMovableId(id) === baseId,
      );

      const ownedForBase = Array.from(this.ownedShopItems).filter(
        (id) => getBaseMovableId(id) === baseId,
      );

      // Instancias sobrantes o no canónicas (ej. __3 cuando maxQty es 2)
      const allFound = Array.from(new Set([...placedForBase, ...storedForBase, ...ownedForBase]));
      const nonCanonical = allFound.filter((id) => !canonicalSet.has(id));

      if (nonCanonical.length > 0) {
        for (const ncId of nonCanonical) {
          const ncLv = this.cityItemLevels[city]?.[ncId] ?? 1;
          if (ncLv > 1) {
            for (const cId of canonicalIds) {
              const curLv = this.cityItemLevels[city]?.[cId] ?? 1;
              if (ncLv > curLv) {
                this.cityItemLevels[city][cId] = ncLv;
              }
            }
          }
          if (cfg.costMoney > 0 && (storedForBase.includes(ncId) || this.ownedShopItems.has(ncId))) {
            this.money += cfg.costMoney;
          }
          this.storedShopItems = this.storedShopItems.filter((x) => x !== ncId);
          this.placedObjects.delete(ncId);
          this.ownedShopItems.delete(ncId);
          if (this.cityItemLevels[city]?.[ncId]) {
            delete this.cityItemLevels[city][ncId];
          }
        }
      }

      // Si aún entre las canónicas la suma de colocadas + en almacén excede maxQty
      const curPlaced = placedForBase.filter((id) => canonicalSet.has(id));
      const curStored = this.storedShopItems.filter((id) => canonicalSet.has(id));
      const availableStorageSlots = Math.max(0, maxQty - curPlaced.length);

      if (curStored.length > availableStorageSlots) {
        const toKeep = curStored.slice(0, availableStorageSlots);
        const toRemove = curStored.slice(availableStorageSlots);
        for (const remId of toRemove) {
          const remLv = this.cityItemLevels[city]?.[remId] ?? 1;
          for (const keepId of toKeep) {
            const kLv = this.cityItemLevels[city]?.[keepId] ?? 1;
            if (remLv > kLv) {
              this.cityItemLevels[city][keepId] = remLv;
            }
          }
          for (const pId of curPlaced) {
            const pLv = this.cityItemLevels[city]?.[pId] ?? 1;
            if (remLv > pLv) {
              this.cityItemLevels[city][pId] = remLv;
            }
          }
          if (cfg.costMoney > 0) {
            this.money += cfg.costMoney;
          }
          this.storedShopItems = this.storedShopItems.filter((x) => x !== remId);
          this.ownedShopItems.delete(remId);
          if (this.cityItemLevels[city]?.[remId]) {
            delete this.cityItemLevels[city][remId];
          }
        }
      }

      // Asegurar que ownedShopItems mantenga sincronizadas todas las unidades canónicas válidas
      for (const id of curPlaced) {
        this.ownedShopItems.add(id);
      }
      for (const id of this.storedShopItems.filter((x) => canonicalSet.has(x))) {
        this.ownedShopItems.add(id);
      }
    }
  }

  setMovableObjectPlacement(
    objectId: MovableObjectId,
    tf: { gx: number; gz: number; rotSteps: number },
  ): boolean {
    const reason = this.validatePlacementCell(tf.gx, tf.gz, objectId, tf.rotSteps);
    if (reason !== 'ok') return false;

    let parentTableId: MovableObjectId | null = null;
    let surfaceY = 0;
    if (isTabletopMovable(objectId)) {
      parentTableId = this.findTableSurfaceAtCell(tf.gx, tf.gz, objectId);
      surfaceY = parentTableId ? getTableSurfaceHeight(parentTableId) : 0;
    }

    this.placedObjects.set(objectId, {
      gx: tf.gx,
      gz: tf.gz,
      rotSteps: tf.rotSteps,
      itemId: objectId,
      instanceId: objectId,
      parentTableId,
      surfaceY,
    });

    // Mutua exclusión: un objeto colocado en el escenario sale de inmediato del almacén
    this.storedShopItems = this.storedShopItems.filter((id) => id !== objectId);
    this.storedMovableObjects = this.storedMovableObjects.filter((id) => id !== objectId);
    if (isShopItemId(objectId)) {
      this.ownedShopItems.add(objectId);
    }

    this.recalculateActiveNavigationPaths();
    this.placementVersion++;
    return true;
  }

  recalculateActiveNavigationPaths(): void {
    const m = getBakeryExpansionMetrics(this.expansionLevel);
    const paySpot = this.getRegisterCustomerPaySpot();

    // 1) Reorientar clientes activos en tienda (vitrina, fila, caja y mesas)
    const payingCount = this.customers.reduce(
      (acc, cust) => acc + (cust.state === 'paying' ? 1 : 0),
      0,
    );
    const queuedSorted = this.customers
      .filter((cust) => cust.state === 'queuing')
      .sort(
        (a, b) =>
          Math.hypot(a.x - paySpot.x, a.z - paySpot.z) -
          Math.hypot(b.x - paySpot.x, b.z - paySpot.z),
      );
    const queueRankById = new Map<string, number>();
    for (let qi = 0; qi < queuedSorted.length; qi++) {
      queueRankById.set(queuedSorted[qi].id, payingCount === 0 ? qi : qi + payingCount);
    }

    for (const c of this.customers) {
      if (c.state === 'entering') {
        const browse = this.resolveBestBrowseTarget(c.desiredProduct, c.id);
        c.targetX = browse.x;
        c.targetZ = browse.z;
      } else if (c.state === 'queuing') {
        const slot = this.getQueueSlotPosition(queueRankById.get(c.id) ?? 0);
        c.targetX = slot.x;
        c.targetZ = slot.z;
      } else if (c.state === 'paying') {
        c.targetX = paySpot.x;
        c.targetZ = paySpot.z;
      } else if (c.state === 'sitting' && c.seatedTableId) {
        const tableTf = this.placedObjects.get(c.seatedTableId);
        if (tableTf) {
          const wasSeated = Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.45;
          const center = getObjectWorldCenter(c.seatedTableId, tableTf);
          c.targetX = center.x;
          c.targetZ = center.z;
          if (wasSeated) {
            c.x = center.x;
            c.z = center.z;
          }
        } else {
          const alt = this.findFreeSalonTable(c);
          if (alt) {
            c.seatedTableId = alt.id;
            c.targetX = alt.x;
            c.targetZ = alt.z;
          } else {
            c.seatedTableId = null;
            c.state = 'leaving_happy';
            c.targetX = BAKERY_LAYOUT.entranceOutside.x;
            c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
          }
        }
      }
    }

    // 2) Reubicar pilas físicas de efectivo vinculadas a mostrador o mesa movida
    const regSpot = this.getRegisterCashSpot();
    for (const pile of this.cashPiles) {
      if (pile.source === 'register') {
        pile.x = regSpot.x;
        pile.z = regSpot.z;
      } else {
        pile.x = Math.max(m.minGx - 0.2, Math.min(m.maxGx + 0.2, pile.x));
        pile.z = Math.max(m.minGz - 0.2, Math.min(m.maxGz + 0.2, pile.z));
      }
    }

    // 3) Actualizar objetivo de ladrón activo si el mostrador cambió de sitio
    if (this.activeThief && this.activeThief.state === 'stealing') {
      const cashierSpot = this.getCashierStandSpot();
      this.activeThief.targetX = cashierSpot.x;
      this.activeThief.targetZ = cashierSpot.z + 0.95;
    }
  }

  relocateMovableObject(
    objectId: MovableObjectId,
    tf: { gx: number; gz: number; rotSteps: number },
    chargeFee = true,
  ): { ok: boolean; cost: number; reason?: PlacementValidationReason | 'insufficient_funds' } {
    const reason = this.validatePlacementCell(tf.gx, tf.gz, objectId, tf.rotSteps);
    if (reason !== 'ok') {
      return { ok: false, cost: 0, reason };
    }

    const prev = this.placedObjects.get(objectId);
    const changed =
      !prev ||
      prev.gx !== tf.gx ||
      prev.gz !== tf.gz ||
      prev.rotSteps !== tf.rotSteps;

    const fee = chargeFee && changed ? getMovableRelocationCost(objectId) : 0;
    if (fee > 0 && this.money < fee) {
      this.setNotice(`Saldo insuficiente: mover este elemento cuesta $${fee}`);
      return { ok: false, cost: fee, reason: 'insufficient_funds' };
    }

    if (fee > 0) {
      this.money = Math.max(0, Math.round((this.money - fee) * 100) / 100);
    }

    const ok = this.setMovableObjectPlacement(objectId, tf);
    if (!ok) {
      return { ok: false, cost: fee, reason: 'occupied' };
    }

    if (fee > 0) {
      this.setNotice(`¡Reubicado por $${fee}! Rutas del salón actualizadas.`);
    } else if (changed) {
      this.setNotice('¡Ubicación confirmada! Rutas actualizadas.');
    }
    return { ok: true, cost: fee };
  }

  getMovablePlacement(objectId: MovableObjectId): PlacedItemTransform {
    const placed = this.placedObjects.get(objectId);
    if (placed) return placed;
    return (
      DEFAULT_CORE_PLACEMENTS[objectId as CoreMovableId] ??
      DEFAULT_SHOP_ITEM_PLACEMENTS[objectId as ShopItemId] ?? {
        gx: 0,
        gz: 0,
        rotSteps: 0,
      }
    );
  }

  isMovableObjectActive(id: MovableObjectId): boolean {
    return this.placedObjects.has(id);
  }

  getOvenWorldPos(ovenIndex: number): { x: number; z: number } {
    const ownedOvens = this.getOwnedArtisanOvenIds();
    const placedOvens = ownedOvens.filter((id) => this.placedObjects.has(id));
    const ovenKey = placedOvens[ovenIndex] ?? placedOvens[0] ?? 'machArtisanOven';
    const tf = this.placedObjects.get(ovenKey);
    if (tf) {
      const center = getObjectWorldCenter(ovenKey, tf);
      return { x: center.x, z: center.z };
    }
    return BAKERY_LAYOUT.ovens[ovenIndex] ?? BAKERY_LAYOUT.ovens[0];
  }

  getDisplayWorldPos(displayIndex: number): { x: number; z: number } {
    const ownedDisplays = this.getOwnedArtisanDisplayIds();
    const placedDisplays = ownedDisplays.filter((id) => this.placedObjects.has(id));
    const displayKey = placedDisplays[displayIndex] ?? placedDisplays[0] ?? 'machArtisanDisplay';
    const tf = this.placedObjects.get(displayKey);
    if (tf) {
      const center = getObjectWorldCenter(displayKey, tf);
      return { x: center.x, z: center.z };
    }
    return { x: -2.0, z: 1.0 };
  }

  getPlacedItemStatBonusPct(statKind: MovableItemStatKind): number {
    const cityLevels = this.cityItemLevels[this.currentCountryCode] ?? {};
    let totalPct = 0;
    for (const id of this.placedObjects.keys()) {
      const info = getMovableItemUpgradeStatInfo(id);
      if (info.statKind === statKind) {
        const lv = cityLevels[id] ?? 1;
        totalPct += getMovableItemBonusPct(lv);
      }
    }
    return Math.min(100, Math.round(totalPct * 10) / 10);
  }

  getCashierStandSpot(): { x: number; z: number; rotY: number } {
    const backSpot = this.getOrientedStationFrontSpot('station_register', 0, -1.05);
    if (backSpot) {
      const regTf = this.placedObjects.get('station_register');
      return {
        x: backSpot.x,
        z: backSpot.z,
        rotY: regTf ? (regTf.rotSteps * Math.PI) / 2 : backSpot.rotY,
      };
    }
    return {
      x: BAKERY_LAYOUT.cashierSpot.x,
      z: BAKERY_LAYOUT.cashierSpot.z,
      rotY: 0,
    };
  }

  getRegisterCashSpot(): { x: number; z: number } {
    const regTf = this.placedObjects.get('station_register');
    if (regTf) {
      const center = getObjectWorldCenter('station_register', regTf);
      const rad = (regTf.rotSteps * Math.PI) / 2;
      const localX = -0.34;
      const localZ = 0.14;
      return {
        x: center.x + localX * Math.cos(rad) + localZ * Math.sin(rad),
        z: center.z - localX * Math.sin(rad) + localZ * Math.cos(rad),
      };
    }
    return { x: 2.36, z: 0.88 };
  }

  // ==========================================
  // TIENDA, ALMACENAJE Y NIVELES (1-25)
  // ==========================================

  private findAvailablePlacementForObject(
    objectId: MovableObjectId,
  ): PlacedItemTransform | null {
    const baseId = getBaseMovableId(objectId);
    const defTf =
      DEFAULT_CORE_PLACEMENTS[baseId as CoreMovableId] ??
      DEFAULT_SHOP_ITEM_PLACEMENTS[objectId as ShopItemId] ??
      DEFAULT_SHOP_ITEM_PLACEMENTS[baseId as ShopItemId];

    if (defTf && this.validatePlacementCell(defTf.gx, defTf.gz, objectId, defTf.rotSteps) === 'ok') {
      return { ...defTf };
    }

    if (isTabletopMovable(objectId)) {
      const candidateCells: Array<{ gx: number; gz: number; occupiedByTop: boolean }> = [];
      for (const [surfId, surfTf] of this.placedObjects.entries()) {
        if (!isTableSurfaceMovable(surfId)) continue;
        const cells = getObjectFootprintCells(surfId, surfTf);
        for (const c of cells) {
          let hasTop = false;
          for (const [otherId, otherTf] of this.placedObjects.entries()) {
            if (otherId === objectId || !isTabletopMovable(otherId)) continue;
            if (otherTf.gx === c.gx && otherTf.gz === c.gz) {
              hasTop = true;
              break;
            }
          }
          candidateCells.push({ gx: c.gx, gz: c.gz, occupiedByTop: hasTop });
        }
      }
      candidateCells.sort((a, b) => Number(a.occupiedByTop) - Number(b.occupiedByTop));
      for (const cell of candidateCells) {
        if (this.validatePlacementCell(cell.gx, cell.gz, objectId, 0) === 'ok') {
          return { gx: cell.gx, gz: cell.gz, rotSteps: 0 };
        }
      }
      // Si no hay mesas libres, continúa y busca una celda libre del suelo
    }

    const m = getBakeryExpansionMetrics(this.expansionLevel);
    const rotOrder = defTf ? [defTf.rotSteps, 0, 1, 2, 3] : [0, 1, 2, 3];
    const zones: Array<{ minGx: number; maxGx: number; minGz: number; maxGz: number }> = [
      { minGx: m.minGx, maxGx: m.maxGx, minGz: m.minGz, maxGz: m.maxGz },
    ];
    if (this.patioLeftUnlocked && canPlaceMovableInPatio(objectId)) {
      zones.push(getPatioGridBounds(this.expansionLevel, 'left'));
    }
    if (this.patioRightUnlocked && canPlaceMovableInPatio(objectId)) {
      zones.push(getPatioGridBounds(this.expansionLevel, 'right'));
    }
    if (canPlaceMovableOnSidewalk(objectId)) {
      zones.push(getSidewalkGridBounds(this.expansionLevel));
    }

    for (const z of zones) {
      for (let gz = z.maxGz; gz >= z.minGz; gz--) {
        for (let gx = z.minGx; gx <= z.maxGx; gx++) {
          for (const rot of rotOrder) {
            if (this.validatePlacementCell(gx, gz, objectId, rot) === 'ok') {
              return { gx, gz, rotSteps: rot };
            }
          }
        }
      }
    }
    return null;
  }

  buyShopItem(
    itemId: ShopItemId,
  ): { outcome: 'placed' | 'stored'; instanceId: ShopItemId } | null {
    const baseId = getBaseMovableId(itemId) as ShopItemId;
    const cfg = SHOP_ITEMS_CATALOG.find((it) => it.id === baseId);
    if (!cfg) return null;

    if (cfg.vipOnly) {
      this.setNotice(`"${cfg.name}" es exclusivo de la Boutique VIP.`);
      return null;
    }

    if (this.level < cfg.requiredLevel) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} para comprar ${cfg.name}`);
      return null;
    }

    const maxQty = getShopItemMaxQuantity(baseId);
    const allInstances = getShopItemAllInstanceIds(baseId);
    const placedCount = Array.from(this.placedObjects.keys()).filter(
      (cand) => getBaseMovableId(cand) === baseId,
    ).length;
    const storedCount = this.storedShopItems.filter(
      (cand) => getBaseMovableId(cand) === baseId && !this.placedObjects.has(cand),
    ).length;
    const ownedCount = Math.max(
      placedCount + storedCount,
      Array.from(this.ownedShopItems).filter(
        (cand) => getBaseMovableId(cand) === baseId,
      ).length,
    );
    const levelCap = getShopItemLevelCap(baseId, this.level);

    if (ownedCount >= maxQty || ownedCount >= allInstances.length) {
      this.setNotice(`Límite máximo alcanzado (${maxQty}/${maxQty}) para ${cfg.name}`);
      return null;
    }

    if (isProgressiveArtisanMachine(baseId) && ownedCount >= levelCap) {
      const nextLv = getNextArtisanMachineUnlockLevel(ownedCount);
      this.setNotice(
        nextLv
          ? `Tienes ${ownedCount}/${maxQty} · Desbloquea más en Nivel ${nextLv}`
          : `Límite máximo alcanzado (${maxQty}/${maxQty})`,
      );
      return null;
    }

    const nextInstanceId = allInstances.find(
      (cand) =>
        !this.ownedShopItems.has(cand) &&
        !this.placedObjects.has(cand) &&
        !this.storedShopItems.includes(cand),
    );
    if (!nextInstanceId) {
      this.setNotice(`Límite máximo alcanzado (${maxQty}/${maxQty}) para ${cfg.name}`);
      return null;
    }

    if (this.money < cfg.costMoney) {
      this.setNotice(`Dinero insuficiente: requiere $${cfg.costMoney}`);
      return null;
    }

    this.money -= cfg.costMoney;
    this.ownedShopItems.add(nextInstanceId);
    this.syncLevelUnlocks();

    const availableTf = this.findAvailablePlacementForObject(nextInstanceId);
    if (availableTf && this.setMovableObjectPlacement(nextInstanceId, availableTf)) {
      this.sanitizeStorageConsistency();
      this.setNotice(`¡${cfg.name} colocado en tu panadería!`);
      return { outcome: 'placed', instanceId: nextInstanceId };
    }

    if (!this.storedShopItems.includes(nextInstanceId)) {
      this.storedShopItems.push(nextInstanceId);
    }
    this.sanitizeStorageConsistency();
    this.setNotice(`¡${cfg.name} guardado en almacén!`);
    return { outcome: 'stored', instanceId: nextInstanceId };
  }

  /**
   * Entrega artículos exclusivos adquiridos en la Boutique VIP (sin cobrar monedas normales).
   * Coloca la primera pieza automáticamente si hay espacio libre y guarda las adicionales en el Almacén.
   */
  grantVipShopItem(
    baseItemId: ShopItemId,
    count = 1,
  ): { grantedCount: number; placedInstanceId: ShopItemId | null; storedCount: number } {
    const baseId = getBaseMovableId(baseItemId) as ShopItemId;
    const cfg = SHOP_ITEMS_CATALOG.find((it) => it.id === baseId);
    if (!cfg) return { grantedCount: 0, placedInstanceId: null, storedCount: 0 };

    const safeCount = Math.max(1, Math.min(12, Math.floor(count)));
    const allInstances = getShopItemAllInstanceIds(baseId);
    let grantedCount = 0;
    let placedInstanceId: ShopItemId | null = null;
    let storedCount = 0;

    for (let i = 0; i < safeCount; i++) {
      const nextInstanceId = allInstances.find(
        (cand) =>
          !this.ownedShopItems.has(cand) &&
          !this.placedObjects.has(cand) &&
          !this.storedShopItems.includes(cand),
      );
      if (!nextInstanceId) break;

      this.ownedShopItems.add(nextInstanceId);
      grantedCount += 1;

      if (!placedInstanceId) {
        const availableTf = this.findAvailablePlacementForObject(nextInstanceId);
        if (availableTf && this.setMovableObjectPlacement(nextInstanceId, availableTf)) {
          placedInstanceId = nextInstanceId;
          continue;
        }
      }
      if (!this.storedShopItems.includes(nextInstanceId)) {
        this.storedShopItems.push(nextInstanceId);
      }
      storedCount += 1;
    }

    if (grantedCount > 0) {
      this.syncLevelUnlocks();
      this.sanitizeStorageConsistency();
      this.setNotice(
        placedInstanceId
          ? `¡${cfg.name} VIP instalado${storedCount > 0 ? ` (+${storedCount} en almacén)` : ''}!`
          : `¡${cfg.name} VIP guardado en tu almacén (${storedCount})!`,
      );
    }

    return { grantedCount, placedInstanceId, storedCount };
  }

  /**
   * Entrega gratuita de un plano de pared o mueble premium obtenido en eventos (p. ej. Copa del Horno Dorado).
   * Guarda el objeto directamente en el Almacén listo para construir/colocar, o compensa en monedas si ya alcanzó su límite.
   */
  grantEventBlueprintItem(
    baseItemId: ShopItemId,
    fallbackCoins = 350,
  ): { granted: boolean; instanceId: ShopItemId | null; compensatedCoins: number } {
    const baseId = getBaseMovableId(baseItemId) as ShopItemId;
    const allInstances = getShopItemAllInstanceIds(baseId);
    const nextInstanceId = allInstances.find(
      (cand) =>
        !this.ownedShopItems.has(cand) &&
        !this.placedObjects.has(cand) &&
        !this.storedShopItems.includes(cand),
    );
    if (!nextInstanceId) {
      this.money += fallbackCoins;
      return { granted: false, instanceId: null, compensatedCoins: fallbackCoins };
    }
    this.ownedShopItems.add(nextInstanceId);
    if (!this.storedShopItems.includes(nextInstanceId)) {
      this.storedShopItems.push(nextInstanceId);
    }
    this.sanitizeStorageConsistency();
    return { granted: true, instanceId: nextInstanceId, compensatedCoins: 0 };
  }

  /**
   * Sincroniza y desbloquea las Recetas Exclusivas de Liga conforme el jugador asciende en Clasificatoria.
   * Devuelve la lista de recetas recién desbloqueadas para mostrar notificación al jugador.
   */
  syncLeagueRecipeUnlocks(
    currentTier: LeagueRecipeRankTier,
    peakTier?: LeagueRecipeRankTier,
  ): LeagueProductId[] {
    const tierOrder: LeagueRecipeRankTier[] = [
      'masa_madre',
      'hornero',
      'panadero_artesanal',
      'maestro_pastelero',
      'gran_maestro',
    ];
    const highestIdx = Math.max(
      tierOrder.indexOf(currentTier),
      peakTier ? tierOrder.indexOf(peakTier) : 0,
    );
    const newlyUnlocked: LeagueProductId[] = [];
    const maxStock = this.getMaxStockPerProduct();

    for (const pid of LEAGUE_PRODUCT_IDS) {
      const cfg = PRODUCTS_CATALOG[pid];
      const pState = this.products[pid];
      if (!cfg || !pState || !cfg.requiredRankTier) continue;
      const reqIdx = tierOrder.indexOf(cfg.requiredRankTier);
      if (highestIdx >= reqIdx && !pState.unlocked) {
        pState.unlocked = true;
        pState.researched = true;
        pState.stock = clampStockValue(Math.max(pState.stock, cfg.batchSize), maxStock);
        newlyUnlocked.push(pid);
      }
    }

    if (newlyUnlocked.length > 0) {
      const latestCfg = PRODUCTS_CATALOG[newlyUnlocked[newlyUnlocked.length - 1]];
      this.setNotice(
        `¡Receta de Liga desbloqueada: ${latestCfg.name} ($${latestCfg.fairPrice.toFixed(2)} · +${latestCfg.bonusXpPerSale ?? 6} XP)!`,
      );
    }
    return newlyUnlocked;
  }

  /**
   * Reemplaza una pared ya colocada en el escenario por otro tipo/acabado de pared
   * en la misma celda y rotación exacta ({ gx, gz, rotSteps }), enviando la pared
   * anterior al almacén (conservando su nivel) y descontando el costo en dinero ($).
   */
  replacePlacedWallItem(
    existingWallId: MovableObjectId,
    newWallBaseId: ShopItemId,
  ): { ok: boolean; newInstanceId?: ShopItemId } {
    const existingTf = this.placedObjects.get(existingWallId);
    if (!existingTf) return { ok: false };

    const targetBase = getBaseMovableId(newWallBaseId) as ShopItemId;
    const cfg = SHOP_ITEMS_CATALOG.find((it) => it.id === targetBase);
    if (!cfg || cfg.category !== 'wall') return { ok: false };

    if (this.level < cfg.requiredLevel) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} para instalar ${cfg.name}`);
      return { ok: false };
    }

    const allInstances = getShopItemAllInstanceIds(targetBase);
    // 1) Si ya hay una unidad guardada en almacén de este tipo de pared, usarla sin costo adicional
    const storedCandidate = this.storedShopItems.find(
      (cand) => getBaseMovableId(cand) === targetBase && !this.placedObjects.has(cand),
    );

    let chosenInstanceId: ShopItemId | undefined = storedCandidate;
    if (!chosenInstanceId) {
      const unownedCandidate = allInstances.find(
        (cand) =>
          !this.ownedShopItems.has(cand) &&
          !this.placedObjects.has(cand) &&
          !this.storedShopItems.includes(cand),
      );
      if (!unownedCandidate) {
        this.setNotice(`Límite máximo alcanzado para ${cfg.name}`);
        return { ok: false };
      }
      if (this.money < cfg.costMoney) {
        this.setNotice(`Dinero insuficiente: requiere $${cfg.costMoney}`);
        return { ok: false };
      }
      this.money -= cfg.costMoney;
      this.ownedShopItems.add(unownedCandidate);
      chosenInstanceId = unownedCandidate;
    } else {
      this.storedShopItems = this.storedShopItems.filter((id) => id !== chosenInstanceId);
    }

    const targetTransform: PlacedItemTransform = {
      gx: existingTf.gx,
      gz: existingTf.gz,
      rotSteps: existingTf.rotSteps,
    };

    // Guardar la pared anterior en el almacén sin cobrar comisión de almacenaje
    this.placedObjects.delete(existingWallId);
    if (isShopItemId(existingWallId)) {
      this.ownedShopItems.add(existingWallId);
      if (!this.storedShopItems.includes(existingWallId)) {
        this.storedShopItems.push(existingWallId);
      }
    }

    this.placedObjects.set(chosenInstanceId, {
      ...targetTransform,
      itemId: chosenInstanceId,
      instanceId: chosenInstanceId,
      parentTableId: null,
      surfaceY: 0,
    });

    this.recalculateActiveNavigationPaths();
    this.placementVersion++;
    this.sanitizeStorageConsistency();
    this.setNotice(`¡Pared reemplazada por ${cfg.name}!`);
    return { ok: true, newInstanceId: chosenInstanceId };
  }

  storeMovableObject(objectId: MovableObjectId): boolean {
    if (!this.placedObjects.has(objectId)) return false;

    const fee = STORE_ITEM_FEE_USD;
    if (fee > 0 && this.money < fee) {
      this.setNotice(`Guardar requiere $${fee}`);
      return false;
    }

    if (fee > 0) this.money -= fee;

    // Retirar inmediatamente del escenario 3D y liberar sus celdas
    this.placedObjects.delete(objectId);

    // Si tenía objetos de sobremesa encima, desacoplarlos limpiamente al nivel del suelo
    for (const [, tf] of this.placedObjects.entries()) {
      if (tf.parentTableId === objectId) {
        tf.parentTableId = null;
        tf.surfaceY = 0;
      }
    }

    this.tableDirtMap.delete(objectId);

    // Si algún cliente tenía asignada esta mesa, liberar su referencia
    for (const c of this.customers) {
      if (c.seatedTableId === objectId) {
        c.seatedTableId = null;
      }
    }

    if (isShopItemId(objectId)) {
      this.ownedShopItems.add(objectId);
      if (!this.storedShopItems.includes(objectId)) {
        this.storedShopItems.push(objectId);
      }
    } else if (!this.storedMovableObjects.includes(objectId)) {
      this.storedMovableObjects.push(objectId);
    }

    this.recalculateActiveNavigationPaths();
    this.placementVersion++;

    const city = this.currentCountryCode;
    const itemLv = this.cityItemLevels[city]?.[objectId] ?? 1;
    const baseId = getBaseMovableId(objectId);
    const allStoredIds: MovableObjectId[] = [
      ...this.storedShopItems,
      ...this.storedMovableObjects,
    ];
    const sameTypeAndLevelCount = allStoredIds.filter(
      (id) =>
        getBaseMovableId(id) === baseId &&
        (this.cityItemLevels[city]?.[id] ?? 1) === itemLv,
    ).length;

    this.setNotice(
      `¡Enviado al Almacén! (Nv.${itemLv} · x${sameTypeAndLevelCount} en Almacén)`,
    );
    return true;
  }

  storeAllPlacedObjectsToWarehouse(): number {
    const placedIds = Array.from(this.placedObjects.keys());
    let count = 0;
    for (const id of placedIds) {
      if (this.storeMovableObject(id)) {
        count++;
      }
    }
    this.sanitizeStorageConsistency();
    if (count > 0) {
      this.setNotice(
        this.currentCountryCode === 'en'
          ? `Successfully stored ${count} items in Warehouse!`
          : `¡${count} objetos guardados en el Almacén con éxito!`,
      );
    } else {
      this.setNotice(
        this.currentCountryCode === 'en'
          ? 'No placed items to store.'
          : 'No hay objetos colocados para guardar en el Almacén.',
      );
    }
    return count;
  }

  placeStoredMovableObject(objectId: MovableObjectId): boolean {
    const inShop = this.storedShopItems.includes(objectId as ShopItemId);
    const inCore = this.storedMovableObjects.includes(objectId);
    if (!inShop && !inCore) return false;

    const availableTf = this.findAvailablePlacementForObject(objectId);
    if (!availableTf) {
      this.setNotice('No hay espacio libre disponible para colocar este objeto');
      return false;
    }

    // Retirar de almacén (todas las ocurrencias)
    this.storedShopItems = this.storedShopItems.filter((id) => id !== objectId);
    this.storedMovableObjects = this.storedMovableObjects.filter((id) => id !== objectId);

    if (!this.setMovableObjectPlacement(objectId, availableTf)) {
      if (isShopItemId(objectId)) {
        if (!this.storedShopItems.includes(objectId)) {
          this.storedShopItems.push(objectId);
        }
      } else {
        if (!this.storedMovableObjects.includes(objectId)) {
          this.storedMovableObjects.push(objectId);
        }
      }
      return false;
    }

    this.sanitizeStorageConsistency();
    const city = this.currentCountryCode;
    const itemLv = this.cityItemLevels[city]?.[objectId] ?? 1;
    this.setNotice(`¡Objeto (Nv.${itemLv}) colocado desde el Almacén!`);
    return true;
  }

  upgradeMovableObject(objectId: MovableObjectId): boolean {
    const city = this.currentCountryCode;
    if (!this.cityItemLevels[city]) this.cityItemLevels[city] = {};
    const curLv = this.cityItemLevels[city][objectId] ?? 1;
    if (curLv >= MAX_MOVABLE_ITEM_LEVEL) return false;

    const cost = getMovableItemUpgradeCost(objectId, curLv);
    if (!cost || this.money < cost) {
      this.setNotice(`Requiere $${cost ?? 0} para subir al Nv.${curLv + 1}`);
      return false;
    }

    this.money -= cost;
    this.cityItemLevels[city][objectId] = curLv + 1;
    this.setNotice(`¡Objeto mejorado a Nivel ${curLv + 1}!`);
    return true;
  }

  // ==========================================
  // PRESETS DE DISEÑO (SLOTS 1-3)
  // ==========================================

  saveFurnitureLayoutPreset(slotId: LayoutPresetSlotId): boolean {
    const placed: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placed[id] = { ...tf };
    }

    this.layoutPresets[slotId] = {
      slotId,
      savedAt: Date.now(),
      placedObjects: JSON.parse(JSON.stringify(placed)),
      storedShopItems: [...this.storedShopItems],
      storedMovableObjects: [...this.storedMovableObjects],
      wallColorId: this.wallColorId,
      floorStyleId: this.floorStyleId,
      awningStyleId: this.awningStyleId,
    };
    this.activeLayoutPreset = slotId;
    this.setNotice(`Diseño #${slotId} guardado con éxito.`);
    return true;
  }

  applyFurnitureLayoutPreset(slotId: LayoutPresetSlotId): boolean {
    const preset = this.layoutPresets[slotId];
    if (!preset) return false;

    const cloned = JSON.parse(JSON.stringify(preset)) as FurnitureLayoutPreset;
    this.placedObjects.clear();
    for (const [id, tf] of Object.entries(cloned.placedObjects)) {
      if (tf) {
        this.placedObjects.set(id as MovableObjectId, tf);
      }
    }
    this.storedShopItems = [...(cloned.storedShopItems ?? [])];
    this.storedMovableObjects = [...(cloned.storedMovableObjects ?? [])];
    if (cloned.wallColorId) {
      this.wallColorId = cloned.wallColorId;
    }
    if (cloned.floorStyleId) {
      this.floorStyleId = cloned.floorStyleId;
    }
    if (cloned.awningStyleId && this.unlockedAwningStyles.has(cloned.awningStyleId)) {
      this.awningStyleId = cloned.awningStyleId;
    }

    this.activeLayoutPreset = slotId;
    this.syncUnlockedCoreObjects();
    this.sanitizeStorageConsistency();
    this.recalculateActiveNavigationPaths();
    this.placementVersion++;
    this.setNotice(`Diseño #${slotId} restaurado.`);
    return true;
  }

  // ==========================================
  // EXPANSIONES, PATIOS, PAREDES & CIUDADES
  // ==========================================

  buyExpansion(): boolean {
    if (this.expansionLevel >= MAX_EXPANSION_LEVEL) return false;
    const stage = EXPANSION_STAGES[this.expansionLevel];
    if (!stage || this.money < stage.costMoney) {
      this.setNotice(`Requiere $${stage?.costMoney ?? 0} para ampliar el local`);
      return false;
    }
    this.money -= stage.costMoney;
    this.expansionLevel++;
    this.syncUnlockedCoreObjects();
    this.recalculateActiveNavigationPaths();
    this.placementVersion++;
    const curMetrics = getBakeryExpansionMetrics(this.expansionLevel);
    const cols = curMetrics.maxGx - curMetrics.minGx + 1;
    const rows = curMetrics.maxGz - curMetrics.minGz + 1;
    this.setNotice(
      `¡Local ampliado a Etapa ${this.expansionLevel}/${MAX_EXPANSION_LEVEL}! Salón de ${cols}×${rows} celdas.`,
    );
    return true;
  }

  buyPatio(side: PatioSide): boolean {
    if (side === 'left' && this.patioLeftUnlocked) return false;
    if (side === 'right' && this.patioRightUnlocked) return false;
    const cost = PATIO_COSTS[side];
    if (this.money < cost) {
      this.setNotice(`Requiere $${cost} para desbloquear terraza`);
      return false;
    }
    this.money -= cost;
    if (side === 'left') this.patioLeftUnlocked = true;
    if (side === 'right') this.patioRightUnlocked = true;
    this.setNotice(`¡Terraza ${side === 'left' ? 'izquierda' : 'derecha'} abierta!`);
    return true;
  }

  buyParking(): boolean {
    if (this.parkingUnlocked) return false;
    if (this.money < PARKING_COST) {
      this.setNotice(`Requiere $${PARKING_COST} para zona de reparto`);
      return false;
    }
    this.money -= PARKING_COST;
    this.parkingUnlocked = true;
    this.setNotice('¡Zona de reparto y parking habilitada!');
    return true;
  }

  selectOrBuyWallColor(colorId: WallColorId): boolean {
    const cfg = WALL_COLORS_CATALOG.find((c) => c.id === colorId);
    if (!cfg) return false;
    if (this.unlockedWallColors.has(colorId)) {
      this.wallColorId = colorId;
      return true;
    }
    if (this.money < cfg.costMoney) {
      this.setNotice(`Requiere $${cfg.costMoney} para esta pintura`);
      return false;
    }
    this.money -= cfg.costMoney;
    this.unlockedWallColors.add(colorId);
    this.wallColorId = colorId;
    this.setNotice(`¡Paredes pintadas en ${cfg.nameEs}!`);
    return true;
  }

  selectOrBuyFloorStyle(styleId: FloorStyleId): boolean {
    const cfg = FLOOR_STYLES_CATALOG.find((f) => f.id === styleId);
    if (!cfg) return false;
    if (this.unlockedFloorStyles.has(styleId)) {
      this.floorStyleId = styleId;
      this.setNoticeSpec('floor_style_applied', { styleId });
      return true;
    }
    if (this.money < cfg.costMoney) {
      this.setNoticeSpec('floor_style_no_money', { styleId, cost: cfg.costMoney });
      return false;
    }
    this.money -= cfg.costMoney;
    this.unlockedFloorStyles.add(styleId);
    this.floorStyleId = styleId;
    this.setNoticeSpec('floor_style_bought', { styleId });
    return true;
  }

  selectOrBuyAwningStyle(styleId: AwningStyleId): boolean {
    const cfg = AWNING_STYLES_CATALOG.find((a) => a.id === styleId);
    if (!cfg) return false;
    if (this.unlockedAwningStyles.has(styleId)) {
      this.awningStyleId = styleId;
      this.setNotice(`Toldo y letrero "${cfg.nameEs}" aplicado a esta sucursal.`);
      return true;
    }
    if (this.money < cfg.costMoney) {
      this.setNotice(`Requiere $${cfg.costMoney} para el estilo "${cfg.nameEs}".`);
      return false;
    }
    this.money -= cfg.costMoney;
    this.unlockedAwningStyles.add(styleId);
    this.awningStyleId = styleId;
    this.setNotice(`¡Toldo y letrero "${cfg.nameEs}" desbloqueado!`);
    return true;
  }

  selectOrBuyChefOutfit(
    outfitId: ChefOutfitId,
    rankTier: BakeryRankTier = 'masa_madre',
    peakRankTier?: BakeryRankTier,
  ): boolean {
    const cfg = CHEF_OUTFITS_CATALOG.find((o) => o.id === outfitId);
    if (!cfg) return false;
    if (this.unlockedChefOutfits.has(outfitId)) {
      this.chefOutfitId = outfitId;
      this.setNotice(`Atuendo "${cfg.nameEs}" equipado en tu Chef 3D.`);
      return true;
    }
    if (cfg.vipExclusive) {
      this.setNotice(`"${cfg.nameEs}" es exclusivo de la Boutique VIP.`);
      return false;
    }
    if (
      !meetsStyleUnlockRequirement({
        level: this.level,
        requiredLevel: cfg.requiredLevel,
        rankTier,
        peakRankTier,
        requiredRankTier: cfg.requiredRankTier,
      })
    ) {
      this.setNotice(`Desbloquea primero: ${cfg.unlockHintEs}.`);
      return false;
    }
    if (cfg.costMoney > 0 && this.money < cfg.costMoney) {
      this.setNotice(`Requiere $${cfg.costMoney} para el atuendo "${cfg.nameEs}".`);
      return false;
    }
    if (cfg.costMoney > 0) {
      this.money -= cfg.costMoney;
    }
    this.unlockedChefOutfits.add(outfitId);
    this.chefOutfitId = outfitId;
    this.setNotice(`¡Atuendo "${cfg.nameEs}" desbloqueado y equipado!`);
    return true;
  }

  syncVipUnlockedChefOutfits(outfitIds: ChefOutfitId[]): void {
    for (const id of outfitIds) {
      if (isValidChefOutfitId(id)) {
        this.unlockedChefOutfits.add(id);
      }
    }
  }

  unlockAndEquipVipChefOutfit(outfitId: ChefOutfitId): boolean {
    const cfg = CHEF_OUTFITS_CATALOG.find((o) => o.id === outfitId);
    if (!cfg) return false;
    this.unlockedChefOutfits.add(outfitId);
    this.chefOutfitId = outfitId;
    this.setNotice(`¡Skin VIP "${cfg.nameEs}" equipada en tu Chef 3D!`);
    return true;
  }

  selectOrBuyFacadeSignStyle(
    styleId: FacadeSignStyleId,
    rankTier: BakeryRankTier = 'masa_madre',
    peakRankTier?: BakeryRankTier,
  ): boolean {
    const cfg = FACADE_SIGN_STYLES_CATALOG.find((s) => s.id === styleId);
    if (!cfg) return false;
    if (this.unlockedFacadeSignStyles.has(styleId)) {
      this.facadeSignStyleId = styleId;
      this.setNotice(`Letrero luminoso "${cfg.nameEs}" aplicado a tu fachada.`);
      return true;
    }
    if (
      !meetsStyleUnlockRequirement({
        level: this.level,
        requiredLevel: cfg.requiredLevel,
        rankTier,
        peakRankTier,
        requiredRankTier: cfg.requiredRankTier,
      })
    ) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} o subir de liga para "${cfg.nameEs}".`);
      return false;
    }
    if (cfg.costMoney > 0 && this.money < cfg.costMoney) {
      this.setNotice(`Requiere $${cfg.costMoney} para el letrero "${cfg.nameEs}".`);
      return false;
    }
    if (cfg.costMoney > 0) {
      this.money -= cfg.costMoney;
    }
    this.unlockedFacadeSignStyles.add(styleId);
    this.facadeSignStyleId = styleId;
    this.setNotice(`¡Letrero luminoso "${cfg.nameEs}" instalado!`);
    return true;
  }

  selectOrBuyFacadePlanterStyle(
    styleId: FacadePlanterStyleId,
    rankTier: BakeryRankTier = 'masa_madre',
    peakRankTier?: BakeryRankTier,
  ): boolean {
    const cfg = FACADE_PLANTER_STYLES_CATALOG.find((p) => p.id === styleId);
    if (!cfg) return false;
    if (this.unlockedFacadePlanterStyles.has(styleId)) {
      this.facadePlanterStyleId = styleId;
      this.setNotice(`Macetas de entrada "${cfg.nameEs}" aplicadas.`);
      return true;
    }
    if (
      !meetsStyleUnlockRequirement({
        level: this.level,
        requiredLevel: cfg.requiredLevel,
        rankTier,
        peakRankTier,
        requiredRankTier: cfg.requiredRankTier,
      })
    ) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} o subir de liga para "${cfg.nameEs}".`);
      return false;
    }
    if (cfg.costMoney > 0 && this.money < cfg.costMoney) {
      this.setNotice(`Requiere $${cfg.costMoney} para "${cfg.nameEs}".`);
      return false;
    }
    if (cfg.costMoney > 0) {
      this.money -= cfg.costMoney;
    }
    this.unlockedFacadePlanterStyles.add(styleId);
    this.facadePlanterStyleId = styleId;
    this.setNotice(`¡Decoración exterior "${cfg.nameEs}" instalada!`);
    return true;
  }

  claimFriendGiftReward(coins: number, flourKgBonus: number, senderBakeryName: string): void {
    const safeCoins = Math.max(0, Math.min(2000, Math.floor(coins)));
    const safeFlour = Math.max(0, Math.min(30, Math.floor(flourKgBonus)));
    if (safeCoins > 0) {
      this.money += safeCoins;
      this.economy.totalRevenue += safeCoins;
    }
    if (safeFlour > 0) {
      this.flourKg = Math.min(this.maxFlourKg + safeFlour, this.flourKg + safeFlour);
    }
    const rewardText =
      safeFlour > 0
        ? `+$${safeCoins} y +${safeFlour} kg de harina especial`
        : `+$${safeCoins}`;
    this.setNotice(`Regalo de ${senderBakeryName} reclamado: ${rewardText}.`);
  }

  getDirtyTableIds(): MovableObjectId[] {
    const dirty: MovableObjectId[] = [];
    for (const [tid, level] of this.tableDirtMap.entries()) {
      if (!this.placedObjects.has(tid)) {
        this.tableDirtMap.delete(tid);
        continue;
      }
      if (level >= 0.35) {
        dirty.push(tid);
      }
    }
    return dirty;
  }

  getEffectiveCleanliness(): number {
    const dirtyCount = this.getDirtyTableIds().length;
    const raw = this.cleanliness - dirtyCount * 7;
    return Math.round(Math.max(0, Math.min(100, raw)));
  }

  getHygieneSummary(): HygieneSummary {
    const dirtyTableIds = this.getDirtyTableIds();
    return {
      effectiveCleanliness: this.getEffectiveCleanliness(),
      floorCleanliness: Math.round(Math.max(0, Math.min(100, this.cleanliness))),
      dirtyTableIds,
      dirtyTablesCount: dirtyTableIds.length,
      inspectionStatus: this.hygieneInspectionStatus,
      inspectionRemainingSec: Math.max(0, Math.ceil(this.hygieneInspectionTimer)),
      inspectionFine: this.hygieneInspectionFine,
      inspectionNonce: this.hygieneInspectionNonce,
      inspectionsPassed: this.hygieneInspectionsPassed,
      inspectionsFailed: this.hygieneInspectionsFailed,
    };
  }

  private dirtySalonTable(tableId: MovableObjectId, amount = 0.65): void {
    if (!this.placedObjects.has(tableId)) return;
    const careLv = this.upgrades.sanitationCare ?? 0;
    const careMult = Math.max(0.35, 1 - careLv * 0.11);
    const prev = this.tableDirtMap.get(tableId) ?? 0;
    this.tableDirtMap.set(tableId, Math.min(1, prev + amount * careMult));
  }

  getCleanlinessDecayPerSec(): number {
    if (!this.isOpen && this.customers.length === 0) return 0;
    const baseRate = 0.14 + this.customers.length * 0.065 + this.activeBatches.length * 0.04;
    const careLv = this.upgrades.sanitationCare ?? 0;
    const careMult = Math.max(0.25, 1 - careLv * 0.128);
    return Math.round(baseRate * careMult * 100) / 100;
  }

  cleanBakery(targetTableId?: MovableObjectId): { cleanedAmount: number; xpEarned: number } {
    if (targetTableId && this.tableDirtMap.has(targetTableId)) {
      this.tableDirtMap.delete(targetTableId);
      const tf = this.placedObjects.get(targetTableId);
      const center = tf ? getObjectWorldCenter(targetTableId, tf) : { x: 0, z: 0.4 };
      const prevClean = this.cleanliness;
      this.cleanliness = Math.min(100, this.cleanliness + 14);
      this.staffEnergy = Math.min(100, this.staffEnergy + 5);
      this.addXp(1);
      this.pendingEvents.push({
        id: `clean_tbl_${Date.now()}`,
        type: 'clean_sparkle',
        x: center.x,
        y: getTableSurfaceHeight(targetTableId) + 0.35,
        z: center.z,
        amount: 14,
        label: '✨ Mesa limpia (+1 XP)',
      });
      this.setNoticeSpec('table_cleaned');
      return {
        cleanedAmount: Math.max(10, Math.round(this.cleanliness - prevClean)),
        xpEarned: 1,
      };
    }

    const dirtyCount = this.getDirtyTableIds().length;
    const missing = Math.max(0, 100 - this.cleanliness);
    if (missing < 1 && dirtyCount === 0) {
      return { cleanedAmount: 0, xpEarned: 0 };
    }
    this.cleanliness = 100;
    this.tableDirtMap.clear();
    this.staffEnergy = Math.min(100, this.staffEnergy + 18);
    const totalCleanGain = Math.round(missing + dirtyCount * 8);
    const xpEarned = totalCleanGain >= 35 ? 4 : 2;
    this.addXp(xpEarned);
    if (totalCleanGain >= 40) {
      this.popularity = Math.min(100, this.popularity + 1);
    }
    this.pendingEvents.push({
      id: `clean_${Date.now()}`,
      type: 'clean_sparkle',
      x: 0,
      y: 1.35,
      z: 0.4,
      amount: totalCleanGain,
      label: `✨ Local impecable (+${xpEarned} XP)`,
    });
    this.setNoticeSpec('bakery_cleaned', { xp: xpEarned });
    return { cleanedAmount: totalCleanGain, xpEarned };
  }

  private hasSavedBranchProgress(saved?: CityPlacementSaveState | null): boolean {
    return Boolean(
      saved &&
        (saved.hasBranchProgress === true ||
          (typeof saved.level === 'number' && Number.isFinite(saved.level))),
    );
  }

  getEffectiveWorldUnlockLevel(): number {
    let maxLv = Math.max(1, Math.floor(this.level));
    for (const entry of Object.values(this.cityLayouts)) {
      if (entry && typeof entry.level === 'number' && Number.isFinite(entry.level)) {
        maxLv = Math.max(maxLv, Math.floor(entry.level));
      }
    }
    if (this.conqueredCountries.length > 0) {
      maxLv = Math.max(maxLv, MAX_CITY_LEVEL);
    }
    return maxLv;
  }

  getUnlockedCountryCodes(): string[] {
    const unlocked = new Set<string>(
      getUnlockedCitiesForLevel(this.getEffectiveWorldUnlockLevel()).map((c) => c.code),
    );
    unlocked.add(this.currentCountryCode);
    for (const code of this.visitedCountries) {
      if (code) unlocked.add(code.toLowerCase());
    }
    for (const code of this.conqueredCountries) {
      if (code) unlocked.add(code.toLowerCase());
    }
    for (const [code, entry] of Object.entries(this.cityLayouts)) {
      if (code && this.hasSavedBranchProgress(entry)) {
        unlocked.add(code.toLowerCase());
      }
    }
    return WORLD_CITIES.filter((c) => unlocked.has(c.code)).map((c) => c.code);
  }

  isCityAccessible(countryCode: string): boolean {
    const targetCode = String(countryCode || '').toLowerCase();
    const target = WORLD_CITIES.find((c) => c.code === targetCode);
    if (!target) return false;
    return this.getUnlockedCountryCodes().includes(targetCode);
  }

  private buildCityProgressSummary(): Record<string, CityBranchSummary> {
    const summary: Record<string, CityBranchSummary> = {};
    const conqueredSet = new Set(this.conqueredCountries.map((c) => c.toLowerCase()));
    for (const [rawCode, entry] of Object.entries(this.cityLayouts)) {
      if (!rawCode || !entry) continue;
      const code = rawCode.toLowerCase();
      const hasProg = this.hasSavedBranchProgress(entry);
      if (!hasProg) continue;
      const lv = Math.max(1, Math.floor(entry.level ?? 1));
      const xp = Math.max(0, Math.floor(entry.xp ?? 0));
      const money = Math.max(0, Math.round((entry.money ?? 0) * 100) / 100);
      const mastered = Boolean(entry.cityMastered || (lv >= MAX_CITY_LEVEL && conqueredSet.has(code)));
      const staffCount = Array.isArray(entry.hiredStaff)
        ? entry.hiredStaff.length
        : 0;
      const zonesCount =
        (Array.isArray(entry.unlockedFloorZones) ? entry.unlockedFloorZones.length : 0) +
        (entry.patioLeftUnlocked ? 1 : 0) +
        (entry.patioRightUnlocked ? 1 : 0) +
        (entry.parkingUnlocked ? 1 : 0);
      const placedCount =
        entry.placedObjects && typeof entry.placedObjects === 'object'
          ? Object.keys(entry.placedObjects).length
          : 0;
      const expansionLevel = Math.max(0, Math.floor(entry.expansionLevel ?? 0));
      summary[code] = {
        level: lv,
        xp,
        money,
        mastered,
        hasSavedProgress: true,
        staffCount,
        zonesCount,
        placedCount,
        expansionLevel,
      };
    }
    const activeCode = this.currentCountryCode.toLowerCase();
    const activeStaffCount = this.hiredStaff.length;
    const activeZonesCount =
      this.unlockedFloorZones.size +
      (this.patioLeftUnlocked ? 1 : 0) +
      (this.patioRightUnlocked ? 1 : 0) +
      (this.parkingUnlocked ? 1 : 0);
    summary[activeCode] = {
      level: Math.max(1, Math.floor(this.level)),
      xp: Math.max(0, Math.floor(this.xp)),
      money: Math.max(0, Math.round(this.money * 100) / 100),
      mastered: Boolean(this.cityMastered || (this.level >= MAX_CITY_LEVEL && conqueredSet.has(activeCode))),
      hasSavedProgress: true,
      staffCount: activeStaffCount,
      zonesCount: activeZonesCount,
      placedCount: this.placedObjects.size,
      expansionLevel: Math.max(0, Math.floor(this.expansionLevel)),
    };
    return summary;
  }

  private resetBranchTransientEntities(): void {
    this.activeBatches = [];
    this.customers = [];
    this.deliveryRiders = [];
    this.pendingEvents = [];
    this.activeThief = null;
    this.lastCustomerReview = null;
    this.coffeeBarAutoTimer = 0;
    this.festiveStreakRemaining = 0;
    this.perfectBakeOpportunity = null;
    this.activeVipCritic = null;
    this.pendingVipChest = null;
    this.activeExportOrder = null;
    this.exportOrderSpawnTimer = 10;
    this.dayGrossSales = 0;
    this.dayBakerySales = 0;
    this.dayCafeSales = 0;
    this.dayVendingSales = 0;
    this.vendingSaleTimer = 14;
    this.dayStaffWages = 0;
    this.dayTheftLosses = 0;
    this.dayIngredientCosts = 0;
    this.dayUnitsSold = 0;
    this.dayTipsEarned = 0;
    this.dayThievesFoiled = 0;
    this.daySecurityBonus = 0;
    this.dayWasteUnits = 0;
    this.dayWasteCost = 0;
    this.dayClearanceRescuedUnits = 0;
    this.activeClearanceProductIds.clear();
    this.productWasteStats = {};
    this.wasteNoticeCooldown = 0;
    this.productStockAgeSec = {};
    this.nightHadTheftLoss = false;
    this.navCacheVersion = -1;
    this.navOccupiedCells.clear();
    this.navObstacleBoxes.length = 0;
    this.tableDirtMap.clear();
    this.hygieneInspectionStatus = 'none';
    this.hygieneInspectionTimer = 0;
    this.hygieneInspectionCooldown = 95;
    this.hygieneInspectionFine = 0;
    this.tableTrafficDirtTimer = 0;
  }

  private initFreshCityBranch(targetCountryCode: string): void {
    const city = targetCountryCode.toLowerCase();
    const legacySaved = this.cityLayouts[city];
    const wasConquered = this.conqueredCountries.includes(city);

    this.resetBranchTransientEntities();

    // Si existía un guardado legado de una ciudad ya conquistada (sin campos de sucursal), preservar su rango conquistado
    this.level = wasConquered ? MAX_CITY_LEVEL : 1;
    this.xp = wasConquered ? getXpRequiredForLevel(MAX_CITY_LEVEL) : 0;
    this.cityMastered = wasConquered;
    this.money = 250;
    this.flourKg = 25;
    this.maxFlourKg = 60;
    this.popularity = 65;
    this.bakeryRating = 3.2;
    this.isOpen = true;
    this.cleanliness = 100;
    this.expansionLevel = legacySaved?.expansionLevel ?? 0;
    this.patioLeftUnlocked = legacySaved?.patioLeftUnlocked ?? false;
    this.patioRightUnlocked = legacySaved?.patioRightUnlocked ?? false;
    this.parkingUnlocked = legacySaved?.parkingUnlocked ?? false;
    this.unlockedFloorZones = new Set<BakeryFloorZoneId>(
      Array.isArray(legacySaved?.unlockedFloorZones) ? legacySaved.unlockedFloorZones : [],
    );
    this.cashPiles = [];

    this.upgrades = {
      ovenSpeed: 0,
      displayCapacity: 0,
      bakerAssistant: 0,
      cashierBot: 0,
      autoRestock: 0,
      tartaRecipe: 0,
      cafeSeating: 0,
      sanitationCare: 0,
    };
    this.hiredStaff = [];
    this.securityUpgrades = {
      alarm: 0,
      cameras: 0,
      reinforced_locks: 0,
      guard: 0,
    };
    this.thiefSpawnTimer = Math.max(35, 75 - this.conqueredCountries.length * 10);

    this.ownedShopItems = new Set(legacySaved?.ownedShopItems ?? []);
    this.storedShopItems = [...(legacySaved?.storedShopItems ?? [])];
    this.storedMovableObjects = [...(legacySaved?.storedMovableObjects ?? [])];
    this.wallColorId = legacySaved?.wallColorId ?? 'cream_vanilla';
    if (Array.isArray(legacySaved?.unlockedWallColors) && legacySaved.unlockedWallColors.length > 0) {
      this.unlockedWallColors = new Set(['cream_vanilla', ...legacySaved.unlockedWallColors]);
    }
    this.floorStyleId = legacySaved?.floorStyleId ?? 'classic_checker';
    if (Array.isArray(legacySaved?.unlockedFloorStyles) && legacySaved.unlockedFloorStyles.length > 0) {
      this.unlockedFloorStyles = new Set(['classic_checker', ...legacySaved.unlockedFloorStyles]);
    }
    this.awningStyleId = legacySaved?.awningStyleId ?? 'classic_boulangerie';
    if (Array.isArray(legacySaved?.unlockedAwningStyles) && legacySaved.unlockedAwningStyles.length > 0) {
      this.unlockedAwningStyles = new Set(['classic_boulangerie', ...legacySaved.unlockedAwningStyles]);
    }
    this.layoutPresets = JSON.parse(JSON.stringify(legacySaved?.layoutPresets ?? {}));
    this.activeLayoutPreset = legacySaved?.activeLayoutPreset ?? null;

    this.cateringOrder = null;
    this.activeTakeawayOrder = null;
    this.dayNumber = 1;
    this.clockSeconds = 120;
    this.lastClockHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
    this.staffEnergy = 100;
    this.staffLastDayInRed = false;
    this.extendedShiftEnabled = false;
    this.dayExtendedShiftPaid = false;
    this.dayExtendedShiftCost = 0;
    this.serviceStreak = 0;
    this.perfectFreshCharges = 0;
    this.perfectFreshProductId = null;

    if (legacySaved?.placedObjects && Object.keys(legacySaved.placedObjects).length > 0) {
      this.placedObjects.clear();
      for (const [id, tf] of Object.entries(legacySaved.placedObjects)) {
        if (tf) this.placedObjects.set(id as MovableObjectId, { ...tf });
      }
      if (!this.cityItemLevels[city]) this.cityItemLevels[city] = {};
      Object.assign(this.cityItemLevels[city], legacySaved.itemLevels ?? {});
    } else {
      this.initDefaultPlacements();
    }

    this.initDefaultProducts();

    // Desbloquear la receta exclusiva de la nueva ciudad desde el día 1
    const cityRecipeId = getCountryRecipeId(city);
    const cityRecipeCfg = PRODUCTS_CATALOG[cityRecipeId];
    if (this.products[cityRecipeId] && cityRecipeCfg) {
      this.products[cityRecipeId].unlocked = true;
      this.products[cityRecipeId].researched = true;
      this.products[cityRecipeId].stock = cityRecipeCfg.batchSize;
    }

    this.equipmentWear = { ovens: 0, coffeeBar: 0, displays: 0, register: 0 };
    this.reputationMetrics = createDefaultReputationMetrics();
    this.localContracts = {
      offers: [],
      activeContract: null,
      loyaltyStreak: 0,
      completedToday: 0,
      totalCompleted: 0,
      missedTotal: 0,
      lastOfferDay: 1,
    };

    this.dailySpecialBoard = {
      productIds: [cityRecipeId],
      promoMode: 'discount_15',
      updatedAtDay: 1,
      attractedCountToday: 0,
      clearedStockCountToday: 0,
    };
    this.cityRegularNeighbors[city] = normalizeRegularNeighborsList(
      legacySaved?.regularNeighbors,
      city,
    );
    this.activeClearanceProductIds.clear();
    this.productWasteStats = {};
    this.dayClearanceRescuedUnits = 0;

    this.ensureStarterArtisanEquipment();
    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.initDailyMissionsForDay(1);
    this.initShiftMiniGoalsForDay(1);
    this.refreshLocalContractOffers(true);
    this.updateDailyFeaturedProduct();
    this.sanitizeStorageConsistency();
    this.placementVersion++;
  }

  travelToCity(countryCode: string): boolean {
    const targetCode = String(countryCode || '').toLowerCase();
    const target = WORLD_CITIES.find((c) => c.code === targetCode);
    if (!target || targetCode === this.currentCountryCode) return false;
    if (!this.isCityAccessible(targetCode)) return false;

    // 1. Guardar estado completo de la ciudad saliente ANTES de cambiar
    this.saveCurrentCityState();

    // 2. Cambiar ciudad activa y registrar visita
    this.currentCountryCode = targetCode;
    if (!this.visitedCountries.includes(targetCode)) {
      this.visitedCountries.push(targetCode);
    }
    if (!this.seenUnlockedCountries.includes(targetCode)) {
      this.seenUnlockedCountries.push(targetCode);
    }

    // 3. Cargar progreso guardado de la ciudad destino (o inicializar sucursal nueva si nunca se visitó)
    const restoredExisting = this.loadCurrentCityState();

    // 4. Asegurar que la receta típica del destino esté desbloqueada y guardar el estado activo
    const recId = getCountryRecipeId(targetCode);
    if (this.products[recId]) {
      this.products[recId].unlocked = true;
      this.products[recId].researched = true;
    }
    this.saveCurrentCityState();
    this.cityTransitionNonce++;

    if (restoredExisting) {
      this.setNotice(
        `¡De vuelta en ${target.cityEs}, ${target.countryEs}! Sucursal Nivel ${this.level} restaurada.`,
      );
    } else {
      this.setNotice(`¡Bienvenido a ${target.cityEs}, ${target.countryEs}!`);
    }
    return true;
  }

  /**
   * Mudanza opcional a otra ciudad tras conquistar el Nivel 6.
   * Guarda antes el progreso completo de la ciudad actual.
   * Si la ciudad destino ya tiene progreso guardado, lo restaura intacto (sin reiniciar a Nivel 1);
   * si es una sucursal nueva, la inicia limpia (Nivel 1, capital inicial $250) conservando
   * permanentemente ciudades conquistadas, álbum VIP, Billetes Dorados, logros y bono de prestigio.
   */
  relocateToNewCity(targetCountryCode: string): WorldTravelSummary | null {
    if (!this.canRelocateCity()) return null;
    const targetCode = String(targetCountryCode || '').toLowerCase();
    if (targetCode === this.currentCountryCode) return null;
    const target = WORLD_CITIES.find((c) => c.code === targetCode);
    if (!target) return null;

    const fromCode = this.currentCountryCode;

    // 1. Guardar el estado completo e independiente de la ciudad actual antes de salir
    this.saveCurrentCityState();

    // 2. Cambiar a la ciudad destino
    this.currentCountryCode = targetCode;
    if (!this.visitedCountries.includes(targetCode)) {
      this.visitedCountries.push(targetCode);
    }
    if (!this.seenUnlockedCountries.includes(targetCode)) {
      this.seenUnlockedCountries.push(targetCode);
    }

    // 3. Cargar progreso guardado si ya existía, o iniciar nueva sucursal limpia solo si es nueva
    const restoredExisting = this.loadCurrentCityState();
    this.saveCurrentCityState();
    this.cityTransitionNonce++;

    const bonusPct = this.getPrestigeBonusPct();
    if (restoredExisting) {
      this.setNotice(
        `¡De vuelta en tu sucursal de ${target.cityEs} (Nivel ${this.level})! Bono prestigio +${bonusPct}%.`,
      );
    } else {
      this.setNotice(
        `¡Nueva sucursal en ${target.cityEs}! Bono prestigio +${bonusPct}% en propinas y XP.`,
      );
    }

    return {
      fromCountryCode: fromCode,
      toCountryCode: targetCode,
      newLevel: this.level,
      rewardMoney: restoredExisting ? 0 : 250,
      rewardTickets: 0,
      conqueredCount: this.conqueredCountries.length,
      unlockedNames: [
        target.specialtyEs,
        `Bono prestigio +${bonusPct}% propinas y XP`,
      ],
      unlockedNamesEn: [
        target.specialtyEn,
        `Prestige bonus +${bonusPct}% tips & XP`,
      ],
    };
  }

  private saveCurrentCityState(): void {
    const city = (this.currentCountryCode || STARTING_COUNTRY_CODE).toLowerCase();
    const placed: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placed[id] = { ...tf };
    }

    this.cityLayouts[city] = {
      cityCode: city,
      savedAt: Date.now(),
      hasBranchProgress: true,
      level: Math.max(1, Math.floor(this.level)),
      xp: Math.max(0, Math.floor(this.xp)),
      cityMastered: Boolean(this.cityMastered),
      money: Math.max(0, Math.round(this.money * 100) / 100),
      flourKg: clampStockValue(this.flourKg, this.maxFlourKg),
      maxFlourKg: Math.max(20, Math.round(this.maxFlourKg)),
      popularity: Math.round(Math.max(0, Math.min(100, this.popularity))),
      bakeryRating: Math.round(Math.max(1, Math.min(5, this.bakeryRating)) * 100) / 100,
      cleanliness: Math.round(Math.max(0, Math.min(100, this.cleanliness))),
      isOpen: this.isOpen,
      upgrades: { ...this.upgrades },
      hiredStaff: JSON.parse(JSON.stringify(this.hiredStaff)),
      securityUpgrades: { ...this.securityUpgrades },
      products: JSON.parse(JSON.stringify(this.products)),
      dayNumber: Math.max(1, Math.floor(this.dayNumber)),
      clockSeconds: this.clockSeconds,
      dailyFeaturedProductId: this.dailyFeaturedProductId,
      dailyMissions: JSON.parse(JSON.stringify(this.dailyMissions)),
      sideMissions: JSON.parse(JSON.stringify(this.sideMissions)),
      activeTakeawayOrder: this.activeTakeawayOrder ? { ...this.activeTakeawayOrder } : null,
      cateringOrder: this.cateringOrder
        ? {
            ...this.cateringOrder,
            items: this.cateringOrder.items.map((it) => ({ ...it })),
          }
        : null,
      staffEnergy: Math.round(this.staffEnergy),
      staffLastDayInRed: this.staffLastDayInRed,
      extendedShiftEnabled: this.extendedShiftEnabled,
      dayExtendedShiftPaid: this.dayExtendedShiftPaid,
      dayExtendedShiftCost: this.dayExtendedShiftCost,
      serviceStreak: this.serviceStreak,
      perfectFreshCharges: this.perfectFreshCharges,
      perfectFreshProductId: this.perfectFreshProductId,
      pendingCashPiles: this.cashPiles.map((p) => ({ ...p })),
      placedObjects: JSON.parse(JSON.stringify(placed)),
      storedShopItems: [...this.storedShopItems],
      storedMovableObjects: [...this.storedMovableObjects],
      ownedShopItems: Array.from(this.ownedShopItems),
      itemLevels: { ...(this.cityItemLevels[city] ?? {}) },
      wallColorId: this.wallColorId,
      unlockedWallColors: Array.from(this.unlockedWallColors),
      floorStyleId: this.floorStyleId,
      unlockedFloorStyles: Array.from(this.unlockedFloorStyles),
      awningStyleId: this.awningStyleId,
      unlockedAwningStyles: Array.from(this.unlockedAwningStyles),
      shiftMiniGoals: this.shiftMiniGoals.map((g) => ({ ...g })),
      expansionLevel: this.expansionLevel,
      patioLeftUnlocked: this.patioLeftUnlocked,
      patioRightUnlocked: this.patioRightUnlocked,
      parkingUnlocked: this.parkingUnlocked,
      unlockedFloorZones: Array.from(this.unlockedFloorZones),
      layoutPresets: JSON.parse(JSON.stringify(this.layoutPresets)),
      activeLayoutPreset: this.activeLayoutPreset,
      equipmentWear: { ...this.equipmentWear },
      localContracts: JSON.parse(JSON.stringify(this.localContracts)),
      reputationMetrics: JSON.parse(JSON.stringify(this.reputationMetrics)),
      dailySpecialBoard: {
        ...this.dailySpecialBoard,
        productIds: [...this.dailySpecialBoard.productIds],
      },
      regularNeighbors: JSON.parse(JSON.stringify(this.getCityRegularNeighbors(city))),
      activeClearanceProductIds: Array.from(this.activeClearanceProductIds),
      productWasteStats: JSON.parse(JSON.stringify(this.productWasteStats)),
    };
  }

  private loadCurrentCityState(): boolean {
    const city = (this.currentCountryCode || STARTING_COUNTRY_CODE).toLowerCase();
    const saved = this.cityLayouts[city];

    if (!saved || !this.hasSavedBranchProgress(saved)) {
      this.initFreshCityBranch(city);
      return false;
    }

    this.resetBranchTransientEntities();

    // Restaurar nivel, XP, dinero y estado operativo de esta ciudad de forma independiente
    this.level = Math.max(1, Math.floor(saved.level ?? 1));
    this.xp = Math.max(0, Math.floor(saved.xp ?? 0));
    this.cityMastered =
      typeof saved.cityMastered === 'boolean'
        ? saved.cityMastered
        : this.level >= MAX_CITY_LEVEL && this.conqueredCountries.includes(city);
    if (this.level >= MAX_CITY_LEVEL && this.conqueredCountries.includes(city)) {
      this.cityMastered = true;
    }
    this.money = Math.max(0, Math.round((saved.money ?? 250) * 100) / 100);
    this.maxFlourKg = Math.max(20, Math.round(saved.maxFlourKg ?? 60));
    this.flourKg = clampStockValue(saved.flourKg ?? 25, this.maxFlourKg);
    this.popularity = Math.max(0, Math.min(100, Math.round(saved.popularity ?? 65)));
    this.bakeryRating = Math.max(
      1,
      Math.min(5, Math.round((saved.bakeryRating ?? 3.2) * 100) / 100),
    );
    this.cleanliness = Math.max(0, Math.min(100, Math.round(saved.cleanliness ?? 100)));
    this.isOpen = typeof saved.isOpen === 'boolean' ? saved.isOpen : true;

    // Restaurar mejoras, empleados y seguridad sin fugas desde la ciudad anterior
    this.upgrades = {
      ovenSpeed: 0,
      displayCapacity: 0,
      bakerAssistant: 0,
      cashierBot: 0,
      autoRestock: 0,
      tartaRecipe: 0,
      cafeSeating: 0,
      sanitationCare: 0,
      ...(saved.upgrades && typeof saved.upgrades === 'object' ? saved.upgrades : {}),
    };
    if (Array.isArray(saved.hiredStaff)) {
      const clonedStaff = JSON.parse(JSON.stringify(saved.hiredStaff)) as HiredStaffMember[];
      this.hiredStaff = clonedStaff
        .filter((s) => s && typeof s === 'object' && typeof s.id === 'string')
        .map((s) => {
          const baseLvl = Math.max(1, Math.min(10, Math.floor(Number(s.level) || 1)));
          return {
            ...s,
            level: baseLvl,
            speedLevel: Math.max(1, Math.min(10, Math.floor(Number(s.speedLevel) || baseLvl))),
            capacityLevel: Math.max(
              1,
              Math.min(10, Math.floor(Number(s.capacityLevel) || baseLvl)),
            ),
          };
        });
    } else {
      this.hiredStaff = [];
    }
    this.securityUpgrades = {
      alarm: 0,
      cameras: 0,
      reinforced_locks: 0,
      guard: 0,
      ...(saved.securityUpgrades && typeof saved.securityUpgrades === 'object'
        ? saved.securityUpgrades
        : {}),
    };

    // Restaurar distribución física, mobiliario y zonas desbloqueadas
    this.placedObjects.clear();
    if (saved.placedObjects && Object.keys(saved.placedObjects).length > 0) {
      for (const [id, tf] of Object.entries(saved.placedObjects)) {
        if (tf) this.placedObjects.set(id as MovableObjectId, { ...tf });
      }
    } else {
      this.initDefaultPlacements();
    }
    this.ownedShopItems = new Set(Array.isArray(saved.ownedShopItems) ? saved.ownedShopItems : []);
    this.storedShopItems = [...(saved.storedShopItems ?? [])];
    this.storedMovableObjects = [...(saved.storedMovableObjects ?? [])];
    this.wallColorId = saved.wallColorId ?? 'cream_vanilla';
    if (Array.isArray(saved.unlockedWallColors) && saved.unlockedWallColors.length > 0) {
      this.unlockedWallColors = new Set(['cream_vanilla', ...saved.unlockedWallColors]);
    }
    this.floorStyleId = saved.floorStyleId ?? 'classic_checker';
    if (Array.isArray(saved.unlockedFloorStyles) && saved.unlockedFloorStyles.length > 0) {
      this.unlockedFloorStyles = new Set(['classic_checker', ...saved.unlockedFloorStyles]);
    }
    this.awningStyleId = saved.awningStyleId ?? 'classic_boulangerie';
    if (Array.isArray(saved.unlockedAwningStyles) && saved.unlockedAwningStyles.length > 0) {
      this.unlockedAwningStyles = new Set(['classic_boulangerie', ...saved.unlockedAwningStyles]);
    }
    if (Array.isArray(saved.shiftMiniGoals) && saved.shiftMiniGoals.length > 0) {
      this.shiftMiniGoals = saved.shiftMiniGoals.slice(0, 2).map((g) => ({ ...g }));
    } else {
      this.initShiftMiniGoalsForDay(saved.dayNumber ?? 1);
    }
    this.expansionLevel = Math.max(
      0,
      Math.min(MAX_EXPANSION_LEVEL, Math.floor(saved.expansionLevel ?? 0)),
    );
    this.patioLeftUnlocked = Boolean(saved.patioLeftUnlocked);
    this.patioRightUnlocked = Boolean(saved.patioRightUnlocked);
    this.parkingUnlocked = Boolean(saved.parkingUnlocked);
    this.unlockedFloorZones = new Set<BakeryFloorZoneId>(
      Array.isArray(saved.unlockedFloorZones)
        ? saved.unlockedFloorZones.filter(
            (z): z is BakeryFloorZoneId =>
              z === 'coffee_bar' ||
              z === 'second_oven' ||
              z === 'cold_pastry_case' ||
              z === 'vip_tables_zone',
          )
        : [],
    );
    this.layoutPresets = JSON.parse(JSON.stringify(saved.layoutPresets ?? {}));
    this.activeLayoutPreset = saved.activeLayoutPreset ?? null;
    this.cityItemLevels[city] = { ...(saved.itemLevels ?? {}) };

    // Restaurar día, reloj, energía, rachas, pilas de efectivo y pedidos de esta ciudad
    this.dayNumber = Math.max(1, Math.floor(saved.dayNumber ?? 1));
    this.economy.dayNumber = this.dayNumber;
    this.clockSeconds =
      typeof saved.clockSeconds === 'number' && Number.isFinite(saved.clockSeconds)
        ? Math.max(0, saved.clockSeconds % SECONDS_PER_FULL_DAY)
        : 120;
    this.lastClockHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
    this.staffEnergy = Math.max(35, Math.min(100, Math.round(saved.staffEnergy ?? 100)));
    this.staffLastDayInRed = Boolean(saved.staffLastDayInRed);
    this.extendedShiftEnabled = Boolean(saved.extendedShiftEnabled);
    this.dayExtendedShiftPaid = Boolean(saved.dayExtendedShiftPaid);
    this.dayExtendedShiftCost = Math.max(0, saved.dayExtendedShiftCost ?? 0);
    this.serviceStreak = Math.max(0, Math.floor(saved.serviceStreak ?? 0));
    this.perfectFreshCharges = Math.max(0, Math.min(9, Math.floor(saved.perfectFreshCharges ?? 0)));
    this.cashPiles = Array.isArray(saved.pendingCashPiles)
      ? saved.pendingCashPiles
          .filter((p) => p && typeof p.amount === 'number' && p.amount > 0)
          .map((p) => ({ ...p }))
      : [];

    // Restaurar productos y stock sin contaminar con recetas/stock de otra ciudad
    this.initDefaultProducts();
    const maxStock = this.getMaxStockPerProduct();
    if (saved.products && typeof saved.products === 'object') {
      for (const [pid, st] of Object.entries(saved.products)) {
        if (st && this.products[pid as ProductId]) {
          Object.assign(this.products[pid as ProductId], st);
          this.products[pid as ProductId].stock = clampStockValue(
            this.products[pid as ProductId].stock,
            maxStock,
          );
        }
      }
    }
    const cityRecipeId = getCountryRecipeId(city);
    if (this.products[cityRecipeId]) {
      this.products[cityRecipeId].unlocked = true;
      this.products[cityRecipeId].researched = true;
    }
    if (saved.dailyFeaturedProductId && this.products[saved.dailyFeaturedProductId]) {
      this.dailyFeaturedProductId = saved.dailyFeaturedProductId;
    } else {
      this.updateDailyFeaturedProduct();
    }
    this.perfectFreshProductId =
      saved.perfectFreshProductId && this.products[saved.perfectFreshProductId]
        ? saved.perfectFreshProductId
        : null;

    if (Array.isArray(saved.dailyMissions) && saved.dailyMissions.length > 0) {
      this.dailyMissions = JSON.parse(JSON.stringify(saved.dailyMissions));
    } else {
      this.initDailyMissionsForDay(this.dayNumber);
    }
    if (Array.isArray(saved.sideMissions) && saved.sideMissions.length > 0) {
      this.sideMissions = JSON.parse(JSON.stringify(saved.sideMissions));
    }

    this.activeTakeawayOrder = saved.activeTakeawayOrder ? { ...saved.activeTakeawayOrder } : null;
    this.cateringOrder = saved.cateringOrder
      ? {
          ...saved.cateringOrder,
          items: Array.isArray(saved.cateringOrder.items)
            ? saved.cateringOrder.items.map((it) => ({ ...it }))
            : [],
        }
      : null;

    this.equipmentWear = {
      ovens: Math.max(0, Math.min(100, Number(saved.equipmentWear?.ovens) || 0)),
      coffeeBar: Math.max(0, Math.min(100, Number(saved.equipmentWear?.coffeeBar) || 0)),
      displays: Math.max(0, Math.min(100, Number(saved.equipmentWear?.displays) || 0)),
      register: Math.max(0, Math.min(100, Number(saved.equipmentWear?.register) || 0)),
    };
    if (saved.localContracts && typeof saved.localContracts === 'object') {
      this.localContracts = JSON.parse(JSON.stringify(saved.localContracts));
      if (!Array.isArray(this.localContracts.offers) || this.localContracts.offers.length === 0) {
        this.refreshLocalContractOffers(true);
      }
    } else {
      this.localContracts = {
        offers: [],
        activeContract: null,
        loyaltyStreak: 0,
        completedToday: 0,
        totalCompleted: 0,
        missedTotal: 0,
        lastOfferDay: this.dayNumber,
      };
      this.refreshLocalContractOffers(true);
    }
    this.reputationMetrics = this.normalizeReputationMetrics(saved.reputationMetrics);
    if (saved.dailySpecialBoard && Array.isArray(saved.dailySpecialBoard.productIds)) {
      this.dailySpecialBoard = {
        productIds: saved.dailySpecialBoard.productIds.slice(0, 2),
        promoMode:
          saved.dailySpecialBoard.promoMode === 'combo_bonus' ? 'combo_bonus' : 'discount_15',
        updatedAtDay: Math.max(1, Math.floor(saved.dailySpecialBoard.updatedAtDay ?? this.dayNumber)),
        attractedCountToday: Math.max(0, Math.floor(saved.dailySpecialBoard.attractedCountToday ?? 0)),
        clearedStockCountToday: Math.max(
          0,
          Math.floor(saved.dailySpecialBoard.clearedStockCountToday ?? 0),
        ),
      };
    } else {
      this.dailySpecialBoard = {
        productIds: [this.dailyFeaturedProductId],
        promoMode: 'discount_15',
        updatedAtDay: this.dayNumber,
        attractedCountToday: 0,
        clearedStockCountToday: 0,
      };
    }
    this.cityRegularNeighbors[city] = normalizeRegularNeighborsList(saved.regularNeighbors, city);
    this.activeClearanceProductIds = new Set(
      Array.isArray(saved.activeClearanceProductIds)
        ? saved.activeClearanceProductIds.filter((pid) => Boolean(this.products[pid]))
        : [],
    );
    this.productWasteStats = this.normalizeProductWasteStats(saved.productWasteStats);
    this.dayClearanceRescuedUnits = 0;

    this.ensureStarterArtisanEquipment();
    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.syncMissionsProgress();
    this.sanitizeStorageConsistency();
    this.placementVersion++;
    return true;
  }

  markUnlockedCitiesSeen(): void {
    const currentUnlocked = this.getUnlockedCountryCodes();
    this.seenUnlockedCountries = Array.from(
      new Set([...this.seenUnlockedCountries, ...currentUnlocked]),
    );
  }

  // ==========================================
  // OPERACIONES DE HORNEADO & STOCK
  // ==========================================

  startBake(pid: ProductId, preferredOvenIndex?: number): boolean {
    const cfg = PRODUCTS_CATALOG[pid];
    const pState = this.products[pid];
    if (!cfg || !pState || !this.isProductOrderable(pid)) return false;
    if (this.activeBatches.length >= this.getMaxOvenSlots()) return false;

    const maxStock = this.getMaxStockPerProduct();
    pState.stock = clampStockValue(pState.stock, maxStock);
    if (pState.stock >= maxStock) {
      this.setNoticeSpec('display_full', { productId: pid });
      return false;
    }

    if (
      this.flourKg < cfg.flourCost &&
      this.upgrades.autoRestock > 0 &&
      this.money >= FLOUR_PACK_COST
    ) {
      this.buyFlour();
    }

    const flourTransition = adjustStockSafe(this.flourKg, -cfg.flourCost, this.maxFlourKg);
    if (!flourTransition.ok) {
      this.setNoticeSpec('need_flour');
      return false;
    }

    this.flourKg = flourTransition.next;

    // Calcular duración: el Panadero usa su nivel máximo de velocidad (empleado principal o contratado)
    let duration = cfg.baseBakeTime;
    if (this.hasBakerStaff()) {
      const bakerMember = this.hiredStaff.find((s) => s.role === 'baker');
      const bakerSpeedLv = Math.max(
        this.principalBakers.master_baker.speedLevel,
        bakerMember?.speedLevel ?? 1,
      );
      const secPerBread = getBakerSecondsPerBread(bakerSpeedLv);
      duration = (secPerBread * Math.max(1, cfg.batchSize)) / this.getStaffSpeedMultiplier();
    } else {
      if (this.upgrades.ovenSpeed > 0) {
        duration *= Math.max(0.6, 1 - this.upgrades.ovenSpeed * 0.065);
      }
      const itemBakeSpeedPct = this.getPlacedItemStatBonusPct('bake_speed');
      if (itemBakeSpeedPct > 0) duration /= 1 + itemBakeSpeedPct / 100;
    }
    if (this.unlockedFloorZones.has('second_oven')) duration *= 0.82;
    if (
      this.unlockedFloorZones.has('cold_pastry_case') &&
      (pid === 'tarta' ||
        pid === 'brioche' ||
        pid === 'canela' ||
        pid === 'croissant' ||
        pid === 'pan_chocolate')
    ) {
      duration *= 0.84;
    }
    if (this.festiveStreakRemaining > 0) duration *= 0.9;
    if (this.activeBoosts.turboOven > 0) duration *= 0.5;
    duration /= this.getEquipmentSpeedMultiplier('ovens');

    const maxSlots = this.getMaxOvenSlots();
    const busySet = new Set(this.activeBatches.map((b) => b.ovenIndex));
    let ovenIndex = 0;
    if (
      typeof preferredOvenIndex === 'number' &&
      preferredOvenIndex >= 0 &&
      preferredOvenIndex < maxSlots &&
      !busySet.has(preferredOvenIndex)
    ) {
      ovenIndex = preferredOvenIndex;
    } else {
      for (let idx = 0; idx < maxSlots; idx++) {
        if (!busySet.has(idx)) {
          ovenIndex = idx;
          break;
        }
      }
    }
    const goldenWin = 6.8 + (this.upgrades.sanitationCare > 0 ? 0.8 : 0);
    this.activeBatches.push({
      id: `batch_${this.batchCounter++}`,
      productId: pid,
      elapsed: 0,
      duration: Math.max(1.0, duration),
      batchSize: cfg.batchSize,
      ovenIndex,
      holdElapsed: 0,
      goldenWindowSec: goldenWin,
      burnWindowSec: 6.0,
      bakeStage: 'baking',
    });
    const ovenPos = this.getOvenWorldPos(ovenIndex);
    this.pendingEvents.push({
      id: `bake_start_${Date.now()}_${ovenIndex}`,
      type: 'bread_place',
      x: ovenPos.x,
      y: 1.42,
      z: ovenPos.z + 0.42,
      eventKey: 'bake_start',
      eventParams: { ovenIndex },
    });
    return true;
  }

  /**
   * Horneado por tandas: inicia hasta `batchCount` charolas simultáneas en hornos libres.
   * Desde la 2ª charola de la tanda se aplica un ahorro estratégico de 10% en harina (mín. 1 kg).
   */
  startBatchBake(pid: ProductId, batchCount = 2): number {
    const targetCount = Math.max(1, Math.min(3, Math.floor(batchCount)));
    const cfg = PRODUCTS_CATALOG[pid];
    if (!cfg || !this.isProductOrderable(pid)) return 0;

    let started = 0;
    for (let i = 0; i < targetCount; i++) {
      const flourBefore = this.flourKg;
      if (!this.startBake(pid)) break;
      started++;
      // Reembolso de ahorro por horneado en tanda (10% harina en charolas adicionales)
      if (i >= 1 && cfg.flourCost >= 2) {
        const rebate = Math.round(cfg.flourCost * 0.1 * 10) / 10;
        if (rebate > 0 && this.flourKg < flourBefore) {
          this.flourKg = clampStockValue(this.flourKg + rebate, this.maxFlourKg);
        }
      }
    }
    return started;
  }

  buyFlour(): boolean {
    if (this.money < FLOUR_PACK_COST) {
      this.setNotice(`Requiere $${FLOUR_PACK_COST} para comprar harina`);
      return false;
    }
    const flourTransition = adjustStockSafe(this.flourKg, FLOUR_PACK_KG, this.maxFlourKg);
    if (!flourTransition.ok) {
      this.setNotice('El depósito de harina está lleno');
      return false;
    }

    this.money = Math.max(0, Math.round((this.money - FLOUR_PACK_COST) * 100) / 100);
    this.flourKg = flourTransition.next;
    this.economy.flourPacksBought++;
    this.dayIngredientCosts =
      Math.round((this.dayIngredientCosts + FLOUR_PACK_COST) * 100) / 100;
    this.economy.totalIngredientCost =
      Math.round((this.economy.totalIngredientCost + FLOUR_PACK_COST) * 100) / 100;
    return true;
  }

  adjustPrice(pid: ProductId, delta: number): void {
    const pState = this.products[pid];
    const cfg = PRODUCTS_CATALOG[pid];
    if (!pState || !cfg) return;
    const newPrice = Math.max(cfg.minPrice, Math.min(cfg.maxPrice, pState.price + delta));
    pState.price = Math.round(newPrice * 10) / 10;
  }

  setProductPricingTier(pid: ProductId, tier: PricingTier): void {
    const pState = this.products[pid];
    const cfg = PRODUCTS_CATALOG[pid];
    if (!pState || !cfg) return;
    pState.price = computePriceForTier(cfg, tier);
  }

  toggleAutoBake(pid: ProductId): void {
    const pState = this.products[pid];
    if (pState) {
      pState.autoBakeEnabled = !pState.autoBakeEnabled;
    }
  }

  // ==========================================
  // PEDIDOS PARA LLEVAR (TAKEAWAY)
  // ==========================================

  addTakeawaySpecialTouch(): boolean {
    if (
      !this.activeTakeawayOrder ||
      !this.activeTakeawayOrder.specialTouch ||
      this.activeTakeawayOrder.specialTouch.completed
    ) {
      return false;
    }
    this.activeTakeawayOrder.specialTouch.completed = true;
    const regSpot = BAKERY_LAYOUT.registerPaySpot;
    this.pendingEvents.push({
      id: `touch_${Date.now()}`,
      type: 'clean_sparkle',
      x: regSpot.x,
      y: 1.55,
      z: regSpot.z,
      amount: this.activeTakeawayOrder.specialTouch.bonusMoney,
      label: `✨ +$${this.activeTakeawayOrder.specialTouch.bonusMoney}`,
    });
    return true;
  }

  fulfillTakeawayOrder(): { completed: boolean; earnedMoney: number; earnedXp: number } {
    if (!this.activeTakeawayOrder) {
      return { completed: false, earnedMoney: 0, earnedXp: 0 };
    }
    const maxStock = this.getMaxStockPerProduct();
    for (const it of this.activeTakeawayOrder.items) {
      const safeStock = clampStockValue(this.products[it.productId]?.stock ?? 0, maxStock);
      if (safeStock < it.required) {
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
    }
    for (const it of this.activeTakeawayOrder.items) {
      const st = this.products[it.productId];
      const res = adjustStockSafe(st.stock, -it.required, maxStock);
      if (!res.ok) {
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
      st.stock = res.next;
      const units = Math.abs(res.actualDelta);
      st.totalSold += units;
      this.dayUnitsSold += units;
    }

    const { rewardMoney, rewardXp, specialTouch } = this.activeTakeawayOrder;
    const touchMoney = specialTouch?.completed ? specialTouch.bonusMoney : 0;
    const touchXp = specialTouch?.completed ? specialTouch.bonusXp : 0;
    const revenueMult =
      1 + (this.getSecretRecipeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const totalEarned = Math.round((rewardMoney + touchMoney) * revenueMult * 100) / 100;
    if (totalEarned > 0) {
      const hasCafeTouch =
        specialTouch?.completed &&
        (specialTouch.kind === 'coffee_pairing' || specialTouch.kind === 'espresso_shot');
      const cafePart = hasCafeTouch
        ? Math.round(touchMoney * revenueMult * 100) / 100
        : 0;
      this.money += totalEarned;
      this.dayGrossSales += totalEarned;
      this.dayCafeSales += cafePart;
      this.dayBakerySales += Math.max(0, totalEarned - cafePart);
      this.economy.totalRevenue += totalEarned;
      this.lifetimeRevenueAllCycles += totalEarned;
    }
    this.addXp(rewardXp + touchXp);
    this.activeTakeawayOrder = null;
    this.takeawaySpawnTimer = 40;
    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(false);
    return { completed: true, earnedMoney: totalEarned, earnedXp: rewardXp + touchXp };
  }

  private updateTakeaway(dt: number): void {
    if (!this.activeTakeawayOrder) {
      // Bloqueo total de nuevos pedidos de delivery cuando el local está CERRADO
      if (!this.isOpen) {
        this.takeawaySpawnTimer = 35;
        return;
      }
      this.takeawaySpawnTimer -= dt * (this.speed > 0 ? this.speed : 0);
      if (this.takeawaySpawnTimer <= 0) {
        const available = this.getOrderableProductIds();
        if (available.length >= 2) {
          const shuffled = [...available].sort(() => 0.5 - Math.random());
          const item1 = shuffled[0];
          const item2 = shuffled[1];
          const touchKinds: TakeawaySpecialTouchKind[] = [
            'glaze',
            'coffee_pairing',
            'cinnamon_dust',
            'espresso_shot',
          ];
          const touchKind = touchKinds[Math.floor(Math.random() * touchKinds.length)];
          const bonusMoney = 24 + Math.min(20, this.level * 3);
          const bonusXp = 6 + Math.min(6, this.level);
          this.activeTakeawayOrder = {
            id: `takeaway_${Date.now()}`,
            items: [
              { productId: item1, required: 2 },
              { productId: item2, required: 2 },
            ],
            totalUnits: 4,
            remaining: 55,
            duration: 55,
            rewardMoney: 65,
            rewardXp: 18,
            specialTouch: {
              kind: touchKind,
              completed: false,
              bonusMoney,
              bonusXp,
            },
          };
        }
        this.takeawaySpawnTimer = 45;
      }
      return;
    }

    this.activeTakeawayOrder.remaining -= dt * (this.speed > 0 ? this.speed : 1);
    if (this.activeTakeawayOrder.remaining <= 0) {
      this.activeTakeawayOrder = null;
      this.takeawaySpawnTimer = this.isOpen ? 35 : 50;
    }
  }

  /** Gestión de repartidores 3D en la bahía de estacionamiento de delivery */
  private updateDeliveryRiders(dt: number): void {
    if (!this.parkingUnlocked) {
      if (this.deliveryRiders.length > 0) this.deliveryRiders = [];
      return;
    }

    const timeScale = this.speed;
    if (timeScale === 0) return;

    // Si la panadería está CERRADA, ningún nuevo repartidor puede llegar.
    // Los que ya estaban en el estacionamiento terminan su entrega y se retiran ordenadamente.
    if (!this.isOpen) {
      for (let i = this.deliveryRiders.length - 1; i >= 0; i--) {
        const r = this.deliveryRiders[i];
        r.phase = 'leaving';
        r.targetX = -24;
        r.targetZ = 11.6;
        r.speed = 4.8;
        const dx = r.targetX - r.x;
        const dz = r.targetZ - r.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.4) {
          r.x += (dx / dist) * r.speed * dt * timeScale;
          r.z += (dz / dist) * r.speed * dt * timeScale;
          r.rotY = Math.atan2(dx, dz);
          r.wheelPhase += dt * 9 * timeScale;
        } else {
          this.deliveryRiders.splice(i, 1);
        }
      }
      return;
    }

    // Panadería ABIERTA: Llega un repartidor si hay un pedido de delivery en curso
    const wantsRider = Boolean(this.activeTakeawayOrder);
    if (wantsRider && this.deliveryRiders.length === 0) {
      this.deliveryRiders.push({
        id: `rider_${Date.now()}`,
        slotIndex: 0,
        phase: 'arriving',
        x: 18,
        z: 11.6,
        targetX: 4.2,
        targetZ: 9.85,
        rotY: -Math.PI / 2,
        speed: 4.2,
        waitTimer: 0,
        wheelPhase: 0,
        productId: this.activeTakeawayOrder?.items[0]?.productId ?? null,
        accentColor: 0xf97316,
      });
    }

    for (let i = this.deliveryRiders.length - 1; i >= 0; i--) {
      const r = this.deliveryRiders[i];
      switch (r.phase) {
        case 'arriving': {
          const dx = r.targetX - r.x;
          const dz = r.targetZ - r.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.25) {
            r.x += (dx / dist) * r.speed * dt * timeScale;
            r.z += (dz / dist) * r.speed * dt * timeScale;
            r.rotY = Math.atan2(dx, dz);
            r.wheelPhase += dt * 8 * timeScale;
          } else {
            r.phase = 'picking';
            r.x = r.targetX;
            r.z = r.targetZ;
            r.rotY = Math.PI;
            r.waitTimer = 0;
          }
          break;
        }
        case 'picking': {
          r.waitTimer += dt * timeScale;
          if (!this.activeTakeawayOrder || r.waitTimer >= 60) {
            r.phase = 'leaving';
            r.targetX = -24;
            r.targetZ = 11.6;
            r.speed = 4.8;
          }
          break;
        }
        case 'leaving': {
          const dx = r.targetX - r.x;
          const dz = r.targetZ - r.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.4) {
            r.x += (dx / dist) * r.speed * dt * timeScale;
            r.z += (dz / dist) * r.speed * dt * timeScale;
            r.rotY = Math.atan2(dx, dz);
            r.wheelPhase += dt * 9 * timeScale;
          } else {
            this.deliveryRiders.splice(i, 1);
          }
          break;
        }
      }
    }
  }

  // ==========================================
  // CLIENTES, NAVEGACIÓN Y COMPORTAMIENTO
  // ==========================================

  /**
   * Cobra manualmente al cliente en caja (o al siguiente en espera) cuando no hay Cajero NPC.
   */
  serveCounterCustomer(customerId?: string): boolean {
    let idx = customerId
      ? this.customers.findIndex((c) => c.id === customerId && c.state === 'paying')
      : this.customers.findIndex((c) => c.state === 'paying');
    if (idx === -1) {
      // Si el siguiente cliente ya está casi frente a caja en fila, permitir cobro ágil al instante
      const paySpot = this.getRegisterCustomerPaySpot();
      idx = this.customers.findIndex(
        (c) =>
          (!customerId || c.id === customerId) &&
          c.state === 'queuing' &&
          Math.hypot(c.x - paySpot.x, c.z - paySpot.z) <= 1.35,
      );
    }
    if (idx === -1) return false;
    return this.completeCustomerSale(this.customers[idx], idx);
  }

  serveTableCustomer(customerId?: string, byStaff = false): boolean {
    const guest = customerId
      ? this.customers.find(
          (c) =>
            c.id === customerId &&
            c.state === 'sitting' &&
            c.seatedTableId &&
            !c.hasWaitedInSeat &&
            Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.4,
        )
      : this.customers.find(
          (c) =>
            c.state === 'sitting' &&
            c.seatedTableId &&
            !c.hasWaitedInSeat &&
            Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.4,
        );
    if (!guest) return false;
    guest.hasWaitedInSeat = true;
    const serverMember = this.hiredStaff.find((s) => s.role === 'server');
    const serverLv = serverMember?.level ?? 0;
    const serverCapLv = serverMember?.capacityLevel ?? serverLv;
    const cafeLv = this.upgrades.cafeSeating ?? 0;
    const isVipGuest = Boolean(guest.isSpecialVip || guest.tier === 'critic');
    const vipZoneTipPct = this.unlockedFloorZones.has('vip_tables_zone')
      ? isVipGuest
        ? 45
        : 30
      : 0;
    const festiveTableTipPct = this.festiveStreakRemaining > 0 ? 25 : 0;
    const tipBonusPct =
      this.getPlacedItemStatBonusPct('tips') +
      vipZoneTipPct +
      festiveTableTipPct +
      (serverCapLv > 1 ? (serverCapLv - 1) * 8 : 0) +
      (byStaff && serverMember ? serverMember.bonusPercent : 0);
    const baseTip = (isVipGuest ? 3.2 : 2.2) + serverLv * 0.45 + cafeLv * 0.44;
    const tableTip = Math.round(baseTip * (1 + tipBonusPct / 100) * 100) / 100;
    this.dayGrossSales += tableTip;
    this.dayTipsEarned += tableTip;
    this.economy.totalRevenue += tableTip;
    this.lifetimeRevenueAllCycles += tableTip;
    const tableTf = guest.seatedTableId ? this.placedObjects.get(guest.seatedTableId) : undefined;
    const tableCenter =
      guest.seatedTableId && tableTf ? getObjectWorldCenter(guest.seatedTableId, tableTf) : null;
    const pileX = tableCenter ? tableCenter.x : guest.x;
    const pileZ = tableCenter ? tableCenter.z : guest.z;
    this.spawnCashPile('table', pileX, pileZ, tableTip);
    this.addXp(2);
    this.pendingEvents.push({
      id: `serve_table_${Date.now()}`,
      type: 'tip',
      x: pileX,
      y: 1.65,
      z: pileZ,
      amount: tableTip,
      eventKey: byStaff ? 'table_served_staff' : 'table_served_manual',
    });
    return true;
  }

  private completeCustomerSale(c: CustomerEntity, index: number): boolean {
    const pState = this.products[c.desiredProduct];
    const maxStock = this.getMaxStockPerProduct();
    if (!pState) {
      c.state = 'leaving_angry';
      c.leaveReason = 'no_stock';
      this.economy.customersLost++;
      this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
      return false;
    }

    // Venta segura: rechaza limpiamente si el stock es 0 (jamás deja -1)
    const primarySale = adjustStockSafe(pState.stock, -1, maxStock);
    if (!primarySale.ok) {
      pState.stock = primarySale.next;
      c.state = 'leaving_angry';
      c.leaveReason = 'no_stock';
      this.economy.customersLost++;
      this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
      return false;
    }

    pState.stock = primarySale.next;
    const primaryUnits = Math.abs(primarySale.actualDelta);
    pState.totalSold += primaryUnits;
    this.dayUnitsSold += primaryUnits;
    this.addRecipeMastery(c.desiredProduct, 5);

    const hasCashier = this.hasCashierStaff();
    const cashierCapLv = hasCashier
      ? Math.max(
          this.principalBakers.master_cashier.carryLevel,
          this.hiredStaff.find((s) => s.role === 'waiter')?.capacityLevel ?? 1,
        )
      : 1;
    const cashierCapValuePct = hasCashier ? Math.max(0, cashierCapLv - 1) * 2.5 : 0;
    const chainBonus = this.getCityChainBonusSummary();
    const rawSaleValueBonusPct =
      this.getPlacedItemStatBonusPct('sale_value') +
      this.getSecretRecipeBonusPct() +
      this.getGoldenCrumbsBonusPct() +
      chainBonus.incomeBonusPct +
      cashierCapValuePct;
    // Rendimientos decrecientes en bonos apilados para mantener márgenes realistas
    const saleValueBonusPct = Math.min(
      110,
      rawSaleValueBonusPct <= 50
        ? rawSaleValueBonusPct
        : 50 + (rawSaleValueBonusPct - 50) * 0.42,
    );
    const itemTipBonusPct = Math.min(28, this.getPlacedItemStatBonusPct('tips'));
    const weatherTipBonusPct = DYNAMIC_WEATHER_CONFIG[this.weatherId].tipBonusPct;
    const cashierCharismaPct = hasCashier
      ? Math.round(getCashierTipBonusPct(this.principalBakers.master_cashier.charismaLevel) * 0.7)
      : 0;
    const rushTipPct = this.rushHourActive ? 15 : 0;

    const isColdSweetPastry =
      c.desiredProduct === 'tarta' ||
      c.desiredProduct === 'brioche' ||
      c.desiredProduct === 'canela' ||
      c.desiredProduct === 'croissant' ||
      c.desiredProduct === 'pan_chocolate' ||
      c.desiredProduct.startsWith('recipe_');
    const coldPastryBonusPct =
      this.unlockedFloorZones.has('cold_pastry_case') && isColdSweetPastry ? 14 : 0;
    const coffeeBarBonusPct =
      this.unlockedFloorZones.has('coffee_bar') &&
      Boolean(PRODUCTS_CATALOG[c.desiredProduct]?.isBeverage)
        ? 16
        : 0;
    const starRecipeCfg = getStationStarRecipeForProduct(c.desiredProduct, this.unlockedFloorZones);
    const highDemandStarBonusPct =
      starRecipeCfg && this.isHighDemandActive()
        ? Math.round(starRecipeCfg.highDemandBonusPct * 0.75)
        : 0;
    let salePrice =
      pState.price *
      (1 +
        (saleValueBonusPct +
          coldPastryBonusPct +
          coffeeBarBonusPct +
          highDemandStarBonusPct) /
          100);
    let usedGoldenLoaf = false;
    if ((pState.goldenStock ?? 0) > 0) {
      pState.goldenStock = Math.max(0, Math.min(pState.stock, (pState.goldenStock ?? 0) - 1));
      salePrice *= 1.3;
      usedGoldenLoaf = true;
    } else {
      pState.goldenStock = 0;
    }

    let usedPerfectFreshX3 = false;
    if (
      this.perfectFreshCharges > 0 &&
      (!this.perfectFreshProductId || this.perfectFreshProductId === c.desiredProduct)
    ) {
      salePrice *= 2.0;
      usedPerfectFreshX3 = true;
      this.perfectFreshCharges = Math.max(0, this.perfectFreshCharges - 1);
      if (this.perfectFreshCharges === 0) {
        this.perfectFreshProductId = null;
      }
    }
    if (this.activeBoosts.doubleRevenue > 0) salePrice *= 2;

    // Pizarra de Especial del Día (descuento rápido para liquidar inventario o combo promocional)
    const activeBoard = this.getDailySpecialBoardState();
    const isBoardSpecialProduct = activeBoard.productIds.includes(c.desiredProduct);
    const isClearanceActive = this.activeClearanceProductIds.has(c.desiredProduct);
    let specialBoardTipPct = 0;
    if (isClearanceActive) {
      // Remate de último tramo (-30%) para rescatar pan antes de merma: menor margen pero salva el costo
      const unitFlourCost =
        ((PRODUCTS_CATALOG[c.desiredProduct]?.flourCost ?? 1) * (FLOUR_PACK_COST / FLOUR_PACK_KG)) /
        Math.max(1, PRODUCTS_CATALOG[c.desiredProduct]?.batchSize ?? 4);
      salePrice = Math.max(
        Math.round((unitFlourCost + 0.35) * 100) / 100,
        Math.round(salePrice * 0.7 * 100) / 100,
      );
      this.dayClearanceRescuedUnits += primaryUnits;
      this.recordProductRescued(c.desiredProduct, primaryUnits);
      const curAge = this.productStockAgeSec[c.desiredProduct] ?? 0;
      if (curAge > 0) {
        this.productStockAgeSec[c.desiredProduct] = Math.round(curAge * 0.8 * 10) / 10;
      }
      if (pState.stock <= 1) {
        this.activeClearanceProductIds.delete(c.desiredProduct);
      }
    }
    if (isBoardSpecialProduct) {
      this.dailySpecialBoard.clearedStockCountToday += primaryUnits;
      if (activeBoard.promoMode === 'discount_15' && !isClearanceActive) {
        salePrice = Math.round(salePrice * 0.85 * 100) / 100;
        specialBoardTipPct = 10;
      } else {
        specialBoardTipPct = 12;
      }
    }

    // Pedido personalizado más rentable de vecino habitual con nivel de lealtad
    const regularNeighbor = c.regularNeighborId
      ? this.getCityRegularNeighbors().find((r) => r.id === c.regularNeighborId)
      : undefined;
    if (regularNeighbor && c.regularCustomOrder) {
      salePrice =
        Math.round(salePrice * (1 + regularNeighbor.customOrderBonusPct / 100) * 100) / 100;
    }

    const primaryIsBeverage = Boolean(PRODUCTS_CATALOG[c.desiredProduct]?.isBeverage);
    let bakeryPortion = primaryIsBeverage ? 0 : salePrice;
    let cafePortion = primaryIsBeverage ? salePrice : 0;

    // Modo 'Caja Rápida / Llevar' vs 'Consumo en Local': solo quienes vienen a consumir en local ocupan mesa
    const wantsDineIn = c.visitMode === 'dine_in';
    const freeTable =
      wantsDineIn && this.level >= SALON_SEATING_UNLOCK_LEVEL
        ? this.findFreeSalonTable(c)
        : null;
    if (wantsDineIn && !freeTable) {
      // Si el salón está lleno al pagar, pasa suavemente a bolsa para llevar sin trabar la fila
      c.visitMode = 'express_takeaway';
    }
    const isExpressOrder = c.visitMode !== 'dine_in' || !freeTable;
    let totalUnitsInSale = primaryUnits;
    let salonComboTip = 0;
    let salonExtraXp = 0;
    let comboTriggered = false;

    if (freeTable) {
      const orderedIsDrink = primaryIsBeverage;
      const pairedProduct = Object.values(this.products).find((cand) => {
        if (cand.id === c.desiredProduct || cand.stock <= 0) return false;
        if (!this.isProductOrderable(cand.id)) return false;
        const candIsDrink = Boolean(PRODUCTS_CATALOG[cand.id]?.isBeverage);
        return orderedIsDrink ? !candIsDrink : candIsDrink;
      });

      if (pairedProduct) {
        const pairSale = adjustStockSafe(pairedProduct.stock, -1, maxStock);
        if (pairSale.ok) {
          pairedProduct.stock = pairSale.next;
          const pairUnits = Math.abs(pairSale.actualDelta);
          pairedProduct.totalSold += pairUnits;
          this.dayUnitsSold += pairUnits;
          totalUnitsInSale += pairUnits;
          this.addRecipeMastery(pairedProduct.id, 5);
          let pairPrice = pairedProduct.price * (1 + saleValueBonusPct / 100);
          if (this.activeBoosts.doubleRevenue > 0) pairPrice *= 2;
          salePrice += pairPrice;
          if (PRODUCTS_CATALOG[pairedProduct.id]?.isBeverage) {
            cafePortion += pairPrice;
          } else {
            bakeryPortion += pairPrice;
          }
          const comboTipRate = this.unlockedFloorZones.has('coffee_bar') ? 0.2 : 0.12;
          salonComboTip = Math.round(salePrice * comboTipRate * 100) / 100;
          salonExtraXp = 4;
          comboTriggered = true;
          c.hasSalonCombo = true;
          c.salonDrinkId = orderedIsDrink ? c.desiredProduct : pairedProduct.id;
        }
      } else {
        // Consumo en local sin par disponible igual agradece mesa limpia con propina moderada
        salonComboTip = Math.round(salePrice * 0.08 * 100) / 100;
        salonExtraXp = 2;
      }
    }

    // Combo promocional de la Pizarra del Día: vende una 2ª pieza en vitrina antes de que se merme
    if (isBoardSpecialProduct && activeBoard.promoMode === 'combo_bonus' && !comboTriggered) {
      const extraSpecialId =
        activeBoard.productIds.find(
          (pid) => pid !== c.desiredProduct && (this.products[pid]?.stock ?? 0) > 0 && this.isProductOrderable(pid),
        ) ??
        (Object.values(this.products).find(
          (cand) =>
            cand.id !== c.desiredProduct &&
            cand.stock >= 2 &&
            this.isProductOrderable(cand.id),
        )?.id as ProductId | undefined);
      const extraState = extraSpecialId ? this.products[extraSpecialId] : undefined;
      if (extraState && extraState.stock > 0) {
        const extraRes = adjustStockSafe(extraState.stock, -1, maxStock);
        if (extraRes.ok) {
          extraState.stock = extraRes.next;
          extraState.totalSold += 1;
          this.dayUnitsSold += 1;
          totalUnitsInSale += 1;
          this.dailySpecialBoard.clearedStockCountToday += 1;
          let extraPrice = extraState.price * 0.85 * (1 + saleValueBonusPct / 100);
          if (this.activeBoosts.doubleRevenue > 0) extraPrice *= 2;
          extraPrice = Math.round(extraPrice * 100) / 100;
          salePrice += extraPrice;
          if (PRODUCTS_CATALOG[extraState.id]?.isBeverage) {
            cafePortion += extraPrice;
          } else {
            bakeryPortion += extraPrice;
          }
          comboTriggered = true;
        }
      }
    }

    // Estación de Cafetería / Espresso: solo suma venta si hay café en inventario o barista preparando con insumo real
    if (this.hasEspressoMachinePlaced() && !primaryIsBeverage && !comboTriggered) {
      const hasBarista = this.hasBaristaStaff();
      const espressoStock = this.products.cafe_espresso?.stock ?? 0;
      const espressoChance = hasBarista ? 0.65 : 0.32;
      if ((espressoStock > 0 || hasBarista) && Math.random() < espressoChance) {
        let usedStockedEspresso = false;
        if (espressoStock > 0) {
          const espRes = adjustStockSafe(espressoStock, -1, maxStock);
          if (espRes.ok && this.products.cafe_espresso) {
            this.products.cafe_espresso.stock = espRes.next;
            this.products.cafe_espresso.totalSold += 1;
            this.dayUnitsSold += 1;
            usedStockedEspresso = true;
          }
        }
        const baristaTicketPct = hasBarista
          ? Math.round(getBaristaTicketBonusPct(this.principalBakers.master_barista?.carryLevel ?? 1) * 0.65)
          : 2;
        const machineLv = Math.min(
          10,
          this.cityItemLevels[this.currentCountryCode]?.machEspressoBarista ?? 1,
        );
        const baseAddon = usedStockedEspresso ? 2.5 : 1.75;
        let addonCoffeeRevenue =
          (baseAddon + (machineLv - 1) * 0.35) *
          (1 + (saleValueBonusPct * 0.6 + baristaTicketPct) / 100);
        if (this.activeBoosts.doubleRevenue > 0) addonCoffeeRevenue *= 2;
        addonCoffeeRevenue = Math.round(addonCoffeeRevenue * 100) / 100;
        if (!usedStockedEspresso) {
          // Costo real del grano/leche cuando el barista prepara café al momento
          const brewIngredientCost = 0.55;
          this.dayIngredientCosts =
            Math.round((this.dayIngredientCosts + brewIngredientCost) * 100) / 100;
          this.economy.totalIngredientCost =
            Math.round((this.economy.totalIngredientCost + brewIngredientCost) * 100) / 100;
        }
        salePrice += addonCoffeeRevenue;
        cafePortion += addonCoffeeRevenue;
      }
    }

    // Actualizar Racha de Buena Atención: sube al atender bien y activa un momento festivo cada 5 clientes felices
    const waitRatio = c.maxPatience > 0 ? c.waitTimer / c.maxPatience : 0;
    let triggeredFestiveMilestone = false;
    if (waitRatio < 0.72) {
      this.serviceStreak++;
      if (this.serviceStreak > this.careerBestStreak) {
        this.careerBestStreak = this.serviceStreak;
      }
      if (this.serviceStreak >= 5 && this.serviceStreak % 5 === 0) {
        this.festiveStreakRemaining = 30;
        this.festiveStreakNonce++;
        triggeredFestiveMilestone = true;
      }
    }

    const prestigePct = Math.min(25, this.getPrestigeBonusPct() + chainBonus.prestigeBonusPct);
    const sanitationTipPct = (this.upgrades.sanitationCare ?? 0) * 1.8;
    const promoterSkinCfg = PROMOTER_SKINS_CATALOG.find((s) => s.id === this.promoterSkinId);
    const promoterTipPct =
      this.hasPromoterStaff() && promoterSkinCfg
        ? Math.round(promoterSkinCfg.tipBonusPct * 0.65)
        : 0;
    const baristaTipPct = this.hasBaristaStaff()
      ? Math.round(getBaristaTipBonusPct(this.principalBakers.master_barista?.charismaLevel ?? 1) * 0.65)
      : this.hasEspressoMachinePlaced()
        ? 3
        : 0;
    const cleanlinessTipPct =
      this.cleanliness >= 85
        ? 7
        : this.cleanliness < 40
          ? -15
          : this.cleanliness < 60
            ? -6
            : 0;
    const festiveTipPct = this.festiveStreakRemaining > 0 ? 14 : 0;

    // Personalidad y antojos del cliente: propina especial equilibrada
    const recentlyBaked = Date.now() - this.lastBatchFinishMs <= 28_000;
    let personalityTipPct = 0;
    let personalityFlatTip = 0;
    let personalityExtraXp = 0;
    let personalityEventKey: string | undefined;
    let personalityReviewReason: CustomerReviewReason | null = null;
    const effLv = this.getEffectiveEconomyLevel();

    if (c.personality === 'birthday') {
      personalityFlatTip = Math.round((2.4 + Math.min(2.6, effLv * 0.22)) * 100) / 100;
      personalityExtraXp = 4;
      personalityEventKey = 'birthday_celebration';
      personalityReviewReason = 'birthday';
    } else if (c.personality === 'sweet_craving' && (recentlyBaked || usedGoldenLoaf || usedPerfectFreshX3 || waitRatio < 0.55)) {
      personalityTipPct = 14;
      personalityExtraXp = 2;
      personalityEventKey = 'sweet_craving_tip';
      personalityReviewReason = 'sweet_craving';
    } else if (c.personality === 'generous_foodie' && waitRatio < 0.65) {
      personalityTipPct = 22;
      personalityExtraXp = 2;
      personalityEventKey = 'generous_tip';
      personalityReviewReason = 'generous_tip';
    } else if (c.personality === 'coffee_lover' && waitRatio < 0.7) {
      personalityTipPct = 15;
      personalityExtraXp = 2;
      personalityEventKey = 'coffee_lover_tip';
      personalityReviewReason = 'coffee_lover';
    }

    const cityMarket = getCityMarketProfile(this.currentCountryCode);
    const cityTipPct = Math.round((cityMarket.tipMult - 1) * 75);
    const seasonTheme = getSeasonalThemeForDay(this.dayNumber, this.currentCountryCode);
    const seasonTipBonusPct = isProductInSeason(c.desiredProduct, seasonTheme, this.currentCountryCode)
      ? seasonTheme.tipBonusPct
      : 0;
    const reputationTipPct = this.getReputationSummarySnapshot().tipBonusPct;

    const dailyStreakTipPct = Math.round(this.getDailyPlayStreakBonusPct() * 0.25);
    const baseTipPct = Math.max(
      0,
      prestigePct +
        itemTipBonusPct +
        weatherTipBonusPct +
        cashierCharismaPct +
        baristaTipPct +
        rushTipPct +
        sanitationTipPct +
        promoterTipPct +
        cleanlinessTipPct +
        festiveTipPct +
        personalityTipPct +
        cityTipPct +
        seasonTipBonusPct +
        reputationTipPct +
        dailyStreakTipPct +
        specialBoardTipPct,
    );
    if (this.rushHourActive || waitRatio < 0.45) {
      this.flashComboCount = Math.min(25, this.flashComboCount + 1);
      this.flashComboTimer = this.flashComboMaxTimer;
      if (this.flashComboCount > this.dayBestFlashCombo) {
        this.dayBestFlashCombo = this.flashComboCount;
      }
      if (this.flashComboCount > this.bestFlashCombo) {
        this.bestFlashCombo = this.flashComboCount;
      }
      if (this.flashComboCount > this.careerBestStreak) {
        this.careerBestStreak = this.flashComboCount;
      }
    }
    const flashMult = this.getFlashComboMultipliers();
    const streakMult = getServiceStreakTipMultiplier(this.serviceStreak);
    const rawEffectiveTipPct =
      (baseTipPct > 0
        ? baseTipPct
        : this.serviceStreak >= 2 || flashMult.tipMult > 1
          ? 8
          : 0) *
      Math.min(1.45, streakMult) *
      Math.min(1.65, flashMult.tipMult);
    const effectiveTipPct = Math.round(
      Math.min(
        78,
        rawEffectiveTipPct <= 36 ? rawEffectiveTipPct : 36 + (rawEffectiveTipPct - 36) * 0.45,
      ),
    );
    const lateShiftBonusTip = this.isExtendedShiftWindowActive()
      ? Math.round(Math.min(3.5, 1.0 + effLv * 0.18) * 100) / 100
      : 0;
    const expressQuickTip = isExpressOrder && waitRatio < 0.42 ? 0.5 : 0;
    const regularFixedTip = regularNeighbor ? regularNeighbor.fixedTipBonus : 0;
    const bonusTip =
      (effectiveTipPct > 0 ? Math.round(salePrice * (effectiveTipPct / 100) * 100) / 100 : 0) +
      lateShiftBonusTip +
      personalityFlatTip +
      expressQuickTip +
      regularFixedTip;
    const totalEarned = Math.round((salePrice + bonusTip + salonComboTip) * 100) / 100;

    if (totalEarned > 0) {
      this.dayGrossSales += totalEarned;
      this.dayBakerySales += Math.round(bakeryPortion * 100) / 100;
      this.dayCafeSales += Math.round(cafePortion * 100) / 100;
      this.dayTipsEarned += bonusTip + salonComboTip;
      this.economy.totalRevenue += totalEarned;
      this.lifetimeRevenueAllCycles += totalEarned;
      // Generar pila física de billetes/monedas alineada sobre la zona de cobro actual
      const cashSpot = this.getRegisterCashSpot();
      this.spawnCashPile('register', cashSpot.x, cashSpot.z, totalEarned);
    }
    this.economy.customersServed++;
    this.accumulateEquipmentWear('register', 0.42);
    this.accumulateEquipmentWear('displays', 0.25);
    if (primaryIsBeverage) {
      this.accumulateEquipmentWear('coffeeBar', 0.45);
    }
    this.careerCustomersServed = Math.max(
      this.careerCustomersServed + 1,
      this.economy.customersServed,
    );
    const primaryProductCfg = PRODUCTS_CATALOG[c.desiredProduct];
    const leagueRecipeExtraXp = primaryProductCfg?.bonusXpPerSale ?? 0;
    const leagueRecipeExtraRating = primaryProductCfg?.bonusRatingPerSale ?? 0;
    const totalSaleXp = Math.max(
      1,
      Math.round((4 + salonExtraXp + personalityExtraXp + leagueRecipeExtraXp) * flashMult.xpMult),
    );
    this.addXp(totalSaleXp);
    if (leagueRecipeExtraRating > 0) {
      this.bakeryRating = Math.min(
        5.0,
        Math.round((this.bakeryRating + leagueRecipeExtraRating) * 100) / 100,
      );
    }

    if (regularNeighbor) {
      const loyaltyGain = (waitRatio < 0.48 ? 22 : 14) + (c.regularCustomOrder ? 6 : 0);
      this.adjustRegularNeighborLoyalty(regularNeighbor.id, loyaltyGain, true, waitRatio < 0.78);
    }

    // Emitir moneda flotante dorada directamente sobre la caja registradora (solo si > 0)
    if (totalEarned > 0) {
      const cashSpot = this.getRegisterCashSpot();
      let saleEventKey: string | undefined;
      const saleEventParams: Record<string, string | number> = {};
      if (triggeredFestiveMilestone) {
        saleEventKey = 'festive_streak';
      } else if (usedPerfectFreshX3) {
        saleEventKey = 'perfect_fresh_x3';
      } else if (personalityEventKey) {
        saleEventKey = personalityEventKey;
      } else if (usedGoldenLoaf) {
        saleEventKey = 'golden_loaf_sale';
      } else if (comboTriggered) {
        saleEventKey = 'salon_combo';
        saleEventParams.xp = salonExtraXp;
      } else if (streakMult > 1.05) {
        saleEventKey = 'streak_sale';
        saleEventParams.mult = Number(streakMult.toFixed(1));
      }
      this.pendingEvents.push({
        id: `sale_${Date.now()}_${index}`,
        type:
          triggeredFestiveMilestone ||
          Boolean(personalityEventKey) ||
          comboTriggered ||
          usedPerfectFreshX3 ||
          usedGoldenLoaf
            ? 'tip'
            : 'sale',
        x: cashSpot.x,
        y: 1.65,
        z: cashSpot.z,
        amount: totalEarned,
        eventKey: saleEventKey,
        eventParams: Object.keys(saleEventParams).length > 0 ? saleEventParams : undefined,
      });
    }

    // Reseña rápida y reputación viva según espera, frescura, personalidad y limpieza
    const shouldEmitReview =
      Boolean(personalityReviewReason) ||
      leagueRecipeExtraRating > 0 ||
      usedPerfectFreshX3 ||
      usedGoldenLoaf ||
      comboTriggered ||
      this.cleanliness < 45 ||
      waitRatio > 0.78 ||
      Math.random() < 0.42;
    if (shouldEmitReview) {
      let sentiment: CustomerReviewSentiment = 'good';
      let reason: CustomerReviewReason = 'tasty';
      let ratingDelta = 0.02 + leagueRecipeExtraRating;
      if (personalityReviewReason && this.cleanliness >= 42) {
        sentiment = 'great';
        reason = personalityReviewReason;
        ratingDelta = (personalityReviewReason === 'birthday' ? 0.04 : 0.03) + leagueRecipeExtraRating;
      } else if (this.cleanliness < 42) {
        sentiment = 'ok';
        reason = 'messy';
        ratingDelta = -0.01;
      } else if (usedPerfectFreshX3 || usedGoldenLoaf || comboTriggered || leagueRecipeExtraRating > 0) {
        sentiment = 'great';
        reason = 'fast_fresh';
        ratingDelta = 0.04 + leagueRecipeExtraRating;
      } else if (this.cleanliness >= 82 && waitRatio < 0.5) {
        sentiment = 'great';
        reason = 'spotless';
        ratingDelta = 0.03;
      } else if (waitRatio > 0.78) {
        sentiment = 'ok';
        reason = 'slow_wait';
        ratingDelta = -0.01;
      }
      this.emitQuickCustomerReview(
        c,
        sentiment,
        reason,
        ratingDelta,
        Math.round((bonusTip + salonComboTip) * 100) / 100,
      );
    }

    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(false);

    // Progreso inmediato de mini-metas opcionales del turno
    this.advanceShiftMiniGoal('sell_pieces', totalUnitsInSale);
    if (freeTable) {
      this.advanceShiftMiniGoal('serve_dine_in', 1);
    } else {
      this.advanceShiftMiniGoal('serve_express', 1);
    }

    c.carriedProduct = c.desiredProduct;
    c.waitTimer = 0;
    if (freeTable) {
      c.state = 'sitting';
      c.seatedTableId = freeTable.id;
      c.hasWaitedInSeat = false;
      c.targetX = freeTable.x;
      c.targetZ = freeTable.z;
      c.actionTimer = 0;
      c.actionDuration = comboTriggered ? 5.2 : 3.9;
      c.mood = 'happy';
    } else {
      c.state = 'leaving_happy';
      c.targetX = BAKERY_LAYOUT.entranceOutside.x;
      c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
    }
    return true;
  }

  private emitQuickCustomerReview(
    c: CustomerEntity,
    sentiment: CustomerReviewSentiment,
    reason: CustomerReviewReason,
    ratingDelta: number,
    tipAmount = 0,
  ): void {
    this.bakeryRating = Math.max(
      1,
      Math.min(5, Math.round((this.bakeryRating + ratingDelta) * 100) / 100),
    );
    if (sentiment === 'great' || reason === 'fast_fresh' || reason === 'spotless') {
      this.reputationMetrics.freshServiceCount += 1;
    }
    const reviewerEs = c.castNameEs ?? 'Cliente';
    const reviewerEn = c.castNameEn ?? 'Guest';
    this.pushReputationReviewEntry(
      sentiment,
      reason,
      reviewerEs,
      reviewerEn,
      c.desiredProduct,
      ratingDelta,
    );
    this.customerReviewNonce++;
    this.lastCustomerReview = {
      nonce: this.customerReviewNonce,
      sentiment,
      reason,
      customerNameEs: reviewerEs,
      customerNameEn: reviewerEn,
      productId: c.desiredProduct,
      ratingDelta,
      tipAmount,
    };
    const bubbleLabel =
      reason === 'birthday'
        ? '🎂 ¡Feliz cumple!'
        : reason === 'sweet_craving'
          ? '🥐 ¡Justo mi antojo!'
          : reason === 'generous_tip'
            ? '💛 ¡Gran propina!'
            : reason === 'coffee_lover'
              ? '☕ ¡Qué rico café!'
              : sentiment === 'great'
                ? reason === 'spotless'
                  ? '✨ ¡Local impecable!'
                  : '⭐ ¡Recién horneado!'
                : sentiment === 'good'
                  ? '👍 ¡Delicioso!'
                  : sentiment === 'ok'
                    ? reason === 'messy'
                      ? '🧹 Falta limpieza'
                      : '⏳ Algo lento'
                    : reason === 'no_stock'
                      ? '❌ Sin stock'
                      : '😕 Mucha espera';
    this.pendingEvents.push({
      id: `rev_${Date.now()}_${this.customerReviewNonce}`,
      type: 'review_bubble',
      x: c.x,
      y: 1.85,
      z: c.z,
      label: bubbleLabel,
    });
  }

  private updateCustomers(dt: number): void {
    const timeScale = this.speed;
    if (timeScale === 0) return;

    // Frecuencia de llegada ajustada por hora del día, clima dinámico y nivel de adornos
    const timeOfDay = this.getTimeOfDay();
    const weatherTrafficMult = DYNAMIC_WEATHER_CONFIG[this.weatherId].trafficMult;
    const rushTrafficMult = this.rushHourActive ? 1.55 : 1.0;
    const pricingTrafficMult = this.getAveragePricingDemandMultiplier();
    const promoterMember = this.hiredStaff.find((s) => s.role === 'promoter');
    const promoterSkinCfg = PROMOTER_SKINS_CATALOG.find((s) => s.id === this.promoterSkinId);
    const moraleMult = this.getStaffSpeedMultiplier();
    const promoterTrafficMult = promoterMember
      ? 1 +
        (0.18 +
          Math.max(0, promoterMember.level - 1) * 0.05 +
          Math.max(0, (promoterMember.speedLevel ?? 1) - 1) * 0.03 +
          Math.max(0, (promoterMember.capacityLevel ?? 1) - 1) * 0.035 +
          (promoterSkinCfg?.trafficBonusPct ?? 0) / 100) *
          moraleMult
      : 1;
    const extendedShiftActive = this.isExtendedShiftWindowActive();
    const baseTimeTraffic = extendedShiftActive
      ? 1.12
      : timeOfDay === 'morning'
        ? 1.0
        : timeOfDay === 'afternoon'
          ? 0.8
          : timeOfDay === 'night'
            ? 0.45
            : 0.25;
    const cityTrafficMult = getCityMarketProfile(this.currentCountryCode).trafficMult;
    const boardIds = this.getDailySpecialBoardState().productIds;
    const hasBoardSurplus = boardIds.some((pid) => (this.products[pid]?.stock ?? 0) >= 4);
    const boardTrafficMult = hasBoardSurplus ? 1.14 : 1.04;
    const rawTrafficMult =
      baseTimeTraffic *
      cityTrafficMult *
      (1 + Math.min(0.45, this.getPlacedItemStatBonusPct('traffic') / 100)) *
      weatherTrafficMult *
      rushTrafficMult *
      pricingTrafficMult *
      promoterTrafficMult *
      boardTrafficMult;
    // Tope seguro de tráfico para evitar avalanchas en niveles altos (100+) y dar calma en nivel 1
    const maxTrafficForLevel = this.level <= 1 ? 1.1 : this.level === 2 ? 1.35 : 1.8;
    const trafficMult = Math.max(0.32, Math.min(maxTrafficForLevel, rawTrafficMult));

    const maxActiveCustomers = this.getMaxActiveCustomers();
    const currentQueueLen = this.customers.filter(
      (cust) => cust.state === 'queuing' || cust.state === 'paying',
    ).length;

    // Bloqueo total de nuevos clientes cuando el local está CERRADO o la fila/aforo alcanzó su tope seguro
    if (this.isOpen) {
      if (this.customers.length < maxActiveCustomers && currentQueueLen < MAX_REGISTER_QUEUE) {
        this.customerSpawnTimer -= dt * timeScale * trafficMult;
        if (this.customerSpawnTimer <= 0) {
          this.spawnCustomer();
          const baseInterval = this.getBaseCustomerSpawnInterval();
          this.customerSpawnTimer = baseInterval + Math.random() * (this.level <= 2 ? 2.5 : 1.9);
        }
      } else {
        this.customerSpawnTimer = Math.max(this.customerSpawnTimer, 1.4);
      }
    } else {
      this.customerSpawnTimer = 2.8;
    }

    // Cobro automático SOLO cuando hay Cajero / Recepcionista contratado (acelera suavemente en hora pico para evitar cuellos de botella)
    const hasCashier = this.hasCashierStaff();
    const cashierEffectiveSpeedLv = Math.max(
      this.principalBakers.master_cashier.speedLevel,
      this.hiredStaff.find((s) => s.role === 'waiter')?.speedLevel ?? 1,
    );
    const activePayingQueue = this.customers.filter(
      (c) => c.state === 'queuing' || c.state === 'paying',
    ).length;
    const queueRushFocusMult = activePayingQueue >= 4 ? 0.86 : 1.0;
    const registerWearMult = this.getEquipmentSpeedMultiplier('register');
    const autoServeDuration = hasCashier
      ? Math.max(
          0.32,
          (getCashierServeSeconds(cashierEffectiveSpeedLv) * queueRushFocusMult) /
            (moraleMult * registerWearMult),
        )
      : 0;

    // Ordenar la fila de caja para evitar amontonamientos: cada cliente ocupa un espacio limpio
    const paySpot = this.getRegisterCustomerPaySpot();
    const payingCount = this.customers.reduce(
      (acc, cust) => acc + (cust.state === 'paying' ? 1 : 0),
      0,
    );
    const queuedSorted = this.customers
      .filter((cust) => cust.state === 'queuing')
      .sort(
        (a, b) =>
          Math.hypot(a.x - paySpot.x, a.z - paySpot.z) -
          Math.hypot(b.x - paySpot.x, b.z - paySpot.z),
      );
    const queueRankById = new Map<string, number>();
    for (let qi = 0; qi < queuedSorted.length; qi++) {
      // Si nadie está en caja (payingCount === 0), el primero de la fila avanza directo al puesto 0
      queueRankById.set(queuedSorted[qi].id, payingCount === 0 ? qi : qi + payingCount);
    }

    // Actualizar cada cliente
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.actionTimer += dt * timeScale;
      c.walkPhase += dt * 5 * timeScale;

      switch (c.state) {
        case 'entering': {
          // Si el local está cerrado, no permitir que clientes que apenas van en la acera/entrada ingresen
          if (!this.isOpen) {
            c.state = 'leaving_happy';
            c.targetX = BAKERY_LAYOUT.entranceOutside.x;
            c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
            break;
          }

          // Garantizar un punto de vitrina/barra libre asignado (sin recalcular ni amontonarse)
          if (Math.abs(c.targetX) < 0.001 && Math.abs(c.targetZ) < 0.001) {
            const assigned = this.resolveBestBrowseTarget(c.desiredProduct, c.id);
            c.targetX = assigned.x;
            c.targetZ = assigned.z;
          }

          const stepRes = this.moveTowardPoint(
            c.x,
            c.z,
            c.targetX,
            c.targetZ,
            c.speed * dt * timeScale,
            0.18,
            true,
          );
          c.x = stepRes.x;
          c.z = stepRes.z;
          if (!stepRes.arrived) {
            c.rotY = stepRes.rotY;
          } else {
            const lookTarget = this.resolveBestBrowseTarget(c.desiredProduct, c.id);
            c.rotY = lookTarget.rotY;
            c.state = 'browsing';
            c.actionTimer = 0;
            c.actionDuration = 1.35;
          }
          break;
        }

        case 'browsing': {
          const pStateNow = this.products[c.desiredProduct];
          // Si estaba esperando horneo y el pan acaba de salir, pasar de inmediato a caja sin seguir esperando
          const readyEarly = Boolean(c.waitingForBake && pStateNow && pStateNow.stock > 0);
          if (readyEarly || c.actionTimer >= c.actionDuration) {
            // Verificar stock y sensibilidad al precio del producto deseado
            const pState = this.products[c.desiredProduct];
            const cfg = PRODUCTS_CATALOG[c.desiredProduct];
            if (pState && cfg && pState.stock > 0) {
              const tier = getPricingTierFromRatio(pState.price, cfg.fairPrice);
              const ratio = pState.price / Math.max(0.5, cfg.fairPrice);
              if (tier === 'premium') {
                const secretTolerance = this.unlockedRewards.has('perkSecretRecipe') ? 0.14 : 0;
                const ratingTolerance = (this.bakeryRating - 3.0) * 0.08;
                const rejectChance = Math.min(
                  0.4,
                  Math.max(0.03, (ratio - 1.1) * 0.62 - ratingTolerance - secretTolerance),
                );
                if (Math.random() < rejectChance) {
                  const cheaperAltId = this.pickBestAlternativeProduct(c, 1.12);
                  if (cheaperAltId) {
                    c.desiredProduct = cheaperAltId;
                    c.state = 'queuing';
                    const nextSlot = this.getQueueSlotPosition(payingCount + queuedSorted.length);
                    c.targetX = nextSlot.x;
                    c.targetZ = nextSlot.z;
                    break;
                  }
                  c.state = 'leaving_angry';
                  c.leaveReason = 'too_expensive';
                  c.targetX = BAKERY_LAYOUT.entranceOutside.x;
                  c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
                  this.economy.customersLost++;
                  this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
                  this.pendingEvents.push({
                    id: `ev_exp_${Date.now()}_${i}`,
                    type: 'angry',
                    eventKey: 'too_expensive',
                    x: c.x,
                    y: 1.55,
                    z: c.z,
                  });
                  break;
                }
              } else if (tier === 'budget' && Math.random() < 0.25) {
                this.popularity = Math.min(100, this.popularity + 1);
              }

              c.waitingForBake = false;
              c.state = 'queuing';
              const nextSlot = this.getQueueSlotPosition(payingCount + queuedSorted.length);
              c.targetX = nextSlot.x;
              c.targetZ = nextSlot.z;
            } else {
              // Elegir inteligentemente otro producto con mejor stock/afinidad antes de impacientarse
              const altId = this.pickBestAlternativeProduct(c, 1.45);
              if (altId) {
                c.desiredProduct = altId;
                c.waitingForBake = false;
                c.state = 'queuing';
                const nextSlot = this.getQueueSlotPosition(payingCount + queuedSorted.length);
                c.targetX = nextSlot.x;
                c.targetZ = nextSlot.z;
              } else {
                const ovenFinishingSoon = this.activeBatches.some(
                  (b) => b.duration - b.elapsed <= 8.5,
                );
                if (ovenFinishingSoon && !c.waitingForBake) {
                  c.waitingForBake = true;
                  c.actionTimer = 0;
                  c.actionDuration = 4.5;
                } else {
                  c.state = 'leaving_angry';
                  c.leaveReason = 'no_stock';
                  c.targetX = BAKERY_LAYOUT.entranceOutside.x;
                  c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
                  this.economy.customersLost++;
                  this.serviceStreak = 0;
                  this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
                  this.emitQuickCustomerReview(c, 'poor', 'no_stock', -0.02, 0);
                }
              }
            }
          }
          break;
        }

        case 'queuing': {
          const rank = queueRankById.get(c.id) ?? 1;
          const slotPos = this.getQueueSlotPosition(rank);
          c.targetX = slotPos.x;
          c.targetZ = slotPos.z;
          const stepRes = this.moveTowardPoint(
            c.x,
            c.z,
            slotPos.x,
            slotPos.z,
            c.speed * 1.06 * dt * timeScale,
            0.18,
            true,
          );
          c.x = stepRes.x;
          c.z = stepRes.z;
          if (!stepRes.arrived) {
            c.rotY = stepRes.rotY;
          } else if (rank === 0) {
            c.rotY = paySpot.rotY;
            c.state = 'paying';
            c.actionTimer = 0;
            c.waitTimer = 0;
            c.actionDuration =
              c.visitMode === 'express_takeaway' ? autoServeDuration * 0.78 : autoServeDuration;
          } else {
            // Mirar hacia la caja mientras aguarda ordenadamente su turno en la fila
            c.rotY = slotPos.rotY;
            const queueDrainMult = hasCashier ? (rank >= 3 ? 0.35 : 0) : rank >= 2 ? 0.75 : 0.45;
            if (queueDrainMult > 0) {
              c.waitTimer += dt * timeScale * queueDrainMult;
              if (c.waitTimer > c.maxPatience * 0.85) {
                c.mood = 'impatient';
              }
              if (c.waitTimer >= c.maxPatience * 1.45) {
                c.state = 'leaving_angry';
                c.leaveReason = 'timeout';
                c.targetX = BAKERY_LAYOUT.entranceOutside.x;
                c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
                this.economy.customersLost++;
                this.popularity = Math.max(0, this.popularity - 1);
                this.serviceStreak = 0;
                this.reputationMetrics.abandonedQueueCount += 1;
                this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
                this.emitQuickCustomerReview(c, 'poor', 'queue_abandoned', -0.03, 0);
              }
            }
          }
          break;
        }

        case 'paying': {
          // Mantener alineado al cliente frente a la caja aunque se haya movido en modo edición
          const payAlign = this.moveTowardPoint(
            c.x,
            c.z,
            paySpot.x,
            paySpot.z,
            c.speed * dt * timeScale,
            0.16,
          );
          c.x = payAlign.x;
          c.z = payAlign.z;
          c.rotY = paySpot.rotY;

          if (hasCashier) {
            // Cobro automático por el Cajero / Recepcionista contratado (más ágil en Caja Rápida / Llevar)
            c.mood = 'happy';
            const effectiveServeDuration =
              c.visitMode === 'express_takeaway' ? autoServeDuration * 0.78 : autoServeDuration;
            if (c.actionTimer >= effectiveServeDuration) {
              this.completeCustomerSale(c, i);
            }
          } else {
            // Sin cajero contratado: margen cómodo para cobrar manualmente sin estrés brusco
            c.waitTimer += dt * timeScale;
            c.mood = c.waitTimer > c.maxPatience * 0.72 ? 'impatient' : 'neutral';
            if (c.waitTimer >= c.maxPatience) {
              c.state = 'leaving_angry';
              c.leaveReason = 'timeout';
              c.targetX = BAKERY_LAYOUT.entranceOutside.x;
              c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
              this.economy.customersLost++;
              this.popularity = Math.max(0, this.popularity - 1);
              this.serviceStreak = 0;
              this.reputationMetrics.abandonedQueueCount += 1;
              this.adjustRegularNeighborLoyalty(c.regularNeighborId, -6, true, false);
              this.emitQuickCustomerReview(c, 'poor', 'slow_wait', -0.03, 0);
            }
          }
          break;
        }

        case 'sitting': {
          const stepRes = this.moveTowardPoint(
            c.x,
            c.z,
            c.targetX,
            c.targetZ,
            c.speed * dt * timeScale,
            0.2,
            true,
          );
          c.x = stepRes.x;
          c.z = stepRes.z;
          if (!stepRes.arrived) {
            c.rotY = stepRes.rotY;
            c.actionTimer = 0;
          } else if (c.actionTimer >= c.actionDuration) {
            this.economy.patioGuestsServed = (this.economy.patioGuestsServed ?? 0) + 1;
            if (c.seatedTableId) {
              this.dirtySalonTable(c.seatedTableId, c.hasSalonCombo ? 0.72 : 0.56);
              this.cleanliness = Math.max(0, this.cleanliness - 1.2);
            }
            c.seatedTableId = null;
            c.state = 'leaving_happy';
            c.targetX = BAKERY_LAYOUT.entranceOutside.x;
            c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
          }
          break;
        }

        case 'leaving_happy':
        case 'leaving_angry': {
          const stepRes = this.moveTowardPoint(
            c.x,
            c.z,
            BAKERY_LAYOUT.entranceOutside.x,
            BAKERY_LAYOUT.entranceOutside.z,
            c.speed * dt * timeScale,
            0.26,
            true,
          );
          c.x = stepRes.x;
          c.z = stepRes.z;
          if (!stepRes.arrived) {
            c.rotY = stepRes.rotY;
          } else {
            this.customers.splice(i, 1);
          }
          break;
        }
      }
    }
  }

  private getAveragePricingDemandMultiplier(): number {
    const orderables = this.getOrderableProductIds();
    if (orderables.length === 0) return 1;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < orderables.length; i++) {
      const pid = orderables[i];
      const st = this.products[pid];
      const cfg = PRODUCTS_CATALOG[pid];
      if (!st || !cfg) continue;
      const tier = getPricingTierFromRatio(st.price, cfg.fairPrice);
      sum += tier === 'budget' ? 1.16 : tier === 'premium' ? 0.88 : 1.0;
      count++;
    }
    return count > 0 ? sum / count : 1;
  }

  private findFreeSalonTable(
    customer?: CustomerEntity,
  ): { id: MovableObjectId; x: number; z: number } | null {
    const occupied = new Set<MovableObjectId>();
    for (let i = 0; i < this.customers.length; i++) {
      const tid = this.customers[i].seatedTableId;
      if (tid) occupied.add(tid);
    }

    const seenIds = new Set<MovableObjectId>();
    const candidates: Array<{ id: MovableObjectId; x: number; z: number; isVip: boolean }> = [];
    for (const [id, tf] of this.placedObjects.entries()) {
      if (occupied.has(id) || seenIds.has(id)) continue;
      const base = getBaseMovableId(id);
      if (
        base === 'objCafeTable' ||
        base === 'objOakBistroTable' ||
        base === 'objRoundCafeTable' ||
        base === 'objCushionedBooth' ||
        base === 'station_table_0' ||
        base === 'station_table_1' ||
        base === 'station_table_2' ||
        base === 'zone_vip_tables'
      ) {
        const center = getObjectWorldCenter(id, tf);
        seenIds.add(id);
        candidates.push({
          id,
          x: center.x,
          z: center.z,
          isVip:
            base === 'zone_vip_tables' ||
            base === 'station_table_1' ||
            base === 'station_table_2' ||
            base === 'objCushionedBooth',
        });
      }
    }
    if (candidates.length === 0) return null;

    const wantsVip = Boolean(customer && (customer.isSpecialVip || customer.tier === 'critic'));
    const payRef = this.getRegisterCustomerPaySpot();
    const refX = customer?.x ?? payRef.x;
    const refZ = customer?.z ?? payRef.z;

    candidates.sort((a, b) => {
      if (wantsVip && a.isVip !== b.isVip) return a.isVip ? -1 : 1;
      const da = Math.hypot(a.x - refX, a.z - refZ);
      const db = Math.hypot(b.x - refX, b.z - refZ);
      return da - db;
    });

    const best = candidates[0];
    return { id: best.id, x: best.x, z: best.z };
  }

  private hasAnySalonTables(): boolean {
    if (this.level < SALON_SEATING_UNLOCK_LEVEL) return false;
    for (const id of this.placedObjects.keys()) {
      const base = getBaseMovableId(id);
      if (
        base === 'objCafeTable' ||
        base === 'objOakBistroTable' ||
        base === 'objRoundCafeTable' ||
        base === 'objCushionedBooth' ||
        base === 'station_table_0' ||
        base === 'station_table_1' ||
        base === 'station_table_2' ||
        base === 'zone_vip_tables'
      ) {
        return true;
      }
    }
    return false;
  }

  private spawnCustomer(): void {
    const cast = BAKERY_CAST[Math.floor(Math.random() * BAKERY_CAST.length)];
    const cityMarket = getCityMarketProfile(this.currentCountryCode);
    const orderableProds = this.getOrderableProductIds();
    let desired: ProductId =
      orderableProds[Math.floor(Math.random() * orderableProds.length)] ?? 'baguette';

    // Personalidad, antojos locales y preferencias sutiles por ciudad
    const sweetCandidates = orderableProds.filter(
      (pid) =>
        pid === 'croissant' ||
        pid === 'canela' ||
        pid === 'brioche' ||
        pid === 'tarta' ||
        pid === 'pan_chocolate' ||
        pid.startsWith('recipe_'),
    );
    const drinkCandidates = orderableProds.filter((pid) =>
      Boolean(PRODUCTS_CATALOG[pid]?.isBeverage),
    );
    const artisanCandidates = orderableProds.filter(
      (pid) =>
        !PRODUCTS_CATALOG[pid]?.isBeverage &&
        !sweetCandidates.includes(pid),
    );
    const localSignatureId = getCountryRecipeId(this.currentCountryCode);
    const hasLocalSignature = orderableProds.includes(localSignatureId);

    const repSummary = this.getReputationSummarySnapshot();
    const seasonTheme = getSeasonalThemeForDay(this.dayNumber, this.currentCountryCode);
    const seasonalOrderables = orderableProds.filter((pid) =>
      isProductInSeason(pid, seasonTheme, this.currentCountryCode),
    );

    // Matiz de demanda local y estacional antes de tirar personalidad especial
    if (seasonalOrderables.length > 0 && Math.random() < 0.28) {
      desired = seasonalOrderables[Math.floor(Math.random() * seasonalOrderables.length)];
    } else if (hasLocalSignature && Math.random() < Math.min(0.32, 0.14 * cityMarket.signatureBias)) {
      desired = localSignatureId;
    } else if (
      cityMarket.artisanBias > 1.12 &&
      artisanCandidates.length > 0 &&
      Math.random() < 0.28 * (cityMarket.artisanBias - 0.8)
    ) {
      desired = artisanCandidates[Math.floor(Math.random() * artisanCandidates.length)];
    }

    const birthdayThreshold = 0.095 + (seasonTheme.guestPersonalityBias === 'birthday' ? 0.045 : 0);
    const sweetThreshold =
      birthdayThreshold +
      Math.min(0.24, 0.16 * cityMarket.sweetBias) +
      (seasonTheme.guestPersonalityBias === 'sweet_craving' ? 0.055 : 0);
    const coffeeThreshold =
      sweetThreshold +
      Math.min(0.22, 0.12 * cityMarket.coffeeBias) +
      (seasonTheme.guestPersonalityBias === 'coffee_lover' ? 0.06 : 0);
    const foodieThreshold = Math.min(
      0.82,
      coffeeThreshold +
        0.12 * Math.max(1, cityMarket.tipMult) +
        repSummary.demandingBonusPct * 0.003 +
        (seasonTheme.guestPersonalityBias === 'generous_foodie' ? 0.05 : 0),
    );

    const roll = Math.random();
    let personality: CustomerPersonality | null = null;
    if (roll < birthdayThreshold) {
      personality = 'birthday';
      const partyTreat =
        sweetCandidates.find((p) => p === 'tarta' || p === 'brioche') ??
        sweetCandidates[Math.floor(Math.random() * sweetCandidates.length)];
      if (partyTreat) desired = partyTreat;
    } else if (roll < sweetThreshold && sweetCandidates.length > 0) {
      personality = 'sweet_craving';
      desired = sweetCandidates[Math.floor(Math.random() * sweetCandidates.length)];
    } else if (roll < coffeeThreshold && drinkCandidates.length > 0) {
      personality = 'coffee_lover';
      desired = drinkCandidates[Math.floor(Math.random() * drinkCandidates.length)];
    } else if (roll < foodieThreshold) {
      personality = 'generous_foodie';
    }

    const itemPatiencePct = this.getPlacedItemStatBonusPct('patience');
    const cashierCarryLv = Math.max(
      this.principalBakers.master_cashier.carryLevel,
      this.hiredStaff.find((s) => s.role === 'waiter')?.capacityLevel ?? 1,
    );
    const cashierQueuePatiencePct = this.hasCashierStaff()
      ? getCashierQueuePatienceBonusPct(cashierCarryLv)
      : 0;
    const cafePatienceBonusSec =
      (this.upgrades.cafeSeating ?? 0) * 1.4 +
      this.unlockedFloorZones.size * 1.5 +
      this.expansionLevel * 1.2 +
      cityMarket.patienceBonusSec;
    const vipBoostChance =
      (this.unlockedFloorZones.has('vip_tables_zone') ? 0.22 : 0) +
      (this.activeBoosts.vipMagnet > 0 ? 0.25 : 0) +
      repSummary.demandingBonusPct * 0.004;
    const promotedVip = vipBoostChance > 0 && Math.random() < vipBoostChance;
    const resolvedTier: CustomerTier =
      cast.tier === 'critic' || promotedVip ? 'critic' : (cast.tier ?? 'regular');
    const cityCoatPick =
      cityMarket.pedestrianCoats[Math.floor(Math.random() * cityMarket.pedestrianCoats.length)];

    // Decidir si el cliente viene en modo 'Caja Rápida / Llevar' o 'Consumo en Local'
    let visitMode: CustomerVisitMode = 'express_takeaway';
    if (this.hasAnySalonTables()) {
      const isDrinkOrder = Boolean(PRODUCTS_CATALOG[desired]?.isBeverage);
      const isPastryOrder =
        desired === 'tarta' ||
        desired === 'brioche' ||
        desired === 'canela' ||
        desired === 'croissant' ||
        desired === 'pan_chocolate';
      let dineInChance = 0.36;
      if (isDrinkOrder || personality === 'coffee_lover') dineInChance += 0.34;
      if (isPastryOrder || personality === 'birthday' || personality === 'sweet_craving') {
        dineInChance += 0.2;
      }
      if (resolvedTier === 'critic' || promotedVip) dineInChance += 0.16;
      if (this.unlockedFloorZones.has('coffee_bar') || this.unlockedFloorZones.has('vip_tables_zone')) {
        dineInChance += 0.1;
      }
      if (this.rushHourActive) dineInChance -= 0.16;
      dineInChance = Math.max(0.22, Math.min(0.82, dineInChance));
      visitMode = Math.random() < dineInChance ? 'dine_in' : 'express_takeaway';
    }

    const browseSpot = this.resolveBestBrowseTarget(desired);
    const modeSpeedFactor = visitMode === 'express_takeaway' ? 1.09 : 0.96;

    // 1) Vecino habitual de esta ciudad (~26% de probabilidad si no está ya dentro del local)
    const activeRegularIds = new Set(
      this.customers.map((cust) => cust.regularNeighborId).filter(Boolean),
    );
    const availableRegulars = this.getCityRegularNeighbors().filter(
      (reg) => !activeRegularIds.has(reg.id),
    );
    const pickedRegular =
      availableRegulars.length > 0 && Math.random() < 0.26
        ? availableRegulars[Math.floor(Math.random() * availableRegulars.length)]
        : null;
    let regularCustomOrder = false;
    if (pickedRegular) {
      pickedRegular.lastSeenDay = this.dayNumber;
      if (
        pickedRegular.loyaltyLevel >= 2 &&
        this.isProductOrderable(pickedRegular.favoriteProductId) &&
        Math.random() < 0.58
      ) {
        desired = pickedRegular.favoriteProductId;
        regularCustomOrder = true;
      }
    }

    // 2) Atracción de la Pizarra de Especial del Día (prioriza productos en vitrina para evitar merma)
    const boardState = this.getDailySpecialBoardState();
    const stockedBoardIds = boardState.productIds.filter(
      (pid) => this.isProductOrderable(pid) && (this.products[pid]?.stock ?? 0) > 0,
    );
    let attractedBySpecialBoard = false;
    if (stockedBoardIds.length > 0 && !regularCustomOrder) {
      const hasSurplusOnBoard = stockedBoardIds.some((pid) => (this.products[pid]?.stock ?? 0) >= 4);
      const attractChance = hasSurplusOnBoard ? 0.44 : 0.34;
      if (Math.random() < attractChance) {
        desired = stockedBoardIds[Math.floor(Math.random() * stockedBoardIds.length)];
        attractedBySpecialBoard = true;
        this.dailySpecialBoard.attractedCountToday += 1;
      }
    }

    // 3) Remate de último tramo (-30%): atrae compradores para rescatar piezas antes de merma
    let boughtClearance = false;
    const stockedClearanceIds = Array.from(this.activeClearanceProductIds).filter(
      (pid) => this.isProductOrderable(pid) && (this.products[pid]?.stock ?? 0) >= 1,
    );
    if (stockedClearanceIds.length > 0 && !regularCustomOrder) {
      if (Math.random() < (attractedBySpecialBoard ? 0.38 : 0.56)) {
        stockedClearanceIds.sort(
          (a, b) => this.getProductFreshnessRiskPct(b) - this.getProductFreshnessRiskPct(a),
        );
        desired = stockedClearanceIds[0];
        boughtClearance = true;
      }
    } else if (this.activeClearanceProductIds.has(desired) && (this.products[desired]?.stock ?? 0) >= 1) {
      boughtClearance = true;
    }

    const finalTier: CustomerTier = pickedRegular ? 'frequent' : resolvedTier;
    const finalBrowseSpot = this.resolveBestBrowseTarget(desired);

    this.customers.push({
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: BAKERY_LAYOUT.entranceOutside.x + (Math.random() - 0.5) * 0.8,
      z: BAKERY_LAYOUT.entranceOutside.z,
      targetX: finalBrowseSpot.x,
      targetZ: finalBrowseSpot.z,
      rotY: 0,
      speed:
        (1.2 + Math.random() * 0.3) *
        Math.min(1.12, Math.max(0.94, cityMarket.streetPace)) *
        modeSpeedFactor *
        (boughtClearance ? 1.14 : 1),
      state: 'entering',
      mood: 'neutral',
      tier: finalTier,
      isSpecialVip: !pickedRegular && finalTier === 'critic' && promotedVip,
      desiredProduct: desired,
      carriedProduct: null,
      waitTimer: 0,
      maxPatience: Math.max(
        20,
        Math.round(
          (32 + cafePatienceBonusSec) *
            (1 + (itemPatiencePct + cashierQueuePatiencePct) / 100) *
            repSummary.patienceFactor,
        ),
      ),
      actionTimer: 0,
      actionDuration: (visitMode === 'express_takeaway' ? 0.88 : 1.48) * (boughtClearance ? 0.84 : 1),
      seatIndex: -1,
      coatColor: pickedRegular
        ? pickedRegular.coatColor
        : personality === 'birthday'
          ? 0xf59e0b
          : cityCoatPick,
      hairColor: pickedRegular ? pickedRegular.hairColor : 0x27272a,
      walkPhase: 0,
      castNameEs: pickedRegular ? pickedRegular.nameEs : cast.nameEs,
      castNameEn: pickedRegular ? pickedRegular.nameEn : cast.nameEn,
      personality,
      visitMode,
      attractedBySpecialBoard,
      regularNeighborId: pickedRegular?.id,
      regularLoyaltyLevel: pickedRegular?.loyaltyLevel,
      regularCustomOrder,
      boughtClearance,
    });
  }

  // ==========================================
  // BUCLE PRINCIPAL DE ACTUALIZACIÓN
  // ==========================================

  update(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);

    // 1. Reloj de 24 horas y ciclo de luz
    this.update24HourClock(dt);

    // 1b. Clima dinámico (Soleado / Lluvia / Festival), Horneo Perfecto QTE, Hora Pico, Críticos VIP y Exportación
    this.updateDynamicWeather(dt);
    this.updatePerfectBakeQte(dt);
    this.updateRushHourAndVipCritic(dt);
    this.updateGlobalExportOrders(dt);
    if (this.festiveStreakRemaining > 0 && this.speed > 0) {
      this.festiveStreakRemaining = Math.max(0, this.festiveStreakRemaining - dt);
    }
    // Progreso pasivo de mini-metas del turno (vitrina surtida y limpieza activa)
    if (this.isOpen && this.speed > 0 && this.shiftMiniGoals.length > 0) {
      if (this.getTotalOrderableStock() >= 4) {
        this.advanceShiftMiniGoal('keep_stocked', dt);
      }
      if (this.cleanliness >= 80) {
        this.advanceShiftMiniGoal('clean_streak', dt);
      }
    }
    if (
      this.serviceStreak > 0 &&
      this.getTotalOrderableStock() <= 0 &&
      this.activeBatches.length === 0
    ) {
      this.serviceStreak = 0;
    }

    // 2. Ladrón y alertas antirrobo
    this.updateThief(dt);

    // 3. Encargos especiales / catering (desbloqueado en Nivel 4 — jamás corre en pausa y escala justo en 2x/3x)
    if (this.level >= CATERING_UNLOCK_LEVEL) {
      if (this.cateringOrder) {
        const cateringTimeScale =
          this.speed === 0 ? 0 : this.speed === 3 ? 1.85 : this.speed === 2 ? 1.4 : 1;
        if (cateringTimeScale > 0) {
          this.cateringOrder.timeRemaining -= dt * cateringTimeScale;
        }
        if (this.cateringOrder.timeRemaining <= 0) {
          this.cateringOrder = null;
          this.cateringSpawnTimer = 60 + Math.random() * 60;
          this.setNotice('El Encargo Especial de la ciudad ha caducado.');
        }
      } else if (this.isOpen) {
        // Solo generar nuevos encargos cuando la panadería esté ABIERTA
        this.cateringSpawnTimer -= dt * (this.speed > 0 ? this.speed : 0);
        if (this.cateringSpawnTimer <= 0) {
          this.spawnCateringOrder();
        }
      }
    }

    // 4. Hornos y lotes en cocción con 'Punto Dorado' y ventana de merma (o retiro automático del panadero según su descanso)
    const simStep = dt * (this.speed > 0 ? this.speed : 0);
    for (let i = this.activeBatches.length - 1; i >= 0; i--) {
      const b = this.activeBatches[i];
      if (b.elapsed < b.duration) {
        b.elapsed = Math.min(b.duration, b.elapsed + simStep);
        b.bakeStage = b.elapsed >= b.duration ? 'golden' : 'baking';
      } else {
        const goldenWin = Math.max(2, b.goldenWindowSec ?? 6.8);
        const burnWin = Math.max(3, b.burnWindowSec ?? 6.0);
        const nextHold = (b.holdElapsed ?? 0) + simStep;
        b.holdElapsed = nextHold;
        b.bakeStage = nextHold <= goldenWin ? 'golden' : 'overbaking';

        const hasBaker = this.hasBakerStaff();
        if (hasBaker) {
          const energyPct = Math.max(0, Math.min(100, this.staffEnergy));
          const bakerPullDelay =
            energyPct >= 78
              ? 1.1
              : energyPct >= 55
                ? 2.4 + ((100 - energyPct) / 45) * 3.8
                : 6.2 + ((55 - energyPct) / 55) * 4.4;
          if (nextHold >= bakerPullDelay) {
            this.finalizeOvenBatch(i, 'baker');
            continue;
          }
        }
        if (nextHold >= goldenWin + burnWin) {
          this.finalizeOvenBatch(i, 'auto_burn');
        }
      }
    }

    // 5. Personal contratado automatizado (Panadero, Cajero/Mesero, Velador Nocturno)
    this.updateStaff(dt);

    // 6. Clientes, pedidos para llevar, delivery parking, máquinas expendedoras, frescura/merma, higiene de mesas e inspección sanitaria
    this.updateCustomers(dt);
    this.updateTakeaway(dt);
    this.updateDeliveryRiders(dt);
    this.updateVendingMachines(dt);
    this.updateProductFreshnessAndWaste(dt);
    if (this.speed > 0) {
      const decay = this.getCleanlinessDecayPerSec();
      if (decay > 0) {
        this.cleanliness = Math.max(0, this.cleanliness - decay * dt * this.speed);
      }
      this.updateSalonTableTrafficDirt(dt * this.speed);
      this.updateHygieneInspection(dt * this.speed);
    }

    // 7. Temporizadores de potenciadores
    if (this.activeBoosts.doubleRevenue > 0) {
      this.activeBoosts.doubleRevenue = Math.max(0, this.activeBoosts.doubleRevenue - dt);
    }
    if (this.activeBoosts.turboOven > 0) {
      this.activeBoosts.turboOven = Math.max(0, this.activeBoosts.turboOven - dt);
    }
    if (this.activeBoosts.vipMagnet > 0) {
      this.activeBoosts.vipMagnet = Math.max(0, this.activeBoosts.vipMagnet - dt);
    }
    if (this.pendingEvents.length > 60) {
      this.pendingEvents.splice(0, this.pendingEvents.length - 60);
    }
  }

  pullOvenBatch(target?: number | string): {
    pulled: boolean;
    stage: OvenBakeStage | null;
    goldenBonusMoney: number;
    wasteUnits: number;
  } {
    let idx = -1;
    if (typeof target === 'string') {
      idx = this.activeBatches.findIndex((b) => b.id === target && b.elapsed >= b.duration);
    } else if (typeof target === 'number') {
      idx = this.activeBatches.findIndex((b) => b.ovenIndex === target && b.elapsed >= b.duration);
    } else {
      // Priorizar la charola en riesgo ('overbaking') y luego la más cercana a pasarse en 'golden'
      let bestScore = -Infinity;
      for (let i = 0; i < this.activeBatches.length; i++) {
        const b = this.activeBatches[i];
        if (b.elapsed < b.duration) continue;
        const stg = getOvenBatchStage(b);
        const score = (stg === 'overbaking' ? 1000 : 0) + (b.holdElapsed ?? 0);
        if (score > bestScore) {
          bestScore = score;
          idx = i;
        }
      }
    }
    if (idx < 0) {
      return { pulled: false, stage: null, goldenBonusMoney: 0, wasteUnits: 0 };
    }
    return this.finalizeOvenBatch(idx, 'player');
  }

  private finalizeOvenBatch(
    batchIndex: number,
    source: 'player' | 'baker' | 'auto_burn',
  ): { pulled: boolean; stage: OvenBakeStage | null; goldenBonusMoney: number; wasteUnits: number } {
    const b = this.activeBatches[batchIndex];
    if (!b) {
      return { pulled: false, stage: null, goldenBonusMoney: 0, wasteUnits: 0 };
    }
    const maxStock = this.getMaxStockPerProduct();
    const stage: OvenBakeStage = source === 'auto_burn' ? 'overbaking' : getOvenBatchStage(b);
    this.lastBatchFinishMs = Date.now();
    const pState = this.products[b.productId];
    let goldenBonusMoney = 0;
    let totalWasteUnits = 0;

    if (pState) {
      const hasBaker = this.hasBakerStaff();
      const bakerCapLv = Math.max(
        this.principalBakers.master_baker.carryLevel,
        this.hiredStaff.find((s) => s.role === 'baker')?.capacityLevel ?? 1,
      );
      const trayExtra = hasBaker ? getBakerTrayExtraBreads(bakerCapLv) : 0;
      const coldCaseExtra =
        this.unlockedFloorZones.has('cold_pastry_case') &&
        (b.productId === 'tarta' || b.productId === 'brioche' || b.productId === 'canela')
          ? 1
          : 0;
      const rawTarget = b.batchSize + trayExtra + coldCaseExtra;
      const overbakeLoss =
        stage === 'overbaking'
          ? source === 'auto_burn'
            ? Math.max(1, Math.ceil(rawTarget * 0.45))
            : Math.max(1, Math.floor(rawTarget * 0.25))
          : 0;
      const producedTarget = Math.max(1, rawTarget - overbakeLoss);
      const prevStock = pState.stock;
      const stockRes = adjustStockSafe(pState.stock, producedTarget, maxStock);
      pState.stock = stockRes.next;

      const overflowUnits = Math.max(0, producedTarget - Math.max(0, stockRes.actualDelta));
      totalWasteUnits = overbakeLoss + overflowUnits;
      const unitCost =
        Math.round((PRODUCTS_CATALOG[b.productId]?.fairPrice ?? 3) * 0.42 * 100) / 100;
      if (totalWasteUnits > 0) {
        const wasteCostAdded = Math.round(totalWasteUnits * unitCost * 100) / 100;
        this.dayWasteUnits += totalWasteUnits;
        this.dayWasteCost = Math.round((this.dayWasteCost + wasteCostAdded) * 100) / 100;
        this.recordProductWaste(b.productId, totalWasteUnits, wasteCostAdded);
        if (overbakeLoss > 0) {
          this.accumulateEquipmentWear('ovens', 1.85);
          this.setNoticeSpec('oven_overbaked_waste', {
            productId: b.productId,
            waste: overbakeLoss,
            wasteCost: Math.round(overbakeLoss * unitCost * 100) / 100,
          });
        }
      }

      if (stockRes.ok && stockRes.actualDelta > 0) {
        const prevAge = this.productStockAgeSec[b.productId] ?? 0;
        this.productStockAgeSec[b.productId] =
          pState.stock > 0 ? (prevStock * prevAge) / pState.stock : 0;

        let goldenUnitsAdded = 0;
        if (stage === 'golden') {
          if (source === 'player') {
            goldenUnitsAdded = Math.max(1, Math.ceil(stockRes.actualDelta * 0.5));
            goldenBonusMoney =
              Math.round((PRODUCTS_CATALOG[b.productId]?.fairPrice ?? 3) * 0.35 * 100) / 100;
          } else if (hasBaker) {
            const goldenChancePct = Math.max(
              38,
              getBakerGoldenChancePct(this.principalBakers.master_baker.charismaLevel),
            );
            if (Math.random() * 100 < goldenChancePct) {
              goldenUnitsAdded = Math.max(1, Math.floor(stockRes.actualDelta * 0.45));
            }
          }
        }
        if (goldenUnitsAdded > 0) {
          pState.goldenStock = Math.min(
            pState.stock,
            (pState.goldenStock ?? 0) + goldenUnitsAdded,
          );
          this.recordProductGoldenBaked(b.productId, goldenUnitsAdded);
        } else {
          pState.goldenStock = Math.min(pState.stock, pState.goldenStock ?? 0);
        }

        if (goldenBonusMoney > 0) {
          this.money = Math.round((this.money + goldenBonusMoney) * 100) / 100;
          this.dayTipsEarned = Math.round((this.dayTipsEarned + goldenBonusMoney) * 100) / 100;
          this.dayGrossSales = Math.round((this.dayGrossSales + goldenBonusMoney) * 100) / 100;
          this.economy.totalRevenue =
            Math.round((this.economy.totalRevenue + goldenBonusMoney) * 100) / 100;
          this.addXp(3);
          this.setNoticeSpec('golden_pull_bonus', {
            productId: b.productId,
            goldenUnits: goldenUnitsAdded,
            bonus: goldenBonusMoney,
          });
        }

        this.economy.batchesBaked++;
        this.accumulateEquipmentWear('ovens', 1.35);
        this.accumulateEquipmentWear('displays', 0.35);
        this.economy.totalBreadsBaked += stockRes.actualDelta;
        this.careerBreadsBaked = Math.max(
          this.careerBreadsBaked + stockRes.actualDelta,
          this.economy.totalBreadsBaked,
        );
        this.addXp(6);
        const ovenPos = this.getOvenWorldPos(b.ovenIndex);
        this.pendingEvents.push({
          id: `bake_done_${Date.now()}_${b.ovenIndex}`,
          type: 'bake_done',
          x: ovenPos.x,
          y: 1.5,
          z: ovenPos.z,
          amount: stockRes.actualDelta,
          eventKey: goldenUnitsAdded > 0 ? 'bake_done_golden' : 'bake_done',
          eventParams: {
            productId: b.productId,
            count: stockRes.actualDelta,
            ovenIndex: b.ovenIndex,
            isGolden: goldenUnitsAdded > 0 ? 1 : 0,
          },
        });
        if (hasBaker) {
          this.bakerPendingRestock = true;
        }
        if (overflowUnits > 0 && overbakeLoss === 0 && this.wasteNoticeCooldown <= 0) {
          this.setNotice(
            `Merma por sobrecupo: ${overflowUnits} ${PRODUCTS_CATALOG[b.productId].shortName} se perdieron al llenarse la vitrina.`,
          );
          this.wasteNoticeCooldown = 18;
        }
        if (
          stage === 'golden' &&
          !this.perfectBakeOpportunity &&
          this.perfectBakeCooldown <= 0 &&
          Math.random() < 0.42
        ) {
          this.perfectBakeOpportunity = {
            id: `qte_${Date.now()}_${b.ovenIndex}`,
            ovenIndex: b.ovenIndex,
            productId: b.productId,
            remainingSeconds: 5.0,
            totalSeconds: 5.0,
          };
        }
        this.checkSecretRecipeUnlocks();
      } else if (overbakeLoss === 0) {
        this.setNotice(
          `Merma: vitrina llena para ${PRODUCTS_CATALOG[b.productId].shortName} (${pState.stock}/${maxStock}), se perdió la tanda.`,
        );
      }
    }
    this.activeBatches.splice(batchIndex, 1);
    return { pulled: true, stage, goldenBonusMoney, wasteUnits: totalWasteUnits };
  }

  private updateSalonTableTrafficDirt(simDt: number): void {
    if (!this.isOpen || this.customers.length === 0) return;
    this.tableTrafficDirtTimer += simDt;
    if (this.tableTrafficDirtTimer < 16) return;
    this.tableTrafficDirtTimer = 0;

    // Tráfico continuo puede ensuciar levemente alguna mesa colocada aunque pocos clientes se sienten
    if (this.customers.length >= 2 && Math.random() < 0.45) {
      const tableIds: MovableObjectId[] = [];
      for (const id of this.placedObjects.keys()) {
        const base = getBaseMovableId(id);
        if (
          base === 'objCafeTable' ||
          base === 'objOakBistroTable' ||
          base === 'objRoundCafeTable' ||
          base === 'objCushionedBooth' ||
          base === 'station_table_0' ||
          base === 'station_table_1' ||
          base === 'station_table_2' ||
          base === 'zone_vip_tables'
        ) {
          tableIds.push(id);
        }
      }
      if (tableIds.length > 0) {
        const pick = tableIds[Math.floor(Math.random() * tableIds.length)];
        this.dirtySalonTable(pick, 0.42);
      }
    }
  }

  private updateHygieneInspection(simDt: number): void {
    this.hygieneInspectionCooldown = Math.max(0, this.hygieneInspectionCooldown - simDt);

    if (this.hygieneInspectionStatus === 'passed' || this.hygieneInspectionStatus === 'failed') {
      this.hygieneInspectionTimer = Math.max(0, this.hygieneInspectionTimer - simDt);
      if (this.hygieneInspectionTimer <= 0) {
        this.hygieneInspectionStatus = 'none';
      }
      return;
    }

    if (this.hygieneInspectionStatus === 'warning') {
      this.hygieneInspectionTimer = Math.max(0, this.hygieneInspectionTimer - simDt);
      if (this.hygieneInspectionTimer <= 0) {
        const effective = this.getEffectiveCleanliness();
        const dirtyCount = this.getDirtyTableIds().length;
        const passed = effective >= 78 && dirtyCount <= 1;
        this.hygieneInspectionNonce++;
        if (passed) {
          this.hygieneInspectionStatus = 'passed';
          this.hygieneInspectionTimer = 7;
          this.hygieneInspectionsPassed++;
          this.addXp(6);
          this.popularity = Math.min(100, this.popularity + 2);
          this.bakeryRating = Math.min(5, Math.round((this.bakeryRating + 0.06) * 100) / 100);
          this.reputationMetrics.freshServiceCount += 1;
          const featured = this.dailyFeaturedProductId ?? 'baguette';
          this.pushReputationReviewEntry(
            'great',
            'hygiene_inspection_pass',
            'Inspector Local',
            'Health Inspector',
            featured,
            0.06,
          );
          this.setNoticeSpec('inspection_passed', { xp: 6 });
        } else {
          this.hygieneInspectionStatus = 'failed';
          this.hygieneInspectionTimer = 8;
          this.hygieneInspectionsFailed++;
          const actualFine = Math.min(Math.max(0, Math.round(this.money)), this.hygieneInspectionFine);
          if (actualFine > 0) {
            this.money = Math.max(0, Math.round((this.money - actualFine) * 100) / 100);
            this.economy.totalOperatingCost += actualFine;
          }
          this.popularity = Math.max(10, this.popularity - 4);
          this.bakeryRating = Math.max(1, Math.round((this.bakeryRating - 0.12) * 100) / 100);
          const featured = this.dailyFeaturedProductId ?? 'baguette';
          this.pushReputationReviewEntry(
            'poor',
            'hygiene_inspection_fail',
            'Inspector Local',
            'Health Inspector',
            featured,
            -0.12,
          );
          this.setNoticeSpec('inspection_failed', { fine: actualFine > 0 ? actualFine : this.hygieneInspectionFine });
        }
        this.hygieneInspectionCooldown = 105;
      }
      return;
    }

    // Disparar inspección sorpresa si el local descuidó higiene o aleatoriamente en horas activas
    if (!this.isOpen || this.hygieneInspectionCooldown > 0) return;
    const effective = this.getEffectiveCleanliness();
    const dirtyCount = this.getDirtyTableIds().length;
    const neglected = effective < 72 || dirtyCount >= 2;
    const triggerChancePerSec =
      effective < 50 || dirtyCount >= 3
        ? 0.08
        : neglected
          ? 0.032
          : this.customers.length >= 2
            ? 0.004
            : 0;
    if (triggerChancePerSec > 0 && Math.random() < triggerChancePerSec * simDt) {
      this.hygieneInspectionStatus = 'warning';
      this.hygieneInspectionTimer = 16;
      this.hygieneInspectionFine = Math.max(
        18,
        Math.min(260, Math.round(20 + this.level * 5.5 + this.money * 0.08)),
      );
      this.hygieneInspectionNonce++;
      this.setNoticeSpec('inspection_warning', {
        seconds: 16,
        fine: this.hygieneInspectionFine,
      });
    }
  }

  /** Ventas automáticas discretas de máquinas expendedoras (interior, terraza o banqueta) */
  private updateVendingMachines(dt: number): void {
    if (!this.isOpen || this.speed <= 0) return;
    const placedVendingIds: MovableObjectId[] = [];
    for (const id of this.placedObjects.keys()) {
      if (getBaseMovableId(id) === 'machVendingSnacks') {
        placedVendingIds.push(id);
      }
    }
    if (placedVendingIds.length === 0) return;

    this.vendingSaleTimer -= dt * this.speed;
    if (this.vendingSaleTimer > 0) return;

    const paceDivisor = Math.min(2.4, 1 + (placedVendingIds.length - 1) * 0.45);
    this.vendingSaleTimer = (18 + Math.random() * 7) / paceDivisor;

    const chosenId = placedVendingIds[this.vendingCycleIndex % placedVendingIds.length];
    this.vendingCycleIndex++;
    const tf = this.placedObjects.get(chosenId);
    if (!tf) return;

    const zone = this.getGridZone(tf.gx, tf.gz);
    const outdoorTrafficMult = zone === 'sidewalk' || zone === 'patio_left' || zone === 'patio_right' ? 1.15 : 1.0;
    const cityIdx = Math.max(
      0,
      WORLD_CITIES.findIndex((c) => c.code === this.currentCountryCode),
    );
    const cityMult = 1 + cityIdx * 0.14;
    const revMult = this.activeBoosts.doubleRevenue > 0 ? 2 : 1;
    const saleAmount =
      Math.round((4.0 + this.level * 0.75) * cityMult * outdoorTrafficMult * revMult * 100) / 100;

    this.money = Math.round((this.money + saleAmount) * 100) / 100;
    this.economy.totalRevenue = Math.round((this.economy.totalRevenue + saleAmount) * 100) / 100;
    this.dayVendingSales = Math.round((this.dayVendingSales + saleAmount) * 100) / 100;
    this.dayGrossSales = Math.round((this.dayGrossSales + saleAmount) * 100) / 100;

    const center = getObjectWorldCenter(chosenId, tf);
    this.pendingEvents.push({
      id: `vending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'vending_sale',
      x: center.x,
      y: zone === 'sidewalk' ? 1.65 : 1.55,
      z: center.z,
      amount: saleAmount,
      eventKey: 'vending_sale',
    });
  }

  // ==========================================
  // HELPERS, GETTERS & SNAPSHOT
  // ==========================================

  addXp(amount: number): void {
    const prestigeMult =
      1 + (this.getPrestigeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const scaled = Math.max(1, Math.round(amount * prestigeMult));
    const req = getXpRequiredForLevel(this.level);

    // Una vez conquistada la ciudad en Nivel 6, el jugador decide cuándo mudarse
    if (this.cityMastered && this.level >= MAX_CITY_LEVEL) {
      this.xp = req;
      return;
    }

    // En Niveles 1–6, llenar la barra al 100% desbloquea el Duelo de Nivel (no sube automático)
    if (this.level <= MAX_CITY_LEVEL) {
      const wasReady = this.xp >= req;
      this.xp = Math.min(req, this.xp + scaled);
      if (!wasReady && this.xp >= req) {
        this.duelTriggerNonce++;
        this.setNotice(
          this.level >= MAX_CITY_LEVEL
            ? '¡Barra de XP llena! Toca DUELO DE NIVEL para el Duelo Final de la Ciudad.'
            : `¡Barra de XP llena! Toca DUELO DE NIVEL para ascender al Nivel ${this.level + 1}.`,
        );
      }
      return;
    }

    this.xp += scaled;
    if (this.xp >= req) {
      this.xp -= req;
      this.level++;
      this.syncLevelUnlocks();
      this.setNotice(`¡NIVEL ${this.level} ALCANZADO!`);
    }
  }

  setNotice(msg: string): void {
    this.lastNotice = msg;
    this.lastNoticeSpec = null;
  }

  setNoticeSpec(key: string, params?: Record<string, string | number>): void {
    this.lastNoticeSpec = { key, params };
    this.lastNotice = null;
  }

  toggleOpen(): void {
    this.isOpen = !this.isOpen;
    if (!this.isOpen) {
      // 1. Resetear el temporizador de clientes a un valor fresco para que no spawnee instantáneamente al abrir
      this.customerSpawnTimer = 2.5;

      // 2. Si no hay pedido de delivery en curso, congelar temporizadores de nuevos pedidos
      if (!this.activeTakeawayOrder) {
        this.takeawaySpawnTimer = 35;
      }
      if (!this.cateringOrder) {
        this.cateringSpawnTimer = 60;
      }

      // 3. Hacer que los clientes que apenas van en la acera/entrada se retiren con normalidad
      for (const c of this.customers) {
        if (c.state === 'entering') {
          c.state = 'leaving_happy';
          c.targetX = BAKERY_LAYOUT.entranceOutside.x;
          c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
        }
      }

      // 4. Despachar ordenadamente a cualquier repartidor que esté en el estacionamiento
      for (const r of this.deliveryRiders) {
        if (r.phase !== 'leaving') {
          r.phase = 'leaving';
          r.targetX = -24;
          r.targetZ = 11.6;
          r.speed = 4.8;
        }
      }

      this.setNoticeSpec('bakery_closed');
    } else {
      this.customerSpawnTimer = 1.8;
      this.setNoticeSpec('bakery_open');
    }
  }

  setSpeed(spd: SimSpeed): void {
    this.speed = spd;
  }

  setBakeryName(name: string, tagCode?: string): void {
    this.bakeryName = name.trim() || 'Miga Mia';
    if (typeof tagCode === 'string' && /^\d{4}$/.test(tagCode.trim())) {
      this.bakeryTagCode = tagCode.trim();
    }
  }

  getBakeryFullTag(): string {
    const cleanName = this.bakeryName.trim() || 'Miga Mia';
    return /^\d{4}$/.test(this.bakeryTagCode) ? `${cleanName}#${this.bakeryTagCode}` : cleanName;
  }

  getMaxOvenSlots(): number {
    const owned = Math.max(1, this.getOwnedArtisanOvenIds().length);
    return this.unlockedFloorZones.has('second_oven') ? Math.max(2, owned) : owned;
  }

  getMaxStockPerProduct(): number {
    const ownedDisplays = Math.max(1, this.getOwnedArtisanDisplayIds().length);
    const bakerCapLv = Math.max(
      this.principalBakers.master_baker.carryLevel,
      this.hiredStaff.find((s) => s.role === 'baker')?.capacityLevel ?? 1,
    );
    const principalCarryBonus = this.hasBakerStaff() ? Math.max(0, bakerCapLv - 1) * 2 : 0;
    const coldPastryBonus = this.unlockedFloorZones.has('cold_pastry_case') ? 8 : 0;
    const baseCap =
      12 +
      ownedDisplays * 8 +
      this.upgrades.displayCapacity * 8 +
      principalCarryBonus +
      coldPastryBonus;
    const capBonusPct = this.getPlacedItemStatBonusPct('capacity');
    return Math.round(baseCap * (1 + capBonusPct / 100));
  }

  getTotalOrderableStock(): number {
    let total = 0;
    const orderables = this.getOrderableProductIds();
    for (let i = 0; i < orderables.length; i++) {
      total += Math.max(0, this.products[orderables[i]]?.stock ?? 0);
    }
    return total;
  }

  isSuperBakeryUnlocked(): boolean {
    return this.goldenCrumbs >= 1 || this.prestigeResetCount >= 1;
  }

  getNextUpgradeCost(uid: UpgradeId): number | null {
    const cfg = UPGRADES_CATALOG.find((u) => u.id === uid);
    if (!cfg) return null;
    const cur = this.upgrades[uid] ?? 0;
    if (cur >= cfg.maxLevel) return null;
    return cfg.costs[cur] ?? null;
  }

  buyUpgrade(uid: UpgradeId): boolean {
    const cfg = UPGRADES_CATALOG.find((u) => u.id === uid);
    if (!cfg) return false;
    if (this.level < cfg.requiredLevel) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} para esta mejora`);
      return false;
    }
    const cost = this.getNextUpgradeCost(uid);
    if (cost === null || this.money < cost) return false;
    this.money -= cost;
    this.upgrades[uid] = (this.upgrades[uid] ?? 0) + 1;
    this.economy.upgradesBought++;
    this.economy.totalUpgradeSpend += cost;
    if (uid === 'tartaRecipe' && this.products.tarta) {
      this.products.tarta.unlocked = true;
      this.products.tarta.researched = true;
      this.products.tarta.stock = Math.max(
        this.products.tarta.stock,
        PRODUCTS_CATALOG.tarta.batchSize,
      );
    }
    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    return true;
  }

  redeemGoldenReward(rewardId: GoldenRewardId): boolean {
    const cfg = GOLDEN_SHOP_CATALOG.find((r) => r.id === rewardId);
    if (!cfg || this.goldenTickets < cfg.cost) return false;
    this.goldenTickets -= cfg.cost;
    this.unlockedRewards.add(rewardId);
    if (rewardId === 'doubleRevenueBoost') this.activeBoosts.doubleRevenue = 120;
    if (rewardId === 'turboOvenBoost') this.activeBoosts.turboOven = 120;
    if (rewardId === 'vipMagnetBoost') this.activeBoosts.vipMagnet = 120;
    this.syncUnlockedCoreObjects();
    return true;
  }

  deductTicketsForPayout(ticketsAmount: number): boolean {
    if (this.goldenTickets < ticketsAmount) return false;
    this.goldenTickets -= ticketsAmount;
    return true;
  }

  creditCoinPack(cashReward: number, bonusTickets: number, _referenceCode?: string): void {
    this.money += cashReward;
    this.goldenTickets += bonusTickets;
  }

  creditReferralTickets(unclaimed: number): void {
    this.goldenTickets += unclaimed;
  }

  grantReferralShareBonus(bonus: number): void {
    this.money += bonus;
  }

  claimMission(missionId: string): void {
    const m =
      this.storyMissions.find((it) => it.id === missionId) ??
      this.sideMissions.find((it) => it.id === missionId) ??
      this.dailyMissions.find((it) => it.id === missionId);
    if (m && !m.claimed && m.progress >= m.target) {
      m.claimed = true;
      this.money += m.rewardMoney;
      this.addXp(m.rewardXp);
    }
  }

  claimAchievement(achievementId: string): void {
    const a = this.achievements.find((it) => it.id === achievementId);
    if (a && !a.claimed) {
      a.claimed = true;
      this.money += a.rewardMoney;
      this.addXp(a.rewardXp);
      const regSpot = BAKERY_LAYOUT.registerPaySpot;
      this.pendingEvents.push({
        id: `ev_ach_${Date.now()}`,
        type: 'achievement',
        x: regSpot.x - 1.2,
        y: 1.85,
        z: regSpot.z,
        label: `🏆 ${a.title}`,
      });
    }
  }

  claimSessionMission(
    missionId: string,
    doubleWithAd: boolean,
  ): { claimed: boolean; moneyGranted: number } {
    const sm = this.sessionMissions.find((s) => s.id === missionId);
    if (!sm || sm.completed) return { claimed: false, moneyGranted: 0 };
    sm.completed = true;
    let amt = sm.rewardMoney;
    if (doubleWithAd) amt *= 2;
    this.money += amt;
    return { claimed: true, moneyGranted: amt };
  }

  claimDailyStreakReward(day: number, money: number, tickets: number): void {
    this.money += money;
    this.goldenTickets += tickets;
  }

  claimOfflineEarnings(amount: number, doubled: boolean): number {
    const tot = doubled ? amount * 2 : amount;
    this.money += tot;
    return tot;
  }

  claimEndOfDayAdBonus(bonusAmount: number): number {
    const safeBonus = Math.max(0, Math.round(bonusAmount * 100) / 100);
    if (safeBonus > 0) {
      this.money += safeBonus;
    }
    return safeBonus;
  }

  grantAdReward(adType: AdRewardType, ticketsGranted: number): { ticketsGranted: number } {
    this.goldenTickets += Math.max(0, Math.floor(ticketsGranted));
    if (adType === 'double_revenue') {
      this.activeBoosts.doubleRevenue = Math.max(this.activeBoosts.doubleRevenue, 120);
    } else if (adType === 'bonus_flour') {
      const flourRes = adjustStockSafe(this.flourKg, 20, this.maxFlourKg);
      this.flourKg = flourRes.next;
    } else if (adType === 'rush_speed_boost') {
      this.activeBoosts.turboOven = Math.max(this.activeBoosts.turboOven, 90);
      this.activeBoosts.vipMagnet = Math.max(this.activeBoosts.vipMagnet, 90);
      this.rushHourRemaining = Math.max(this.rushHourRemaining, 60);
      this.rushHourNonce += 1;
    }
    return { ticketsGranted };
  }

  applyStoryEffect(effect: StorySceneChoiceEffect): void {
    if (effect.bonusMoney && effect.bonusMoney > 0) {
      this.money += effect.bonusMoney;
    }
    if (effect.bonusTickets && effect.bonusTickets > 0) {
      this.goldenTickets += effect.bonusTickets;
    }
    if (effect.bonusXp && effect.bonusXp > 0) {
      this.addXp(effect.bonusXp);
    }
    if (effect.bonusRating && effect.bonusRating > 0) {
      this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + effect.bonusRating) * 100) / 100);
    }
    if (effect.bonusBoost === 'turboOven') {
      this.activeBoosts.turboOven = Math.max(this.activeBoosts.turboOven, effect.bonusBoostSeconds ?? 60);
    }
    if (effect.bonusBoost === 'doubleRevenue') {
      this.activeBoosts.doubleRevenue = Math.max(this.activeBoosts.doubleRevenue, effect.bonusBoostSeconds ?? 60);
    }
    if (effect.bonusBoost === 'vipMagnet') {
      this.activeBoosts.vipMagnet = Math.max(this.activeBoosts.vipMagnet, effect.bonusBoostSeconds ?? 90);
    }
    if (effect.bonusStockProduct && effect.bonusStockCount && this.products[effect.bonusStockProduct]) {
      const res = adjustStockSafe(
        this.products[effect.bonusStockProduct].stock,
        effect.bonusStockCount,
        this.getMaxStockPerProduct(),
      );
      this.products[effect.bonusStockProduct].stock = res.next;
    }
  }

  completeLevelDuelWin(): WorldTravelSummary {
    const fromCode = this.currentCountryCode;
    const challenge = buildCityChallengeForWorld(this.level, fromCode);
    this.money += challenge.rewardMoney;
    this.goldenTickets += challenge.rewardTickets;

    if (this.level < MAX_CITY_LEVEL) {
      this.level = Math.min(MAX_CITY_LEVEL, this.level + 1);
      this.xp = 0;
      this.syncLevelUnlocks();
      this.setNotice(
        `¡DUELO GANADO! Ascendiste al Nivel ${this.level} (+$${challenge.rewardMoney}) y se amplió el espacio del local.`,
      );
    } else {
      // Duelo Final de Nivel 6 ganado: conquista la ciudad y habilita mudanza opcional
      this.cityMastered = true;
      this.xp = getXpRequiredForLevel(this.level);
      if (!this.conqueredCountries.includes(fromCode)) {
        this.conqueredCountries.push(fromCode);
      }
      this.setNotice(
        `¡CIUDAD CONQUISTADA! +$${challenge.rewardMoney} · Ya puedes mudarte a una nueva ciudad cuando quieras.`,
      );
    }

    this.sanitizeStorageConsistency();
    this.saveCurrentCityState();
    this.placementVersion++;

    return {
      fromCountryCode: fromCode,
      toCountryCode: fromCode,
      newLevel: this.level,
      rewardMoney: challenge.rewardMoney,
      rewardTickets: challenge.rewardTickets,
      conqueredCount: this.conqueredCountries.length,
      unlockedNames: [challenge.cityName],
      unlockedNamesEn: [challenge.cityName],
    };
  }

  completeLevelDuelLoss(): void {
    this.sanitizeStorageConsistency();
    this.saveCurrentCityState();
    this.setNotice('¡Duelo perdido! Tu dinero y panadería siguen intactos; reintenta cuando quieras.');
  }

  getOperatingCostPerCycle(): number {
    return (
      15 +
      this.expansionLevel * 5 +
      this.hiredStaff.length * 3 +
      (this.extendedShiftEnabled ? Math.round(this.getExtendedShiftDailyCost() / 4) : 0)
    );
  }

  private updateDailyFeaturedProduct(): void {
    const prods = this.getOrderableProductIds();
    const board = this.getDailySpecialBoardState();
    if (board.productIds.length > 0) {
      this.dailyFeaturedProductId = board.productIds[0];
    } else if (prods.length > 0) {
      this.dailyFeaturedProductId = prods[Math.floor(Math.random() * prods.length)];
    } else {
      this.dailyFeaturedProductId = 'baguette';
    }
  }

  getDailySpecialBoardState(): DailySpecialBoardState {
    const orderables = this.getOrderableProductIds();
    const valid = Array.from(
      new Set(
        (this.dailySpecialBoard?.productIds ?? []).filter(
          (pid) => Boolean(this.products[pid]) && orderables.includes(pid),
        ),
      ),
    ).slice(0, 2);
    const fallbackId = orderables[0] ?? 'baguette';
    const finalIds = valid.length > 0 ? valid : [fallbackId];
    return {
      productIds: finalIds,
      promoMode:
        this.dailySpecialBoard?.promoMode === 'combo_bonus' ? 'combo_bonus' : 'discount_15',
      updatedAtDay: Math.max(1, Math.floor(this.dailySpecialBoard?.updatedAtDay ?? this.dayNumber)),
      attractedCountToday: Math.max(0, Math.floor(this.dailySpecialBoard?.attractedCountToday ?? 0)),
      clearedStockCountToday: Math.max(
        0,
        Math.floor(this.dailySpecialBoard?.clearedStockCountToday ?? 0),
      ),
    };
  }

  setDailySpecialBoard(productIds: ProductId[], promoMode: DailySpecialPromoMode): boolean {
    const orderables = this.getOrderableProductIds();
    const filtered = Array.from(
      new Set(
        productIds.filter((pid) => Boolean(this.products[pid]) && orderables.includes(pid)),
      ),
    ).slice(0, 2);
    if (filtered.length === 0) return false;
    const prev = this.getDailySpecialBoardState();
    this.dailySpecialBoard = {
      productIds: filtered,
      promoMode: promoMode === 'combo_bonus' ? 'combo_bonus' : 'discount_15',
      updatedAtDay: this.dayNumber,
      attractedCountToday: prev.attractedCountToday,
      clearedStockCountToday: prev.clearedStockCountToday,
    };
    this.dailyFeaturedProductId = filtered[0];
    this.saveCurrentCityState();
    const names = filtered
      .map((pid) => PRODUCTS_CATALOG[pid]?.name ?? pid)
      .join(' + ');
    this.setNotice(`Pizarra del Día actualizada: ${names}`);
    return true;
  }

  getCityRegularNeighbors(countryCode = this.currentCountryCode): RegularNeighborState[] {
    const city = String(countryCode || STARTING_COUNTRY_CODE).toLowerCase();
    const current = this.cityRegularNeighbors[city];
    if (!Array.isArray(current) || current.length === 0) {
      this.cityRegularNeighbors[city] = normalizeRegularNeighborsList(undefined, city);
    }
    return this.cityRegularNeighbors[city];
  }

  private adjustRegularNeighborLoyalty(
    neighborId: string | undefined,
    xpDelta: number,
    markVisit: boolean,
    markHappy: boolean,
  ): void {
    if (!neighborId) return;
    const list = this.getCityRegularNeighbors();
    const reg = list.find((r) => r.id === neighborId);
    if (!reg) return;
    if (markVisit) reg.visitsCount += 1;
    if (markHappy) reg.happyVisitsCount += 1;

    const prevLevel = reg.loyaltyLevel;
    reg.loyaltyXp = Math.max(0, Math.floor(reg.loyaltyXp + xpDelta));
    while (reg.loyaltyLevel < 5 && reg.loyaltyXp >= reg.loyaltyXpNext) {
      reg.loyaltyXp -= reg.loyaltyXpNext;
      reg.loyaltyLevel += 1;
      const spec = getLoyaltyTierSpec(reg.loyaltyLevel);
      reg.loyaltyXpNext = spec.xpToNext;
      reg.fixedTipBonus = spec.fixedTipBonus;
      reg.customOrderBonusPct = spec.customOrderBonusPct;
    }
    if (reg.loyaltyLevel > prevLevel) {
      const cashSpot = this.getRegisterCashSpot();
      this.pendingEvents.push({
        id: `reg_lvl_${reg.id}_${Date.now()}`,
        type: 'vip_ticket',
        x: cashSpot.x,
        y: 1.95,
        z: cashSpot.z,
        label: `⭐ ${reg.nameEs} · Lealtad Nv.${reg.loyaltyLevel}`,
      });
      this.setNotice(
        `¡${reg.nameEs} subió a Lealtad Nv.${reg.loyaltyLevel}! Propina fija $${reg.fixedTipBonus.toFixed(2)}.`,
      );
    } else if (reg.loyaltyLevel >= 5) {
      reg.loyaltyXpNext = REGULAR_LOYALTY_TIERS[4].xpToNext;
    }
  }

  // ==========================================
  // EXPANSIÓN v1.1: SKINS, CLIMA, RECETAS SECRETAS, QTE, PRESTIGIO & RANKING
  // ==========================================

  getSecretRecipeBonusPct(): number {
    let total = 0;
    for (const rec of SECRET_RECIPES_CATALOG) {
      if (this.unlockedSecretRecipes.has(rec.id)) {
        total += rec.revenueBonusPct;
      }
    }
    return total;
  }

  getGoldenCrumbsBonusPct(): number {
    return this.goldenCrumbs * GOLDEN_CRUMB_BONUS_PCT_PER_UNIT;
  }

  private checkSecretRecipeUnlocks(): void {
    const lifetimeRev = Math.max(this.lifetimeRevenueAllCycles, this.economy.totalRevenue);
    const rules: Array<{ id: SecretRecipeId; met: boolean }> = [
      { id: 'masa_madre_ancestral', met: this.economy.batchesBaked >= 15 },
      { id: 'glaseado_lluvia_miel', met: this.economy.customersServed >= 35 },
      { id: 'brioche_oro_horno', met: this.perfectBakesCount >= 3 },
      { id: 'tarta_festival_nocturno', met: this.nightsSurvived >= 3 },
      {
        id: 'corona_migas_oro',
        met: lifetimeRev >= 3500 || this.prestigeResetCount >= 1 || this.goldenCrumbs >= 1,
      },
    ];

    for (const r of rules) {
      if (r.met && !this.unlockedSecretRecipes.has(r.id)) {
        this.unlockedSecretRecipes.add(r.id);
        const cfg = SECRET_RECIPES_CATALOG.find((item) => item.id === r.id);
        if (cfg) {
          this.pendingEvents.push({
            id: `ev_sec_recipe_${Date.now()}`,
            type: 'recipe_unlock',
            x: 0,
            y: 1.8,
            z: 1.8,
            label: `✨ ${cfg.nameEs}`,
          });
          this.setNotice(
            `¡Receta Secreta desbloqueada: ${cfg.nameEs}! (+${cfg.revenueBonusPct}% ganancias permanentes)`,
          );
          leaderboardService.triggerHappytime();
        }
      }
    }
  }

  private updateDynamicWeather(dt: number): void {
    if (this.speed === 0) return;
    this.weatherRemainingSeconds -= dt * this.speed;
    if (this.weatherRemainingSeconds <= 0) {
      const order: DynamicWeatherId[] = ['sunny', 'rain', 'festival'];
      const curIdx = order.indexOf(this.weatherId);
      const nextId = order[(curIdx + 1) % order.length];
      this.setDynamicWeather(nextId, true);
    }
  }

  setDynamicWeather(weatherId: DynamicWeatherId, announce = false): void {
    const cfg = DYNAMIC_WEATHER_CONFIG[weatherId];
    if (!cfg) return;
    this.weatherId = weatherId;
    this.weatherDurationSeconds = cfg.defaultDurationSec;
    this.weatherRemainingSeconds = cfg.defaultDurationSec;
    if (announce) {
      this.setNotice(`Clima actual: ${cfg.nameEs} · ${cfg.effectEs}`);
    }
  }

  private updatePerfectBakeQte(dt: number): void {
    if (this.perfectBakeCooldown > 0) {
      this.perfectBakeCooldown = Math.max(0, this.perfectBakeCooldown - dt);
    }
    if (!this.perfectBakeOpportunity) return;
    if (this.speed === 0) return;
    this.perfectBakeOpportunity.remainingSeconds -= dt;
    if (this.perfectBakeOpportunity.remainingSeconds <= 0) {
      this.perfectBakeOpportunity = null;
      this.perfectBakeCooldown = 8;
    }
  }

  claimPerfectBakeQte(): { claimed: boolean; bonusMoney: number; bonusBreadAdded: number } {
    const opp = this.perfectBakeOpportunity;
    if (!opp) {
      return { claimed: false, bonusMoney: 0, bonusBreadAdded: 0 };
    }

    this.perfectBakeOpportunity = null;
    this.perfectBakeCooldown = 14;
    this.perfectBakesCount++;
    // Activa 3 ventas "Recién Horneada Perfecta" con x3 valor y potencia la Racha de Servicio
    this.perfectFreshCharges = Math.min(9, this.perfectFreshCharges + 3);
    this.perfectFreshProductId = opp.productId as ProductId;
    this.serviceStreak += 2;
    if (this.serviceStreak > this.careerBestStreak) {
      this.careerBestStreak = this.serviceStreak;
    }

    const baseBonus = 18 + this.level * 8;
    const bonusMult = 1 + (this.getSecretRecipeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const bonusMoney = Math.round(baseBonus * bonusMult * 100) / 100;

    if (bonusMoney > 0) {
      this.money += bonusMoney;
      this.dayGrossSales += bonusMoney;
      this.economy.totalRevenue += bonusMoney;
      this.lifetimeRevenueAllCycles += bonusMoney;
    }
    this.addXp(8);

    // +1 pan extra solo si la vitrina tiene espacio real (jamás desborda)
    let bonusBreadAdded = 0;
    const pState = this.products[opp.productId as ProductId];
    if (pState) {
      const stockRes = adjustStockSafe(pState.stock, 1, this.getMaxStockPerProduct());
      if (stockRes.ok && stockRes.actualDelta > 0) {
        pState.stock = stockRes.next;
        bonusBreadAdded = stockRes.actualDelta;
        this.economy.totalBreadsBaked += bonusBreadAdded;
        this.careerBreadsBaked = Math.max(
          this.careerBreadsBaked + bonusBreadAdded,
          this.economy.totalBreadsBaked,
        );
      }
    }

    const ovenPos = this.getOvenWorldPos(opp.ovenIndex);
    if (bonusMoney > 0) {
      this.pendingEvents.push({
        id: `qte_perfect_${Date.now()}`,
        type: 'tip',
        x: ovenPos.x,
        y: 1.9,
        z: ovenPos.z,
        amount: bonusMoney,
        label:
          bonusBreadAdded > 0
            ? `¡HORNEO PERFECTO x3! +$${bonusMoney.toFixed(0)} · +${bonusBreadAdded} pan`
            : `¡HORNEO PERFECTO x3! +$${bonusMoney.toFixed(0)}`,
      });
    }

    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(false);
    leaderboardService.triggerHappytime();
    return { claimed: true, bonusMoney, bonusBreadAdded };
  }

  // ==========================================
  // EXPANSIÓN v1.2: HORA PICO, CRÍTICOS VIP, PANADEROS PRINCIPALES & EXPORTACIÓN
  // ==========================================

  getDailyPlayStreakBonusPct(): number {
    return Math.min(28, Math.max(0, this.dailyPlayStreak) * 4);
  }

  private getFlashComboMultipliers(): { tipMult: number; xpMult: number } {
    if (this.flashComboCount >= 8) return { tipMult: 2.0, xpMult: 2.0 };
    if (this.flashComboCount >= 6) return { tipMult: 1.75, xpMult: 1.75 };
    if (this.flashComboCount >= 4) return { tipMult: 1.5, xpMult: 1.5 };
    if (this.flashComboCount >= 2) return { tipMult: 1.25, xpMult: 1.25 };
    return { tipMult: 1, xpMult: 1 };
  }

  private computeAlmostThereGoal(): EndOfDayAlmostThereGoal | null {
    const candidates: EndOfDayAlmostThereGoal[] = [];

    // 1. Progreso hacia el siguiente nivel
    if (this.level < MAX_CITY_LEVEL) {
      const xpReq = Math.max(1, getXpRequiredForLevel(this.level));
      const xpRemaining = Math.max(1, xpReq - this.xp);
      const pct = Math.max(8, Math.min(99, Math.round((this.xp / xpReq) * 100)));
      candidates.push({
        kind: 'level',
        titleEs: `Nivel ${this.level + 1}`,
        titleEn: `Level ${this.level + 1}`,
        remainingTextEs: `¡A solo ${xpRemaining} XP de subir al Nivel ${this.level + 1}!`,
        remainingTextEn: `Only ${xpRemaining} XP away from Level ${this.level + 1}!`,
        progressPct: pct,
      });
    }

    // 2. Siguiente zona desbloqueable del local
    const nextLockedZone = FLOOR_ZONES_CATALOG.find((z) => !this.unlockedFloorZones.has(z.id));
    if (nextLockedZone) {
      const missingCash = Math.max(0, Math.ceil(nextLockedZone.cost - this.money));
      const pct = Math.max(
        5,
        Math.min(99, Math.round((Math.min(this.money, nextLockedZone.cost) / nextLockedZone.cost) * 100)),
      );
      if (missingCash > 0 && pct >= 25) {
        candidates.push({
          kind: 'floor_zone',
          titleEs: nextLockedZone.shortNameEs,
          titleEn: nextLockedZone.shortNameEn,
          remainingTextEs: `Te faltan $${missingCash} para abrir ${nextLockedZone.shortNameEs}.`,
          remainingTextEn: `Just $${missingCash} more to unlock ${nextLockedZone.shortNameEn}.`,
          progressPct: pct,
        });
      }
    }

    // 3. Mini-meta del turno más cercana a completarse
    for (const g of this.shiftMiniGoals) {
      if (!g.completed && g.target > 0 && g.progress < g.target) {
        const pct = Math.min(99, Math.round((g.progress / g.target) * 100));
        const left = Math.max(1, g.target - g.progress);
        if (pct >= 35) {
          const goalNameEs =
            g.kind === 'sell_pieces' ? 'Meta de ventas del turno' : 'Meta del turno';
          const goalNameEn = g.kind === 'sell_pieces' ? 'Shift Sales Goal' : 'Shift Mini-Goal';
          candidates.push({
            kind: 'shift_goal',
            titleEs: goalNameEs,
            titleEn: goalNameEn,
            remainingTextEs: `Te faltaron solo ${left} para completar tu ${goalNameEs.toLowerCase()}.`,
            remainingTextEn: `Only ${left} short of completing your ${goalNameEn.toLowerCase()}.`,
            progressPct: pct,
          });
        }
      }
    }

    // 4. Siguiente ampliación del local
    const nextExp = EXPANSION_STAGES[this.expansionLevel];
    if (nextExp && this.money < nextExp.costMoney) {
      const missingCash = Math.ceil(nextExp.costMoney - this.money);
      const pct = Math.min(99, Math.round((this.money / Math.max(1, nextExp.costMoney)) * 100));
      if (pct >= 35) {
        candidates.push({
          kind: 'expansion',
          titleEs: nextExp.titleEs,
          titleEn: nextExp.titleEn,
          remainingTextEs: `A solo $${missingCash} de ampliar el salón (${nextExp.titleEs}).`,
          remainingTextEn: `Only $${missingCash} away from expanding (${nextExp.titleEn}).`,
          progressPct: pct,
        });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.progressPct - a.progressPct);
    return candidates[0];
  }

  private getProductFreshnessLimitSec(pid: ProductId): number {
    const prod = PRODUCTS_CATALOG[pid];
    let base = prod?.isBeverage ? 145 : 165;
    const isColdSweet =
      pid === 'tarta' ||
      pid === 'brioche' ||
      pid === 'canela' ||
      pid === 'croissant' ||
      pid === 'pan_chocolate' ||
      pid.startsWith('recipe_');
    if (isColdSweet && this.unlockedFloorZones.has('cold_pastry_case')) {
      base = Math.round(base * 1.4);
    }
    const careMult = 1 + Math.min(0.28, (this.upgrades.sanitationCare ?? 0) * 0.07);
    return Math.round(base * careMult);
  }

  private updateProductFreshnessAndWaste(dt: number): void {
    if (this.wasteNoticeCooldown > 0) {
      this.wasteNoticeCooldown = Math.max(0, this.wasteNoticeCooldown - dt);
    }
    if (this.speed === 0 || !this.isOpen) return;
    const displayWearSlowFactor = 1 / this.getEquipmentSpeedMultiplier('displays');
    const step = dt * this.speed * displayWearSlowFactor;

    for (const st of Object.values(this.products)) {
      if (!st || !st.unlocked || st.stock <= 0) {
        if (st) this.productStockAgeSec[st.id] = 0;
        continue;
      }
      const limit = this.getProductFreshnessLimitSec(st.id);
      let age = (this.productStockAgeSec[st.id] ?? 0) + step;
      if (age >= limit) {
        if (st.stock >= 3) {
          const lost = Math.min(2, Math.max(1, Math.floor(st.stock * 0.14)));
          st.stock = Math.max(2, st.stock - lost);
          st.goldenStock = Math.min(st.stock, st.goldenStock ?? 0);
          const unitCost =
            Math.round((PRODUCTS_CATALOG[st.id]?.fairPrice ?? 3) * 0.42 * 100) / 100;
          const prevWaste = this.dayWasteUnits;
          const vitrineWasteCost = Math.round(lost * unitCost * 100) / 100;
          this.dayWasteUnits += lost;
          this.dayWasteCost = Math.round((this.dayWasteCost + vitrineWasteCost) * 100) / 100;
          this.recordProductWaste(st.id, lost, vitrineWasteCost);
          if (prevWaste < 3 && this.dayWasteUnits >= 3) {
            this.reputationMetrics.spoilageEventsCount += 1;
            this.bakeryRating = Math.max(1, Math.round((this.bakeryRating - 0.02) * 100) / 100);
            this.pushReputationReviewEntry(
              'poor',
              'spoilage_high',
              'Cliente habitual',
              'Regular Guest',
              st.id,
              -0.02,
            );
          }
          age = limit * 0.42;
          if (this.wasteNoticeCooldown <= 0) {
            this.setNotice(
              `Merma natural: ${lost} ${PRODUCTS_CATALOG[st.id].shortName} perdió frescura en vitrina.`,
            );
            this.wasteNoticeCooldown = 28;
          }
        } else {
          // Stock pequeño (1-2 piezas) nunca desaparece para no castigar al jugador en nivel bajo
          age = limit * 0.72;
        }
      }
      this.productStockAgeSec[st.id] = age;
    }
  }

  private normalizeProductWasteStats(
    raw?: Partial<Record<ProductId, ProductWasteStat>>,
  ): Partial<Record<ProductId, ProductWasteStat>> {
    const out: Partial<Record<ProductId, ProductWasteStat>> = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [pid, stat] of Object.entries(raw)) {
      if (!stat || typeof stat !== 'object') continue;
      if (!this.products[pid as ProductId]) continue;
      out[pid as ProductId] = {
        wasteUnits: Math.max(0, Math.floor(Number(stat.wasteUnits) || 0)),
        wasteCost: Math.max(0, Math.round((Number(stat.wasteCost) || 0) * 100) / 100),
        goldenUnits: Math.max(0, Math.floor(Number(stat.goldenUnits) || 0)),
        rescuedUnits: Math.max(0, Math.floor(Number(stat.rescuedUnits) || 0)),
      };
    }
    return out;
  }

  private ensureProductWasteStat(pid: ProductId): ProductWasteStat {
    if (!this.productWasteStats[pid]) {
      this.productWasteStats[pid] = {
        wasteUnits: 0,
        wasteCost: 0,
        goldenUnits: 0,
        rescuedUnits: 0,
      };
    }
    return this.productWasteStats[pid]!;
  }

  private recordProductWaste(pid: ProductId, units: number, cost: number): void {
    if (units <= 0) return;
    const entry = this.ensureProductWasteStat(pid);
    entry.wasteUnits += Math.max(0, Math.floor(units));
    entry.wasteCost = Math.round((entry.wasteCost + Math.max(0, cost)) * 100) / 100;
  }

  private recordProductGoldenBaked(pid: ProductId, units: number): void {
    if (units <= 0) return;
    const entry = this.ensureProductWasteStat(pid);
    entry.goldenUnits += Math.max(0, Math.floor(units));
  }

  private recordProductRescued(pid: ProductId, units: number): void {
    if (units <= 0) return;
    const entry = this.ensureProductWasteStat(pid);
    entry.rescuedUnits += Math.max(0, Math.floor(units));
  }

  private isFinalShiftStretch(): boolean {
    const hr = this.getInGameHour();
    return hr >= 18.5 && hr < 24;
  }

  private getProductFreshnessRiskPct(pid: ProductId): number {
    const st = this.products[pid];
    if (!st || !st.unlocked || st.stock < 3) return 0;
    const limit = this.getProductFreshnessLimitSec(pid);
    const age = this.productStockAgeSec[pid] ?? 0;
    return Math.min(100, Math.round((age / Math.max(1, limit)) * 100));
  }

  private isProductClearanceEligible(pid: ProductId): boolean {
    const st = this.products[pid];
    if (!st || !st.unlocked || !this.isProductOrderable(pid)) return false;
    if (this.activeClearanceProductIds.has(pid) && st.stock >= 1) return true;
    if (this.isFinalShiftStretch() && st.stock >= 2) return true;
    return st.stock >= 3 && this.getProductFreshnessRiskPct(pid) >= 65;
  }

  toggleProductClearance(pid: ProductId): { active: boolean; productId: ProductId } {
    const st = this.products[pid];
    if (!st || !st.unlocked) {
      return { active: false, productId: pid };
    }
    if (this.activeClearanceProductIds.has(pid)) {
      this.activeClearanceProductIds.delete(pid);
      this.setNotice(`Remate desactivado en ${PRODUCTS_CATALOG[pid]?.shortName ?? pid}.`);
      return { active: false, productId: pid };
    }
    if (!this.isProductClearanceEligible(pid)) {
      this.setNotice(
        `Remate disponible en recta final (18:30+) o cuando ${PRODUCTS_CATALOG[pid]?.shortName ?? pid} esté por caducar.`,
      );
      return { active: false, productId: pid };
    }
    this.activeClearanceProductIds.add(pid);
    this.setNotice(
      `¡Remate -30% activo en ${PRODUCTS_CATALOG[pid]?.shortName ?? pid}! Atraerá clientes antes de merma.`,
    );
    return { active: true, productId: pid };
  }

  activateUrgentClearance(): number {
    let activated = 0;
    for (const st of Object.values(this.products)) {
      if (!st || !st.unlocked) continue;
      if (this.activeClearanceProductIds.has(st.id)) continue;
      if (this.isProductClearanceEligible(st.id)) {
        this.activeClearanceProductIds.add(st.id);
        activated++;
      }
    }
    if (activated > 0) {
      this.setNotice(`¡Remate rápido (-30%) activado en ${activated} producto(s) para evitar merma!`);
    }
    return activated;
  }

  private buildProductEconomicsMap(): {
    map: Partial<Record<ProductId, ProductMarginWasteSnapshot>>;
    bestProductId: ProductId | null;
  } {
    const map: Partial<Record<ProductId, ProductMarginWasteSnapshot>> = {};
    let bestProductId: ProductId | null = null;
    let bestMarginScore = -Infinity;

    const flourCostPerKg = FLOUR_PACK_COST / FLOUR_PACK_KG;
    const hasBaker = this.hasBakerStaff();
    const bakerCapLv = Math.max(
      this.principalBakers.master_baker.carryLevel,
      this.hiredStaff.find((s) => s.role === 'baker')?.capacityLevel ?? 1,
    );
    const trayExtra = hasBaker ? getBakerTrayExtraBreads(bakerCapLv) : 0;
    const hasColdCase = this.unlockedFloorZones.has('cold_pastry_case');
    const hasCoffeeBar = this.unlockedFloorZones.has('coffee_bar');
    const chainBonus = this.getCityChainBonusSummary();
    const hasCashier = this.hasCashierStaff();
    const cashierCapLv = hasCashier
      ? Math.max(
          this.principalBakers.master_cashier.carryLevel,
          this.hiredStaff.find((s) => s.role === 'waiter')?.capacityLevel ?? 1,
        )
      : 1;
    const cashierCapValuePct = hasCashier ? Math.max(0, cashierCapLv - 1) * 2.5 : 0;
    const rawSaleBonus =
      this.getPlacedItemStatBonusPct('sale_value') +
      this.getSecretRecipeBonusPct() +
      this.getGoldenCrumbsBonusPct() +
      chainBonus.incomeBonusPct +
      cashierCapValuePct;
    const saleValueBonusPct = Math.min(
      110,
      rawSaleBonus <= 50 ? rawSaleBonus : 50 + (rawSaleBonus - 50) * 0.42,
    );
    const activeBoard = this.getDailySpecialBoardState();
    const isFinalStretch = this.isFinalShiftStretch();

    for (const st of Object.values(this.products)) {
      if (!st || !st.unlocked) continue;
      const cfg = PRODUCTS_CATALOG[st.id];
      if (!cfg) continue;

      const coldCaseExtra =
        hasColdCase &&
        (st.id === 'tarta' || st.id === 'brioche' || st.id === 'canela')
          ? 1
          : 0;
      const effectiveYield = Math.max(1, cfg.batchSize + trayExtra + coldCaseExtra);
      const unitIngredientCost =
        Math.round(((cfg.flourCost * flourCostPerKg) / effectiveYield) * 100) / 100;

      const isColdSweetPastry =
        st.id === 'tarta' ||
        st.id === 'brioche' ||
        st.id === 'canela' ||
        st.id === 'croissant' ||
        st.id === 'pan_chocolate' ||
        st.id.startsWith('recipe_');
      const coldPastryBonusPct = hasColdCase && isColdSweetPastry ? 14 : 0;
      const coffeeBarBonusPct = hasCoffeeBar && Boolean(cfg.isBeverage) ? 16 : 0;
      const starCfg = getStationStarRecipeForProduct(st.id, this.unlockedFloorZones);
      const highDemandBonusPct =
        starCfg && this.isHighDemandActive() ? Math.round(starCfg.highDemandBonusPct * 0.75) : 0;

      let effectiveUnitPrice =
        st.price *
        (1 +
          (saleValueBonusPct + coldPastryBonusPct + coffeeBarBonusPct + highDemandBonusPct) / 100);

      const wasteStat = this.productWasteStats[st.id];
      const wasteUnits = wasteStat?.wasteUnits ?? 0;
      const wasteCost = wasteStat?.wasteCost ?? 0;
      const goldenUnits = wasteStat?.goldenUnits ?? 0;
      const rescuedUnits = wasteStat?.rescuedUnits ?? 0;

      const totalThroughput = Math.max(1, st.totalSold + wasteUnits);
      const wasteRatePct = Math.min(95, Math.round((wasteUnits / totalThroughput) * 100));
      const activeGoldenShare =
        st.stock > 0
          ? (st.goldenStock ?? 0) / st.stock
          : st.totalSold > 0
            ? Math.min(0.75, goldenUnits / Math.max(1, st.totalSold + st.stock))
            : 0;
      const goldenRatePct = Math.min(100, Math.round(activeGoldenShare * 100));

      // Valor promedio esperado incorporando Punto Dorado (+30%) y promociones/remate activos
      effectiveUnitPrice *= 1 + activeGoldenShare * 0.3;
      const isClearanceActive = this.activeClearanceProductIds.has(st.id);
      if (isClearanceActive) {
        effectiveUnitPrice = Math.max(unitIngredientCost + 0.35, effectiveUnitPrice * 0.7);
      } else if (
        activeBoard.productIds.includes(st.id) &&
        activeBoard.promoMode === 'discount_15'
      ) {
        effectiveUnitPrice *= 0.85;
      }
      effectiveUnitPrice = Math.round(effectiveUnitPrice * 100) / 100;

      const wasteDragPerUnit =
        wasteUnits > 0
          ? Math.min(effectiveUnitPrice * 0.45, wasteCost / Math.max(2, st.totalSold + wasteUnits))
          : 0;
      const netProfitPerUnit =
        Math.round((effectiveUnitPrice - unitIngredientCost - wasteDragPerUnit) * 100) / 100;
      const netMarginPct =
        effectiveUnitPrice > 0
          ? Math.round((netProfitPerUnit / effectiveUnitPrice) * 100)
          : 0;

      const freshnessRiskPct = this.getProductFreshnessRiskPct(st.id);
      const isExpiringSoon = st.stock >= 3 && freshnessRiskPct >= 65;
      const isClearanceEligible =
        this.isProductOrderable(st.id) &&
        ((isClearanceActive && st.stock >= 1) ||
          (isFinalStretch && st.stock >= 2) ||
          isExpiringSoon);

      map[st.id] = {
        productId: st.id,
        unitIngredientCost,
        effectiveUnitPrice,
        netProfitPerUnit,
        netMarginPct,
        wasteUnits,
        wasteCost,
        wasteRatePct,
        goldenRatePct,
        rescuedUnits,
        freshnessRiskPct,
        isExpiringSoon,
        isClearanceEligible,
        isClearanceActive,
      };

      if (this.isProductOrderable(st.id) && netProfitPerUnit > bestMarginScore) {
        bestMarginScore = netProfitPerUnit;
        bestProductId = st.id;
      }
    }

    return { map, bestProductId };
  }

  private getWasteSummary(): BakeryWasteSummary {
    let atRiskProductsCount = 0;
    let highestRiskProductId: ProductId | null = null;
    let highestRiskPct = 0;

    for (const st of Object.values(this.products)) {
      if (!st || !st.unlocked) continue;
      if (st.stock < 3 && !(this.isFinalShiftStretch() && st.stock >= 2)) continue;
      const pct =
        st.stock >= 3
          ? this.getProductFreshnessRiskPct(st.id)
          : this.isFinalShiftStretch()
            ? 70
            : 0;
      if (pct >= 65) {
        atRiskProductsCount++;
      }
      if (pct > highestRiskPct) {
        highestRiskPct = pct;
        highestRiskProductId = st.id;
      }
    }

    return {
      dayWasteUnits: this.dayWasteUnits,
      dayWasteCost: this.dayWasteCost,
      atRiskProductsCount,
      highestRiskProductId,
      highestRiskPct,
      isFinalStretch: this.isFinalShiftStretch(),
      activeClearanceCount: Array.from(this.activeClearanceProductIds).filter(
        (pid) => (this.products[pid]?.stock ?? 0) >= 1,
      ).length,
      rescuedUnitsToday: this.dayClearanceRescuedUnits,
    };
  }

  private spawnFlashCravingOrder(): void {
    const eligible = this.getOrderableProductIds();
    if (eligible.length === 0) {
      this.flashOrderCooldown = 12;
      return;
    }
    const stocked = eligible.filter((pid) => (this.products[pid]?.stock ?? 0) >= 1);
    const pool = stocked.length > 0 && Math.random() < 0.72 ? stocked : eligible;
    const productId = pool[Math.floor(Math.random() * pool.length)];
    const prod = PRODUCTS_CATALOG[productId];
    const currentStock = this.products[productId]?.stock ?? 0;
    const required = this.rushHourActive && currentStock >= 2 ? 2 : 1;
    const masteryLevel = Math.max(1, this.products[productId]?.masteryLevel ?? 1);
    const unitPrice =
      (this.products[productId]?.price ?? prod?.fairPrice ?? 3) *
      (1 + (masteryLevel - 1) * 0.1);
    const totalSeconds = this.rushHourActive ? 18 : 22;
    this.flashOrderSeq++;
    this.activeFlashOrder = {
      id: `flash_${this.flashOrderSeq}`,
      productId,
      required,
      remainingSeconds: totalSeconds,
      totalSeconds,
      rewardMoney: Math.round(Math.max(3, unitPrice * required * 1.24) * 100) / 100,
      rewardXp: 5 + required * 3 + (prod?.isBeverage ? 1 : 0),
    };
  }

  fulfillFlashOrder(): boolean {
    const order = this.activeFlashOrder;
    if (!order) return false;
    const st = this.products[order.productId];
    if (!st || !st.unlocked || st.stock < order.required) return false;

    st.stock = Math.max(0, st.stock - order.required);
    this.dayUnitsSold += order.required;
    this.flashComboCount = Math.min(25, this.flashComboCount + 1);
    this.flashComboTimer = this.flashComboMaxTimer;
    if (this.flashComboCount > this.dayBestFlashCombo) {
      this.dayBestFlashCombo = this.flashComboCount;
    }
    if (this.flashComboCount > this.bestFlashCombo) {
      this.bestFlashCombo = this.flashComboCount;
    }
    if (this.flashComboCount > this.careerBestStreak) {
      this.careerBestStreak = this.flashComboCount;
    }

    const mult = this.getFlashComboMultipliers();
    const moneyEarned = Math.round(order.rewardMoney * mult.tipMult * 100) / 100;
    const xpEarned = Math.max(2, Math.round(order.rewardXp * mult.xpMult));
    this.money = Math.round((this.money + moneyEarned) * 100) / 100;
    this.dayGrossSales += moneyEarned;
    this.dayTipsEarned += Math.round(moneyEarned * 0.35 * 100) / 100;
    if (PRODUCTS_CATALOG[order.productId]?.isBeverage) {
      this.dayCafeSales += moneyEarned;
    } else {
      this.dayBakerySales += moneyEarned;
    }
    this.economy.totalRevenue += moneyEarned;
    this.lifetimeRevenueAllCycles += moneyEarned;
    this.economy.customersServed++;
    this.careerCustomersServed = Math.max(
      this.careerCustomersServed + 1,
      this.economy.customersServed,
    );
    this.addXp(xpEarned);

    const cashSpot = this.getRegisterCashSpot();
    this.pendingEvents.push({
      id: `flash_sale_${Date.now()}_${this.flashOrderSeq}`,
      type: 'tip',
      x: cashSpot.x,
      y: 1.78,
      z: cashSpot.z,
      amount: moneyEarned,
      eventKey: mult.tipMult > 1 ? 'streak_sale' : undefined,
      eventParams: mult.tipMult > 1 ? { mult: Number(mult.tipMult.toFixed(2)) } : undefined,
    });

    this.activeFlashOrder = null;
    this.flashOrderCooldown = this.rushHourActive ? 3.5 : 15;
    this.setNotice(
      mult.tipMult > 1
        ? `¡Pedido relámpago! Combo ×${mult.tipMult.toFixed(2)} (+$${moneyEarned.toFixed(2)} y +${xpEarned} XP).`
        : `¡Pedido relámpago entregado! +$${moneyEarned.toFixed(2)} y +${xpEarned} XP.`,
    );
    return true;
  }

  private updateRushHourAndVipCritic(dt: number): void {
    if (this.speed === 0) return;
    const step = dt * this.speed;

    // 0. Ventana de combo relámpago (sin castigo si expira: vuelve a 0 en silencio)
    if (this.flashComboCount > 0) {
      this.flashComboTimer = Math.max(0, this.flashComboTimer - step);
      if (this.flashComboTimer <= 0) {
        this.flashComboCount = 0;
      }
    }

    // 1. Hora Feliz / Oleada periódica (solo mientras esté ABIERTA)
    if (this.rushHourActive) {
      this.rushHourRemaining = Math.max(0, this.rushHourRemaining - step);
      if (this.rushHourRemaining <= 0) {
        this.rushHourActive = false;
        this.rushHourCooldown = 72;
      }
    } else if (this.isOpen) {
      this.rushHourCooldown -= step;
      if (this.rushHourCooldown <= 0) {
        this.rushHourActive = true;
        this.rushHourDuration = 28;
        this.rushHourRemaining = 28;
        this.rushHourNonce++;
        if (!this.activeFlashOrder) {
          this.spawnFlashCravingOrder();
        }
        this.setNotice('¡HORA FELIZ! Clientes relámpago y combo de propina/XP durante 28s.');
      }
    }

    // 1b. Pedidos relámpago cortos (sin penalización si se vence el reloj)
    if (this.activeFlashOrder) {
      this.activeFlashOrder.remainingSeconds = Math.max(
        0,
        this.activeFlashOrder.remainingSeconds - step,
      );
      if (this.activeFlashOrder.remainingSeconds <= 0) {
        this.activeFlashOrder = null;
        this.flashOrderCooldown = this.rushHourActive ? 4.5 : 18;
      }
    } else if (this.isOpen) {
      const pace = this.rushHourActive ? 2.4 : 1;
      this.flashOrderCooldown -= step * pace;
      if (this.flashOrderCooldown <= 0) {
        this.spawnFlashCravingOrder();
      }
    }

    // 2. Crítico Gastronómico VIP con pedido combo y Cofre de Recompensa
    // Si ya había un crítico VIP en curso antes de cerrar, permitir concluirlo ordenadamente
    if (this.activeVipCritic) {
      this.activeVipCritic.remainingSeconds -= dt;
      if (this.activeVipCritic.remainingSeconds <= 0) {
        this.activeVipCritic = null;
        this.vipCriticSpawnTimer = 58;
        this.setNotice('El Crítico Gastronómico VIP se retiró sin recibir su combo.');
      }
      return;
    }

    if (this.pendingVipChest || !this.isOpen) return;

    const vipZonePaceMult = this.unlockedFloorZones.has('vip_tables_zone') ? 1.22 : 1;
    this.vipCriticSpawnTimer -= step * vipZonePaceMult;
    if (this.vipCriticSpawnTimer <= 0) {
      this.spawnVipCriticOrder();
    }
  }

  private spawnVipCriticOrder(): void {
    const eligible = this.getOrderableProductIds();
    if (eligible.length === 0) {
      this.vipCriticSpawnTimer = 25;
      return;
    }
    const breads = eligible.filter((pid) => !PRODUCTS_CATALOG[pid]?.isBeverage);
    const drinks = eligible.filter((pid) => Boolean(PRODUCTS_CATALOG[pid]?.isBeverage));
    const items: Array<{ productId: ProductId; required: number }> = [];

    const firstBread = breads.length > 0 ? breads[Math.floor(Math.random() * breads.length)] : eligible[0];
    items.push({ productId: firstBread, required: 2 });

    if (drinks.length > 0) {
      const drink = drinks[Math.floor(Math.random() * drinks.length)];
      items.push({ productId: drink, required: 1 });
    } else if (eligible.length >= 2) {
      const other = eligible.find((p) => p !== firstBread);
      if (other) items.push({ productId: other, required: 1 });
    }

    const critics = [
      {
        nameEs: 'Chef Marcela Delacroix',
        nameEn: 'Chef Marcela Delacroix',
        titleEs: 'Crítica Guía Dorada',
        titleEn: 'Golden Guide Critic',
      },
      {
        nameEs: 'Don Mateo Villalobos',
        nameEn: 'Don Mateo Villalobos',
        titleEs: 'Catador Maestro VIP',
        titleEn: 'VIP Master Taster',
      },
      {
        nameEs: 'Sora Takahashi',
        nameEn: 'Sora Takahashi',
        titleEs: 'Editora Gourmet',
        titleEn: 'Gourmet Editor',
      },
    ];
    const picked = critics[Math.floor(Math.random() * critics.length)];
    const baseReward = 95 + this.level * 35 + (this.rushHourActive ? 40 : 0);

    this.activeVipCritic = {
      id: `vip_critic_${Date.now()}`,
      criticNameEs: picked.nameEs,
      criticNameEn: picked.nameEn,
      criticTitleEs: picked.titleEs,
      criticTitleEn: picked.titleEn,
      items,
      remainingSeconds: 60,
      totalSeconds: 60,
      rewardMoney: baseReward,
      rewardXp: 24 + this.level * 5,
      rewardReputation: 0.15,
    };
    this.vipCriticSpawnTimer = 75;
    this.setNotice(`¡Llegó ${picked.nameEs} (Crítico VIP)! Entrega su combo por un Cofre de Recompensa.`);
  }

  fulfillVipCriticOrder(): boolean {
    const order = this.activeVipCritic;
    if (!order) return false;
    const maxStock = this.getMaxStockPerProduct();

    // Verificación previa estricta (sin deducciones parciales ni negativos)
    for (const item of order.items) {
      const st = this.products[item.productId as ProductId];
      if (!st || clampStockValue(st.stock, maxStock) < item.required) {
        return false;
      }
    }

    for (const item of order.items) {
      const st = this.products[item.productId as ProductId];
      const res = adjustStockSafe(st.stock, -item.required, maxStock);
      if (!res.ok) return false;
      st.stock = res.next;
      const units = Math.abs(res.actualDelta);
      st.totalSold += units;
      this.dayUnitsSold += units;
    }

    const mult = 1 + (this.getSecretRecipeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const finalMoney = Math.round(order.rewardMoney * mult * 100) / 100;

    this.pendingVipChest = {
      id: `chest_${Date.now()}`,
      criticNameEs: order.criticNameEs,
      criticNameEn: order.criticNameEn,
      money: finalMoney,
      xp: order.rewardXp,
      reputationBoost: order.rewardReputation,
    };
    this.activeVipCritic = null;
    this.economy.vipServed++;
    this.serviceStreak += 3;
    if (this.serviceStreak > this.careerBestStreak) {
      this.careerBestStreak = this.serviceStreak;
    }
    this.vipCriticSpawnTimer = 72;
    this.setNotice('¡Pedido VIP entregado! Abre tu Cofre de Recompensa.');
    return true;
  }

  claimVipRewardChest(): { claimed: boolean; money: number; xp: number; ratingGain: number } {
    const chest = this.pendingVipChest;
    if (!chest) {
      return { claimed: false, money: 0, xp: 0, ratingGain: 0 };
    }
    this.pendingVipChest = null;
    if (chest.money > 0) {
      this.money += chest.money;
      this.dayGrossSales += chest.money;
      this.economy.totalRevenue += chest.money;
      this.lifetimeRevenueAllCycles += chest.money;
    }
    this.addXp(chest.xp);
    this.bakeryRating = Math.min(
      5.0,
      Math.round((this.bakeryRating + chest.reputationBoost) * 100) / 100,
    );
    this.popularity = Math.min(100, Math.round(this.popularity + 8));

    const regSpot = BAKERY_LAYOUT.registerPaySpot;
    if (chest.money > 0) {
      this.pendingEvents.push({
        id: `vip_chest_${Date.now()}`,
        type: 'vip_ticket',
        x: regSpot.x,
        y: 1.9,
        z: regSpot.z,
        amount: chest.money,
        label: `🏆 COFRE VIP +$${chest.money.toFixed(0)} · +${chest.reputationBoost.toFixed(2)}⭐`,
      });
    }

    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(true);
    leaderboardService.triggerHappytime();
    return {
      claimed: true,
      money: chest.money,
      xp: chest.xp,
      ratingGain: chest.reputationBoost,
    };
  }

  upgradePrincipalBakerSkill(
    bakerId: PrincipalBakerId,
    skill: 'speedLevel' | 'carryLevel' | 'charismaLevel',
  ): boolean {
    const isHired =
      bakerId === 'master_baker'
        ? this.hasBakerStaff()
        : bakerId === 'master_barista'
          ? this.hasBaristaStaff()
          : this.hasCashierStaff();
    if (!isHired) {
      this.setNotice(
        bakerId === 'master_baker'
          ? 'Contrata primero al Panadero de Hornos en Personal y Seguridad.'
          : bakerId === 'master_barista'
            ? 'Contrata primero al Barista de Cafetería en Personal y Seguridad.'
            : 'Contrata primero al Cajero / Recepcionista en Personal y Seguridad.',
      );
      return false;
    }
    const profile = this.principalBakers[bakerId];
    if (!profile) return false;
    const currentLv = profile[skill];
    const cost = getPrincipalSkillUpgradeCost(currentLv);
    if (cost === null || currentLv >= MAX_PRINCIPAL_SKILL_LEVEL) return false;
    if (this.money < cost) {
      this.setNotice(`Requiere $${cost} para mejorar esta habilidad.`);
      return false;
    }
    this.money = Math.max(0, Math.round((this.money - cost) * 100) / 100);
    this.economy.totalUpgradeSpend += cost;
    this.economy.upgradesBought++;
    profile[skill] = Math.min(MAX_PRINCIPAL_SKILL_LEVEL, currentLv + 1);
    const roleMatch: StaffRole =
      bakerId === 'master_baker'
        ? 'baker'
        : bakerId === 'master_barista'
          ? 'barista'
          : 'waiter';
    const hiredMatch = this.hiredStaff.find((s) => s.role === roleMatch);
    if (hiredMatch) {
      if (skill === 'speedLevel') {
        hiredMatch.speedLevel = Math.max(hiredMatch.speedLevel ?? 1, profile[skill]);
      } else if (skill === 'carryLevel') {
        hiredMatch.capacityLevel = Math.max(hiredMatch.capacityLevel ?? 1, profile[skill]);
      }
    }
    this.staffEnergy = Math.min(100, this.staffEnergy + 15);
    this.staffLastDayInRed = false;

    const roleLabel =
      bakerId === 'master_baker'
        ? 'Panadero de Hornos'
        : bakerId === 'master_barista'
          ? 'Barista de Cafetería'
          : 'Cajero / Recepcionista';
    this.setNotice(`¡${roleLabel} mejorado a Nv. ${profile[skill]} y ánimo del equipo impulsado!`);
    return true;
  }

  setPrincipalBakerUniform(bakerId: PrincipalBakerId, style: BakerUniformStyleId): void {
    const profile = this.principalBakers[bakerId];
    if (!profile) return;
    const valid = BAKER_UNIFORM_STYLES.some((s) => s.id === style);
    if (!valid) return;
    profile.uniformStyle = style;
  }

  private updateGlobalExportOrders(dt: number): void {
    if (!this.isSuperBakeryUnlocked() || this.speed === 0) return;
    if (this.activeExportOrder) {
      this.activeExportOrder.remainingSeconds -= dt;
      if (this.activeExportOrder.remainingSeconds <= 0) {
        this.activeExportOrder = null;
        this.exportOrderSpawnTimer = 35;
      }
      return;
    }
    // Bloquear nuevos pedidos de exportación internacional si está CERRADA
    if (!this.isOpen) return;
    this.exportOrderSpawnTimer -= dt * this.speed;
    if (this.exportOrderSpawnTimer <= 0) {
      this.spawnGlobalExportOrder();
    }
  }

  private spawnGlobalExportOrder(): void {
    const eligible = this.getOrderableProductIds();
    if (eligible.length === 0) {
      this.exportOrderSpawnTimer = 25;
      return;
    }
    const maxStock = this.getMaxStockPerProduct();
    const shuffled = [...eligible].sort(() => 0.5 - Math.random());
    const pickCount = Math.min(3, shuffled.length);
    const items = shuffled.slice(0, pickCount).map((pid, idx) => ({
      productId: pid,
      required: Math.min(maxStock, 4 + idx * 2),
    }));
    const totalQty = items.reduce((s, it) => s + it.required, 0);
    const destinations = [
      { es: 'Expo Gourmet París', en: 'Paris Gourmet Expo' },
      { es: 'Gran Mercado de Tokio', en: 'Tokyo Grand Market' },
      { es: 'Feria Real de Madrid', en: 'Madrid Royal Fair' },
      { es: 'Cumbre Artesanal CDMX', en: 'CDMX Artisan Summit' },
    ];
    const dest = destinations[Math.floor(Math.random() * destinations.length)];
    const rewardMoney = Math.round(totalQty * 26 + this.goldenCrumbs * 45);

    this.activeExportOrder = {
      id: `export_${Date.now()}`,
      destinationEs: dest.es,
      destinationEn: dest.en,
      items,
      rewardMoney,
      rewardXp: 45 + this.level * 8,
      rewardTickets: 2,
      remainingSeconds: 180,
      totalSeconds: 180,
    };
    this.exportOrderSpawnTimer = 60;
  }

  fulfillGlobalExportOrder(): {
    completed: boolean;
    earnedMoney: number;
    earnedXp: number;
    earnedTickets: number;
  } {
    const order = this.activeExportOrder;
    if (!order || !this.isSuperBakeryUnlocked()) {
      return { completed: false, earnedMoney: 0, earnedXp: 0, earnedTickets: 0 };
    }
    const maxStock = this.getMaxStockPerProduct();
    for (const item of order.items) {
      const st = this.products[item.productId as ProductId];
      if (!st || clampStockValue(st.stock, maxStock) < item.required) {
        return { completed: false, earnedMoney: 0, earnedXp: 0, earnedTickets: 0 };
      }
    }
    for (const item of order.items) {
      const st = this.products[item.productId as ProductId];
      const res = adjustStockSafe(st.stock, -item.required, maxStock);
      if (!res.ok) {
        return { completed: false, earnedMoney: 0, earnedXp: 0, earnedTickets: 0 };
      }
      st.stock = res.next;
      const units = Math.abs(res.actualDelta);
      st.totalSold += units;
      this.dayUnitsSold += units;
    }

    const mult = 1 + (this.getSecretRecipeBonusPct() + this.getGoldenCrumbsBonusPct()) / 100;
    const earnedMoney = Math.round(order.rewardMoney * mult * 100) / 100;
    const earnedXp = order.rewardXp;
    const earnedTickets = order.rewardTickets;

    if (earnedMoney > 0) {
      this.money += earnedMoney;
      this.dayGrossSales += earnedMoney;
      this.economy.totalRevenue += earnedMoney;
      this.lifetimeRevenueAllCycles += earnedMoney;
    }
    this.goldenTickets += earnedTickets;
    this.addXp(earnedXp);
    this.activeExportOrder = null;
    this.exportOrderSpawnTimer = 45;

    const regSpot = BAKERY_LAYOUT.registerPaySpot;
    if (earnedMoney > 0) {
      this.pendingEvents.push({
        id: `export_done_${Date.now()}`,
        type: 'vip_ticket',
        x: regSpot.x,
        y: 2.0,
        z: regSpot.z,
        amount: earnedMoney,
        label: `🌍 EXPORTACIÓN +$${earnedMoney.toFixed(0)} · +${earnedTickets} 🎟️`,
      });
    }

    this.checkSecretRecipeUnlocks();
    this.syncLeaderboard(true);
    leaderboardService.triggerHappytime();
    this.setNotice(`¡Exportación enviada a ${order.destinationEs}! +$${earnedMoney.toFixed(0)}`);
    return { completed: true, earnedMoney, earnedXp, earnedTickets };
  }

  selectOrBuySkin(skinId: BakerySkinId): boolean {
    const cfg = BAKERY_SKINS_CATALOG.find((s) => s.id === skinId);
    if (!cfg) return false;
    if (this.unlockedSkins.has(skinId)) {
      this.activeSkinId = skinId;
      this.setNotice(`Estilo visual aplicado: ${cfg.nameEs}`);
      return true;
    }
    if (this.money < cfg.cost) {
      this.setNotice(`Requiere $${cfg.cost} para desbloquear ${cfg.nameEs}`);
      return false;
    }
    this.money = Math.max(0, Math.round((this.money - cfg.cost) * 100) / 100);
    this.unlockedSkins.add(skinId);
    this.activeSkinId = skinId;
    this.setNotice(`¡Nuevo estilo desbloqueado: ${cfg.nameEs}!`);
    return true;
  }

  performGoldenCrumbPrestige(): { ok: boolean; crumbsEarned: number } {
    const crumbsEarned = calculateEarnableGoldenCrumbs(this.economy.totalRevenue, this.level);
    if (crumbsEarned <= 0) {
      this.setNotice('Alcanza Nivel 4 o $1.5K acumulados para reiniciar por Migas de Oro.');
      return { ok: false, crumbsEarned: 0 };
    }

    this.goldenCrumbs += crumbsEarned;
    this.prestigeResetCount++;

    // Reinicio limpio del ciclo actual conservando skins, recetas secretas, tickets, noches y Migas de Oro
    this.level = 1;
    this.xp = 0;
    this.cityMastered = false;
    this.money = 180 + this.goldenCrumbs * 45;
    this.flourKg = 30;
    this.maxFlourKg = 60;
    this.popularity = 65;
    this.bakeryRating = 3.2;
    this.expansionLevel = 0;
    this.patioLeftUnlocked = false;
    this.patioRightUnlocked = false;
    this.parkingUnlocked = false;

    this.upgrades = {
      ovenSpeed: 0,
      displayCapacity: 0,
      bakerAssistant: 0,
      cashierBot: 0,
      autoRestock: 0,
      tartaRecipe: 0,
      cafeSeating: 0,
      sanitationCare: 0,
    };
    this.cleanliness = 100;
    this.lastCustomerReview = null;
    this.hiredStaff = [];
    this.securityUpgrades = {
      alarm: 0,
      cameras: 0,
      reinforced_locks: 0,
      guard: 0,
    };
    this.activeThief = null;
    this.perfectBakeOpportunity = null;
    this.activeVipCritic = null;
    this.pendingVipChest = null;
    this.activeExportOrder = null;
    this.exportOrderSpawnTimer = 10;
    this.serviceStreak = 0;
    this.festiveStreakRemaining = 0;
    this.festiveStreakNonce = 0;
    this.perfectFreshCharges = 0;
    this.perfectFreshProductId = null;
    this.ownedShopItems.clear();
    this.storedShopItems = [];
    this.storedMovableObjects = [];
    this.activeBatches = [];
    this.customers = [];
    this.deliveryRiders = [];
    this.cateringOrder = null;
    this.activeTakeawayOrder = null;
    this.pendingEvents = [];

    this.dayNumber = 1;
    this.clockSeconds = 120;
    this.lastClockHour = 8;
    this.dayGrossSales = 0;
    this.dayBakerySales = 0;
    this.dayCafeSales = 0;
    this.dayVendingSales = 0;
    this.vendingSaleTimer = 14;
    this.dayStaffWages = 0;
    this.dayTheftLosses = 0;
    this.dayIngredientCosts = 0;
    this.dayUnitsSold = 0;
    this.dayTipsEarned = 0;
    this.dayThievesFoiled = 0;
    this.daySecurityBonus = 0;
    this.nightHadTheftLoss = false;
    this.reputationMetrics = createDefaultReputationMetrics();
    this.tableDirtMap.clear();
    this.hygieneInspectionStatus = 'none';
    this.hygieneInspectionTimer = 0;
    this.hygieneInspectionCooldown = 95;
    this.hygieneInspectionFine = 0;
    this.hygieneInspectionsPassed = 0;
    this.hygieneInspectionsFailed = 0;
    this.staffEnergy = 100;
    this.staffMoraleBoostSeconds = 0;
    this.staffLastDayInRed = false;
    this.extendedShiftEnabled = false;
    this.dayExtendedShiftPaid = false;
    this.dayExtendedShiftCost = 0;
    this.economy.totalRevenue = 0;
    this.economy.totalIngredientCost = 0;
    this.economy.totalOperatingCost = 0;
    this.economy.flourPacksBought = 0;

    this.unlockedFloorZones.clear();
    this.cashPiles = [];
    this.initDefaultPlacements();
    this.initDefaultProducts();
    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.initDailyMissionsForDay(1);
    this.initShiftMiniGoalsForDay(1);
    this.dailySpecialBoard = {
      productIds: ['baguette'],
      promoMode: 'discount_15',
      updatedAtDay: 1,
      attractedCountToday: 0,
      clearedStockCountToday: 0,
    };
    this.updateDailyFeaturedProduct();
    this.checkSecretRecipeUnlocks();
    this.saveCurrentCityState();
    this.syncLeaderboard(true);
    leaderboardService.triggerHappytime();
    this.placementVersion++;

    const totalPct = this.getGoldenCrumbsBonusPct();
    this.setNotice(
      `¡Franquicia Miga de Oro activa! +${crumbsEarned} Migas (+${totalPct}% global) y Súper Panadería Central desbloqueada.`,
    );
    return { ok: true, crumbsEarned };
  }

  syncLeaderboard(forceSdkSync = false): void {
    const totalWealth =
      Math.max(this.lifetimeRevenueAllCycles, this.economy.totalRevenue) + Math.max(0, this.money);
    leaderboardService.submitScores(
      {
        totalCoins: Math.floor(totalWealth),
        nightsSurvived: this.nightsSurvived,
        perfectBakes: this.perfectBakesCount,
      },
      forceSdkSync,
    );
  }

  // ==========================================
  // SERIALIZACIÓN & SNAPSHOT
  // ==========================================

  exportSaveState(): BakerySaveData {
    this.saveCurrentCityState();
    const placed: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placed[id] = { ...tf };
    }

    return {
      version: 4,
      lastSavedAt: Date.now(),
      bakeryName: this.bakeryName,
      bakeryTagCode: this.bakeryTagCode || undefined,
      bakeryFullTag: this.getBakeryFullTag(),
      currentCountryCode: this.currentCountryCode,
      visitedCountries: [...this.visitedCountries],
      conqueredCountries: [...this.conqueredCountries],
      seenUnlockedCountries: [...this.seenUnlockedCountries],
      cityMastered: this.cityMastered,
      level: this.level,
      xp: this.xp,
      money: this.money,
      goldenTickets: this.goldenTickets,
      flourKg: clampStockValue(this.flourKg, this.maxFlourKg),
      maxFlourKg: this.maxFlourKg,
      popularity: Math.round(Math.max(0, Math.min(100, this.popularity))),
      bakeryRating: Math.round(Math.max(1, Math.min(5, this.bakeryRating)) * 100) / 100,
      isOpen: this.isOpen,
      expansionLevel: this.expansionLevel,
      patioLeftUnlocked: this.patioLeftUnlocked,
      patioRightUnlocked: this.patioRightUnlocked,
      parkingUnlocked: this.parkingUnlocked,
      wallColorId: this.wallColorId,
      unlockedWallColors: Array.from(this.unlockedWallColors),
      floorStyleId: this.floorStyleId,
      unlockedFloorStyles: Array.from(this.unlockedFloorStyles),
      awningStyleId: this.awningStyleId,
      unlockedAwningStyles: Array.from(this.unlockedAwningStyles),
      chefOutfitId: this.chefOutfitId,
      unlockedChefOutfits: Array.from(this.unlockedChefOutfits),
      facadeSignStyleId: this.facadeSignStyleId,
      unlockedFacadeSignStyles: Array.from(this.unlockedFacadeSignStyles),
      facadePlanterStyleId: this.facadePlanterStyleId,
      unlockedFacadePlanterStyles: Array.from(this.unlockedFacadePlanterStyles),
      shiftMiniGoals: this.shiftMiniGoals.map((g) => ({ ...g })),
      cleanliness: Math.round(Math.max(0, Math.min(100, this.cleanliness))),
      upgrades: { ...this.upgrades },
      unlockedRewards: Array.from(this.unlockedRewards),
      ownedShopItems: Array.from(this.ownedShopItems),
      storedShopItems: [...this.storedShopItems],
      storedMovableObjects: [...this.storedMovableObjects],
      placedObjects: JSON.parse(JSON.stringify(placed)),
      cityItemLevels: JSON.parse(JSON.stringify(this.cityItemLevels)),
      cityLayouts: JSON.parse(JSON.stringify(this.cityLayouts)),
      layoutPresets: JSON.parse(JSON.stringify(this.layoutPresets)),
      activeLayoutPreset: this.activeLayoutPreset,
      products: JSON.parse(JSON.stringify(this.products)),
      economy: { ...this.economy },
      storyMissions: JSON.parse(JSON.stringify(this.storyMissions)),
      dailyMissions: JSON.parse(JSON.stringify(this.dailyMissions)),
      sideMissions: JSON.parse(JSON.stringify(this.sideMissions)),
      claimedAchievements: this.achievements.filter((a) => a.claimed).map((a) => a.id),
      activeBoosts: { ...this.activeBoosts },
      dailyFeaturedProductId: this.dailyFeaturedProductId,
      activeTakeawayOrder: this.activeTakeawayOrder ? { ...this.activeTakeawayOrder } : null,
      cateringOrder: this.cateringOrder
        ? {
            ...this.cateringOrder,
            items: this.cateringOrder.items.map((it) => ({ ...it })),
          }
        : null,
      hiredStaff: JSON.parse(JSON.stringify(this.hiredStaff)),
      securityUpgrades: { ...this.securityUpgrades },
      clockSeconds: this.clockSeconds,
      dayNumber: this.dayNumber,
      dailyBaseStats: {
        breadSold: this.economy.customersServed,
        batchesBaked: this.economy.batchesBaked,
        flourBought: this.economy.flourPacksBought,
        vipServed: this.economy.vipServed,
      },
      activeSkinId: this.activeSkinId,
      unlockedSkins: Array.from(this.unlockedSkins),
      unlockedSecretRecipes: Array.from(this.unlockedSecretRecipes),
      goldenCrumbs: this.goldenCrumbs,
      prestigeResetCount: this.prestigeResetCount,
      perfectBakesCount: this.perfectBakesCount,
      nightsSurvived: this.nightsSurvived,
      thievesFoiled: this.thievesFoiled,
      nightsSecured: this.nightsSecured,
      lifetimeRevenueAllCycles: Math.max(this.lifetimeRevenueAllCycles, this.economy.totalRevenue),
      principalBakers: JSON.parse(JSON.stringify(this.principalBakers)),
      serviceStreak: this.serviceStreak,
      perfectFreshCharges: this.perfectFreshCharges,
      perfectFreshProductId: this.perfectFreshProductId,
      promoterSkinId: this.promoterSkinId,
      unlockedPromoterSkins: Array.from(this.unlockedPromoterSkins),
      staffEnergy: Math.round(this.staffEnergy),
      staffLastDayInRed: this.staffLastDayInRed,
      extendedShiftEnabled: this.extendedShiftEnabled,
      dayExtendedShiftPaid: this.dayExtendedShiftPaid,
      dayExtendedShiftCost: this.dayExtendedShiftCost,
      unlockedFloorZones: Array.from(this.unlockedFloorZones),
      pendingCashPiles: this.cashPiles.map((p) => ({ ...p })),
      careerBreadsBaked: Math.max(this.careerBreadsBaked, this.economy.totalBreadsBaked ?? 0),
      careerCustomersServed: Math.max(this.careerCustomersServed, this.economy.customersServed ?? 0),
      careerBestStreak: Math.max(
        this.careerBestStreak,
        this.serviceStreak,
        this.bestFlashCombo,
        this.economy.bestHappyStreak ?? 0,
      ),
      dailyPlayStreak: this.dailyPlayStreak,
      bestFlashCombo: this.bestFlashCombo,
      equipmentWear: { ...this.equipmentWear },
      localContracts: JSON.parse(JSON.stringify(this.localContracts)),
      reputationMetrics: JSON.parse(JSON.stringify(this.reputationMetrics)),
      dailySpecialBoard: {
        ...this.dailySpecialBoard,
        productIds: [...this.dailySpecialBoard.productIds],
      },
      cityRegularNeighbors: JSON.parse(JSON.stringify(this.cityRegularNeighbors)),
      activeClearanceProductIds: Array.from(this.activeClearanceProductIds),
      productWasteStats: JSON.parse(JSON.stringify(this.productWasteStats)),
    };
  }

  importSaveState(data: BakerySaveData): void {
    if (!data) return;
    if (typeof data.bakeryName === 'string' && data.bakeryName.trim()) {
      this.bakeryName = data.bakeryName;
    }
    if (typeof data.bakeryTagCode === 'string' && /^\d{4}$/.test(data.bakeryTagCode.trim())) {
      this.bakeryTagCode = data.bakeryTagCode.trim();
    } else if (typeof data.bakeryFullTag === 'string') {
      const hashIdx = data.bakeryFullTag.lastIndexOf('#');
      if (hashIdx > 0) {
        const extractedTag = data.bakeryFullTag.slice(hashIdx + 1).trim();
        if (/^\d{4}$/.test(extractedTag)) {
          this.bakeryTagCode = extractedTag;
        }
      }
    }
    if (typeof data.currentCountryCode === 'string' && data.currentCountryCode) {
      this.currentCountryCode = data.currentCountryCode.toLowerCase();
    }
    this.cityTransitionNonce++;
    if (Array.isArray(data.visitedCountries) && data.visitedCountries.length > 0) {
      this.visitedCountries = Array.from(
        new Set([
          ...data.visitedCountries.map((c) => String(c || '').toLowerCase()).filter(Boolean),
          this.currentCountryCode,
        ]),
      );
    }
    if (Array.isArray(data.conqueredCountries)) {
      this.conqueredCountries = Array.from(
        new Set(data.conqueredCountries.map((c) => String(c || '').toLowerCase()).filter(Boolean)),
      );
    }
    if (Array.isArray(data.seenUnlockedCountries) && data.seenUnlockedCountries.length > 0) {
      this.seenUnlockedCountries = Array.from(
        new Set(data.seenUnlockedCountries.map((c) => String(c || '').toLowerCase()).filter(Boolean)),
      );
    }
    if (typeof data.level === 'number' && Number.isFinite(data.level)) {
      this.level = Math.max(1, Math.floor(data.level));
    }
    if (typeof data.cityMastered === 'boolean') {
      this.cityMastered = data.cityMastered;
    } else {
      this.cityMastered =
        this.level >= MAX_CITY_LEVEL && this.conqueredCountries.includes(this.currentCountryCode);
    }
    if (typeof data.xp === 'number' && Number.isFinite(data.xp)) {
      this.xp = Math.max(0, Math.floor(data.xp));
    }
    if (typeof data.money === 'number' && Number.isFinite(data.money)) {
      this.money = Math.max(0, Math.round(data.money * 100) / 100);
    }
    if (typeof data.goldenTickets === 'number' && Number.isFinite(data.goldenTickets)) {
      this.goldenTickets = Math.max(0, Math.floor(data.goldenTickets));
    }
    if (typeof data.maxFlourKg === 'number' && Number.isFinite(data.maxFlourKg)) {
      this.maxFlourKg = Math.max(20, Math.round(data.maxFlourKg));
    }
    if (typeof data.flourKg === 'number' && Number.isFinite(data.flourKg)) {
      this.flourKg = clampStockValue(data.flourKg, this.maxFlourKg);
    }
    if (typeof data.popularity === 'number' && Number.isFinite(data.popularity)) {
      this.popularity = Math.max(0, Math.min(100, Math.round(data.popularity)));
    }
    if (typeof data.bakeryRating === 'number' && Number.isFinite(data.bakeryRating)) {
      this.bakeryRating = Math.max(1, Math.min(5, Math.round(data.bakeryRating * 100) / 100));
    }
    if (typeof data.isOpen === 'boolean') this.isOpen = data.isOpen;
    if (typeof data.expansionLevel === 'number' && Number.isFinite(data.expansionLevel)) {
      this.expansionLevel = Math.max(0, Math.min(MAX_EXPANSION_LEVEL, Math.floor(data.expansionLevel)));
    }
    if (typeof data.patioLeftUnlocked === 'boolean') this.patioLeftUnlocked = data.patioLeftUnlocked;
    if (typeof data.patioRightUnlocked === 'boolean') this.patioRightUnlocked = data.patioRightUnlocked;
    if (typeof data.parkingUnlocked === 'boolean') this.parkingUnlocked = data.parkingUnlocked;
    if (data.wallColorId) this.wallColorId = data.wallColorId;
    if (Array.isArray(data.unlockedWallColors)) {
      this.unlockedWallColors = new Set(['cream_vanilla', ...data.unlockedWallColors]);
    }
    if (data.floorStyleId) this.floorStyleId = data.floorStyleId;
    if (Array.isArray(data.unlockedFloorStyles)) {
      this.unlockedFloorStyles = new Set(['classic_checker', ...data.unlockedFloorStyles]);
    }
    if (data.awningStyleId) this.awningStyleId = data.awningStyleId;
    if (Array.isArray(data.unlockedAwningStyles)) {
      this.unlockedAwningStyles = new Set(['classic_boulangerie', ...data.unlockedAwningStyles]);
    }
    if (isValidChefOutfitId(data.chefOutfitId)) {
      this.chefOutfitId = data.chefOutfitId;
    }
    if (Array.isArray(data.unlockedChefOutfits)) {
      this.unlockedChefOutfits = new Set([
        DEFAULT_CHEF_OUTFIT,
        ...data.unlockedChefOutfits.filter(isValidChefOutfitId),
      ]);
    }
    if (isValidFacadeSignStyleId(data.facadeSignStyleId)) {
      this.facadeSignStyleId = data.facadeSignStyleId;
    }
    if (Array.isArray(data.unlockedFacadeSignStyles)) {
      this.unlockedFacadeSignStyles = new Set([
        DEFAULT_FACADE_SIGN_STYLE,
        ...data.unlockedFacadeSignStyles.filter(isValidFacadeSignStyleId),
      ]);
    }
    if (isValidFacadePlanterStyleId(data.facadePlanterStyleId)) {
      this.facadePlanterStyleId = data.facadePlanterStyleId;
    }
    if (Array.isArray(data.unlockedFacadePlanterStyles)) {
      this.unlockedFacadePlanterStyles = new Set([
        DEFAULT_FACADE_PLANTER_STYLE,
        ...data.unlockedFacadePlanterStyles.filter(isValidFacadePlanterStyleId),
      ]);
    }
    if (Array.isArray(data.shiftMiniGoals) && data.shiftMiniGoals.length > 0) {
      this.shiftMiniGoals = data.shiftMiniGoals.slice(0, 2).map((g) => ({ ...g }));
    } else if (this.shiftMiniGoals.length === 0) {
      this.initShiftMiniGoalsForDay(this.dayNumber);
    }
    if (typeof data.cleanliness === 'number' && Number.isFinite(data.cleanliness)) {
      this.cleanliness = Math.max(0, Math.min(100, Math.round(data.cleanliness)));
    }
    if (data.upgrades && typeof data.upgrades === 'object') {
      Object.assign(this.upgrades, data.upgrades);
    }
    if (Array.isArray(data.unlockedRewards)) {
      this.unlockedRewards = new Set(data.unlockedRewards);
    }
    if (Array.isArray(data.ownedShopItems)) {
      this.ownedShopItems = new Set(data.ownedShopItems);
    }
    if (Array.isArray(data.storedShopItems)) {
      this.storedShopItems = [...data.storedShopItems];
    }
    if (Array.isArray(data.storedMovableObjects)) {
      this.storedMovableObjects = [...data.storedMovableObjects];
    }
    if (data.cityItemLevels && typeof data.cityItemLevels === 'object') {
      this.cityItemLevels = JSON.parse(JSON.stringify(data.cityItemLevels));
    }
    if (data.cityLayouts && typeof data.cityLayouts === 'object') {
      const normalizedLayouts: Record<string, CityPlacementSaveState> = {};
      for (const [rawCode, entry] of Object.entries(data.cityLayouts)) {
        if (!rawCode || !entry) continue;
        const code = rawCode.toLowerCase();
        normalizedLayouts[code] = JSON.parse(JSON.stringify({ ...entry, cityCode: code }));
      }
      this.cityLayouts = normalizedLayouts;
    }
    if (data.layoutPresets && typeof data.layoutPresets === 'object') {
      this.layoutPresets = JSON.parse(JSON.stringify(data.layoutPresets));
    }
    if (data.activeLayoutPreset !== undefined) {
      this.activeLayoutPreset = data.activeLayoutPreset ?? null;
    }

    if (data.economy && typeof data.economy === 'object') {
      Object.assign(this.economy, data.economy);
      const minRealFlourCost =
        Math.max(0, Math.floor(this.economy.flourPacksBought || 0)) * FLOUR_PACK_COST;
      const curIngCost = Math.max(0, Number(this.economy.totalIngredientCost) || 0);
      if (curIngCost < minRealFlourCost) {
        const missingIngCost = minRealFlourCost - curIngCost;
        this.economy.totalIngredientCost = Math.round(minRealFlourCost * 100) / 100;
        if (this.economy.totalOperatingCost >= missingIngCost) {
          this.economy.totalOperatingCost =
            Math.max(
              0,
              Math.round((this.economy.totalOperatingCost - missingIngCost) * 100) / 100,
            );
        }
      }
    }
    if (data.activeBoosts && typeof data.activeBoosts === 'object') {
      Object.assign(this.activeBoosts, data.activeBoosts);
    }
    if (data.dailyFeaturedProductId && this.products[data.dailyFeaturedProductId]) {
      this.dailyFeaturedProductId = data.dailyFeaturedProductId;
    }
    if (Array.isArray(data.storyMissions) && data.storyMissions.length > 0) {
      this.storyMissions = JSON.parse(JSON.stringify(data.storyMissions));
    }
    if (Array.isArray(data.dailyMissions) && data.dailyMissions.length > 0) {
      this.dailyMissions = JSON.parse(JSON.stringify(data.dailyMissions));
    } else if (this.dailyMissions.length === 0) {
      this.initDailyMissionsForDay(this.dayNumber);
    }
    if (Array.isArray(data.sideMissions) && data.sideMissions.length > 0) {
      this.sideMissions = JSON.parse(JSON.stringify(data.sideMissions));
    }
    if (Array.isArray(data.claimedAchievements)) {
      const claimedSet = new Set(data.claimedAchievements);
      for (let i = 0; i < this.achievements.length; i++) {
        if (claimedSet.has(this.achievements[i].id)) {
          this.achievements[i].claimed = true;
        }
      }
    }
    if (Array.isArray(data.hiredStaff)) {
      const clonedStaff = JSON.parse(JSON.stringify(data.hiredStaff)) as HiredStaffMember[];
      this.hiredStaff = clonedStaff
        .filter((s) => s && typeof s === 'object' && typeof s.id === 'string')
        .map((s) => {
          const baseLvl = Math.max(1, Math.min(10, Math.floor(Number(s.level) || 1)));
          return {
            ...s,
            level: baseLvl,
            speedLevel: Math.max(1, Math.min(10, Math.floor(Number(s.speedLevel) || baseLvl))),
            capacityLevel: Math.max(
              1,
              Math.min(10, Math.floor(Number(s.capacityLevel) || baseLvl)),
            ),
          };
        });
    }
    if (data.securityUpgrades && typeof data.securityUpgrades === 'object') {
      Object.assign(this.securityUpgrades, data.securityUpgrades);
    }
    if (typeof data.clockSeconds === 'number' && Number.isFinite(data.clockSeconds)) {
      this.clockSeconds = Math.max(0, data.clockSeconds % 360);
      this.lastClockHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;
    }
    if (typeof data.dayNumber === 'number' && Number.isFinite(data.dayNumber)) {
      this.dayNumber = Math.max(1, Math.floor(data.dayNumber));
      this.economy.dayNumber = this.dayNumber;
    } else if (typeof this.economy.dayNumber === 'number' && this.economy.dayNumber >= 1) {
      this.dayNumber = Math.floor(this.economy.dayNumber);
    }

    // Restaurar campos de Expansión v1.1 de forma retrocompatible
    if (data.activeSkinId) {
      this.activeSkinId = getBakerySkinConfig(data.activeSkinId).id;
    }
    if (Array.isArray(data.unlockedSkins)) {
      this.unlockedSkins = new Set<BakerySkinId>(['classic_brick', ...data.unlockedSkins]);
    } else {
      this.unlockedSkins = new Set<BakerySkinId>(['classic_brick']);
    }
    this.unlockedSkins.add(this.activeSkinId);

    if (Array.isArray(data.unlockedSecretRecipes)) {
      this.unlockedSecretRecipes = new Set<SecretRecipeId>(data.unlockedSecretRecipes);
    }
    if (typeof data.goldenCrumbs === 'number' && Number.isFinite(data.goldenCrumbs)) {
      this.goldenCrumbs = Math.max(0, Math.floor(data.goldenCrumbs));
    }
    if (typeof data.prestigeResetCount === 'number' && Number.isFinite(data.prestigeResetCount)) {
      this.prestigeResetCount = Math.max(0, Math.floor(data.prestigeResetCount));
    }
    if (typeof data.perfectBakesCount === 'number' && Number.isFinite(data.perfectBakesCount)) {
      this.perfectBakesCount = Math.max(0, Math.floor(data.perfectBakesCount));
    }
    if (typeof data.nightsSurvived === 'number' && Number.isFinite(data.nightsSurvived)) {
      this.nightsSurvived = Math.max(0, Math.floor(data.nightsSurvived));
    }
    if (typeof data.thievesFoiled === 'number' && Number.isFinite(data.thievesFoiled)) {
      this.thievesFoiled = Math.max(0, Math.floor(data.thievesFoiled));
    }
    if (typeof data.nightsSecured === 'number' && Number.isFinite(data.nightsSecured)) {
      this.nightsSecured = Math.max(0, Math.floor(data.nightsSecured));
    }
    if (
      typeof data.lifetimeRevenueAllCycles === 'number' &&
      Number.isFinite(data.lifetimeRevenueAllCycles)
    ) {
      this.lifetimeRevenueAllCycles = Math.max(
        this.economy.totalRevenue,
        Math.round(data.lifetimeRevenueAllCycles * 100) / 100,
      );
    } else {
      this.lifetimeRevenueAllCycles = Math.max(0, this.economy.totalRevenue);
    }

    if (data.principalBakers && typeof data.principalBakers === 'object') {
      const ids: PrincipalBakerId[] = ['master_baker', 'master_cashier', 'master_barista'];
      for (const id of ids) {
        const src = data.principalBakers[id];
        if (src) {
          this.principalBakers[id] = {
            id,
            speedLevel: Math.max(1, Math.min(MAX_PRINCIPAL_SKILL_LEVEL, Math.floor(src.speedLevel || 1))),
            carryLevel: Math.max(1, Math.min(MAX_PRINCIPAL_SKILL_LEVEL, Math.floor(src.carryLevel || 1))),
            charismaLevel: Math.max(1, Math.min(MAX_PRINCIPAL_SKILL_LEVEL, Math.floor(src.charismaLevel || 1))),
            uniformStyle: BAKER_UNIFORM_STYLES.some((s) => s.id === src.uniformStyle)
              ? src.uniformStyle
              : 'match_skin',
          };
        }
      }
    }
    if (typeof data.serviceStreak === 'number' && Number.isFinite(data.serviceStreak)) {
      this.serviceStreak = Math.max(0, Math.floor(data.serviceStreak));
    }
    this.careerBreadsBaked = Math.max(
      typeof data.careerBreadsBaked === 'number' && Number.isFinite(data.careerBreadsBaked)
        ? Math.floor(data.careerBreadsBaked)
        : 0,
      Math.floor(this.economy.totalBreadsBaked ?? 0),
    );
    this.careerCustomersServed = Math.max(
      typeof data.careerCustomersServed === 'number' && Number.isFinite(data.careerCustomersServed)
        ? Math.floor(data.careerCustomersServed)
        : 0,
      Math.floor(this.economy.customersServed ?? 0),
    );
    this.careerBestStreak = Math.max(
      typeof data.careerBestStreak === 'number' && Number.isFinite(data.careerBestStreak)
        ? Math.floor(data.careerBestStreak)
        : 0,
      this.serviceStreak,
      Math.floor(this.economy.bestHappyStreak ?? 0),
    );
    this.dailyPlayStreak =
      typeof data.dailyPlayStreak === 'number' && Number.isFinite(data.dailyPlayStreak)
        ? Math.max(0, Math.floor(data.dailyPlayStreak))
        : 0;
    this.bestFlashCombo =
      typeof data.bestFlashCombo === 'number' && Number.isFinite(data.bestFlashCombo)
        ? Math.max(0, Math.floor(data.bestFlashCombo))
        : 0;
    this.flashComboCount = 0;
    this.flashComboTimer = 0;
    this.activeFlashOrder = null;
    this.flashOrderCooldown = 14;
    if (typeof data.perfectFreshCharges === 'number' && Number.isFinite(data.perfectFreshCharges)) {
      this.perfectFreshCharges = Math.max(0, Math.min(9, Math.floor(data.perfectFreshCharges)));
    }
    if (data.perfectFreshProductId && this.products[data.perfectFreshProductId]) {
      this.perfectFreshProductId = data.perfectFreshProductId;
    }
    if (data.promoterSkinId && PROMOTER_SKINS_CATALOG.some((s) => s.id === data.promoterSkinId)) {
      this.promoterSkinId = data.promoterSkinId;
    }
    if (Array.isArray(data.unlockedPromoterSkins)) {
      this.unlockedPromoterSkins = new Set<PromoterSkinId>([
        'classic_flyer',
        ...data.unlockedPromoterSkins,
      ]);
      this.unlockedPromoterSkins.add(this.promoterSkinId);
    }
    if (typeof data.staffEnergy === 'number' && Number.isFinite(data.staffEnergy)) {
      this.staffEnergy = Math.max(35, Math.min(100, Math.round(data.staffEnergy)));
    }
    if (typeof data.staffLastDayInRed === 'boolean') {
      this.staffLastDayInRed = data.staffLastDayInRed;
    }
    if (typeof data.extendedShiftEnabled === 'boolean') {
      this.extendedShiftEnabled = data.extendedShiftEnabled;
    }
    if (typeof data.dayExtendedShiftPaid === 'boolean') {
      this.dayExtendedShiftPaid = data.dayExtendedShiftPaid;
    }
    if (typeof data.dayExtendedShiftCost === 'number' && Number.isFinite(data.dayExtendedShiftCost)) {
      this.dayExtendedShiftCost = Math.max(0, data.dayExtendedShiftCost);
    }
    const mergedFloorZones: BakeryFloorZoneId[] = [];
    const addValidZone = (z: unknown) => {
      if (
        z === 'coffee_bar' ||
        z === 'second_oven' ||
        z === 'cold_pastry_case' ||
        z === 'vip_tables_zone'
      ) {
        mergedFloorZones.push(z);
      }
    };
    if (Array.isArray(data.unlockedFloorZones)) {
      data.unlockedFloorZones.forEach(addValidZone);
    }
    const activeCitySavedZones = data.cityLayouts?.[this.currentCountryCode]?.unlockedFloorZones;
    if (Array.isArray(activeCitySavedZones)) {
      activeCitySavedZones.forEach(addValidZone);
    }
    this.unlockedFloorZones = new Set<BakeryFloorZoneId>(mergedFloorZones);
    if (Array.isArray(data.pendingCashPiles)) {
      this.cashPiles = data.pendingCashPiles
        .filter((p) => p && typeof p.amount === 'number' && p.amount > 0)
        .map((p) => ({ ...p }));
    } else {
      this.cashPiles = [];
    }

    if (data.placedObjects && Object.keys(data.placedObjects).length > 0) {
      this.placedObjects.clear();
      for (const [id, tf] of Object.entries(data.placedObjects)) {
        if (tf) this.placedObjects.set(id as MovableObjectId, tf);
      }
    }

    this.ensureStarterArtisanEquipment();
    const maxStock = this.getMaxStockPerProduct();

    if (data.products && typeof data.products === 'object') {
      for (const [pid, st] of Object.entries(data.products)) {
        if (st && this.products[pid as ProductId]) {
          Object.assign(this.products[pid as ProductId], st);
          this.products[pid as ProductId].stock = clampStockValue(
            this.products[pid as ProductId].stock,
            maxStock,
          );
        }
      }
    }

    if (data.cateringOrder) {
      this.cateringOrder = {
        ...data.cateringOrder,
        items: Array.isArray(data.cateringOrder.items)
          ? data.cateringOrder.items.map((it) => ({ ...it }))
          : [],
      };
    } else {
      this.cateringOrder = null;
    }

    if (data.activeTakeawayOrder) {
      this.activeTakeawayOrder = { ...data.activeTakeawayOrder };
    }

    if (data.equipmentWear && typeof data.equipmentWear === 'object') {
      this.equipmentWear = {
        ovens: Math.max(0, Math.min(100, Number(data.equipmentWear.ovens) || 0)),
        coffeeBar: Math.max(0, Math.min(100, Number(data.equipmentWear.coffeeBar) || 0)),
        displays: Math.max(0, Math.min(100, Number(data.equipmentWear.displays) || 0)),
        register: Math.max(0, Math.min(100, Number(data.equipmentWear.register) || 0)),
      };
    } else {
      this.equipmentWear = { ovens: 0, coffeeBar: 0, displays: 0, register: 0 };
    }

    if (data.localContracts && typeof data.localContracts === 'object') {
      this.localContracts = JSON.parse(JSON.stringify(data.localContracts));
      if (!Array.isArray(this.localContracts.offers) || this.localContracts.offers.length === 0) {
        this.refreshLocalContractOffers(true);
      }
    } else {
      this.refreshLocalContractOffers(true);
    }
    this.reputationMetrics = this.normalizeReputationMetrics(data.reputationMetrics);
    if (data.dailySpecialBoard && Array.isArray(data.dailySpecialBoard.productIds)) {
      this.dailySpecialBoard = {
        productIds: data.dailySpecialBoard.productIds.slice(0, 2),
        promoMode:
          data.dailySpecialBoard.promoMode === 'combo_bonus' ? 'combo_bonus' : 'discount_15',
        updatedAtDay: Math.max(1, Math.floor(data.dailySpecialBoard.updatedAtDay ?? this.dayNumber)),
        attractedCountToday: Math.max(
          0,
          Math.floor(data.dailySpecialBoard.attractedCountToday ?? 0),
        ),
        clearedStockCountToday: Math.max(
          0,
          Math.floor(data.dailySpecialBoard.clearedStockCountToday ?? 0),
        ),
      };
    } else {
      this.dailySpecialBoard = {
        productIds: [this.dailyFeaturedProductId],
        promoMode: 'discount_15',
        updatedAtDay: this.dayNumber,
        attractedCountToday: 0,
        clearedStockCountToday: 0,
      };
    }
    this.cityRegularNeighbors = {};
    if (data.cityRegularNeighbors && typeof data.cityRegularNeighbors === 'object') {
      for (const [rawCode, list] of Object.entries(data.cityRegularNeighbors)) {
        if (!rawCode) continue;
        const code = rawCode.toLowerCase();
        this.cityRegularNeighbors[code] = normalizeRegularNeighborsList(list, code);
      }
    }
    if (!this.cityRegularNeighbors[this.currentCountryCode]) {
      const citySavedRegs = data.cityLayouts?.[this.currentCountryCode]?.regularNeighbors;
      this.cityRegularNeighbors[this.currentCountryCode] = normalizeRegularNeighborsList(
        citySavedRegs,
        this.currentCountryCode,
      );
    }
    this.activeClearanceProductIds = new Set(
      Array.isArray(data.activeClearanceProductIds)
        ? data.activeClearanceProductIds.filter((pid) => Boolean(this.products[pid]))
        : [],
    );
    this.productWasteStats = this.normalizeProductWasteStats(
      data.productWasteStats ?? data.cityLayouts?.[this.currentCountryCode]?.productWasteStats,
    );
    this.navCacheVersion = -1;

    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.syncMissionsProgress();
    this.checkSecretRecipeUnlocks();
    this.sanitizeStorageConsistency();
    // Asegurar que la ciudad activa quede respaldada con todos sus campos de sucursal
    this.saveCurrentCityState();
    this.placementVersion++;
  }

  getSnapshot(): BakerySnapshot {
    this.sanitizeStorageConsistency();
    this.syncMissionsProgress();
    const placedItems: Partial<Record<ShopItemId, PlacedItemTransform>> = {};
    const placedObjects: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placedObjects[id] = tf;
      if (isShopItemId(id)) placedItems[id] = tf;
    }

    const cityChallenge = buildCityChallengeForWorld(this.level, this.currentCountryCode);
    const unlockedCountries = this.getUnlockedCountryCodes();
    const unseenUnlockedCountries = unlockedCountries.filter(
      (c) => !this.seenUnlockedCountries.includes(c),
    );

    const safePop = Math.max(0, Math.min(100, Math.round(this.popularity)));
    const safeXp = Math.max(0, Math.floor(this.xp));
    const safeMaxFlour = Math.max(20, Math.round(this.maxFlourKg));
    const safeFlour = clampStockValue(this.flourKg, safeMaxFlour);
    const maxStock = this.getMaxStockPerProduct();

    // Garantizar que el snapshot nunca exponga stocks fuera de [0, maxStock]
    const safeProducts: Record<ProductId, ProductState> = {} as Record<ProductId, ProductState>;
    for (const key of Object.keys(this.products) as ProductId[]) {
      const p = this.products[key];
      const clamped = clampStockValue(p.stock, maxStock);
      const clampedGolden = Math.min(clamped, Math.max(0, Math.floor(p.goldenStock ?? 0)));
      if (p.stock !== clamped) p.stock = clamped;
      if ((p.goldenStock ?? 0) !== clampedGolden) p.goldenStock = clampedGolden;
      safeProducts[key] = { ...p, stock: clamped, goldenStock: clampedGolden };
    }

    const urgentMap = new Map<
      ProductId,
      { waitingCount: number; maxWaitPct: number; isRegisterWaiting: boolean }
    >();
    for (let i = 0; i < this.customers.length; i++) {
      const cust = this.customers[i];
      if (
        cust.state === 'entering' ||
        cust.state === 'browsing' ||
        cust.state === 'queuing' ||
        cust.state === 'paying'
      ) {
        const entry = urgentMap.get(cust.desiredProduct) ?? {
          waitingCount: 0,
          maxWaitPct: 0,
          isRegisterWaiting: false,
        };
        entry.waitingCount++;
        const waitPct =
          cust.maxPatience > 0
            ? Math.min(100, Math.round((cust.waitTimer / cust.maxPatience) * 100))
            : 0;
        if (waitPct > entry.maxWaitPct) entry.maxWaitPct = waitPct;
        if (cust.state === 'paying' || cust.state === 'queuing') {
          entry.isRegisterWaiting = true;
        }
        urgentMap.set(cust.desiredProduct, entry);
      }
    }
    if (this.activeTakeawayOrder) {
      for (const it of this.activeTakeawayOrder.items) {
        const st = safeProducts[it.productId];
        if (st && st.stock < it.required) {
          const entry = urgentMap.get(it.productId) ?? {
            waitingCount: 0,
            maxWaitPct: 50,
            isRegisterWaiting: false,
          };
          entry.waitingCount += 1;
          entry.maxWaitPct = Math.max(entry.maxWaitPct, 60);
          urgentMap.set(it.productId, entry);
        }
      }
    }
    const urgentProductCounts: Partial<Record<ProductId, number>> = {};
    const urgentOrders: UrgentOrderSummary[] = [];
    for (const [pid, info] of urgentMap.entries()) {
      urgentProductCounts[pid] = info.waitingCount;
      const curStock = safeProducts[pid]?.stock ?? 0;
      urgentOrders.push({
        productId: pid,
        waitingCount: info.waitingCount,
        stock: curStock,
        outOfStock: curStock <= 0,
        maxWaitPct: info.maxWaitPct,
        isRegisterWaiting: info.isRegisterWaiting,
      });
    }
    urgentOrders.sort((a, b) => {
      if (a.outOfStock !== b.outOfStock) return a.outOfStock ? -1 : 1;
      if (a.isRegisterWaiting !== b.isRegisterWaiting) return a.isRegisterWaiting ? -1 : 1;
      if (b.maxWaitPct !== a.maxWaitPct) return b.maxWaitPct - a.maxWaitPct;
      return b.waitingCount - a.waitingCount;
    });

    const minFlourSpend =
      Math.max(0, Math.floor(this.economy.flourPacksBought || 0)) * FLOUR_PACK_COST;
    if ((this.economy.totalIngredientCost || 0) < minFlourSpend) {
      const diff = minFlourSpend - Math.max(0, this.economy.totalIngredientCost || 0);
      this.economy.totalIngredientCost = Math.round(minFlourSpend * 100) / 100;
      if (this.economy.totalOperatingCost >= diff) {
        this.economy.totalOperatingCost = Math.max(
          0,
          Math.round((this.economy.totalOperatingCost - diff) * 100) / 100,
        );
      }
    }

    const cityProgressSummary = this.buildCityProgressSummary();
    const chainBonus = this.getCityChainBonusSummary(cityProgressSummary, unlockedCountries);
    const priorityRecommendation = this.computePriorityRecommendation(safeProducts, urgentOrders);
    const careerStats = this.buildCareerStatsSummary(chainBonus);

    return {
      bakeryName: this.bakeryName,
      bakeryTagCode: this.bakeryTagCode,
      bakeryFullTag: this.getBakeryFullTag(),
      expansionLevel: this.expansionLevel,
      maxExpansionLevel: MAX_EXPANSION_LEVEL,
      patioLeftUnlocked: this.patioLeftUnlocked,
      patioRightUnlocked: this.patioRightUnlocked,
      parkingUnlocked: this.parkingUnlocked,
      activeDeliveryCount: this.deliveryRiders.length,
      wallColorId: this.wallColorId,
      unlockedWallColors: Array.from(this.unlockedWallColors),
      floorStyleId: this.floorStyleId,
      unlockedFloorStyles: Array.from(this.unlockedFloorStyles),
      awningStyleId: this.awningStyleId,
      unlockedAwningStyles: Array.from(this.unlockedAwningStyles),
      chefOutfitId: this.chefOutfitId,
      unlockedChefOutfits: Array.from(this.unlockedChefOutfits),
      facadeSignStyleId: this.facadeSignStyleId,
      unlockedFacadeSignStyles: Array.from(this.unlockedFacadeSignStyles),
      facadePlanterStyleId: this.facadePlanterStyleId,
      unlockedFacadePlanterStyles: Array.from(this.unlockedFacadePlanterStyles),
      shiftMiniGoals: this.shiftMiniGoals.map((g) => ({ ...g })),
      expressCustomerCount: this.customers.filter(
        (c) =>
          c.visitMode !== 'dine_in' &&
          c.state !== 'leaving_happy' &&
          c.state !== 'leaving_angry',
      ).length,
      dineInCustomerCount: this.customers.filter(
        (c) =>
          c.visitMode === 'dine_in' &&
          c.state !== 'leaving_happy' &&
          c.state !== 'leaving_angry',
      ).length,
      cleanliness: Math.round(Math.max(0, Math.min(100, this.cleanliness))),
      cleanlinessDecayPerSec: this.getCleanlinessDecayPerSec(),
      isOpen: this.isOpen,
      speed: this.speed,
      money: Math.round(this.money * 100) / 100,
      goldenTickets: Math.max(0, Math.floor(this.goldenTickets)),
      level: Math.max(1, Math.floor(this.level)),
      xp: safeXp,
      xpToNext: getXpRequiredForLevel(this.level),
      duelReady:
        this.level <= MAX_CITY_LEVEL &&
        !this.cityMastered &&
        safeXp >= getXpRequiredForLevel(this.level),
      duelTriggerNonce: this.duelTriggerNonce,
      cityChallenge,
      currentCountryCode: this.currentCountryCode,
      visitedCountries: [...this.visitedCountries],
      conqueredCountries: [...this.conqueredCountries],
      unlockedCountries,
      unseenUnlockedCountries,
      highestCityLevel: this.getEffectiveWorldUnlockLevel(),
      cityProgressSummary,
      prestigeBonusPct: this.getPrestigeBonusPct(),
      canRelocateCity: this.canRelocateCity(),
      cityMastered: this.cityMastered,
      flourKg: safeFlour,
      maxFlourKg: safeMaxFlour,
      popularity: safePop,
      bakeryRating: Math.round(Math.max(1, Math.min(5, this.bakeryRating)) * 100) / 100,
      ovenLevel: this.upgrades.ovenSpeed + 1,
      maxOvenSlots: this.getMaxOvenSlots(),
      displayLevel: this.upgrades.displayCapacity + 1,
      maxStockPerProduct: maxStock,
      upgrades: { ...this.upgrades },
      unlockedRewards: Array.from(this.unlockedRewards),
      ownedShopItems: Array.from(this.ownedShopItems),
      storedShopItems: [...this.storedShopItems],
      storedMovableObjects: [...this.storedMovableObjects],
      cityItemLevels: this.cityItemLevels,
      placedItems,
      placedObjects,
      layoutPresets: this.layoutPresets,
      activeLayoutPreset: this.activeLayoutPreset,
      activeBoosts: { ...this.activeBoosts },
      missions: [
        ...this.dailyMissions.filter((m) => this.isMissionEligibleForCurrentLevel(m)),
        ...this.sideMissions.filter((m) => this.isMissionEligibleForCurrentLevel(m)),
        ...this.storyMissions.filter((m) => this.isMissionEligibleForCurrentLevel(m)),
      ],
      claimableMissionCount: [
        ...this.dailyMissions,
        ...this.sideMissions,
        ...this.storyMissions,
      ].filter(
        (m) => this.isMissionEligibleForCurrentLevel(m) && !m.claimed && m.progress >= m.target,
      ).length,
      achievements: [...this.achievements],
      claimableAchievementCount: this.achievements.filter((a) => !a.claimed && a.progress >= a.target).length,
      products: safeProducts,
      activeBatches: [...this.activeBatches],
      economy: { ...this.economy },
      customerCount: this.customers.length,
      queueLength: this.customers.filter((c) => c.state === 'queuing').length,
      comboStreak: this.comboStreak,
      comboMultiplier: this.comboMultiplier,
      rushHourActive: this.rushHourActive,
      rushHourRemaining: this.rushHourRemaining,
      rushHourDuration: this.rushHourDuration,
      rushHourNonce: this.rushHourNonce,
      sessionMissions: [...this.sessionMissions],
      dailyFeaturedProductId: this.dailyFeaturedProductId,
      activeTakeawayOrder: this.activeTakeawayOrder
        ? {
            ...this.activeTakeawayOrder,
            items: this.activeTakeawayOrder.items.map((it) => ({ ...it })),
            specialTouch: this.activeTakeawayOrder.specialTouch
              ? { ...this.activeTakeawayOrder.specialTouch }
              : null,
          }
        : null,
      cateringOrder: this.cateringOrder,
      lastVipReview: this.lastVipReview,
      vipReviewNonce: this.vipReviewNonce,
      lastCustomerReview: this.lastCustomerReview,
      customerReviewNonce: this.customerReviewNonce,
      urgentOrders: urgentOrders.slice(0, 4),
      urgentProductCounts,
      lastNotice: this.lastNotice,
      lastNoticeSpec: this.lastNoticeSpec,
      clockTimeStr: this.getClockTimeStr(),
      inGameHour: this.getInGameHour(),
      timeOfDay: this.getTimeOfDay(),
      dayNumber: this.dayNumber,
      lastDaySummary: this.lastDaySummary,
      lastDaySummaryNonce: this.lastDaySummaryNonce,
      hiredStaff: [...this.hiredStaff],
      securityUpgrades: { ...this.securityUpgrades },
      activeThief: this.activeThief ? { ...this.activeThief } : null,
      waitingCounterCount: this.customers.filter((c) => c.state === 'paying').length,
      waitingTableServiceCount: this.customers.filter(
        (c) =>
          c.state === 'sitting' &&
          c.seatedTableId &&
          !c.hasWaitedInSeat &&
          Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.4,
      ).length,
      hasBakerStaff: this.hasBakerStaff(),
      hasCashierStaff: this.hasCashierStaff(),
      hasServerStaff: this.hasServerStaff(),
      hasCleanerStaff: this.hasCleanerStaff(),
      hasPromoterStaff: this.hasPromoterStaff(),
      hasBaristaStaff: this.hasBaristaStaff(),
      hasGuardStaff: this.hasGuardStaff(),
      dailyRentCost: this.getDailyRentCost(),
      promoterSkinId: this.promoterSkinId,
      unlockedPromoterSkins: Array.from(this.unlockedPromoterSkins),
      // Expansión v1.1
      activeSkinId: this.activeSkinId,
      unlockedSkins: Array.from(this.unlockedSkins),
      weatherId: this.weatherId,
      weatherRemainingSeconds: Math.max(0, Math.ceil(this.weatherRemainingSeconds)),
      weatherDurationSeconds: this.weatherDurationSeconds,
      unlockedSecretRecipes: Array.from(this.unlockedSecretRecipes),
      secretRecipeBonusPct: this.getSecretRecipeBonusPct(),
      goldenCrumbs: this.goldenCrumbs,
      goldenCrumbsBonusPct: this.getGoldenCrumbsBonusPct(),
      prestigeResetCount: this.prestigeResetCount,
      earnableGoldenCrumbs: calculateEarnableGoldenCrumbs(this.economy.totalRevenue, this.level),
      perfectBakesCount: this.perfectBakesCount,
      perfectBakeOpportunity: this.perfectBakeOpportunity
        ? { ...this.perfectBakeOpportunity }
        : null,
      nightsSurvived: this.nightsSurvived,
      lifetimeRevenueAllCycles: Math.max(this.lifetimeRevenueAllCycles, this.economy.totalRevenue),
      principalBakers: {
        master_baker: { ...this.principalBakers.master_baker },
        master_cashier: { ...this.principalBakers.master_cashier },
        master_barista: { ...this.principalBakers.master_barista },
      },
      activeVipCritic: this.activeVipCritic
        ? {
            ...this.activeVipCritic,
            items: this.activeVipCritic.items.map((it) => ({ ...it })),
          }
        : null,
      pendingVipChest: this.pendingVipChest ? { ...this.pendingVipChest } : null,
      superBakeryUnlocked: this.isSuperBakeryUnlocked(),
      activeExportOrder: this.activeExportOrder
        ? {
            ...this.activeExportOrder,
            items: this.activeExportOrder.items.map((it) => ({ ...it })),
          }
        : null,
      serviceStreak: this.serviceStreak,
      serviceStreakTipMult: getServiceStreakTipMultiplier(this.serviceStreak),
      festiveStreakRemaining: Math.ceil(this.festiveStreakRemaining),
      festiveStreakNonce: this.festiveStreakNonce,
      perfectFreshCharges: this.perfectFreshCharges,
      perfectFreshProductId: this.perfectFreshProductId,
      thievesFoiled: this.thievesFoiled,
      nightsSecured: this.nightsSecured,
      staffVisualState: {
        bakerTask: this.staff.bakerTask,
        cashierTask: this.staff.cashierTask,
        serverTask: this.staff.serverTask,
        cleanerTask: this.staff.cleanerTask,
        promoterTask: this.staff.promoterTask,
        promoterSkinId: this.staff.promoterSkinId,
        baristaTask: this.staff.baristaTask,
        guardTask: this.staff.guardTask,
        guardOnDuty: this.staff.guardOnDuty,
      },
      staffEnergy: Math.round(Math.max(0, Math.min(100, this.staffEnergy))),
      staffMood: this.getStaffMood(),
      staffSpeedMultiplier: this.getStaffSpeedMultiplier(),
      staffMoraleBoostSeconds: Math.max(0, Math.ceil(this.staffMoraleBoostSeconds)),
      staffLastDayInRed: this.staffLastDayInRed,
      staffBreakCost: this.getStaffBreakCost(),
      extendedShiftEnabled: this.extendedShiftEnabled,
      extendedShiftActiveNow: this.isExtendedShiftWindowActive(),
      extendedShiftDailyCost: this.getExtendedShiftDailyCost(),
      unlockedFloorZones: Array.from(this.unlockedFloorZones),
      pendingCashTotal: Math.round(
        this.cashPiles.reduce((sum, p) => sum + p.amount, 0) * 100,
      ) / 100,
      pendingCashPilesCount: this.cashPiles.length,
      isHighDemandNow: this.isHighDemandActive(),
      priorityRecommendation,
      chainBonus,
      careerStats,
      dailyPlayStreak: this.dailyPlayStreak,
      dailyPlayStreakBonusPct: this.getDailyPlayStreakBonusPct(),
      happyHourCombo: (() => {
        const mult = this.getFlashComboMultipliers();
        return {
          active: this.rushHourActive,
          remainingSeconds: Math.max(0, Math.ceil(this.rushHourRemaining)),
          durationSeconds: this.rushHourDuration,
          comboCount: this.flashComboCount,
          tipMultiplier: mult.tipMult,
          xpMultiplier: mult.xpMult,
          comboTimer: Math.max(0, Math.round(this.flashComboTimer * 10) / 10),
          comboMaxTimer: this.flashComboMaxTimer,
          bestComboToday: this.dayBestFlashCombo,
          flashOrder: this.activeFlashOrder ? { ...this.activeFlashOrder } : null,
        };
      })(),
      wasteSummary: this.getWasteSummary(),
      maxActiveCustomers: this.getMaxActiveCustomers(),
      localContracts: this.getLocalContractsSnapshot(),
      equipmentWearSummary: this.getEquipmentWearSummary(),
      seasonalTheme: this.getSeasonalSnapshot(),
      reputationSummary: this.getReputationSummarySnapshot(),
      hygieneState: this.getHygieneSummary(),
      dailySpecialBoard: this.getDailySpecialBoardState(),
      neighborhoodRegulars: this.getCityRegularNeighbors().map((r) => ({ ...r })),
      ...(() => {
        const econ = this.buildProductEconomicsMap();
        return {
          productEconomics: econ.map,
          bestMarginProductId: econ.bestProductId,
          activeClearanceProductIds: Array.from(this.activeClearanceProductIds).filter(
            (pid) => (this.products[pid]?.stock ?? 0) >= 1,
          ),
        };
      })(),
    };
  }
}
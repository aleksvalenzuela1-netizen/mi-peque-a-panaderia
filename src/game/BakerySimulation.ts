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
  BAKERY_LAYOUT,
  BakeryExpansionMetrics,
  BakerySaveData,
  BakerySnapshot,
  canPlaceMovableInPatio,
  CATERING_UNLOCK_LEVEL,
  CateringOrder,
  CateringOrderItem,
  CityDuelConfig,
  CityPlacementSaveState,
  CORE_MOVABLE_IDS,
  CORE_PRODUCT_IDS,
  CoreMovableId,
  COUNTRY_RECIPE_IDS,
  CountryRecipeId,
  CustomerEntity,
  CustomerReaction,
  CustomerState,
  CustomerTier,
  DEFAULT_CORE_PLACEMENTS,
  DEFAULT_MOVABLE_PLACEMENTS,
  DEFAULT_SHOP_ITEM_PLACEMENTS,
  DeliveryRiderEntity,
  EndOfDaySummary,
  EXPANSION_STAGES,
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
  getNextArtisanMachineUnlockLevel,
  getObjectFootprintCells,
  getObjectWorldCenter,
  getPatioGridBounds,
  getShopItemAllInstanceIds,
  getShopItemLevelCap,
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
  isTableSurfaceMovable,
  isTabletopMovable,
  LAYOUT_PRESET_SLOTS,
  LayoutPresetSlotId,
  MAX_CITY_LEVEL,
  MAX_EXPANSION_LEVEL,
  MAX_MOVABLE_ITEM_LEVEL,
  MissionItem,
  MovableItemStatKind,
  MovableObjectId,
  NoticeSpec,
  OvenBatch,
  PARKING_COST,
  PATIO_COSTS,
  PatioSide,
  PlacedItemTransform,
  PlacementValidationReason,
  PRESTIGE_BONUS_PER_CITY_PCT,
  ProductId,
  PRODUCTS_CATALOG,
  ProductState,
  SALON_SEATING_UNLOCK_LEVEL,
  SecurityUpgradeId,
  SessionMissionItem,
  ShopItemId,
  SHOP_ITEMS_CATALOG,
  SIDE_MISSIONS_TEMPLATES,
  SimEvent,
  SimSpeed,
  SpecialtyProductId,
  SPECIALTY_PRODUCT_IDS,
  STAFF_SECURITY_UNLOCK_LEVEL,
  StaffRole,
  StaffVisualState,
  STORE_ITEM_FEE_USD,
  STORY_MISSIONS_TEMPLATES,
  TakeawayComboOrder,
  ThiefEntity,
  UpgradeId,
  UPGRADES_CATALOG,
  WallColorId,
  WALL_COLORS_CATALOG,
} from '../types/bakery';
import { BAKERY_CAST } from '../data/bakeryCast';
import {
  buildCityChallengeForWorld,
  getUnlockedCitiesForLevel,
  STARTING_COUNTRY_CODE,
  WORLD_CITIES,
} from '../data/worldCities';
import { WorldTravelSummary } from '../components/WorldTravelOverlay';
import { StorySceneChoiceEffect } from '../types/story';

const MAX_CUSTOMERS = 10;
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
  currentCountryCode: string = STARTING_COUNTRY_CODE;
  visitedCountries: string[] = [STARTING_COUNTRY_CODE];
  conqueredCountries: string[] = [];
  seenUnlockedCountries: string[] = [STARTING_COUNTRY_CODE];

  level = 1;
  xp = 0;
  cityMastered = false;
  money = 250;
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

  // --- Mejoras y Tienda ---
  upgrades: Record<UpgradeId, number> = {
    ovenSpeed: 0,
    displayCapacity: 0,
    bakerAssistant: 0,
    cashierBot: 0,
    autoRestock: 0,
    tartaRecipe: 0,
    cafeSeating: 0,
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

  // --- Encargos Especiales / Catering ---
  cateringOrder: CateringOrder | null = null;
  cateringSpawnTimer = 45;

  // --- Pedidos para llevar (Takeaway) ---
  activeTakeawayOrder: TakeawayComboOrder | null = null;
  takeawaySpawnTimer = 40;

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
  dayStaffWages = 0;
  dayTheftLosses = 0;
  dayIngredientCosts = 0;
  lastDaySummary: EndOfDaySummary | null = null;
  lastDaySummaryNonce = 0;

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
    guardActive: false,
    guardOnDuty: false,
    guardX: -3.4,
    guardZ: 5.15,
    guardRotY: Math.PI / 2,
    guardTask: 'idle',
    guardWalkPhase: 0,
  };

  private bakerAiPhase: 'idle' | 'to_oven' | 'baking' | 'to_display' = 'idle';
  private bakerTargetOvenIdx = 0;
  private bakerTargetProduct: ProductId | null = null;
  private bakerPendingRestock = false;
  private bakerWaitTimer = 0;
  private cashierTargetCustomerId: string | null = null;
  private guardPatrolDir = 1;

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

    // Garantizar al menos 1 Horno Artesanal inicial
    if (this.getOwnedArtisanOvenIds().length === 0) {
      this.ownedShopItems.add('machArtisanOven');
    }
    const ownedOvens = this.getOwnedArtisanOvenIds();
    const hasPlacedOven = ownedOvens.some((id) => this.placedObjects.has(id));
    if (!hasPlacedOven) {
      const firstOven = ownedOvens[0] ?? 'machArtisanOven';
      this.storedShopItems = this.storedShopItems.filter((id) => id !== firstOven);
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

    // Garantizar al menos 1 Vitrina Artesanal inicial
    if (this.getOwnedArtisanDisplayIds().length === 0) {
      this.ownedShopItems.add('machArtisanDisplay');
    }
    const ownedDisplays = this.getOwnedArtisanDisplayIds();
    const hasPlacedDisplay = ownedDisplays.some((id) => this.placedObjects.has(id));
    if (!hasPlacedDisplay) {
      const firstDisp = ownedDisplays[0] ?? 'machArtisanDisplay';
      this.storedShopItems = this.storedShopItems.filter((id) => id !== firstDisp);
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
    const vipRewardObjects: CoreMovableId[] = ['decorBrassLamp', 'decorGoldenMonument'];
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

    const conditionalCore: Array<{ id: CoreMovableId; unlocked: boolean }> = [
      { id: 'station_table_1', unlocked: (this.upgrades.cafeSeating ?? 0) >= 1 },
      { id: 'station_table_2', unlocked: (this.upgrades.cafeSeating ?? 0) >= 2 },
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
      type: 'level_up',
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

    // Verificar si hay stock suficiente
    for (const it of this.cateringOrder.items) {
      const currentStock = this.products[it.productId]?.stock ?? 0;
      if (currentStock < it.count) {
        this.setNotice(
          `Stock insuficiente de ${PRODUCTS_CATALOG[it.productId].shortName} (${currentStock}/${it.count})`,
        );
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
    }

    // Deducir stock y otorgar recompensas
    for (const it of this.cateringOrder.items) {
      this.products[it.productId].stock -= it.count;
      this.products[it.productId].totalSold += it.count;
      this.addRecipeMastery(it.productId, it.count * 12);
    }

    const { rewardMoney, rewardXp } = this.cateringOrder;
    this.money += rewardMoney;
    this.dayGrossSales += rewardMoney;
    this.addXp(rewardXp);
    this.bakeryRating = Math.min(5.0, Math.round((this.bakeryRating + 0.08) * 100) / 100);

    this.pendingEvents.push({
      id: `ev_catering_${Date.now()}`,
      type: 'sale',
      x: 0,
      y: 1.8,
      z: 3.5,
      amount: rewardMoney,
      label: `¡Encargo entregado! +$${rewardMoney}`,
    });

    this.cateringOrder = null;
    this.cateringSpawnTimer = 90 + Math.random() * 60;
    this.setNotice(`¡Encargo de la ciudad completado con éxito! +$${rewardMoney}`);
    return { completed: true, earnedMoney: rewardMoney, earnedXp: rewardXp };
  }

  // ==========================================
  // PERSONAL (STAFF) Y SEGURIDAD ANTIRROBO
  // ==========================================

  hireStaff(role: StaffRole): boolean {
    if (this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.setNotice(`El personal se desbloquea en el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`);
      return false;
    }
    const cost =
      role === 'waiter' ? 120 : role === 'baker' ? 240 : role === 'guard' ? 200 : 180;
    if (this.money < cost) {
      this.setNotice(`Dinero insuficiente: requiere $${cost}`);
      return false;
    }

    const perk = STAFF_TRAITS[Math.floor(Math.random() * STAFF_TRAITS.length)];
    const roleName =
      role === 'waiter'
        ? 'Cajero/Mesero'
        : role === 'baker'
          ? 'Panadero'
          : role === 'guard'
            ? 'Velador'
            : 'Operario';
    const member: HiredStaffMember = {
      id: `staff_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${roleName} #${this.hiredStaff.length + 1}`,
      role,
      level: 1,
      hiredCost: cost,
      upkeepCost: Math.round(cost * 0.12),
      traitName: perk.name,
      bonusPercent: perk.bonusPercent,
    };

    this.money -= cost;
    this.hiredStaff.push(member);
    this.syncStaffVisuals();
    this.setNotice(`¡Contratado: ${member.name} (${perk.name} +${perk.bonusPercent}%)!`);
    return true;
  }

  trainStaff(staffId: string): boolean {
    if (this.level < STAFF_SECURITY_UNLOCK_LEVEL) {
      this.setNotice(`El personal se desbloquea en el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`);
      return false;
    }
    const mem = this.hiredStaff.find((s) => s.id === staffId);
    if (!mem || mem.level >= 5) return false;
    const trainCost = Math.round(mem.hiredCost * 0.65 * mem.level);
    if (this.money < trainCost) {
      this.setNotice(`Requiere $${trainCost} para entrenar`);
      return false;
    }
    this.money -= trainCost;
    mem.level++;
    mem.bonusPercent += 4;
    mem.upkeepCost = Math.round(mem.upkeepCost * 1.25);
    this.setNotice(`¡${mem.name} ascendió a Nivel ${mem.level}!`);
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
    this.setNotice(`¡Sistema de seguridad mejorado (${upgradeId})!`);
    return true;
  }

  catchThief(caughtByGuard = false): void {
    if (!this.activeThief || this.activeThief.state !== 'stealing') return;
    this.activeThief.state = 'caught';
    const reward = 50 + Math.floor(Math.random() * 40);
    this.money += reward;
    this.pendingEvents.push({
      id: `ev_thief_${Date.now()}`,
      type: 'tip',
      x: this.activeThief.x,
      y: 1.6,
      z: this.activeThief.z,
      amount: reward,
      label: caughtByGuard
        ? `¡Velador detuvo al ladrón! +$${reward}`
        : `¡Ladrón atrapado! +$${reward}`,
    });
    this.setNotice(
      caughtByGuard
        ? `¡Tu Velador Nocturno interceptó al ladrón! Recompensa: +$${reward}`
        : `¡Atrapaste al ladrón! Recompensa vecinal: +$${reward}`,
    );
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
    const nightPressureMult = isNightShift ? 1.15 + Math.min(1.2, conqueredTier * 0.3) : 1;

    // Si no hay ladrón, evaluar spawn aleatorio (más rápido e inteligente en ciudades nuevas)
    if (!this.activeThief) {
      this.thiefSpawnTimer -= dt * (this.speed > 0 ? this.speed : 0) * nightPressureMult;
      if (this.thiefSpawnTimer <= 0) {
        const hiredGuardCount = this.hiredStaff.filter((s) => s.role === 'guard').length;
        const guardDeterrence = isNightShift
          ? hiredGuardCount * 0.22 + this.securityUpgrades.guard * 0.18
          : hiredGuardCount * 0.08 + this.securityUpgrades.guard * 0.12;
        const securityShield =
          this.securityUpgrades.alarm * 0.15 +
          this.securityUpgrades.cameras * 0.2 +
          this.securityUpgrades.reinforced_locks * 0.2 +
          guardDeterrence;
        const baseChance = Math.min(0.92, 0.7 + conqueredTier * 0.06 + (isNightShift ? 0.08 : 0));
        const chance = Math.max(0.14, baseChance - securityShield);
        if (Math.random() < chance && this.money > 20) {
          const stealDuration = Math.max(
            6.5,
            13 - conqueredTier * 1.25 - (isNightShift && conqueredTier > 0 ? 0.6 : 0),
          );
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
          this.setNotice(
            conqueredTier > 0 && isNightShift
              ? '¡LADRÓN NOCTURNO EXPERTO! ¡Activa la alarma rápido antes de que escape!'
              : '¡ALERTA DE ROBO! ¡Toca la alarma o atrapa al ladrón!',
          );
        } else {
          const minCooldown = Math.max(32, 90 - conqueredTier * 12);
          this.thiefSpawnTimer = minCooldown + Math.random() * 45;
        }
      }
      return;
    }

    // Mover ladrón visiblemente hacia el acceso / caja
    const simScale = this.speed > 0 ? this.speed : 0;
    const dx = this.activeThief.targetX - this.activeThief.x;
    const dz = this.activeThief.targetZ - this.activeThief.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.25 && simScale > 0) {
      const step = Math.min(dist, 1.35 * dt * simScale);
      this.activeThief.x += (dx / dist) * step;
      this.activeThief.z += (dz / dist) * step;
    }

    // Si hay ladrón activo
    this.activeThief.remainingTime -= dt * (this.speed > 0 ? this.speed : 1);
    if (this.activeThief.remainingTime <= 0) {
      // El ladrón escapa con dinero (mayor botín en ciudades avanzadas)
      const baseSteal = 35 + conqueredTier * 12;
      const loss = Math.min(this.money, Math.floor(baseSteal + Math.random() * 45));
      this.money -= loss;
      this.dayTheftLosses += loss;
      this.setNotice(`¡El ladrón escapó con $${loss} de la caja!`);
      this.activeThief = null;
      const nextCooldown = Math.max(28, 75 - conqueredTier * 10);
      this.thiefSpawnTimer = nextCooldown + Math.random() * 45;
    }
  }

  private hasBakerStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'baker') || this.upgrades.bakerAssistant > 0;
  }

  private hasCashierStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'waiter') || this.upgrades.cashierBot > 0;
  }

  private hasGuardStaff(): boolean {
    return this.hiredStaff.some((s) => s.role === 'guard') || this.securityUpgrades.guard > 0;
  }

  private syncStaffVisuals(): void {
    this.staff.bakerActive = this.hasBakerStaff();
    this.staff.cashierActive = this.hasCashierStaff();
    this.staff.guardActive = this.hasGuardStaff();
    const hour = this.getInGameHour();
    this.staff.guardOnDuty = this.staff.guardActive && (hour >= 21 || hour < 5);
  }

  private updateStaff(dt: number): void {
    this.syncStaffVisuals();
    const timeScale = this.speed;
    if (timeScale === 0) return;

    // 1) AYUDANTE PANADERO / HORNERO NPC: camina a hornos libres, hornea y lleva lotes a vitrinas
    if (this.staff.bakerActive) {
      const bakerMembers = this.hiredStaff.filter((s) => s.role === 'baker');
      const bakerSpeedMult =
        1 +
        Math.min(
          0.9,
          bakerMembers.reduce((sum, b) => sum + b.level * 0.12, 0) +
            this.upgrades.bakerAssistant * 0.12,
        );
      const walkSpeed = 1.75 * bakerSpeedMult;

      if (this.bakerWaitTimer > 0) {
        this.bakerWaitTimer = Math.max(0, this.bakerWaitTimer - dt * timeScale);
      } else if (this.bakerAiPhase === 'to_display' || this.bakerPendingRestock) {
        this.bakerAiPhase = 'to_display';
        const disp = this.getDisplayWorldPos(0);
        const tx = disp.x;
        const tz = disp.z - 0.85;
        const dx = tx - this.staff.bakerX;
        const dz = tz - this.staff.bakerZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.22) {
          this.staff.bakerX += (dx / dist) * walkSpeed * dt * timeScale;
          this.staff.bakerZ += (dz / dist) * walkSpeed * dt * timeScale;
          this.staff.bakerRotY = Math.atan2(dx, dz);
          this.staff.bakerTask = 'restocking';
          this.staff.bakerWalkPhase += dt * 7 * timeScale;
        } else {
          this.bakerPendingRestock = false;
          this.bakerAiPhase = 'idle';
          this.staff.bakerTask = 'restocking';
          this.bakerWaitTimer = 0.55;
        }
      } else if (this.bakerAiPhase === 'to_oven' && this.bakerTargetProduct) {
        const ovenPos = this.getOvenWorldPos(this.bakerTargetOvenIdx);
        const tx = ovenPos.x;
        const tz = ovenPos.z + 0.85;
        const dx = tx - this.staff.bakerX;
        const dz = tz - this.staff.bakerZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.24) {
          this.staff.bakerX += (dx / dist) * walkSpeed * dt * timeScale;
          this.staff.bakerZ += (dz / dist) * walkSpeed * dt * timeScale;
          this.staff.bakerRotY = Math.atan2(dx, dz);
          this.staff.bakerTask = 'baking';
          this.staff.bakerWalkPhase += dt * 7 * timeScale;
        } else {
          // Al llegar al horno artesanal, inicia el horneado con la harina disponible
          this.staff.bakerRotY = Math.PI;
          const started = this.startBake(this.bakerTargetProduct, this.bakerTargetOvenIdx);
          this.bakerTargetProduct = null;
          this.bakerAiPhase = 'idle';
          this.staff.bakerTask = started ? 'baking' : 'idle';
          this.bakerWaitTimer = started ? 0.65 : 0.4;
        }
      } else {
        // Evaluar si existe un horno libre y una receta desbloqueada con stock bajo + harina disponible
        const maxSlots = this.getMaxOvenSlots();
        const maxStock = this.getMaxStockPerProduct();
        if (this.activeBatches.length < maxSlots) {
          const busySet = new Set(this.activeBatches.map((b) => b.ovenIndex));
          let freeOvenIdx = -1;
          for (let idx = 0; idx < maxSlots; idx++) {
            if (!busySet.has(idx)) {
              freeOvenIdx = idx;
              break;
            }
          }
          if (freeOvenIdx >= 0) {
            const candidates = this.getOrderableProductIds()
              .filter((pid) => {
                const cfg = PRODUCTS_CATALOG[pid];
                const st = this.products[pid];
                if (!cfg || !st) return false;
                const bakingForPid = this.activeBatches.filter((b) => b.productId === pid).length;
                const projectedStock = st.stock + bakingForPid * cfg.batchSize;
                return projectedStock < maxStock && this.flourKg >= cfg.flourCost;
              })
              .sort((a, b) => (this.products[a]?.stock ?? 0) - (this.products[b]?.stock ?? 0));

            if (candidates.length > 0) {
              this.bakerTargetOvenIdx = freeOvenIdx;
              this.bakerTargetProduct = candidates[0];
              this.bakerAiPhase = 'to_oven';
            }
          }
        }

        // Si no tiene encargo inmediato, regresar suavemente cerca del horno principal
        if (this.bakerAiPhase === 'idle') {
          const home = this.getOvenWorldPos(0);
          const hx = home.x + 0.65;
          const hz = home.z + 0.95;
          const dx = hx - this.staff.bakerX;
          const dz = hz - this.staff.bakerZ;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.28) {
            this.staff.bakerX += (dx / dist) * (walkSpeed * 0.75) * dt * timeScale;
            this.staff.bakerZ += (dz / dist) * (walkSpeed * 0.75) * dt * timeScale;
            this.staff.bakerRotY = Math.atan2(dx, dz);
            this.staff.bakerTask = 'baking';
            this.staff.bakerWalkPhase += dt * 5.5 * timeScale;
          } else {
            this.staff.bakerTask = 'idle';
          }
        }
      }
    }

    // 2) CAJERO / MESERO NPC: atiende la caja, entrega pedidos a mesas sentadas y cobra propinas
    if (this.staff.cashierActive) {
      this.staff.cashierBobPhase += dt * 4.5 * timeScale;
      const waiterMembers = this.hiredStaff.filter((s) => s.role === 'waiter');
      const waiterSpeedMult =
        1 +
        Math.min(
          0.9,
          waiterMembers.reduce((sum, w) => sum + w.level * 0.12, 0) +
            this.upgrades.cashierBot * 0.12,
        );
      const walkSpeed = 1.95 * waiterSpeedMult;
      const cashierHome = this.getCashierStandSpot();

      const payingCustomer = this.customers.find((c) => c.state === 'paying');
      const seatedNeedingDelivery = !payingCustomer
        ? this.customers.find(
            (c) =>
              c.state === 'sitting' &&
              c.seatedTableId &&
              !c.hasWaitedInSeat &&
              Math.hypot(c.targetX - c.x, c.targetZ - c.z) <= 0.35,
          )
        : undefined;

      if (payingCustomer) {
        this.cashierTargetCustomerId = payingCustomer.id;
        const dx = cashierHome.x - this.staff.cashierX;
        const dz = cashierHome.z - this.staff.cashierZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.22) {
          this.staff.cashierX += (dx / dist) * walkSpeed * dt * timeScale;
          this.staff.cashierZ += (dz / dist) * walkSpeed * dt * timeScale;
          this.staff.cashierRotY = Math.atan2(dx, dz);
          this.staff.cashierWalkPhase += dt * 7 * timeScale;
        } else {
          this.staff.cashierX = cashierHome.x;
          this.staff.cashierZ = cashierHome.z;
          this.staff.cashierRotY = cashierHome.rotY;
        }
        this.staff.cashierTask = 'counter';
        this.staff.cashierWorking = true;
      } else if (seatedNeedingDelivery) {
        this.cashierTargetCustomerId = seatedNeedingDelivery.id;
        const tx = seatedNeedingDelivery.targetX;
        const tz = seatedNeedingDelivery.targetZ + 0.65;
        const dx = tx - this.staff.cashierX;
        const dz = tz - this.staff.cashierZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.3) {
          this.staff.cashierX += (dx / dist) * walkSpeed * dt * timeScale;
          this.staff.cashierZ += (dz / dist) * walkSpeed * dt * timeScale;
          this.staff.cashierRotY = Math.atan2(dx, dz);
          this.staff.cashierWalkPhase += dt * 7 * timeScale;
          this.staff.cashierTask = 'delivering';
          this.staff.cashierWorking = true;
        } else {
          // Entrega el pedido/bebida en mesa y cobra propina de servicio
          seatedNeedingDelivery.hasWaitedInSeat = true;
          const tipBonusPct =
            this.getPlacedItemStatBonusPct('tips') +
            waiterMembers.reduce((sum, w) => sum + w.bonusPercent, 0);
          const tableTip =
            Math.round((2.5 + waiterMembers.length * 0.75) * (1 + tipBonusPct / 100) * 100) / 100;
          this.money += tableTip;
          this.dayGrossSales += tableTip;
          this.economy.totalRevenue += tableTip;
          this.addXp(2);
          this.pendingEvents.push({
            id: `serve_table_${Date.now()}`,
            type: 'tip',
            x: seatedNeedingDelivery.x,
            y: 1.6,
            z: seatedNeedingDelivery.z,
            amount: tableTip,
            label: `¡Servicio a mesa! +$${tableTip.toFixed(2)}`,
          });
          this.cashierTargetCustomerId = null;
          this.staff.cashierWorking = false;
        }
      } else {
        this.cashierTargetCustomerId = null;
        const dx = cashierHome.x - this.staff.cashierX;
        const dz = cashierHome.z - this.staff.cashierZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          this.staff.cashierX += (dx / dist) * (walkSpeed * 0.85) * dt * timeScale;
          this.staff.cashierZ += (dz / dist) * (walkSpeed * 0.85) * dt * timeScale;
          this.staff.cashierRotY = Math.atan2(dx, dz);
          this.staff.cashierWalkPhase += dt * 5.5 * timeScale;
          this.staff.cashierTask = 'delivering';
          this.staff.cashierWorking = false;
        } else {
          this.staff.cashierX = cashierHome.x;
          this.staff.cashierZ = cashierHome.z;
          this.staff.cashierRotY = cashierHome.rotY;
          this.staff.cashierTask = 'idle';
          this.staff.cashierWorking = false;
        }
      }
    }

    // 3) VELADOR / GUARDIA NOCTURNO NPC: patrulla la entrada/esquina entre 21:00 y 05:00 y detiene ladrones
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
          const dx = this.activeThief.x - this.staff.guardX;
          const dz = this.activeThief.z - this.staff.guardZ;
          const dist = Math.hypot(dx, dz);
          this.staff.guardTask = 'intercepting';
          if (dist <= 0.9) {
            this.catchThief(true);
          } else {
            const sprintSpeed = 2.95 * guardBoost;
            this.staff.guardX += (dx / dist) * sprintSpeed * dt * timeScale;
            this.staff.guardZ += (dz / dist) * sprintSpeed * dt * timeScale;
            this.staff.guardRotY = Math.atan2(dx, dz);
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
    // 360 segundos reales = 24 horas in-game. 1s real = 4 in-game minutos.
    this.clockSeconds = (this.clockSeconds + dt * (1440 / SECONDS_PER_FULL_DAY) * this.speed * (60 / 1440)) % SECONDS_PER_FULL_DAY;

    // Detectar rollover de medianoche (00:00)
    const prevDay = this.dayNumber;
    const currentInGameHour = (this.clockSeconds / SECONDS_PER_FULL_DAY) * 24;

    // A las 00:00 (o si se cumple el ciclo completo)
    if (this.clockSeconds < 0.5 && this.dayGrossSales > 0) {
      this.triggerEndOfDayRollover();
    }
  }

  private triggerEndOfDayRollover(): void {
    // Calcular salarios del personal
    const staffWages = this.hiredStaff.reduce((sum, s) => sum + s.upkeepCost, 0);
    this.dayStaffWages = staffWages;
    this.money = Math.max(0, this.money - staffWages);

    const netProfit = this.dayGrossSales - this.dayStaffWages - this.dayTheftLosses - this.dayIngredientCosts;
    this.lastDaySummary = {
      dayNumber: this.dayNumber,
      grossSales: this.dayGrossSales,
      staffWages: this.dayStaffWages,
      theftLosses: this.dayTheftLosses,
      ingredientCosts: this.dayIngredientCosts,
      netProfit,
    };
    this.lastDaySummaryNonce++;

    this.dayNumber++;
    this.economy.dayNumber = this.dayNumber;
    this.dayGrossSales = 0;
    this.dayStaffWages = 0;
    this.dayTheftLosses = 0;
    this.dayIngredientCosts = 0;

    this.initDailyMissionsForDay(this.dayNumber);
    this.updateDailyFeaturedProduct();
    this.setNotice(`¡Fin del Día ${this.dayNumber - 1}! Ganancia neta: $${netProfit.toFixed(2)}`);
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

  getGridZone(gx: number, gz: number): 'interior' | 'patio_left' | 'patio_right' | null {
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

  isCellOccupied(gx: number, gz: number, excludeId?: MovableObjectId): boolean {
    for (const [id, tf] of this.placedObjects.entries()) {
      if (id === excludeId) continue;
      // Los artículos de sobremesa no bloquean el suelo
      if (isTabletopMovable(id)) continue;
      const cells = getObjectFootprintCells(id, tf);
      if (cells.some((c) => c.gx === gx && c.gz === gz)) {
        return true;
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

    // Restricciones para patio exterior
    if (zone === 'patio_left' || zone === 'patio_right') {
      if (!canPlaceMovableInPatio(itemId)) {
        return 'out_of_bounds';
      }
    }

    // Regla de objetos de sobremesa (tabletop)
    if (isTabletopMovable(itemId)) {
      const tableId = this.findTableSurfaceAtCell(gx, gz, itemId);
      if (!tableId) {
        return 'requires_table';
      }
      return 'ok';
    }

    // El umbral de la puerta debe permanecer libre
    if (isDoorReservedCell(gx, gz)) {
      return 'blocks_path';
    }

    // Huella física normal
    const draftTransform: PlacedItemTransform = { gx, gz, rotSteps };
    const footprint = getObjectFootprintCells(itemId, draftTransform);
    for (const cell of footprint) {
      if (!this.getGridZone(cell.gx, cell.gz)) {
        return 'out_of_bounds';
      }
      if (isDoorReservedCell(cell.gx, cell.gz)) {
        return 'blocks_path';
      }
      if (this.isCellOccupied(cell.gx, cell.gz, itemId)) {
        return 'occupied';
      }
    }

    return 'ok';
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
      surfaceY = parentTableId ? getTableSurfaceHeight(parentTableId) : 0.78;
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

    this.placementVersion++;
    return true;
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
    return BAKERY_LAYOUT.ovens[0];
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
    return Math.min(125, totalPct);
  }

  getCashierStandSpot(): { x: number; z: number; rotY: number } {
    const regTf = this.placedObjects.get('station_register');
    if (regTf) {
      return {
        x: regTf.gx,
        z: regTf.gz - 1.2,
        rotY: (regTf.rotSteps * Math.PI) / 2,
      };
    }
    return {
      x: BAKERY_LAYOUT.cashierSpot.x,
      z: BAKERY_LAYOUT.cashierSpot.z,
      rotY: 0,
    };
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
      return null;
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

    if (this.level < cfg.requiredLevel) {
      this.setNotice(`Requiere Nivel ${cfg.requiredLevel} para comprar ${cfg.name}`);
      return null;
    }

    const allInstances = getShopItemAllInstanceIds(baseId);
    const ownedCount = allInstances.filter((cand) => this.ownedShopItems.has(cand)).length;
    const levelCap = getShopItemLevelCap(baseId, this.level);

    if (ownedCount >= allInstances.length) {
      this.setNotice(`Límite máximo alcanzado (${allInstances.length}/${allInstances.length}) para ${cfg.name}`);
      return null;
    }

    if (isProgressiveArtisanMachine(baseId) && ownedCount >= levelCap) {
      const nextLv = getNextArtisanMachineUnlockLevel(ownedCount);
      this.setNotice(
        nextLv
          ? `Tienes ${ownedCount}/${allInstances.length} · Desbloquea más en Nivel ${nextLv}`
          : `Límite máximo alcanzado (${allInstances.length}/${allInstances.length})`,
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
      this.setNotice(`Límite máximo alcanzado (${allInstances.length}/${allInstances.length}) para ${cfg.name}`);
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
      this.setNotice(`¡${cfg.name} colocado en tu panadería!`);
      return { outcome: 'placed', instanceId: nextInstanceId };
    }

    this.storedShopItems.push(nextInstanceId);
    this.setNotice(`¡${cfg.name} guardado en almacén!`);
    return { outcome: 'stored', instanceId: nextInstanceId };
  }

  storeMovableObject(objectId: MovableObjectId): boolean {
    if (!this.placedObjects.has(objectId)) return false;
    const baseId = getBaseMovableId(objectId);
    if (baseId === 'machArtisanOven') {
      const placedOvens = this.getOwnedArtisanOvenIds().filter((id) => this.placedObjects.has(id));
      if (placedOvens.length <= 1) {
        this.setNotice('Necesitas mantener al menos 1 Horno Artesanal colocado (usa + Mover para reubicarlo)');
        return false;
      }
    }
    if (baseId === 'machArtisanDisplay') {
      const placedDisplays = this.getOwnedArtisanDisplayIds().filter((id) =>
        this.placedObjects.has(id),
      );
      if (placedDisplays.length <= 1) {
        this.setNotice('Necesitas mantener al menos 1 Vitrina Artesanal colocada (usa + Mover para reubicarla)');
        return false;
      }
    }
    const fee = STORE_ITEM_FEE_USD;
    if (fee > 0 && this.money < fee) {
      this.setNotice(`Guardar requiere $${fee}`);
      return false;
    }

    if (fee > 0) this.money -= fee;
    this.placedObjects.delete(objectId);
    if (isShopItemId(objectId)) {
      if (!this.storedShopItems.includes(objectId)) {
        this.storedShopItems.push(objectId);
      }
    } else if (!this.storedMovableObjects.includes(objectId)) {
      this.storedMovableObjects.push(objectId);
    }
    this.placementVersion++;
    this.setNotice('Objeto guardado en almacén (conserva su nivel individual)');
    return true;
  }

  placeStoredMovableObject(objectId: MovableObjectId): boolean {
    const list: MovableObjectId[] = isShopItemId(objectId)
      ? this.storedShopItems
      : this.storedMovableObjects;
    const idx = list.indexOf(objectId);
    if (idx === -1) return false;

    const availableTf = this.findAvailablePlacementForObject(objectId);
    if (!availableTf) {
      this.setNotice('No hay espacio libre disponible para colocar este objeto');
      return false;
    }

    list.splice(idx, 1);
    if (!this.setMovableObjectPlacement(objectId, availableTf)) {
      list.push(objectId);
      return false;
    }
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

    this.activeLayoutPreset = slotId;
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
      this.setNotice(`Requiere $${stage?.costMoney ?? 0} para ampliar`);
      return false;
    }
    this.money -= stage.costMoney;
    this.expansionLevel++;
    this.syncUnlockedCoreObjects();
    this.setNotice(`¡Local ampliado! Nivel ${this.expansionLevel}`);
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

  travelToCity(countryCode: string): boolean {
    const target = WORLD_CITIES.find((c) => c.code === countryCode);
    if (!target || target.requiredLevel > this.level) return false;

    // Guardar estado de la ciudad saliente
    this.saveCurrentCityState();

    this.currentCountryCode = countryCode;
    if (!this.visitedCountries.includes(countryCode)) {
      this.visitedCountries.push(countryCode);
    }

    // Desbloquear receta típica del país
    const recId = getCountryRecipeId(countryCode);
    if (this.products[recId]) {
      this.products[recId].unlocked = true;
      this.products[recId].researched = true;
    }

    // Cargar estado de la ciudad entrante o valores predeterminados
    this.loadCurrentCityState();
    this.setNotice(`¡Bienvenido a ${target.cityEs}, ${target.countryEs}!`);
    return true;
  }

  /**
   * Mudanza opcional a una nueva ciudad tras conquistar el Nivel 6.
   * Reinicia el local (Nivel 1, capital inicial $250, piso limpio) pero conserva
   * permanentemente ciudades conquistadas, álbum/estadísticas VIP, Billetes Dorados,
   * logros, recompensas desbloqueadas y el bono permanente de prestigio (+15% por ciudad).
   */
  relocateToNewCity(targetCountryCode: string): WorldTravelSummary | null {
    if (!this.canRelocateCity()) return null;
    if (targetCountryCode === this.currentCountryCode) return null;
    const target = WORLD_CITIES.find((c) => c.code === targetCountryCode);
    if (!target) return null;

    const fromCode = this.currentCountryCode;
    this.saveCurrentCityState();

    this.currentCountryCode = targetCountryCode;
    if (!this.visitedCountries.includes(targetCountryCode)) {
      this.visitedCountries.push(targetCountryCode);
    }
    if (!this.seenUnlockedCountries.includes(targetCountryCode)) {
      this.seenUnlockedCountries.push(targetCountryCode);
    }

    // Reiniciar estado de la nueva sucursal
    this.level = 1;
    this.xp = 0;
    this.cityMastered = false;
    this.money = 250;
    this.flourKg = 25;
    this.maxFlourKg = 60;
    this.popularity = 65;
    this.bakeryRating = 3.2;
    this.isOpen = true;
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
    };
    this.hiredStaff = [];
    this.securityUpgrades = {
      alarm: 0,
      cameras: 0,
      reinforced_locks: 0,
      guard: 0,
    };
    this.activeThief = null;
    this.thiefSpawnTimer = Math.max(35, 75 - this.conqueredCountries.length * 10);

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
    this.dayGrossSales = 0;
    this.dayStaffWages = 0;
    this.dayTheftLosses = 0;
    this.dayIngredientCosts = 0;

    this.initDefaultPlacements();
    this.initDefaultProducts();

    // Desbloquear la receta exclusiva de la nueva ciudad desde el día 1
    const cityRecipeId = getCountryRecipeId(targetCountryCode);
    const cityRecipeCfg = PRODUCTS_CATALOG[cityRecipeId];
    if (this.products[cityRecipeId] && cityRecipeCfg) {
      this.products[cityRecipeId].unlocked = true;
      this.products[cityRecipeId].researched = true;
      this.products[cityRecipeId].stock = cityRecipeCfg.batchSize;
    }

    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.initDailyMissionsForDay(1);
    this.updateDailyFeaturedProduct();
    this.placementVersion++;

    const bonusPct = this.getPrestigeBonusPct();
    this.setNotice(
      `¡Nueva sucursal en ${target.cityEs}! Bono prestigio +${bonusPct}% en propinas y XP.`,
    );

    return {
      fromCountryCode: fromCode,
      toCountryCode: targetCountryCode,
      newLevel: 1,
      rewardMoney: 250,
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
    const city = this.currentCountryCode;
    const placed: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placed[id] = { ...tf };
    }

    this.cityLayouts[city] = {
      cityCode: city,
      savedAt: Date.now(),
      placedObjects: JSON.parse(JSON.stringify(placed)),
      storedShopItems: [...this.storedShopItems],
      storedMovableObjects: [...this.storedMovableObjects],
      itemLevels: { ...(this.cityItemLevels[city] ?? {}) },
      wallColorId: this.wallColorId,
      unlockedWallColors: Array.from(this.unlockedWallColors),
      expansionLevel: this.expansionLevel,
      patioLeftUnlocked: this.patioLeftUnlocked,
      patioRightUnlocked: this.patioRightUnlocked,
      parkingUnlocked: this.parkingUnlocked,
      layoutPresets: { ...this.layoutPresets },
      activeLayoutPreset: this.activeLayoutPreset,
    };
  }

  private loadCurrentCityState(): void {
    const city = this.currentCountryCode;
    const saved = this.cityLayouts[city];
    if (saved) {
      this.placedObjects.clear();
      for (const [id, tf] of Object.entries(saved.placedObjects)) {
        if (tf) this.placedObjects.set(id as MovableObjectId, tf);
      }
      this.storedShopItems = [...(saved.storedShopItems ?? [])];
      this.storedMovableObjects = [...(saved.storedMovableObjects ?? [])];
      this.wallColorId = saved.wallColorId ?? 'cream_vanilla';
      this.expansionLevel = saved.expansionLevel ?? 0;
      this.patioLeftUnlocked = saved.patioLeftUnlocked ?? false;
      this.patioRightUnlocked = saved.patioRightUnlocked ?? false;
      this.parkingUnlocked = saved.parkingUnlocked ?? false;
      this.layoutPresets = { ...(saved.layoutPresets ?? {}) };
      this.activeLayoutPreset = saved.activeLayoutPreset ?? null;
      if (!this.cityItemLevels[city]) this.cityItemLevels[city] = {};
      Object.assign(this.cityItemLevels[city], saved.itemLevels ?? {});
    }
    this.ensureStarterArtisanEquipment();
    this.placementVersion++;
  }

  markUnlockedCitiesSeen(): void {
    const currentUnlocked = getUnlockedCitiesForLevel(this.level).map((c) => c.code);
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
    if (this.flourKg < cfg.flourCost) {
      this.setNotice('Harina insuficiente para hornear este lote');
      return false;
    }

    this.flourKg -= cfg.flourCost;
    this.dayIngredientCosts += cfg.flourCost * 1.2;

    // Calcular velocidad con mejoras, nivel individual de hornos (+1%/niv) y personal
    let duration = cfg.baseBakeTime;
    if (this.upgrades.ovenSpeed > 0) duration *= 0.75;
    const itemBakeSpeedPct = this.getPlacedItemStatBonusPct('bake_speed');
    if (itemBakeSpeedPct > 0) duration /= 1 + itemBakeSpeedPct / 100;
    const bakerBonus = this.hiredStaff
      .filter((s) => s.role === 'baker')
      .reduce((sum, b) => sum + b.bonusPercent, 0);
    if (bakerBonus > 0) duration *= Math.max(0.5, 1 - bakerBonus / 100);
    if (this.activeBoosts.turboOven > 0) duration *= 0.5;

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
    this.activeBatches.push({
      id: `batch_${this.batchCounter++}`,
      productId: pid,
      elapsed: 0,
      duration: Math.max(1.0, duration),
      batchSize: cfg.batchSize,
      ovenIndex,
    });
    return true;
  }

  buyFlour(): boolean {
    if (this.money < FLOUR_PACK_COST) {
      this.setNotice(`Requiere $${FLOUR_PACK_COST} para comprar harina`);
      return false;
    }
    if (this.flourKg >= this.maxFlourKg) {
      this.setNotice('El depósito de harina está lleno');
      return false;
    }

    this.money -= FLOUR_PACK_COST;
    this.flourKg = Math.min(this.maxFlourKg, this.flourKg + FLOUR_PACK_KG);
    this.economy.flourPacksBought++;
    this.dayIngredientCosts += FLOUR_PACK_COST;
    return true;
  }

  adjustPrice(pid: ProductId, delta: number): void {
    const pState = this.products[pid];
    const cfg = PRODUCTS_CATALOG[pid];
    if (!pState || !cfg) return;
    const newPrice = Math.max(cfg.minPrice, Math.min(cfg.maxPrice, pState.price + delta));
    pState.price = Math.round(newPrice * 10) / 10;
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

  fulfillTakeawayOrder(): { completed: boolean; earnedMoney: number; earnedXp: number } {
    if (!this.activeTakeawayOrder) {
      return { completed: false, earnedMoney: 0, earnedXp: 0 };
    }
    for (const it of this.activeTakeawayOrder.items) {
      if ((this.products[it.productId]?.stock ?? 0) < it.required) {
        return { completed: false, earnedMoney: 0, earnedXp: 0 };
      }
    }
    for (const it of this.activeTakeawayOrder.items) {
      this.products[it.productId].stock -= it.required;
      this.products[it.productId].totalSold += it.required;
    }

    const { rewardMoney, rewardXp } = this.activeTakeawayOrder;
    this.money += rewardMoney;
    this.dayGrossSales += rewardMoney;
    this.addXp(rewardXp);
    this.activeTakeawayOrder = null;
    this.takeawaySpawnTimer = 45;
    return { completed: true, earnedMoney: rewardMoney, earnedXp: rewardXp };
  }

  private updateTakeaway(dt: number): void {
    if (!this.activeTakeawayOrder) {
      this.takeawaySpawnTimer -= dt * (this.speed > 0 ? this.speed : 0);
      if (this.takeawaySpawnTimer <= 0) {
        const available = this.getOrderableProductIds();
        if (available.length >= 2) {
          const shuffled = [...available].sort(() => 0.5 - Math.random());
          const item1 = shuffled[0];
          const item2 = shuffled[1];
          this.activeTakeawayOrder = {
            id: `takeaway_${Date.now()}`,
            items: [
              { productId: item1, required: 2 },
              { productId: item2, required: 3 },
            ],
            totalUnits: 5,
            remaining: 45,
            duration: 45,
            rewardMoney: 65,
            rewardXp: 18,
          };
        }
        this.takeawaySpawnTimer = 50;
      }
      return;
    }

    this.activeTakeawayOrder.remaining -= dt * (this.speed > 0 ? this.speed : 1);
    if (this.activeTakeawayOrder.remaining <= 0) {
      this.activeTakeawayOrder = null;
      this.takeawaySpawnTimer = 40;
    }
  }

  // ==========================================
  // CLIENTES, NAVEGACIÓN Y COMPORTAMIENTO
  // ==========================================

  /**
   * Cobra manualmente al cliente en caja (o al siguiente en espera) cuando no hay Cajero NPC.
   */
  serveCounterCustomer(customerId?: string): boolean {
    const idx = customerId
      ? this.customers.findIndex((c) => c.id === customerId && c.state === 'paying')
      : this.customers.findIndex((c) => c.state === 'paying');
    if (idx === -1) return false;
    return this.completeCustomerSale(this.customers[idx], idx);
  }

  private completeCustomerSale(c: CustomerEntity, index: number): boolean {
    const pState = this.products[c.desiredProduct];
    if (!pState || pState.stock <= 0) {
      c.state = 'leaving_angry';
      c.leaveReason = 'no_stock';
      this.economy.customersLost++;
      return false;
    }

    pState.stock--;
    pState.totalSold++;
    this.addRecipeMastery(c.desiredProduct, 5);

    const saleValueBonusPct = this.getPlacedItemStatBonusPct('sale_value');
    const itemTipBonusPct = this.getPlacedItemStatBonusPct('tips');

    let salePrice = pState.price * (1 + saleValueBonusPct / 100);
    if (this.activeBoosts.doubleRevenue > 0) salePrice *= 2;

    // Evaluar mesa de salón libre (desde Nivel 2+) y "Combo de Salón" (pan + bebida)
    const freeTable =
      this.level >= SALON_SEATING_UNLOCK_LEVEL ? this.findFreeSalonTable() : null;
    let salonComboTip = 0;
    let salonExtraXp = 0;
    let comboTriggered = false;

    if (freeTable) {
      const orderedIsDrink = Boolean(PRODUCTS_CATALOG[c.desiredProduct]?.isBeverage);
      const pairedProduct = Object.values(this.products).find((cand) => {
        if (cand.id === c.desiredProduct || cand.stock <= 0) return false;
        if (!this.isProductOrderable(cand.id)) return false;
        const candIsDrink = Boolean(PRODUCTS_CATALOG[cand.id]?.isBeverage);
        return orderedIsDrink ? !candIsDrink : candIsDrink;
      });

      if (pairedProduct) {
        pairedProduct.stock--;
        pairedProduct.totalSold++;
        this.addRecipeMastery(pairedProduct.id, 5);
        let pairPrice = pairedProduct.price * (1 + saleValueBonusPct / 100);
        if (this.activeBoosts.doubleRevenue > 0) pairPrice *= 2;
        salePrice += pairPrice;
        salonComboTip = Math.round(salePrice * 0.2 * 100) / 100;
        salonExtraXp = 5;
        comboTriggered = true;
        c.hasSalonCombo = true;
        c.salonDrinkId = orderedIsDrink ? c.desiredProduct : pairedProduct.id;
      }
    }

    const prestigePct = this.getPrestigeBonusPct();
    const totalTipPct = prestigePct + itemTipBonusPct;
    const bonusTip =
      totalTipPct > 0 ? Math.round(salePrice * (totalTipPct / 100) * 100) / 100 : 0;
    const totalEarned = Math.round((salePrice + bonusTip + salonComboTip) * 100) / 100;
    this.money += totalEarned;
    this.dayGrossSales += totalEarned;
    this.economy.totalRevenue += totalEarned;
    this.economy.customersServed++;
    this.addXp(4 + salonExtraXp);

    this.pendingEvents.push({
      id: `sale_${Date.now()}_${index}`,
      type: comboTriggered ? 'tip' : 'sale',
      x: c.x,
      y: 1.5,
      z: c.z,
      amount: totalEarned,
      label: comboTriggered
        ? `¡Combo de Salón! +$${totalEarned.toFixed(2)} (+20% · +${salonExtraXp} XP)`
        : undefined,
    });

    c.carriedProduct = c.desiredProduct;
    c.waitTimer = 0;
    if (freeTable) {
      c.state = 'sitting';
      c.seatedTableId = freeTable.id;
      c.hasWaitedInSeat = false;
      c.targetX = freeTable.x;
      c.targetZ = freeTable.z;
      c.actionTimer = 0;
      c.actionDuration = comboTriggered ? 4.8 : 3.4;
      c.mood = 'happy';
    } else {
      c.state = 'leaving_happy';
      c.targetX = BAKERY_LAYOUT.entranceOutside.x;
      c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
    }
    return true;
  }

  private updateCustomers(dt: number): void {
    const timeScale = this.speed;
    if (timeScale === 0) return;

    // Frecuencia de llegada ajustada por hora del día y nivel de adornos (+1%/niv tráfico)
    const timeOfDay = this.getTimeOfDay();
    const trafficMult =
      (timeOfDay === 'morning'
        ? 1.0
        : timeOfDay === 'afternoon'
          ? 0.8
          : timeOfDay === 'night'
            ? 0.45
            : 0.25) *
      (1 + this.getPlacedItemStatBonusPct('traffic') / 100);

    this.customerSpawnTimer -= dt * timeScale * trafficMult;
    if (this.customerSpawnTimer <= 0 && this.customers.length < MAX_CUSTOMERS && this.isOpen) {
      this.spawnCustomer();
      this.customerSpawnTimer = 3.5 + Math.random() * 2.5;
    }

    const hasCashier = this.hasCashierStaff();
    const cashierSpeedBonus = this.hiredStaff
      .filter((s) => s.role === 'waiter')
      .reduce((sum, w) => sum + w.bonusPercent, 0);
    const autoServeDuration = Math.max(0.45, 0.95 * (1 - Math.min(0.5, cashierSpeedBonus / 100)));

    // Actualizar cada cliente
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      c.actionTimer += dt * timeScale;
      c.walkPhase += dt * 5 * timeScale;

      switch (c.state) {
        case 'entering': {
          // Desplazamiento hacia el mostrador o vitrina a través de la entrada
          const target = getDisplaySpotForProduct(c.desiredProduct);
          const dx = target.x - c.x;
          const dz = target.z - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.2) {
            c.x += (dx / dist) * c.speed * dt * timeScale;
            c.z += (dz / dist) * c.speed * dt * timeScale;
            c.rotY = Math.atan2(dx, dz);
          } else {
            c.state = 'browsing';
            c.actionTimer = 0;
            c.actionDuration = 2.0;
          }
          break;
        }

        case 'browsing': {
          if (c.actionTimer >= c.actionDuration) {
            // Verificar stock del producto deseado
            const pState = this.products[c.desiredProduct];
            if (pState && pState.stock > 0) {
              c.state = 'queuing';
              c.targetX = BAKERY_LAYOUT.registerPaySpot.x;
              c.targetZ = BAKERY_LAYOUT.registerPaySpot.z;
            } else {
              // Intenta otro producto elegible y con stock o se va enojado
              const alt = Object.values(this.products).find(
                (p) => this.isProductOrderable(p.id) && p.stock > 0,
              );
              if (alt) {
                c.desiredProduct = alt.id;
                c.state = 'queuing';
                c.targetX = BAKERY_LAYOUT.registerPaySpot.x;
                c.targetZ = BAKERY_LAYOUT.registerPaySpot.z;
              } else {
                c.state = 'leaving_angry';
                c.leaveReason = 'no_stock';
                this.economy.customersLost++;
              }
            }
          }
          break;
        }

        case 'queuing': {
          const dx = c.targetX - c.x;
          const dz = c.targetZ - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.2) {
            c.x += (dx / dist) * c.speed * dt * timeScale;
            c.z += (dz / dist) * c.speed * dt * timeScale;
            c.rotY = Math.atan2(dx, dz);
          } else {
            c.state = 'paying';
            c.actionTimer = 0;
            c.waitTimer = 0;
            c.actionDuration = autoServeDuration;
          }
          break;
        }

        case 'paying': {
          if (hasCashier) {
            // Servicio automático por Cajero / Mesero NPC contratado
            if (c.actionTimer >= autoServeDuration) {
              this.completeCustomerSale(c, i);
            }
          } else {
            // Sin Cajero NPC contratado: espera a que el jugador toque al cliente / caja para cobrar
            c.waitTimer += dt * timeScale;
            c.mood = c.waitTimer > c.maxPatience * 0.65 ? 'impatient' : 'neutral';
            if (c.waitTimer >= c.maxPatience) {
              c.state = 'leaving_angry';
              c.leaveReason = 'timeout';
              this.economy.customersLost++;
            }
          }
          break;
        }

        case 'sitting': {
          const dx = c.targetX - c.x;
          const dz = c.targetZ - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.22) {
            c.x += (dx / dist) * c.speed * dt * timeScale;
            c.z += (dz / dist) * c.speed * dt * timeScale;
            c.rotY = Math.atan2(dx, dz);
            c.actionTimer = 0;
          } else if (c.actionTimer >= c.actionDuration) {
            this.economy.patioGuestsServed = (this.economy.patioGuestsServed ?? 0) + 1;
            c.seatedTableId = null;
            c.state = 'leaving_happy';
            c.targetX = BAKERY_LAYOUT.entranceOutside.x;
            c.targetZ = BAKERY_LAYOUT.entranceOutside.z;
          }
          break;
        }

        case 'leaving_happy':
        case 'leaving_angry': {
          const dx = BAKERY_LAYOUT.entranceOutside.x - c.x;
          const dz = BAKERY_LAYOUT.entranceOutside.z - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.3) {
            c.x += (dx / dist) * c.speed * dt * timeScale;
            c.z += (dz / dist) * c.speed * dt * timeScale;
            c.rotY = Math.atan2(dx, dz);
          } else {
            this.customers.splice(i, 1);
          }
          break;
        }
      }
    }
  }

  private findFreeSalonTable(): { id: MovableObjectId; x: number; z: number } | null {
    const occupied = new Set<MovableObjectId>();
    for (let i = 0; i < this.customers.length; i++) {
      const tid = this.customers[i].seatedTableId;
      if (tid) occupied.add(tid);
    }

    const candidates: Array<{ id: MovableObjectId; x: number; z: number }> = [];
    for (const [id, tf] of this.placedObjects.entries()) {
      if (occupied.has(id)) continue;
      const base = getBaseMovableId(id);
      if (
        base === 'objOakBistroTable' ||
        base === 'objRoundCafeTable' ||
        base === 'objRusticWoodenTable' ||
        base === 'objCushionedBooth' ||
        base === 'station_table_0' ||
        base === 'station_table_1' ||
        base === 'station_table_2'
      ) {
        const center = getObjectWorldCenter(id, tf);
        candidates.push({ id, x: center.x, z: center.z });
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private spawnCustomer(): void {
    const cast = BAKERY_CAST[Math.floor(Math.random() * BAKERY_CAST.length)];
    const orderableProds = this.getOrderableProductIds();
    const desired =
      orderableProds[Math.floor(Math.random() * orderableProds.length)] ?? 'baguette';

    this.customers.push({
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: BAKERY_LAYOUT.entranceOutside.x + (Math.random() - 0.5) * 0.8,
      z: BAKERY_LAYOUT.entranceOutside.z,
      targetX: 0,
      targetZ: 0,
      rotY: 0,
      speed: 1.2 + Math.random() * 0.3,
      state: 'entering',
      mood: 'neutral',
      tier: cast.tier ?? 'regular',
      desiredProduct: desired,
      carriedProduct: null,
      waitTimer: 0,
      maxPatience: Math.round(26 * (1 + this.getPlacedItemStatBonusPct('patience') / 100)),
      actionTimer: 0,
      actionDuration: 1.5,
      seatIndex: -1,
      coatColor: 0x3b82f6,
      hairColor: 0x27272a,
      walkPhase: 0,
    });
  }

  // ==========================================
  // BUCLE PRINCIPAL DE ACTUALIZACIÓN
  // ==========================================

  update(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);

    // 1. Reloj de 24 horas y ciclo de luz
    this.update24HourClock(dt);

    // 2. Ladrón y alertas antirrobo
    this.updateThief(dt);

    // 3. Encargos especiales / catering (desbloqueado en Nivel 4)
    if (this.level >= CATERING_UNLOCK_LEVEL) {
      if (this.cateringOrder) {
        this.cateringOrder.timeRemaining -= dt * (this.speed > 0 ? this.speed : 1);
        if (this.cateringOrder.timeRemaining <= 0) {
          this.cateringOrder = null;
          this.cateringSpawnTimer = 60 + Math.random() * 60;
          this.setNotice('El Encargo Especial de la ciudad ha caducado.');
        }
      } else {
        this.cateringSpawnTimer -= dt * (this.speed > 0 ? this.speed : 0);
        if (this.cateringSpawnTimer <= 0) {
          this.spawnCateringOrder();
        }
      }
    } else if (this.cateringOrder) {
      this.cateringOrder = null;
    }

    // 4. Hornos y lotes en cocción
    for (let i = this.activeBatches.length - 1; i >= 0; i--) {
      const b = this.activeBatches[i];
      b.elapsed += dt * (this.speed > 0 ? this.speed : 0);
      if (b.elapsed >= b.duration) {
        const pState = this.products[b.productId];
        if (pState) {
          pState.stock += b.batchSize;
          this.economy.batchesBaked++;
          this.economy.totalBreadsBaked += b.batchSize;
          this.addXp(6);
          const ovenPos = this.getOvenWorldPos(b.ovenIndex);
          this.pendingEvents.push({
            id: `bake_done_${Date.now()}_${i}`,
            type: 'bake_done',
            x: ovenPos.x,
            y: 1.5,
            z: ovenPos.z,
            label: `+${b.batchSize} ${PRODUCTS_CATALOG[b.productId].shortName}`,
          });
          if (this.hasBakerStaff()) {
            this.bakerPendingRestock = true;
          }
        }
        this.activeBatches.splice(i, 1);
      }
    }

    // 5. Personal contratado automatizado (Panadero, Cajero/Mesero, Velador Nocturno)
    this.updateStaff(dt);

    // 6. Clientes y pedidos para llevar
    this.updateCustomers(dt);
    this.updateTakeaway(dt);

    // 6. Temporizadores de potenciadores
    if (this.activeBoosts.doubleRevenue > 0) {
      this.activeBoosts.doubleRevenue = Math.max(0, this.activeBoosts.doubleRevenue - dt);
    }
    if (this.activeBoosts.turboOven > 0) {
      this.activeBoosts.turboOven = Math.max(0, this.activeBoosts.turboOven - dt);
    }
    if (this.activeBoosts.vipMagnet > 0) {
      this.activeBoosts.vipMagnet = Math.max(0, this.activeBoosts.vipMagnet - dt);
    }
  }

  // ==========================================
  // HELPERS, GETTERS & SNAPSHOT
  // ==========================================

  addXp(amount: number): void {
    const prestigeMult = 1 + this.getPrestigeBonusPct() / 100;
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

  toggleOpen(): void {
    this.isOpen = !this.isOpen;
  }

  setSpeed(spd: SimSpeed): void {
    this.speed = spd;
  }

  setBakeryName(name: string): void {
    this.bakeryName = name.trim() || 'Miga Mia';
  }

  getMaxOvenSlots(): number {
    return Math.max(1, this.getOwnedArtisanOvenIds().length);
  }

  getMaxStockPerProduct(): number {
    const ownedDisplays = Math.max(1, this.getOwnedArtisanDisplayIds().length);
    const baseCap = 12 + ownedDisplays * 8 + this.upgrades.displayCapacity * 10;
    const capBonusPct = this.getPlacedItemStatBonusPct('capacity');
    return Math.round(baseCap * (1 + capBonusPct / 100));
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

  grantAdReward(adType: AdRewardType, ticketsGranted: number): { ticketsGranted: number } {
    this.goldenTickets += ticketsGranted;
    if (adType === 'double_revenue') {
      this.activeBoosts.doubleRevenue = 120;
    } else if (adType === 'bonus_flour') {
      this.flourKg = Math.min(this.maxFlourKg, this.flourKg + 20);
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
      this.products[effect.bonusStockProduct].stock = Math.min(
        this.getMaxStockPerProduct(),
        this.products[effect.bonusStockProduct].stock + effect.bonusStockCount,
      );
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
        `¡DUELO GANADO! Ascendiste al Nivel ${this.level} (+$${challenge.rewardMoney}).`,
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
    this.setNotice('¡Duelo perdido! Tu dinero y panadería siguen intactos; reintenta cuando quieras.');
  }

  getOperatingCostPerCycle(): number {
    return 15 + this.expansionLevel * 5 + this.hiredStaff.length * 3;
  }

  private updateDailyFeaturedProduct(): void {
    const prods = this.getOrderableProductIds();
    if (prods.length > 0) {
      this.dailyFeaturedProductId = prods[Math.floor(Math.random() * prods.length)];
    } else {
      this.dailyFeaturedProductId = 'baguette';
    }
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
      currentCountryCode: this.currentCountryCode,
      visitedCountries: [...this.visitedCountries],
      conqueredCountries: [...this.conqueredCountries],
      seenUnlockedCountries: [...this.seenUnlockedCountries],
      cityMastered: this.cityMastered,
      level: this.level,
      xp: this.xp,
      money: this.money,
      goldenTickets: this.goldenTickets,
      flourKg: this.flourKg,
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
    };
  }

  importSaveState(data: BakerySaveData): void {
    if (!data) return;
    if (typeof data.bakeryName === 'string' && data.bakeryName.trim()) {
      this.bakeryName = data.bakeryName;
    }
    if (typeof data.currentCountryCode === 'string' && data.currentCountryCode) {
      this.currentCountryCode = data.currentCountryCode;
    }
    if (Array.isArray(data.visitedCountries) && data.visitedCountries.length > 0) {
      this.visitedCountries = [...data.visitedCountries];
    }
    if (Array.isArray(data.conqueredCountries)) {
      this.conqueredCountries = [...data.conqueredCountries];
    }
    if (Array.isArray(data.seenUnlockedCountries) && data.seenUnlockedCountries.length > 0) {
      this.seenUnlockedCountries = [...data.seenUnlockedCountries];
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
    if (typeof data.flourKg === 'number' && Number.isFinite(data.flourKg)) {
      this.flourKg = Math.max(0, Math.round(data.flourKg));
    }
    if (typeof data.maxFlourKg === 'number' && Number.isFinite(data.maxFlourKg)) {
      this.maxFlourKg = Math.max(20, Math.round(data.maxFlourKg));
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
      this.cityLayouts = JSON.parse(JSON.stringify(data.cityLayouts));
    }
    if (data.layoutPresets && typeof data.layoutPresets === 'object') {
      this.layoutPresets = JSON.parse(JSON.stringify(data.layoutPresets));
    }
    if (data.activeLayoutPreset !== undefined) {
      this.activeLayoutPreset = data.activeLayoutPreset ?? null;
    }

    if (data.economy && typeof data.economy === 'object') {
      Object.assign(this.economy, data.economy);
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
      this.hiredStaff = JSON.parse(JSON.stringify(data.hiredStaff));
    }
    if (data.securityUpgrades && typeof data.securityUpgrades === 'object') {
      Object.assign(this.securityUpgrades, data.securityUpgrades);
    }
    if (typeof data.clockSeconds === 'number' && Number.isFinite(data.clockSeconds)) {
      this.clockSeconds = Math.max(0, data.clockSeconds % 360);
    }
    if (typeof data.dayNumber === 'number' && Number.isFinite(data.dayNumber)) {
      this.dayNumber = Math.max(1, Math.floor(data.dayNumber));
      this.economy.dayNumber = this.dayNumber;
    } else if (typeof this.economy.dayNumber === 'number' && this.economy.dayNumber >= 1) {
      this.dayNumber = Math.floor(this.economy.dayNumber);
    }

    if (data.placedObjects && Object.keys(data.placedObjects).length > 0) {
      this.placedObjects.clear();
      for (const [id, tf] of Object.entries(data.placedObjects)) {
        if (tf) this.placedObjects.set(id as MovableObjectId, tf);
      }
    }

    if (data.products && typeof data.products === 'object') {
      for (const [pid, st] of Object.entries(data.products)) {
        if (st && this.products[pid as ProductId]) {
          Object.assign(this.products[pid as ProductId], st);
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

    this.ensureStarterArtisanEquipment();
    this.syncStaffVisuals();
    this.syncUnlockedCoreObjects();
    this.syncLevelUnlocks();
    this.syncMissionsProgress();
    this.placementVersion++;
  }

  getSnapshot(): BakerySnapshot {
    this.syncMissionsProgress();
    const placedItems: Partial<Record<ShopItemId, PlacedItemTransform>> = {};
    const placedObjects: Partial<Record<MovableObjectId, PlacedItemTransform>> = {};
    for (const [id, tf] of this.placedObjects.entries()) {
      placedObjects[id] = tf;
      if (isShopItemId(id)) placedItems[id] = tf;
    }

    const cityChallenge = buildCityChallengeForWorld(this.level, this.currentCountryCode);
    const unlockedCountries = getUnlockedCitiesForLevel(this.level).map((c) => c.code);
    const unseenUnlockedCountries = unlockedCountries.filter(
      (c) => !this.seenUnlockedCountries.includes(c),
    );

    const safePop = Math.max(0, Math.min(100, Math.round(this.popularity)));
    const safeXp = Math.max(0, Math.floor(this.xp));
    const safeFlour = Math.max(0, Math.round(this.flourKg));
    const safeMaxFlour = Math.max(20, Math.round(this.maxFlourKg));

    return {
      bakeryName: this.bakeryName,
      expansionLevel: this.expansionLevel,
      maxExpansionLevel: MAX_EXPANSION_LEVEL,
      patioLeftUnlocked: this.patioLeftUnlocked,
      patioRightUnlocked: this.patioRightUnlocked,
      parkingUnlocked: this.parkingUnlocked,
      activeDeliveryCount: this.deliveryRiders.length,
      wallColorId: this.wallColorId,
      unlockedWallColors: Array.from(this.unlockedWallColors),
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
      maxStockPerProduct: this.getMaxStockPerProduct(),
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
      products: { ...this.products },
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
      activeTakeawayOrder: this.activeTakeawayOrder,
      cateringOrder: this.cateringOrder,
      lastVipReview: this.lastVipReview,
      vipReviewNonce: this.vipReviewNonce,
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
      hasBakerStaff: this.hasBakerStaff(),
      hasCashierStaff: this.hasCashierStaff(),
      hasGuardStaff: this.hasGuardStaff(),
    };
  }
}
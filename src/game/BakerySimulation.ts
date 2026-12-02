/**
 * @file BakerySimulation.ts
 * @description Núcleo de simulación económica y de agentes autónomos para la panadería.
 * Mantiene el estado mutable en memoria para ejecutarse a 60fps sin re-renderizar React,
 * y emite snapshots ligeros para la UI cuando corresponde.
 */

import { soundEngine } from '../audio/soundEngine';
import {
  ACHIEVEMENTS_CATALOG,
  AchievementItem,
  ActiveBoosts,
  AdRewardType,
  BAKERY_LAYOUT,
  BakerySaveData,
  BakerySnapshot,
  CountryRecipeId,
  CustomerEntity,
  CustomerTier,
  DEFAULT_SHOP_ITEM_PLACEMENTS,
  EconomyMetrics,
  FLOUR_PACK_COST,
  FLOUR_PACK_KG,
  getBakeryExpansionMetrics,
  getCountryRecipeId,
  getDisplaySpotForProduct,
  getXpRequiredForLevel,
  GOLDEN_SHOP_CATALOG,
  GoldenRewardId,
  isFixedOccupiedCell,
  isStructuralBlockingCell,
  MissionItem,
  NoticeSpec,
  OvenBatch,
  PlacedItemTransform,
  PlacementValidationReason,
  ProductId,
  PRODUCTS_CATALOG,
  ProductState,
  SimEvent,
  SimSpeed,
  StaffVisualState,
  SHOP_ITEMS_CATALOG,
  ShopItemId,
  SIDE_MISSIONS_TEMPLATES,
  STORY_MISSIONS_TEMPLATES,
  UpgradeId,
  UPGRADES_CATALOG,
} from '../types/bakery';
import {
  buildCityChallengeForWorld,
  getWorldCityByCode,
  pickNextRandomUnvisitedCity,
  STARTING_COUNTRY_CODE,
} from '../data/worldCities';
import { formatNoticeSpec, getProductText, getUpgradeText } from '../i18n/translations';
import {
  getNetAdDoubleRevenueSeconds,
  getNetAdTicketsRange,
  getNetOfflineAdMultiplier,
  REWARD_ECONOMY_CONFIG,
  rollNetAdTicketsReward,
} from '../services/referralService';

const COAT_PALETTE = [0x2e8bc0, 0xe85d56, 0x29a874, 0x8c5cc4, 0xeda02b, 0x1ca8a3];
const HAIR_PALETTE = [0x2a1d17, 0x5c3c24, 0xb8864b, 0x7b3322, 0xc9c2b8];

const NAV_DOOR_CELL = { gx: 0, gz: 3 } as const;
const NAV_REGISTER_CELL = { gx: 3, gz: 2 } as const;
const NAV_DISPLAY_FRONT_CELLS = [
  { gx: -2, gz: 2 },
  { gx: -1, gz: 2 },
  { gx: 0, gz: 2 },
  { gx: 1, gz: 2 },
] as const;
const INSIDE_Z_LIMIT = 3.65;
const MIN_NPC_SEPARATION = 0.74;
const DOORWAY_CLEAR_RADIUS = 0.78;
const STUCK_RECOVER_SECONDS = 2.2;
const STUCK_EXIT_SECONDS = 5.0;

/** Slots escalonados (una celda distinta por cliente) para la fila hacia caja sin tapar la puerta */
const STAGGERED_QUEUE_SLOTS: ReadonlyArray<{ gx: number; gz: number; x: number; z: number }> = [
  { gx: 3, gz: 3, x: 2.85, z: 3.0 },
  { gx: 2, gz: 3, x: 1.95, z: 3.12 },
  { gx: 2, gz: 2, x: 1.98, z: 2.18 },
  { gx: 1, gz: 3, x: 1.05, z: 3.16 },
  { gx: 4, gz: 3, x: 3.85, z: 3.02 },
  { gx: -1, gz: 3, x: -1.0, z: 3.16 },
  { gx: 1, gz: 2, x: 1.05, z: 2.16 },
  { gx: -2, gz: 3, x: -2.0, z: 3.16 },
];

/** Puntos escalonados en la acera frente a la puerta para que los clientes que llegan no se apilen */
const EXTERIOR_APPROACH_SLOTS: ReadonlyArray<{ x: number; z: number }> = [
  { x: 0.0, z: 5.55 },
  { x: -0.95, z: 5.75 },
  { x: 0.95, z: 5.75 },
  { x: -1.85, z: 6.15 },
  { x: 1.85, z: 6.15 },
  { x: -0.5, z: 6.45 },
  { x: 0.5, z: 6.45 },
];

const CARDINAL_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const EIGHT_DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.4142],
  [1, -1, 1.4142],
  [-1, 1, 1.4142],
  [-1, -1, 1.4142],
] as const;

let nextEntityId = 1;
const uid = (prefix: string) => `${prefix}_${nextEntityId++}`;

export class BakerySimulation {
  public isOpen = true;
  public speed: SimSpeed = 1;
  public money = 220;
  public goldenTickets = 0;
  public level = 1;
  public xp = 0;
  public duelReady = false;
  public duelTriggerNonce = 0;
  public currentCountryCode = STARTING_COUNTRY_CODE;
  public visitedCountries: string[] = [STARTING_COUNTRY_CODE];
  public conqueredCountries: string[] = [];
  public flourKg = 30;
  public maxFlourKg = 80;
  public popularity = 56; // 0 a 100

  public unlockedRewards = new Set<GoldenRewardId>();
  public ownedShopItems = new Set<ShopItemId>();
  public placedItems: Partial<Record<ShopItemId, PlacedItemTransform>> = {};
  public activeBoosts: ActiveBoosts = {
    doubleRevenue: 0,
    turboOven: 0,
    vipMagnet: 0,
  };

  public upgrades: Record<UpgradeId, number> = {
    ovenSpeed: 1,
    displayCapacity: 1,
    bakerAssistant: 0,
    cashierBot: 0,
    autoRestock: 0,
    tartaRecipe: 0,
    cafeSeating: 1,
  };

  public products: Record<ProductId, ProductState> = (() => {
    const initial = {} as Record<ProductId, ProductState>;
    const starterStock: Partial<Record<ProductId, number>> = {
      baguette: 6,
      croissant: 4,
      hogaza: 3,
    };
    const starterTarget: Partial<Record<ProductId, number>> = {
      baguette: 8,
      croissant: 6,
      hogaza: 5,
      brioche: 6,
      tarta: 4,
      canela: 5,
    };
    (Object.keys(PRODUCTS_CATALOG) as ProductId[]).forEach((pid) => {
      const cfg = PRODUCTS_CATALOG[pid];
      initial[pid] = {
        id: pid,
        stock: starterStock[pid] ?? 0,
        price: cfg.fairPrice,
        unlocked: cfg.unlockedByDefault,
        totalSold: 0,
        autoBakeEnabled: true,
        targetStock: starterTarget[pid] ?? 5,
      };
    });
    return initial;
  })();

  private cloneProducts(): Record<ProductId, ProductState> {
    const copy = {} as Record<ProductId, ProductState>;
    (Object.keys(PRODUCTS_CATALOG) as ProductId[]).forEach((pid) => {
      copy[pid] = { ...this.products[pid] };
    });
    return copy;
  }

  public activeBatches: OvenBatch[] = [];
  public customers: CustomerEntity[] = [];
  public pendingEvents: SimEvent[] = [];
  public lastNotice: string | null = null;
  public lastNoticeSpec: NoticeSpec | null = null;
  public placementVersion = 0;

  public staff: StaffVisualState = {
    bakerActive: false,
    bakerX: BAKERY_LAYOUT.bakerHome.x,
    bakerZ: BAKERY_LAYOUT.bakerHome.z,
    bakerRotY: 0,
    bakerTask: 'idle',
    bakerWalkPhase: 0,
    cashierActive: false,
    cashierX: BAKERY_LAYOUT.cashierSpot.x,
    cashierZ: BAKERY_LAYOUT.cashierSpot.z,
    cashierWorking: false,
    cashierBobPhase: 0,
  };

  public economy: EconomyMetrics = {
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
  };

  private storyMissions: MissionItem[] = STORY_MISSIONS_TEMPLATES.map((m) => ({
    ...m,
    progress: 0,
    claimed: false,
  }));
  private sideMissions: MissionItem[] = SIDE_MISSIONS_TEMPLATES.map((m) => ({
    ...m,
    progress: 0,
    claimed: false,
  }));
  private dailyMissions: MissionItem[] = this.createDailyMissionsForDay(1);
  private dailyBaseStats = {
    breadSold: 0,
    batchesBaked: 0,
    flourBought: 0,
    vipServed: 0,
  };
  private claimedAchievements = new Set<string>();

  private spawnCooldown = 1.6;
  private operatingTickTimer = 0;
  private bakerAutoTimer = 0;
  private occupiedSeats = new Set<number>();
  private xpRemainder = 0;

  // --- Propiedades derivadas de nivel y mejoras ---

  public getMaxOvenSlots(): number {
    const lv = this.upgrades.ovenSpeed;
    const base = lv >= 5 ? 4 : lv >= 3 ? 3 : 2;
    return base + (this.ownedShopItems.has('machineConvectionOven') ? 1 : 0);
  }

  public getOvenSpeedMultiplier(): number {
    let mult = 1 + (this.upgrades.ovenSpeed - 1) * 0.07;
    if (this.ownedShopItems.has('toolThermalPeels')) mult += 0.06;
    if (this.ownedShopItems.has('machineConvectionOven')) mult += 0.08;
    if (this.ownedShopItems.has('machineDoughSheeter')) mult += 0.05;
    return this.activeBoosts.turboOven > 0 ? mult * 2 : mult;
  }

  public getMaxStockPerProduct(): number {
    const table = [8, 9, 10, 11, 13];
    const base = table[Math.min(this.upgrades.displayCapacity - 1, table.length - 1)];
    return base + (this.ownedShopItems.has('machineCoolingRack') ? 2 : 0);
  }

  public getMaxSeats(): number {
    return Math.min(this.upgrades.cafeSeating, BAKERY_LAYOUT.seats.length);
  }

  public getOperatingCostPerCycle(): number {
    // Costo operativo base (luz/renta) + salario por empleado contratado cada 20s
    const baseRent = 6;
    const bakerWage = this.upgrades.bakerAssistant * 3.5;
    const botEnergy = this.upgrades.cashierBot * 2.5;
    return Math.round((baseRent + bakerWage + botEnergy) * 10) / 10;
  }

  public getXpToNextLevel(lv = this.level): number {
    return getXpRequiredForLevel(lv);
  }

  private setNotice(key: string, params?: Record<string, string | number>) {
    const spec: NoticeSpec = { key, params };
    this.lastNoticeSpec = spec;
    this.lastNotice = formatNoticeSpec(spec, 'es');
  }

  private createDailyMissionsForDay(day: number): MissionItem[] {
    const scale = Math.max(0, day - 1);
    return [
      {
        id: `daily_sell_${day}`,
        type: 'daily',
        title: `Meta del Día ${day}: Ventas`,
        description: `Vende ${12 + scale * 4} panes durante la jornada.`,
        metric: 'breadSold',
        target: 12 + scale * 4,
        progress: 0,
        rewardMoney: 130 + scale * 28,
        rewardXp: Math.max(1, Math.round((35 + scale * 5) * 0.35)),
        rewardTickets: 0,
        claimed: false,
      },
      {
        id: `daily_bake_${day}`,
        type: 'daily',
        title: `Hornadas del Día ${day}`,
        description: `Hornea ${4 + Math.min(4, scale)} lotes de pan hoy.`,
        metric: 'batchesBaked',
        target: 4 + Math.min(4, scale),
        progress: 0,
        rewardMoney: 95 + scale * 18,
        rewardXp: 9,
        rewardTickets: 0,
        claimed: false,
      },
      {
        id: `daily_flour_${day}`,
        type: 'daily',
        title: `Despensa Lista (Día ${day})`,
        description: 'Compra 2 sacos de harina fresca hoy.',
        metric: 'flourBought',
        target: 2,
        progress: 0,
        rewardMoney: 95,
        rewardXp: 9,
        rewardTickets: 0,
        claimed: false,
      },
    ];
  }

  private addXp(amount: number) {
    if (amount <= 0) return;
    const total = this.xpRemainder + amount;
    const whole = Math.floor(total);
    this.xpRemainder = total - whole;
    if (whole <= 0) return;

    const req = this.getXpToNextLevel(this.level);
    const nextCap = req + Math.floor(this.getXpToNextLevel(this.level + 1) * 0.5);
    this.xp = Math.min(nextCap, this.xp + whole);

    if (this.xp >= req && !this.duelReady) {
      this.duelReady = true;
      this.duelTriggerNonce += 1;
      soundEngine.playLevelUp();
      const challenge = buildCityChallengeForWorld(this.level, this.currentCountryCode);
      this.setNotice('duel_ready', {
        cityName: challenge.cityName,
        countryCode: this.currentCountryCode,
        level: this.level,
      });
    }
  }

  /**
   * Se llama al ganar el duelo culinario contra el campeón de la ciudad actual.
   * Asciende de nivel, registra el país conquistado, elige aleatoriamente una ciudad
   * de un país nunca visitado y entrega la recompensa del duelo.
   */
  public completeLevelDuelWin(): {
    newLevel: number;
    unlockedNames: string[];
    unlockedNamesEn: string[];
    rewardMoney: number;
    rewardTickets: number;
    fromCountryCode: string;
    toCountryCode: string;
    conqueredCount: number;
    unlockedRecipeId: CountryRecipeId;
  } {
    const fromCountryCode = this.currentCountryCode;
    const challenge = buildCityChallengeForWorld(this.level, fromCountryCode);
    const req = this.getXpToNextLevel(this.level);
    const leftover = Math.max(0, this.xp - req);

    this.level += 1;
    const nextReq = this.getXpToNextLevel(this.level);
    this.xp = Math.min(leftover, Math.floor(nextReq * 0.65));
    this.duelReady = false;

    if (!this.conqueredCountries.includes(fromCountryCode)) {
      this.conqueredCountries.push(fromCountryCode);
    }
    if (!this.visitedCountries.includes(fromCountryCode)) {
      this.visitedCountries.push(fromCountryCode);
    }

    const nextCity = pickNextRandomUnvisitedCity(this.visitedCountries, fromCountryCode);
    this.currentCountryCode = nextCity.code;
    if (!this.visitedCountries.includes(nextCity.code)) {
      this.visitedCountries.push(nextCity.code);
    }

    const unlockedNames: string[] = [];
    const unlockedNamesEn: string[] = [];

    // Desbloquear receta emblemática del nuevo país (y del país inicial conquistado si faltaba)
    const destRecipeId = getCountryRecipeId(nextCity.code);
    const regionalToUnlock: CountryRecipeId[] = [destRecipeId];
    const fromRecipeId = getCountryRecipeId(fromCountryCode);
    if (!this.products[fromRecipeId].unlocked && fromRecipeId !== destRecipeId) {
      regionalToUnlock.push(fromRecipeId);
    }
    regionalToUnlock.forEach((rid) => {
      if (!this.products[rid].unlocked) {
        this.products[rid].unlocked = true;
        this.products[rid].stock = Math.max(this.products[rid].stock, 2);
        unlockedNames.push(getProductText(rid, 'es').name);
        unlockedNamesEn.push(getProductText(rid, 'en').name);
      }
    });

    (Object.keys(PRODUCTS_CATALOG) as ProductId[]).forEach((pid) => {
      const cfg = PRODUCTS_CATALOG[pid];
      if (
        pid !== 'tarta' &&
        !this.products[pid].unlocked &&
        cfg.unlockLevel &&
        cfg.unlockLevel <= this.level
      ) {
        this.products[pid].unlocked = true;
        this.products[pid].stock = Math.max(this.products[pid].stock, 2);
        unlockedNames.push(getProductText(pid, 'es').name);
        unlockedNamesEn.push(getProductText(pid, 'en').name);
      }
    });

    UPGRADES_CATALOG.forEach((u) => {
      if (u.requiredLevel === this.level) {
        unlockedNames.push(getUpgradeText(u.id, 'es').name);
        unlockedNamesEn.push(getUpgradeText(u.id, 'en').name);
      }
    });

    this.money = Math.round((this.money + challenge.rewardMoney) * 100) / 100;
    this.goldenTickets += challenge.rewardTickets;
    this.economy.goldenTicketsEarned += challenge.rewardTickets;
    this.popularity = Math.min(100, this.popularity + 5);
    this.placementVersion += 1;

    soundEngine.playLevelUp();
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'level_up',
      x: 0,
      y: 2.8,
      z: 0,
      label: `¡Nivel ${this.level}!`,
      eventKey: 'level_up',
      eventParams: { level: this.level },
    });

    if (unlockedNames.length > 0) {
      this.setNotice('duel_win_unlocks', {
        rivalName: challenge.rivalName,
        level: this.level,
        toCityCode: nextCity.code,
        unlocked: unlockedNames.join(', '),
        unlockedEn: unlockedNamesEn.join(', '),
      });
    } else {
      this.setNotice('duel_win', {
        rivalName: challenge.rivalName,
        level: this.level,
        toCityCode: nextCity.code,
        money: challenge.rewardMoney,
        tickets: challenge.rewardTickets,
      });
    }

    return {
      newLevel: this.level,
      unlockedNames,
      unlockedNamesEn,
      rewardMoney: challenge.rewardMoney,
      rewardTickets: challenge.rewardTickets,
      fromCountryCode,
      toCountryCode: nextCity.code,
      conqueredCount: this.conqueredCountries.length,
      unlockedRecipeId: destRecipeId,
    };
  }

  /**
   * Se llama al perder el duelo culinario: no sube de nivel ni cambia de ciudad,
   * resta el 50% de la XP acumulada (la barra baja a la mitad) y obliga a reunir XP de nuevo.
   */
  public completeLevelDuelLoss(): { newXp: number; xpToNext: number } {
    const req = this.getXpToNextLevel(this.level);
    const cappedXp = Math.min(this.xp, req);
    this.xp = Math.floor(cappedXp * 0.5);
    this.duelReady = false;

    const challenge = buildCityChallengeForWorld(this.level, this.currentCountryCode);
    this.setNotice('duel_lost', {
      rivalName: challenge.rivalName,
      countryCode: this.currentCountryCode,
    });

    return { newXp: this.xp, xpToNext: req };
  }

  // --- Acciones del Jugador (Gestión Pura) ---

  public toggleOpen(): boolean {
    this.isOpen = !this.isOpen;
    this.setNotice(this.isOpen ? 'bakery_open' : 'bakery_closed');
    return this.isOpen;
  }

  public setSpeed(speed: SimSpeed) {
    this.speed = speed;
  }

  public buyFlour(silent = false): boolean {
    if (this.money < FLOUR_PACK_COST) {
      if (!silent) this.setNotice('flour_no_money');
      return false;
    }
    if (this.flourKg >= this.maxFlourKg) {
      if (!silent) this.setNotice('flour_full');
      return false;
    }
    const packKg =
      FLOUR_PACK_KG +
      (this.unlockedRewards.has('perkBulkFlour') ? 15 : 0) +
      (this.ownedShopItems.has('toolFlourSieve') ? 6 : 0);
    this.money = Math.round((this.money - FLOUR_PACK_COST) * 100) / 100;
    this.flourKg = Math.min(this.maxFlourKg, this.flourKg + packKg);
    this.economy.totalIngredientCost += FLOUR_PACK_COST;
    this.economy.flourPacksBought += 1;
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'restock',
      x: BAKERY_LAYOUT.flourRack.x,
      y: 1.4,
      z: BAKERY_LAYOUT.flourRack.z,
      label: `+${packKg}kg`,
    });
    if (!silent) {
      soundEngine.playBakeStart();
      this.setNotice('flour_bought', { kg: packKg });
    }
    return true;
  }

  public startBake(productId: ProductId, fromAutomation = false): boolean {
    const cfg = PRODUCTS_CATALOG[productId];
    const prod = this.products[productId];
    if (!prod.unlocked) return false;

    if (this.activeBatches.length >= this.getMaxOvenSlots()) {
      if (!fromAutomation) this.setNotice('ovens_busy');
      return false;
    }

    const maxStock = this.getMaxStockPerProduct();
    if (prod.stock >= maxStock) {
      if (!fromAutomation) this.setNotice('display_full', { productId });
      return false;
    }

    const effectiveFlourCost =
      this.ownedShopItems.has('machineDoughMixer') && cfg.flourCost >= 4
        ? cfg.flourCost - 1
        : cfg.flourCost;

    if (this.flourKg < effectiveFlourCost) {
      if (!fromAutomation) this.setNotice('need_flour');
      return false;
    }

    this.flourKg -= effectiveFlourCost;
    const duration = cfg.baseBakeTime / this.getOvenSpeedMultiplier();
    const oven0Count = this.activeBatches.filter((b) => b.ovenIndex === 0).length;
    const oven1Count = this.activeBatches.filter((b) => b.ovenIndex === 1).length;
    const ovenIndex = oven0Count <= oven1Count ? 0 : 1;

    const moldBonus =
      this.ownedShopItems.has('toolArtisanMolds') && cfg.flourCost >= 4 ? 1 : 0;

    this.activeBatches.push({
      id: uid('batch'),
      productId,
      elapsed: 0,
      duration,
      batchSize: cfg.batchSize + moldBonus,
      ovenIndex,
    });

    if (!fromAutomation) {
      soundEngine.playBakeStart();
      this.setNotice('baking_started', { productId });
    }
    return true;
  }

  public adjustPrice(productId: ProductId, delta: number) {
    const cfg = PRODUCTS_CATALOG[productId];
    const prod = this.products[productId];
    const next = Math.round((prod.price + delta) * 100) / 100;
    prod.price = Math.max(cfg.minPrice, Math.min(cfg.maxPrice, next));
  }

  public toggleAutoBake(productId: ProductId) {
    const prod = this.products[productId];
    prod.autoBakeEnabled = !prod.autoBakeEnabled;
  }

  public buyUpgrade(upgradeId: UpgradeId): boolean {
    const cfg = UPGRADES_CATALOG.find((u) => u.id === upgradeId);
    if (!cfg) return false;
    if (this.level < cfg.requiredLevel) {
      this.setNotice('upgrade_locked', { level: cfg.requiredLevel, upgradeId });
      return false;
    }
    const currentLv = this.upgrades[upgradeId];
    if (currentLv >= cfg.maxLevel) return false;

    const costIndex = cfg.id === 'ovenSpeed' || cfg.id === 'displayCapacity' || cfg.id === 'cafeSeating'
      ? currentLv - 1
      : currentLv;
    const cost = cfg.costs[costIndex];
    if (cost === undefined || this.money < cost) {
      this.setNotice('upgrade_no_money');
      return false;
    }

    this.money = Math.round((this.money - cost) * 100) / 100;
    this.economy.totalUpgradeSpend += cost;
    this.economy.upgradesBought += 1;
    this.upgrades[upgradeId] = currentLv + 1;

    if (upgradeId === 'tartaRecipe') {
      this.products.tarta.unlocked = true;
      this.products.tarta.stock = 2;
    }
    if (upgradeId === 'displayCapacity') {
      this.maxFlourKg += 6;
    }
    if (upgradeId === 'bakerAssistant') {
      this.staff.bakerActive = true;
    }
    if (upgradeId === 'cashierBot') {
      this.staff.cashierActive = true;
    }

    soundEngine.playUpgrade();
    this.addXp(4);
    this.setNotice('upgrade_bought', { upgradeId, level: this.upgrades[upgradeId] });
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'upgrade',
      x: 0,
      y: 2.2,
      z: 0,
      label: cfg.name,
    });
    return true;
  }

  public getNextUpgradeCost(upgradeId: UpgradeId): number | null {
    const cfg = UPGRADES_CATALOG.find((u) => u.id === upgradeId);
    if (!cfg) return null;
    const currentLv = this.upgrades[upgradeId];
    if (currentLv >= cfg.maxLevel) return null;
    const costIndex =
      cfg.id === 'ovenSpeed' || cfg.id === 'displayCapacity' || cfg.id === 'cafeSeating'
        ? currentLv - 1
        : currentLv;
    return cfg.costs[costIndex] ?? null;
  }

  // --- Loop principal de simulación (llamado con dt ya acotado) ---

  public update(rawDt: number) {
    if (this.speed === 0) return;
    const dt = rawDt * this.speed;

    // 1. Ciclo de día y costos operativos periódicos (cada 20s de sim)
    this.economy.dayTimeSeconds += dt;
    if (this.economy.dayTimeSeconds >= 120) {
      this.economy.dayTimeSeconds -= 120;
      this.economy.dayNumber += 1;
      // Renovar misiones diarias al comenzar un nuevo día
      this.dailyBaseStats = {
        breadSold: this.economy.customersServed,
        batchesBaked: this.economy.batchesBaked,
        flourBought: this.economy.flourPacksBought,
        vipServed: this.economy.vipServed,
      };
      this.dailyMissions = this.createDailyMissionsForDay(this.economy.dayNumber);
      this.setNotice('new_day', { day: this.economy.dayNumber });
    }

    this.operatingTickTimer += dt;
    if (this.operatingTickTimer >= 20) {
      this.operatingTickTimer -= 20;
      if (this.isOpen || this.upgrades.bakerAssistant > 0 || this.upgrades.cashierBot > 0) {
        const opCost = this.getOperatingCostPerCycle();
        this.money = Math.max(0, Math.round((this.money - opCost) * 100) / 100);
        this.economy.totalOperatingCost += opCost;
      }
    }

    // 1b. Descontar duración de potenciadores temporales
    if (this.activeBoosts.doubleRevenue > 0) {
      this.activeBoosts.doubleRevenue = Math.max(0, this.activeBoosts.doubleRevenue - dt);
    }
    if (this.activeBoosts.turboOven > 0) {
      this.activeBoosts.turboOven = Math.max(0, this.activeBoosts.turboOven - dt);
    }
    if (this.activeBoosts.vipMagnet > 0) {
      this.activeBoosts.vipMagnet = Math.max(0, this.activeBoosts.vipMagnet - dt);
    }

    // 2. Suministro automático de harina (si está desbloqueado)
    if (this.upgrades.autoRestock > 0 && this.flourKg < 8 && this.money >= FLOUR_PACK_COST) {
      this.buyFlour(true);
    }

    // 3. Actualizar hornos activos
    this.updateOvens(dt);

    // 4. Actualizar personal y automatización (Panadero y PanBot)
    this.updateStaff(dt);

    // 5. Generar y actualizar clientes
    this.updateSpawning(dt);
    this.updateCustomers(dt);
  }

  public redeemGoldenReward(rewardId: GoldenRewardId): boolean {
    const cfg = GOLDEN_SHOP_CATALOG.find((r) => r.id === rewardId);
    if (!cfg) return false;
    if (this.goldenTickets < cfg.cost) {
      this.setNotice('tickets_not_enough');
      return false;
    }
    if (cfg.category !== 'boost' && this.unlockedRewards.has(rewardId)) {
      return false;
    }

    this.goldenTickets -= cfg.cost;

    if (cfg.category === 'boost') {
      const dur = cfg.durationSeconds ?? 120;
      if (rewardId === 'doubleRevenueBoost') {
        this.activeBoosts.doubleRevenue += dur;
      } else if (rewardId === 'turboOvenBoost') {
        this.activeBoosts.turboOven += dur;
      } else if (rewardId === 'vipMagnetBoost') {
        this.activeBoosts.vipMagnet += dur;
      }
      this.setNotice('boost_activated', { rewardId });
    } else {
      this.unlockedRewards.add(rewardId);
      if (rewardId === 'decorFloralArch') {
        this.popularity = Math.min(100, this.popularity + 6);
      }
      if (rewardId === 'perkBulkFlour') {
        this.maxFlourKg += 40;
      }
      this.setNotice('reward_unlocked', { rewardId });
    }

    soundEngine.playGoldenTicket();
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'upgrade',
      x: 0,
      y: 2.4,
      z: 0,
      label: cfg.name,
    });
    return true;
  }

  public isCellOccupied(gx: number, gz: number, excludeItemId?: ShopItemId): boolean {
    const metrics = getBakeryExpansionMetrics(this.level);
    if (
      gx < metrics.minGx ||
      gx > metrics.maxGx ||
      gz < metrics.minGz ||
      gz > metrics.maxGz
    ) {
      return true;
    }
    if (isFixedOccupiedCell(gx, gz)) return true;
    for (const id of this.ownedShopItems) {
      if (id === excludeItemId) continue;
      const pos = this.placedItems[id];
      if (pos && pos.gx === gx && pos.gz === gz) {
        return true;
      }
    }
    return false;
  }

  /**
   * Indica si una celda interior de la cuadrícula es transitable para clientes (NPCs),
   * considerando mobiliario estructural fijo y todos los objetos/adornos/máquinas colocados.
   */
  public isWalkableNavCell(
    gx: number,
    gz: number,
    excludeItemId?: ShopItemId,
    extraBlocked?: { gx: number; gz: number },
  ): boolean {
    const metrics = getBakeryExpansionMetrics(this.level);
    if (
      gx < metrics.minGx ||
      gx > metrics.maxGx ||
      gz < metrics.minGz ||
      gz > metrics.maxGz
    ) {
      return false;
    }
    if (isStructuralBlockingCell(gx, gz)) return false;
    if (extraBlocked && gx === extraBlocked.gx && gz === extraBlocked.gz) return false;
    for (const id of this.ownedShopItems) {
      if (id === excludeItemId) continue;
      const pos = this.placedItems[id];
      if (pos && pos.gx === gx && pos.gz === gz) {
        return false;
      }
    }
    return true;
  }

  private getReachableCellsFromDoor(
    excludeItemId?: ShopItemId,
    extraBlocked?: { gx: number; gz: number },
  ): Set<string> {
    const visited = new Set<string>();
    if (!this.isWalkableNavCell(NAV_DOOR_CELL.gx, NAV_DOOR_CELL.gz, excludeItemId, extraBlocked)) {
      return visited;
    }
    const queue: Array<{ gx: number; gz: number }> = [{ gx: NAV_DOOR_CELL.gx, gz: NAV_DOOR_CELL.gz }];
    visited.add(`${NAV_DOOR_CELL.gx},${NAV_DOOR_CELL.gz}`);

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const [dx, dz] of CARDINAL_DIRS) {
        const nx = cur.gx + dx;
        const nz = cur.gz + dz;
        const key = `${nx},${nz}`;
        if (visited.has(key)) continue;
        if (!this.isWalkableNavCell(nx, nz, excludeItemId, extraBlocked)) continue;
        visited.add(key);
        queue.push({ gx: nx, gz: nz });
      }
    }
    return visited;
  }

  /**
   * Valida si colocar un objeto en (gx, gz) es legal: dentro del local, sin superponerse
   * y manteniendo siempre un pasillo transitable entre la puerta y el mostrador/vitrinas.
   */
  public validatePlacementCell(
    gx: number,
    gz: number,
    excludeItemId?: ShopItemId,
  ): PlacementValidationReason {
    const metrics = getBakeryExpansionMetrics(this.level);
    if (
      gx < metrics.minGx ||
      gx > metrics.maxGx ||
      gz < metrics.minGz ||
      gz > metrics.maxGz
    ) {
      return 'out_of_bounds';
    }
    if (this.isCellOccupied(gx, gz, excludeItemId)) {
      return 'occupied';
    }
    const reachable = this.getReachableCellsFromDoor(excludeItemId, { gx, gz });
    if (!reachable.has(`${NAV_REGISTER_CELL.gx},${NAV_REGISTER_CELL.gz}`)) {
      return 'blocks_path';
    }
    const hasDisplayAccess = NAV_DISPLAY_FRONT_CELLS.some((cell) =>
      reachable.has(`${cell.gx},${cell.gz}`),
    );
    if (!hasDisplayAccess) {
      return 'blocks_path';
    }
    return 'ok';
  }

  public canPlaceItemAt(gx: number, gz: number, excludeItemId?: ShopItemId): boolean {
    return this.validatePlacementCell(gx, gz, excludeItemId) === 'ok';
  }

  public findFreeGridCell(
    preferred?: PlacedItemTransform,
    excludeItemId?: ShopItemId,
  ): PlacedItemTransform {
    const rotSteps = preferred ? ((Math.round(preferred.rotSteps) % 4) + 4) % 4 : 0;
    if (preferred && this.canPlaceItemAt(preferred.gx, preferred.gz, excludeItemId)) {
      return { gx: preferred.gx, gz: preferred.gz, rotSteps };
    }
    const metrics = getBakeryExpansionMetrics(this.level);
    let best: PlacedItemTransform | null = null;
    let bestDist = Infinity;
    const refX = preferred?.gx ?? 0;
    const refZ = preferred?.gz ?? -1;

    for (let gz = metrics.minGz; gz <= metrics.maxGz; gz++) {
      for (let gx = metrics.minGx; gx <= metrics.maxGx; gx++) {
        if (this.canPlaceItemAt(gx, gz, excludeItemId)) {
          const d = Math.hypot(gx - refX, gz - refZ);
          if (d < bestDist) {
            bestDist = d;
            best = { gx, gz, rotSteps };
          }
        }
      }
    }
    return best ?? { gx: 0, gz: -1, rotSteps };
  }

  public setShopItemPlacement(itemId: ShopItemId, placement: PlacedItemTransform): boolean {
    if (!this.ownedShopItems.has(itemId)) return false;
    const gx = Math.round(placement.gx);
    const gz = Math.round(placement.gz);
    const rotSteps = ((Math.round(placement.rotSteps) % 4) + 4) % 4;
    const reason = this.validatePlacementCell(gx, gz, itemId);
    if (reason === 'blocks_path') {
      this.setNotice('placement_blocks_path');
      return false;
    }
    if (reason !== 'ok') return false;
    this.placedItems[itemId] = { gx, gz, rotSteps };
    this.placementVersion += 1;
    this.recalculateAllCustomerRoutes();
    soundEngine.playUpgrade();
    this.setNotice('item_placed', { itemId });
    return true;
  }

  public buyShopItem(itemId: ShopItemId): boolean {
    const cfg = SHOP_ITEMS_CATALOG.find((item) => item.id === itemId);
    if (!cfg) return false;
    if (this.ownedShopItems.has(itemId)) return false;

    if (this.level < cfg.requiredLevel) {
      this.setNotice('shop_item_locked', { level: cfg.requiredLevel, itemId });
      return false;
    }

    if (this.money < cfg.costMoney) {
      this.setNotice('upgrade_no_money');
      return false;
    }

    this.money = Math.round((this.money - cfg.costMoney) * 100) / 100;
    this.economy.totalUpgradeSpend += cfg.costMoney;
    this.ownedShopItems.add(itemId);
    this.placedItems[itemId] = this.findFreeGridCell(DEFAULT_SHOP_ITEM_PLACEMENTS[itemId], itemId);
    this.placementVersion += 1;
    this.recalculateAllCustomerRoutes();

    if (itemId === 'toolFlourSieve') {
      this.maxFlourKg += 15;
    } else if (itemId === 'ornamentBunting') {
      this.popularity = Math.min(100, this.popularity + 4);
    } else if (itemId === 'ornamentDeluxePlanters') {
      this.popularity = Math.min(100, this.popularity + 5);
    }

    soundEngine.playUpgrade();
    this.addXp(3);
    this.setNotice('shop_item_bought', { itemId });
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'upgrade',
      x: 0,
      y: 2.3,
      z: 0,
      label: cfg.name,
    });
    return true;
  }

  // --- Navegación y Pathfinding A* sobre la cuadrícula para clientes (NPCs) ---

  private findNearestWalkableCell(
    x: number,
    z: number,
    reachableSet?: Set<string>,
  ): { gx: number; gz: number } {
    const metrics = getBakeryExpansionMetrics(this.level);
    const clampedGx = Math.max(metrics.minGx, Math.min(metrics.maxGx, Math.round(x)));
    const clampedGz = Math.max(metrics.minGz, Math.min(metrics.maxGz, Math.round(z)));
    const clampedKey = `${clampedGx},${clampedGz}`;
    if (
      this.isWalkableNavCell(clampedGx, clampedGz) &&
      (!reachableSet || reachableSet.has(clampedKey))
    ) {
      return { gx: clampedGx, gz: clampedGz };
    }

    let best: { gx: number; gz: number } | null = null;
    let bestDist = Infinity;

    for (let gz = metrics.minGz; gz <= metrics.maxGz; gz++) {
      for (let gx = metrics.minGx; gx <= metrics.maxGx; gx++) {
        const key = `${gx},${gz}`;
        if (!this.isWalkableNavCell(gx, gz)) continue;
        if (reachableSet && !reachableSet.has(key)) continue;
        const d = Math.hypot(gx - x, gz - z);
        if (d < bestDist) {
          bestDist = d;
          best = { gx, gz };
        }
      }
    }

    if (best) return best;

    // Fallback sin restricción de alcance si fuera necesario
    for (let gz = metrics.minGz; gz <= metrics.maxGz; gz++) {
      for (let gx = metrics.minGx; gx <= metrics.maxGx; gx++) {
        if (!this.isWalkableNavCell(gx, gz)) continue;
        const d = Math.hypot(gx - x, gz - z);
        if (d < bestDist) {
          bestDist = d;
          best = { gx, gz };
        }
      }
    }
    return best ?? { gx: NAV_DOOR_CELL.gx, gz: NAV_DOOR_CELL.gz };
  }

  private getOccupiedCustomerCells(
    excludeCustomerId?: string,
    includeMovingInteriors = false,
  ): Set<string> {
    const occupied = new Set<string>();
    for (const other of this.customers) {
      if (other.id === excludeCustomerId) continue;
      if (other.reservedCellKey) {
        occupied.add(other.reservedCellKey);
      }
      if (other.z <= INSIDE_Z_LIMIT) {
        const isLeaving = other.state === 'leaving_happy' || other.state === 'leaving_angry';
        if (!isLeaving || includeMovingInteriors) {
          occupied.add(`${Math.round(other.x)},${Math.round(other.z)}`);
        }
      }
    }
    return occupied;
  }

  private findFreeCustomerCell(
    prefX: number,
    prefZ: number,
    excludeCustomerId: string,
    reachableSet?: Set<string>,
    options?: {
      allowDoorCell?: boolean;
      allowRegisterCell?: boolean;
      preferredCells?: ReadonlyArray<{ gx: number; gz: number; x?: number; z?: number }>;
      extraAvoidKeys?: Set<string>;
    },
  ): { gx: number; gz: number; x: number; z: number } | null {
    const reachable = reachableSet ?? this.getReachableCellsFromDoor();
    const occupied = this.getOccupiedCustomerCells(excludeCustomerId);
    const allowDoor = options?.allowDoorCell ?? false;
    const allowReg = options?.allowRegisterCell ?? false;
    const extraAvoid = options?.extraAvoidKeys;

    const isEligible = (gx: number, gz: number): boolean => {
      const key = `${gx},${gz}`;
      if (!this.isWalkableNavCell(gx, gz) || !reachable.has(key)) return false;
      if (occupied.has(key)) return false;
      if (extraAvoid && extraAvoid.has(key)) return false;
      if (!allowDoor && gx === NAV_DOOR_CELL.gx && gz === NAV_DOOR_CELL.gz) return false;
      if (!allowReg && gx === NAV_REGISTER_CELL.gx && gz === NAV_REGISTER_CELL.gz) return false;
      return true;
    };

    if (options?.preferredCells) {
      for (const cell of options.preferredCells) {
        if (isEligible(cell.gx, cell.gz)) {
          return {
            gx: cell.gx,
            gz: cell.gz,
            x: cell.x ?? cell.gx,
            z: cell.z ?? cell.gz,
          };
        }
      }
    }

    const metrics = getBakeryExpansionMetrics(this.level);
    let best: { gx: number; gz: number } | null = null;
    let bestDist = Infinity;

    for (let gz = metrics.minGz; gz <= metrics.maxGz; gz++) {
      for (let gx = metrics.minGx; gx <= metrics.maxGx; gx++) {
        if (!isEligible(gx, gz)) continue;
        const d = Math.hypot(gx - prefX, gz - prefZ);
        if (d < bestDist) {
          bestDist = d;
          best = { gx, gz };
        }
      }
    }

    if (!best) return null;
    return { gx: best.gx, gz: best.gz, x: best.gx, z: best.gz };
  }

  private pickSpacedExteriorSpot(excludeCustomerId?: string): { x: number; z: number } {
    for (const slot of EXTERIOR_APPROACH_SLOTS) {
      const crowded = this.customers.some(
        (other) =>
          other.id !== excludeCustomerId &&
          (Math.hypot(other.x - slot.x, other.z - slot.z) < 0.85 ||
            Math.hypot(other.targetX - slot.x, other.targetZ - slot.z) < 0.78),
      );
      if (!crowded) {
        return { x: slot.x, z: slot.z };
      }
    }
    const idx = this.customers.length % EXTERIOR_APPROACH_SLOTS.length;
    const base = EXTERIOR_APPROACH_SLOTS[idx];
    return {
      x: base.x + (Math.random() - 0.5) * 0.3,
      z: Math.min(7.1, base.z + 0.55 + Math.random() * 0.35),
    };
  }

  private isDoorwayClearFor(customerId: string): boolean {
    for (const other of this.customers) {
      if (other.id === customerId) continue;
      if (Math.hypot(other.x - NAV_DOOR_CELL.gx, other.z - NAV_DOOR_CELL.gz) < DOORWAY_CLEAR_RADIUS) {
        return false;
      }
      if (
        Math.hypot(other.x - BAKERY_LAYOUT.entranceDoor.x, other.z - BAKERY_LAYOUT.entranceDoor.z) <
        DOORWAY_CLEAR_RADIUS
      ) {
        return false;
      }
    }
    return true;
  }

  private computeInteriorGridPath(
    start: { gx: number; gz: number },
    goal: { gx: number; gz: number },
    softBlockedCells?: Set<string>,
  ): Array<{ gx: number; gz: number }> {
    if (start.gx === goal.gx && start.gz === goal.gz) {
      return [goal];
    }

    const startKey = `${start.gx},${start.gz}`;
    const goalKey = `${goal.gx},${goal.gz}`;

    const open: Array<{ gx: number; gz: number; key: string; f: number }> = [
      { gx: start.gx, gz: start.gz, key: startKey, f: Math.hypot(goal.gx - start.gx, goal.gz - start.gz) },
    ];
    const gScore = new Map<string, number>([[startKey, 0]]);
    const cameFrom = new Map<string, { gx: number; gz: number; prevKey: string | null }>([
      [startKey, { gx: start.gx, gz: start.gz, prevKey: null }],
    ]);
    const closed = new Set<string>();

    while (open.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const current = open.splice(bestIdx, 1)[0];
      if (current.key === goalKey) {
        const rawPath: Array<{ gx: number; gz: number }> = [];
        let cursorKey: string | null = goalKey;
        while (cursorKey) {
          const node = cameFrom.get(cursorKey);
          if (!node) break;
          rawPath.push({ gx: node.gx, gz: node.gz });
          cursorKey = node.prevKey;
        }
        rawPath.reverse();
        if (rawPath.length <= 2) return rawPath;
        // Simplificar puntos colineales intermedios para movimiento fluido
        const simplified: Array<{ gx: number; gz: number }> = [rawPath[0]];
        for (let i = 1; i < rawPath.length - 1; i++) {
          const prev = simplified[simplified.length - 1];
          const cur = rawPath[i];
          const next = rawPath[i + 1];
          const dx1 = cur.gx - prev.gx;
          const dz1 = cur.gz - prev.gz;
          const dx2 = next.gx - cur.gx;
          const dz2 = next.gz - cur.gz;
          if (dx1 * dz2 !== dz1 * dx2) {
            simplified.push(cur);
          }
        }
        simplified.push(rawPath[rawPath.length - 1]);
        return simplified;
      }

      if (closed.has(current.key)) continue;
      closed.add(current.key);
      const curG = gScore.get(current.key) ?? Infinity;

      for (const [dx, dz, stepCost] of EIGHT_DIRS) {
        const nx = current.gx + dx;
        const nz = current.gz + dz;
        const nKey = `${nx},${nz}`;
        if (closed.has(nKey)) continue;
        if (!this.isWalkableNavCell(nx, nz)) continue;
        // Impedir diagonales que rocen esquinas de muebles/obstáculos
        if (dx !== 0 && dz !== 0) {
          if (
            !this.isWalkableNavCell(current.gx + dx, current.gz) ||
            !this.isWalkableNavCell(current.gx, current.gz + dz)
          ) {
            continue;
          }
        }
        // Penalizar suavemente celdas ocupadas por otros clientes para rodearlos sin chocar
        const crowdPenalty =
          softBlockedCells && nKey !== goalKey && softBlockedCells.has(nKey) ? 2.4 : 0;
        const tentativeG = curG + stepCost + crowdPenalty;
        if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
          gScore.set(nKey, tentativeG);
          cameFrom.set(nKey, { gx: nx, gz: nz, prevKey: current.key });
          const h = Math.hypot(goal.gx - nx, goal.gz - nz);
          open.push({ gx: nx, gz: nz, key: nKey, f: tentativeG + h });
        }
      }
    }

    return [goal];
  }

  private computeWorldPath(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    reachableSet?: Set<string>,
    softBlockedCells?: Set<string>,
  ): Array<{ x: number; z: number }> {
    const startOutside = fromZ > INSIDE_Z_LIMIT;
    const goalOutside = toZ > INSIDE_Z_LIMIT;

    if (startOutside && goalOutside) {
      return [{ x: toX, z: toZ }];
    }

    const reachable = reachableSet ?? this.getReachableCellsFromDoor();

    if (startOutside && !goalOutside) {
      const goalCell = this.findNearestWalkableCell(toX, toZ, reachable);
      const gridCells = this.computeInteriorGridPath(NAV_DOOR_CELL, goalCell, softBlockedCells);
      const waypoints: Array<{ x: number; z: number }> = [
        { x: BAKERY_LAYOUT.entranceDoor.x, z: BAKERY_LAYOUT.entranceDoor.z },
      ];
      for (const cell of gridCells) {
        waypoints.push({ x: cell.gx, z: cell.gz });
      }
      if (goalCell.gx === Math.round(toX) && goalCell.gz === Math.round(toZ)) {
        waypoints[waypoints.length - 1] = { x: toX, z: toZ };
      }
      return waypoints;
    }

    if (!startOutside && goalOutside) {
      const startCell = this.findNearestWalkableCell(fromX, fromZ, reachable);
      const gridCells = this.computeInteriorGridPath(startCell, NAV_DOOR_CELL, softBlockedCells);
      const waypoints: Array<{ x: number; z: number }> = [];
      for (let i = 0; i < gridCells.length; i++) {
        const cell = gridCells[i];
        if (i === 0 && gridCells.length > 1 && Math.hypot(cell.gx - fromX, cell.gz - fromZ) < 0.55) {
          continue;
        }
        waypoints.push({ x: cell.gx, z: cell.gz });
      }
      waypoints.push({ x: BAKERY_LAYOUT.entranceDoor.x, z: BAKERY_LAYOUT.entranceDoor.z });
      waypoints.push({ x: toX, z: toZ });
      return waypoints;
    }

    // Interior -> Interior
    const startCell = this.findNearestWalkableCell(fromX, fromZ, reachable);
    const goalCell = this.findNearestWalkableCell(toX, toZ, reachable);
    const gridCells = this.computeInteriorGridPath(startCell, goalCell, softBlockedCells);
    const waypoints: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < gridCells.length; i++) {
      const cell = gridCells[i];
      if (i === 0 && gridCells.length > 1 && Math.hypot(cell.gx - fromX, cell.gz - fromZ) < 0.55) {
        continue;
      }
      waypoints.push({ x: cell.gx, z: cell.gz });
    }
    if (waypoints.length === 0) {
      waypoints.push({ x: goalCell.gx, z: goalCell.gz });
    }
    if (goalCell.gx === Math.round(toX) && goalCell.gz === Math.round(toZ)) {
      waypoints[waypoints.length - 1] = { x: toX, z: toZ };
    }
    return waypoints;
  }

  private setCustomerGoal(
    c: CustomerEntity,
    goalX: number,
    goalZ: number,
    snapInteriorGoal = true,
    reachableSet?: Set<string>,
    reserveGoalCell = true,
  ): void {
    let finalX = goalX;
    let finalZ = goalZ;
    const reachable =
      snapInteriorGoal && goalZ <= INSIDE_Z_LIMIT
        ? (reachableSet ?? this.getReachableCellsFromDoor())
        : reachableSet;

    if (snapInteriorGoal && goalZ <= INSIDE_Z_LIMIT) {
      const gx = Math.round(goalX);
      const gz = Math.round(goalZ);
      const key = `${gx},${gz}`;
      if (!this.isWalkableNavCell(gx, gz) || (reachable && !reachable.has(key))) {
        const nearest = this.findNearestWalkableCell(goalX, goalZ, reachable);
        finalX = nearest.gx;
        finalZ = nearest.gz;
      }
      c.reservedCellKey = reserveGoalCell ? `${Math.round(finalX)},${Math.round(finalZ)}` : null;
    } else if (!reserveGoalCell || goalZ > INSIDE_Z_LIMIT) {
      c.reservedCellKey = null;
    }

    const softBlocked = this.getOccupiedCustomerCells(c.id);
    c.targetX = finalX;
    c.targetZ = finalZ;
    c.path = this.computeWorldPath(c.x, c.z, finalX, finalZ, reachable, softBlocked);
  }

  private resolveWalkableDisplaySpot(
    c: CustomerEntity,
    pid: ProductId,
    reachableSet?: Set<string>,
    extraAvoidKeys?: Set<string>,
  ): { x: number; z: number } | null {
    const base = getDisplaySpotForProduct(pid);
    const reachable = reachableSet ?? this.getReachableCellsFromDoor();

    // Construir lista ordenada de celdas frente a vitrina priorizando la del producto elegido
    const displayCandidates: Array<{ gx: number; gz: number; x: number; z: number }> = [
      { gx: Math.round(base.x), gz: Math.round(base.z), x: base.x, z: base.z },
      { gx: -3, gz: 2, x: -2.85, z: 2.08 },
      { gx: -2, gz: 2, x: -1.95, z: 2.08 },
      { gx: -1, gz: 2, x: -1.0, z: 2.08 },
      { gx: 0, gz: 2, x: 0.0, z: 2.08 },
      { gx: 1, gz: 2, x: 1.0, z: 2.08 },
      { gx: 2, gz: 2, x: 1.95, z: 2.08 },
    ];
    const primary = displayCandidates[0];
    const rest = displayCandidates
      .slice(1)
      .filter((item) => item.gx !== primary.gx || item.gz !== primary.gz)
      .sort((a, b) => Math.hypot(a.gx - base.x, a.gz - base.z) - Math.hypot(b.gx - base.x, b.gz - base.z));
    const orderedPreferred = [primary, ...rest];

    const free = this.findFreeCustomerCell(base.x, base.z, c.id, reachable, {
      allowDoorCell: false,
      allowRegisterCell: false,
      preferredCells: orderedPreferred,
      extraAvoidKeys,
    });
    if (!free) return null;

    // Micro-variación sutil dentro de la misma celda sin cruzar a celdas vecinas
    const microX = Math.max(free.gx - 0.16, Math.min(free.gx + 0.16, free.x + (Math.random() - 0.5) * 0.14));
    const microZ = Math.max(free.gz - 0.14, Math.min(free.gz + 0.14, free.z + (Math.random() - 0.5) * 0.12));
    return { x: microX, z: microZ };
  }

  private resolveWalkableQueueSpot(
    c: CustomerEntity,
    qIndex: number,
    reachableSet?: Set<string>,
    extraAvoidKeys?: Set<string>,
  ): { x: number; z: number } | null {
    const reachable = reachableSet ?? this.getReachableCellsFromDoor();

    // Rotar la preferencia empezando por el turno escalonado del cliente en la fila
    const startIdx = Math.max(0, Math.min(qIndex, STAGGERED_QUEUE_SLOTS.length - 1));
    const orderedSlots = [
      ...STAGGERED_QUEUE_SLOTS.slice(startIdx),
      ...STAGGERED_QUEUE_SLOTS.slice(0, startIdx),
    ];

    const free = this.findFreeCustomerCell(
      NAV_REGISTER_CELL.gx,
      NAV_REGISTER_CELL.gz + 1,
      c.id,
      reachable,
      {
        allowDoorCell: false,
        allowRegisterCell: false,
        preferredCells: orderedSlots,
        extraAvoidKeys,
      },
    );
    if (!free) return null;
    return { x: free.x, z: free.z };
  }

  private resolveWalkableSeat(reachableSet?: Set<string>): number {
    const reachable = reachableSet ?? this.getReachableCellsFromDoor();
    const occupied = this.getOccupiedCustomerCells();
    const maxSeats = this.getMaxSeats();
    for (let s = 0; s < maxSeats; s++) {
      if (this.occupiedSeats.has(s)) continue;
      const seat = BAKERY_LAYOUT.seats[s];
      const gx = Math.round(seat.x);
      const gz = Math.min(3, Math.round(seat.z));
      const key = `${gx},${gz}`;
      if (this.isWalkableNavCell(gx, gz) && reachable.has(key) && !occupied.has(key)) {
        return s;
      }
    }
    return -1;
  }

  /**
   * Reorganiza en orden FIFO a los clientes en fila para que cada uno tenga una casilla
   * escalonada exclusiva y avancen limpiamente al liberarse la caja.
   */
  private reassignQueueSlots(reachableSet?: Set<string>): void {
    const reachable = reachableSet ?? this.getReachableCellsFromDoor();
    const queuing = this.customers
      .filter((cust) => cust.state === 'queuing')
      .sort((a, b) => b.waitTimer - a.waitTimer);

    // Liberar reservas antiguas de la fila antes de reasignarlas en orden escalonado
    for (const q of queuing) {
      q.reservedCellKey = null;
    }

    for (let idx = 0; idx < queuing.length; idx++) {
      const q = queuing[idx];
      const slot = this.resolveWalkableQueueSpot(q, idx, reachable);
      if (slot) {
        const nextKey = `${Math.round(slot.x)},${Math.round(slot.z)}`;
        const curKey = `${Math.round(q.targetX)},${Math.round(q.targetZ)}`;
        q.reservedCellKey = nextKey;
        if (nextKey !== curKey || Math.hypot(slot.x - q.targetX, slot.z - q.targetZ) > 0.25) {
          this.setCustomerGoal(q, slot.x, slot.z, true, reachable, true);
        }
      }
    }
  }

  /**
   * Recalcula automáticamente las rutas de todos los clientes presentes en la panadería
   * cuando se coloca o reubica un mueble/adorno/máquina, desplazando limpiamente a cualquier
   * NPC que quedara sobre la nueva pieza hacia una celda libre exclusiva.
   */
  public recalculateAllCustomerRoutes(): void {
    const reachable = this.getReachableCellsFromDoor();

    // Limpiar reservas previas para reasignar sin colisiones en orden de prioridad
    for (const c of this.customers) {
      c.reservedCellKey = null;
      c.stuckTimer = 0;
    }

    const priorityRank = (state: CustomerEntity['state']): number => {
      switch (state) {
        case 'paying':
          return 0;
        case 'sitting':
          return 1;
        case 'queuing':
          return 2;
        case 'browsing':
          return 3;
        case 'entering':
          return 4;
        default:
          return 5;
      }
    };

    const ordered = [...this.customers].sort((a, b) => {
      const diff = priorityRank(a.state) - priorityRank(b.state);
      if (diff !== 0) return diff;
      return b.waitTimer - a.waitTimer;
    });

    let queueRank = 0;
    for (const c of ordered) {
      if (c.z <= INSIDE_Z_LIMIT) {
        const curGx = Math.round(c.x);
        const curGz = Math.round(c.z);
        const curKey = `${curGx},${curGz}`;
        if (!this.isWalkableNavCell(curGx, curGz) || !reachable.has(curKey)) {
          const safeFree =
            this.findFreeCustomerCell(c.x, c.z, c.id, reachable, { allowDoorCell: true }) ??
            this.findNearestWalkableCell(c.x, c.z, reachable);
          c.x = safeFree.gx;
          c.z = safeFree.gz;
        }
      }

      switch (c.state) {
        case 'entering': {
          if (c.z > 4.6) {
            const approach = this.pickSpacedExteriorSpot(c.id);
            this.setCustomerGoal(c, approach.x, approach.z, false, reachable, false);
          } else {
            const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable);
            if (spot) {
              this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
              c.state = 'browsing';
              c.actionTimer = 0.8 + Math.random() * 0.7;
            } else {
              this.sendCustomerOut(c, 'leaving_happy');
            }
          }
          break;
        }
        case 'browsing': {
          const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable);
          if (spot) {
            this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
          } else {
            this.sendCustomerOut(c, 'leaving_happy');
          }
          break;
        }
        case 'queuing': {
          const spot = this.resolveWalkableQueueSpot(c, queueRank++, reachable);
          if (spot) {
            this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
          } else {
            this.makeCustomerLeaveAngry(c, 'timeout');
          }
          break;
        }
        case 'paying': {
          this.setCustomerGoal(
            c,
            BAKERY_LAYOUT.registerPaySpot.x,
            BAKERY_LAYOUT.registerPaySpot.z,
            true,
            reachable,
            true,
          );
          break;
        }
        case 'sitting': {
          const seat = BAKERY_LAYOUT.seats[c.seatIndex];
          if (seat) {
            const sgx = Math.round(seat.x);
            const sgz = Math.min(3, Math.round(seat.z));
            if (this.isWalkableNavCell(sgx, sgz) && reachable.has(`${sgx},${sgz}`)) {
              this.setCustomerGoal(c, seat.x, seat.z, true, reachable, true);
            } else {
              this.occupiedSeats.delete(c.seatIndex);
              c.seatIndex = -1;
              this.sendCustomerOut(c, 'leaving_happy');
            }
          } else {
            this.sendCustomerOut(c, 'leaving_happy');
          }
          break;
        }
        case 'leaving_happy':
        case 'leaving_angry': {
          if (c.z < 5.2) {
            this.setCustomerGoal(
              c,
              BAKERY_LAYOUT.entranceDoor.x + (Math.random() - 0.5) * 0.6,
              BAKERY_LAYOUT.entranceOutside.z,
              false,
              reachable,
              false,
            );
          }
          break;
        }
      }
    }
  }

  public creditCoinPack(
    cashReward: number,
    bonusTickets: number,
    referenceCode: string,
  ): void {
    const safeCash = Math.max(0, Math.round(cashReward * 100) / 100);
    const safeTickets = Math.max(0, Math.floor(bonusTickets));
    if (safeCash <= 0 && safeTickets <= 0) return;

    this.money = Math.round((this.money + safeCash) * 100) / 100;
    this.goldenTickets += safeTickets;
    this.economy.goldenTicketsEarned += safeTickets;
    soundEngine.playGoldenTicket();
    this.setNotice('coin_pack_credited', {
      money: safeCash,
      tickets: safeTickets,
      ref: referenceCode,
    });
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'vip_ticket',
      x: 0,
      y: 2.6,
      z: 0,
      label: `+€${safeCash}`,
    });
  }

  private updateOvens(dt: number) {
    for (let i = this.activeBatches.length - 1; i >= 0; i--) {
      const batch = this.activeBatches[i];
      batch.elapsed += dt;
      if (batch.elapsed >= batch.duration) {
        const prod = this.products[batch.productId];
        const maxStock = this.getMaxStockPerProduct();
        const added = Math.min(batch.batchSize, maxStock - prod.stock);
        prod.stock += Math.max(0, added);
        this.economy.batchesBaked += 1;
        this.addXp(1);

        const ovenPos = BAKERY_LAYOUT.ovens[batch.ovenIndex] ?? BAKERY_LAYOUT.ovens[0];
        this.pendingEvents.push({
          id: uid('evt'),
          type: 'bake_done',
          x: ovenPos.x,
          y: 1.85,
          z: ovenPos.z + 0.4,
          amount: Math.max(1, added),
          label: `+${Math.max(1, added)} ${PRODUCTS_CATALOG[batch.productId].shortName}`,
          eventKey: 'bake_done',
          eventParams: { count: Math.max(1, added), productId: batch.productId },
        });

        soundEngine.playOvenDing();
        this.activeBatches.splice(i, 1);
      }
    }
  }

  private updateStaff(dt: number) {
    // Maestro Panadero: automatiza horneado y camina entre horno y vitrina
    if (this.upgrades.bakerAssistant > 0) {
      this.staff.bakerActive = true;
      const mixerFactor = this.ownedShopItems.has('machineDoughMixer') ? 0.92 : 1.0;
      const interval = Math.max(1.75, (3.8 - this.upgrades.bakerAssistant * 0.45) * mixerFactor);
      this.bakerAutoTimer += dt;

      if (this.bakerAutoTimer >= interval) {
        this.bakerAutoTimer = 0;
        const canAuto =
          this.upgrades.autoRestock > 0 || this.upgrades.bakerAssistant >= 1;
        if (canAuto && this.activeBatches.length < this.getMaxOvenSlots()) {
          // Buscar producto habilitado con menor ratio de stock
          const unlocked = Object.values(this.products).filter(
            (p) => p.unlocked && p.autoBakeEnabled && p.stock < this.getMaxStockPerProduct() - 1,
          );
          unlocked.sort((a, b) => a.stock - b.stock);
          if (unlocked.length > 0) {
            this.startBake(unlocked[0].id, true);
          }
        }
      }

      // Movimiento visual del panadero entre el horno y la parte trasera de la vitrina
      const hasBatches = this.activeBatches.length > 0;
      const dest = hasBatches ? BAKERY_LAYOUT.bakerHome : BAKERY_LAYOUT.bakerRestockSpot;
      this.staff.bakerTask = hasBatches ? 'baking' : 'restocking';

      const dx = dest.x - this.staff.bakerX;
      const dz = dest.z - this.staff.bakerZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.08) {
        const moveSpeed = (1.45 + this.upgrades.bakerAssistant * 0.14) * (this.ownedShopItems.has('machineDoughMixer') ? 1.08 : 1.0);
        const step = Math.min(dist, moveSpeed * dt);
        this.staff.bakerX += (dx / dist) * step;
        this.staff.bakerZ += (dz / dist) * step;
        this.staff.bakerRotY = Math.atan2(dx, dz);
        this.staff.bakerWalkPhase += dt * 9;
      } else {
        this.staff.bakerRotY = hasBatches ? Math.PI : 0;
      }
    }

    // Asistente PanBot en caja
    if (this.upgrades.cashierBot > 0) {
      this.staff.cashierActive = true;
      const isPaying = this.customers.some((c) => c.state === 'paying');
      this.staff.cashierWorking = isPaying;
      this.staff.cashierBobPhase += dt * (isPaying ? 8 : 2.5);
    }
  }

  private updateSpawning(dt: number) {
    if (!this.isOpen) return;

    this.spawnCooldown -= dt;
    const boostCap = this.activeBoosts.vipMagnet > 0 ? 3 : 0;
    const maxCustomers =
      6 + Math.floor(this.popularity / 14) + this.upgrades.cafeSeating + boostCap;
    if (this.spawnCooldown <= 0 && this.customers.length < maxCustomers) {
      const popFactor = 0.55 + (this.popularity / 100) * 1.15;
      const decorBoost =
        (this.unlockedRewards.has('decorFloralArch') ? 1.1 : 1.0) *
        (this.ownedShopItems.has('ornamentChalkEasel') ? 1.06 : 1.0);
      const magnetBoost = this.activeBoosts.vipMagnet > 0 ? 1.45 : 1.0;
      const baseInterval = 4.2 / (popFactor * decorBoost * magnetBoost);
      this.spawnCooldown = Math.max(0.95, baseInterval * (0.75 + Math.random() * 0.5));
      this.spawnCustomer();
    }
  }

  private spawnCustomer() {
    const unlockedIds = Object.values(this.products)
      .filter((p) => p.unlocked)
      .map((p) => p.id);

    const desired = unlockedIds[Math.floor(Math.random() * unlockedIds.length)];
    const side = Math.random() < 0.5 ? -1 : 1;
    const spawnX = side * (5.8 + Math.random() * 1.5);
    const spawnZ = 6.3 + Math.random() * 1.0;

    // Determinar si llega cliente normal, frecuente o crítico gastronómico (VIP)
    const monumentBonus =
      (this.unlockedRewards.has('decorGoldenMonument') ? 0.1 : 0) +
      (this.ownedShopItems.has('ornamentWallLanterns') ? 0.04 : 0);
    const magnetMult = this.activeBoosts.vipMagnet > 0 ? 1.9 : 1.0;
    const popScale = 0.7 + (this.popularity / 100) * 0.6;
    const criticChance = Math.min(0.26, (0.08 + monumentBonus * 0.6) * magnetMult * popScale);
    const frequentChance = Math.min(0.34, (0.16 + monumentBonus) * magnetMult);

    const roll = Math.random();
    const tier: CustomerTier =
      roll < criticChance
        ? 'critic'
        : roll < criticChance + frequentChance
          ? 'frequent'
          : 'regular';

    const patienceBonus =
      (this.upgrades.cafeSeating - 1) * 1.5 +
      (this.ownedShopItems.has('ornamentDeluxePlanters') ? 1.5 : 0);
    const coatColor =
      tier === 'critic'
        ? 0xc42b52
        : tier === 'frequent'
          ? 0xeea822
          : COAT_PALETTE[Math.floor(Math.random() * COAT_PALETTE.length)];

    const approachSpot = this.pickSpacedExteriorSpot();

    this.customers.push({
      id: uid('cust'),
      x: spawnX,
      z: spawnZ,
      targetX: approachSpot.x,
      targetZ: approachSpot.z,
      rotY: Math.atan2(approachSpot.x - spawnX, approachSpot.z - spawnZ),
      speed: (2.0 + Math.random() * 0.45) * 0.75,
      state: 'entering',
      mood: 'neutral',
      tier,
      desiredProduct: desired,
      carriedProduct: null,
      waitTimer: 0,
      maxPatience: (tier === 'critic' ? 16 : 18) + patienceBonus + Math.random() * 6,
      actionTimer: 0,
      actionDuration: 0,
      seatIndex: -1,
      coatColor,
      hairColor: HAIR_PALETTE[Math.floor(Math.random() * HAIR_PALETTE.length)],
      walkPhase: Math.random() * Math.PI * 2,
      reservedCellKey: null,
      stuckTimer: 0,
      doorWaitTimer: 0,
    });
  }

  private tryNudgeCustomerPosition(c: CustomerEntity, nx: number, nz: number): boolean {
    if (c.z <= INSIDE_Z_LIMIT) {
      if (nz > INSIDE_Z_LIMIT) return false;
      const gx = Math.round(nx);
      const gz = Math.round(nz);
      if (!this.isWalkableNavCell(gx, gz)) return false;
      const metrics = getBakeryExpansionMetrics(this.level);
      if (
        nx < metrics.minGx - 0.35 ||
        nx > metrics.maxGx + 0.35 ||
        nz < metrics.minGz - 0.35
      ) {
        return false;
      }
      c.x = nx;
      c.z = nz;
      return true;
    }

    // Exterior (acera): mantener fuera de la pared del local y dentro de la calle
    c.x = Math.max(-7.6, Math.min(7.6, nx));
    c.z = Math.max(4.15, Math.min(7.55, nz));
    return true;
  }

  /**
   * Resuelve cualquier colisión de casilla entre clientes estacionarios o esperando
   * para garantizar que jamás dos NPCs ocupen exactamente la misma celda.
   */
  private resolveDuplicateStationaryCells(reachable: Set<string>): void {
    const claimed = new Set<string>();
    const paying = this.customers.filter((c) => c.state === 'paying');
    const sitting = this.customers.filter((c) => c.state === 'sitting');
    const queuing = this.customers
      .filter((c) => c.state === 'queuing')
      .sort((a, b) => b.waitTimer - a.waitTimer);
    const browsing = this.customers
      .filter((c) => c.state === 'browsing')
      .sort((a, b) => a.actionTimer - b.actionTimer);

    for (const c of paying) {
      const key = `${NAV_REGISTER_CELL.gx},${NAV_REGISTER_CELL.gz}`;
      c.reservedCellKey = key;
      claimed.add(key);
    }

    for (const c of sitting) {
      const key = c.reservedCellKey ?? `${Math.round(c.targetX)},${Math.round(c.targetZ)}`;
      c.reservedCellKey = key;
      claimed.add(key);
    }

    for (let idx = 0; idx < queuing.length; idx++) {
      const c = queuing[idx];
      const targetKey = `${Math.round(c.targetX)},${Math.round(c.targetZ)}`;
      const isDoor = targetKey === `${NAV_DOOR_CELL.gx},${NAV_DOOR_CELL.gz}`;
      if (
        claimed.has(targetKey) ||
        isDoor ||
        !this.isWalkableNavCell(Math.round(c.targetX), Math.round(c.targetZ))
      ) {
        c.reservedCellKey = null;
        const slot = this.resolveWalkableQueueSpot(c, idx, reachable, claimed);
        if (slot) {
          this.setCustomerGoal(c, slot.x, slot.z, true, reachable, true);
          if (c.reservedCellKey) claimed.add(c.reservedCellKey);
        }
      } else {
        c.reservedCellKey = targetKey;
        claimed.add(targetKey);
      }
    }

    for (const c of browsing) {
      const targetKey = `${Math.round(c.targetX)},${Math.round(c.targetZ)}`;
      const isDoor = targetKey === `${NAV_DOOR_CELL.gx},${NAV_DOOR_CELL.gz}`;
      if (
        claimed.has(targetKey) ||
        isDoor ||
        !this.isWalkableNavCell(Math.round(c.targetX), Math.round(c.targetZ))
      ) {
        c.reservedCellKey = null;
        const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable, claimed);
        if (spot) {
          this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
          if (c.reservedCellKey) claimed.add(c.reservedCellKey);
        }
      } else {
        c.reservedCellKey = targetKey;
        claimed.add(targetKey);
      }
    }
  }

  /**
   * Mantiene espacio personal entre clientes para que nunca se fusionen visualmente
   * en el mismo punto ni atraviesen muebles al separarse.
   */
  private applyCustomerSeparation(dt: number): void {
    const count = this.customers.length;
    if (count < 2) return;

    const maxPush = Math.min(0.24, 1.9 * dt + 0.015);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < count; i++) {
        const a = this.customers[i];
        const aAnchored =
          (a.state === 'paying' && Math.hypot(a.targetX - a.x, a.targetZ - a.z) < 0.25) ||
          (a.state === 'sitting' && Math.hypot(a.targetX - a.x, a.targetZ - a.z) < 0.25);

        for (let j = i + 1; j < count; j++) {
          const b = this.customers[j];
          // No separar clientes separados por el muro exterior/interior
          if ((a.z <= INSIDE_Z_LIMIT) !== (b.z <= INSIDE_Z_LIMIT)) continue;

          const bAnchored =
            (b.state === 'paying' && Math.hypot(b.targetX - b.x, b.targetZ - b.z) < 0.25) ||
            (b.state === 'sitting' && Math.hypot(b.targetX - b.x, b.targetZ - b.z) < 0.25);

          let dx = b.x - a.x;
          let dz = b.z - a.z;
          let dist = Math.hypot(dx, dz);

          if (dist >= MIN_NPC_SEPARATION) continue;

          if (dist < 0.001) {
            const angle = ((i * 1.73 + j * 2.39) % (Math.PI * 2));
            dx = Math.cos(angle);
            dz = Math.sin(angle);
            dist = 1;
          }

          const ux = dx / dist;
          const uz = dz / dist;
          const overlap = MIN_NPC_SEPARATION - dist;
          const push = Math.min(overlap * 0.6, maxPush);

          if (aAnchored && bAnchored) continue;
          const wa = aAnchored ? 0 : bAnchored ? 1 : 0.5;
          const wb = bAnchored ? 0 : aAnchored ? 1 : 0.5;

          if (wa > 0) {
            this.tryNudgeCustomerPosition(a, a.x - ux * push * wa, a.z - uz * push * wa);
          }
          if (wb > 0) {
            this.tryNudgeCustomerPosition(b, b.x + ux * push * wb, b.z + uz * push * wb);
          }
        }
      }
    }
  }

  /**
   * Recuperación automática si un NPC lleva varios segundos sin avanzar hacia su destino:
   * busca una casilla libre cercana o lo guía limpiamente hacia la salida.
   */
  private recoverStuckCustomer(c: CustomerEntity, reachable: Set<string>): void {
    const stuckSecs = c.stuckTimer ?? 0;

    // Nivel 2 (failsafe): si siguió bloqueado 5s, liberar su reserva y sacarlo del local sin atascos
    if (stuckSecs >= STUCK_EXIT_SECONDS) {
      if (c.seatIndex >= 0) {
        this.occupiedSeats.delete(c.seatIndex);
        c.seatIndex = -1;
      }
      c.reservedCellKey = null;
      c.stuckTimer = 0;

      if (c.state === 'leaving_happy' || c.state === 'leaving_angry') {
        // Si estaba saliendo y seguía trabado adentro, desplazar suavemente al exterior
        if (c.z <= INSIDE_Z_LIMIT) {
          c.x = BAKERY_LAYOUT.entranceOutside.x + (Math.random() - 0.5) * 0.9;
          c.z = BAKERY_LAYOUT.entranceOutside.z;
        }
        this.setCustomerGoal(
          c,
          (Math.random() < 0.5 ? -1 : 1) * 7.2,
          6.6 + Math.random() * 0.8,
          false,
          reachable,
          false,
        );
        return;
      }

      if (c.state === 'paying') {
        // Completar la venta en lugar de congelar la caja para toda la fila
        this.completeSale(c);
        return;
      }

      if (c.carriedProduct) {
        this.makeCustomerLeaveAngry(c, 'timeout');
      } else {
        this.sendCustomerOut(c, 'leaving_happy');
      }
      return;
    }

    // Nivel 1 (~2.2s): reubicar objetivo a una casilla libre distinta y recalcular ruta A*
    const avoidCurrent = new Set<string>([
      `${Math.round(c.targetX)},${Math.round(c.targetZ)}`,
    ]);

    switch (c.state) {
      case 'entering': {
        if (c.z > 4.6) {
          const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable);
          if (spot && this.isDoorwayClearFor(c.id)) {
            this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
            c.state = 'browsing';
            c.actionTimer = 0.8 + Math.random() * 0.7;
          } else {
            const altOutside = this.pickSpacedExteriorSpot(c.id);
            this.setCustomerGoal(c, altOutside.x, altOutside.z, false, reachable, false);
          }
        } else {
          const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable, avoidCurrent);
          if (spot) {
            this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
            c.state = 'browsing';
            c.actionTimer = 0.8 + Math.random() * 0.7;
          } else {
            this.sendCustomerOut(c, 'leaving_happy');
          }
        }
        break;
      }
      case 'browsing': {
        c.reservedCellKey = null;
        const altSpot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable, avoidCurrent);
        if (altSpot) {
          this.setCustomerGoal(c, altSpot.x, altSpot.z, true, reachable, true);
        } else {
          this.evaluateDisplayAndPick(c);
        }
        break;
      }
      case 'queuing': {
        c.reservedCellKey = null;
        const altQueue = this.resolveWalkableQueueSpot(c, 0, reachable, avoidCurrent);
        if (altQueue) {
          this.setCustomerGoal(c, altQueue.x, altQueue.z, true, reachable, true);
        }
        break;
      }
      case 'paying': {
        // Recalcular camino limpio sin penalización de multitud hacia la caja
        c.path = this.computeWorldPath(
          c.x,
          c.z,
          BAKERY_LAYOUT.registerPaySpot.x,
          BAKERY_LAYOUT.registerPaySpot.z,
          reachable,
        );
        break;
      }
      case 'sitting': {
        if (c.seatIndex >= 0) {
          this.occupiedSeats.delete(c.seatIndex);
          c.seatIndex = -1;
        }
        c.reservedCellKey = null;
        c.stuckTimer = 0;
        this.sendCustomerOut(c, 'leaving_happy');
        break;
      }
      case 'leaving_happy':
      case 'leaving_angry': {
        c.reservedCellKey = null;
        if (c.z <= INSIDE_Z_LIMIT) {
          c.path = this.computeWorldPath(
            c.x,
            c.z,
            BAKERY_LAYOUT.entranceDoor.x + (Math.random() - 0.5) * 0.5,
            BAKERY_LAYOUT.entranceOutside.z,
            reachable,
          );
        } else {
          this.setCustomerGoal(
            c,
            (Math.random() < 0.5 ? -1 : 1) * 7.2,
            6.6 + Math.random() * 0.8,
            false,
            reachable,
            false,
          );
        }
        break;
      }
    }
  }

  private updateCustomers(dt: number) {
    const reachable = this.getReachableCellsFromDoor();

    // 1) Garantizar que ningún par de clientes estacionarios comparta la misma casilla
    this.resolveDuplicateStationaryCells(reachable);

    // 2) Promover al siguiente cliente de la fila (FIFO) si la caja está libre
    const someonePayingNow = this.customers.some((cust) => cust.state === 'paying');
    if (!someonePayingNow) {
      const nextInLine = this.customers
        .filter((cust) => cust.state === 'queuing')
        .sort((a, b) => b.waitTimer - a.waitTimer)[0];
      if (nextInLine) {
        nextInLine.state = 'paying';
        nextInLine.stuckTimer = 0;
        this.setCustomerGoal(
          nextInLine,
          BAKERY_LAYOUT.registerPaySpot.x,
          BAKERY_LAYOUT.registerPaySpot.z,
          true,
          reachable,
          true,
        );
        // Espera mínima garantizada de 1 segundo completo (ajustado a 1x/2x/3x) al llegar al mostrador
        const checkoutBase = 2.6;
        const botFactor = 1 + this.upgrades.cashierBot * 0.18;
        const payWait = Math.max(1.0, checkoutBase / botFactor);
        nextInLine.actionTimer = payWait;
        nextInLine.actionDuration = payWait;
        this.reassignQueueSlots(reachable);
      }
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const prevX = c.x;
      const prevZ = c.z;

      // Guardia de seguridad: si el NPC quedó en una celda interior bloqueada por muebles, reubicar en celda libre
      if (c.z <= INSIDE_Z_LIMIT && !this.isWalkableNavCell(Math.round(c.x), Math.round(c.z))) {
        const safe =
          this.findFreeCustomerCell(c.x, c.z, c.id, reachable, { allowDoorCell: true }) ??
          this.findNearestWalkableCell(c.x, c.z, reachable);
        c.x = safe.gx;
        c.z = safe.gz;
        c.path = this.computeWorldPath(
          c.x,
          c.z,
          c.targetX,
          c.targetZ,
          reachable,
          this.getOccupiedCustomerCells(c.id),
        );
      }

      // Seguir waypoints del pathfinding A* evitando muebles y rodeando otros NPCs
      let remainingStep = c.speed * dt;
      while (remainingStep > 0.0001) {
        const wp =
          c.path && c.path.length > 0 ? c.path[0] : { x: c.targetX, z: c.targetZ };
        const wdx = wp.x - c.x;
        const wdz = wp.z - c.z;
        const wDist = Math.hypot(wdx, wdz);

        if (wDist <= 0.08) {
          if (c.path && c.path.length > 1) {
            c.path.shift();
            continue;
          }
          break;
        }

        const step = Math.min(wDist, remainingStep);
        const nextX = c.x + (wdx / wDist) * step;
        const nextZ = c.z + (wdz / wDist) * step;

        // Evitar entrar en una casilla ocupada por otro cliente estacionario justo delante
        const nextGx = Math.round(nextX);
        const nextGz = Math.round(nextZ);
        const curGx = Math.round(c.x);
        const curGz = Math.round(c.z);
        const enteringNewCell = nextZ <= INSIDE_Z_LIMIT && (nextGx !== curGx || nextGz !== curGz);
        const isLeavingSelf = c.state === 'leaving_happy' || c.state === 'leaving_angry';
        const blockedByPeer =
          enteringNewCell &&
          !isLeavingSelf &&
          this.customers.some((other) => {
            if (other.id === c.id || other.z > INSIDE_Z_LIMIT) return false;
            if (other.state === 'leaving_happy' || other.state === 'leaving_angry') return false;
            if (Math.round(other.x) !== nextGx || Math.round(other.z) !== nextGz) return false;
            const otherStationary =
              Math.hypot(other.targetX - other.x, other.targetZ - other.z) < 0.35;
            const otherHigherPriority =
              other.state === 'paying' || other.state === 'sitting';
            return (
              (otherStationary || otherHigherPriority) &&
              Math.hypot(other.x - nextX, other.z - nextZ) < 0.56
            );
          });

        if (blockedByPeer) {
          // Detener el paso este frame para que separación y desbloqueo eviten encimarse
          break;
        }

        c.x = nextX;
        c.z = nextZ;
        c.rotY = Math.atan2(wdx, wdz);
        c.walkPhase += (step / Math.max(0.1, c.speed)) * 7.5;
        remainingStep -= step;

        if (wDist - step <= 0.08 && c.path && c.path.length > 1) {
          c.path.shift();
        } else {
          break;
        }
      }

      const hasPendingWaypoints = Boolean(c.path && c.path.length > 1);
      const dist = hasPendingWaypoints
        ? 999
        : Math.hypot(c.targetX - c.x, c.targetZ - c.z);

      // Detector de atascos en dos etapas: 2.2s busca casilla libre; 5.0s desbloquea hacia salida
      const movedThisTick = Math.hypot(c.x - prevX, c.z - prevZ);
      const wantsToMove = hasPendingWaypoints || dist > 0.24;
      if (wantsToMove && movedThisTick < c.speed * dt * 0.22) {
        const prevStuck = c.stuckTimer ?? 0;
        const nextStuck = prevStuck + dt;
        c.stuckTimer = nextStuck;
        if (
          (prevStuck < STUCK_RECOVER_SECONDS && nextStuck >= STUCK_RECOVER_SECONDS) ||
          nextStuck >= STUCK_EXIT_SECONDS
        ) {
          this.recoverStuckCustomer(c, reachable);
        }
      } else {
        c.stuckTimer = Math.max(0, (c.stuckTimer ?? 0) - dt * 2.5);
      }

      switch (c.state) {
        case 'entering': {
          if (dist <= 0.2) {
            if (c.z > 4.6) {
              // Esperar turno breve afuera si alguien está cruzando la puerta o el local está lleno
              const doorClear = this.isDoorwayClearFor(c.id);
              const spot = doorClear
                ? this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable)
                : null;
              if (doorClear && spot) {
                // Entrar directo hacia una casilla libre exclusiva frente a vitrina sin pararse en la puerta
                c.doorWaitTimer = 0;
                c.stuckTimer = 0;
                this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
                c.state = 'browsing';
                c.actionTimer = 0.8 + Math.random() * 0.7;
              } else {
                c.doorWaitTimer = (c.doorWaitTimer ?? 0) + dt;
                c.rotY = Math.PI; // Mirar hacia la panadería mientras espera afuera
                if (c.doorWaitTimer > 4.5) {
                  // Si la entrada o el local siguen llenos tras varios segundos, seguir paseando
                  c.doorWaitTimer = 0;
                  c.state = 'leaving_happy';
                  this.setCustomerGoal(
                    c,
                    (Math.random() < 0.5 ? -1 : 1) * 7.2,
                    6.6 + Math.random() * 0.8,
                    false,
                    reachable,
                    false,
                  );
                }
              }
            } else {
              // Ya dentro del local: asignar inmediatamente una casilla libre frente a vitrina
              const spot = this.resolveWalkableDisplaySpot(c, c.desiredProduct, reachable);
              if (spot) {
                this.setCustomerGoal(c, spot.x, spot.z, true, reachable, true);
                c.state = 'browsing';
                c.actionTimer = 0.8 + Math.random() * 0.7;
              } else {
                this.sendCustomerOut(c, 'leaving_happy');
              }
            }
          }
          break;
        }

        case 'browsing': {
          if (dist <= 0.22) {
            c.rotY = Math.PI; // Mirar hacia la vitrina (-Z)
            c.actionTimer -= dt;
            if (c.actionTimer <= 0) {
              this.evaluateDisplayAndPick(c);
            }
          }
          break;
        }

        case 'queuing': {
          c.waitTimer += dt;
          if (c.waitTimer > c.maxPatience * 0.6) c.mood = 'impatient';
          if (c.waitTimer > c.maxPatience) {
            this.makeCustomerLeaveAngry(c, 'timeout');
            break;
          }

          if (dist <= 0.22) {
            // Mirar hacia la caja mientras espera su turno escalonado
            c.rotY = Math.atan2(
              BAKERY_LAYOUT.registerPaySpot.x - c.x,
              BAKERY_LAYOUT.registerPaySpot.z - c.z,
            );
          }
          break;
        }

        case 'paying': {
          if (dist <= 0.22) {
            c.rotY = Math.PI; // Mirar al mostrador
            c.actionTimer -= dt;
            if (c.actionTimer <= 0) {
              this.completeSale(c);
            }
          }
          break;
        }

        case 'sitting': {
          if (dist <= 0.22) {
            const seat = BAKERY_LAYOUT.seats[c.seatIndex];
            if (seat) c.rotY = seat.rotY;
            c.actionTimer -= dt;
            if (c.actionTimer <= 0) {
              this.occupiedSeats.delete(c.seatIndex);
              c.seatIndex = -1;
              c.reservedCellKey = null;
              // Propina extra si hay mesas mejoradas, PanBot o adornos cálidos
              if (
                this.upgrades.cafeSeating >= 2 ||
                this.upgrades.cashierBot > 0 ||
                this.unlockedRewards.has('decorBrassLamp') ||
                this.ownedShopItems.has('ornamentBunting') ||
                this.ownedShopItems.has('ornamentWallLanterns')
              ) {
                const baseTip = 1.15 + (this.upgrades.cafeSeating - 1) * 0.35;
                const lampBonus = this.unlockedRewards.has('decorBrassLamp') ? 1.25 : 1.0;
                const ornamentTipBonus =
                  1 +
                  (this.ownedShopItems.has('ornamentBunting') ? 0.05 : 0) +
                  (this.ownedShopItems.has('ornamentWallLanterns') ? 0.08 : 0);
                const revMult = this.activeBoosts.doubleRevenue > 0 ? 2 : 1;
                const tip =
                  Math.round(baseTip * lampBonus * ornamentTipBonus * revMult * 100) / 100;
                this.money = Math.round((this.money + tip) * 100) / 100;
                this.economy.totalRevenue += tip;
                this.pendingEvents.push({
                  id: uid('evt'),
                  type: 'tip',
                  x: c.x,
                  y: 1.9,
                  z: c.z,
                  amount: tip,
                });
              }
              this.sendCustomerOut(c, 'leaving_happy');
            }
          }
          break;
        }

        case 'leaving_happy':
        case 'leaving_angry': {
          if (dist <= 0.28) {
            if (Math.abs(c.x) < 6.0) {
              // Ya cruzó la puerta hacia afuera: caminar por la acera para salir de escena
              this.setCustomerGoal(
                c,
                (Math.random() < 0.5 ? -1 : 1) * 7.2,
                6.6 + Math.random() * 0.8,
                false,
                reachable,
                false,
              );
            } else {
              // Despawn al llegar al extremo de la acera
              this.customers.splice(i, 1);
            }
          }
          break;
        }
      }
    }

    // 3) Aplicar separación suave de espacio personal para evitar cualquier superposición visual
    this.applyCustomerSeparation(dt);
  }

  private evaluateDisplayAndPick(c: CustomerEntity) {
    // 1. Intentar producto deseado, si no hay stock probar alternativa disponible
    let chosenId: ProductId | null = null;
    if (this.products[c.desiredProduct].stock > 0) {
      chosenId = c.desiredProduct;
    } else {
      const alternatives = Object.values(this.products).filter(
        (p) => p.unlocked && p.stock > 0,
      );
      if (alternatives.length > 0 && Math.random() < 0.72) {
        chosenId = alternatives[Math.floor(Math.random() * alternatives.length)].id;
      }
    }

    if (!chosenId) {
      this.makeCustomerLeaveAngry(c, 'no_stock');
      return;
    }

    // 2. Evaluar elasticidad de precio respecto al precio justo
    const prod = this.products[chosenId];
    const cfg = PRODUCTS_CATALOG[chosenId];
    const secretMult =
      (this.unlockedRewards.has('perkSecretRecipe') ? 1.2 : 1.0) *
      (this.ownedShopItems.has('toolArtisanMolds') ? 1.05 : 1.0);
    const ratio = prod.price / (cfg.fairPrice * secretMult);

    // Si el precio es > 1.35x del justo, probabilidad creciente de rechazar
    if (ratio > 1.35) {
      const rejectChance = Math.min(0.92, (ratio - 1.3) * 1.1);
      if (Math.random() < rejectChance) {
        this.makeCustomerLeaveAngry(c, 'too_expensive');
        return;
      }
    }

    // Recoger producto de vitrina y pasar a fila/caja con casilla escalonada exclusiva
    prod.stock -= 1;
    c.carriedProduct = chosenId;
    c.mood = ratio <= 1.0 ? 'happy' : 'neutral';
    c.reservedCellKey = null;
    c.stuckTimer = 0;

    const reachable = this.getReachableCellsFromDoor();
    const someonePaying = this.customers.some(
      (other) => other.id !== c.id && other.state === 'paying',
    );
    const anyoneQueuing = this.customers.some(
      (other) => other.id !== c.id && other.state === 'queuing',
    );

    if (!someonePaying && !anyoneQueuing) {
      c.state = 'paying';
      this.setCustomerGoal(
        c,
        BAKERY_LAYOUT.registerPaySpot.x,
        BAKERY_LAYOUT.registerPaySpot.z,
        true,
        reachable,
        true,
      );
      const checkoutBase = 2.6;
      const botFactor = 1 + this.upgrades.cashierBot * 0.18;
      const payWait = Math.max(1.0, checkoutBase / botFactor);
      c.actionTimer = payWait;
      c.actionDuration = payWait;
      return;
    }

    c.state = 'queuing';
    const queueCount = this.customers.filter(
      (other) => other.id !== c.id && other.state === 'queuing',
    ).length;
    const slot = this.resolveWalkableQueueSpot(c, queueCount, reachable);
    if (slot) {
      this.setCustomerGoal(c, slot.x, slot.z, true, reachable, true);
    } else {
      this.makeCustomerLeaveAngry(c, 'timeout');
    }
  }

  private completeSale(c: CustomerEntity) {
    const productId = c.carriedProduct ?? c.desiredProduct;
    const prod = this.products[productId];
    const cfg = PRODUCTS_CATALOG[productId];

    const revMult = this.activeBoosts.doubleRevenue > 0 ? 2 : 1;
    // Bono de calidad artesanal progresivo (+3% por nivel de mejora + objetos/máquinas)
    const upgradeInvestmentLevels =
      (this.upgrades.ovenSpeed - 1) +
      (this.upgrades.displayCapacity - 1) +
      this.upgrades.bakerAssistant +
      this.upgrades.cashierBot +
      this.upgrades.autoRestock +
      this.upgrades.tartaRecipe +
      (this.upgrades.cafeSeating - 1);
    const shopValueBonus =
      (this.ownedShopItems.has('toolPrecisionScale') ? 0.05 : 0) +
      (this.ownedShopItems.has('machineDoughSheeter') ? 0.07 : 0) +
      (this.ownedShopItems.has('machineCoolingRack') ? 0.04 : 0);
    const qualityMult = 1 + Math.min(0.45, upgradeInvestmentLevels * 0.03) + shopValueBonus;
    const vipPriceMult = c.tier === 'critic' ? 1.35 : c.tier === 'frequent' ? 1.18 : 1.0;
    const salePrice = Math.round(prod.price * qualityMult * vipPriceMult * revMult * 100) / 100;
    this.money = Math.round((this.money + salePrice) * 100) / 100;
    prod.totalSold += 1;
    this.economy.totalRevenue = Math.round((this.economy.totalRevenue + salePrice) * 100) / 100;
    this.economy.customersServed += 1;
    this.economy.currentHappyStreak = (this.economy.currentHappyStreak ?? 0) + 1;
    this.economy.bestHappyStreak = Math.max(
      this.economy.bestHappyStreak ?? 0,
      this.economy.currentHappyStreak,
    );

    // Ajuste de popularidad por buen precio y servicio rápido
    const priceFairness =
      prod.price <= cfg.fairPrice ? 1.4 : prod.price <= cfg.fairPrice * 1.2 ? 0.6 : -0.3;
    const tierPopBonus = c.tier === 'critic' ? 3.5 : c.tier === 'frequent' ? 1.5 : 0;
    this.popularity = Math.max(5, Math.min(100, this.popularity + priceFairness + tierPopBonus));

    soundEngine.playCashRegister();
    this.pendingEvents.push({
      id: uid('evt'),
      type: 'sale',
      x: BAKERY_LAYOUT.registerPaySpot.x,
      y: 2.0,
      z: BAKERY_LAYOUT.registerPaySpot.z - 0.5,
      amount: salePrice,
    });

    // Clientes VIP dejan una propina dorada generosa (los Tickets son exclusivos de anuncios y referidos)
    if (c.tier === 'frequent' || c.tier === 'critic') {
      const secretExtra = this.unlockedRewards.has('perkSecretRecipe') ? 1.3 : 1.0;
      const baseVipTip = c.tier === 'critic' ? 14 : 7;
      const vipTip = Math.round(baseVipTip * secretExtra * revMult * 100) / 100;
      this.money = Math.round((this.money + vipTip) * 100) / 100;
      this.economy.totalRevenue = Math.round((this.economy.totalRevenue + vipTip) * 100) / 100;
      this.economy.vipServed += 1;
      soundEngine.playGoldenTicket();
      this.pendingEvents.push({
        id: uid('evt'),
        type: 'tip',
        x: BAKERY_LAYOUT.registerPaySpot.x - 0.3,
        y: 2.55,
        z: BAKERY_LAYOUT.registerPaySpot.z - 0.3,
        amount: vipTip,
      });
      this.setNotice(c.tier === 'critic' ? 'vip_critic_bonus' : 'vip_frequent_bonus', {
        amount: vipTip.toFixed(0),
      });
    }

    // Ganancia de XP reducida un 50% adicional (regular 1.5, frecuente 2.5, crítico 4)
    const xpEarned = c.tier === 'critic' ? 4 : c.tier === 'frequent' ? 2.5 : 1.5;
    this.addXp(xpEarned);

    c.mood = 'happy';
    c.reservedCellKey = null;
    c.stuckTimer = 0;

    // 35% de probabilidad de sentarse en una mesa disponible y transitable a disfrutar su pan
    const freeSeat = this.resolveWalkableSeat();

    if (freeSeat !== -1 && Math.random() < 0.35) {
      this.occupiedSeats.add(freeSeat);
      c.seatIndex = freeSeat;
      c.state = 'sitting';
      c.actionTimer = 4.5 + Math.random() * 2.5;
      this.setCustomerGoal(
        c,
        BAKERY_LAYOUT.seats[freeSeat].x,
        BAKERY_LAYOUT.seats[freeSeat].z,
        true,
        undefined,
        true,
      );
    } else {
      this.sendCustomerOut(c, 'leaving_happy');
    }
  }

  private makeCustomerLeaveAngry(
    c: CustomerEntity,
    reason: 'no_stock' | 'too_expensive' | 'timeout',
  ) {
    // Devolver pan a vitrina si ya lo llevaba y se cansó en fila
    if (c.carriedProduct) {
      this.products[c.carriedProduct].stock = Math.min(
        this.getMaxStockPerProduct(),
        this.products[c.carriedProduct].stock + 1,
      );
      c.carriedProduct = null;
    }

    c.mood = 'angry';
    c.leaveReason = reason;
    this.economy.customersLost += 1;
    this.economy.currentHappyStreak = 0;
    this.popularity = Math.max(5, this.popularity - 2.2);

    const label =
      reason === 'no_stock'
        ? 'Sin stock'
        : reason === 'too_expensive'
          ? 'Muy caro'
          : 'Mucha espera';

    this.pendingEvents.push({
      id: uid('evt'),
      type: 'angry',
      x: c.x,
      y: 2.0,
      z: c.z,
      label,
      eventKey: reason,
    });

    soundEngine.playCustomerUnhappy();
    this.sendCustomerOut(c, 'leaving_angry');
  }

  private sendCustomerOut(
    c: CustomerEntity,
    state: 'leaving_happy' | 'leaving_angry',
  ) {
    const wasInQueue = c.state === 'queuing' || c.state === 'paying';
    c.state = state;
    c.reservedCellKey = null;
    c.stuckTimer = 0;
    this.setCustomerGoal(
      c,
      BAKERY_LAYOUT.entranceDoor.x + (Math.random() - 0.5) * 0.7,
      BAKERY_LAYOUT.entranceOutside.z,
      false,
      undefined,
      false,
    );
    if (wasInQueue) {
      this.reassignQueueSlots();
    }
  }

  // --- Misiones y Recompensas de Anuncios ---

  private getMetricValue(m: MissionItem): number {
    if (m.type === 'daily') {
      if (m.metric === 'breadSold') {
        return Math.max(0, this.economy.customersServed - this.dailyBaseStats.breadSold);
      }
      if (m.metric === 'batchesBaked') {
        return Math.max(0, this.economy.batchesBaked - this.dailyBaseStats.batchesBaked);
      }
      if (m.metric === 'flourBought') {
        return Math.max(0, this.economy.flourPacksBought - this.dailyBaseStats.flourBought);
      }
      if (m.metric === 'vipServed') {
        return Math.max(0, this.economy.vipServed - this.dailyBaseStats.vipServed);
      }
    }

    switch (m.metric) {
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
        return this.products.baguette.totalSold;
      case 'croissantsSold':
        return this.products.croissant.totalSold;
      case 'hogazasSold':
        return this.products.hogaza.totalSold;
      case 'shopItemsBought':
        return this.ownedShopItems.size;
      case 'ornamentsBought':
        return SHOP_ITEMS_CATALOG.filter(
          (item) => item.category === 'ornament' && this.ownedShopItems.has(item.id),
        ).length;
      case 'machinesBought':
        return SHOP_ITEMS_CATALOG.filter(
          (item) => item.category === 'machine' && this.ownedShopItems.has(item.id),
        ).length;
      case 'happyStreak':
        return this.economy.bestHappyStreak ?? 0;
    }
  }

  private getSyncedMissions(): MissionItem[] {
    const all = [...this.dailyMissions, ...this.storyMissions, ...this.sideMissions];
    return all.map((m) => ({
      ...m,
      progress: m.claimed ? m.target : Math.min(m.target, this.getMetricValue(m)),
    }));
  }

  public claimMission(missionId: string): boolean {
    const targetMission = [
      ...this.dailyMissions,
      ...this.storyMissions,
      ...this.sideMissions,
    ].find((m) => m.id === missionId);
    if (!targetMission || targetMission.claimed) return false;

    const currentProgress = this.getMetricValue(targetMission);
    if (currentProgress < targetMission.target) return false;

    targetMission.claimed = true;
    targetMission.progress = targetMission.target;

    if (targetMission.rewardMoney > 0) {
      this.money = Math.round((this.money + targetMission.rewardMoney) * 100) / 100;
    }
    if (targetMission.rewardTickets > 0) {
      this.goldenTickets += targetMission.rewardTickets;
      this.economy.goldenTicketsEarned += targetMission.rewardTickets;
    }
    if (targetMission.rewardXp > 0) {
      this.addXp(targetMission.rewardXp);
    }

    soundEngine.playGoldenTicket();
    this.setNotice('mission_claimed');
    return true;
  }

  private getAchievementMetricValue(
    a: Omit<AchievementItem, 'progress' | 'claimed'>,
  ): number {
    switch (a.metric) {
      case 'breadSold':
        return this.economy.customersServed;
      case 'levelReached':
        return this.level;
      case 'upgradesBought':
        return this.economy.upgradesBought;
      case 'vipServed':
        return this.economy.vipServed;
      case 'revenueEarned':
        return Math.floor(this.economy.totalRevenue);
    }
  }

  private getSyncedAchievements(): AchievementItem[] {
    return ACHIEVEMENTS_CATALOG.map((tpl) => {
      const claimed = this.claimedAchievements.has(tpl.id);
      return {
        ...tpl,
        claimed,
        progress: claimed
          ? tpl.target
          : Math.min(tpl.target, this.getAchievementMetricValue(tpl)),
      };
    });
  }

  public claimAchievement(achievementId: string): boolean {
    const tpl = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
    if (!tpl || this.claimedAchievements.has(achievementId)) return false;

    const currentProgress = this.getAchievementMetricValue(tpl);
    if (currentProgress < tpl.target) return false;

    this.claimedAchievements.add(achievementId);

    if (tpl.rewardMoney > 0) {
      this.money = Math.round((this.money + tpl.rewardMoney) * 100) / 100;
    }
    if (tpl.rewardTickets > 0) {
      this.goldenTickets += tpl.rewardTickets;
      this.economy.goldenTicketsEarned += tpl.rewardTickets;
    }
    if (tpl.rewardXp > 0) {
      this.addXp(tpl.rewardXp);
    }

    soundEngine.playGoldenTicket();
    this.setNotice('achievement_claimed', { achievementId });
    return true;
  }

  public grantAdReward(
    type: AdRewardType,
    grantedTickets?: number,
  ): { ticketsGranted: number } {
    // Cada anuncio recompensado completado otorga únicamente los Tickets configurados
    // tras aplicar el factor de reparto del 50% (3 a 5 Tickets).
    const { min, max } = getNetAdTicketsRange();
    const tickets =
      typeof grantedTickets === 'number' && Number.isFinite(grantedTickets)
        ? Math.max(min, Math.min(max, Math.round(grantedTickets)))
        : rollNetAdTicketsReward();
    this.goldenTickets += tickets;
    this.economy.goldenTicketsEarned += tickets;

    if (type === 'double_revenue') {
      const seconds = getNetAdDoubleRevenueSeconds();
      this.activeBoosts.doubleRevenue += seconds;
      soundEngine.playUpgrade();
      this.setNotice('ad_double_rev', { seconds, tickets });
      return { ticketsGranted: tickets };
    } else if (type === 'free_tickets') {
      soundEngine.playGoldenTicket();
      this.setNotice('ad_free_tickets', { tickets });
      return { ticketsGranted: tickets };
    } else if (type === 'offline_double') {
      soundEngine.playGoldenTicket();
      return { ticketsGranted: tickets };
    }
    return { ticketsGranted: tickets };
  }

  public deductTicketsForPayout(tickets: number): boolean {
    const safeTickets = Math.floor(Number(tickets));
    if (
      !Number.isFinite(safeTickets) ||
      safeTickets < REWARD_ECONOMY_CONFIG.MIN_PAYPAL_WITHDRAWAL_TICKETS ||
      safeTickets > this.goldenTickets
    ) {
      return false;
    }
    this.goldenTickets -= safeTickets;
    soundEngine.playGoldenTicket();
    this.setNotice('paypal_payout_submitted', { tickets: safeTickets });
    return true;
  }

  public creditReferralTickets(count: number): void {
    const whole = Math.floor(count);
    if (whole <= 0) return;
    this.goldenTickets += whole;
    this.economy.goldenTicketsEarned += whole;
    soundEngine.playGoldenTicket();
    this.setNotice('referral_tickets_credited', { tickets: whole });
  }

  public claimOfflineEarnings(amount: number, doubled: boolean): number {
    const multiplier = doubled ? getNetOfflineAdMultiplier() : 1;
    const finalAmount = Math.round(amount * multiplier * 100) / 100;
    this.money = Math.round((this.money + finalAmount) * 100) / 100;
    this.economy.totalRevenue = Math.round((this.economy.totalRevenue + finalAmount) * 100) / 100;
    soundEngine.playCashRegister();
    this.setNotice(doubled ? 'offline_doubled' : 'offline_claimed', {
      amount: finalAmount.toFixed(2),
    });
    return finalAmount;
  }

  public claimDailyStreakReward(day: number, money: number, tickets: number): void {
    this.money = Math.round((this.money + money) * 100) / 100;
    this.goldenTickets += tickets;
    this.economy.goldenTicketsEarned += tickets;
    soundEngine.playGoldenTicket();
    this.setNotice('daily_streak_claimed', {
      day,
      money,
      tickets,
    });
  }

  // --- Persistencia (localStorage) ---

  public exportSaveState(): BakerySaveData {
    return {
      version: 1,
      lastSavedAt: Date.now(),
      isOpen: this.isOpen,
      money: this.money,
      goldenTickets: this.goldenTickets,
      level: this.level,
      xp: this.xp,
      flourKg: this.flourKg,
      maxFlourKg: this.maxFlourKg,
      popularity: this.popularity,
      upgrades: { ...this.upgrades },
      unlockedRewards: Array.from(this.unlockedRewards),
      ownedShopItems: Array.from(this.ownedShopItems),
      placedItems: { ...this.placedItems },
      activeBoosts: { ...this.activeBoosts },
      products: this.cloneProducts(),
      economy: { ...this.economy },
      storyMissions: this.getSyncedMissions().filter((m) => m.type === 'story'),
      dailyMissions: this.getSyncedMissions().filter((m) => m.type === 'daily'),
      sideMissions: this.getSyncedMissions().filter((m) => m.type === 'side'),
      claimedAchievements: Array.from(this.claimedAchievements),
      currentCountryCode: this.currentCountryCode,
      visitedCountries: [...this.visitedCountries],
      conqueredCountries: [...this.conqueredCountries],
      dailyBaseStats: { ...this.dailyBaseStats },
    };
  }

  public importSaveState(data: BakerySaveData): void {
    this.isOpen = Boolean(data.isOpen);
    this.money = Math.max(0, Number(data.money) || 0);
    this.goldenTickets = Math.max(0, Math.floor(Number(data.goldenTickets) || 0));
    this.level = Math.max(1, Math.floor(Number(data.level) || 1));
    this.xp = Math.max(0, Math.floor(Number(data.xp) || 0));
    this.flourKg = Math.max(0, Number(data.flourKg) || 0);
    this.maxFlourKg = Math.max(80, Number(data.maxFlourKg) || 80);
    this.popularity = Math.max(5, Math.min(100, Number(data.popularity) || 56));

    if (data.upgrades) {
      this.upgrades = { ...this.upgrades, ...data.upgrades };
    }
    this.staff.bakerActive = this.upgrades.bakerAssistant > 0;
    this.staff.cashierActive = this.upgrades.cashierBot > 0;

    this.unlockedRewards = new Set(data.unlockedRewards ?? []);
    this.ownedShopItems = new Set(data.ownedShopItems ?? []);
    this.placedItems = {};
    const metrics = getBakeryExpansionMetrics(this.level);
    if (data.placedItems && typeof data.placedItems === 'object') {
      for (const id of this.ownedShopItems) {
        const raw = data.placedItems[id];
        if (
          raw &&
          Number.isFinite(raw.gx) &&
          Number.isFinite(raw.gz)
        ) {
          const gx = Math.max(metrics.minGx, Math.min(metrics.maxGx, Math.round(raw.gx)));
          const gz = Math.max(metrics.minGz, Math.min(metrics.maxGz, Math.round(raw.gz)));
          const rotSteps = ((Math.round(Number(raw.rotSteps) || 0) % 4) + 4) % 4;
          if (this.canPlaceItemAt(gx, gz, id)) {
            this.placedItems[id] = { gx, gz, rotSteps };
          }
        }
      }
    }
    // Retrocompatibilidad: asignar celdas libres sin bloquear pasillo a objetos comprados sin coordenadas válidas
    for (const id of this.ownedShopItems) {
      if (!this.placedItems[id]) {
        this.placedItems[id] = this.findFreeGridCell(DEFAULT_SHOP_ITEM_PLACEMENTS[id], id);
      }
    }
    this.placementVersion += 1;
    this.recalculateAllCustomerRoutes();
    if (data.activeBoosts) {
      this.activeBoosts = {
        doubleRevenue: Math.max(0, data.activeBoosts.doubleRevenue || 0),
        turboOven: Math.max(0, data.activeBoosts.turboOven || 0),
        vipMagnet: Math.max(0, data.activeBoosts.vipMagnet || 0),
      };
    }

    if (data.products) {
      (Object.keys(PRODUCTS_CATALOG) as ProductId[]).forEach((pid) => {
        if (data.products[pid]) {
          this.products[pid] = {
            ...this.products[pid],
            ...data.products[pid],
          };
        }
        const cfg = PRODUCTS_CATALOG[pid];
        if (cfg.unlockLevel && cfg.unlockLevel <= this.level && pid !== 'tarta') {
          this.products[pid].unlocked = true;
        }
      });
      if (this.upgrades.tartaRecipe > 0) {
        this.products.tarta.unlocked = true;
      }
    }

    if (data.economy) {
      this.economy = {
        ...this.economy,
        ...data.economy,
        currentHappyStreak: Number(data.economy.currentHappyStreak) || 0,
        bestHappyStreak: Number(data.economy.bestHappyStreak) || 0,
      };
    }

    if (Array.isArray(data.storyMissions) && data.storyMissions.length > 0) {
      const savedMap = new Map(data.storyMissions.map((m) => [m.id, m]));
      this.storyMissions = STORY_MISSIONS_TEMPLATES.map((tpl) => {
        const prev = savedMap.get(tpl.id);
        return {
          ...tpl,
          progress: prev ? prev.progress : 0,
          claimed: prev ? Boolean(prev.claimed) : false,
        };
      });
    }

    if (Array.isArray(data.sideMissions) && data.sideMissions.length > 0) {
      const savedSideMap = new Map(data.sideMissions.map((m) => [m.id, m]));
      this.sideMissions = SIDE_MISSIONS_TEMPLATES.map((tpl) => {
        const prev = savedSideMap.get(tpl.id);
        return {
          ...tpl,
          progress: prev ? prev.progress : 0,
          claimed: prev ? Boolean(prev.claimed) : false,
        };
      });
    }

    if (Array.isArray(data.dailyMissions) && data.dailyMissions.length > 0) {
      this.dailyMissions = data.dailyMissions.map((m) => ({ ...m }));
    }

    if (data.dailyBaseStats) {
      this.dailyBaseStats = { ...this.dailyBaseStats, ...data.dailyBaseStats };
    }

    this.claimedAchievements = new Set(data.claimedAchievements ?? []);
    const loadedCountry = getWorldCityByCode(
      typeof data.currentCountryCode === 'string'
        ? data.currentCountryCode
        : STARTING_COUNTRY_CODE,
    ).code;
    this.currentCountryCode = loadedCountry;

    const loadedVisited = Array.isArray(data.visitedCountries)
      ? Array.from(new Set(data.visitedCountries.map((c) => getWorldCityByCode(c).code)))
      : [loadedCountry];
    if (!loadedVisited.includes(loadedCountry)) {
      loadedVisited.push(loadedCountry);
    }
    this.visitedCountries = loadedVisited;

    this.conqueredCountries = Array.isArray(data.conqueredCountries)
      ? Array.from(new Set(data.conqueredCountries.map((c) => getWorldCityByCode(c).code)))
      : [];

    // Retrocompatibilidad: desbloquear recetas de países ya conquistados o visitados tras mudarse
    const unlockedByWorld = new Set<string>(this.conqueredCountries);
    this.visitedCountries.forEach((code) => {
      if (code !== STARTING_COUNTRY_CODE || this.conqueredCountries.includes(STARTING_COUNTRY_CODE)) {
        unlockedByWorld.add(code);
      }
    });
    unlockedByWorld.forEach((code) => {
      const rid = getCountryRecipeId(code);
      if (this.products[rid]) {
        this.products[rid].unlocked = true;
      }
    });

    this.duelReady = this.xp >= this.getXpToNextLevel(this.level);

    this.setNotice('save_loaded');
  }

  // --- Snapshot ligero para el HUD de React ---

  public getSnapshot(): BakerySnapshot {
    const missions = this.getSyncedMissions();
    const claimableMissionCount = missions.filter(
      (m) => !m.claimed && m.progress >= m.target,
    ).length;
    const achievements = this.getSyncedAchievements();
    const claimableAchievementCount = achievements.filter(
      (a) => !a.claimed && a.progress >= a.target,
    ).length;

    return {
      isOpen: this.isOpen,
      speed: this.speed,
      money: this.money,
      goldenTickets: this.goldenTickets,
      level: this.level,
      xp: this.xp,
      xpToNext: this.getXpToNextLevel(this.level),
      duelReady: this.duelReady,
      duelTriggerNonce: this.duelTriggerNonce,
      cityChallenge: buildCityChallengeForWorld(this.level, this.currentCountryCode),
      currentCountryCode: this.currentCountryCode,
      visitedCountries: [...this.visitedCountries],
      conqueredCountries: [...this.conqueredCountries],
      flourKg: this.flourKg,
      maxFlourKg: this.maxFlourKg,
      popularity: Math.round(this.popularity),
      ovenLevel: this.upgrades.ovenSpeed,
      maxOvenSlots: this.getMaxOvenSlots(),
      displayLevel: this.upgrades.displayCapacity,
      maxStockPerProduct: this.getMaxStockPerProduct(),
      upgrades: { ...this.upgrades },
      unlockedRewards: Array.from(this.unlockedRewards),
      ownedShopItems: Array.from(this.ownedShopItems),
      placedItems: { ...this.placedItems },
      activeBoosts: { ...this.activeBoosts },
      missions,
      claimableMissionCount,
      achievements,
      claimableAchievementCount,
      products: this.cloneProducts(),
      activeBatches: this.activeBatches.map((b) => ({ ...b })),
      economy: { ...this.economy },
      customerCount: this.customers.length,
      queueLength: this.customers.filter(
        (c) => c.state === 'queuing' || c.state === 'paying',
      ).length,
      lastNotice: this.lastNotice,
      lastNoticeSpec: this.lastNoticeSpec,
    };
  }
}

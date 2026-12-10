/**
 * @file ManagementDock.tsx
 * @description Panel inferior compacto, desplazable y colapsable de gestión
 * (Hornear y Stock, Mejoras y Automatización, Finanzas).
 * Cuando está minimizado muestra un botón flotante en la esquina inferior derecha
 * para despejar por completo la vista 3D.
 */

import React, { useEffect, useState } from 'react';
import {
  Archive,
  BadgePlus,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Clapperboard,
  Coffee,
  Droplets,
  Expand,
  Film,
  Flame,
  FlaskConical,
  Handshake,
  Layers,
  Lock,
  MapPin,
  Maximize2,
  Minus,
  Paintbrush,
  Plus,
  Ribbon,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy,
  Tv,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { formatCompactCurrency, formatCompactNumber } from '../utils/inventorySafe';
import { runWithTapGuard } from '../utils/tapGuard';
import {
  ArtisanOvenIcon,
  ArtisanStarIcon,
  BakeryCoinIcon,
  CashierBellIcon,
  ChefToqueIcon,
  CityGlobeIcon,
  FlourSackIcon,
  GoldenCrumbIcon,
} from './BakeryIcons';
import { getWorldCityByCode } from '../data/worldCities';
import {
  BAKER_UNIFORM_STYLES,
  BakerUniformStyleId,
  getBakerSecondsPerBread,
  getBakerTrayExtraBreads,
  getBaristaBrewSeconds,
  getCashierServeSeconds,
  getPrincipalSkillPointsInfo,
  getPrincipalSkillUpgradeCost,
  MAX_PRINCIPAL_SKILL_LEVEL,
  PrincipalBakerId,
} from '../data/expansionV11';
import {
  ShopItemIllustration,
  StaffRoleIllustration,
  UpgradeIllustration,
} from './CatalogIllustrations';
import { buildStoredObjectGroups } from './GoldenShopModal';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatNoticeSpec,
  getAchievementText,
  getMovableObjectName,
  getProductText,
  getShopItemText,
  getUpgradeText,
  STATION_TRANSLATIONS,
} from '../i18n/translations';
import {
  AdRewardType,
  BakeryFloorZoneId,
  BakerySnapshot,
  CORE_PRODUCT_IDS,
  COUNTRY_RECIPE_IDS,
  DockTab,
  EquipmentStationKey,
  FLOOR_ZONES_CATALOG,
  FLOUR_PACK_COST,
  FLOUR_PACK_KG,
  getHelperSkillUpgradeCost,
  getMovableItemStatPoints,
  getOvenBatchStage,
  getPricingTierFromRatio,
  getStationStarRecipeForProduct,
  hasOwnedShopBaseItem,
  isLeagueRecipeId,
  isProductEligibleForOrders,
  isProductInSeason,
  LEAGUE_PRODUCT_IDS,
  MAX_HELPER_SKILL_LEVEL,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  PricingTier,
  EXPANSION_STAGES,
  getBakeryExpansionMetrics,
  MAX_EXPANSION_LEVEL,
  ProductId,
  PRODUCTS_CATALOG,
  PROMOTER_SKINS_CATALOG,
  PromoterSkinId,
  SecurityUpgradeId,
  SPECIALTY_PRODUCT_IDS,
  STAFF_HIRE_COSTS,
  STAFF_SECURITY_UNLOCK_LEVEL,
  StaffRole,
  STATION_STAR_RECIPES,
  StationId,
  UpgradeId,
  UPGRADES_CATALOG,
} from '../types/bakery';

interface ManagementDockProps {
  snapshot: BakerySnapshot;
  hudScale?: number;
  collapsed: boolean;
  activeTab: DockTab;
  highlightedStation: StationId | null;
  onToggleCollapse: () => void;
  onChangeTab: (tab: DockTab) => void;
  onBuyFlour: () => void;
  onStartBake: (productId: ProductId) => void;
  onStartBatchBake?: (productId: ProductId, batchCount?: number) => void;
  onAdjustPrice: (productId: ProductId, delta: number) => void;
  onSetPricingTier?: (productId: ProductId, tier: PricingTier) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onClaimAchievement: (achievementId: string) => void;
  onWatchAd: (adType: AdRewardType) => void;
  onOpenCoinShop: () => void;
  onOpenDesign: () => void;
  onBuyExpansion?: () => void;
  getNextUpgradeCost: (upgradeId: UpgradeId) => number | null;
  operatingCostPerCycle: number;
  onHireStaff: (role: StaffRole) => void;
  onTrainStaff: (staffId: string) => void;
  onUpgradeStaffSkill?: (staffId: string, skill: 'speed' | 'capacity') => void;
  onUnlockFloorZone?: (zoneId: BakeryFloorZoneId) => void;
  onCollectAllCashPiles?: () => void;
  onFireStaff: (staffId: string) => void;
  onBuySecurityUpgrade: (upgradeId: SecurityUpgradeId) => void;
  onResearchRecipe: (productId: ProductId) => void;
  onUpgradePrincipalBaker?: (
    bakerId: PrincipalBakerId,
    skill: 'speedLevel' | 'carryLevel' | 'charismaLevel',
  ) => void;
  onSetPrincipalBakerUniform?: (bakerId: PrincipalBakerId, style: BakerUniformStyleId) => void;
  onInspectEmployee?: (employeeId: PrincipalBakerId) => void;
  onCleanBakery?: () => void;
  onPullOvenBatch?: (target?: number | string) => void;
  onSelectOrBuyPromoterSkin?: (skinId: PromoterSkinId) => void;
  onPlaceStoredItem?: (objectId: MovableObjectId) => void;
  onOpenStorageShop?: () => void;
  onBoostStaffMorale?: () => void;
  onToggleExtendedShift?: () => void;
  onAcceptLocalContract?: (offerId: string) => void;
  onDeliverLocalContract?: () => void;
  onCancelLocalContract?: () => void;
  onMaintainEquipment?: (station: EquipmentStationKey) => void;
  onMaintainAllEquipment?: () => void;
  onOpenDailySpecialBoard?: () => void;
  onOpenLeague?: () => void;
}

export const ManagementDock: React.FC<ManagementDockProps> = ({
  snapshot,
  hudScale = 1,
  collapsed,
  activeTab,
  highlightedStation,
  onToggleCollapse,
  onChangeTab,
  onBuyFlour,
  onStartBake,
  onStartBatchBake,
  onAdjustPrice,
  onSetPricingTier,
  onBuyUpgrade,
  onClaimAchievement,
  onWatchAd,
  onOpenCoinShop,
  onOpenDesign,
  onBuyExpansion,
  getNextUpgradeCost,
  operatingCostPerCycle,
  onHireStaff,
  onTrainStaff,
  onUpgradeStaffSkill,
  onUnlockFloorZone,
  onCollectAllCashPiles,
  onFireStaff,
  onBuySecurityUpgrade,
  onResearchRecipe,
  onUpgradePrincipalBaker,
  onSetPrincipalBakerUniform,
  onInspectEmployee,
  onCleanBakery,
  onPullOvenBatch,
  onSelectOrBuyPromoterSkin,
  onPlaceStoredItem,
  onOpenStorageShop,
  onBoostStaffMorale,
  onToggleExtendedShift,
  onAcceptLocalContract,
  onDeliverLocalContract,
  onCancelLocalContract,
  onMaintainEquipment,
  onMaintainAllEquipment,
  onOpenDailySpecialBoard,
  onOpenLeague,
}) => {
  const { lang, text } = useLanguage();
  const t = text.dock;
  const c = text.common;
  const lvShort = text.topBar.lvShort;

  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [activeTab]);

  const totalCosts = snapshot.economy.totalIngredientCost + snapshot.economy.totalOperatingCost;
  const netProfit = snapshot.economy.totalRevenue - totalCosts;

  // Cuando está oculto, BottomBarHUD muestra el botón "Gestionar panadería"
  if (collapsed) {
    return null;
  }

  const boostLabels: string[] = [];
  if (snapshot.activeBoosts.doubleRevenue > 0) {
    boostLabels.push(`2× $ (${Math.ceil(snapshot.activeBoosts.doubleRevenue)}s)`);
  }
  if (snapshot.activeBoosts.turboOven > 0) {
    boostLabels.push(`${t.boost2xOven} (${Math.ceil(snapshot.activeBoosts.turboOven)}s)`);
  }
  if (snapshot.activeBoosts.vipMagnet > 0) {
    boostLabels.push(`VIP+ (${Math.ceil(snapshot.activeBoosts.vipMagnet)}s)`);
  }

  const stationLabel = highlightedStation ? STATION_TRANSLATIONS[lang][highlightedStation] : null;
  const noticeText =
    formatNoticeSpec(snapshot.lastNoticeSpec, lang) ??
    snapshot.lastNotice ??
    `${c.day} ${snapshot.economy.dayNumber}`;

  const rawBakeProductIds: ProductId[] = [
    ...LEAGUE_PRODUCT_IDS.filter((lid) =>
      isProductEligibleForOrders(
        lid,
        snapshot.level,
        snapshot.products[lid],
        snapshot.ownedShopItems,
        snapshot.currentCountryCode,
      ),
    ),
    ...COUNTRY_RECIPE_IDS.filter((rid) =>
      isProductEligibleForOrders(
        rid,
        snapshot.level,
        snapshot.products[rid],
        snapshot.ownedShopItems,
        snapshot.currentCountryCode,
      ),
    ),
    ...SPECIALTY_PRODUCT_IDS.filter((sid) =>
      isProductEligibleForOrders(
        sid,
        snapshot.level,
        snapshot.products[sid],
        snapshot.ownedShopItems,
        snapshot.currentCountryCode,
      ),
    ),
    ...CORE_PRODUCT_IDS,
  ];
  const featuredId = snapshot.dailyFeaturedProductId;
  const bakeProductIds =
    featuredId &&
    isProductEligibleForOrders(
      featuredId,
      snapshot.level,
      snapshot.products[featuredId],
      snapshot.ownedShopItems,
      snapshot.currentCountryCode,
    )
      ? [featuredId, ...rawBakeProductIds.filter((id) => id !== featuredId)]
      : rawBakeProductIds;
  const ITEMS_PER_PAGE = 4;
  const activeCount =
    activeTab === 'bake'
      ? bakeProductIds.length
      : activeTab === 'upgrades'
        ? UPGRADES_CATALOG.length
        : activeTab === 'achievements'
          ? snapshot.achievements.length
          : 0;
  const totalPages = Math.max(1, Math.ceil(activeCount / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = safePage * ITEMS_PER_PAGE;

  const dockScaleStyle: React.CSSProperties =
    hudScale !== 1
      ? {
          transform: `scale(${hudScale})`,
          transformOrigin: 'bottom center',
          bottom: `calc(${Math.round(32 * hudScale)}px + var(--sab))`,
          paddingLeft: `max(6px, calc(var(--sal) / ${hudScale}))`,
          paddingRight: `max(6px, calc(var(--sar) / ${hudScale}))`,
          width: `${(100 / hudScale).toFixed(2)}%`,
          left: `${((1 - 1 / hudScale) * 50).toFixed(2)}%`,
          right: 'auto',
        }
      : {
          bottom: 'calc(2rem + var(--sab))',
          paddingLeft: 'max(6px, var(--sal))',
          paddingRight: 'max(6px, var(--sar))',
        };

  return (
    <div
      style={dockScaleStyle}
      className="pointer-events-none fixed right-0 left-0 z-20 flex justify-center"
    >
      {/* Contenedor principal compacto (~25% más reducido) con scroll interno limpio */}
      <section
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="pointer-events-auto flex max-h-[58dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-lg border border-[#e69f42]/60 bg-[#fffcf5]/97 text-[#361c10] shadow-lg sm:max-h-[62dvh] sm:max-w-[710px]"
      >
        {/* Cabecera fija del panel en tono cacao/caramelo rico */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-b border-[#f4ba54]/50 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-1.5 py-0.5 text-[#fff9ef] sm:px-2">
          <div className="bakery-scroll flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-md bg-[#3c190a]/65 p-[1.5px]">
            <button
              type="button"
              onClick={() => onChangeTab('bake')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'bake'
                  ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <ArtisanOvenIcon strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabBake}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('upgrades')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'upgrades'
                  ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-2xs'
                  : snapshot.equipmentWearSummary?.needsAttention
                    ? 'bg-[#b45309]/80 text-[#fef3c7] hover:bg-[#d97706] hover:text-white'
                    : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <ChevronsUp strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabUpgrades}</span>
              {snapshot.equipmentWearSummary?.needsAttention && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#fef08a]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('contracts')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'contracts'
                  ? 'bg-gradient-to-b from-[#0284c7] to-[#0369a1] text-white shadow-2xs'
                  : snapshot.localContracts?.activeContract
                    ? 'bg-[#0369a1]/70 text-[#e0f2fe] hover:bg-[#0284c7] hover:text-white'
                    : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Handshake strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{lang === 'en' ? 'Contracts' : 'Contratos'}</span>
              {snapshot.localContracts?.activeContract && (
                <span className="font-mono-tabular rounded bg-[#fef08a] px-1 text-[8.5px] font-extrabold text-[#361c10]">
                  {snapshot.localContracts.activeContract.deliveredQty}/
                  {snapshot.localContracts.activeContract.requiredQty}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('finances')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'finances'
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <TrendingUp strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabFinances}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('achievements')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'achievements'
                  ? 'bg-gradient-to-b from-[#9d5cf6] to-[#7335c8] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Ribbon strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabAchievements}</span>
              {snapshot.claimableAchievementCount > 0 && (
                <span className="font-mono-tabular rounded bg-[#ffd24c] px-1 text-[8.5px] font-extrabold text-[#4a1e07]">
                  {snapshot.claimableAchievementCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('staff')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'staff'
                  ? 'bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Users strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabStaff}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('recipes')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'recipes'
                  ? 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <ChefHat strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{t.tabRecipes}</span>
            </button>
            {(() => {
              const storedGroups = buildStoredObjectGroups(snapshot);
              const totalStored = storedGroups.reduce(
                (acc, g) => acc + g.instanceIds.length,
                0,
              );
              return (
                <button
                  type="button"
                  onClick={() => onChangeTab('storage')}
                  className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                    activeTab === 'storage'
                      ? 'bg-gradient-to-b from-[#059669] to-[#047857] text-white shadow-2xs'
                      : totalStored > 0
                        ? 'bg-[#065f46]/70 text-[#a7f3d0] hover:bg-[#047857] hover:text-white'
                        : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Archive strokeWidth={2} className="h-3 w-3 shrink-0" />
                  <span>{lang === 'en' ? 'Warehouse' : 'Almacén'}</span>
                  <span
                    className={`font-mono-tabular rounded px-1 text-[8.5px] font-extrabold ${
                      activeTab === 'storage' || totalStored > 0
                        ? 'bg-[#ffd24c] text-[#4a1e07]'
                        : 'bg-white/15 text-[#fde6c4]'
                    }`}
                  >
                    {totalStored}
                  </span>
                </button>
              );
            })()}
            <button
              type="button"
              onClick={() => onChangeTab('career')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'career'
                  ? 'bg-gradient-to-b from-[#d97706] to-[#9a3412] text-white shadow-2xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Trophy strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{lang === 'en' ? 'Career' : 'Trayectoria'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {/* Estado de hornos */}
            <div className="font-mono-tabular hidden items-center gap-1 text-[9.5px] text-[#ffe8c5] sm:flex">
              <ArtisanOvenIcon strokeWidth={2} className="h-3 w-3 text-[#ff9f43]" />
              <span>
                {t.ovens}: {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
              </span>
              {snapshot.activeBatches.slice(0, 3).map((b) => {
                const stg = getOvenBatchStage(b);
                const pct = Math.min(100, Math.round((b.elapsed / b.duration) * 100));
                const stageBarClass =
                  stg === 'overbaking'
                    ? 'bg-[#ef4444]'
                    : stg === 'golden'
                      ? 'bg-[#facc15]'
                      : 'bg-gradient-to-r from-[#ff9f43] to-[#fde047]';
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      if (b.elapsed >= b.duration) onPullOvenBatch?.(b.id);
                    }}
                    className={`h-1.5 w-6 overflow-hidden rounded-full bg-[#3c190a] ${
                      b.elapsed >= b.duration ? 'cursor-pointer ring-1 ring-[#fde047]/80' : 'cursor-default'
                    }`}
                    title={
                      stg === 'overbaking'
                        ? `${getProductText(b.productId, lang).shortName}: ${lang === 'en' ? 'Overbaking! Pull' : '¡Se pasa! Sacar'}`
                        : stg === 'golden'
                          ? `${getProductText(b.productId, lang).shortName}: ${lang === 'en' ? 'Golden Bake!' : '¡Punto Dorado!'}`
                          : `${getProductText(b.productId, lang).shortName}: ${pct}%`
                    }
                  >
                    <div
                      className={`h-full ${stageBarClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Botón rápido de anuncio 2x ganancias (verde esmeralda vibrante) */}
            <button
              type="button"
              onClick={() => onWatchAd('double_revenue')}
              className="flex cursor-pointer items-center gap-0.5 rounded bg-gradient-to-b from-[#16be7e] to-[#047857] px-1.5 py-[2px] text-[9.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65] whitespace-nowrap"
              title={t.adBoostTitle}
            >
              <Clapperboard strokeWidth={2} className="h-2.5 w-2.5 shrink-0" />
              <span>{t.adBoostBtn}</span>
            </button>

            {/* Gancho modular opcional: Impulso Turbo + Clientes ×2 */}
            <button
              type="button"
              onClick={() => onWatchAd('rush_speed_boost')}
              className="flex cursor-pointer items-center gap-0.5 rounded bg-gradient-to-b from-[#f97316] to-[#c2410c] px-1.5 py-[2px] text-[9.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#fb923c] hover:to-[#ea580c] whitespace-nowrap"
              title={
                lang === 'en'
                  ? 'Watch optional ad: 2× Oven Speed & Customer Rush (90s)'
                  : 'Ver anuncio opcional: Hornos 2× y Oleada de clientes (90s)'
              }
            >
              <Zap strokeWidth={2.2} className="h-2.5 w-2.5 shrink-0 text-[#fef08a]" />
              <span>
                {snapshot.activeBoosts.turboOven > 0 && snapshot.rushHourRemaining > 0
                  ? `${Math.ceil(snapshot.activeBoosts.turboOven)}s`
                  : lang === 'en'
                    ? '2× Rush'
                    : 'Impulso ×2'}
              </span>
            </button>

            {/* Compra rápida de harina (dorado miel brillante) */}
            <button
              type="button"
              onClick={() => runWithTapGuard('dock_buy_flour', onBuyFlour, 350)}
              disabled={
                snapshot.money < FLOUR_PACK_COST ||
                snapshot.flourKg >= snapshot.maxFlourKg
              }
              className="flex cursor-pointer items-center gap-0.5 rounded bg-gradient-to-b from-[#ffe066] to-[#f4a623] px-1.5 py-[2px] text-[9.5px] font-extrabold text-[#471e07] shadow-2xs transition-colors hover:from-[#ffe985] hover:to-[#fbb434] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <FlourSackIcon strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>
                {t.flourBtn} ({FLOUR_PACK_KG}kg · ${FLOUR_PACK_COST})
              </span>
            </button>

            {/* Harina gratis por anuncio recompensado cuando falta harina */}
            {snapshot.flourKg < snapshot.maxFlourKg && (
              <button
                type="button"
                onClick={() => onWatchAd('bonus_flour')}
                className="flex cursor-pointer items-center gap-0.5 rounded border border-[#fde68a]/60 bg-gradient-to-b from-[#7c3aed] to-[#5b21b6] px-1.5 py-[2px] text-[9.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#8b5cf6] hover:to-[#6d28d9] whitespace-nowrap"
                title={
                  lang === 'en'
                    ? 'Watch a short rewarded ad for +20kg flour + Tickets'
                    : 'Ver un anuncio recompensado para recibir +20kg de harina + Tickets'
                }
              >
                <Film strokeWidth={2} className="h-2.5 w-2.5 shrink-0" />
                <span>{lang === 'en' ? '+20kg Flour (Ad)' : '+20kg Harina (Anuncio)'}</span>
              </button>
            )}

            {/* Botón claro de cerrar / ocultar panel */}
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex cursor-pointer items-center gap-0.5 rounded border border-[#ffd894]/40 bg-white/14 px-1.5 py-[2px] text-[9.5px] font-bold text-[#fff9ef] transition-colors hover:bg-white/24 whitespace-nowrap"
              title={t.hideTitle}
            >
              <span>{t.hide}</span>
              <X strokeWidth={2} className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Cuerpo interno con scroll vertical limpio para evitar cortes en tarjetas */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-1 sm:p-1.5">
          {activeTab === 'bake' && (
            <div className="flex flex-col gap-1">
              {/* Pizarra exterior editable de Especial del Día */}
              {snapshot.dailySpecialBoard && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#2f5d3f]/45 bg-gradient-to-r from-[#1f3426] to-[#263f2f] px-2 py-1 text-[10px] text-amber-50">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span className="truncate">
                      <span className="font-extrabold text-amber-200">
                        {lang === 'en' ? 'Sidewalk Board:' : 'Pizarra del Día:'}
                      </span>{' '}
                      <span className="font-bold text-white">
                        {snapshot.dailySpecialBoard.productIds
                          .map((pid) => getProductText(pid, lang).shortName)
                          .join(' + ')}
                      </span>{' '}
                      <span className="text-emerald-200 font-semibold">
                        (
                        {snapshot.dailySpecialBoard.promoMode === 'combo_bonus'
                          ? lang === 'en'
                            ? 'Combo 2x'
                            : 'Combo 2ª'
                          : '-15%'}
                        {' · '}
                        {snapshot.dailySpecialBoard.clearedStockCountToday}{' '}
                        {lang === 'en' ? 'sold' : 'liq.'})
                      </span>
                    </span>
                  </div>
                  {onOpenDailySpecialBoard && (
                    <button
                      type="button"
                      onClick={() =>
                        runWithTapGuard('dock_open_special_board', onOpenDailySpecialBoard, 320)
                      }
                      className="cursor-pointer rounded bg-amber-400 px-2 py-0.5 text-[9.5px] font-extrabold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
                    >
                      {lang === 'en' ? 'Edit Board' : 'Editar Pizarra'}
                    </button>
                  )}
                </div>
              )}

              {snapshot.hasBakerStaff && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#10b981]/45 bg-[#ecfdf5] px-2 py-1 text-[10px] text-[#065f46]">
                  <div className="flex items-center gap-1 font-extrabold">
                    <ChefToqueIcon strokeWidth={2} className="h-3 w-3 shrink-0 text-[#059669]" />
                    <span>
                      {lang === 'en'
                        ? `Oven Baker active · ${getBakerSecondsPerBread(snapshot.principalBakers.master_baker.speedLevel).toFixed(2)}s/loaf · Auto-baking unlocked recipes safely`
                        : `Panadero de Hornos activo · ${getBakerSecondsPerBread(snapshot.principalBakers.master_baker.speedLevel).toFixed(2)}s/pan · Hornea automáticamente respetando vitrina y harina`}
                    </span>
                  </div>
                  {onInspectEmployee && (
                    <button
                      type="button"
                      onClick={() => onInspectEmployee('master_baker')}
                      className="cursor-pointer rounded bg-[#047857] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white hover:bg-[#065f46]"
                    >
                      {lang === 'en' ? 'Upgrade Baker' : 'Mejorar Panadero'}
                    </button>
                  )}
                </div>
              )}

              {snapshot.activeBatches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#d97706]/35 bg-[#fff8ea] px-2 py-1 text-[10px]">
                  <span className="font-extrabold text-[#7c3f18]">
                    {lang === 'en' ? 'Oven trays:' : 'Charolas:'}
                  </span>
                  {snapshot.activeBatches.map((b) => {
                    const stg = getOvenBatchStage(b);
                    const pShort = getProductText(b.productId, lang).shortName;
                    const pct = Math.min(100, Math.round((b.elapsed / b.duration) * 100));
                    if (stg === 'overbaking') {
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onPullOvenBatch?.(b.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#ef4444] bg-[#fee2e2] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#991b1b] shadow-2xs transition-colors hover:bg-[#fecaca]"
                        >
                          <span>🔥 {pShort}</span>
                          <span className="rounded bg-[#dc2626] px-1 text-[8px] font-black text-white">
                            {lang === 'en' ? 'Pull now!' : '¡Se pasa! Sacar'}
                          </span>
                        </button>
                      );
                    }
                    if (stg === 'golden') {
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onPullOvenBatch?.(b.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#d97706] bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#78350f] shadow-2xs transition-colors hover:bg-[#fde68a]"
                        >
                          <span>✨ {pShort}</span>
                          <span className="rounded bg-[#059669] px-1 text-[8px] font-black text-white">
                            {lang === 'en' ? 'Golden +$' : 'Punto Dorado'}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <div
                        key={b.id}
                        className="inline-flex items-center gap-1 rounded border border-[#e0a863]/50 bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-[#5c351e]"
                      >
                        <span>{pShort}</span>
                        <span className="font-mono-tabular text-[#b45309]">{pct}%</span>
                      </div>
                    );
                  })}
                  {snapshot.hasBakerStaff && (
                    <span className="ml-auto text-[8.5px] font-bold text-[#7c4d2b]">
                      {snapshot.staffMood === 'tired'
                        ? lang === 'en'
                          ? 'Baker tired (slower pull)'
                          : 'Panadero cansado (tarda al sacar)'
                        : lang === 'en'
                          ? 'Baker assists pull'
                          : 'Panadero saca a tiempo'}
                    </span>
                  )}
                </div>
              )}

              {(snapshot.urgentOrders.length > 0 ||
                (((snapshot.hygieneState?.effectiveCleanliness ?? snapshot.cleanliness) < 88 ||
                  (snapshot.hygieneState?.dirtyTablesCount ?? 0) > 0) &&
                  onCleanBakery)) && (
                <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-[#f59e0b]/45 bg-[#fff8e7] px-2 py-1 text-[10px]">
                  {snapshot.urgentOrders.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-extrabold text-[#92400e]">
                        {lang === 'en' ? 'Queue demand:' : 'Urge en fila:'}
                      </span>
                      {snapshot.urgentOrders.slice(0, 3).map((uo) => {
                        const uText = getProductText(uo.productId, lang);
                        return (
                          <button
                            key={uo.productId}
                            type="button"
                            onClick={() => onStartBake(uo.productId)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                              uo.outOfStock
                                ? 'border-[#ef4444]/65 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                                : 'border-[#f59e0b]/55 bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                            }`}
                            title={
                              lang === 'en'
                                ? `Tap to bake ${uText.name}`
                                : `Toca para hornear ${uText.name}`
                            }
                          >
                            <span>{uText.shortName}</span>
                            <span className="font-mono-tabular">×{uo.waitingCount}</span>
                            {uo.outOfStock && (
                              <span className="rounded bg-[#dc2626] px-1 text-[8px] text-white">
                                {lang === 'en' ? '0 left' : 'Agotado'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {((snapshot.hygieneState?.effectiveCleanliness ?? snapshot.cleanliness) < 88 ||
                    (snapshot.hygieneState?.dirtyTablesCount ?? 0) > 0) &&
                    onCleanBakery && (() => {
                      const effClean =
                        snapshot.hygieneState?.effectiveCleanliness ?? snapshot.cleanliness;
                      const dirtyTbl = snapshot.hygieneState?.dirtyTablesCount ?? 0;
                      return (
                        <button
                          type="button"
                          onClick={onCleanBakery}
                          className={`ml-auto inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                            effClean < 50
                              ? 'border-[#ef4444]/70 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                              : 'border-[#0d9488]/50 bg-[#e6fbf7] text-[#0f766e] hover:bg-[#ccf7ef]'
                          }`}
                        >
                          <Droplets className="h-3 w-3 shrink-0" />
                          <span>
                            {lang === 'en'
                              ? `Clean salon (${effClean}%${dirtyTbl > 0 ? ` · ${dirtyTbl} tbl` : ''})`
                              : `Limpiar salón (${effClean}%${dirtyTbl > 0 ? ` · ${dirtyTbl} mesas` : ''})`}
                          </span>
                        </button>
                      );
                    })()}
                </div>
              )}

              {(() => {
                const seasonSnap = snapshot.seasonalTheme;
                const sTheme = seasonSnap.theme;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#d97706]/45 bg-gradient-to-r from-[#fff9eb] via-[#fef3c7]/75 to-[#fff9eb] px-2 py-1 text-[10px] text-[#5a2813]">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span aria-hidden="true" className="shrink-0 text-[12px] leading-none">
                        {sTheme.icon}
                      </span>
                      <span className="truncate">
                        <span className="font-extrabold">
                          {lang === 'en' ? sTheme.nameEn : sTheme.nameEs}
                        </span>
                        <span aria-hidden="true" className="mx-1 opacity-50">
                          ·
                        </span>
                        <span className="font-semibold text-[#7c3f18]">
                          {lang === 'en' ? sTheme.descriptionEn : sTheme.descriptionEs}
                        </span>
                      </span>
                    </div>
                    <span className="font-mono-tabular shrink-0 rounded bg-[#fef08a] px-1.5 py-0.5 text-[9px] font-black text-[#78350f]">
                      +{sTheme.tipBonusPct}% {lang === 'en' ? 'tips' : 'prop.'} · {seasonSnap.daysRemainingInSeason}d
                    </span>
                  </div>
                );
              })()}

              {snapshot.priorityRecommendation && (() => {
                const rec = snapshot.priorityRecommendation;
                const recCfg = PRODUCTS_CATALOG[rec.productId];
                const recText = getProductText(rec.productId, lang);
                const recState = snapshot.products[rec.productId];
                const recStar = getStationStarRecipeForProduct(
                  rec.productId,
                  snapshot.unlockedFloorZones,
                );
                const freeSlots = Math.max(0, snapshot.maxOvenSlots - snapshot.activeBatches.length);
                const canOne =
                  freeSlots >= 1 &&
                  recState.stock < snapshot.maxStockPerProduct &&
                  snapshot.flourKg >= recCfg.flourCost;
                const canTwo =
                  Boolean(onStartBatchBake) &&
                  freeSlots >= 2 &&
                  recState.stock < snapshot.maxStockPerProduct &&
                  snapshot.flourKg >= recCfg.flourCost * 2;
                const reasonLabel =
                  rec.reason === 'urgent_out_of_stock'
                    ? lang === 'en'
                      ? `Out of stock · ${rec.waitingCount} waiting`
                      : `Agotado · ${rec.waitingCount} en fila`
                    : rec.reason === 'star_high_demand'
                      ? lang === 'en'
                        ? `High-demand star · ${recStar?.stationShortEn ?? 'Station'} (+${rec.bonusPct}%)`
                        : `Estrella en alta demanda · ${recStar?.stationShortEs ?? 'Estación'} (+${rec.bonusPct}%)`
                      : rec.reason === 'featured_high_demand'
                        ? lang === 'en'
                          ? `Daily special in demand (+${rec.bonusPct}%)`
                          : `Especial del día en auge (+${rec.bonusPct}%)`
                        : lang === 'en'
                          ? `Low stock star · ${recStar?.stationShortEn ?? 'Station'} (+${rec.bonusPct}%)`
                          : `Receta estrella baja · ${recStar?.stationShortEs ?? 'Estación'} (+${rec.bonusPct}%)`;
                return (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-[10px] ${
                      rec.reason === 'urgent_out_of_stock'
                        ? 'border-[#ef4444]/60 bg-[#fff5f5] text-[#7f1d1d]'
                        : rec.isHighDemand
                          ? 'border-[#d97706]/65 bg-gradient-to-r from-[#fffbeb] via-[#fef3c7]/80 to-[#fffbeb] text-[#5a2813]'
                          : 'border-[#0d9488]/45 bg-[#f0fdfa] text-[#115e59]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <Flame
                        strokeWidth={2}
                        className={`h-3.5 w-3.5 shrink-0 ${
                          rec.reason === 'urgent_out_of_stock'
                            ? 'text-[#dc2626]'
                            : rec.isHighDemand
                              ? 'text-[#d97706]'
                              : 'text-[#0d9488]'
                        }`}
                      />
                      <span className="truncate">
                        <span className="font-extrabold">
                          {lang === 'en' ? 'Prioritize:' : 'Priorizar:'}{' '}
                        </span>
                        <span className="font-extrabold text-[#361c10]">{recText.name}</span>
                        <span aria-hidden="true" className="mx-1 opacity-50">
                          ·
                        </span>
                        <span className="font-semibold opacity-90">{reasonLabel}</span>
                      </span>
                    </div>
                    {!snapshot.hasBakerStaff && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={!canOne}
                          onClick={() => onStartBake(rec.productId)}
                          className="cursor-pointer rounded bg-[#d97706] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white transition-colors hover:bg-[#b45309] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                        >
                          {lang === 'en' ? 'Bake' : 'Hornear'}
                        </button>
                        {onStartBatchBake && snapshot.maxOvenSlots >= 2 && (
                          <button
                            type="button"
                            disabled={!canTwo}
                            onClick={() => onStartBatchBake(rec.productId, 2)}
                            title={
                              lang === 'en'
                                ? 'Batch bake 2 trays (-10% flour on 2nd tray)'
                                : 'Hornear tanda ×2 (-10% harina en la 2ª charola)'
                            }
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[#5a2813] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#ffd54f] transition-colors hover:bg-[#703318] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                          >
                            <Layers className="h-2.5 w-2.5 shrink-0" />
                            <span>×2</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-1.5 lg:grid-cols-4">
              {bakeProductIds.slice(pageStart, pageStart + ITEMS_PER_PAGE).map((pid) => {
                const cfg = PRODUCTS_CATALOG[pid];
                const pText = getProductText(pid, lang);
                const state = snapshot.products[pid];
                const maxStock = snapshot.maxStockPerProduct;
                const priceRatio = state.price / cfg.fairPrice;
                const priceLabel =
                  priceRatio <= 0.9
                    ? t.priceDeal
                    : priceRatio <= 1.15
                      ? t.priceFair
                      : priceRatio <= 1.35
                        ? t.priceHigh
                        : t.priceExpensive;
                const originCity = cfg.countryCode ? getWorldCityByCode(cfg.countryCode) : null;
                const originCountry = originCity
                  ? lang === 'en'
                    ? originCity.countryEn
                    : originCity.countryEs
                  : null;

                const isOrderable = isProductEligibleForOrders(
                  pid,
                  snapshot.level,
                  state,
                  snapshot.ownedShopItems,
                  snapshot.currentCountryCode,
                );
                if (!state.unlocked || !isOrderable) {
                  const reqLv = cfg.unlockLevel ?? 1;
                  const levelBlocked = snapshot.level < reqLv;
                  const isTartaUpgradeNeeded = pid === 'tarta' && !levelBlocked;
                  return (
                    <div
                      key={pid}
                      className="flex flex-col justify-between rounded-lg border border-dashed border-[#e0a863]/50 bg-[#fff8eb] p-1.5 text-[#734525]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-[#4e2612]">
                          <span>{pText.name}</span>
                          <Lock strokeWidth={2} className="h-3 w-3 shrink-0 text-[#d97706]" />
                        </div>
                        <p className="mt-0.5 text-[10px] leading-snug">
                          {isTartaUpgradeNeeded
                            ? t.unlockTartaMsg
                            : t.unlockLevelMsg.replace('{level}', String(reqLv))}
                        </p>
                      </div>
                      {isTartaUpgradeNeeded ? (
                        <button
                          type="button"
                          onClick={() => onChangeTab('upgrades')}
                          className="mt-1 cursor-pointer self-start text-[10px] font-bold text-[#0d9488] hover:underline"
                        >
                          {t.goToUpgrades}
                        </button>
                      ) : (
                        <span className="font-mono-tabular mt-1 text-[10px] font-bold text-[#7c3aed]">
                          {t.currentLevel}: {snapshot.level}/{reqLv}
                        </span>
                      )}
                    </div>
                  );
                }

                const canBake =
                  snapshot.activeBatches.length < snapshot.maxOvenSlots &&
                  state.stock < maxStock &&
                  snapshot.flourKg >= cfg.flourCost;
                const freeOvenSlots = Math.max(
                  0,
                  snapshot.maxOvenSlots - snapshot.activeBatches.length,
                );
                const canBatchBake =
                  Boolean(onStartBatchBake) &&
                  freeOvenSlots >= 2 &&
                  state.stock < maxStock &&
                  snapshot.flourKg >= cfg.flourCost * 2;

                const bakingCount = snapshot.activeBatches.filter(
                  (b) => b.productId === pid,
                ).length;
                const isFeatured = pid === snapshot.dailyFeaturedProductId;
                const inSeason = isProductInSeason(
                  pid,
                  snapshot.seasonalTheme.theme,
                  snapshot.currentCountryCode,
                );
                const isLeagueRecipe = isLeagueRecipeId(pid);
                const starCfg = getStationStarRecipeForProduct(pid, snapshot.unlockedFloorZones);
                const isPriority = snapshot.priorityRecommendation?.productId === pid;
                const urgentCount = snapshot.urgentProductCounts?.[pid] ?? 0;
                const isUrgentNeed = urgentCount > 0 && state.stock <= 0;
                const trayExtra = snapshot.hasBakerStaff
                  ? getBakerTrayExtraBreads(snapshot.principalBakers.master_baker.carryLevel)
                  : 0;

                return (
                  <div
                    key={pid}
                    className={`flex flex-col justify-between rounded-lg border p-1 shadow-2xs sm:p-1.5 ${
                      isUrgentNeed
                        ? 'border-[#ef4444]/80 bg-gradient-to-b from-[#fff5f5] to-[#fee2e2]/45 ring-1 ring-[#ef4444]/35'
                        : isLeagueRecipe
                          ? 'border-[#d97706] bg-gradient-to-b from-[#fff9e6] to-[#fef0c7] ring-1 ring-[#f59e0b]/45'
                          : isFeatured
                            ? 'border-[#eab308] bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] ring-1 ring-[#facc15]/50'
                            : isPriority
                              ? 'border-[#d97706] bg-gradient-to-b from-[#fffdf4] to-[#fef3c7]/60 ring-1 ring-[#f59e0b]/40'
                              : urgentCount > 0
                                ? 'border-[#f59e0b]/75 bg-[#fffaf0]'
                                : inSeason
                                  ? 'border-[#d97706]/55 bg-[#fffaf2]'
                                  : originCountry
                                    ? 'border-[#f59e0b]/50 bg-[#fff9e2]'
                                    : 'border-[#ecc38b]/55 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="flex min-w-0 flex-1 items-start gap-1 text-[11px] leading-tight font-bold text-[#361c10]">
                          {isLeagueRecipe ? (
                            <Trophy strokeWidth={2.2} className="mt-0.5 h-3 w-3 shrink-0 text-[#b45309]" />
                          ) : isFeatured ? (
                            <ArtisanStarIcon filled strokeWidth={2} className="mt-0.5 h-3 w-3 shrink-0 text-[#d97706]" />
                          ) : (
                            originCountry && (
                              <CityGlobeIcon strokeWidth={2} className="mt-0.5 h-3 w-3 shrink-0 text-[#0d9488]" />
                            )
                          )}
                          <span className="break-words">{pText.name}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {isLeagueRecipe && cfg.bonusXpPerSale && (
                            <span className="font-mono-tabular text-[8.5px] font-black whitespace-nowrap text-[#92400e]">
                              +{cfg.bonusXpPerSale} XP
                            </span>
                          )}
                          {urgentCount > 0 && (
                            <span
                              className={`font-mono-tabular rounded px-1 text-[8px] font-extrabold ${
                                isUrgentNeed
                                  ? 'bg-[#dc2626] text-white'
                                  : 'bg-[#fef3c7] text-[#92400e] ring-1 ring-[#f59e0b]/45'
                              }`}
                            >
                              {lang === 'en' ? `Queue ×${urgentCount}` : `Fila ×${urgentCount}`}
                            </span>
                          )}
                          {(state.goldenStock ?? 0) > 0 && (
                            <span
                              className="font-mono-tabular inline-flex items-center gap-0.5 rounded bg-[#fef08a] px-1 text-[8.5px] font-extrabold text-[#92400e]"
                              title={lang === 'en' ? 'Golden loaves (+50% value)' : 'Panes dorados (+50% valor)'}
                            >
                              <GoldenCrumbIcon strokeWidth={2} className="h-2.5 w-2.5 shrink-0 text-[#b45309]" />
                              <span>{state.goldenStock}</span>
                            </span>
                          )}
                          {inSeason && (
                            <span
                              className="font-mono-tabular rounded bg-[#ffedd5] px-1 text-[8px] font-extrabold text-[#9a3412] ring-1 ring-[#fb923c]/50"
                              title={
                                lang === 'en'
                                  ? `${snapshot.seasonalTheme.theme.nameEn} (+${snapshot.seasonalTheme.theme.tipBonusPct}% tips)`
                                  : `${snapshot.seasonalTheme.theme.nameEs} (+${snapshot.seasonalTheme.theme.tipBonusPct}% propinas)`
                              }
                            >
                              {snapshot.seasonalTheme.theme.icon} +{snapshot.seasonalTheme.theme.tipBonusPct}%
                            </span>
                          )}
                          {isFeatured && (
                            <span className="font-mono-tabular rounded bg-[#fde68a] px-1 text-[8.5px] font-extrabold text-[#92400e] ring-1 ring-[#eab308]/40">
                              +35%
                            </span>
                          )}
                          {state.stock >= maxStock ? (
                            <span className="rounded bg-[#dcfce7] px-1 text-[8px] font-extrabold text-[#15803d]">
                              {lang === 'en' ? 'FULL' : 'LLENA'}
                            </span>
                          ) : state.stock <= 0 ? (
                            <span className="rounded bg-[#fee2e2] px-1 text-[8px] font-extrabold text-[#b91c1c]">
                              {lang === 'en' ? 'EMPTY' : 'VACÍA'}
                            </span>
                          ) : null}
                          <span
                            className={`font-mono-tabular text-[11px] font-bold ${
                              state.stock <= 0
                                ? 'text-[#dc2626]'
                                : state.stock >= maxStock
                                  ? 'text-[#15803d]'
                                  : 'text-[#5b2d15]'
                            }`}
                          >
                            {state.stock}/{maxStock}
                          </span>
                        </div>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] leading-tight text-[#784625]">
                        <span className="truncate">
                          {isFeatured ? (
                            <span className="font-bold text-[#b45309]">
                              {t.dailySpecialBadge} ({t.dailySpecialBonus})
                            </span>
                          ) : (
                            <>
                              {cfg.flourCost}kg · +{cfg.batchSize + trayExtra} {t.uds}
                              {originCountry ? ` · ${originCountry}` : ''}
                            </>
                          )}
                        </span>
                        {bakingCount > 0 && (
                          <span className="shrink-0 font-bold text-[#e04c42]">
                            {t.baking} ({bakingCount})
                          </span>
                        )}
                      </div>
                      {starCfg && (
                        <div className="mt-0.5 flex items-center justify-between gap-1 text-[9.5px] leading-tight">
                          <span className="truncate font-bold text-[#0f766e]">
                            {lang === 'en'
                              ? `Star · ${starCfg.stationShortEn}`
                              : `Estrella · ${starCfg.stationShortEs}`}
                          </span>
                          <span
                            className={`font-mono-tabular shrink-0 font-extrabold ${
                              snapshot.isHighDemandNow ? 'text-[#b45309]' : 'text-[#8a5b3c]'
                            }`}
                          >
                            +{starCfg.highDemandBonusPct}%{' '}
                            {snapshot.isHighDemandNow
                              ? lang === 'en'
                                ? 'LIVE'
                                : 'ACTIVO'
                              : lang === 'en'
                                ? 'peak'
                                : 'pico'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Control de precio y estrategia rápida */}
                    <div className="my-0.5 flex flex-col gap-0.5 rounded-md border border-[#f2d09c]/55 bg-[#fff2dc] px-1.5 py-[2px]">
                      <div className="flex items-center justify-between">
                        <span className="truncate text-[10px] font-semibold text-[#6b391a]">
                          {priceLabel}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onAdjustPrice(pid, -cfg.priceStep)}
                            className="cursor-pointer rounded p-0.5 text-[#5b2d15] hover:bg-[#ffe1b3]"
                            title={t.priceDown}
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <span className="font-mono-tabular min-w-[38px] text-center text-[10.5px] font-bold text-[#361c10]">
                            ${state.price.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustPrice(pid, cfg.priceStep)}
                            className="cursor-pointer rounded p-0.5 text-[#5b2d15] hover:bg-[#ffe1b3]"
                            title={t.priceUp}
                          >
                            <Plus className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                      {onSetPricingTier && (() => {
                        const activeTier = getPricingTierFromRatio(state.price, cfg.fairPrice);
                        const tierOptions: Array<{
                          tier: PricingTier;
                          labelEs: string;
                          labelEn: string;
                          hintEs: string;
                          hintEn: string;
                        }> = [
                          {
                            tier: 'budget',
                            labelEs: 'Económico',
                            labelEn: 'Budget',
                            hintEs: '+Demanda y popularidad',
                            hintEn: '+Demand & popularity',
                          },
                          {
                            tier: 'standard',
                            labelEs: 'Estándar',
                            labelEn: 'Standard',
                            hintEs: 'Equilibrio justo',
                            hintEn: 'Balanced margin',
                          },
                          {
                            tier: 'premium',
                            labelEs: 'Premium',
                            labelEn: 'Premium',
                            hintEs: '+Margen por unidad',
                            hintEn: '+Unit profit margin',
                          },
                        ];
                        return (
                          <div className="grid grid-cols-3 gap-0.5">
                            {tierOptions.map((opt) => {
                              const isSel = activeTier === opt.tier;
                              return (
                                <button
                                  key={opt.tier}
                                  type="button"
                                  onClick={() => onSetPricingTier(pid, opt.tier)}
                                  title={lang === 'en' ? opt.hintEn : opt.hintEs}
                                  className={`cursor-pointer rounded px-1 py-[1px] text-[8.5px] font-extrabold transition-colors ${
                                    isSel
                                      ? opt.tier === 'budget'
                                        ? 'bg-[#0d9488] text-white'
                                        : opt.tier === 'premium'
                                          ? 'bg-[#b45309] text-white'
                                          : 'bg-[#5a2813] text-[#ffd54f]'
                                      : 'bg-white/75 text-[#6b391a] hover:bg-[#fde68a]/70'
                                  }`}
                                >
                                  {lang === 'en' ? opt.labelEn : opt.labelEs}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-1">
                      {snapshot.hasBakerStaff ? (
                        <div
                          className={`flex flex-1 items-center justify-center rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${
                            state.stock >= maxStock
                              ? 'border-[#bbf7d0] bg-[#dcfce7] text-[#15803d]'
                              : bakingCount > 0
                                ? 'border-[#fde68a] bg-[#fef3c7] text-[#b45309]'
                                : snapshot.flourKg < cfg.flourCost
                                  ? 'border-[#fecaca] bg-[#fee2e2] text-[#b91c1c]'
                                  : 'border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]'
                          }`}
                        >
                          {state.stock >= maxStock
                            ? lang === 'en'
                              ? 'Showcase Full'
                              : 'Vitrina llena'
                            : bakingCount > 0
                              ? lang === 'en'
                                ? `Baker baking (${bakingCount})`
                                : `Panadero horneando (${bakingCount})`
                              : snapshot.flourKg < cfg.flourCost
                                ? lang === 'en'
                                  ? 'Needs Flour'
                                  : 'Falta harina'
                                : lang === 'en'
                                  ? 'Auto-Oven Active'
                                  : 'Horno Automático'}
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onStartBake(pid)}
                            disabled={!canBake}
                            className="flex-1 cursor-pointer rounded-md bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#3f1a06] shadow-2xs transition-colors hover:from-[#ffe378] hover:via-[#fcbd36] hover:to-[#f29822] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                          >
                            {state.stock >= maxStock
                              ? lang === 'en'
                                ? 'Showcase Full'
                                : 'Vitrina llena'
                              : `${t.bakeBtn} (+${cfg.batchSize})`}
                          </button>
                          {onStartBatchBake && snapshot.maxOvenSlots >= 2 && state.stock < maxStock && (
                            <button
                              type="button"
                              onClick={() => onStartBatchBake(pid, 2)}
                              disabled={!canBatchBake}
                              title={
                                lang === 'en'
                                  ? `Batch bake ×2 (+${cfg.batchSize * 2}) · saves 10% flour on 2nd tray`
                                  : `Hornear tanda ×2 (+${cfg.batchSize * 2}) · ahorra 10% harina en la 2ª charola`
                              }
                              className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#b45309]/45 bg-[#5a2813] px-1.5 py-0.5 text-[10px] font-extrabold text-[#ffd54f] shadow-2xs transition-colors hover:bg-[#703318] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                            >
                              <Layers className="h-2.5 w-2.5 shrink-0" />
                              <span>×2</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {activeTab === 'upgrades' && (
            <div className="space-y-1.5">
              {(() => {
                const curStage = Math.max(0, Math.min(MAX_EXPANSION_LEVEL, snapshot.expansionLevel));
                const nextStageCfg = curStage < MAX_EXPANSION_LEVEL ? EXPANSION_STAGES[curStage] : null;
                const curMetrics = getBakeryExpansionMetrics(curStage);
                const curCols = curMetrics.maxGx - curMetrics.minGx + 1;
                const curRows = curMetrics.maxGz - curMetrics.minGz + 1;
                const curCells = curCols * curRows;
                const nextMetrics = nextStageCfg ? getBakeryExpansionMetrics(curStage + 1) : null;
                const nextCols = nextMetrics ? nextMetrics.maxGx - nextMetrics.minGx + 1 : curCols;
                const nextRows = nextMetrics ? nextMetrics.maxGz - nextMetrics.minGz + 1 : curRows;
                const nextCells = nextMetrics ? nextCols * nextRows : curCells;
                const addedCells = nextCells - curCells;
                const isMax = curStage >= MAX_EXPANSION_LEVEL;
                const canAfford = nextStageCfg !== null && snapshot.money >= nextStageCfg.costMoney;

                return (
                  <div className="flex flex-col gap-1 rounded-xl border border-[#0d9488]/40 bg-gradient-to-r from-[#f0fdfa] via-[#fffbf5] to-[#f0fdf4] p-1.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#14b8a6] to-[#047857] text-white shadow-2xs sm:h-9 sm:w-9">
                        <Maximize2 className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-[#134e4a] sm:text-[11.5px]">
                            {lang === 'en' ? 'Bakery Space Expansion' : 'Ampliación Progresiva del Local'}
                          </span>
                          <span className="font-mono-tabular inline-flex items-center gap-1 rounded-full bg-[#ccfbf1] px-1.5 py-0.2 text-[8.5px] font-extrabold text-[#0f766e] ring-1 ring-[#14b8a6]/30 sm:px-2 sm:text-[9.5px]">
                            {lang === 'en' ? `Stage ${curStage}/${MAX_EXPANSION_LEVEL}` : `Etapa ${curStage}/${MAX_EXPANSION_LEVEL}`}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-[#4d3625] sm:text-[10px]">
                          {isMax
                            ? (lang === 'en'
                                ? 'Maximum floor space unlocked! Full capacity for ovens, seating, and displays.'
                                : '¡Espacio máximo de salón desbloqueado! Capacidad total para hornos, vitrinas y mesas.')
                            : nextStageCfg
                              ? (lang === 'en'
                                  ? `${nextStageCfg.descEn} (${curCols}×${curRows} → ${nextCols}×${nextRows} tiles · +${addedCells} slots).`
                                  : `${nextStageCfg.descEs} (${curCols}×${curRows} → ${nextCols}×${nextRows} celdas · +${addedCells} casillas útiles).`)
                              : ''}
                        </p>
                        <span className="text-[8.5px] font-semibold text-[#0d9488] sm:text-[9px]">
                          {lang === 'en'
                            ? `Grows with Bakery Level (Current: Lv. ${snapshot.level}) or expand now.`
                            : `Crece con tu Nivel de Panadería (Actual: Nv. ${snapshot.level}) o amplía de inmediato.`}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={onOpenDesign}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#0d9488]/30 bg-white px-2 py-0.5 text-[9.5px] font-bold text-[#0f766e] hover:bg-[#f0fdfa] sm:py-1 sm:text-[10px]"
                        title={lang === 'en' ? 'View architecture & terraces' : 'Ver arquitectura y terrazas'}
                      >
                        <Paintbrush className="h-3 w-3" />
                        <span>{t.designBtn}</span>
                      </button>

                      {!isMax && nextStageCfg ? (
                        <button
                          type="button"
                          onClick={onBuyExpansion}
                          disabled={!canAfford}
                          className="font-mono-tabular flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-2xs hover:from-[#1cd193] hover:to-[#058a64] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:py-1 sm:text-[11px]"
                        >
                          <Expand className="h-3 w-3 text-[#fef08a] sm:h-3.5 sm:w-3.5" />
                          <span>
                            {lang === 'en' ? 'Expand' : 'Ampliar'} · ${nextStageCfg.costMoney}
                          </span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#d1fae5] px-2 py-0.5 text-[9.5px] font-extrabold text-[#065f46] sm:px-2.5 sm:py-1 sm:text-[10px]">
                          <Check className="h-3 w-3 text-[#059669] sm:h-3.5 sm:w-3.5" />
                          <span>{lang === 'en' ? 'Max Space' : 'Espacio Máximo'}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Salud del Equipo y Mantenimiento Preventivo */}
              {snapshot.equipmentWearSummary && (
                <div className="rounded-xl border border-[#d9953e]/55 bg-[#fff9ec] p-1.5 shadow-2xs sm:p-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <Wrench strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
                      <span className="text-[11px] font-extrabold text-[#4a2010]">
                        {lang === 'en'
                          ? 'Equipment Wear & Preventive Care'
                          : 'Desgaste del Equipo y Mantenimiento'}
                      </span>
                      <span className="font-mono-tabular text-[9.5px] font-bold text-[#7c4d2e]">
                        {lang === 'en'
                          ? `Preventive (<65% wear): -25% cost`
                          : `Preventivo (<65% uso): -25% costo`}
                      </span>
                    </div>
                    {snapshot.equipmentWearSummary.totalMaintenanceCost > 0 && onMaintainAllEquipment && (
                      <button
                        type="button"
                        onClick={onMaintainAllEquipment}
                        disabled={snapshot.money < snapshot.equipmentWearSummary.totalMaintenanceCost}
                        className="font-mono-tabular shrink-0 cursor-pointer rounded-md bg-[#5a2813] px-2 py-0.5 text-[9.5px] font-extrabold text-[#ffd54f] transition-colors hover:bg-[#703318] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                      >
                        {lang === 'en' ? 'Maintain All' : 'Mantener Todo'} · $
                        {snapshot.equipmentWearSummary.totalMaintenanceCost}
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 sm:grid-cols-4 sm:gap-1.5">
                    {snapshot.equipmentWearSummary.stations.map((st) => {
                      const stationNames: Record<EquipmentStationKey, { es: string; en: string }> = {
                        ovens: { es: 'Hornos', en: 'Ovens' },
                        coffeeBar: { es: 'Barra de Café', en: 'Coffee Bar' },
                        displays: { es: 'Vitrinas', en: 'Displays' },
                        register: { es: 'Caja', en: 'Register' },
                      };
                      const barColor =
                        st.status === 'critical'
                          ? 'bg-[#dc2626]'
                          : st.status === 'worn'
                            ? 'bg-[#d97706]'
                            : st.status === 'preventive'
                              ? 'bg-[#0d9488]'
                              : 'bg-[#10b981]';
                      const labelColor =
                        st.status === 'critical'
                          ? 'text-[#b91c1c]'
                          : st.status === 'worn'
                            ? 'text-[#b45309]'
                            : 'text-[#047857]';
                      const canMaintain = st.maintenanceCost > 0 && snapshot.money >= st.maintenanceCost;
                      return (
                        <div
                          key={st.key}
                          className="flex flex-col justify-between gap-1 rounded-lg border border-[#e5c290]/75 bg-white p-1.5"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[10px] font-extrabold text-[#361c10]">
                              {lang === 'en' ? stationNames[st.key].en : stationNames[st.key].es}
                            </span>
                            <span className={`font-mono-tabular shrink-0 text-[9.5px] font-extrabold ${labelColor}`}>
                              {st.efficiencyPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f3e4cd]">
                            <div
                              className={`h-full transition-[width] duration-200 ${barColor}`}
                              style={{ width: `${Math.max(4, Math.min(100, 100 - st.wear))}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-tabular text-[9px] font-semibold text-[#784625]">
                              {lang === 'en' ? `Wear ${st.wear}%` : `Uso ${st.wear}%`}
                            </span>
                            {st.maintenanceCost > 0 && onMaintainEquipment ? (
                              <button
                                type="button"
                                onClick={() => onMaintainEquipment(st.key)}
                                disabled={!canMaintain}
                                className={`font-mono-tabular shrink-0 cursor-pointer rounded px-1.5 py-[2px] text-[9px] font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap ${
                                  st.isPreventiveDiscount
                                    ? 'bg-[#ccfbf1] text-[#0f766e] hover:bg-[#99f6e4]'
                                    : 'bg-[#fef3c7] text-[#b45309] hover:bg-[#fde68a]'
                                }`}
                              >
                                {st.isPreventiveDiscount
                                  ? `${lang === 'en' ? 'Prev.' : 'Prev.'} $${st.maintenanceCost}`
                                  : `${lang === 'en' ? 'Fix' : 'Reparar'} $${st.maintenanceCost}`}
                              </button>
                            ) : (
                              <span className="text-[9px] font-bold text-[#059669]">
                                {lang === 'en' ? 'Optimal' : 'Óptimo'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-1.5 lg:grid-cols-4">
              {UPGRADES_CATALOG.slice(pageStart, pageStart + ITEMS_PER_PAGE).map((u) => {
                const uText = getUpgradeText(u.id, lang);
                const lv = snapshot.upgrades[u.id];
                const isMax = lv >= u.maxLevel;
                const cost = getNextUpgradeCost(u.id);
                const levelLocked = snapshot.level < u.requiredLevel;
                const canAfford = !levelLocked && cost !== null && snapshot.money >= cost;
                const ptsPerLv =
                  u.id === 'ovenSpeed' || u.id === 'bakerAssistant' || u.id === 'cashierBot'
                    ? 2
                    : u.id === 'cafeSeating'
                      ? 4
                      : 3;
                const statNameEs =
                  u.id === 'ovenSpeed' || u.id === 'bakerAssistant' || u.id === 'cashierBot'
                    ? 'pts Velocidad'
                    : u.id === 'displayCapacity' || u.id === 'autoRestock'
                      ? 'pts Capacidad'
                      : u.id === 'cafeSeating'
                        ? 'pts Confort/Propinas'
                        : u.id === 'sanitationCare'
                          ? 'pts Higiene/Propinas'
                          : 'pts Calidad';
                const statNameEn =
                  u.id === 'ovenSpeed' || u.id === 'bakerAssistant' || u.id === 'cashierBot'
                    ? 'pts Speed'
                    : u.id === 'displayCapacity' || u.id === 'autoRestock'
                      ? 'pts Capacity'
                      : u.id === 'cafeSeating'
                        ? 'pts Comfort/Tips'
                        : u.id === 'sanitationCare'
                          ? 'pts Hygiene/Tips'
                          : 'pts Quality';
                const currentPts = (lv + 1) * ptsPerLv;
                const nextPts = isMax ? null : (lv + 2) * ptsPerLv;

                return (
                  <div
                    key={u.id}
                    className={`flex flex-col justify-between rounded-lg border p-1.5 shadow-2xs ${
                      levelLocked
                        ? 'border-dashed border-[#c4b5fd]/70 bg-[#faf5ff]/85 opacity-95'
                        : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <UpgradeIllustration
                        upgradeId={u.id}
                        className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <span className="min-w-0 flex-1 text-[11px] leading-tight font-bold break-words text-[#361c10]">
                            {uText.name}
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[10px] font-bold text-[#0d9488]">
                            {levelLocked
                              ? `${lvShort}${u.requiredLevel}`
                              : `${lvShort} ${lv}/${u.maxLevel}`}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#6e4123]">
                          {uText.description}
                        </p>
                        <div className="mt-1 inline-flex items-center gap-1 rounded border border-[#059669]/35 bg-[#ecfdf5] px-1.5 py-0.25 text-[9px] font-extrabold text-[#047857]">
                          <span>
                            {lang === 'es'
                              ? `+${currentPts} ${statNameEs}${
                                  nextPts !== null ? ` → +${nextPts} (+${ptsPerLv} pts)` : ''
                                }`
                              : `+${currentPts} ${statNameEn}${
                                  nextPts !== null ? ` → +${nextPts} (+${ptsPerLv} pts)` : ''
                                }`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBuyUpgrade(u.id)}
                      disabled={levelLocked || isMax || !canAfford}
                      className={`mt-1.5 w-full cursor-pointer rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors ${
                        isMax
                          ? 'cursor-default bg-[#d1fae5] text-[#065f46]'
                          : levelLocked
                            ? 'cursor-not-allowed bg-[#ede9fe] text-[#6d28d9]'
                            : 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-2xs hover:from-[#1ed08c] hover:to-[#058c65] disabled:cursor-not-allowed disabled:opacity-45'
                      }`}
                    >
                      {levelLocked
                        ? `${t.requiresLevel} ${u.requiredLevel}`
                        : isMax
                          ? t.maxLevel
                          : `${t.upgradeBtn} (+${ptsPerLv} pts) · $${cost}`}
                    </button>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {activeTab === 'finances' && (
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4 [@media(max-height:540px)]:grid-cols-4">
                <div className="rounded-lg border border-[#a7f3d0] bg-[#fffcf5] p-1.5 shadow-2xs">
                  <div className="text-[10px] font-semibold text-[#0f766e]">{t.salesRevenue}</div>
                  <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#047857]">
                    +${snapshot.economy.totalRevenue.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-[#6e4123]">
                    {snapshot.economy.customersServed} {t.customersServed}
                  </div>
                </div>

                <div className="rounded-lg border border-[#fecaca] bg-[#fffcf5] p-1.5 shadow-2xs">
                  <div className="text-[10px] font-semibold text-[#9a3412]">{t.flourAndRent}</div>
                  <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#dc2626]">
                    -${totalCosts.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-[#6e4123]">
                    {t.rentPerCycle}: ${operatingCostPerCycle.toFixed(1)} / {t.perCycle}
                  </div>
                </div>

                <div className="rounded-lg border border-[#ecc38b]/65 bg-[#fffcf5] p-1.5 shadow-2xs">
                  <div className="text-[10px] font-semibold text-[#7a4526]">{t.netProfit}</div>
                  <div
                    className={`font-mono-tabular mt-0.5 text-sm font-extrabold ${
                      netProfit >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                    }`}
                  >
                    {netProfit >= 0 ? '+' : ''}${netProfit.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-[#6e4123]">
                    {t.upgradesSpent}: ${snapshot.economy.totalUpgradeSpend.toFixed(0)}
                  </div>
                </div>

                <div className="rounded-lg border border-[#ecc38b]/65 bg-[#fffcf5] p-1.5 shadow-2xs">
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-[#7a4526]">
                    <ShoppingBag strokeWidth={2} className="h-3 w-3 text-[#ee5a4f]" />
                    <span>{t.prodAndSat}</span>
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#361c10]">
                    {snapshot.economy.batchesBaked} {t.batches}
                  </div>
                  <div className="text-[10px] text-[#6e4123]">
                    {t.lostCustomers}: {snapshot.economy.customersLost}
                  </div>
                </div>
              </div>

              {snapshot.chainBonus.incomeBonusPct > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#0d9488]/40 bg-[#f0fdfa] px-2.5 py-1 text-[10px] text-[#115e59]">
                  <span className="font-extrabold">
                    {lang === 'en'
                      ? `Multi-City Chain Bonus: +${snapshot.chainBonus.incomeBonusPct}% sales · +${snapshot.chainBonus.prestigeBonusPct}% prestige`
                      : `Bono de Cadena entre Ciudades: +${snapshot.chainBonus.incomeBonusPct}% ingresos · +${snapshot.chainBonus.prestigeBonusPct}% prestigio`}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#0f766e]">
                    {lang === 'en'
                      ? `${snapshot.chainBonus.developedBranches} active branches · ${snapshot.chainBonus.unlockedCities} cities`
                      : `${snapshot.chainBonus.developedBranches} sucursales activas · ${snapshot.chainBonus.unlockedCities} ciudades`}
                  </span>
                </div>
              )}

              {/* Extensión de Turno / Horario Extra (20:00 - 02:00) */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#6366f1]/45 bg-gradient-to-r from-[#eef2ff] via-[#fffdf7] to-[#fef3c7] px-2.5 py-1.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-[#312e81]">
                      {lang === 'es'
                        ? '🌙 Extensión de Turno / Horario Extra (20:00 – 02:00)'
                        : '🌙 Extended Shift / Extra Hours (20:00 – 02:00)'}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.25 text-[9px] font-extrabold ${
                        snapshot.extendedShiftActiveNow
                          ? 'bg-[#4f46e5] text-white'
                          : snapshot.extendedShiftEnabled
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#e2e8f0] text-[#475569]'
                      }`}
                    >
                      {snapshot.extendedShiftActiveNow
                        ? lang === 'es'
                          ? 'EN CURSO AHORA · Flujo Nocturno Alto'
                          : 'ACTIVE NOW · High Night Traffic'
                        : snapshot.extendedShiftEnabled
                          ? lang === 'es'
                            ? 'Programado hoy (20:00–02:00)'
                            : 'Scheduled today (20:00–02:00)'
                          : lang === 'es'
                            ? 'Horario Estándar'
                            : 'Standard Hours'}
                    </span>
                  </div>
                  <p className="text-[9.5px] text-[#4338ca]">
                    {lang === 'es'
                      ? `Mantiene alta llegada de clientes de 20:00 a 02:00 y otorga propina nocturna extra (+$${(1.5 + snapshot.level * 0.35).toFixed(2)}/venta). Costo operativo extra: $${snapshot.extendedShiftDailyCost}/día.`
                      : `Keeps strong customer traffic from 20:00 to 02:00 and grants extra night tips (+$${(1.5 + snapshot.level * 0.35).toFixed(2)}/sale). Extra operating cost: $${snapshot.extendedShiftDailyCost}/day.`}
                  </p>
                </div>
                {onToggleExtendedShift && (
                  <button
                    type="button"
                    disabled={!snapshot.extendedShiftEnabled && snapshot.money < snapshot.extendedShiftDailyCost}
                    onClick={onToggleExtendedShift}
                    className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-extrabold shadow-2xs transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      snapshot.extendedShiftEnabled
                        ? 'border border-[#dc2626]/40 bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca]'
                        : 'bg-gradient-to-b from-[#4f46e5] to-[#3730a3] text-white hover:from-[#6366f1] hover:to-[#4338ca]'
                    }`}
                  >
                    {snapshot.extendedShiftEnabled
                      ? lang === 'es'
                        ? 'Desactivar Turno Extra'
                        : 'Disable Extra Shift'
                      : lang === 'es'
                        ? `Activar Turno Extra ($${snapshot.extendedShiftDailyCost})`
                        : `Activate Extra Shift ($${snapshot.extendedShiftDailyCost})`}
                  </button>
                )}
              </div>

              {/* Espacios para anuncios recompensados AdMob */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#f59e0b]/45 bg-[#fff8dc] px-2 py-1">
                <span className="text-[11px] font-bold text-[#78350f]">
                  {t.adBonusesTitle}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[10.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65]"
                  >
                    <Clapperboard strokeWidth={2} className="h-3 w-3" />
                    <span>{t.adDoubleBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#ffe066] to-[#f4a623] px-2 py-1 text-[10.5px] font-extrabold text-[#471e07] shadow-2xs transition-colors hover:from-[#ffe985] hover:to-[#fbb434]"
                  >
                    <Tv strokeWidth={2} className="h-3 w-3" />
                    <span>{t.adTicketsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCoinShop}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2 py-1 text-[10.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#2dd4bf] hover:to-[#0f766e]"
                  >
                    <BakeryCoinIcon strokeWidth={2} className="h-3 w-3" />
                    <span>{t.buyCoinsBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'achievements' && (
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-1.5 lg:grid-cols-4">
              {snapshot.achievements.slice(pageStart, pageStart + ITEMS_PER_PAGE).map((ach) => {
                const aText = getAchievementText(ach, lang);
                const pct = Math.min(
                  100,
                  Math.round((ach.progress / Math.max(1, ach.target)) * 100),
                );
                const readyToClaim = !ach.claimed && ach.progress >= ach.target;

                return (
                  <div
                    key={ach.id}
                    className={`flex flex-col justify-between rounded-lg border p-1.5 shadow-2xs ${
                      ach.claimed
                        ? 'border-[#10b981]/35 bg-[#ecfdf5]'
                        : readyToClaim
                          ? 'border-[#f59e0b]/65 bg-[#fff8dc]'
                          : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="min-w-0 flex-1 text-[11px] leading-tight font-bold break-words text-[#361c10]">
                          {aText.title}
                        </span>
                        <span className="font-mono-tabular shrink-0 text-[10px] font-bold text-[#6e4123]">
                          {ach.progress}/{ach.target}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#784625]">
                        {aText.description}
                      </p>

                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#efe2f8]">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            ach.claimed
                              ? 'bg-gradient-to-r from-[#10b981] to-[#059669]'
                              : readyToClaim
                                ? 'bg-gradient-to-r from-[#fbbf24] to-[#f59e0b]'
                                : 'bg-gradient-to-r from-[#8b5cf6] to-[#fbbf24]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-1.5">
                      <div className="font-mono-tabular flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
                        {ach.rewardMoney > 0 && (
                          <span className="text-[#047857]">+${ach.rewardMoney}</span>
                        )}
                        {ach.rewardXp > 0 && (
                          <span className="text-[#7c3aed]">+{ach.rewardXp} XP</span>
                        )}
                        {ach.rewardTickets > 0 && (
                          <span className="text-[#b45309]">
                            +{ach.rewardTickets}{' '}
                            {ach.rewardTickets > 1 ? c.ticketPlural : c.ticketSingular}
                          </span>
                        )}
                      </div>

                      {ach.claimed ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#d1fae5] px-1.5 py-0.5 text-[10px] font-bold text-[#065f46]">
                          <Check className="h-2.5 w-2.5" />
                          <span>{c.completed}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!readyToClaim}
                          onClick={() => onClaimAchievement(ach.id)}
                          className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                            readyToClaim
                              ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-2xs hover:from-[#1ed08c] hover:to-[#058c65]'
                              : 'cursor-not-allowed bg-[#f3e6d3] text-[#9a785c]'
                          }`}
                        >
                          {readyToClaim ? c.claim : c.inProgress}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'staff' && (() => {
            const staffSecurityLocked = snapshot.level < STAFF_SECURITY_UNLOCK_LEVEL;
            const hasEspressoMachine = hasOwnedShopBaseItem(
              snapshot.ownedShopItems,
              'machEspressoBarista',
            );
            const principalCards: Array<{
              id: PrincipalBakerId;
              hired: boolean;
              hireRole: StaffRole;
              hireCost: number;
              nameEs: string;
              nameEn: string;
              roleEs: string;
              roleEn: string;
            }> = [
              {
                id: 'master_cashier',
                hired: snapshot.hasCashierStaff,
                hireRole: 'waiter',
                hireCost: STAFF_HIRE_COSTS.waiter,
                nameEs: 'Cajero / Recepcionista (3D)',
                nameEn: 'Cashier / Receptionist (3D)',
                roleEs: 'Caja / Recepción: cobra automáticamente en mostrador (1.50s → 0.62s)',
                roleEn: 'Register: auto-serves counter checkout (1.50s → 0.62s)',
              },
              {
                id: 'master_baker',
                hired: snapshot.hasBakerStaff,
                hireRole: 'baker',
                hireCost: STAFF_HIRE_COSTS.baker,
                nameEs: 'Panadero de Hornos (3D)',
                nameEn: 'Oven Baker (3D)',
                roleEs: 'Hornos: hornea automáticamente (1.50s → 0.62s/pan) y abastece vitrinas',
                roleEn: 'Ovens: auto-bakes in idle ovens (1.50s → 0.62s/loaf) & restocks',
              },
              {
                id: 'master_barista',
                hired: snapshot.hasBaristaStaff,
                hireRole: 'barista',
                hireCost: STAFF_HIRE_COSTS.barista,
                nameEs: 'Barista / Encargado de Cafetería',
                nameEn: 'Barista / Coffee Station Manager',
                roleEs: 'Cafetería / Espresso: prepara bebidas de café y sube ticket promedio',
                roleEn: 'Espresso Station: brews specialty coffee & boosts average ticket',
              },
            ];
            const serverMember = snapshot.hiredStaff.find((s) => s.role === 'server');
            const cleanerMember = snapshot.hiredStaff.find((s) => s.role === 'cleaner');
            const promoterMember = snapshot.hiredStaff.find((s) => s.role === 'promoter');
            const cleanPct = Math.round(snapshot.cleanliness ?? 100);
            const cleanTierText =
              cleanPct >= 85
                ? lang === 'es'
                  ? '+3 pts Propinas'
                  : '+3 pts Tips'
                : cleanPct < 40
                  ? lang === 'es'
                    ? '-4 pts Propinas'
                    : '-4 pts Tips'
                  : cleanPct < 60
                    ? lang === 'es'
                      ? '-2 pts Propinas'
                      : '-2 pts Tips'
                    : lang === 'es'
                      ? '+1 pt Higiene'
                      : '+1 pt Hygiene';
            const activePromoterSkin =
              PROMOTER_SKINS_CATALOG.find((s) => s.id === snapshot.promoterSkinId) ??
              PROMOTER_SKINS_CATALOG[0];
            const promoterCurLv = promoterMember?.level ?? 1;
            const promoterCurPts =
              4 + (promoterCurLv - 1) * 4 + (activePromoterSkin.trafficPts ?? 2);
            const promoterNextPts =
              promoterCurLv < 5 ? promoterCurPts + 4 : null;

            const serverCurLv = serverMember?.level ?? 1;
            const serverCurPts = serverCurLv * 3;
            const serverNextPts = serverCurLv < 5 ? (serverCurLv + 1) * 3 : null;

            const cleanerCurLv = cleanerMember?.level ?? 1;
            const cleanerCurPts = cleanerCurLv * 3;
            const cleanerNextPts = cleanerCurLv < 5 ? (cleanerCurLv + 1) * 3 : null;

            const staffEnergyPct = Math.round(snapshot.staffEnergy ?? 100);
            const staffSpeedPct = Math.round((snapshot.staffSpeedMultiplier ?? 1) * 100);
            const boostSec = snapshot.staffMoraleBoostSeconds ?? 0;
            const queueLoadCount = (snapshot.queueLength ?? 0) + (snapshot.waitingCounterCount ?? 0);
            const moodLabelEs =
              boostSec > 0
                ? `☕ ¡Inspirados! (${staffSpeedPct}% vel. · ${boostSec}s)`
                : snapshot.staffMood === 'optimal'
                  ? `😊 Ritmo Óptimo (${staffSpeedPct}% vel.)`
                  : snapshot.staffMood === 'steady'
                    ? `🙂 Ritmo Estable (${staffSpeedPct}% vel.)`
                    : `😓 Cansados (${staffSpeedPct}% vel.)`;
            const moodLabelEn =
              boostSec > 0
                ? `☕ Energized! (${staffSpeedPct}% spd · ${boostSec}s)`
                : snapshot.staffMood === 'optimal'
                  ? `😊 Optimal Pace (${staffSpeedPct}% spd)`
                  : snapshot.staffMood === 'steady'
                    ? `🙂 Steady Pace (${staffSpeedPct}% spd)`
                    : `😓 Tired (${staffSpeedPct}% spd)`;
            const moodBadgeClass =
              boostSec > 0 || snapshot.staffMood === 'optimal'
                ? 'bg-[#dcfce7] text-[#15803d]'
                : snapshot.staffMood === 'steady'
                  ? 'bg-[#fef3c7] text-[#b45309]'
                  : 'bg-[#fee2e2] text-[#b91c1c]';

            return (
            <div className="flex flex-col gap-1.5">
              {/* PANEL DE ENERGÍA Y ÁNIMO DEL PERSONAL + EXTENSIÓN DE TURNO / HORARIO EXTRA */}
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {/* 1. Energía y Ánimo del Personal Contratado */}
                <div className="rounded-lg border border-[#10b981]/55 bg-gradient-to-r from-[#f0fdf4] via-[#fffdf7] to-[#fef3c7] p-1.5 text-[10.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex items-center gap-1 font-extrabold text-[#065f46]">
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                      <span>
                        {lang === 'es'
                          ? 'Energía y Ánimo del Personal'
                          : 'Hired Staff Energy & Morale'}
                      </span>
                    </div>
                    <span className={`font-mono-tabular rounded px-1.5 py-0.25 text-[9px] font-extrabold ${moodBadgeClass}`}>
                      {lang === 'es' ? moodLabelEs : moodLabelEn}
                    </span>
                  </div>

                  {/* Barra de Energía 0-100% */}
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          staffEnergyPct >= 78
                            ? 'bg-gradient-to-r from-[#10b981] to-[#059669]'
                            : staffEnergyPct >= 55
                              ? 'bg-gradient-to-r from-[#f59e0b] to-[#d97706]'
                              : 'bg-gradient-to-r from-[#ef4444] to-[#dc2626]'
                        }`}
                        style={{ width: `${staffEnergyPct}%` }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[9.5px] font-black text-[#361c10]">
                      {staffEnergyPct}%
                    </span>
                  </div>

                  {/* Factores activos: Limpieza, Cierre Diario, Filas */}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                    <div className="flex flex-wrap items-center gap-1 text-[8.5px] font-bold">
                      <span
                        className={`rounded px-1 py-0.2 ${
                          cleanPct >= 75
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#fee2e2] text-[#b91c1c]'
                        }`}
                      >
                        {lang === 'es' ? `Limpieza ${cleanPct}%` : `Clean ${cleanPct}%`}
                      </span>
                      <span
                        className={`rounded px-1 py-0.2 ${
                          !snapshot.staffLastDayInRed
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#fee2e2] text-[#b91c1c]'
                        }`}
                      >
                        {snapshot.staffLastDayInRed
                          ? lang === 'es'
                            ? 'Último cierre: Números rojos'
                            : 'Last close: In the red'
                          : lang === 'es'
                            ? 'Cierre positivo'
                            : 'Positive close'}
                      </span>
                      <span
                        className={`rounded px-1 py-0.2 ${
                          queueLoadCount <= 3
                            ? 'bg-[#e0f2fe] text-[#0369a1]'
                            : 'bg-[#fef3c7] text-[#b45309]'
                        }`}
                      >
                        {lang === 'es' ? `Fila: ${queueLoadCount}` : `Queue: ${queueLoadCount}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {onCleanBakery &&
                        ((snapshot.hygieneState?.effectiveCleanliness ?? cleanPct) < 88 ||
                          (snapshot.hygieneState?.dirtyTablesCount ?? 0) > 0) && (
                        <button
                          type="button"
                          onClick={onCleanBakery}
                          className="cursor-pointer rounded border border-[#10b981]/50 bg-white px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#047857] hover:bg-[#ecfdf5]"
                        >
                          {lang === 'es' ? '✨ Limpiar' : '✨ Clean'}
                        </button>
                      )}
                      {onBoostStaffMorale && (
                        <button
                          type="button"
                          disabled={snapshot.money < snapshot.staffBreakCost}
                          onClick={onBoostStaffMorale}
                          className="cursor-pointer rounded-md bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-2 py-0.5 text-[9px] font-extrabold text-white shadow-2xs hover:from-[#fbbf24] hover:to-[#b45309] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {lang === 'es'
                            ? `☕ Dar Respiro / Café ($${snapshot.staffBreakCost})`
                            : `☕ Coffee Break ($${snapshot.staffBreakCost})`}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Extensión de Turno / Horario de Atención (20:00 – 02:00) */}
                <div className="flex flex-col justify-between rounded-lg border border-[#6366f1]/50 bg-gradient-to-r from-[#eef2ff] via-[#fffdf7] to-[#fef3c7] p-1.5 text-[10.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-extrabold text-[#312e81]">
                      {lang === 'es'
                        ? '🌙 Extensión de Turno (20:00 – 02:00)'
                        : '🌙 Extended Shift (20:00 – 02:00)'}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.25 text-[8.5px] font-extrabold ${
                        snapshot.extendedShiftActiveNow
                          ? 'bg-[#4f46e5] text-white'
                          : snapshot.extendedShiftEnabled
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#e2e8f0] text-[#475569]'
                      }`}
                    >
                      {snapshot.extendedShiftActiveNow
                        ? lang === 'es'
                          ? 'Activo ahora · +Clientes'
                          : 'Active now · +Guests'
                        : snapshot.extendedShiftEnabled
                          ? lang === 'es'
                            ? 'Programado 20:00–02:00'
                            : 'Scheduled 20:00–02:00'
                          : lang === 'es'
                            ? 'Horario Normal'
                            : 'Standard Hours'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] leading-snug text-[#4338ca]">
                    {lang === 'es'
                      ? `Atiende clientes en horario nocturno extendido con flujo alto y propina extra (+$${(1.5 + snapshot.level * 0.35).toFixed(2)}/venta). Costo operativo: $${snapshot.extendedShiftDailyCost}/día.`
                      : `Serve late-night guests with strong demand and extra night tips (+$${(1.5 + snapshot.level * 0.35).toFixed(2)}/sale). Extra cost: $${snapshot.extendedShiftDailyCost}/day.`}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <span className="font-mono-tabular text-[8.5px] font-bold text-[#3730a3]">
                      {lang === 'es'
                        ? `Hora actual: ${snapshot.clockTimeStr}`
                        : `Current time: ${snapshot.clockTimeStr}`}
                    </span>
                    {onToggleExtendedShift && (
                      <button
                        type="button"
                        disabled={!snapshot.extendedShiftEnabled && snapshot.money < snapshot.extendedShiftDailyCost}
                        onClick={onToggleExtendedShift}
                        className={`cursor-pointer rounded-md px-2 py-0.5 text-[9px] font-extrabold shadow-2xs transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                          snapshot.extendedShiftEnabled
                            ? 'border border-[#dc2626]/40 bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca]'
                            : 'bg-gradient-to-b from-[#4f46e5] to-[#3730a3] text-white hover:from-[#6366f1] hover:to-[#4338ca]'
                        }`}
                      >
                        {snapshot.extendedShiftEnabled
                          ? lang === 'es'
                            ? 'Desactivar Turno Extra'
                            : 'Disable Extra Shift'
                          : lang === 'es'
                            ? `Activar Turno ($${snapshot.extendedShiftDailyCost})`
                            : `Activate Shift ($${snapshot.extendedShiftDailyCost})`}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* CONTRATACIÓN DE CAJERO, PANADERO Y BARISTA DE CAFETERÍA + MEJORAS POR PUNTOS */}
              <div className="rounded-lg border border-[#f59e0b]/60 bg-[#fff9eb] p-1.5 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-extrabold text-[#4e2612]">
                    {lang === 'es'
                      ? 'Equipo Principal y Cafetería (Tócales en 3D · Mejoras por Puntos)'
                      : 'Core Staff & Coffee Bar (Tap in 3D · Clear Point Upgrades)'}
                  </span>
                  <span className="rounded bg-[#fef3c7] px-1.5 py-0.25 text-[9px] font-extrabold text-[#92400e]">
                    {lang === 'es' ? 'Progresión Nv. 1–10 (+pts)' : 'Lv. 1–10 Point Upgrades'}
                  </span>
                </div>
                <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {principalCards.map((card) => {
                    const prof =
                      snapshot.principalBakers[card.id] ?? {
                        id: card.id,
                        speedLevel: 1,
                        carryLevel: 1,
                        charismaLevel: 1,
                        uniformStyle: 'match_skin' as BakerUniformStyleId,
                      };
                    const isBakerCard = card.id === 'master_baker';
                    const isBaristaCard = card.id === 'master_barista';
                    const skills: Array<{
                      key: 'speedLevel' | 'carryLevel' | 'charismaLevel';
                      labelEs: string;
                      labelEn: string;
                    }> = isBakerCard
                      ? [
                          {
                            key: 'speedLevel',
                            labelEs: 'Vel. Horneo',
                            labelEn: 'Bake Speed',
                          },
                          {
                            key: 'carryLevel',
                            labelEs: 'Cap. Charola',
                            labelEn: 'Tray Cap.',
                          },
                          {
                            key: 'charismaLevel',
                            labelEs: 'Pan Dorado',
                            labelEn: 'Artisan Gold',
                          },
                        ]
                      : isBaristaCard
                        ? [
                            {
                              key: 'speedLevel',
                              labelEs: 'Extracción',
                              labelEn: 'Brew Speed',
                            },
                            {
                              key: 'carryLevel',
                              labelEs: 'Ticket Café',
                              labelEn: 'Cafe Ticket',
                            },
                            {
                              key: 'charismaLevel',
                              labelEs: 'Arte Latte',
                              labelEn: 'Latte Tips',
                            },
                          ]
                        : [
                            {
                              key: 'speedLevel',
                              labelEs: 'Vel. Cobro',
                              labelEn: 'Checkout',
                            },
                            {
                              key: 'charismaLevel',
                              labelEs: 'Propinas',
                              labelEn: 'Tip Bonus',
                            },
                            {
                              key: 'carryLevel',
                              labelEs: 'Paciencia',
                              labelEn: 'Patience',
                            },
                          ];

                    return (
                      <div
                        key={card.id}
                        className={`rounded-md border p-1.5 ${
                          card.hired
                            ? 'border-[#10b981]/55 bg-[#fffcf5]'
                            : 'border-[#e6be82]/70 bg-[#fff8eb]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <StaffRoleIllustration
                            role={card.id}
                            className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 font-extrabold text-[#361c10]">
                              <span className="truncate">
                                {lang === 'es' ? card.nameEs : card.nameEn}
                              </span>
                            </div>
                            <p className="line-clamp-2 text-[9.5px] leading-tight text-[#784625]">
                              {lang === 'es' ? card.roleEs : card.roleEn}
                            </p>
                          </div>
                          {card.hired ? (
                            <div className="flex shrink-0 flex-col items-end gap-0.5">
                              <span className="inline-flex items-center gap-0.5 rounded bg-[#dcfce7] px-1 py-0.25 text-[9px] font-extrabold text-[#15803d]">
                                <Check strokeWidth={2.25} className="h-2.5 w-2.5 shrink-0" />
                                <span>
                                  {lang === 'es'
                                    ? `Nv.${prof.speedLevel + prof.carryLevel + prof.charismaLevel}/30`
                                    : `Lv.${prof.speedLevel + prof.carryLevel + prof.charismaLevel}/30`}
                                </span>
                              </span>
                              <span className="rounded bg-[#e0f2fe] px-1 py-0.2 text-[8.5px] font-extrabold text-[#0369a1]">
                                {isBakerCard
                                  ? snapshot.staffVisualState.bakerTask === 'baking'
                                    ? lang === 'es'
                                      ? `${getBakerSecondsPerBread(prof.speedLevel).toFixed(2)}s · Horneo`
                                      : `${getBakerSecondsPerBread(prof.speedLevel).toFixed(2)}s · Baking`
                                    : lang === 'es'
                                      ? 'Activo'
                                      : 'Active'
                                  : isBaristaCard
                                    ? snapshot.staffVisualState.baristaTask === 'brewing'
                                      ? lang === 'es'
                                        ? `${getBaristaBrewSeconds(prof.speedLevel).toFixed(2)}s · Espresso`
                                        : `${getBaristaBrewSeconds(prof.speedLevel).toFixed(2)}s · Brewing`
                                      : lang === 'es'
                                        ? 'En cafetería'
                                        : 'At coffee bar'
                                    : snapshot.staffVisualState.cashierTask === 'counter'
                                      ? lang === 'es'
                                        ? `${getCashierServeSeconds(prof.speedLevel).toFixed(2)}s · Caja`
                                        : `${getCashierServeSeconds(prof.speedLevel).toFixed(2)}s · Checkout`
                                      : lang === 'es'
                                        ? 'En caja'
                                        : 'At register'}
                              </span>
                              <span className={`font-mono-tabular rounded px-1 py-0.15 text-[8px] font-extrabold ${moodBadgeClass}`}>
                                {lang === 'es'
                                  ? `Ánimo ${staffEnergyPct}% (${staffSpeedPct}%)`
                                  : `Energy ${staffEnergyPct}% (${staffSpeedPct}%)`}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={snapshot.money < card.hireCost}
                              onClick={() => onHireStaff(card.hireRole)}
                              className="min-h-[28px] shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#10b981] to-[#047857] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {lang === 'es'
                                ? `Contratar ($${card.hireCost})`
                                : `Hire ($${card.hireCost})`}
                            </button>
                          )}
                        </div>

                        {isBaristaCard && (
                          <div className="mt-1 flex items-center justify-between rounded bg-[#fef3c7] px-1.5 py-0.5 text-[8.5px] font-bold text-[#92400e]">
                            <span>
                              {hasEspressoMachine
                                ? lang === 'es'
                                  ? '☕ Máquina Espresso activa en local'
                                  : '☕ Espresso Machine active in shop'
                                : lang === 'es'
                                  ? '☕ Estación: Máquina de Cafetería / Espresso'
                                  : '☕ Workstation: Coffee / Espresso Machine'}
                            </span>
                            {!hasEspressoMachine && (
                              <button
                                type="button"
                                onClick={onOpenCoinShop}
                                className="cursor-pointer rounded bg-[#d97706] px-1.5 py-0.25 text-[8px] font-extrabold text-white hover:bg-[#b45309]"
                              >
                                {lang === 'es' ? 'Ver Máquina' : 'Get Machine'}
                              </button>
                            )}
                          </div>
                        )}

                        {card.hired ? (
                          <>
                            <div className="mt-1 grid grid-cols-3 gap-1">
                              {skills.map((sk) => {
                                const lv = prof[sk.key];
                                const cost = getPrincipalSkillUpgradeCost(lv);
                                const maxed = cost === null || lv >= MAX_PRINCIPAL_SKILL_LEVEL;
                                const canBuy = !maxed && snapshot.money >= (cost ?? 0);
                                const ptsInfo = getPrincipalSkillPointsInfo(card.id, sk.key, lv);
                                return (
                                  <button
                                    key={sk.key}
                                    type="button"
                                    disabled={maxed || !canBuy || !onUpgradePrincipalBaker}
                                    onClick={() => onUpgradePrincipalBaker?.(card.id, sk.key)}
                                    title={
                                      ptsInfo.nextPts !== null
                                        ? lang === 'es'
                                          ? `Actual: +${ptsInfo.currentPts} pts → Sig. nivel: +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
                                          : `Current: +${ptsInfo.currentPts} pts → Next level: +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
                                        : lang === 'es'
                                          ? 'Nivel máximo alcanzado'
                                          : 'Max level reached'
                                    }
                                    className="flex min-h-[32px] cursor-pointer flex-col items-center justify-center rounded-md border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center transition-colors hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                                      {lang === 'es' ? sk.labelEs : sk.labelEn} (Nv.{lv})
                                    </span>
                                    <span className="font-mono-tabular text-[8.5px] font-extrabold text-[#0f766e]">
                                      +{ptsInfo.currentPts} pts
                                      {ptsInfo.nextPts !== null ? ` → +${ptsInfo.nextPts}` : ''}
                                    </span>
                                    <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                                      {maxed
                                        ? lang === 'es'
                                          ? 'MÁX'
                                          : 'MAX'
                                        : `$${cost} (+${ptsInfo.deltaPts} pts)`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                              <div className="flex flex-wrap items-center gap-0.5">
                                <span className="text-[9px] font-bold text-[#784625]">
                                  {lang === 'es' ? 'Uniforme:' : 'Uniform:'}
                                </span>
                                {BAKER_UNIFORM_STYLES.map((st) => {
                                  const active = prof.uniformStyle === st.id;
                                  return (
                                    <button
                                      key={st.id}
                                      type="button"
                                      onClick={() => onSetPrincipalBakerUniform?.(card.id, st.id)}
                                      title={lang === 'es' ? st.nameEs : st.nameEn}
                                      className={`flex cursor-pointer items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold transition-colors ${
                                        active
                                          ? 'bg-[#5a2813] text-[#ffd24c]'
                                          : 'bg-[#fff2dc] text-[#5a2813] hover:bg-[#ffe4b5]'
                                      }`}
                                    >
                                      <span
                                        className="h-2 w-2 rounded-full border border-black/25"
                                        style={{ backgroundColor: st.swatchHex }}
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                              {onInspectEmployee && (
                                <button
                                  type="button"
                                  onClick={() => onInspectEmployee(card.id)}
                                  className="cursor-pointer rounded border border-[#d97706]/50 bg-[#fef3c7] px-1.5 py-0.25 text-[9px] font-extrabold text-[#92400e] hover:bg-[#fde68a]"
                                >
                                  {lang === 'es' ? 'Ficha 3D' : '3D card'}
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="mt-1 rounded border border-dashed border-[#e4b674]/70 bg-[#fffcf5] px-1.5 py-0.5 text-[9px] font-semibold text-[#784625]">
                            {card.id === 'master_cashier'
                              ? lang === 'es'
                                ? 'Base: +2 pts Velocidad · +3 pts Propinas · +2 pts Paciencia'
                                : 'Base: +2 pts Speed · +3 pts Tips · +2 pts Patience'
                              : card.id === 'master_barista'
                                ? lang === 'es'
                                  ? 'Base: +2 pts Velocidad · +3 pts Ticket Café · +3 pts Propinas'
                                  : 'Base: +2 pts Speed · +3 pts Cafe Ticket · +3 pts Tips'
                                : lang === 'es'
                                  ? 'Base: +2 pts Velocidad · +3 pts Capacidad · +3 pts Calidad'
                                  : 'Base: +2 pts Speed · +3 pts Capacity · +3 pts Quality'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ESTACIONES ESPECIALIZADAS: SALÓN (MESERO), LIMPIEZA (ASEO) Y EXTERIOR (PROMOTOR CON BOTARGA) */}
              <div className="rounded-lg border border-[#e0a863]/65 bg-[#fffaf0] p-1.5 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-extrabold text-[#4e2612]">
                    {lang === 'es'
                      ? 'Estaciones de Trabajo y Roles 3D'
                      : '3D Workstations & Specialized Roles'}
                  </span>
                  <span className="rounded bg-[#fef3c7] px-1.5 py-0.25 text-[9px] font-extrabold text-[#92400e]">
                    {lang === 'es'
                      ? 'Salón · Limpieza · Exterior'
                      : 'Floor · Cleaning · Street'}
                  </span>
                </div>

                <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {/* Estación 1: Salón / Mesas -> Mesero */}
                  <div
                    className={`flex flex-col justify-between rounded-md border p-1.5 ${
                      serverMember
                        ? 'border-[#10b981]/55 bg-[#fffcf5]'
                        : 'border-[#e6be82]/70 bg-[#fff8eb]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <StaffRoleIllustration
                        role="server"
                        className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <span className="inline-block rounded bg-[#e0f2fe] px-1 py-0.2 text-[8.5px] font-extrabold text-[#0369a1]">
                              {lang === 'es' ? 'Salón y Mesas' : 'Dining Room'}
                            </span>
                            <div className="mt-0.5 flex items-center gap-1 font-extrabold text-[#361c10]">
                              <span className="truncate">
                                {lang === 'es' ? 'Mesero de Salón' : 'Table Server'}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono-tabular shrink-0 rounded bg-[#dcfce7] px-1 py-0.25 text-[8.5px] font-extrabold text-[#15803d]">
                            +{serverCurPts} pts {lang === 'es' ? 'Propinas' : 'Tips'}
                            {serverNextPts ? ` → +${serverNextPts}` : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-[#784625]">
                          {lang === 'es'
                            ? 'Atiende mesas, recoge billetes y sirve pedidos (+3 pts Propinas por nivel).'
                            : 'Delivers table orders & collects cash piles (+3 pts Tips per level).'}
                        </p>
                      </div>
                    </div>
                    {serverMember && onUpgradeStaffSkill && (() => {
                      const spdLv = serverMember.speedLevel ?? serverMember.level ?? 1;
                      const capLv = serverMember.capacityLevel ?? serverMember.level ?? 1;
                      const spdCost = getHelperSkillUpgradeCost(spdLv, STAFF_HIRE_COSTS.server);
                      const capCost = getHelperSkillUpgradeCost(capLv, STAFF_HIRE_COSTS.server);
                      return (
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={spdCost === null || spdLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (spdCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(serverMember.id, 'speed')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Velocidad (Nv.${spdLv})` : `Speed (Lv.${spdLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {spdCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${spdCost} (+15% vel.)`}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={capCost === null || capLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (capCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(serverMember.id, 'capacity')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Capacidad (Nv.${capLv})` : `Capacity (Lv.${capLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {capCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${capCost} (+1 bandeja)`}
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                      {serverMember ? (
                        <>
                          <span className="rounded bg-[#e0f2fe] px-1 py-0.2 text-[8.5px] font-bold text-[#0369a1]">
                            {lang === 'es'
                              ? `Nv.${serverMember.level}/5 · Ánimo ${staffEnergyPct}% (${staffSpeedPct}%)`
                              : `Lv.${serverMember.level}/5 · Energy ${staffEnergyPct}% (${staffSpeedPct}%)`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={serverMember.level >= 5}
                              onClick={() => onTrainStaff(serverMember.id)}
                              className="cursor-pointer rounded bg-[#e0f2fe] px-1.5 py-0.5 text-[9px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {serverMember.level >= 5
                                ? lang === 'es'
                                  ? 'Máx'
                                  : 'Max'
                                : `${t.train} (+3 pts · $${Math.round(serverMember.hiredCost * 0.65 * serverMember.level)})`}
                            </button>
                            <button
                              type="button"
                              onClick={() => onFireStaff(serverMember.id)}
                              className="cursor-pointer rounded bg-[#fee2e2] px-1.5 py-0.5 text-[9px] font-bold text-[#b91c1c] hover:bg-[#fecaca]"
                            >
                              {t.fire}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-[8.5px] font-semibold text-[#047857]">
                            {lang === 'es'
                              ? 'Base: +3 pts Propinas · +2 pts Velocidad'
                              : 'Base: +3 pts Tips · +2 pts Speed'}
                          </span>
                          <button
                            type="button"
                            disabled={snapshot.money < STAFF_HIRE_COSTS.server}
                            onClick={() => onHireStaff('server')}
                            className="min-h-[26px] shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#10b981] to-[#047857] px-2 py-0.5 text-[9.5px] font-extrabold text-white shadow-xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {lang === 'es'
                              ? `Contratar ($${STAFF_HIRE_COSTS.server})`
                              : `Hire ($${STAFF_HIRE_COSTS.server})`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Estación 2: Limpieza -> Personal de Aseo */}
                  <div
                    className={`flex flex-col justify-between rounded-md border p-1.5 ${
                      cleanerMember
                        ? 'border-[#10b981]/55 bg-[#fffcf5]'
                        : 'border-[#e6be82]/70 bg-[#fff8eb]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <StaffRoleIllustration
                        role="cleaner"
                        className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <span className="inline-block rounded bg-[#dcfce7] px-1 py-0.2 text-[8.5px] font-extrabold text-[#15803d]">
                              {lang === 'es' ? 'Limpieza 3D' : 'Cleaning 3D'}
                            </span>
                            <div className="mt-0.5 flex items-center gap-1 font-extrabold text-[#361c10]">
                              <span className="truncate">
                                {lang === 'es' ? 'Personal de Aseo' : 'Bakery Cleaner'}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`font-mono-tabular shrink-0 rounded px-1 py-0.25 text-[8.5px] font-extrabold ${
                              cleanPct >= 85
                                ? 'bg-[#dcfce7] text-[#15803d]'
                                : cleanPct < 60
                                  ? 'bg-[#fee2e2] text-[#b91c1c]'
                                  : 'bg-[#fef3c7] text-[#b45309]'
                            }`}
                          >
                            +{cleanerCurPts} pts{cleanerNextPts ? ` → +${cleanerNextPts}` : ''} · {cleanTierText}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-[#784625]">
                          {lang === 'es'
                            ? 'Barre migas del suelo y estaciones (+3 pts Higiene/Confort por nivel).'
                            : 'Sweeps floor & station crumbs (+3 pts Hygiene/Comfort per level).'}
                        </p>
                      </div>
                    </div>
                    {cleanerMember && onUpgradeStaffSkill && (() => {
                      const spdLv = cleanerMember.speedLevel ?? cleanerMember.level ?? 1;
                      const capLv = cleanerMember.capacityLevel ?? cleanerMember.level ?? 1;
                      const spdCost = getHelperSkillUpgradeCost(spdLv, STAFF_HIRE_COSTS.cleaner);
                      const capCost = getHelperSkillUpgradeCost(capLv, STAFF_HIRE_COSTS.cleaner);
                      return (
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={spdCost === null || spdLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (spdCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(cleanerMember.id, 'speed')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Velocidad (Nv.${spdLv})` : `Speed (Lv.${spdLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {spdCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${spdCost} (+15% vel.)`}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={capCost === null || capLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (capCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(cleanerMember.id, 'capacity')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Capacidad (Nv.${capLv})` : `Capacity (Lv.${capLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {capCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${capCost} (+Alcance)`}
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                      {cleanerMember ? (
                        <>
                          <span className="rounded bg-[#dcfce7] px-1 py-0.2 text-[8.5px] font-bold text-[#15803d]">
                            {snapshot.staffVisualState.cleanerTask === 'cleaning'
                              ? lang === 'es'
                                ? `Barriendo · ${staffEnergyPct}%`
                                : `Sweeping · ${staffEnergyPct}%`
                              : lang === 'es'
                                ? `Nv.${cleanerMember.level}/5 · Ánimo ${staffEnergyPct}%`
                                : `Lv.${cleanerMember.level}/5 · Energy ${staffEnergyPct}%`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={cleanerMember.level >= 5}
                              onClick={() => onTrainStaff(cleanerMember.id)}
                              className="cursor-pointer rounded bg-[#e0f2fe] px-1.5 py-0.5 text-[9px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {cleanerMember.level >= 5
                                ? lang === 'es'
                                  ? 'Máx'
                                  : 'Max'
                                : `${t.train} (+3 pts · $${Math.round(cleanerMember.hiredCost * 0.65 * cleanerMember.level)})`}
                            </button>
                            <button
                              type="button"
                              onClick={() => onFireStaff(cleanerMember.id)}
                              className="cursor-pointer rounded bg-[#fee2e2] px-1.5 py-0.5 text-[9px] font-bold text-[#b91c1c] hover:bg-[#fecaca]"
                            >
                              {t.fire}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          {onCleanBakery &&
                          ((snapshot.hygieneState?.effectiveCleanliness ?? cleanPct) < 98 ||
                            (snapshot.hygieneState?.dirtyTablesCount ?? 0) > 0) ? (
                            <button
                              type="button"
                              onClick={onCleanBakery}
                              className="cursor-pointer rounded border border-[#10b981]/55 bg-[#ecfdf5] px-1.5 py-0.5 text-[9px] font-extrabold text-[#047857] hover:bg-[#d1fae5]"
                            >
                              {lang === 'es' ? 'Limpiar ahora' : 'Clean now'}
                            </button>
                          ) : (
                            <span className="text-[8.5px] font-semibold text-[#047857]">
                              {lang === 'es' ? 'Base: +3 pts Higiene' : 'Base: +3 pts Hygiene'}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={snapshot.money < STAFF_HIRE_COSTS.cleaner}
                            onClick={() => onHireStaff('cleaner')}
                            className="min-h-[26px] shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#10b981] to-[#047857] px-2 py-0.5 text-[9.5px] font-extrabold text-white shadow-xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {lang === 'es'
                              ? `Contratar ($${STAFF_HIRE_COSTS.cleaner})`
                              : `Hire ($${STAFF_HIRE_COSTS.cleaner})`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Estación 3: Exterior -> Promotor con Botarga */}
                  <div
                    className={`flex flex-col justify-between rounded-md border p-1.5 ${
                      promoterMember
                        ? 'border-[#f59e0b]/70 bg-[#fffcf5]'
                        : 'border-[#e6be82]/70 bg-[#fff8eb]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <StaffRoleIllustration
                        role="promoter"
                        skinId={snapshot.promoterSkinId}
                        className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <span className="inline-block rounded bg-[#fef3c7] px-1 py-0.2 text-[8.5px] font-extrabold text-[#b45309]">
                              {lang === 'es' ? 'Exterior · Acera' : 'Street Front'}
                            </span>
                            <div className="mt-0.5 flex items-center gap-1 font-extrabold text-[#361c10]">
                              <span className="truncate">
                                {lang === 'es' ? 'Promotor Exterior' : 'Street Promoter'}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1 py-0.25 text-[8.5px] font-extrabold text-[#92400e]">
                            +{promoterCurPts} pts {lang === 'es' ? 'Popularidad' : 'Popularity'}
                            {promoterNextPts ? ` → +${promoterNextPts}` : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[9.5px] leading-snug text-[#784625]">
                          {lang === 'es'
                            ? 'Anima en la entrada con botarga 3D (+4 pts Popularidad/Confort por nivel).'
                            : 'Draws extra street shoppers outside in 3D (+4 pts Popularity per level).'}
                        </p>
                      </div>
                    </div>
                    {promoterMember && onUpgradeStaffSkill && (() => {
                      const spdLv = promoterMember.speedLevel ?? promoterMember.level ?? 1;
                      const capLv = promoterMember.capacityLevel ?? promoterMember.level ?? 1;
                      const spdCost = getHelperSkillUpgradeCost(spdLv, STAFF_HIRE_COSTS.promoter);
                      const capCost = getHelperSkillUpgradeCost(capLv, STAFF_HIRE_COSTS.promoter);
                      return (
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            disabled={spdCost === null || spdLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (spdCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(promoterMember.id, 'speed')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Velocidad (Nv.${spdLv})` : `Speed (Lv.${spdLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {spdCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${spdCost} (+Ritmo)`}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={capCost === null || capLv >= MAX_HELPER_SKILL_LEVEL || snapshot.money < (capCost ?? 0)}
                            onClick={() => onUpgradeStaffSkill(promoterMember.id, 'capacity')}
                            className="flex cursor-pointer flex-col items-center rounded border border-[#e4b674] bg-[#fff4dd] px-1 py-0.5 text-center hover:bg-[#ffe8bd] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <span className="text-[8.5px] font-extrabold text-[#5a2813]">
                              {lang === 'es' ? `Capacidad (Nv.${capLv})` : `Capacity (Lv.${capLv})`}
                            </span>
                            <span className="font-mono-tabular text-[8.5px] font-black text-[#047857]">
                              {capCost === null ? (lang === 'es' ? 'MÁX' : 'MAX') : `$${capCost} (+Clientes)`}
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                      {promoterMember ? (
                        <>
                          <span className="rounded bg-[#fef3c7] px-1 py-0.2 text-[8.5px] font-bold text-[#92400e]">
                            {lang === 'es'
                              ? `Nv.${promoterMember.level}/5 · Ánimo ${staffEnergyPct}% (${staffSpeedPct}%)`
                              : `Lv.${promoterMember.level}/5 · Energy ${staffEnergyPct}% (${staffSpeedPct}%)`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={promoterMember.level >= 5}
                              onClick={() => onTrainStaff(promoterMember.id)}
                              className="cursor-pointer rounded bg-[#e0f2fe] px-1.5 py-0.5 text-[9px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {promoterMember.level >= 5
                                ? lang === 'es'
                                  ? 'Máx'
                                  : 'Max'
                                : `${t.train} (+4 pts · $${Math.round(promoterMember.hiredCost * 0.65 * promoterMember.level)})`}
                            </button>
                            <button
                              type="button"
                              onClick={() => onFireStaff(promoterMember.id)}
                              className="cursor-pointer rounded bg-[#fee2e2] px-1.5 py-0.5 text-[9px] font-bold text-[#b91c1c] hover:bg-[#fecaca]"
                            >
                              {t.fire}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-[8.5px] font-semibold text-[#92400e]">
                            {lang === 'es' ? 'Base: +4 pts Popularidad' : 'Base: +4 pts Popularity'}
                          </span>
                          <button
                            type="button"
                            disabled={snapshot.money < STAFF_HIRE_COSTS.promoter}
                            onClick={() => onHireStaff('promoter')}
                            className="min-h-[26px] shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-2 py-0.5 text-[9.5px] font-extrabold text-[#2b1105] shadow-xs hover:from-[#fbbf24] hover:to-[#b45309] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {lang === 'es'
                              ? `Contratar ($${STAFF_HIRE_COSTS.promoter})`
                              : `Hire ($${STAFF_HIRE_COSTS.promoter})`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* PARCELAS DESBLOQUEABLES EN EL PISO (Barra Café, 2do Horno, Vitrina Fría, Mesas VIP) + PILAS DE BILLETES */}
                <div className="mt-1.5 rounded-md border border-[#10b981]/50 bg-[#f0fdf4] p-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[10px] font-extrabold text-[#065f46]">
                      {lang === 'es'
                        ? 'Espacios del local (tócalos en el piso o ábrelos aquí)'
                        : 'Floor Areas (tap on the floor or unlock here)'}
                    </span>
                    {snapshot.pendingCashPilesCount > 0 && onCollectAllCashPiles && (
                      <button
                        type="button"
                        onClick={onCollectAllCashPiles}
                        className="cursor-pointer rounded bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-0.5 text-[9px] font-extrabold text-white shadow-2xs hover:from-[#1ad18c] hover:to-[#058c65]"
                      >
                        {lang === 'es'
                          ? `💵 Recoger billetes ($${snapshot.pendingCashTotal.toFixed(0)})`
                          : `💵 Collect cash ($${snapshot.pendingCashTotal.toFixed(0)})`}
                      </button>
                    )}
                  </div>
                  <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-4">
                    {FLOOR_ZONES_CATALOG.map((fz) => {
                      const isUnlocked = snapshot.unlockedFloorZones.includes(fz.id);
                      const canAffordZone = !isUnlocked && snapshot.money >= fz.cost;
                      return (
                        <div
                          key={fz.id}
                          className={`flex flex-col justify-between rounded border p-1 text-[9.5px] ${
                            isUnlocked
                              ? 'border-[#10b981]/60 bg-[#ecfdf5]'
                              : 'border-[#f59e0b]/60 bg-[#fffcf5]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 font-extrabold text-[#361c10]">
                              <span className="truncate">
                                {fz.icon} {lang === 'es' ? fz.nameEs : fz.nameEn}
                              </span>
                              {isUnlocked ? (
                                <span className="shrink-0 rounded bg-[#dcfce7] px-1 py-0.1 text-[8px] font-extrabold text-[#15803d]">
                                  {lang === 'es' ? 'ACTIVA' : 'ACTIVE'}
                                </span>
                              ) : (
                                <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1 py-0.1 text-[8.5px] font-extrabold text-[#92400e]">
                                  ${fz.cost}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[8.5px] leading-tight text-[#6b391a]">
                              {lang === 'es' ? fz.descEs : fz.descEn}
                            </p>
                          </div>
                          {!isUnlocked && onUnlockFloorZone && (
                            <button
                              type="button"
                              disabled={!canAffordZone}
                              onClick={() => onUnlockFloorZone(fz.id)}
                              className="mt-1 w-full cursor-pointer rounded bg-gradient-to-b from-[#10b981] to-[#047857] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-2xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {lang === 'es' ? `Desbloquear ($${fz.cost})` : `Unlock ($${fz.cost})`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Vestuario 3D del Promotor: Botarga Taza Café, Bollo Dorado, Clásico y Temporada */}
                <div className="mt-1.5 rounded-md border border-[#f59e0b]/45 bg-[#fffcf4] p-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-[10px] font-extrabold text-[#4e2612]">
                      {lang === 'es'
                        ? 'Botargas y uniformes del promotor'
                        : 'Promoter Mascots & Uniforms'}
                    </span>
                    <span className="text-[9px] font-semibold text-[#92400e]">
                      {promoterMember
                        ? lang === 'es'
                          ? `Activo: ${activePromoterSkin.nameEs}`
                          : `Active: ${activePromoterSkin.nameEn}`
                        : lang === 'es'
                          ? 'Contrata al Promotor para lucirla afuera'
                          : 'Hire Promoter to display outside'}
                    </span>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">
                    {PROMOTER_SKINS_CATALOG.map((skin) => {
                      const unlocked = snapshot.unlockedPromoterSkins.includes(skin.id);
                      const equipped = snapshot.promoterSkinId === skin.id;
                      const canBuy = snapshot.money >= skin.cost;
                      return (
                        <button
                          key={skin.id}
                          type="button"
                          disabled={!unlocked && !canBuy}
                          onClick={() => onSelectOrBuyPromoterSkin?.(skin.id)}
                          title={lang === 'es' ? skin.descEs : skin.descEn}
                          className={`flex flex-col items-start justify-between rounded-md border p-1 text-left transition-colors ${
                            equipped
                              ? 'cursor-default border-[#d97706] bg-[#fef3c7]'
                              : unlocked
                                ? 'cursor-pointer border-[#10b981]/50 bg-[#f0fdf4] hover:bg-[#dcfce7]'
                                : canBuy
                                  ? 'cursor-pointer border-[#e4b674] bg-white hover:bg-[#fff7e6]'
                                  : 'cursor-not-allowed border-[#e4b674]/40 bg-[#f9f4eb] opacity-60'
                          }`}
                        >
                          <div className="flex w-full items-center gap-1.5">
                            <StaffRoleIllustration
                              role="promoter"
                              skinId={skin.id}
                              className="h-7 w-7 shrink-0 rounded-md"
                            />
                            <span className="truncate text-[9px] font-extrabold text-[#361c10]">
                              {lang === 'es' ? skin.nameEs : skin.nameEn}
                            </span>
                          </div>
                          <div className="mt-0.5 flex w-full items-center justify-between gap-1 text-[8.5px] font-bold">
                            <span className="text-[#0f766e]">
                              +{skin.trafficPts} pts Pop. · +{skin.tipPts} pts Prop.
                            </span>
                            <span
                              className={`font-mono-tabular rounded px-1 py-0.2 font-extrabold ${
                                equipped
                                  ? 'bg-[#d97706] text-white'
                                  : unlocked
                                    ? 'bg-[#047857] text-white'
                                    : 'bg-[#78350f] text-[#fef08a]'
                              }`}
                            >
                              {equipped
                                ? lang === 'es'
                                  ? 'Puesta'
                                  : 'Equipped'
                                : unlocked
                                  ? lang === 'es'
                                    ? 'Equipar'
                                    : 'Equip'
                                  : `$${skin.cost}`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {staffSecurityLocked && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-dashed border-[#7c3aed]/55 bg-[#faf5ff] px-2 py-1 text-[10.5px] text-[#5b21b6]">
                  <div className="flex items-center gap-1 font-extrabold">
                    <Lock className="h-3 w-3 shrink-0 text-[#7c3aed]" />
                    <span>
                      {lang === 'es'
                        ? `El Velador Nocturno y la Seguridad Antirrobo se desbloquean en Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`
                        : `Night Guard & Anti-Theft Security unlock at Level ${STAFF_SECURITY_UNLOCK_LEVEL}`}
                    </span>
                  </div>
                  <span className="font-mono-tabular rounded bg-[#ede9fe] px-1.5 py-0.25 text-[9.5px] font-extrabold text-[#6d28d9]">
                    {t.currentLevel}: {snapshot.level}/{STAFF_SECURITY_UNLOCK_LEVEL}
                  </span>
                </div>
              )}

              <div className={`rounded-lg border border-[#e0a863]/55 bg-[#fff8eb] p-1.5 text-[11px] ${staffSecurityLocked ? 'opacity-75' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <StaffRoleIllustration
                      role="guard"
                      className="h-10 w-10 shrink-0 rounded-lg shadow-2xs"
                    />
                    <div>
                      <div className="font-extrabold text-[#4e2612]">
                        {lang === 'es' ? 'Velador Nocturno y Nómina (+4 pts Seguridad)' : 'Night Guard & Payroll (+4 pts Security)'}
                      </div>
                      <p className="text-[9.5px] leading-snug text-[#784625]">
                        {lang === 'es'
                          ? 'A partir del Nivel 3 patrulla la puerta (21:00–05:00) y detiene ladrones.'
                          : 'Unlocked at Level 3: patrols the entrance (21:00–05:00) & stops thieves.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={staffSecurityLocked || snapshot.money < 200}
                    onClick={() => onHireStaff('guard')}
                    className="flex min-h-[28px] cursor-pointer items-center rounded-md bg-gradient-to-b from-[#334155] to-[#0f172a] px-2 py-1 text-left text-white shadow-xs hover:from-[#475569] hover:to-[#1e293b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="text-[10px] font-extrabold">
                      {staffSecurityLocked ? `Nv.${STAFF_SECURITY_UNLOCK_LEVEL} · ` : '+ '}
                      {lang === 'es' ? 'Velador ($200)' : 'Guard ($200)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Hired Staff List */}
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {snapshot.hiredStaff.map((staff) => {
                  const roleTag =
                    staff.role === 'baker'
                      ? lang === 'es'
                        ? 'Panadero de Hornos'
                        : 'Oven Baker'
                      : staff.role === 'waiter'
                        ? lang === 'es'
                          ? 'Cajero / Recepcionista'
                          : 'Cashier / Receptionist'
                        : staff.role === 'barista'
                          ? lang === 'es'
                            ? 'Barista de Cafetería'
                            : 'Coffee Barista'
                          : staff.role === 'server'
                            ? lang === 'es'
                              ? 'Mesero de Salón'
                              : 'Table Server'
                            : staff.role === 'cleaner'
                              ? lang === 'es'
                                ? 'Personal de Aseo'
                                : 'Cleaner'
                              : staff.role === 'promoter'
                                ? lang === 'es'
                                  ? 'Promotor Exterior'
                                  : 'Street Promoter'
                                : staff.role === 'guard'
                                  ? lang === 'es'
                                    ? 'Velador 21:00–05:00'
                                    : 'Night Guard 21:00–05:00'
                                  : lang === 'es'
                                    ? 'Operario'
                                    : 'Operator';
                  const isMaxStaffLv = staff.level >= 5;
                  const staffPts = Math.max(2, staff.level * 3);
                  const nextStaffPts = isMaxStaffLv ? null : (staff.level + 1) * 3;
                  return (
                    <div key={staff.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#dfb580]/50 bg-white p-1.5 shadow-2xs">
                      <div className="flex min-w-0 items-center gap-2 pr-1">
                        <StaffRoleIllustration
                          role={staff.role}
                          skinId={staff.role === 'promoter' ? snapshot.promoterSkinId : undefined}
                          className="h-9 w-9 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="truncate text-[11px] font-extrabold text-[#361c10]">{staff.name}</span>
                            <span className="rounded bg-[#fef3c7] px-1 py-0.2 text-[8.5px] font-bold text-[#92400e]">
                              {roleTag}
                            </span>
                          </div>
                          <div className="text-[9.5px] font-semibold text-[#784625]">
                            {lang === 'es' ? `Nv. ${staff.level}/5` : `Lv. ${staff.level}/5`} · {staff.traitName} (+{staffPts} pts{nextStaffPts ? ` → +${nextStaffPts} pts` : ''})
                          </div>
                          <div className="text-[9px] text-[#9a785c]">
                            {lang === 'es' ? `Sueldo diario: $${staff.upkeepCost}/día` : `Daily wage: $${staff.upkeepCost}/day`}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={isMaxStaffLv || (staff.role === 'guard' && staffSecurityLocked)}
                          onClick={() => onTrainStaff(staff.id)}
                          className="cursor-pointer rounded bg-[#e0f2fe] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {isMaxStaffLv
                            ? lang === 'es'
                              ? 'Máx'
                              : 'Max'
                            : `${t.train} (+3 pts · $${Math.round(staff.hiredCost * 0.65 * staff.level)})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => onFireStaff(staff.id)}
                          className="cursor-pointer rounded bg-[#fee2e2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#b91c1c] hover:bg-[#fecaca]"
                        >
                          {t.fire}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {snapshot.hiredStaff.length === 0 && (
                  <div className="py-1.5 text-center text-[10.5px] font-semibold text-[#9a785c] sm:col-span-2">
                    {lang === 'es'
                      ? 'Sin personal contratado aún. Contrata al Cajero ($120), Panadero ($240), Barista ($210), Mesero ($185), Aseo ($160) o Promotor ($850).'
                      : 'No staff hired yet. Hire your Cashier ($120), Baker ($240), Barista ($210), Server ($185), Cleaner ($160), or Promoter ($850).'}
                  </div>
                )}
              </div>

              {/* Security Upgrades */}
              <div className={`mt-0.5 rounded-lg border border-[#e0a863]/55 bg-[#fff8eb] p-1.5 text-[11px] ${staffSecurityLocked ? 'opacity-75' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <div className="flex items-center gap-1 font-extrabold text-[#4e2612]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
                    <span>{t.securityTitle}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[9px] font-extrabold">
                    <span className="font-mono-tabular rounded bg-[#e0f2fe] px-1.5 py-0.25 text-[#0369a1]">
                      {lang === 'es'
                        ? `Noches seguras: ${snapshot.nightsSecured}`
                        : `Safe nights: ${snapshot.nightsSecured}`}
                    </span>
                    <span className="font-mono-tabular rounded bg-[#dcfce7] px-1.5 py-0.25 text-[#15803d]">
                      {lang === 'es'
                        ? `Detenidos: ${snapshot.thievesFoiled}`
                        : `Foiled: ${snapshot.thievesFoiled}`}
                    </span>
                    {snapshot.hasGuardStaff && (
                      <span
                        className={`rounded px-1.5 py-0.25 ${
                          snapshot.staffVisualState.guardOnDuty
                            ? 'bg-[#fef3c7] text-[#b45309]'
                            : 'bg-[#f1f5f9] text-[#475569]'
                        }`}
                      >
                        {snapshot.staffVisualState.guardOnDuty
                          ? lang === 'es'
                            ? 'Velador activo'
                            : 'Guard on duty'
                          : lang === 'es'
                            ? 'Turno 21:00–05:00'
                            : 'Shift 21:00–05:00'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-0.5 text-[9.5px] text-[#784625]">{t.securityDesc}</div>
                <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {(['alarm', 'cameras', 'reinforced_locks', 'guard'] as SecurityUpgradeId[]).map((secId) => {
                    const lv = snapshot.securityUpgrades[secId] ?? 0;
                    const baseCost = secId === 'alarm' ? 140 : secId === 'cameras' ? 220 : secId === 'reinforced_locks' ? 310 : 450;
                    const cost = lv < 3 ? Math.round(baseCost * (lv + 1)) : 0;
                    const name = secId === 'alarm' ? t.alarm : secId === 'cameras' ? t.cameras : secId === 'reinforced_locks' ? t.locks : t.guard;
                    const curSecPts = (lv + 1) * 4;
                    const nextSecPts = lv < 3 ? (lv + 2) * 4 : null;
                    return (
                      <div key={secId} className="flex items-center justify-between gap-2 rounded-lg border border-[#dfb580]/50 bg-white p-1.5 shadow-2xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <StaffRoleIllustration
                            role={secId}
                            className="h-9 w-9 shrink-0 rounded-lg"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-extrabold text-[#361c10]">{name}</div>
                            <div className="text-[9.5px] font-semibold text-[#784625]">
                              {lang === 'es' ? `Nv. ${lv}/3` : `Lv. ${lv}/3`} · +{curSecPts} pts {lang === 'es' ? 'Seguridad' : 'Security'}
                              {nextSecPts ? ` → +${nextSecPts} pts` : ''}
                            </div>
                          </div>
                        </div>
                        {lv < 3 ? (
                          <button
                            type="button"
                            disabled={staffSecurityLocked || snapshot.money < cost}
                            onClick={() => onBuySecurityUpgrade(secId)}
                            className="shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#10b981] to-[#047857] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {staffSecurityLocked
                              ? `${lang === 'es' ? 'Nv.' : 'Lv.'} ${STAFF_SECURITY_UNLOCK_LEVEL}`
                              : `${lang === 'es' ? 'Mejorar' : 'Upgrade'} (+4 pts · $${cost})`}
                          </button>
                        ) : (
                          <span className="rounded bg-[#d1fae5] px-1.5 py-0.5 text-[10.5px] font-bold text-[#065f46]">
                            {lang === 'es' ? 'Máx' : 'Max'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            );
          })()}

          {activeTab === 'recipes' && (
            <div className="flex flex-col gap-2 p-1">
              {/* Bloque 1: Recetas Exclusivas de Liga Competitiva */}
              <div className="rounded-xl border border-[#e3b052] bg-gradient-to-b from-[#fff8ea] to-[#fff2d6] p-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-[#e5c290] pb-1">
                  <div className="min-w-0">
                    <h4 className="flex items-center gap-1 text-[11px] font-black text-[#4a2010]">
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
                      <span>
                        {lang === 'es'
                          ? 'Recetas Exclusivas de Liga'
                          : 'League-Exclusive Artisan Recipes'}
                      </span>
                    </h4>
                    <p className="text-[9.5px] font-semibold text-[#784625]">
                      {lang === 'es'
                        ? 'Sube en Clasificatoria para hornear piezas premium de mayor precio ($), XP y reputación.'
                        : 'Climb Ranked Leagues to bake premium pastries with higher cash ($), XP & reputation.'}
                    </p>
                  </div>
                  {onOpenLeague && (
                    <button
                      type="button"
                      onClick={onOpenLeague}
                      className="inline-flex min-h-[26px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2 py-0.5 text-[10px] font-black text-[#2a1106] shadow-2xs transition hover:brightness-105"
                    >
                      <Trophy className="h-3 w-3" />
                      <span>{lang === 'es' ? 'Ir a Liga' : 'Open League'}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-4">
                  {LEAGUE_PRODUCT_IDS.map((pid) => {
                    const cfg = PRODUCTS_CATALOG[pid];
                    const pState = snapshot.products[pid];
                    if (!cfg) return null;
                    const pText = getProductText(pid, lang);
                    const unlocked = Boolean(pState?.unlocked);
                    const tierLabelMap: Record<string, { es: string; en: string }> = {
                      masa_madre: { es: 'Masa Madre', en: 'Sourdough' },
                      hornero: { es: 'Hornero', en: 'Oven Master' },
                      panadero_artesanal: { es: 'Panadero Artesanal', en: 'Artisan Baker' },
                      maestro_pastelero: { es: 'Maestro Pastelero', en: 'Master Patissier' },
                      gran_maestro: { es: 'Gran Maestro', en: 'Grandmaster' },
                    };
                    const reqTierName = cfg.requiredRankTier
                      ? tierLabelMap[cfg.requiredRankTier]?.[lang] ?? cfg.requiredRankTier
                      : '';
                    return (
                      <div
                        key={pid}
                        className={`flex flex-col justify-between rounded-lg border p-1.5 shadow-2xs ${
                          unlocked
                            ? 'border-[#10b981]/55 bg-gradient-to-b from-[#ecfdf5] to-white'
                            : 'border-dashed border-[#d99b43]/70 bg-[#fffaf0]/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <span className="min-w-0 flex-1 text-[10.5px] leading-tight font-extrabold text-[#361c10]">
                              {pText.name}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1 py-0.5 text-[8.5px] font-black whitespace-nowrap ${
                                unlocked
                                  ? 'bg-[#dcfce7] text-[#15803d]'
                                  : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {reqTierName}
                            </span>
                          </div>
                          <div className="font-mono-tabular mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[9.5px] font-bold text-[#5c3116]">
                            <span className="font-black text-[#047857]">
                              ${(pState?.price ?? cfg.fairPrice).toFixed(2)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#b45309]">+{cfg.bonusXpPerSale ?? 6} XP</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#7c2d12]">
                              +{Math.round((cfg.bonusRatingPerSale ?? 0.03) * 100)}% Rep
                            </span>
                          </div>
                        </div>

                        <div className="mt-1.5 border-t border-[#e5c290]/60 pt-1">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                onStartBake(pid);
                                onChangeTab('bake');
                              }}
                              className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] py-1 text-[10px] font-black text-white shadow-2xs transition hover:brightness-105"
                            >
                              <Flame className="h-3 w-3" />
                              <span>
                                {lang === 'es'
                                  ? `Hornear (${pState?.stock ?? 0} en vitrina)`
                                  : `Bake (${pState?.stock ?? 0} in stock)`}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenLeague?.()}
                              className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-[#d99b43]/70 bg-[#fff3d6] py-1 text-[9.5px] font-extrabold text-[#78350f] transition hover:bg-[#ffe8b3]"
                            >
                              <Lock className="h-3 w-3" />
                              <span>
                                {lang === 'es' ? `Liga ${reqTierName}` : `${reqTierName} League`}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-b border-[#dfb580]/40 pb-1">
                <div>
                  <h4 className="text-[11px] font-extrabold text-[#4a2010]">{t.recipesTitle}</h4>
                  <p className="text-[9.5px] text-[#784625]">{t.recipesSubtitle}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3">
                {SPECIALTY_PRODUCT_IDS.map((pid) => {
                  const cfg = PRODUCTS_CATALOG[pid];
                  const pState = snapshot.products[pid];
                  if (!cfg) return null;
                  const pText = getProductText(pid, lang);
                  const isResearched = pState?.researched ?? false;
                  const mLevel = pState?.masteryLevel ?? 1;
                  const mXp = pState?.masteryXp ?? 0;
                  const mNext = pState?.masteryXpNext ?? 100;
                  const cost = cfg.researchCost ?? 180;
                  const reqLevel = cfg.unlockLevel ?? 1;
                  const levelLocked = snapshot.level < reqLevel;
                  const reqMachineId = cfg.requiredMachineId;
                  const hasReqMachine = !reqMachineId || hasOwnedShopBaseItem(snapshot.ownedShopItems, reqMachineId);
                  const reqMachineName = reqMachineId ? getShopItemText(reqMachineId, lang).name : null;
                  const canResearch = !levelLocked && hasReqMachine && snapshot.money >= cost;
                  const xpPct = Math.min(100, Math.round((mXp / Math.max(1, mNext)) * 100));

                  return (
                    <div
                      key={pid}
                      className={`flex flex-col justify-between rounded-lg border p-1.5 shadow-2xs transition-all ${
                        isResearched
                          ? 'border-[#10b981]/50 bg-gradient-to-b from-[#f0fdf4] to-white'
                          : levelLocked || !hasReqMachine
                            ? 'border-dashed border-[#c4b5fd]/75 bg-[#faf5ff]/85'
                            : 'border-[#dfb580]/60 bg-white/95'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1">
                          <span className="min-w-0 flex-1 text-[11px] leading-tight font-extrabold break-words text-[#361c10]">
                            {pText.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <span
                              className={`font-mono-tabular rounded px-1 py-0.25 text-[8.5px] font-extrabold whitespace-nowrap ${
                                levelLocked
                                  ? 'bg-[#ede9fe] text-[#6d28d9]'
                                  : 'bg-[#dcfce7] text-[#15803d]'
                              }`}
                            >
                              {lang === 'es' ? `Nv.${reqLevel}` : `Lv.${reqLevel}`}
                            </span>
                            <span
                              className={`rounded px-1 py-0.25 text-[8.5px] font-extrabold whitespace-nowrap ${
                                cfg.isBeverage
                                  ? 'bg-[#e0f2fe] text-[#0369a1]'
                                  : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {cfg.isBeverage ? t.beverageBadge : t.specialtyBadge}
                            </span>
                          </div>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#5c3116]">
                          <span>
                            {lang === 'es' ? 'Precio' : 'Price'}: $
                            {pState?.price ? pState.price.toFixed(2) : cfg.fairPrice.toFixed(2)}
                          </span>
                          <span className="font-semibold text-[#854d0e]">
                            {lang === 'es' ? 'Lote' : 'Batch'}: {cfg.batchSize} u
                          </span>
                        </div>
                        {reqMachineName && (
                          <div
                            className={`mt-0.5 inline-flex items-center gap-0.5 rounded border px-1 py-0.25 text-[9px] font-bold ${
                              hasReqMachine
                                ? 'border-[#10b981]/35 bg-[#ecfdf5] text-[#047857]'
                                : 'border-[#d97706]/40 bg-[#fffbeb] text-[#92400e]'
                            }`}
                          >
                            {hasReqMachine ? (
                              <Check className="h-2.5 w-2.5 shrink-0" />
                            ) : (
                              <Lock className="h-2.5 w-2.5 shrink-0" />
                            )}
                            <span className="break-words">
                              {hasReqMachine
                                ? reqMachineName
                                : lang === 'es'
                                  ? `Requiere: ${reqMachineName}`
                                  : `Requires: ${reqMachineName}`}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-1.5 border-t border-[#dfb580]/30 pt-1">
                        {isResearched ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[9.5px] font-extrabold text-[#047857]">
                              <span>{t.masteryLevel} {mLevel}/5</span>
                              <span className="font-mono-tabular text-[#059669]">{mXp}/{mNext} XP</span>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-[#d1fae5]">
                              <div
                                className="h-full bg-gradient-to-r from-[#10b981] to-[#047857] transition-all duration-300"
                                style={{ width: `${xpPct}%` }}
                              />
                            </div>
                            <div className="text-[8.5px] font-semibold text-[#065f46]">
                              {t.masteryBonus} (+{(mLevel - 1) * 3}%)
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onResearchRecipe(pid)}
                            disabled={!canResearch}
                            className={`flex w-full cursor-pointer items-center justify-center gap-1 rounded-md py-0.5 text-[10.5px] font-bold shadow-xs transition-colors disabled:cursor-not-allowed ${
                              levelLocked || !hasReqMachine
                                ? 'bg-[#ede9fe] text-[#6d28d9]'
                                : 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white hover:from-[#fbbf24] hover:to-[#b45309] disabled:opacity-45'
                            }`}
                          >
                            {levelLocked ? (
                              <>
                                <Lock strokeWidth={2} className="h-3 w-3" />
                                <span>
                                  {t.requiresLevel} {reqLevel}
                                </span>
                              </>
                            ) : !hasReqMachine ? (
                              <>
                                <Lock strokeWidth={2} className="h-3 w-3" />
                                <span>
                                  {lang === 'es' ? 'Compra máquina en Tienda' : 'Buy machine in Shop'}
                                </span>
                              </>
                            ) : (
                              <>
                                <FlaskConical strokeWidth={2} className="h-3 w-3" />
                                <span>{t.researchBtn} (${cost})</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'storage' && (() => {
            const storedGroups = buildStoredObjectGroups(snapshot);
            const totalStored = storedGroups.reduce(
              (acc, g) => acc + g.instanceIds.length,
              0,
            );

            return (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#059669]/40 bg-[#ecfdf5] px-2.5 py-1.5 text-[10.5px]">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#065f46]">
                    <Archive className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    <span>
                      {lang === 'es'
                        ? `Almacén del Local (${totalStored} ${totalStored === 1 ? 'artículo guardado' : 'artículos guardados'})`
                        : `Bakery Warehouse (${totalStored} ${totalStored === 1 ? 'stored item' : 'stored items'})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="hidden text-[9.5px] font-semibold text-[#047857] sm:inline">
                      {lang === 'es'
                        ? 'Cada objeto conserva su nivel · Pulsa "Colocar" para sacarlo al escenario 3D'
                        : 'Each item keeps its level · Tap "Place" to place it back in the 3D scene'}
                    </span>
                    {onOpenStorageShop && (
                      <button
                        type="button"
                        onClick={onOpenStorageShop}
                        className="cursor-pointer rounded-md border border-[#d97706]/50 bg-[#fef3c7] px-2 py-0.5 text-[9.5px] font-extrabold text-[#92400e] hover:bg-[#fde68a]"
                      >
                        {lang === 'es' ? 'Abrir en Tienda' : 'Open in Shop'}
                      </button>
                    )}
                  </div>
                </div>

                {storedGroups.length > 0 ? (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3">
                    {storedGroups.map((group) => {
                      const primaryId = group.instanceIds[0];
                      const itemName = getMovableObjectName(group.baseId, lang);
                      const ptsInfo = getMovableItemStatPoints(primaryId, group.level);
                      const count = group.instanceIds.length;

                      return (
                        <div
                          key={group.key}
                          className="flex flex-col justify-between rounded-xl border border-[#f59e0b]/55 bg-[#fffbeb] p-2 shadow-2xs"
                        >
                          <div className="flex items-center gap-2">
                            <ShopItemIllustration
                              itemId={group.baseId}
                              className="h-10 w-10 shrink-0 rounded-xl shadow-2xs"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <h4
                                  title={itemName}
                                  className="truncate text-xs font-extrabold leading-tight text-[#361c10]"
                                >
                                  {itemName}
                                </h4>
                                <span className="font-mono-tabular shrink-0 rounded bg-[#d97706] px-1.5 py-0.25 text-[9.5px] font-extrabold text-white">
                                  x{count}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                <span className="font-mono-tabular rounded border border-[#d97706]/45 bg-[#fef3c7] px-1.5 py-0.2 text-[9px] font-extrabold text-[#92400e]">
                                  {lang === 'es'
                                    ? `Nv.${group.level}/${MAX_MOVABLE_ITEM_LEVEL}`
                                    : `Lv.${group.level}/${MAX_MOVABLE_ITEM_LEVEL}`}
                                </span>
                                <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded bg-[#d1fae5] px-1.5 py-0.2 text-[9px] font-extrabold text-[#047857]">
                                  <BadgePlus className="h-2.5 w-2.5 shrink-0" />
                                  <span>
                                    +{ptsInfo.currentPts}{' '}
                                    {lang === 'es' ? ptsInfo.shortStatEs : ptsInfo.shortStatEn}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onPlaceStoredItem?.(primaryId)}
                            className="mt-2 flex h-7 w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 text-[10.5px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>
                              {lang === 'es'
                                ? count > 1
                                  ? `Colocar en 3D (${count} disp.)`
                                  : 'Colocar en 3D'
                                : count > 1
                                  ? `Place in 3D (${count} avail.)`
                                  : 'Place in 3D'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d99b43] bg-[#fffaf0] px-3 py-5 text-center">
                    <Archive className="h-6 w-6 text-[#d97706]" />
                    <div className="mt-1.5 text-xs font-extrabold text-[#361c10]">
                      {lang === 'es'
                        ? 'No tienes objetos guardados en el Almacén'
                        : 'You have no stored items in the Warehouse'}
                    </div>
                    <p className="mt-0.5 max-w-md text-[10.5px] text-[#7a4b2a]">
                      {lang === 'es'
                        ? 'Selecciona cualquier mueble, máquina, adorno o estación en el escenario 3D y pulsa "Almacenar" para guardarlo aquí sin perder su nivel.'
                        : 'Select any furniture, machine, ornament, or station in the 3D scene and tap "Store" to keep it here without losing its level.'}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {activeTab === 'career' && (() => {
            const cs = snapshot.careerStats;
            const cb = snapshot.chainBonus;
            const topProductLabel = cs.topProductId
              ? getProductText(cs.topProductId, lang).name
              : lang === 'en'
                ? 'None yet'
                : 'Aún sin ventas';
            return (
              <div className="space-y-1.5">
                {/* 4 récords acumulados principales */}
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#e6b97a]/70 bg-[#fffaf0] p-2 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#7c4d2e]">
                      {lang === 'en' ? 'Total Breads Baked' : 'Panes horneados'}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#361c10]">
                      {formatCompactNumber(cs.totalBreadsBaked)}
                    </div>
                    <div className="font-mono-tabular text-[9.5px] font-semibold text-[#8a5b3c]">
                      {formatCompactNumber(cs.totalBatchesBaked)}{' '}
                      {lang === 'en' ? 'trays baked' : 'tandas'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#a7f3d0] bg-[#f7fffc] p-2 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#0f766e]">
                      {lang === 'en' ? 'Customers Served' : 'Clientes atendidos'}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#047857]">
                      {formatCompactNumber(cs.totalCustomersServed)}
                    </div>
                    <div className="font-mono-tabular text-[9.5px] font-semibold text-[#0f766e]/85">
                      {lang === 'en'
                        ? `Nights survived: ${cs.nightsSurvived}`
                        : `Noches superadas: ${cs.nightsSurvived}`}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#f59e0b]/55 bg-[#fffbeb] p-2 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#92400e]">
                      {lang === 'en' ? 'Best Service Streak' : 'Mejor racha'}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#b45309]">
                      ×{cs.bestServiceStreak}
                    </div>
                    <div className="font-mono-tabular text-[9.5px] font-semibold text-[#92400e]/85">
                      {lang === 'en'
                        ? `Perfect bakes: ${cs.perfectBakesCount}`
                        : `Horneos perfectos: ${cs.perfectBakesCount}`}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#c4b5fd] bg-[#faf7ff] p-2 shadow-2xs">
                    <div className="text-[10px] font-bold text-[#5b21b6]">
                      {lang === 'en' ? 'Lifetime Revenue' : 'Ganancia histórica'}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#4c1d95]">
                      {formatCompactCurrency(cs.lifetimeRevenue)}
                    </div>
                    <div className="truncate text-[9.5px] font-semibold text-[#6d28d9]/85">
                      {lang === 'en' ? 'Top:' : 'Estrella:'} {topProductLabel}
                      {cs.topProductSold > 0 ? ` (${formatCompactNumber(cs.topProductSold)})` : ''}
                    </div>
                  </div>
                </div>

                {/* Estrategia a largo plazo: Cadena entre ciudades + Recetas estrella de estaciones */}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {/* Bono de cadena entre ciudades */}
                  <div className="rounded-lg border border-[#0d9488]/45 bg-[#f0fdfa] p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#115e59]">
                        <CityGlobeIcon strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                        <span>
                          {lang === 'en' ? 'Bakery Chain Bonus' : 'Bono de Cadena entre Ciudades'}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[10.5px] font-extrabold text-[#047857]">
                        +{cb.incomeBonusPct}% $ · +{cb.prestigeBonusPct}% ★
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#134e4a]">
                      <span>
                        {lang === 'en' ? 'Unlocked cities' : 'Ciudades desbloqueadas'}:{' '}
                        <strong className="font-mono-tabular">{cb.unlockedCities}</strong>
                      </span>
                      <span>
                        {lang === 'en' ? 'Developed branches' : 'Sucursales activas'}:{' '}
                        <strong className="font-mono-tabular">{cb.developedBranches}</strong>
                      </span>
                    </div>

                    <p className="mt-1 text-[10px] leading-snug text-[#0f766e]">
                      {lang === 'en' ? cb.nextMilestoneEn : cb.nextMilestoneEs}
                    </p>
                  </div>

                  {/* Recetas estrella por estación */}
                  <div className="rounded-lg border border-[#e6b97a]/70 bg-[#fffaf0] p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#4a2010]">
                        <ArtisanStarIcon filled strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                        <span>
                          {lang === 'en' ? 'Station Star Recipes' : 'Recetas Estrella de Estaciones'}
                        </span>
                      </span>
                      <span
                        className={`text-[9.5px] font-extrabold ${
                          snapshot.isHighDemandNow ? 'text-[#b45309]' : 'text-[#8a5b3c]'
                        }`}
                      >
                        {snapshot.isHighDemandNow
                          ? lang === 'en'
                            ? 'High demand LIVE'
                            : 'Alta demanda ACTIVA'
                          : lang === 'en'
                            ? 'Triggers in peak demand'
                            : 'Se activa en alta demanda'}
                      </span>
                    </div>

                    <div className="mt-1 space-y-1">
                      {STATION_STAR_RECIPES.map((cfg) => {
                        const unlocked = snapshot.unlockedFloorZones.includes(cfg.zoneId);
                        return (
                          <div
                            key={cfg.zoneId}
                            className="flex items-start justify-between gap-2 border-t border-[#ebd2ac]/55 pt-1 first:border-t-0 first:pt-0"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[10px] font-extrabold text-[#361c10]">
                                {lang === 'en' ? cfg.stationShortEn : cfg.stationShortEs}
                              </div>
                              <div className="text-[9.5px] leading-tight text-[#784625]">
                                {lang === 'en' ? cfg.comboDescEn : cfg.comboDescEs}
                              </div>
                            </div>
                            <span
                              className={`font-mono-tabular shrink-0 text-[9.5px] font-extrabold ${
                                unlocked ? 'text-[#047857]' : 'text-[#9a6b49]'
                              }`}
                            >
                              {unlocked
                                ? `+${cfg.highDemandBonusPct}%`
                                : lang === 'en'
                                  ? 'Locked'
                                  : 'Bloq.'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Reputación local y reseñas recientes */}
                {(() => {
                  const rep = snapshot.reputationSummary;
                  return (
                    <div className="rounded-lg border border-[#d97706]/55 bg-[#fffaf0] p-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#4a2010]">
                          <ArtisanStarIcon filled strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                          <span>
                            {lang === 'en' ? 'Local Reputation' : 'Reputación Local'} ·{' '}
                            {lang === 'en' ? rep.tierLabelEn : rep.tierLabelEs}
                          </span>
                        </span>
                        <span className="font-mono-tabular rounded bg-[#fef08a] px-1.5 py-0.5 text-[10px] font-black text-[#78350f]">
                          {rep.score.toFixed(2)}★ · +{rep.tipBonusPct}% {lang === 'en' ? 'tips' : 'propinas'}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-semibold text-[#784625]">
                        <span>{lang === 'en' ? rep.nextTierHintEn : rep.nextTierHintEs}</span>
                        <span>
                          {lang === 'en'
                            ? `Fresh ${rep.metrics.freshServiceCount} · Safe nights ${rep.metrics.cleanNightsCount} · Lost queues ${rep.metrics.abandonedQueueCount} · Waste/Theft ${rep.metrics.spoilageEventsCount + rep.metrics.theftsSufferedCount}`
                            : `Fresco ${rep.metrics.freshServiceCount} · Noches seguras ${rep.metrics.cleanNightsCount} · Filas ${rep.metrics.abandonedQueueCount} · Merma/Robos ${rep.metrics.spoilageEventsCount + rep.metrics.theftsSufferedCount}`}
                        </span>
                      </div>
                      {rep.metrics.recentReviews.length > 0 && (
                        <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                          {rep.metrics.recentReviews.map((rev) => {
                            const breadName = getProductText(rev.productId, lang).shortName;
                            const quote = text.customerReview.reasons[rev.reason].replace(
                              '{bread}',
                              breadName,
                            );
                            const isPos = rev.delta >= 0;
                            return (
                              <div
                                key={rev.id}
                                className={`rounded border px-1.5 py-1 text-[9.5px] ${
                                  isPos
                                    ? 'border-[#10b981]/40 bg-[#f0fdf9] text-[#115e59]'
                                    : 'border-[#ef4444]/40 bg-[#fff5f5] text-[#7f1d1d]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 font-extrabold">
                                  <span className="truncate">
                                    {lang === 'en' ? rev.customerNameEn : rev.customerNameEs} · D{rev.dayNumber}
                                  </span>
                                  <span className="font-mono-tabular shrink-0">
                                    {rev.delta >= 0 ? '+' : ''}
                                    {rev.delta.toFixed(2)}★
                                  </span>
                                </div>
                                <p className="truncate font-medium opacity-90">{quote}</p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {activeTab === 'contracts' && (() => {
            const lc = snapshot.localContracts;
            const cityInfo = getWorldCityByCode(snapshot.currentCountryCode);
            const cityTitle = lang === 'en' ? cityInfo.cityEn : cityInfo.cityEs;
            const active = lc?.activeContract ?? null;
            const offers = lc?.offers ?? [];
            const activeProdCfg = active ? PRODUCTS_CATALOG[active.productId] : null;
            const activeProdStock = active ? Math.floor(snapshot.products[active.productId]?.stock ?? 0) : 0;
            const activeRemaining = active ? Math.max(0, active.requiredQty - active.deliveredQty) : 0;
            const deliverableNow = active ? Math.min(activeRemaining, activeProdStock) : 0;
            const activeDeadlineStr = active
              ? `${lang === 'en' ? 'Day' : 'Día'} ${active.deadlineDay} · ${
                  active.deadlineHour < 10 ? `0${active.deadlineHour}:00` : `${active.deadlineHour}:00`
                }`
              : '';

            return (
              <div className="space-y-1.5">
                {/* Encabezado de Contratos Locales y Racha de Fidelidad */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0284c7]/35 bg-gradient-to-r from-[#f0f9ff] via-[#fffcf5] to-[#f0fdf4] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Handshake className="h-3.5 w-3.5 shrink-0 text-[#0369a1]" />
                      <span className="text-[11.5px] font-extrabold text-[#0c4a6e]">
                        {lang === 'en'
                          ? `Recurring Local Contracts · ${cityTitle}`
                          : `Contratos Locales Recurrentes · ${cityTitle}`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-[#475569]">
                      {lang === 'en'
                        ? 'Supply neighborhood businesses on time to stack loyalty payout bonuses (+8% per streak, up to +64%).'
                        : 'Surte a negocios y vecinos del barrio antes de la hora límite para acumular bono de fidelidad (+8% por racha, máx. +64%).'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[10px]">
                    <div className="rounded-lg border border-[#0284c7]/30 bg-white px-2 py-0.5 text-right">
                      <div className="text-[8.5px] font-bold uppercase text-[#0369a1]">
                        {lang === 'en' ? 'Loyalty Streak' : 'Racha Fidelidad'}
                      </div>
                      <div className="font-mono-tabular text-[11px] font-extrabold text-[#047857]">
                        ×{lc?.loyaltyStreak ?? 0} (+{lc?.loyaltyBonusPct ?? 0}%)
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#e5c290] bg-white px-2 py-0.5 text-right">
                      <div className="text-[8.5px] font-bold uppercase text-[#784625]">
                        {lang === 'en' ? 'Completed' : 'Cumplidos'}
                      </div>
                      <div className="font-mono-tabular text-[11px] font-extrabold text-[#361c10]">
                        {lc?.totalCompleted ?? 0}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contrato activo en curso */}
                {active && (
                  <div className="rounded-xl border-2 border-[#0284c7]/55 bg-[#f0f9ff] p-2 shadow-2xs">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11.5px] font-extrabold text-[#0c4a6e]">
                            {lang === 'en' ? active.clientNameEn : active.clientNameEs}
                          </span>
                          <span className="text-[9.5px] font-bold text-[#0369a1]">
                            · {lang === 'en' ? active.clientTypeEn : active.clientTypeEs}
                          </span>
                          <span className="font-mono-tabular text-[9.5px] font-extrabold text-[#b45309]">
                            · {lang === 'en' ? 'Before' : 'Antes de'} {activeDeadlineStr}
                            {lc?.hoursRemaining !== null && lc?.hoursRemaining !== undefined
                              ? ` (${lc.hoursRemaining}h)`
                              : ''}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                          <span className="font-bold text-[#361c10]">
                            {getProductText(active.productId, lang).name}:{' '}
                            <span className="font-mono-tabular font-extrabold text-[#0369a1]">
                              {active.deliveredQty}/{active.requiredQty}
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[#6b391a]">
                            ({lang === 'en' ? 'In showcase' : 'En vitrina'}: {activeProdStock})
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#047857]">
                            +${lc?.effectiveActiveReward ?? active.baseRewardMoney} · +
                            {active.rewardXp + Math.min(12, (lc?.loyaltyStreak ?? 0) * 2)} XP
                          </span>
                          <span className="font-mono-tabular text-[9px] font-semibold text-[#9a3412]">
                            {lang === 'en'
                              ? `Miss penalty: -$${active.softPenaltyMoney} & streak reset`
                              : `Fallo: -$${active.softPenaltyMoney} suave + reinicia racha`}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#bae6fd]">
                          <div
                            className="h-full bg-[#0284c7] transition-[width] duration-200"
                            style={{
                              width: `${Math.min(100, Math.round((active.deliveredQty / Math.max(1, active.requiredQty)) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                        {onDeliverLocalContract && (
                          <button
                            type="button"
                            onClick={() =>
                              runWithTapGuard('dock_deliver_contract', onDeliverLocalContract, 420)
                            }
                            disabled={deliverableNow <= 0}
                            className="font-mono-tabular cursor-pointer rounded-lg bg-gradient-to-b from-[#0ea5e9] to-[#0369a1] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-2xs hover:from-[#38bdf8] hover:to-[#0284c7] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                          >
                            {deliverableNow > 0
                              ? `${lang === 'en' ? 'Deliver' : 'Entregar'} (+${deliverableNow})`
                              : activeProdCfg
                                ? lang === 'en'
                                  ? 'Need stock'
                                  : 'Hornea más'
                                : ''}
                          </button>
                        )}
                        {onCancelLocalContract && (
                          <button
                            type="button"
                            onClick={() =>
                              runWithTapGuard('dock_cancel_contract', onCancelLocalContract, 420)
                            }
                            className="cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-2 py-1 text-[9.5px] font-bold text-[#64748b] hover:bg-[#fef2f2] hover:text-[#b91c1c] whitespace-nowrap"
                          >
                            {lang === 'en' ? 'Cancel' : 'Cancelar'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Ofertas disponibles de clientes locales */}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {offers.map((offer) => {
                    const hh =
                      offer.deadlineHour < 10 ? `0${offer.deadlineHour}:00` : `${offer.deadlineHour}:00`;
                    const prodName = getProductText(offer.productId, lang).name;
                    const projectedReward = Math.round(
                      offer.baseRewardMoney * (1 + (lc?.loyaltyBonusPct ?? 0) / 100),
                    );
                    const inStock = Math.floor(snapshot.products[offer.productId]?.stock ?? 0);
                    return (
                      <div
                        key={offer.id}
                        className="flex flex-col justify-between gap-1.5 rounded-xl border border-[#e5c290] bg-white p-2 shadow-2xs"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0">
                              <div className="truncate text-[11px] font-extrabold text-[#361c10]">
                                {lang === 'en' ? offer.clientNameEn : offer.clientNameEs}
                              </div>
                              <div className="text-[9px] font-bold text-[#0369a1]">
                                {lang === 'en' ? offer.clientTypeEn : offer.clientTypeEs}
                              </div>
                            </div>
                            <span className="font-mono-tabular shrink-0 text-[10.5px] font-extrabold text-[#047857]">
                              +${projectedReward}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px]">
                            <span className="truncate font-bold text-[#5a2813]">
                              {offer.requiredQty}× {prodName}
                            </span>
                            <span className="font-mono-tabular shrink-0 text-[9px] font-semibold text-[#784625]">
                              {lang === 'en' ? 'Stock' : 'Stock'}: {inStock}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-[9px] text-[#784625]">
                            <span>
                              {lang === 'en' ? `Due ${hh}` : `Límite ${hh}`}
                            </span>
                            <span className="font-mono-tabular text-[#b45309]">
                              {lang === 'en' ? `Miss -$${offer.softPenaltyMoney}` : `Fallo -$${offer.softPenaltyMoney}`}
                            </span>
                          </div>
                        </div>
                        {onAcceptLocalContract && (
                          <button
                            type="button"
                            disabled={Boolean(active)}
                            onClick={() =>
                              runWithTapGuard(
                                `dock_accept_contract_${offer.id}`,
                                () => onAcceptLocalContract(offer.id),
                                420,
                              )
                            }
                            className="w-full cursor-pointer rounded-md bg-gradient-to-b from-[#0284c7] to-[#0369a1] px-2 py-1 text-[10px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#0ea5e9] hover:to-[#0284c7] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                          >
                            {active
                              ? lang === 'en'
                                ? 'Finish active first'
                                : 'Termina el activo'
                              : lang === 'en'
                                ? 'Accept Contract'
                                : 'Aceptar encargo'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Vecinos habituales con nivel de lealtad por ciudad */}
                {(snapshot.neighborhoodRegulars?.length ?? 0) > 0 && (
                  <div className="rounded-xl border border-[#e0a863]/55 bg-[#fffaf0] p-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#b45309]" />
                        <span className="text-[11px] font-extrabold text-[#5a2813]">
                          {lang === 'en'
                            ? `Neighborhood Regulars · ${cityTitle}`
                            : `Vecinos Habituales de ${cityTitle}`}
                        </span>
                      </div>
                      <span className="text-[9.5px] font-semibold text-[#784625]">
                        {lang === 'en'
                          ? 'Happy service unlocks fixed tips & high-margin custom orders'
                          : 'Buena atención sube su lealtad: propina fija y pedidos propios'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {snapshot.neighborhoodRegulars.map((reg) => {
                        const favName = getProductText(reg.favoriteProductId, lang).name;
                        const isMax = reg.loyaltyLevel >= 5;
                        const pct = isMax
                          ? 100
                          : Math.min(100, Math.round((reg.loyaltyXp / Math.max(1, reg.loyaltyXpNext)) * 100));
                        return (
                          <div
                            key={reg.id}
                            className="rounded-lg border border-[#ecc38b]/60 bg-white px-2 py-1.5 shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="min-w-0">
                                <div className="truncate text-[10.5px] font-extrabold text-[#361c10]">
                                  {lang === 'en' ? reg.nameEn : reg.nameEs}
                                </div>
                                <div className="truncate text-[9px] font-semibold text-[#784625]">
                                  {lang === 'en' ? reg.roleEn : reg.roleEs} ·{' '}
                                  <span className="text-[#0f766e]">♥ {favName}</span>
                                </div>
                              </div>
                              <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-black text-[#92400e]">
                                {lang === 'en' ? `Lv.${reg.loyaltyLevel}` : `Nv.${reg.loyaltyLevel}`}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#fde68a]/60">
                              <div
                                className="h-full bg-gradient-to-r from-[#f59e0b] to-[#d97706] transition-[width] duration-200"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="font-mono-tabular mt-1 flex items-center justify-between text-[9px] font-bold text-[#6b391a]">
                              <span className="text-[#047857]">
                                +${reg.fixedTipBonus.toFixed(2)}{' '}
                                {lang === 'en' ? 'fixed tip' : 'prop. fija'} · +
                                {reg.customOrderBonusPct}%
                              </span>
                              <span>
                                {reg.happyVisitsCount}/{reg.visitsCount}{' '}
                                {lang === 'en' ? 'visits' : 'visitas'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {(totalPages > 1 || noticeText || boostLabels.length > 0) && (
            <div className="mt-1 flex items-center justify-between gap-1.5 border-t border-[#ecc38b]/45 pt-1 text-[10px] font-semibold text-[#784625]">
              <span className="min-w-0 truncate">
                {stationLabel ? `${stationLabel} · ` : ''}
                {noticeText}
              </span>

              <div className="flex shrink-0 items-center gap-1.5">
                {activeTab === 'upgrades' && (
                  <button
                    type="button"
                    onClick={onOpenDesign}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs transition-colors hover:from-[#2dd4bf] hover:to-[#0f766e] whitespace-nowrap"
                  >
                    <Paintbrush strokeWidth={2} className="h-3 w-3" />
                    <span>{t.designBtn}</span>
                  </button>
                )}
                {boostLabels.length > 0 && (
                  <span className="font-mono-tabular hidden font-bold text-[#b45309] sm:inline">
                    {boostLabels.join(' · ')}
                  </span>
                )}
                {totalPages > 1 && (
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fff4de] text-[#6b4228] hover:bg-[#ffebca] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft strokeWidth={2} className="h-3 w-3" />
                    </button>
                    <span className="font-mono-tabular px-0.5 text-[9.5px] font-extrabold text-[#5a2813]">
                      {safePage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fff4de] text-[#6b4228] hover:bg-[#ffebca] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight strokeWidth={2} className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

/**
 * @file ManagementDock.tsx
 * @description Panel inferior compacto, desplazable y colapsable de gestión
 * (Hornear y Stock, Mejoras y Automatización, Finanzas).
 * Cuando está minimizado muestra un botón flotante en la esquina inferior derecha
 * para despejar por completo la vista 3D.
 */

import React, { useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Globe,
  Lock,
  Minus,
  Paintbrush,
  Play,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Wheat,
  X,
  Coffee,
} from 'lucide-react';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatNoticeSpec,
  getAchievementText,
  getProductText,
  getShopItemText,
  getUpgradeText,
  STATION_TRANSLATIONS,
} from '../i18n/translations';
import {
  AdRewardType,
  BakerySnapshot,
  CORE_PRODUCT_IDS,
  COUNTRY_RECIPE_IDS,
  DockTab,
  FLOUR_PACK_COST,
  FLOUR_PACK_KG,
  hasOwnedShopBaseItem,
  isProductEligibleForOrders,
  ProductId,
  PRODUCTS_CATALOG,
  SecurityUpgradeId,
  SPECIALTY_PRODUCT_IDS,
  STAFF_SECURITY_UNLOCK_LEVEL,
  StaffRole,
  StationId,
  UpgradeId,
  UPGRADES_CATALOG,
} from '../types/bakery';

interface ManagementDockProps {
  snapshot: BakerySnapshot;
  collapsed: boolean;
  activeTab: DockTab;
  highlightedStation: StationId | null;
  onToggleCollapse: () => void;
  onChangeTab: (tab: DockTab) => void;
  onBuyFlour: () => void;
  onStartBake: (productId: ProductId) => void;
  onAdjustPrice: (productId: ProductId, delta: number) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onClaimAchievement: (achievementId: string) => void;
  onWatchAd: (adType: AdRewardType) => void;
  onOpenCoinShop: () => void;
  onOpenDesign: () => void;
  getNextUpgradeCost: (upgradeId: UpgradeId) => number | null;
  operatingCostPerCycle: number;
  onHireStaff: (role: StaffRole) => void;
  onTrainStaff: (staffId: string) => void;
  onFireStaff: (staffId: string) => void;
  onBuySecurityUpgrade: (upgradeId: SecurityUpgradeId) => void;
  onResearchRecipe: (productId: ProductId) => void;
}

export const ManagementDock: React.FC<ManagementDockProps> = ({
  snapshot,
  collapsed,
  activeTab,
  highlightedStation,
  onToggleCollapse,
  onChangeTab,
  onBuyFlour,
  onStartBake,
  onAdjustPrice,
  onBuyUpgrade,
  onClaimAchievement,
  onWatchAd,
  onOpenCoinShop,
  onOpenDesign,
  getNextUpgradeCost,
  operatingCostPerCycle,
  onHireStaff,
  onTrainStaff,
  onFireStaff,
  onBuySecurityUpgrade,
  onResearchRecipe,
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

  return (
    <div className="pointer-events-none fixed right-0 bottom-10 left-0 z-20 flex justify-center px-1.5 sm:px-2">
      {/* Contenedor principal compacto con scroll interno limpio */}
      <section className="pointer-events-auto flex max-h-[72dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-xl border border-[#e69f42]/65 bg-[#fffcf5]/97 text-[#361c10] shadow-xl sm:max-w-[820px]">
        {/* Cabecera fija del panel en tono cacao/caramelo rico: pestañas desplazables sin recorte, estado rápido y cerrar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 border-b border-[#f4ba54]/55 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-2 py-1 text-[#fff9ef] sm:px-2.5">
          <div className="bakery-scroll flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-lg bg-[#3c190a]/65 p-0.5">
            <button
              type="button"
              onClick={() => onChangeTab('bake')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'bake'
                  ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Flame className="h-3 w-3 shrink-0" />
              <span>{t.tabBake}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('upgrades')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'upgrades'
                  ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>{t.tabUpgrades}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('finances')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'finances'
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <TrendingUp className="h-3 w-3 shrink-0" />
              <span>{t.tabFinances}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('achievements')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'achievements'
                  ? 'bg-gradient-to-b from-[#9d5cf6] to-[#7335c8] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Trophy className="h-3 w-3 shrink-0" />
              <span>{t.tabAchievements}</span>
              {snapshot.claimableAchievementCount > 0 && (
                <span className="font-mono-tabular rounded bg-[#ffd24c] px-1 text-[9px] font-extrabold text-[#4a1e07]">
                  {snapshot.claimableAchievementCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('staff')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'staff'
                  ? 'bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Users className="h-3 w-3 shrink-0" />
              <span>{t.tabStaff}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('recipes')}
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                activeTab === 'recipes'
                  ? 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Coffee className="h-3 w-3 shrink-0" />
              <span>{t.tabRecipes}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {/* Estado de hornos */}
            <div className="font-mono-tabular hidden items-center gap-1 text-[10.5px] text-[#ffe8c5] sm:flex">
              <Flame className="h-3 w-3 text-[#ff9f43]" />
              <span>
                {t.ovens}: {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
              </span>
              {snapshot.activeBatches.slice(0, 3).map((b) => {
                const pct = Math.min(100, Math.round((b.elapsed / b.duration) * 100));
                return (
                  <div
                    key={b.id}
                    className="h-1 w-7 overflow-hidden rounded-full bg-[#3c190a]"
                    title={`${getProductText(b.productId, lang).shortName}: ${pct}%`}
                  >
                    <div
                      className="h-full bg-gradient-to-r from-[#ff9f43] to-[#fde047]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Botón rápido de anuncio 2x ganancias (verde esmeralda vibrante) */}
            <button
              type="button"
              onClick={() => onWatchAd('double_revenue')}
              className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65] whitespace-nowrap"
              title={t.adBoostTitle}
            >
              <Play className="h-2.5 w-2.5" />
              <span>{t.adBoostBtn}</span>
            </button>

            {/* Compra rápida de harina (dorado miel brillante) */}
            <button
              type="button"
              onClick={onBuyFlour}
              disabled={
                snapshot.money < FLOUR_PACK_COST ||
                snapshot.flourKg >= snapshot.maxFlourKg
              }
              className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#ffe066] to-[#f4a623] px-2 py-0.5 text-[10.5px] font-extrabold text-[#471e07] shadow-2xs transition-colors hover:from-[#ffe985] hover:to-[#fbb434] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Wheat className="h-3 w-3" />
              <span>
                {t.flourBtn} ({FLOUR_PACK_KG}kg · ${FLOUR_PACK_COST})
              </span>
            </button>

            {/* Harina gratis por anuncio recompensado cuando falta harina */}
            {snapshot.flourKg < snapshot.maxFlourKg && (
              <button
                type="button"
                onClick={() => onWatchAd('bonus_flour')}
                className="flex cursor-pointer items-center gap-1 rounded-md border border-[#fde68a]/65 bg-gradient-to-b from-[#7c3aed] to-[#5b21b6] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-2xs transition-colors hover:from-[#8b5cf6] hover:to-[#6d28d9] whitespace-nowrap"
                title={
                  lang === 'en'
                    ? 'Watch a short rewarded ad for +20kg flour + Tickets'
                    : 'Ver un anuncio recompensado para recibir +20kg de harina + Tickets'
                }
              >
                <Play className="h-2.5 w-2.5" />
                <span>{lang === 'en' ? '+20kg Flour (Ad)' : '+20kg Harina (Anuncio)'}</span>
              </button>
            )}

            {/* Botón claro de cerrar / ocultar panel */}
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex cursor-pointer items-center gap-0.5 rounded-md border border-[#ffd894]/40 bg-white/14 px-2 py-0.5 text-[10.5px] font-bold text-[#fff9ef] transition-colors hover:bg-white/24 whitespace-nowrap"
              title={t.hideTitle}
            >
              <span>{t.hide}</span>
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Cuerpo interno con scroll vertical limpio para evitar cortes en tarjetas */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-1.5 sm:p-2">
          {activeTab === 'bake' && (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-4">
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
                      className="flex flex-col justify-between rounded-xl border border-dashed border-[#e0a863]/55 bg-[#fff8eb] p-2 text-[#734525]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#4e2612]">
                          <span>{pText.name}</span>
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug">
                          {isTartaUpgradeNeeded
                            ? t.unlockTartaMsg
                            : t.unlockLevelMsg.replace('{level}', String(reqLv))}
                        </p>
                      </div>
                      {isTartaUpgradeNeeded ? (
                        <button
                          type="button"
                          onClick={() => onChangeTab('upgrades')}
                          className="mt-1.5 cursor-pointer self-start text-[11px] font-bold text-[#0d9488] hover:underline"
                        >
                          {t.goToUpgrades}
                        </button>
                      ) : (
                        <span className="font-mono-tabular mt-1.5 text-[11px] font-bold text-[#7c3aed]">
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

                const bakingCount = snapshot.activeBatches.filter(
                  (b) => b.productId === pid,
                ).length;
                const isFeatured = pid === snapshot.dailyFeaturedProductId;

                return (
                  <div
                    key={pid}
                    className={`flex flex-col justify-between rounded-xl border p-1.5 shadow-2xs sm:p-2 ${
                      isFeatured
                        ? 'border-[#eab308] bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] ring-1 ring-[#facc15]/60'
                        : originCountry
                          ? 'border-[#f59e0b]/55 bg-[#fff9e2]'
                          : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="flex min-w-0 flex-1 items-start gap-1 text-xs leading-tight font-bold text-[#361c10]">
                          {isFeatured ? (
                            <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#f59e0b] text-[#b45309]" />
                          ) : (
                            originCountry && (
                              <Globe className="mt-0.5 h-3 w-3 shrink-0 text-[#0d9488]" />
                            )
                          )}
                          <span className="break-words">{pText.name}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          {isFeatured && (
                            <span className="font-mono-tabular rounded bg-[#fde68a] px-1 py-0.2 text-[9px] font-extrabold text-[#92400e] ring-1 ring-[#eab308]/45">
                              +35%
                            </span>
                          )}
                          <span
                            className={`font-mono-tabular text-xs font-bold ${
                              state.stock === 0 ? 'text-[#dc2626]' : 'text-[#5b2d15]'
                            }`}
                          >
                            {state.stock}/{maxStock}
                          </span>
                        </div>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] leading-tight text-[#784625]">
                        <span className="truncate">
                          {isFeatured ? (
                            <span className="font-bold text-[#b45309]">
                              {t.dailySpecialBadge} ({t.dailySpecialBonus})
                            </span>
                          ) : (
                            <>
                              {cfg.flourCost}kg · +{cfg.batchSize} {t.uds}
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
                    </div>

                    {/* Control de precio */}
                    <div className="my-1 flex items-center justify-between rounded-lg border border-[#f2d09c]/60 bg-[#fff2dc] px-2 py-0.5">
                      <span className="truncate text-[11px] font-semibold text-[#6b391a]">
                        {priceLabel}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onAdjustPrice(pid, -cfg.priceStep)}
                          className="cursor-pointer rounded p-0.5 text-[#5b2d15] hover:bg-[#ffe1b3]"
                          title={t.priceDown}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tabular min-w-[44px] text-center text-xs font-bold text-[#361c10]">
                          ${state.price.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustPrice(pid, cfg.priceStep)}
                          className="cursor-pointer rounded p-0.5 text-[#5b2d15] hover:bg-[#ffe1b3]"
                          title={t.priceUp}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartBake(pid)}
                        disabled={!canBake}
                        className="flex-1 cursor-pointer rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2 py-1 text-xs font-extrabold text-[#3f1a06] shadow-2xs transition-colors hover:from-[#ffe378] hover:via-[#fcbd36] hover:to-[#f29822] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {t.bakeBtn} (+{cfg.batchSize})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-4">
              {UPGRADES_CATALOG.slice(pageStart, pageStart + ITEMS_PER_PAGE).map((u) => {
                const uText = getUpgradeText(u.id, lang);
                const lv = snapshot.upgrades[u.id];
                const isMax = lv >= u.maxLevel;
                const cost = getNextUpgradeCost(u.id);
                const levelLocked = snapshot.level < u.requiredLevel;
                const canAfford = !levelLocked && cost !== null && snapshot.money >= cost;

                return (
                  <div
                    key={u.id}
                    className={`flex flex-col justify-between rounded-xl border p-2 shadow-2xs ${
                      levelLocked
                        ? 'border-dashed border-[#c4b5fd]/70 bg-[#faf5ff]/85 opacity-95'
                        : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10]">
                          {uText.name}
                        </span>
                        <span className="font-mono-tabular shrink-0 text-[11px] font-bold text-[#0d9488]">
                          {levelLocked
                            ? `${lvShort}${u.requiredLevel}`
                            : `${lvShort} ${lv}/${u.maxLevel}`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#6e4123]">
                        {uText.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBuyUpgrade(u.id)}
                      disabled={levelLocked || isMax || !canAfford}
                      className={`mt-1.5 w-full cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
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
                          : `${t.upgradeBtn} · $${cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'finances' && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 [@media(max-height:540px)]:grid-cols-4">
                <div className="rounded-xl border border-[#a7f3d0] bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#0f766e]">{t.salesRevenue}</div>
                  <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#047857]">
                    +${snapshot.economy.totalRevenue.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {snapshot.economy.customersServed} {t.customersServed}
                  </div>
                </div>

                <div className="rounded-xl border border-[#fecaca] bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#9a3412]">{t.flourAndRent}</div>
                  <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#dc2626]">
                    -${totalCosts.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {t.rentPerCycle}: ${operatingCostPerCycle.toFixed(1)} / {t.perCycle}
                  </div>
                </div>

                <div className="rounded-xl border border-[#ecc38b]/65 bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#7a4526]">{t.netProfit}</div>
                  <div
                    className={`font-mono-tabular mt-0.5 text-base font-extrabold ${
                      netProfit >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                    }`}
                  >
                    {netProfit >= 0 ? '+' : ''}${netProfit.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {t.upgradesSpent}: ${snapshot.economy.totalUpgradeSpend.toFixed(0)}
                  </div>
                </div>

                <div className="rounded-xl border border-[#ecc38b]/65 bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-[#7a4526]">
                    <ShoppingBag className="h-3 w-3 text-[#ee5a4f]" />
                    <span>{t.prodAndSat}</span>
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#361c10]">
                    {snapshot.economy.batchesBaked} {t.batches}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {t.lostCustomers}: {snapshot.economy.customersLost}
                  </div>
                </div>
              </div>

              {/* Espacios para anuncios recompensados AdMob */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/45 bg-[#fff8dc] px-3 py-2">
                <span className="text-xs font-bold text-[#78350f]">
                  {t.adBonusesTitle}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{t.adDoubleBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#ffe066] to-[#f4a623] px-3 py-1.5 text-xs font-extrabold text-[#471e07] shadow-2xs transition-colors hover:from-[#ffe985] hover:to-[#fbb434]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{t.adTicketsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCoinShop}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:from-[#2dd4bf] hover:to-[#0f766e]"
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span>{t.buyCoinsBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'achievements' && (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-4">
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
                    className={`flex flex-col justify-between rounded-xl border p-2 shadow-2xs ${
                      ach.claimed
                        ? 'border-[#10b981]/35 bg-[#ecfdf5]'
                        : readyToClaim
                          ? 'border-[#f59e0b]/65 bg-[#fff8dc]'
                          : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10]">
                          {aText.title}
                        </span>
                        <span className="font-mono-tabular shrink-0 text-[11px] font-bold text-[#6e4123]">
                          {ach.progress}/{ach.target}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#784625]">
                        {aText.description}
                      </p>

                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#efe2f8]">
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

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="font-mono-tabular flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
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
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#d1fae5] px-2 py-0.5 text-[11px] font-bold text-[#065f46]">
                          <Check className="h-3 w-3" />
                          <span>{c.completed}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!readyToClaim}
                          onClick={() => onClaimAchievement(ach.id)}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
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
            return (
            <div className="flex flex-col gap-2">
              {staffSecurityLocked && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#7c3aed]/55 bg-[#faf5ff] px-3 py-2 text-xs text-[#5b21b6]">
                  <div className="flex items-center gap-1.5 font-extrabold">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
                    <span>
                      {lang === 'es'
                        ? `Personal y Seguridad se desbloquean en Nivel ${STAFF_SECURITY_UNLOCK_LEVEL}`
                        : `Staff & Security unlock at Level ${STAFF_SECURITY_UNLOCK_LEVEL}`}
                    </span>
                  </div>
                  <span className="font-mono-tabular rounded-md bg-[#ede9fe] px-2 py-0.5 text-[10.5px] font-extrabold text-[#6d28d9]">
                    {t.currentLevel}: {snapshot.level}/{STAFF_SECURITY_UNLOCK_LEVEL}
                  </span>
                </div>
              )}

              <div className={`rounded-xl border border-[#e0a863]/55 bg-[#fff8eb] p-2 text-xs ${staffSecurityLocked ? 'opacity-75' : ''}`}>
                <div className="font-extrabold text-[#4e2612]">{t.staffTitle}</div>
                <p className="mt-0.5 text-[10px] leading-snug text-[#784625]">
                  {lang === 'es'
                    ? 'Cada empleado trabaja de forma automática y visible en la panadería. Sin personal, los hornos y cobros se manejan manualmente.'
                    : 'Each hired employee automates real visible work in the bakery. Without staff, ovens and customer service run manually.'}
                </p>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={staffSecurityLocked || snapshot.money < 240}
                    onClick={() => onHireStaff('baker')}
                    className="flex cursor-pointer flex-col items-start rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-2.5 py-1.5 text-left text-white shadow-xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="text-[11px] font-extrabold">
                      {staffSecurityLocked ? `Nv.${STAFF_SECURITY_UNLOCK_LEVEL} · ` : '+ '}
                      {lang === 'es' ? 'Panadero / Hornero ($240)' : 'Baker / Oven Helper ($240)'}
                    </span>
                    <span className="mt-0.5 text-[9.5px] leading-tight text-white/90">
                      {lang === 'es'
                        ? 'Hornea recetas en hornos libres y abastece vitrinas'
                        : 'Bakes needed recipes in idle ovens & restocks displays'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={staffSecurityLocked || snapshot.money < 120}
                    onClick={() => onHireStaff('waiter')}
                    className="flex cursor-pointer flex-col items-start rounded-lg bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] px-2.5 py-1.5 text-left text-white shadow-xs hover:from-[#2563eb] hover:to-[#1e40af] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="text-[11px] font-extrabold">
                      {staffSecurityLocked ? `Nv.${STAFF_SECURITY_UNLOCK_LEVEL} · ` : '+ '}
                      {lang === 'es' ? 'Cajero / Mesero ($120)' : 'Cashier / Server ($120)'}
                    </span>
                    <span className="mt-0.5 text-[9.5px] leading-tight text-white/90">
                      {lang === 'es'
                        ? 'Cobra en caja y lleva pedidos y bebidas a mesas'
                        : 'Serves counter, delivers to seated tables & collects tips'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={staffSecurityLocked || snapshot.money < 200}
                    onClick={() => onHireStaff('guard')}
                    className="flex cursor-pointer flex-col items-start rounded-lg bg-gradient-to-b from-[#334155] to-[#0f172a] px-2.5 py-1.5 text-left text-white shadow-xs hover:from-[#475569] hover:to-[#1e293b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="text-[11px] font-extrabold">
                      {staffSecurityLocked ? `Nv.${STAFF_SECURITY_UNLOCK_LEVEL} · ` : '+ '}
                      {lang === 'es' ? 'Velador Nocturno ($200)' : 'Night Guard ($200)'}
                    </span>
                    <span className="mt-0.5 text-[9.5px] leading-tight text-white/90">
                      {lang === 'es'
                        ? 'Patrulla la entrada (21:00–05:00) y detiene ladrones'
                        : 'Patrols entrance (21:00–05:00) & stops thieves'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Hired Staff List */}
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {snapshot.hiredStaff.map((staff) => {
                  const roleTag =
                    staff.role === 'baker'
                      ? lang === 'es'
                        ? 'Panadero'
                        : 'Baker'
                      : staff.role === 'waiter'
                        ? lang === 'es'
                          ? 'Cajero/Mesero'
                          : 'Cashier/Server'
                        : staff.role === 'guard'
                          ? lang === 'es'
                            ? 'Velador 21:00–05:00'
                            : 'Night Guard 21:00–05:00'
                          : lang === 'es'
                            ? 'Operario'
                            : 'Operator';
                  return (
                    <div key={staff.id} className="flex items-center justify-between rounded-xl border border-[#dfb580]/50 bg-white p-2 shadow-2xs">
                      <div className="min-w-0 pr-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-xs font-extrabold text-[#361c10]">{staff.name}</span>
                          <span className="rounded bg-[#fef3c7] px-1.5 py-0.2 text-[9px] font-bold text-[#92400e]">
                            {roleTag}
                          </span>
                        </div>
                        <div className="text-[10px] font-semibold text-[#784625]">
                          {lang === 'es' ? `Nv. ${staff.level}` : `Lv. ${staff.level}`} · {staff.traitName} (+{staff.bonusPercent}%)
                        </div>
                        <div className="text-[9.5px] text-[#9a785c]">
                          {lang === 'es' ? `Sueldo: $${staff.upkeepCost}/ciclo` : `Wage: $${staff.upkeepCost}/cycle`}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={staffSecurityLocked}
                          onClick={() => onTrainStaff(staff.id)}
                          className="cursor-pointer rounded-md bg-[#e0f2fe] px-2 py-1 text-[10px] font-bold text-[#0369a1] hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {t.train} (${Math.round(staff.hiredCost * 0.65 * staff.level)})
                        </button>
                        <button
                          type="button"
                          onClick={() => onFireStaff(staff.id)}
                          className="cursor-pointer rounded-md bg-[#fee2e2] px-2 py-1 text-[10px] font-bold text-[#b91c1c] hover:bg-[#fecaca]"
                        >
                          {t.fire}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {snapshot.hiredStaff.length === 0 && (
                  <div className="py-3 text-center text-xs font-semibold text-[#9a785c] sm:col-span-2">
                    {staffSecurityLocked
                      ? lang === 'es'
                        ? `Alcanza el Nivel ${STAFF_SECURITY_UNLOCK_LEVEL} para contratar Panadero, Cajero/Mesero y Velador Nocturno.`
                        : `Reach Level ${STAFF_SECURITY_UNLOCK_LEVEL} to hire Baker, Cashier/Server & Night Guard staff.`
                      : lang === 'es'
                        ? 'Sin personal contratado aún. Contrata un Panadero, Cajero/Mesero o Velador Nocturno para automatizar tu panadería.'
                        : 'No staff hired yet. Hire a Baker, Cashier/Server, or Night Guard to automate your bakery.'}
                  </div>
                )}
              </div>

              {/* Security Upgrades */}
              <div className={`mt-1 rounded-xl border border-[#e0a863]/55 bg-[#fff8eb] p-2 text-xs ${staffSecurityLocked ? 'opacity-75' : ''}`}>
                <div className="font-extrabold text-[#4e2612]">{t.securityTitle}</div>
                <div className="text-[10px] text-[#784625]">{t.securityDesc}</div>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {(['alarm', 'cameras', 'reinforced_locks', 'guard'] as SecurityUpgradeId[]).map((secId) => {
                    const lv = snapshot.securityUpgrades[secId] ?? 0;
                    const baseCost = secId === 'alarm' ? 140 : secId === 'cameras' ? 220 : secId === 'reinforced_locks' ? 310 : 450;
                    const cost = lv < 3 ? Math.round(baseCost * (lv + 1)) : 0;
                    const name = secId === 'alarm' ? t.alarm : secId === 'cameras' ? t.cameras : secId === 'reinforced_locks' ? t.locks : t.guard;
                    return (
                      <div key={secId} className="flex items-center justify-between rounded-xl border border-[#dfb580]/50 bg-white p-2 shadow-2xs">
                        <div>
                          <div className="text-xs font-extrabold text-[#361c10]">{name}</div>
                          <div className="text-[10px] font-semibold text-[#784625]">
                            {lang === 'es' ? `Nivel ${lv}/3` : `Level ${lv}/3`}
                          </div>
                        </div>
                        {lv < 3 ? (
                          <button
                            type="button"
                            disabled={staffSecurityLocked || snapshot.money < cost}
                            onClick={() => onBuySecurityUpgrade(secId)}
                            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#10b981] to-[#047857] px-2.5 py-1 text-xs font-bold text-white shadow-2xs hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {staffSecurityLocked
                              ? `${lang === 'es' ? 'Nv.' : 'Lv.'} ${STAFF_SECURITY_UNLOCK_LEVEL}`
                              : `${lang === 'es' ? 'Mejorar' : 'Upgrade'} ($${cost})`}
                          </button>
                        ) : (
                          <span className="rounded bg-[#d1fae5] px-2 py-1 text-xs font-bold text-[#065f46]">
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
            <div className="flex flex-col gap-2 p-2">
              <div className="flex items-center justify-between border-b border-[#dfb580]/40 pb-1.5">
                <div>
                  <h4 className="text-xs font-extrabold text-[#4a2010]">{t.recipesTitle}</h4>
                  <p className="text-[10px] text-[#784625]">{t.recipesSubtitle}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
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
                      className={`flex flex-col justify-between rounded-xl border p-2.5 shadow-2xs transition-all ${
                        isResearched
                          ? 'border-[#10b981]/50 bg-gradient-to-b from-[#f0fdf4] to-white'
                          : levelLocked || !hasReqMachine
                            ? 'border-dashed border-[#c4b5fd]/75 bg-[#faf5ff]/85'
                            : 'border-[#dfb580]/60 bg-white/95'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="min-w-0 flex-1 text-xs leading-tight font-extrabold break-words text-[#361c10]">
                            {pText.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span
                              className={`font-mono-tabular rounded-md px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap ${
                                levelLocked
                                  ? 'bg-[#ede9fe] text-[#6d28d9]'
                                  : 'bg-[#dcfce7] text-[#15803d]'
                              }`}
                            >
                              {lang === 'es' ? `Nv.${reqLevel}` : `Lv.${reqLevel}`}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold whitespace-nowrap ${
                                cfg.isBeverage
                                  ? 'bg-[#e0f2fe] text-[#0369a1]'
                                  : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {cfg.isBeverage ? t.beverageBadge : t.specialtyBadge}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#5c3116]">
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
                            className={`mt-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-bold ${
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

                      <div className="mt-2.5 pt-1.5 border-t border-[#dfb580]/30">
                        {isResearched ? (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-extrabold text-[#047857]">
                              <span>{t.masteryLevel} {mLevel}/5</span>
                              <span className="text-[#059669] font-mono-tabular">{mXp}/{mNext} XP</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#d1fae5]">
                              <div
                                className="h-full bg-gradient-to-r from-[#10b981] to-[#047857] transition-all duration-300"
                                style={{ width: `${xpPct}%` }}
                              />
                            </div>
                            <div className="text-[9px] font-semibold text-[#065f46]">
                              {t.masteryBonus} (+{(mLevel - 1) * 3}%)
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onResearchRecipe(pid)}
                            disabled={!canResearch}
                            className={`flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg py-1 text-xs font-bold shadow-xs transition-colors disabled:cursor-not-allowed ${
                              levelLocked || !hasReqMachine
                                ? 'bg-[#ede9fe] text-[#6d28d9]'
                                : 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white hover:from-[#fbbf24] hover:to-[#b45309] disabled:opacity-45'
                            }`}
                          >
                            {levelLocked ? (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>
                                  {t.requiresLevel} {reqLevel}
                                </span>
                              </>
                            ) : !hasReqMachine ? (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>
                                  {lang === 'es' ? 'Compra máquina en Tienda' : 'Buy machine in Shop'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-3 w-3" />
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

          {(totalPages > 1 || noticeText || boostLabels.length > 0) && (
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#ecc38b]/45 pt-1.5 text-[11px] font-semibold text-[#784625]">
              <span className="min-w-0 truncate">
                {stationLabel ? `${stationLabel} · ` : ''}
                {noticeText}
              </span>

              <div className="flex shrink-0 items-center gap-2">
                {activeTab === 'upgrades' && (
                  <button
                    type="button"
                    onClick={onOpenDesign}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition-colors hover:from-[#2dd4bf] hover:to-[#0f766e] whitespace-nowrap"
                  >
                    <Paintbrush className="h-3 w-3" />
                    <span>{t.designBtn}</span>
                  </button>
                )}
                {boostLabels.length > 0 && (
                  <span className="font-mono-tabular hidden font-bold text-[#b45309] sm:inline">
                    {boostLabels.join(' · ')}
                  </span>
                )}
                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#dfb580] bg-[#fff4de] text-[#6b4228] hover:bg-[#ffebca] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono-tabular px-0.5 text-[10px] font-extrabold text-[#5a2813]">
                      {safePage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#dfb580] bg-[#fff4de] text-[#6b4228] hover:bg-[#ffebca] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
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

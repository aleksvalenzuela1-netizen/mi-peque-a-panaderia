/**
 * @file ManagementDock.tsx
 * @description Panel inferior compacto, desplazable y colapsable de gestión
 * (Hornear y Stock, Mejoras y Automatización, Finanzas).
 * Cuando está minimizado muestra un botón flotante en la esquina inferior derecha
 * para despejar por completo la vista 3D.
 */

import React from 'react';
import {
  Check,
  Coins,
  Flame,
  Globe,
  Lock,
  Minus,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy,
  Wheat,
  X,
} from 'lucide-react';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatNoticeSpec,
  getAchievementText,
  getProductText,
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
  ProductId,
  PRODUCTS_CATALOG,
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
  onToggleAutoBake: (productId: ProductId) => void;
  onBuyUpgrade: (upgradeId: UpgradeId) => void;
  onClaimAchievement: (achievementId: string) => void;
  onWatchAd: (adType: AdRewardType) => void;
  onOpenCoinShop: () => void;
  getNextUpgradeCost: (upgradeId: UpgradeId) => number | null;
  operatingCostPerCycle: number;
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
  onToggleAutoBake,
  onBuyUpgrade,
  onClaimAchievement,
  onWatchAd,
  onOpenCoinShop,
  getNextUpgradeCost,
  operatingCostPerCycle,
}) => {
  const { lang, text } = useLanguage();
  const t = text.dock;
  const c = text.common;
  const lvShort = text.topBar.lvShort;

  const hasAutomation =
    snapshot.upgrades.bakerAssistant > 0 || snapshot.upgrades.autoRestock > 0;
  const totalCosts = snapshot.economy.totalIngredientCost + snapshot.economy.totalOperatingCost;
  const netProfit = snapshot.economy.totalRevenue - totalCosts;

  // Cuando está oculto, BottomBarHUD muestra el botón "Gestionar panadería"
  if (collapsed) {
    return null;
  }

  const boostLabels: string[] = [];
  if (snapshot.activeBoosts.doubleRevenue > 0) {
    boostLabels.push(`2× € (${Math.ceil(snapshot.activeBoosts.doubleRevenue)}s)`);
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

  return (
    <div className="pointer-events-none fixed right-0 bottom-14 left-0 z-10 flex justify-center px-3">
      {/* Contenedor principal compacto con altura máxima acotada y scroll interno */}
      <section className="pointer-events-auto flex max-h-[55vh] w-full max-w-[960px] flex-col overflow-hidden rounded-2xl border-2 border-[#e69f42]/65 bg-[#fffcf5]/97 text-[#361c10] shadow-[0_14px_34px_rgba(52,22,8,0.28)]">
        {/* Cabecera fija del panel en tono cacao/caramelo rico: pestañas, estado rápido y cerrar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b-2 border-[#f4ba54]/55 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-2.5 py-1.5 text-[#fff9ef] sm:px-3">
          <div className="flex items-center gap-1 rounded-xl bg-[#3c190a]/65 p-0.5">
            <button
              type="button"
              onClick={() => onChangeTab('bake')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'bake'
                  ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{t.tabBake}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('upgrades')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'upgrades'
                  ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.tabUpgrades}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('finances')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'finances'
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{t.tabFinances}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('achievements')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'achievements'
                  ? 'bg-gradient-to-b from-[#9d5cf6] to-[#7335c8] text-white shadow-xs'
                  : 'text-[#fde6c4] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{t.tabAchievements}</span>
              {snapshot.claimableAchievementCount > 0 && (
                <span className="font-mono-tabular rounded-md bg-[#ffd24c] px-1.5 py-0.2 text-[10px] font-extrabold text-[#4a1e07]">
                  {snapshot.claimableAchievementCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Estado de hornos */}
            <div className="font-mono-tabular hidden items-center gap-1.5 text-xs text-[#ffe8c5] sm:flex">
              <Flame className="h-3.5 w-3.5 text-[#ff9f43]" />
              <span>
                {t.ovens}: {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
              </span>
              {snapshot.activeBatches.slice(0, 3).map((b) => {
                const pct = Math.min(100, Math.round((b.elapsed / b.duration) * 100));
                return (
                  <div
                    key={b.id}
                    className="h-1.5 w-8 overflow-hidden rounded-full bg-[#3c190a]"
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
              className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-xs font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65] whitespace-nowrap"
              title={t.adBoostTitle}
            >
              <Play className="h-3 w-3" />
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
              className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#ffe066] to-[#f4a623] px-2.5 py-1 text-xs font-extrabold text-[#471e07] shadow-2xs transition-colors hover:from-[#ffe985] hover:to-[#fbb434] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Wheat className="h-3.5 w-3.5" />
              <span>
                {t.flourBtn} ({FLOUR_PACK_KG}kg · €{FLOUR_PACK_COST})
              </span>
            </button>

            {/* Botón claro de cerrar / ocultar panel */}
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#ffd894]/40 bg-white/14 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-white/24 whitespace-nowrap"
              title={t.hideTitle}
            >
              <span>{t.hide}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Cuerpo desplazable del panel */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-2 sm:p-2.5">
          {activeTab === 'bake' && (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-3">
              {[
                ...COUNTRY_RECIPE_IDS.filter((rid) => snapshot.products[rid]?.unlocked),
                ...CORE_PRODUCT_IDS,
              ].map((pid) => {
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

                if (!state.unlocked) {
                  const isLevelUnlock = pid !== 'tarta' && (cfg.unlockLevel ?? 1) > 1;
                  return (
                    <div
                      key={pid}
                      className="flex flex-col justify-between rounded-xl border border-dashed border-[#e0a863]/55 bg-[#fff8eb] p-2 text-[#734525]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#4e2612]">
                          <span>{pText.name}</span>
                          <Lock className="h-3.5 w-3.5 text-[#d97706]" />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug">
                          {isLevelUnlock
                            ? t.unlockLevelMsg.replace('{level}', String(cfg.unlockLevel ?? 1))
                            : t.unlockTartaMsg}
                        </p>
                      </div>
                      {!isLevelUnlock ? (
                        <button
                          type="button"
                          onClick={() => onChangeTab('upgrades')}
                          className="mt-1.5 cursor-pointer self-start text-[11px] font-bold text-[#0d9488] hover:underline"
                        >
                          {t.goToUpgrades}
                        </button>
                      ) : (
                        <span className="font-mono-tabular mt-1.5 text-[11px] font-bold text-[#7c3aed]">
                          {t.currentLevel}: {snapshot.level}/{cfg.unlockLevel}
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

                return (
                  <div
                    key={pid}
                    className={`flex flex-col justify-between rounded-xl border p-1.5 shadow-2xs sm:p-2 ${
                      originCountry
                        ? 'border-[#f59e0b]/55 bg-[#fff9e2]'
                        : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="flex min-w-0 items-center gap-1 truncate text-xs font-bold text-[#361c10]">
                          {originCountry && (
                            <Globe className="h-3 w-3 shrink-0 text-[#0d9488]" />
                          )}
                          <span className="truncate">{pText.name}</span>
                        </span>
                        <span
                          className={`font-mono-tabular shrink-0 text-xs font-bold ${
                            state.stock === 0 ? 'text-[#dc2626]' : 'text-[#5b2d15]'
                          }`}
                        >
                          {state.stock}/{maxStock}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between text-[11px] leading-tight text-[#784625]">
                        <span className="truncate">
                          {cfg.flourCost}kg · +{cfg.batchSize} {t.uds}
                          {originCountry ? ` · ${originCountry}` : ''}
                        </span>
                        {bakingCount > 0 && (
                          <span className="font-bold text-[#e04c42]">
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
                          €{state.price.toFixed(2)}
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

                      {hasAutomation && (
                        <button
                          type="button"
                          onClick={() => onToggleAutoBake(pid)}
                          className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                            state.autoBakeEnabled
                              ? 'border-[#047857] bg-gradient-to-b from-[#16be7e] to-[#047857] text-white'
                              : 'border-[#e6b87c]/60 bg-white text-[#6b391a] hover:bg-[#fff2dc]'
                          }`}
                          title={t.autoTitle}
                        >
                          {t.auto}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {UPGRADES_CATALOG.map((u) => {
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
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-[#361c10]">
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
                          : `${t.upgradeBtn} · €${cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'finances' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-[#a7f3d0] bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#0f766e]">{t.salesRevenue}</div>
                  <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#047857]">
                    +€{snapshot.economy.totalRevenue.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {snapshot.economy.customersServed} {t.customersServed}
                  </div>
                </div>

                <div className="rounded-xl border border-[#fecaca] bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#9a3412]">{t.flourAndRent}</div>
                  <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#dc2626]">
                    -€{totalCosts.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {t.rentPerCycle}: €{operatingCostPerCycle.toFixed(1)} / {t.perCycle}
                  </div>
                </div>

                <div className="rounded-xl border border-[#ecc38b]/65 bg-[#fffcf5] p-2.5 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#7a4526]">{t.netProfit}</div>
                  <div
                    className={`font-mono-tabular mt-0.5 text-base font-extrabold ${
                      netProfit >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                    }`}
                  >
                    {netProfit >= 0 ? '+' : ''}€{netProfit.toFixed(2)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e4123]">
                    {t.upgradesSpent}: €{snapshot.economy.totalUpgradeSpend.toFixed(0)}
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {snapshot.achievements.map((ach) => {
                const aText = getAchievementText(ach, lang);
                const pct = Math.min(
                  100,
                  Math.round((ach.progress / Math.max(1, ach.target)) * 100),
                );
                const readyToClaim = !ach.claimed && ach.progress >= ach.target;

                return (
                  <div
                    key={ach.id}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 shadow-2xs ${
                      ach.claimed
                        ? 'border-[#10b981]/35 bg-[#ecfdf5]'
                        : readyToClaim
                          ? 'border-[#f59e0b]/65 bg-[#fff8dc]'
                          : 'border-[#ecc38b]/60 bg-[#fffaf1]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-[#361c10]">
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
                          <span className="text-[#047857]">+€{ach.rewardMoney}</span>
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

          {(noticeText || boostLabels.length > 0) && (
            <div className="mt-2 flex items-center justify-between gap-2 truncate border-t border-[#ecc38b]/45 pt-1.5 text-[11px] font-semibold text-[#784625]">
              <span className="truncate">
                {stationLabel ? `${stationLabel} · ` : ''}
                {noticeText}
              </span>
              {boostLabels.length > 0 && (
                <span className="font-mono-tabular shrink-0 font-bold text-[#b45309]">
                  {boostLabels.join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

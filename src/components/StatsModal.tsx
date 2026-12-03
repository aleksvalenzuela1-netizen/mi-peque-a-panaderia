/**
 * @file StatsModal.tsx
 * @description Panel modal de Estadísticas del Negocio (panes vendidos, ingresos, gastos en ingredientes,
 * ganancia neta, clientes VIP atendidos y desglose por receta).
 * Sin backdrop-filter para conservar la fluidez del viewport 3D.
 */

import React, { useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wheat,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getProductText } from '../i18n/translations';
import { BakerySnapshot, ProductId, PRODUCTS_CATALOG } from '../types/bakery';

interface StatsModalProps {
  snapshot: BakerySnapshot;
  onClose: () => void;
}

const BREADS_PER_PAGE = 6;

export const StatsModal: React.FC<StatsModalProps> = ({ snapshot, onClose }) => {
  const { lang, text } = useLanguage();
  const t = text.stats;
  const c = text.common;
  const uds = text.dock.uds;
  const [breadPage, setBreadPage] = useState(0);

  const { economy } = snapshot;
  const operatingAndIngredients =
    economy.totalIngredientCost + economy.totalOperatingCost;
  const netProfit = economy.totalRevenue - operatingAndIngredients;
  const unlockedProducts = (Object.keys(PRODUCTS_CATALOG) as ProductId[]).filter(
    (pid) => snapshot.products[pid].unlocked || snapshot.products[pid].totalSold > 0,
  );
  const maxSoldByProduct = Math.max(
    1,
    ...unlockedProducts.map((pid) => snapshot.products[pid].totalSold),
  );
  const totalBreadPages = Math.max(1, Math.ceil(unlockedProducts.length / BREADS_PER_PAGE));
  const safeBreadPage = Math.min(breadPage, totalBreadPages - 1);
  const visibleProducts = unlockedProducts.slice(
    safeBreadPage * BREADS_PER_PAGE,
    (safeBreadPage + 1) * BREADS_PER_PAGE,
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[740px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-[#4ae2cd]" />
            <h2 className="font-display truncate text-base font-bold text-[#fff9ef] sm:text-lg">
              {t.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-3.5 w-3.5" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Contenido 2 columnas adaptativo con scroll interno */}
        <div className="bakery-scroll grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-2.5 sm:grid-cols-2 sm:p-3">
          {/* Métricas principales */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                <ShoppingBag className="h-3 w-3 shrink-0 text-[#ee5a4f]" />
                <span className="truncate">{t.totalSold}</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#361c10]">
                {economy.customersServed}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#6b4228]">
                {economy.batchesBaked} {t.batchesBaked}
              </div>
            </div>

            <div className="rounded-xl border border-[#16be7e]/40 bg-[#ecfdf5] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#047857]">
                <TrendingUp className="h-3 w-3 shrink-0 text-[#059669]" />
                <span className="truncate">{t.totalRevenue}</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#047857]">
                ${economy.totalRevenue.toFixed(0)}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#065f46]">
                {c.day} {economy.dayNumber} · {Math.round(snapshot.popularity)}%
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                <Wheat className="h-3 w-3 shrink-0 text-[#d97706]" />
                <span className="truncate">{t.ingredientSpend}</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#dc2626]">
                ${economy.totalIngredientCost.toFixed(0)}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#6b4228]">
                {economy.flourPacksBought} {t.flourBought}
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                <Receipt className="h-3 w-3 shrink-0 text-[#0d9488]" />
                <span className="truncate">{t.netProfit}</span>
              </div>
              <div
                className={`font-mono-tabular mt-0.5 text-base font-extrabold ${
                  netProfit >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                }`}
              >
                {netProfit >= 0 ? '+' : ''}${netProfit.toFixed(0)}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#6b4228]">
                {t.includesRent.replace('{amount}', economy.totalOperatingCost.toFixed(0))}
              </div>
            </div>

            <div className="rounded-xl border border-[#f59e0b]/60 bg-[#fff8dc] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#92400e]">
                <Crown className="h-3 w-3 shrink-0 text-[#d97706]" />
                <span className="truncate">{t.vipServed}</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#b45309]">
                {economy.vipServed}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#92400e]">
                {economy.goldenTicketsEarned} {t.ticketsEarned}
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                <Flame className="h-3 w-3 shrink-0 text-[#ea580c]" />
                <span className="truncate">{t.investment}</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-extrabold text-[#361c10]">
                ${economy.totalUpgradeSpend.toFixed(0)}
              </div>
              <div className="font-mono-tabular truncate text-[10px] text-[#6b4228]">
                {t.upgradesAndLost
                  .replace('{upgrades}', String(economy.upgradesBought))
                  .replace('{lost}', String(economy.customersLost))}
              </div>
            </div>
          </div>

          {/* Desglose de ventas por receta */}
          <div className="flex flex-col justify-between rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-[11px] font-bold uppercase tracking-wide text-[#0d9488]">
                  {t.salesByBread}
                </h3>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="font-mono-tabular rounded-full border border-[#c084fc]/45 bg-[#f5ecff] px-2 py-0.5 text-[10px] font-bold text-[#6d28d9]">
                    {c.level} {snapshot.level}
                  </span>
                  {totalBreadPages > 1 && (
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={safeBreadPage <= 0}
                        onClick={() => setBreadPage((p) => Math.max(0, p - 1))}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fffcf5] text-[#5c351e] disabled:opacity-40"
                        aria-label="Prev"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <span className="font-mono-tabular text-[10px] font-bold text-[#361c10]">
                        {safeBreadPage + 1}/{totalBreadPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeBreadPage >= totalBreadPages - 1}
                        onClick={() => setBreadPage((p) => Math.min(totalBreadPages - 1, p + 1))}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fffcf5] text-[#5c351e] disabled:opacity-40"
                        aria-label="Next"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1.5 sm:grid-cols-1">
                {visibleProducts.map((pid) => {
                  const cfg = PRODUCTS_CATALOG[pid];
                  const pText = getProductText(pid, lang);
                  const prod = snapshot.products[pid];
                  const barPct = Math.round((prod.totalSold / maxSoldByProduct) * 100);

                  return (
                    <div key={pid} className="space-y-0.5">
                      <div className="flex items-start justify-between gap-1 text-[11px]">
                        <span className="min-w-0 flex-1 leading-tight font-bold break-words text-[#361c10]">
                          {pText.name}
                        </span>
                        <span className="font-mono-tabular shrink-0 font-semibold text-[#6b4228]">
                          {prod.totalSold} {uds} · ${prod.price.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.max(prod.totalSold > 0 ? 4 : 0, barPct)}%`,
                            backgroundColor: cfg.colorHex,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pie compacto */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2 text-[11px] text-[#6b4228]">
          <span className="truncate">{t.footer}</span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-4 py-1 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {c.close}
          </button>
        </div>
      </div>
    </div>
  );
};

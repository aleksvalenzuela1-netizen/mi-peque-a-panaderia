/**
 * @file StatsModal.tsx
 * @description Panel modal de Estadísticas del Negocio (panes vendidos, ingresos, gastos en ingredientes,
 * ganancia neta, clientes VIP atendidos y desglose por receta).
 * Sin backdrop-filter para conservar la fluidez del viewport 3D.
 */

import React from 'react';
import {
  BarChart3,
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

export const StatsModal: React.FC<StatsModalProps> = ({ snapshot, onClose }) => {
  const { lang, text } = useLanguage();
  const t = text.stats;
  const c = text.common;
  const uds = text.dock.uds;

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

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3.5 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 shrink-0 text-[#4ae2cd]" />
              <h2 className="font-display truncate text-xl font-bold text-[#fff9ef]">
                {t.title}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#f6d9b3]">{t.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-3 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-4 w-4" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {/* Métricas principales */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7a4b2a]">
                <ShoppingBag className="h-3.5 w-3.5 text-[#ee5a4f]" />
                <span>{t.totalSold}</span>
              </div>
              <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#361c10]">
                {economy.customersServed}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#6b4228]">
                {economy.batchesBaked} {t.batchesBaked}
              </div>
            </div>

            <div className="rounded-xl border border-[#16be7e]/40 bg-[#ecfdf5] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                <TrendingUp className="h-3.5 w-3.5 text-[#059669]" />
                <span>{t.totalRevenue}</span>
              </div>
              <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#047857]">
                €{economy.totalRevenue.toFixed(2)}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#065f46]">
                {c.day} {economy.dayNumber} · {t.popularity} {snapshot.popularity}%
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7a4b2a]">
                <Wheat className="h-3.5 w-3.5 text-[#d97706]" />
                <span>{t.ingredientSpend}</span>
              </div>
              <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#dc2626]">
                €{economy.totalIngredientCost.toFixed(2)}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#6b4228]">
                {economy.flourPacksBought} {t.flourBought}
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7a4b2a]">
                <Receipt className="h-3.5 w-3.5 text-[#0d9488]" />
                <span>{t.netProfit}</span>
              </div>
              <div
                className={`font-mono-tabular mt-1 text-xl font-extrabold ${
                  netProfit >= 0 ? 'text-[#047857]' : 'text-[#dc2626]'
                }`}
              >
                {netProfit >= 0 ? '+' : ''}€{netProfit.toFixed(2)}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#6b4228]">
                {t.includesRent.replace('{amount}', economy.totalOperatingCost.toFixed(2))}
              </div>
            </div>

            <div className="rounded-xl border border-[#f59e0b]/60 bg-[#fff8dc] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#92400e]">
                <Crown className="h-3.5 w-3.5 text-[#d97706]" />
                <span>{t.vipServed}</span>
              </div>
              <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#b45309]">
                {economy.vipServed}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#92400e]">
                {economy.goldenTicketsEarned} {t.ticketsEarned}
              </div>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7a4b2a]">
                <Flame className="h-3.5 w-3.5 text-[#ea580c]" />
                <span>{t.investment}</span>
              </div>
              <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#361c10]">
                €{economy.totalUpgradeSpend.toFixed(0)}
              </div>
              <div className="font-mono-tabular mt-0.5 text-[11px] text-[#6b4228]">
                {t.upgradesAndLost
                  .replace('{upgrades}', String(economy.upgradesBought))
                  .replace('{lost}', String(economy.customersLost))}
              </div>
            </div>
          </div>

          {/* Desglose de ventas por receta */}
          <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0d9488]">
                {t.salesByBread}
              </h3>
              <span className="font-mono-tabular rounded-full border border-[#c084fc]/45 bg-[#f5ecff] px-2 py-0.5 text-[11px] font-bold text-[#6d28d9]">
                {c.level} {snapshot.level}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {unlockedProducts.map((pid) => {
                const cfg = PRODUCTS_CATALOG[pid];
                const pText = getProductText(pid, lang);
                const prod = snapshot.products[pid];
                const barPct = Math.round((prod.totalSold / maxSoldByProduct) * 100);

                return (
                  <div key={pid} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#361c10]">{pText.name}</span>
                      <span className="font-mono-tabular font-semibold text-[#6b4228]">
                        {prod.totalSold} {uds} · €{prod.price.toFixed(2)} {t.eachUnit}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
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

        {/* Pie */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#e5c290] bg-[#fff4de] px-5 py-2.5 text-xs text-[#6b4228]">
          <span>{t.footer}</span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-4 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {c.close}
          </button>
        </div>
      </div>
    </div>
  );
};

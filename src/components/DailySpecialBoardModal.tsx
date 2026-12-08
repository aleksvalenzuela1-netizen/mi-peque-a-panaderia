import React, { useEffect, useMemo, useState } from 'react';
import { Check, Flame, Sparkles, Tag, X } from 'lucide-react';
import {
  DailySpecialBoardState,
  DailySpecialPromoMode,
  ProductId,
  PRODUCTS_CATALOG,
  ProductState,
} from '../types/bakery';
import { useLanguage } from '../i18n/LanguageContext';
import { getProductText } from '../i18n/translations';
import { runWithTapGuard } from '../utils/tapGuard';

interface DailySpecialBoardModalProps {
  open: boolean;
  board: DailySpecialBoardState;
  products: Record<ProductId, ProductState>;
  orderableProductIds: ProductId[];
  onApply: (productIds: ProductId[], promoMode: DailySpecialPromoMode) => void;
  onClose: () => void;
}

export const DailySpecialBoardModal: React.FC<DailySpecialBoardModalProps> = ({
  open,
  board,
  products,
  orderableProductIds,
  onApply,
  onClose,
}) => {
  const { lang } = useLanguage();
  const es = lang === 'es';

  const [selectedIds, setSelectedIds] = useState<ProductId[]>(board.productIds.slice(0, 2));
  const [promoMode, setPromoMode] = useState<DailySpecialPromoMode>(board.promoMode);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(board.productIds.slice(0, 2));
    setPromoMode(board.promoMode);
    setIsApplying(false);
  }, [open, board.productIds, board.promoMode]);

  const sortedCandidates = useMemo(() => {
    return [...orderableProductIds]
      .filter((pid) => Boolean(products[pid] && PRODUCTS_CATALOG[pid]))
      .sort((a, b) => {
        const stockA = products[a]?.stock ?? 0;
        const stockB = products[b]?.stock ?? 0;
        if (stockB !== stockA) return stockB - stockA;
        return (PRODUCTS_CATALOG[a]?.unlockLevel ?? 1) - (PRODUCTS_CATALOG[b]?.unlockLevel ?? 1);
      });
  }, [orderableProductIds, products]);

  if (!open) return null;

  const toggleProduct = (pid: ProductId) => {
    runWithTapGuard(`board_toggle_${pid}`, () => {
      setSelectedIds((prev) => {
        if (prev.includes(pid)) {
          if (prev.length === 1) return prev; // Siempre al menos 1 producto en pizarra
          return prev.filter((id) => id !== pid);
        }
        if (prev.length >= 2) {
          return [prev[1], pid];
        }
        return [...prev, pid];
      });
    }, 180);
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0 || isApplying) return;
    runWithTapGuard(
      'apply_daily_special_board',
      () => {
        setIsApplying(true);
        onApply(selectedIds, promoMode);
        onClose();
      },
      600,
    );
  };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5"
      style={{
        paddingTop: 'max(0.75rem, var(--sat))',
        paddingBottom: 'max(0.75rem, var(--sab))',
        paddingLeft: 'max(0.75rem, var(--sal))',
        paddingRight: 'max(0.75rem, var(--sar))',
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          runWithTapGuard('close_special_board_backdrop', onClose, 300);
        }
      }}
      onTouchStart={stopBleed}
      onTouchMove={stopBleed}
      onWheel={stopBleed}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl max-h-full flex flex-col rounded-2xl border-2 border-[#c88a4b] bg-[#2a1c13] text-amber-50 shadow-2xl overflow-hidden"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
      >
        {/* Encabezado estilo pizarra artesanal */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#5b3d28] bg-gradient-to-r from-[#233628] via-[#1d2d22] to-[#233628]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-amber-100 truncate">
                {es ? 'Pizarra: Especial del Día' : 'Daily Special Chalkboard'}
              </h2>
              <p className="text-xs text-emerald-200/90 truncate">
                {es
                  ? 'Destaca 1 o 2 piezas para atraer clientes y evitar merma nocturna'
                  : 'Highlight 1 or 2 items to draw customers & clear stock before closing'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => runWithTapGuard('close_special_board_x', onClose, 300)}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-black/30 hover:bg-black/50 text-amber-100 flex items-center justify-center border border-white/15 shrink-0 cursor-pointer"
            aria-label={es ? 'Cerrar' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Métricas rápidas de hoy */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#1d140e] border border-[#4a3222] px-3 py-2 flex items-center justify-between">
              <span className="text-xs text-amber-200/75">
                {es ? 'Atraídos hoy' : 'Attracted today'}
              </span>
              <span className="text-sm font-extrabold text-amber-300 tabular-nums">
                {board.attractedCountToday}
              </span>
            </div>
            <div className="rounded-xl bg-[#1d140e] border border-[#4a3222] px-3 py-2 flex items-center justify-between">
              <span className="text-xs text-amber-200/75">
                {es ? 'Piezas liquidadas' : 'Items cleared'}
              </span>
              <span className="text-sm font-extrabold text-emerald-300 tabular-nums">
                {board.clearedStockCountToday}
              </span>
            </div>
          </div>

          {/* Modalidad promocional */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300/80 mb-2">
              {es ? 'Tipo de promoción en acera' : 'Sidewalk promo style'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  runWithTapGuard('promo_discount_15', () => setPromoMode('discount_15'), 180)
                }
                className={`min-h-[48px] text-left rounded-xl p-3 border transition cursor-pointer ${
                  promoMode === 'discount_15'
                    ? 'bg-emerald-950/75 border-emerald-400 text-emerald-50 shadow-inner'
                    : 'bg-[#1d140e] border-[#4a3222] text-amber-100/80 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-emerald-300" />
                    {es ? 'Oferta Rápida (−15%)' : 'Quick Clearance (−15%)'}
                  </span>
                  {promoMode === 'discount_15' && <Check className="w-4 h-4 text-emerald-300" />}
                </div>
                <p className="text-[11px] text-amber-100/75 mt-1 leading-snug">
                  {es
                    ? 'Atrae clientes directo a ese pan (+10% propina). Ideal si tienes excedente.'
                    : 'Pulls shoppers straight to that item (+10% tip). Great for clearing surplus.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  runWithTapGuard('promo_combo_bonus', () => setPromoMode('combo_bonus'), 180)
                }
                className={`min-h-[48px] text-left rounded-xl p-3 border transition cursor-pointer ${
                  promoMode === 'combo_bonus'
                    ? 'bg-amber-950/75 border-amber-400 text-amber-50 shadow-inner'
                    : 'bg-[#1d140e] border-[#4a3222] text-amber-100/80 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-300" />
                    {es ? 'Combo de Pizarra (2x)' : 'Board Combo (2-Item)'}
                  </span>
                  {promoMode === 'combo_bonus' && <Check className="w-4 h-4 text-amber-300" />}
                </div>
                <p className="text-[11px] text-amber-100/75 mt-1 leading-snug">
                  {es
                    ? 'Suma una 2ª pieza de vitrina al ticket (−15% en la extra) y +12% propina.'
                    : 'Adds a 2nd vitrine item to the order (−15% on add-on) +12% tip.'}
                </p>
              </button>
            </div>
          </div>

          {/* Selector de 1 o 2 productos */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300/80">
                {es ? 'Elige 1 o 2 productos de vitrina' : 'Pick 1 or 2 vitrine products'}
              </span>
              <span className="text-xs font-bold text-amber-200 tabular-nums">
                {selectedIds.length}/2
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sortedCandidates.map((pid) => {
                const cfg = PRODUCTS_CATALOG[pid];
                const st = products[pid];
                if (!cfg || !st) return null;
                const isSelected = selectedIds.includes(pid);
                const stock = st.stock ?? 0;
                const surplusRisk = stock >= 4;
                const displayPrice =
                  promoMode === 'discount_15'
                    ? Math.round(st.price * 0.85 * 100) / 100
                    : st.price;

                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => toggleProduct(pid)}
                    className={`min-h-[54px] rounded-xl px-3 py-2.5 border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#213a2a] border-emerald-400 text-white shadow'
                        : 'bg-[#1a120d] border-[#4a3222] text-amber-100/85 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/30 shadow-sm"
                          style={{ backgroundColor: cfg.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="font-bold text-sm truncate">
                          {getProductText(pid, lang)?.name ?? cfg.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-amber-200/80 tabular-nums">
                        <span>
                          {es ? 'Vitrina:' : 'Stock:'}{' '}
                          <strong
                            className={
                              stock === 0
                                ? 'text-rose-300'
                                : surplusRisk
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                            }
                          >
                            {stock}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>${displayPrice.toFixed(2)}</span>
                        {surplusRisk && (
                          <span className="text-amber-300 font-semibold">
                            {es ? '• Excedente' : '• Surplus'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                          : 'border-amber-200/30 bg-black/20'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer con botones blindados */}
        <div className="px-4 py-3 border-t border-[#5b3d28] bg-[#1e140e] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => runWithTapGuard('cancel_special_board', onClose, 300)}
            className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-bold text-amber-100 cursor-pointer"
          >
            {es ? 'Cancelar' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={isApplying || selectedIds.length === 0}
            onClick={handleConfirm}
            className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.8]" />
            {es ? 'Publicar en Pizarra' : 'Update Chalkboard'}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * @file OfflineEarningsModal.tsx
 * @description Modal de bienvenida al regresar al juego mostrando las ganancias
 * generadas automáticamente fuera de línea (hasta 8 horas) con opción de reclamar
 * o duplicar (x2) mediante el anuncio recompensado simulado de AdMob.
 */

import React from 'react';
import { Clock, Coins, Play, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { OfflineEarningsReport } from '../types/bakery';
import { runWithTapGuard } from '../utils/tapGuard';

interface OfflineEarningsModalProps {
  report: OfflineEarningsReport;
  onClaim: () => void;
  onDoubleWithAd: () => void;
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const OfflineEarningsModal: React.FC<OfflineEarningsModalProps> = ({
  report,
  onClaim,
  onDoubleWithAd,
}) => {
  const { text, lang } = useLanguage();
  const isEn = lang === 'en';
  const t = text.offline;
  const c = text.common;
  const doubledAmount = Math.round(report.amount * 2 * 100) / 100;

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 pt-[max(0.75rem,var(--sat))] pr-[max(0.75rem,var(--sar))] pb-[max(0.75rem,var(--sab))] pl-[max(0.75rem,var(--sal))]"
      style={{ touchAction: 'none' }}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
      onClick={() => runWithTapGuard('offline_claim_backdrop', onClaim, 600)}
    >
      <div
        className="flex max-h-[min(90dvh,500px)] w-full max-w-[min(94vw,472px)] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-xl"
        style={{ touchAction: 'pan-y' }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3 py-2 text-[#fff9ef] sm:px-4 sm:py-2.5 [@media(max-height:460px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#471e07] shadow-xs [@media(max-height:460px)]:h-7 [@media(max-height:460px)]:w-7">
              <Coins className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-lg">
                {t.title}
              </h2>
              <p className="flex items-center gap-1 text-[11px] text-[#f6d9b3]">
                <Clock className="h-3 w-3 shrink-0 text-[#ffd54f]" />
                <span className="truncate">
                  {t.away}{' '}
                  <strong className="font-mono-tabular text-[#fff9ef]">
                    {formatDuration(report.elapsedSeconds)}
                  </strong>
                  {report.wasCapped ? ` ${t.max8h}` : ''}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClaim}
            className="flex min-h-[36px] min-w-[36px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">{c.close}</span>
          </button>
        </div>

        {/* Contenido con scroll interno limpio */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col justify-between gap-2.5 overflow-y-auto p-3 sm:p-4 [@media(max-height:460px)]:gap-2 [@media(max-height:460px)]:p-2.5">
          <div className="rounded-xl border border-[#e3be8a] bg-[#fff8e6] px-3 py-2.5 text-center sm:px-3.5 sm:py-3 [@media(max-height:460px)]:py-2">
            <div className="text-[11px] font-semibold text-[#8a5b3c]">{t.generated}</div>
            <div className="font-mono-tabular mt-0.5 text-2xl font-extrabold text-[#047857] sm:text-3xl [@media(max-height:460px)]:text-xl">
              +${report.amount.toFixed(2)}
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#6b4228] [@media(max-height:420px)]:line-clamp-2">
              {t.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
            <button
              type="button"
              onClick={() => runWithTapGuard('offline_double_ad', onDoubleWithAd, 600)}
              className="flex min-h-[46px] min-w-0 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-2 text-left text-[#3f1a06] shadow-sm transition-colors hover:from-[#ffe277] hover:to-[#f09b1d] active:scale-[0.99]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Play className="h-4 w-4 shrink-0 fill-current" />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-xs font-extrabold sm:text-[13px]">
                    {isEn ? 'Double ×2' : 'Duplicar ×2'}
                  </span>
                  <span className="truncate text-[10px] font-semibold text-[#5b280b]/85">
                    {isEn ? 'Reward ad' : 'Ver anuncio'}
                  </span>
                </span>
              </span>
              <span className="font-mono-tabular shrink-0 rounded-lg bg-[#471e07]/12 px-2 py-0.5 text-xs font-black text-[#3f1a06] sm:text-[13px]">
                +${doubledAmount.toFixed(2)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => runWithTapGuard('offline_claim_btn', onClaim, 600)}
              className="flex min-h-[46px] min-w-0 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-2 text-left text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.99]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate text-xs font-extrabold sm:text-[13px]">
                    {t.claimBtn}
                  </span>
                  <span className="truncate text-[10px] font-semibold text-[#d1fae5]">
                    {isEn ? 'Collect now' : 'Cobrar ahora'}
                  </span>
                </span>
              </span>
              <span className="font-mono-tabular shrink-0 rounded-lg bg-black/15 px-2 py-0.5 text-xs font-black text-white sm:text-[13px]">
                +${report.amount.toFixed(2)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

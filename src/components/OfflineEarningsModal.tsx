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
  const { text } = useLanguage();
  const t = text.offline;
  const c = text.common;
  const doubledAmount = Math.round(report.amount * 2 * 100) / 100;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-4"
      onClick={onClaim}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#471e07] shadow-xs">
              <Coins className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-lg font-bold text-[#fff9ef] sm:text-xl">
                {t.title}
              </h2>
              <p className="flex items-center gap-1 text-xs text-[#f6d9b3]">
                <Clock className="h-3 w-3 shrink-0 text-[#ffd54f]" />
                <span>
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
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-4 w-4" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-5">
          <div className="rounded-xl border border-[#e3be8a] bg-[#fff8e6] px-4 py-4 text-center">
            <div className="text-xs font-semibold text-[#8a5b3c]">{t.generated}</div>
            <div className="font-mono-tabular mt-1 text-3xl font-extrabold text-[#047857]">
              +€{report.amount.toFixed(2)}
            </div>
            <p className="mt-1.5 text-[11px] text-[#6b4228]">{t.subtitle}</p>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onDoubleWithAd}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-2.5 text-sm font-extrabold text-[#3f1a06] shadow-sm transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
            >
              <Play className="h-4 w-4" />
              <span>
                {t.doubleAd} · €{doubledAmount.toFixed(2)}
              </span>
            </button>

            <button
              type="button"
              onClick={onClaim}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {t.claimBtn} €{report.amount.toFixed(2)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

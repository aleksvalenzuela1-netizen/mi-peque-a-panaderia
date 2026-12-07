/**
 * @file AdRewardModal.tsx
 * @description Modal simulado de 5 segundos para anuncios recompensados en navegador web.
 * Se sincroniza con el sessionId de AdService y previene cobros duplicados por doble clic.
 */

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Coins, Play, Swords, Ticket, TrendingUp, Wheat, X, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AD_PLACEMENTS_TRANSLATIONS } from '../i18n/translations';
import { AD_PLACEMENTS, AdService } from '../services/AdService';
import { AdRewardType } from '../types/bakery';

interface AdRewardModalProps {
  sessionId: number;
  adType: AdRewardType;
}

export const AdRewardModal: React.FC<AdRewardModalProps> = ({
  sessionId,
  adType,
}) => {
  const { lang, text } = useLanguage();
  const t = text.ad;
  const c = text.common;

  const placementMeta = AD_PLACEMENTS[adType];
  const placement = AD_PLACEMENTS_TRANSLATIONS[lang][adType];
  const [secondsLeft, setSecondsLeft] = useState<number>(placementMeta.durationSeconds);
  const [settled, setSettled] = useState(false);
  const settledRef = useRef(false);

  useEffect(() => {
    setSecondsLeft(placementMeta.durationSeconds);
    setSettled(false);
    settledRef.current = false;

    return () => {
      // Si el modal se desmonta inesperadamente antes de resolverse, liberar sesión para evitar bloqueo
      if (!settledRef.current) {
        settledRef.current = true;
        AdService.dismissWebAd(sessionId);
      }
    };
  }, [sessionId, placementMeta.durationSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const finished = secondsLeft === 0;
  const elapsedPct = Math.min(
    100,
    Math.round(
      ((placementMeta.durationSeconds - secondsLeft) / placementMeta.durationSeconds) * 100,
    ),
  );

  const handleClaim = () => {
    if (!finished || settledRef.current) return;
    settledRef.current = true;
    setSettled(true);
    AdService.completeWebAd(sessionId);
  };

  const handleCloseEarly = () => {
    if (settledRef.current) return;
    if (finished) {
      handleClaim();
      return;
    }
    settledRef.current = true;
    setSettled(true);
    AdService.dismissWebAd(sessionId);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (settledRef.current) return;
        settledRef.current = true;
        setSettled(true);
        if (finished) {
          AdService.completeWebAd(sessionId);
        } else {
          AdService.dismissWebAd(sessionId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, sessionId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241108]/78 p-2 sm:p-3"
      style={{
        paddingTop: 'calc(2.75rem + var(--sat))',
        paddingBottom: 'max(0.75rem, var(--sab))',
        paddingLeft: 'max(0.5rem, var(--sal))',
        paddingRight: 'max(0.5rem, var(--sar))',
      }}
      onClick={handleCloseEarly}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/50 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[440px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior fija de anuncio */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2 text-xs font-bold">
            <Play className="h-3.5 w-3.5 shrink-0 text-[#ffd54f]" />
            <span className="truncate">{t.header}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono-tabular text-xs font-bold text-[#ffd54f]">
              {finished ? t.ready : `${secondsLeft}s`}
            </span>
            <button
              type="button"
              disabled={settled}
              onClick={handleCloseEarly}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-0.5 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25 disabled:opacity-50"
              title={c.close}
              aria-label={c.close}
            >
              <X className="h-3.5 w-3.5" />
              <span>{c.close}</span>
            </button>
          </div>
        </div>

        {/* Vista central sin scroll */}
        <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden px-3.5 py-2.5">
          <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] px-3 py-2.5 text-center">
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#471e07] shadow-xs">
              {adType === 'double_revenue' ? (
                <TrendingUp className="h-4 w-4" />
              ) : adType === 'rush_speed_boost' ? (
                <Zap className="h-4 w-4" />
              ) : adType === 'bonus_flour' ? (
                <Wheat className="h-4 w-4" />
              ) : adType === 'duel_retry' ? (
                <Swords className="h-4 w-4" />
              ) : adType === 'offline_double' ||
                adType === 'session_mission_double' ||
                adType === 'end_of_day_double' ? (
                <Coins className="h-4 w-4" />
              ) : (
                <Ticket className="h-4 w-4" />
              )}
            </div>

            <div className="mt-1.5 text-[10px] font-bold text-[#0d9488]">
              {t.sponsorPrefix} · {placement.sponsorName}
            </div>
            <h3 className="font-display mt-0.5 text-base font-bold leading-tight text-[#361c10]">
              {placement.title}
            </h3>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#6b4228]">
              {placement.sponsorTagline}
            </p>

            <div className="mt-2 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff5cc] to-[#ffe699] px-2.5 py-1 text-[11px] font-bold leading-snug text-[#6e3500]">
              {t.rewardPrefix} {placement.rewardSummary}
            </div>
          </div>

          {/* Barra de progreso de vista previa (3 segundos) */}
          <div className="mt-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[#6b4228]">
              <span>{finished ? t.completed : t.watching}</span>
              <span className="font-mono-tabular font-bold text-[#7c3aed]">{elapsedPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  finished
                    ? 'bg-gradient-to-r from-[#16be7e] to-[#047857]'
                    : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
                }`}
                style={{ width: `${elapsedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Pie fijo con acciones siempre visibles */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-3.5 py-2">
          <button
            type="button"
            disabled={settled}
            onClick={handleCloseEarly}
            className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-1.5 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2] disabled:opacity-50 whitespace-nowrap"
          >
            {c.cancel}
          </button>

          <button
            type="button"
            disabled={!finished || settled}
            onClick={handleClaim}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              finished && !settled
                ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65]'
                : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              {finished ? t.claim : t.wait.replace('{s}', String(secondsLeft))}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

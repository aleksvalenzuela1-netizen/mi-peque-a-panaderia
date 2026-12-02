/**
 * @file TopBarHUD.tsx
 * @description Barra superior única, delgada y semitransparente (< 15% de altura)
 * con solo los 5 datos esenciales: Dinero, Nivel/XP en barra fina, Billetes Dorados,
 * Popularidad y Harina. Sin backdrop-filter sobre WebGL para máximo rendimiento.
 */

import React from 'react';
import { Gift, Globe, MapPin, Star, Swords, Ticket, Wheat } from 'lucide-react';
import { getWorldCityByCode, TOTAL_WORLD_COUNTRIES } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot } from '../types/bakery';

interface TopBarHUDProps {
  snapshot: BakerySnapshot;
  cashCounterRef?: React.RefObject<HTMLDivElement | null>;
  cashHighlight?: boolean;
  dailyStreakCanClaim: boolean;
  onOpenShop: () => void;
  onOpenDuelChallenge: () => void;
  onOpenDailyStreak: () => void;
}

export const TopBarHUD: React.FC<TopBarHUDProps> = ({
  snapshot,
  cashCounterRef,
  cashHighlight = false,
  dailyStreakCanClaim,
  onOpenShop,
  onOpenDuelChallenge,
  onOpenDailyStreak,
}) => {
  const { lang, text } = useLanguage();
  const t = text.topBar;
  const c = text.common;
  const xpPct = Math.min(100, Math.round((snapshot.xp / Math.max(1, snapshot.xpToNext)) * 100));
  const worldCity = getWorldCityByCode(snapshot.currentCountryCode);
  const cityLabel = lang === 'en' ? worldCity.cityEn : worldCity.cityEs;
  const countryLabel = lang === 'en' ? worldCity.countryEn : worldCity.countryEs;
  const conqueredCount = snapshot.conqueredCountries.length;

  return (
    <header className="pointer-events-none fixed top-1.5 right-2 left-2 z-10 flex flex-col items-center gap-1">
      <div className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border-2 border-[#eca646]/65 bg-[#fffcf5]/95 px-2.5 py-1 text-[#361c10] shadow-[0_6px_18px_rgba(62,28,12,0.18)] sm:gap-2.5 sm:px-3">
        {/* Dinero */}
        <div
          ref={cashCounterRef}
          className={`flex shrink-0 items-baseline gap-1 rounded-lg px-1.5 py-0.5 transition-transform duration-150 whitespace-nowrap ${
            cashHighlight ? 'scale-105 bg-[#d1fae5]' : 'bg-[#ecfdf5]/85'
          }`}
          title={t.cashTitle}
        >
          <span className="text-[11px] font-semibold text-[#0f766e]">{t.cash}</span>
          <span className="font-mono-tabular text-sm font-extrabold text-[#047857]">
            €{snapshot.money.toFixed(2)}
          </span>
        </div>

        <div className="h-3.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Nivel y XP en barra morado/dorado luminoso */}
        <div
          className="flex shrink-0 items-center gap-1 whitespace-nowrap"
          title={`${c.level} ${snapshot.level} · ${snapshot.xp}/${snapshot.xpToNext} XP`}
        >
          <Star className="h-3.5 w-3.5 shrink-0 fill-[#fbbf24] text-[#d97706]" />
          <span className="font-mono-tabular text-xs font-extrabold text-[#6d28d9]">
            {t.lvShort}
            {snapshot.level}
          </span>
          <div className="h-2 w-11 overflow-hidden rounded-full bg-[#ede0fa] ring-1 ring-inset ring-[#c4b5fd]/55 sm:w-16">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                snapshot.duelReady
                  ? 'bg-gradient-to-r from-[#9333ea] via-[#f59e0b] to-[#fde047]'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
              }`}
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <span className="font-mono-tabular hidden text-[11px] font-semibold text-[#6b3fa0] sm:inline">
            {Math.min(snapshot.xp, snapshot.xpToNext)}/{snapshot.xpToNext}
          </span>
          {snapshot.duelReady && (
            <button
              type="button"
              onClick={onOpenDuelChallenge}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#ff7a64] to-[#e04842] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:from-[#ff8b78] hover:to-[#eb5750]"
              title={t.duelTitle}
            >
              <Swords className="h-3 w-3" />
              <span>{t.duelBtn}</span>
            </button>
          )}
        </div>

        <div className="h-3.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Billetes Dorados luminosos */}
        <button
          type="button"
          onClick={onOpenShop}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-2 py-0.5 text-xs font-extrabold text-[#6e3500] shadow-2xs transition-colors hover:from-[#fff7c7] hover:to-[#ffdc69] whitespace-nowrap"
          title={t.ticketsTitle}
          aria-label={`${c.goldenTickets}: ${snapshot.goldenTickets}`}
        >
          <Ticket className="h-3.5 w-3.5 shrink-0 text-[#c96a00]" />
          <span className="font-mono-tabular">{snapshot.goldenTickets}</span>
        </button>

        <div className="h-3.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Popularidad */}
        <div
          className="flex shrink-0 items-center gap-1 whitespace-nowrap"
          title={`${t.popTitle}: ${snapshot.popularity}%`}
        >
          <span className="text-[11px] font-semibold text-[#9a4626]">{t.popShort}</span>
          <span className="font-mono-tabular text-xs font-bold text-[#4a2010]">
            {snapshot.popularity}%
          </span>
          <div className="hidden h-2 w-8 overflow-hidden rounded-full bg-[#fde5d8] sm:block">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff7864] to-[#fbbf24] transition-all duration-200"
              style={{ width: `${snapshot.popularity}%` }}
            />
          </div>
        </div>

        <div className="h-3.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Harina */}
        <div
          className="flex shrink-0 items-center gap-1 pr-0.5 whitespace-nowrap"
          title={`${t.flourTitle}: ${snapshot.flourKg}/${snapshot.maxFlourKg} kg`}
        >
          <Wheat className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
          <span
            className={`font-mono-tabular text-xs font-bold ${
              snapshot.flourKg < 6 ? 'text-[#dc2626]' : 'text-[#4a2010]'
            }`}
          >
            {snapshot.flourKg}/{snapshot.maxFlourKg}kg
          </span>
        </div>
      </div>

      {/* Franja discreta de ubicación actual, países conquistados y Regalo Diario */}
      <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-xl border border-[#eca646]/50 bg-[#fffaf0]/92 px-2.5 py-0.5 text-[11px] font-semibold text-[#5a2e16] shadow-xs">
        <span
          className="flex min-w-0 items-center gap-1 truncate"
          title={`${cityLabel}, ${countryLabel}`}
        >
          <MapPin className="h-3 w-3 shrink-0 text-[#ee5a4f]" />
          <span className="truncate">
            {cityLabel}, {countryLabel}
          </span>
        </span>
        <span className="h-2.5 w-px shrink-0 bg-[#e4b674]/50" />
        <span
          className="font-mono-tabular flex shrink-0 items-center gap-1 whitespace-nowrap text-[#0d9488]"
          title={t.countriesConqueredTitle
            .replace('{count}', String(conqueredCount))
            .replace('{total}', String(TOTAL_WORLD_COUNTRIES))}
        >
          <Globe className="h-3 w-3 shrink-0 text-[#14b8a6]" />
          <span>
            {conqueredCount}/{TOTAL_WORLD_COUNTRIES}
          </span>
          <span className="hidden font-sans font-medium text-[#7a4526] sm:inline">
            {t.conqueredShort}
          </span>
        </span>
        <span className="h-2.5 w-px shrink-0 bg-[#e4b674]/50" />
        <button
          type="button"
          onClick={onOpenDailyStreak}
          className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-0.25 text-[11px] font-bold transition-colors whitespace-nowrap ${
            dailyStreakCanClaim
              ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04842] text-white shadow-2xs hover:from-[#ff8b78] hover:to-[#eb5750]'
              : 'text-[#7c4620] hover:bg-[#ffefd4] hover:text-[#4a2010]'
          }`}
          title={t.dailyGiftTitle}
        >
          <Gift className="h-3 w-3 shrink-0" />
          <span>{t.dailyGiftBtn}</span>
          {dailyStreakCanClaim && (
            <span className="hidden text-[10px] font-extrabold text-[#fff4c2] sm:inline">
              · {t.dailyGiftReady}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

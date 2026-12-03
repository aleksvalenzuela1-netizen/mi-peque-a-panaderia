/**
 * @file TopBarHUD.tsx
 * @description Barra superior única, delgada y semitransparente (< 15% de altura)
 * con solo los 5 datos esenciales: Dinero, Nivel/XP en barra fina, Billetes Dorados,
 * Popularidad y Harina. Sin backdrop-filter sobre WebGL para máximo rendimiento.
 */

import React from 'react';
import { BookOpen, Clock, Flame, Gift, HelpCircle, Map as MapIcon, MapPin, Moon, Pencil, Plane, Star, Store, Sun, Swords, Ticket, Trophy, Wheat, Zap } from 'lucide-react';
import {
  getNextLockedCityForLevel,
  getWorldCityByCode,
  TOTAL_WORLD_COUNTRIES,
} from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot } from '../types/bakery';

interface TopBarHUDProps {
  snapshot: BakerySnapshot;
  cashCounterRef?: React.RefObject<HTMLDivElement | null>;
  cashHighlight?: boolean;
  dailyStreakCanClaim: boolean;
  onOpenShop: () => void;
  onOpenDuelChallenge: () => void;
  onOpenRelocateCity?: () => void;
  onOpenDailyStreak: () => void;
  onOpenRenameBakery: () => void;
  onOpenWorldMap: () => void;
  onOpenGuide: () => void;
  onOpenStoryLog?: () => void;
}

export const TopBarHUD: React.FC<TopBarHUDProps> = ({
  snapshot,
  cashCounterRef,
  cashHighlight = false,
  dailyStreakCanClaim,
  onOpenShop,
  onOpenDuelChallenge,
  onOpenRelocateCity,
  onOpenDailyStreak,
  onOpenRenameBakery,
  onOpenWorldMap,
  onOpenGuide,
  onOpenStoryLog,
}) => {
  const { lang, text } = useLanguage();
  const t = text.topBar;
  const c = text.common;
  const xpPct = Math.min(100, Math.round((snapshot.xp / Math.max(1, snapshot.xpToNext)) * 100));
  const worldCity = getWorldCityByCode(snapshot.currentCountryCode);
  const cityLabel = lang === 'en' ? worldCity.cityEn : worldCity.cityEs;
  const countryLabel = lang === 'en' ? worldCity.countryEn : worldCity.countryEs;
  const unlockedCount = snapshot.unlockedCountries.length;
  const hasNewCity = snapshot.unseenUnlockedCountries.length > 0;
  const nextLocked = getNextLockedCityForLevel(snapshot.level);

  return (
    <header className="pointer-events-none fixed top-0.5 right-1.5 left-1.5 z-10 flex flex-col items-center gap-0.5">
      <div className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[#eca646]/50 bg-[#fffcf5]/90 px-1.5 py-[1px] text-[9.5px] text-[#361c10] shadow-[0_2px_8px_rgba(62,28,12,0.12)] sm:gap-1.5 sm:px-2 sm:text-[10px]">
        {/* Guía */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#eca646]/50 bg-[#fffcf5]/90 px-1 py-[1px] text-[9.5px] font-bold text-[#4a2010] shadow-2xs transition-colors hover:bg-[#fff2dc] whitespace-nowrap"
          title="Guía"
          aria-label="Guía"
        >
          <HelpCircle className="h-2.5 w-2.5 text-[#0d9488]" />
          <span>Guía</span>
        </button>

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Dinero */}
        <div
          ref={cashCounterRef}
          className={`flex shrink-0 items-baseline gap-0.5 rounded-md px-1 py-[1px] transition-transform duration-150 whitespace-nowrap ${
            cashHighlight ? 'scale-105 bg-[#d1fae5]' : 'bg-[#ecfdf5]/85'
          }`}
          title={t.cashTitle}
        >
          <span className="text-[9.5px] font-semibold text-[#0f766e]">{t.cash}</span>
          <span className="font-mono-tabular text-[11px] font-extrabold text-[#047857] sm:text-xs">
            ${snapshot.money.toFixed(2)}
          </span>
        </div>

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Nivel y XP en barra morado/dorado luminoso */}
        <div
          className="flex shrink-0 items-center gap-1 whitespace-nowrap"
          title={`${c.level} ${snapshot.level} · ${snapshot.xp}/${snapshot.xpToNext} XP`}
        >
          <Star className="h-2.5 w-2.5 shrink-0 fill-[#fbbf24] text-[#d97706] sm:h-3 sm:w-3" />
          <span className="font-mono-tabular text-[10px] font-extrabold text-[#6d28d9] sm:text-[11px]">
            {t.lvShort}
            {snapshot.level}
          </span>
          <div className="h-1.5 w-9 overflow-hidden rounded-full bg-[#ede0fa] ring-1 ring-inset ring-[#c4b5fd]/55 sm:w-12">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                snapshot.duelReady
                  ? 'bg-gradient-to-r from-[#9333ea] via-[#f59e0b] to-[#fde047]'
                  : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
              }`}
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <span className="font-mono-tabular hidden text-[9.5px] font-semibold text-[#6b3fa0] sm:inline">
            {Math.min(snapshot.xp, snapshot.xpToNext)}/{snapshot.xpToNext}
          </span>
          {snapshot.duelReady && (
            <button
              type="button"
              onClick={onOpenDuelChallenge}
              className="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-gradient-to-b from-[#ff7a64] to-[#dc2626] px-1.5 py-[1px] text-[9.5px] font-extrabold text-white shadow-xs ring-1 ring-[#fde047]/80 transition-colors hover:from-[#ff8b78] hover:to-[#ef4444]"
              title={t.duelTitle}
            >
              <Swords className="h-2.5 w-2.5" />
              <span>{lang === 'en' ? 'LEVEL DUEL' : 'DUELO DE NIVEL'}</span>
            </button>
          )}
          {snapshot.canRelocateCity && onOpenRelocateCity && (
            <button
              type="button"
              onClick={onOpenRelocateCity}
              className="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-1.5 py-[1px] text-[9.5px] font-extrabold text-white shadow-xs ring-1 ring-[#fef08a]/80 transition-colors hover:from-[#1ad18c] hover:to-[#059669]"
              title={
                lang === 'en'
                  ? 'Optional: open a new branch in another city with permanent prestige bonus'
                  : 'Opcional: abrir nueva sucursal en otra ciudad con bono de prestigio permanente'
              }
            >
              <Plane className="h-2.5 w-2.5" />
              <span>{lang === 'en' ? 'NEW CITY' : 'MUDARSE A NUEVA CIUDAD'}</span>
            </button>
          )}
          {snapshot.prestigeBonusPct > 0 && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#f59e0b]/55 bg-[#fef3c7] px-1 py-[1px] text-[9px] font-extrabold text-[#92400e]"
              title={
                lang === 'en'
                  ? `Permanent Prestige Bonus: +${snapshot.prestigeBonusPct}% tips & XP`
                  : `Bono de Prestigio permanente: +${snapshot.prestigeBonusPct}% propinas y XP`
              }
            >
              <Trophy className="h-2.5 w-2.5 text-[#d97706]" />
              <span>+{snapshot.prestigeBonusPct}%</span>
            </span>
          )}
        </div>

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Billetes Dorados luminosos */}
        <button
          type="button"
          onClick={onOpenShop}
          className="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-1.5 py-[1px] text-[10px] font-extrabold text-[#6e3500] shadow-2xs transition-colors hover:from-[#fff7c7] hover:to-[#ffdc69] whitespace-nowrap sm:text-[11px]"
          title={t.ticketsTitle}
          aria-label={`${c.goldenTickets}: ${snapshot.goldenTickets}`}
        >
          <Ticket className="h-2.5 w-2.5 shrink-0 text-[#c96a00] sm:h-3 sm:w-3" />
          <span className="font-mono-tabular">{snapshot.goldenTickets}</span>
        </button>

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Calificación de Estrellas (1.0 a 5.0 ⭐) + Popularidad */}
        {(() => {
          const ratingVal = snapshot.bakeryRating ?? 3.2;
          const ratingStr = ratingVal.toFixed(1);
          const trafficBonusPct =
            ratingVal >= 4.95 ? 28 : ratingVal >= 4.5 ? 18 : ratingVal >= 3.5 ? 10 : 0;

          return (
            <div
              className="flex shrink-0 items-center gap-1 whitespace-nowrap"
              title={`${t.ratingTitle.replace('{rating}', ratingStr)} · ${t.popTitle}: ${Math.round(snapshot.popularity)}%`}
            >
              <span className="inline-flex items-center gap-0.5 rounded-md border border-[#f59e0b]/55 bg-[#fff8dc] px-1 py-[1px] text-[10px] font-extrabold text-[#92400e]">
                <Star className="h-2.5 w-2.5 shrink-0 fill-[#fbbf24] text-[#d97706]" />
                <span className="font-mono-tabular">{ratingStr}</span>
                {trafficBonusPct > 0 && (
                  <span className="font-mono-tabular rounded bg-[#fef08a] px-0.5 text-[8.5px] font-extrabold text-[#78350f]">
                    {t.ratingBonusShort.replace('{pct}', String(trafficBonusPct))}
                  </span>
                )}
              </span>
              <span className="hidden text-[9.5px] font-semibold text-[#9a4626] md:inline">
                {t.popShort}
              </span>
              <span className="font-mono-tabular hidden text-[10px] font-bold text-[#4a2010] sm:inline">
                {Math.round(snapshot.popularity)}%
              </span>
            </div>
          );
        })()}

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Reloj del Día (24h) */}
        {(() => {
          const timeStr = snapshot.clockTimeStr ?? '08:00';
          const timeOfDay = snapshot.timeOfDay ?? 'morning';
          const dayNum = snapshot.dayNumber ?? 1;
          const isNight = timeOfDay === 'night' || timeOfDay === 'madrugada';
          const isSunset = timeOfDay === 'afternoon';
          return (
            <div
              className="flex shrink-0 items-center gap-0.5 rounded-md border border-[#e4b674]/50 bg-[#fffbeb] px-1 py-[1px] text-[10px] font-bold text-[#78350f] whitespace-nowrap"
              title={`Día ${dayNum} · ${timeStr} (${timeOfDay})`}
            >
              {isNight ? (
                <Moon className="h-2.5 w-2.5 shrink-0 text-[#6366f1]" />
              ) : isSunset ? (
                <Sun className="h-2.5 w-2.5 shrink-0 text-[#f59e0b]" />
              ) : (
                <Sun className="h-2.5 w-2.5 shrink-0 text-[#d97706]" />
              )}
              <span className="font-mono-tabular text-[10px] font-extrabold">{timeStr}</span>
              <span className="font-mono-tabular text-[9px] text-[#b45309]">D{dayNum}</span>
            </div>
          );
        })()}

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Hornos dinámicos */}
        <div
          className="flex shrink-0 items-center gap-0.5 whitespace-nowrap"
          title={`${lang === 'en' ? 'Ovens' : 'Hornos'}: ${snapshot.activeBatches.length}/${snapshot.maxOvenSlots}`}
        >
          <Flame
            className={`h-2.5 w-2.5 shrink-0 ${
              snapshot.activeBatches.length > 0 ? 'text-[#ea580c]' : 'text-[#b45309]'
            }`}
          />
          <span className="hidden text-[9.5px] font-semibold text-[#9a4626] md:inline">
            {lang === 'en' ? 'Ovens' : 'Hornos'}:
          </span>
          <span className="font-mono-tabular text-[10px] font-extrabold text-[#4a2010]">
            {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
          </span>
        </div>

        <div className="h-2.5 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Harina */}
        <div
          className="flex shrink-0 items-center gap-0.5 pr-0.5 whitespace-nowrap"
          title={`${t.flourTitle}: ${snapshot.flourKg}/${snapshot.maxFlourKg} kg`}
        >
          <Wheat className="h-2.5 w-2.5 shrink-0 text-[#d97706]" />
          <span
            className={`font-mono-tabular text-[10px] font-bold ${
              snapshot.flourKg < 6 ? 'text-[#dc2626]' : 'text-[#4a2010]'
            }`}
          >
            {snapshot.flourKg}/{snapshot.maxFlourKg}kg
          </span>
        </div>
      </div>

      {/* Franja discreta de nombre del local, ubicación actual, países conquistados y Regalo Diario */}
      <div className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[#eca646]/50 bg-[#fffaf0]/92 px-1.5 py-[1px] text-[9.5px] font-semibold text-[#5a2e16] shadow-xs sm:gap-1.5 sm:px-2 sm:text-[10px]">
        <button
          type="button"
          onClick={onOpenRenameBakery}
          className="flex max-w-[100px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-1 py-[1px] text-[9.5px] font-bold text-[#7c3512] transition-colors hover:bg-[#ffefd4] hover:text-[#4a2010] sm:max-w-[140px] sm:text-[10px]"
          title={t.renameBakeryTitle}
          aria-label={text.bakeryNaming.editBadgeAria}
        >
          <Store className="h-2.5 w-2.5 shrink-0 text-[#d97706]" />
          <span className="truncate">{snapshot.bakeryName.trim() || text.title.gameName}</span>
          <Pencil className="h-2 w-2 shrink-0 text-[#b45309]/80" />
        </button>
        <span className="h-2 w-px shrink-0 bg-[#e4b674]/50" />
        <button
          type="button"
          onClick={onOpenWorldMap}
          className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-[1px] text-[9.5px] font-bold transition-colors whitespace-nowrap sm:text-[10px] ${
            hasNewCity
              ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-2xs hover:from-[#26d6bf] hover:to-[#0f766e]'
              : 'border border-[#14b8a6]/45 bg-[#e6fbf7] text-[#0f766e] hover:bg-[#ccf7ef]'
          }`}
          title={t.mapOpenTitle}
          aria-label={`${t.mapBtn}: ${cityLabel}, ${countryLabel}`}
        >
          <MapIcon className={`h-2.5 w-2.5 shrink-0 ${hasNewCity ? 'text-[#fff4c2]' : 'text-[#0d9488]'}`} />
          <span className="hidden max-w-[82px] items-center gap-0.5 truncate sm:inline-flex">
            <MapPin className={`h-2.5 w-2.5 shrink-0 ${hasNewCity ? 'text-[#ffe8a3]' : 'text-[#ee5a4f]'}`} />
            <span className="truncate">{cityLabel}</span>
          </span>
          <span className="sm:hidden">{t.mapBtn}</span>
          <span className="font-mono-tabular text-[9px] opacity-90">
            {unlockedCount}/{TOTAL_WORLD_COUNTRIES}
          </span>
          {hasNewCity ? (
            <span className="rounded bg-[#ffd24c] px-1 text-[8.5px] leading-tight font-extrabold text-[#361c10]">
              {t.mapNewBadge}
            </span>
          ) : nextLocked ? (
            <span
              className="font-mono-tabular hidden text-[9px] font-bold text-[#6d28d9] md:inline"
              title={t.mapNextShort.replace('{lv}', String(nextLocked.city.requiredLevel))}
            >
              · {t.mapRemainingShort.replace('{rem}', String(nextLocked.levelsRemaining))}
            </span>
          ) : null}
        </button>
        <span className="h-2 w-px shrink-0 bg-[#e4b674]/50" />
        <button
          type="button"
          onClick={onOpenDailyStreak}
          className={`flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-[1px] text-[9.5px] font-bold transition-colors whitespace-nowrap sm:text-[10px] ${
            dailyStreakCanClaim
              ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04842] text-white shadow-2xs hover:from-[#ff8b78] hover:to-[#eb5750]'
              : 'text-[#7c4620] hover:bg-[#ffefd4] hover:text-[#4a2010]'
          }`}
          title={t.dailyGiftTitle}
        >
          <Gift className="h-2.5 w-2.5 shrink-0" />
          <span>{t.dailyGiftBtn}</span>
          {dailyStreakCanClaim && (
            <span className="hidden text-[9px] font-extrabold text-[#fff4c2] sm:inline">
              · {t.dailyGiftReady}
            </span>
          )}
        </button>
        {onOpenStoryLog && (
          <>
            <span className="h-2 w-px shrink-0 bg-[#e4b674]/50" />
            <button
              type="button"
              onClick={onOpenStoryLog}
              className="flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#e4b674]/40 bg-[#fff5d6]/70 px-1.5 py-[1px] text-[9.5px] font-bold text-[#78350f] transition-colors hover:bg-[#ffecc0] whitespace-nowrap sm:text-[10px]"
              title={lang === 'en' ? 'Bakery Chronicles & Story Log' : 'Crónicas e Historias del Obrador'}
            >
              <BookOpen className="h-2.5 w-2.5 shrink-0 text-[#b45309]" />
              <span>{lang === 'en' ? 'Stories' : 'Crónicas'}</span>
            </button>
          </>
        )}
      </div>

      {/* Indicadores ligeros de Combo por entregas rápidas y Evento de Hora Pico (sin blur ni animaciones pesadas) */}
      {(snapshot.comboStreak >= 2 || snapshot.rushHourActive) && (
        <div className="pointer-events-none flex max-w-full flex-wrap items-center justify-center gap-1">
          {snapshot.comboStreak >= 2 && (
            <div
              className={`flex items-center gap-1 rounded-md border px-1.5 py-[1px] text-[9.5px] font-extrabold shadow-xs whitespace-nowrap ${
                snapshot.comboMultiplier >= 3
                  ? 'border-[#fde047] bg-gradient-to-r from-[#9333ea] to-[#db2777] text-white'
                  : snapshot.comboMultiplier >= 2
                    ? 'border-[#fed7aa] bg-gradient-to-r from-[#ea580c] to-[#dc2626] text-white'
                    : 'border-[#f59e0b]/70 bg-gradient-to-r from-[#fef3c7] to-[#fde68a] text-[#78350f]'
              }`}
              title={t.comboTitle}
            >
              <Flame className="h-2.5 w-2.5 shrink-0" />
              <span>{t.comboLabel}</span>
              <span className="font-mono-tabular">×{snapshot.comboMultiplier}</span>
              <span className="font-mono-tabular opacity-85">({snapshot.comboStreak})</span>
            </div>
          )}

          {snapshot.rushHourActive && (
            <div className="relative flex items-center gap-1 overflow-hidden rounded-md border border-[#fde047]/85 bg-gradient-to-r from-[#b91c1c] via-[#d97706] to-[#b91c1c] px-2 py-[1px] text-[9.5px] font-extrabold text-white shadow-sm whitespace-nowrap">
              <Zap className="bakery-duel-urgent h-2.5 w-2.5 shrink-0 fill-[#fef08a] text-[#fef08a]" />
              <span>{t.rushHourTitle}</span>
              <span aria-hidden="true" className="opacity-70">
                ·
              </span>
              <span className="text-[#fef08a]">{t.rushHourTips}</span>
              <span className="font-mono-tabular rounded bg-black/25 px-1 text-[9px]">
                {Math.ceil(snapshot.rushHourRemaining)}s
              </span>
              <div
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[2px] bg-[#fef08a] transition-[width] duration-150"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      (snapshot.rushHourRemaining / Math.max(1, snapshot.rushHourDuration)) * 100,
                    ),
                  )}%`,
                }}
              />
            </div>
          )}
        </div>
      )}
    </header>
  );
};

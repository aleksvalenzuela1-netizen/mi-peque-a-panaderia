/**
 * @file TopBarHUD.tsx
 * @description HUD superior responsivo en 2 filas compactas para móvil horizontal y escritorio:
 * - Fila 1 (Core): Nivel y barra XP (+ Duelo / Nueva Ciudad), Dinero ($), Boletos/Migas de Oro,
 *   Reputación (⭐), Hora (24h) y Clima Dinámico.
 * - Fila 2 (Operación y Accesos): Hornos, Harina (kg), Capacidad de Vitrina, Racha de Servicio,
 *   Selector de Ciudad/Sucursal, Nombre del local, Regalo Diario, Crónicas y Guía.
 * Cero recortes a la derecha, áreas táctiles cómodas (>= 36px) y sin backdrop-filter sobre WebGL.
 */

import React from 'react';
import {
  Award,
  BookOpen,
  CloudRain,
  Crown,
  Droplets,
  Flame,
  Gift,
  HelpCircle,
  Map as MapIcon,
  MapPin,
  Moon,
  Pencil,
  Plane,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import {
  ArtisanOvenIcon,
  ArtisanStarIcon,
  BakeryCoinIcon,
  DisplayVitrineIcon,
  FestivalBuntingIcon,
  FlourSackIcon,
  GoldenCrumbIcon,
  GoldenTicketIcon,
  ServiceStreakIcon,
  StorefrontAwningIcon,
} from './BakeryIcons';
import { DYNAMIC_WEATHER_CONFIG } from '../data/expansionV11';
import {
  getNextLockedCityForLevel,
  getWorldCityByCode,
  TOTAL_WORLD_COUNTRIES,
} from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot, isProductEligibleForOrders, ProductId } from '../types/bakery';
import {
  formatCompactCurrency,
  formatCompactNumber,
  getShowcaseCapacitySummary,
} from '../utils/inventorySafe';

interface TopBarHUDProps {
  snapshot: BakerySnapshot;
  hudScale?: number;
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
  onCleanBakery?: () => void;
}

export const TopBarHUD: React.FC<TopBarHUDProps> = ({
  snapshot,
  hudScale = 1,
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
  onCleanBakery,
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

  const eligibleProducts = (Object.keys(snapshot.products) as ProductId[])
    .filter((pid) =>
      isProductEligibleForOrders(
        pid,
        snapshot.level,
        snapshot.products[pid],
        snapshot.ownedShopItems,
        snapshot.currentCountryCode,
      ),
    )
    .map((pid) => snapshot.products[pid]);
  const showcaseSummary = getShowcaseCapacitySummary(
    eligibleProducts,
    snapshot.maxStockPerProduct,
  );
  const weatherCfg = DYNAMIC_WEATHER_CONFIG[snapshot.weatherId];
  const ratingVal = snapshot.bakeryRating ?? 3.2;
  const ratingStr = ratingVal.toFixed(1);
  const trafficBonusPct =
    ratingVal >= 4.95 ? 28 : ratingVal >= 4.5 ? 18 : ratingVal >= 3.5 ? 10 : 0;
  const timeStr = snapshot.clockTimeStr ?? '08:00';
  const timeOfDay = snapshot.timeOfDay ?? 'morning';
  const dayNum = snapshot.dayNumber ?? 1;
  const isNight = timeOfDay === 'night' || timeOfDay === 'madrugada';
  const isSunset = timeOfDay === 'afternoon';

  const scaleStyle: React.CSSProperties =
    hudScale !== 1
      ? {
          top: 'max(2px, var(--sat))',
          paddingLeft: 'max(4px, var(--sal))',
          paddingRight: 'max(4px, var(--sar))',
          transform: `scale(${hudScale})`,
          transformOrigin: 'top center',
          width: `${(100 / hudScale).toFixed(2)}%`,
          left: `${((1 - 1 / hudScale) * 50).toFixed(2)}%`,
          right: 'auto',
        }
      : {
          top: 'max(2px, var(--sat))',
          paddingLeft: 'max(4px, var(--sal))',
          paddingRight: 'max(4px, var(--sar))',
        };

  return (
    <header
      style={scaleStyle}
      className="pointer-events-none fixed right-0 left-0 z-10 flex flex-col items-center gap-0.5"
    >
      {/* FILA 1 (CORE): Nivel/XP, Dinero ($), Boletos/Migas de Oro, Reputación (⭐), Reloj 24h y Clima */}
      <div className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-[#eca646]/50 bg-[#fffcf5]/95 px-1 py-[1px] text-[9.5px] text-[#361c10] shadow-[0_2px_6px_rgba(62,28,12,0.12)] sm:gap-1.5 sm:px-2 sm:text-[10px]">
        {/* Nivel + Barra XP compacta (+ Duelo / Nueva Ciudad) */}
        <div
          className="flex min-h-[26px] shrink-0 items-center gap-1 whitespace-nowrap"
          title={`${c.level} ${snapshot.level} · ${snapshot.xp}/${snapshot.xpToNext} XP`}
        >
          <span className="inline-flex items-center gap-0.5 rounded-md bg-[#f3e8ff] px-1 py-0.5 font-mono-tabular text-[9.5px] font-extrabold text-[#6d28d9]">
            <Award strokeWidth={2.2} className="h-3 w-3 shrink-0 text-[#7c3aed]" />
            {t.lvShort}
            {snapshot.level}
          </span>
          <div className="flex flex-col gap-[1px]">
            <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#ede0fa] ring-1 ring-inset ring-[#c4b5fd]/55 sm:w-12">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  snapshot.duelReady
                    ? 'bg-gradient-to-r from-[#9333ea] via-[#f59e0b] to-[#fde047]'
                    : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
                }`}
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="font-mono-tabular text-[8px] leading-none font-bold text-[#6b3fa0]">
              {formatCompactNumber(Math.min(snapshot.xp, snapshot.xpToNext))}/
              {formatCompactNumber(snapshot.xpToNext)} XP
            </span>
          </div>

          {snapshot.duelReady && (
            <button
              type="button"
              onClick={onOpenDuelChallenge}
              className="flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-gradient-to-b from-[#ff7a64] to-[#dc2626] px-1.5 text-[9px] font-extrabold text-white shadow-2xs ring-1 ring-[#fde047]/80 transition-colors hover:from-[#ff8b78] hover:to-[#ef4444]"
              title={t.duelTitle}
            >
              <Swords strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{lang === 'en' ? 'DUEL' : 'DUELO'}</span>
            </button>
          )}
          {snapshot.canRelocateCity && onOpenRelocateCity && (
            <button
              type="button"
              onClick={onOpenRelocateCity}
              className="flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-1.5 text-[9px] font-extrabold text-white shadow-2xs ring-1 ring-[#fef08a]/80 transition-colors hover:from-[#1ad18c] hover:to-[#059669]"
              title={
                lang === 'en'
                  ? 'Optional: open a new branch in another city with permanent prestige bonus'
                  : 'Opcional: abrir nueva sucursal en otra ciudad con bono de prestigio permanente'
              }
            >
              <Plane strokeWidth={2} className="h-3 w-3 shrink-0" />
              <span>{lang === 'en' ? 'NEW CITY' : 'NUEVA CIUDAD'}</span>
            </button>
          )}
          {snapshot.prestigeBonusPct > 0 && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#f59e0b]/50 bg-[#fef3c7] px-1 py-[1px] text-[8.5px] font-extrabold text-[#92400e]"
              title={
                lang === 'en'
                  ? `Permanent Prestige Bonus: +${snapshot.prestigeBonusPct}% tips & XP`
                  : `Bono de Prestigio permanente: +${snapshot.prestigeBonusPct}% propinas y XP`
              }
            >
              <Crown strokeWidth={2} className="h-2.5 w-2.5 text-[#d97706]" />
              <span>+{snapshot.prestigeBonusPct}%</span>
            </span>
          )}
        </div>

        <div className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Dinero en Caja ($) */}
        <div
          ref={cashCounterRef}
          className={`flex min-h-[26px] shrink-0 items-center gap-1 rounded-md px-1.5 transition-transform duration-150 whitespace-nowrap ${
            cashHighlight ? 'scale-105 bg-[#d1fae5]' : 'bg-[#ecfdf5]'
          }`}
          title={t.cashTitle}
        >
          <BakeryCoinIcon className="h-3 w-3 shrink-0 text-[#059669]" />
          <span className="text-[9px] font-bold text-[#0f766e]">{t.cash}</span>
          <span className="font-mono-tabular text-[10.5px] font-black text-[#047857] sm:text-[11.5px]">
            {formatCompactCurrency(snapshot.money)}
          </span>
        </div>

        <div className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Boletos y Migas de Oro */}
        <button
          type="button"
          onClick={onOpenShop}
          className="flex min-h-[26px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#f59e0b]/55 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-1.5 text-[9.5px] font-extrabold text-[#6e3500] shadow-2xs transition-colors hover:from-[#fff7c7] hover:to-[#ffdc69] whitespace-nowrap"
          title={t.ticketsTitle}
          aria-label={`${c.goldenTickets}: ${snapshot.goldenTickets}`}
        >
          <span className="inline-flex items-center gap-0.5">
            <GoldenTicketIcon className="h-3 w-3 shrink-0 text-[#b45309]" />
            <span className="font-mono-tabular">{formatCompactNumber(snapshot.goldenTickets)}</span>
          </span>
          {snapshot.goldenCrumbs > 0 && (
            <span
              className="inline-flex items-center gap-0.5 rounded bg-[#92400e]/15 px-1 py-[1px] font-mono-tabular text-[9px] font-black text-[#78350f]"
              title={
                lang === 'en'
                  ? `Golden Crumbs: ${snapshot.goldenCrumbs} (+${snapshot.goldenCrumbsBonusPct}% global)`
                  : `Migas de Oro: ${snapshot.goldenCrumbs} (+${snapshot.goldenCrumbsBonusPct}% global)`
              }
            >
              <GoldenCrumbIcon className="h-2.5 w-2.5 shrink-0 text-[#b45309]" />
              {formatCompactNumber(snapshot.goldenCrumbs)}
            </span>
          )}
        </button>

        <div className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Reputación y Popularidad */}
        <div
          className="flex min-h-[26px] shrink-0 items-center gap-1 whitespace-nowrap"
          title={`${t.ratingTitle.replace('{rating}', ratingStr)} · ${t.popTitle}: ${Math.round(snapshot.popularity)}%`}
        >
          <span className="inline-flex items-center gap-0.5 rounded-md border border-[#f59e0b]/50 bg-[#fff8dc] px-1 py-0.5 text-[9.5px] font-extrabold text-[#92400e]">
            <ArtisanStarIcon filled className="h-3 w-3 shrink-0 text-[#d97706]" />
            <span className="font-mono-tabular">{ratingStr}</span>
            {trafficBonusPct > 0 && (
              <span className="font-mono-tabular rounded bg-[#fef08a] px-0.5 text-[8px] font-extrabold text-[#78350f]">
                {t.ratingBonusShort.replace('{pct}', String(trafficBonusPct))}
              </span>
            )}
          </span>
          <span className="font-mono-tabular hidden text-[9px] font-bold text-[#7c3512] md:inline">
            {Math.round(snapshot.popularity)}%
          </span>
        </div>

        <div className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Hora (24h) y Clima Dinámico */}
        <div className="flex min-h-[26px] shrink-0 items-center gap-1 whitespace-nowrap">
          <div
            className="flex items-center gap-0.5 rounded-md border border-[#e4b674]/50 bg-[#fffbeb] px-1 py-0.5 text-[9.5px] font-bold text-[#78350f]"
            title={`${lang === 'en' ? 'Day' : 'Día'} ${dayNum} · ${timeStr}`}
          >
            {isNight ? (
              <Moon strokeWidth={2} className="h-3 w-3 shrink-0 text-[#6366f1]" />
            ) : isSunset ? (
              <Sunset strokeWidth={2} className="h-3 w-3 shrink-0 text-[#f59e0b]" />
            ) : (
              <Sunrise strokeWidth={2} className="h-3 w-3 shrink-0 text-[#d97706]" />
            )}
            <span className="font-mono-tabular font-extrabold">{timeStr}</span>
            <span className="font-mono-tabular text-[8.5px] text-[#b45309]">D{dayNum}</span>
          </div>

          <div
            className={`flex items-center gap-0.5 rounded-md px-1 py-0.5 text-[9px] font-extrabold ${
              snapshot.weatherId === 'rain'
                ? 'bg-[#dbeafe] text-[#1d4ed8]'
                : snapshot.weatherId === 'festival'
                  ? 'bg-[#fef3c7] text-[#b45309]'
                  : 'bg-[#fff7ed] text-[#c2410c]'
            }`}
            title={
              lang === 'en'
                ? `${weatherCfg.nameEn}: ${weatherCfg.effectEn}`
                : `${weatherCfg.nameEs}: ${weatherCfg.effectEs}`
            }
          >
            {snapshot.weatherId === 'rain' ? (
              <CloudRain strokeWidth={2} className="h-3 w-3 shrink-0" />
            ) : snapshot.weatherId === 'festival' ? (
              <FestivalBuntingIcon className="h-3 w-3 shrink-0" />
            ) : (
              <Sun strokeWidth={2} className="h-3 w-3 shrink-0" />
            )}
            <span>
              {snapshot.weatherId === 'rain'
                ? '+25%'
                : snapshot.weatherId === 'festival'
                  ? '+45%'
                  : lang === 'en'
                    ? 'Sun'
                    : 'Sol'}
            </span>
          </div>
        </div>

        {/* Indicador discreto cuando el local está CERRADO */}
        {!snapshot.isOpen && (
          <>
            <div className="h-3 w-px shrink-0 bg-[#e4b674]/45" />
            <div
              className="flex min-h-[26px] shrink-0 items-center gap-1 rounded-md border border-[#ef4444]/65 bg-[#fee2e2] px-1.5 py-0.5 text-[9px] font-black text-[#991b1b] shadow-2xs whitespace-nowrap"
              title={
                lang === 'en'
                  ? 'Bakery is CLOSED · No new guests or delivery orders until reopened'
                  : 'Panadería CERRADA · Sin nuevos clientes ni pedidos de delivery hasta reabrir'
              }
            >
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc2626] animate-pulse" />
              <span>{lang === 'en' ? 'CLOSED' : 'CERRADA'}</span>
            </div>
          </>
        )}
      </div>

      {/* FILA 2 (OPERACIÓN Y ACCESOS): Hornos, Harina, Vitrina, Racha, Ciudad/Sucursal, Nombre, Regalo, Crónicas, Guía */}
      <div className="bakery-scroll pointer-events-auto flex w-full max-w-fit items-center gap-0.5 overflow-x-auto rounded-lg border border-[#eca646]/45 bg-[#fffaf0]/94 px-1 py-[1px] text-[9px] font-semibold text-[#5a2e16] shadow-2xs sm:gap-1.5 sm:px-2 sm:text-[9.5px]">
        {/* Hornos */}
        <div
          className="flex min-h-[24px] shrink-0 items-center gap-0.5 whitespace-nowrap"
          title={`${lang === 'en' ? 'Ovens' : 'Hornos'}: ${snapshot.activeBatches.length}/${snapshot.maxOvenSlots}`}
        >
          <ArtisanOvenIcon
            className={`h-3 w-3 shrink-0 ${
              snapshot.activeBatches.length > 0 ? 'text-[#ea580c]' : 'text-[#9a5526]'
            }`}
          />
          <span className="font-mono-tabular font-extrabold text-[#4a2010]">
            {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
          </span>
        </div>

        <span className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Harina (kg) */}
        <div
          className="flex min-h-[24px] shrink-0 items-center gap-0.5 whitespace-nowrap"
          title={`${t.flourTitle}: ${snapshot.flourKg}/${snapshot.maxFlourKg} kg`}
        >
          <FlourSackIcon
            className={`h-3 w-3 shrink-0 ${
              snapshot.flourKg < 6 ? 'text-[#dc2626]' : 'text-[#b45309]'
            }`}
          />
          <span
            className={`font-mono-tabular font-extrabold ${
              snapshot.flourKg < 6 ? 'text-[#dc2626]' : 'text-[#4a2010]'
            }`}
          >
            {snapshot.flourKg}/{snapshot.maxFlourKg}kg
          </span>
        </div>

        <span className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Capacidad de Vitrina */}
        <div
          className={`flex min-h-[24px] shrink-0 items-center gap-0.5 rounded-md px-1.5 font-extrabold whitespace-nowrap ${
            showcaseSummary.isEmpty
              ? 'bg-[#fee2e2] text-[#b91c1c]'
              : showcaseSummary.isFull
                ? 'bg-[#dcfce7] text-[#15803d]'
                : 'bg-[#fff3dc] text-[#6d391c]'
          }`}
          title={
            showcaseSummary.isEmpty
              ? lang === 'en'
                ? 'Display showcase is empty'
                : 'Vitrina vacía: hornea pan fresco'
              : showcaseSummary.isFull
                ? lang === 'en'
                  ? 'Display showcase is full'
                  : 'Vitrina llena al máximo'
                : `${lang === 'en' ? 'Display' : 'Vitrina'}: ${showcaseSummary.totalStock}/${showcaseSummary.totalCapacity}`
          }
        >
          <DisplayVitrineIcon className="h-3 w-3 shrink-0" />
          <span className="font-mono-tabular">
            {showcaseSummary.isEmpty
              ? lang === 'en'
                ? 'Empty'
                : 'Vacía'
              : showcaseSummary.isFull
                ? lang === 'en'
                  ? 'Full'
                  : 'Llena'
                : `${showcaseSummary.totalStock}/${showcaseSummary.totalCapacity}`}
          </span>
        </div>

        {/* Estado y mantenimiento de limpieza del local */}
        {onCleanBakery && (
          <>
            <span className="h-3 w-px shrink-0 bg-[#e4b674]/45" />
            <button
              type="button"
              onClick={onCleanBakery}
              disabled={snapshot.cleanliness >= 98}
              className={`flex min-h-[24px] shrink-0 items-center gap-0.5 rounded-md px-1.5 font-bold transition-colors whitespace-nowrap ${
                snapshot.cleanliness < 50
                  ? 'cursor-pointer border border-[#ef4444]/60 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                  : snapshot.cleanliness < 85
                    ? 'cursor-pointer border border-[#f59e0b]/55 bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                    : 'cursor-default border border-[#10b981]/35 bg-[#ecfdf5] text-[#047857]'
              }`}
              title={
                lang === 'en'
                  ? `Cleanliness ${snapshot.cleanliness}% — Tap to clean & boost tips`
                  : `Limpieza ${snapshot.cleanliness}% — Toca para limpiar y mejorar propinas`
              }
            >
              <Droplets
                strokeWidth={2}
                className={`h-3 w-3 shrink-0 ${
                  snapshot.cleanliness < 50
                    ? 'text-[#dc2626]'
                    : snapshot.cleanliness < 85
                      ? 'text-[#d97706]'
                      : 'text-[#059669]'
                }`}
              />
              <span className="font-mono-tabular">{snapshot.cleanliness}%</span>
              {snapshot.cleanliness < 90 && (
                <span className="rounded bg-white/80 px-1 text-[8px] font-extrabold">
                  {lang === 'en' ? 'Clean' : 'Limpiar'}
                </span>
              )}
            </button>
          </>
        )}

        {/* Medidor de Racha de Servicio + Momento Festivo + Cargas x3 Horneo Perfecto */}
        {(snapshot.serviceStreak >= 2 ||
          snapshot.festiveStreakRemaining > 0 ||
          snapshot.perfectFreshCharges > 0) && (
          <>
            <span className="h-3 w-px shrink-0 bg-[#e4b674]/45" />
            <div className="flex min-h-[24px] shrink-0 items-center gap-1 whitespace-nowrap">
              {snapshot.festiveStreakRemaining > 0 ? (
                <span
                  className="inline-flex items-center gap-0.5 rounded-md border border-[#f472b6]/80 bg-gradient-to-r from-[#ec4899] via-[#f59e0b] to-[#d97706] px-1.5 py-[1px] font-mono-tabular text-[9px] font-black text-white shadow-2xs"
                  title={
                    lang === 'en'
                      ? `Happy Rhythm (${snapshot.serviceStreak} streak): +25% tips & faster ovens for ${snapshot.festiveStreakRemaining}s`
                      : `¡Buen ritmo! (racha ${snapshot.serviceStreak}): +25% propinas y hornos ágiles por ${snapshot.festiveStreakRemaining}s`
                  }
                >
                  <ServiceStreakIcon className="h-3 w-3 shrink-0 text-[#fef08a]" />
                  <span>
                    {lang === 'en' ? 'Rhythm' : 'Ritmo'} +25% · {snapshot.festiveStreakRemaining}s
                  </span>
                </span>
              ) : (
                snapshot.serviceStreak >= 2 && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-md border border-[#f59e0b]/60 bg-gradient-to-r from-[#fef3c7] to-[#fde68a] px-1 py-[1px] font-mono-tabular text-[9px] font-black text-[#92400e]"
                    title={
                      lang === 'en'
                        ? `Service Streak: ${snapshot.serviceStreak} happy customers (×${snapshot.serviceStreakTipMult.toFixed(1)} tips — reach 5 for Happy Rhythm!)`
                        : `Racha de atención: ${snapshot.serviceStreak} clientes felices (×${snapshot.serviceStreakTipMult.toFixed(1)} propinas — ¡llega a 5 para activar Buen Ritmo!)`
                    }
                  >
                    <ServiceStreakIcon className="h-3 w-3 shrink-0 text-[#ea580c]" />
                    <span>
                      {snapshot.serviceStreak} · ×{snapshot.serviceStreakTipMult.toFixed(1)}
                    </span>
                  </span>
                )
              )}
              {snapshot.perfectFreshCharges > 0 && (
                <span
                  className="inline-flex items-center gap-0.5 rounded-md bg-gradient-to-r from-[#d97706] to-[#f59e0b] px-1 py-[1px] font-mono-tabular text-[9px] font-black text-white shadow-2xs"
                  title={
                    lang === 'en'
                      ? `Perfect Fresh Bake: next ${snapshot.perfectFreshCharges} sales worth x3!`
                      : `Recién Horneada Perfecta: ¡próximas ${snapshot.perfectFreshCharges} ventas valen x3!`
                  }
                >
                  <Flame strokeWidth={2} className="h-3 w-3 shrink-0" />
                  <span>x3 ({snapshot.perfectFreshCharges})</span>
                </span>
              )}
            </div>
          </>
        )}

        <span className="h-3 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Selector de Ciudad / Sucursal */}
        <button
          type="button"
          onClick={onOpenWorldMap}
          className={`flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-1.5 font-bold transition-colors whitespace-nowrap ${
            hasNewCity
              ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-2xs hover:from-[#26d6bf] hover:to-[#0f766e]'
              : 'border border-[#14b8a6]/40 bg-[#e6fbf7] text-[#0f766e] hover:bg-[#ccf7ef]'
          }`}
          title={t.mapOpenTitle}
          aria-label={`${t.mapBtn}: ${cityLabel}, ${countryLabel}`}
        >
          <MapIcon strokeWidth={2} className={`h-3 w-3 shrink-0 ${hasNewCity ? 'text-[#fff4c2]' : 'text-[#0d9488]'}`} />
          <span className="inline-flex max-w-[74px] items-center gap-0.5 truncate">
            <MapPin strokeWidth={2} className={`h-2.5 w-2.5 shrink-0 ${hasNewCity ? 'text-[#ffe8a3]' : 'text-[#ee5a4f]'}`} />
            <span className="truncate">{cityLabel}</span>
          </span>
          <span className="font-mono-tabular text-[8.5px] opacity-90">
            {unlockedCount}/{TOTAL_WORLD_COUNTRIES}
          </span>
          {hasNewCity ? (
            <span className="rounded bg-[#ffd24c] px-1 text-[8px] leading-tight font-extrabold text-[#361c10]">
              {t.mapNewBadge}
            </span>
          ) : nextLocked ? (
            <span
              className="font-mono-tabular hidden text-[8.5px] font-bold text-[#6d28d9] lg:inline"
              title={t.mapNextShort.replace('{lv}', String(nextLocked.city.requiredLevel))}
            >
              · {t.mapRemainingShort.replace('{rem}', String(nextLocked.levelsRemaining))}
            </span>
          ) : null}
        </button>

        {nextLocked && (
          <span
            className="font-mono-tabular hidden items-center gap-0.5 rounded border border-[#f59e0b]/40 bg-[#fef3c7] px-1.5 py-0.5 text-[8.5px] font-extrabold text-[#92400e] xl:inline-flex"
            title={
              lang === 'en'
                ? `City Conquest Target: ${nextLocked.city.cityEn} at Level ${nextLocked.city.requiredLevel}`
                : `Meta de Conquista: ${nextLocked.city.cityEs} al Nivel ${nextLocked.city.requiredLevel}`
            }
          >
            <Target strokeWidth={2} className="h-2.5 w-2.5 shrink-0 text-[#b45309]" />
            <span>
              {lang === 'en' ? 'Target' : 'Meta'}: {lang === 'en' ? nextLocked.city.cityEn : nextLocked.city.cityEs} (Lv.{nextLocked.city.requiredLevel})
            </span>
          </span>
        )}

        {/* Nombre de panadería */}
        <button
          type="button"
          onClick={onOpenRenameBakery}
          className="hidden min-h-[24px] max-w-[110px] shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 font-bold text-[#7c3512] transition-colors hover:bg-[#ffefd4] hover:text-[#4a2010] sm:flex"
          title={t.renameBakeryTitle}
          aria-label={text.bakeryNaming.editBadgeAria}
        >
          <StorefrontAwningIcon className="h-3 w-3 shrink-0 text-[#b45309]" />
          <span className="truncate">{snapshot.bakeryName.trim() || text.title.gameName}</span>
          <Pencil strokeWidth={2} className="h-2.5 w-2.5 shrink-0 text-[#b45309]/80" />
        </button>

        {/* Regalo Diario */}
        <button
          type="button"
          onClick={onOpenDailyStreak}
          className={`flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md px-1.5 font-bold transition-colors whitespace-nowrap ${
            dailyStreakCanClaim
              ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04842] text-white shadow-2xs hover:from-[#ff8b78] hover:to-[#eb5750]'
              : 'border border-[#e4b674]/40 bg-[#fff8ea] text-[#7c4620] hover:bg-[#ffefd4] hover:text-[#4a2010]'
          }`}
          title={t.dailyGiftTitle}
        >
          <Gift strokeWidth={2} className="h-3 w-3 shrink-0" />
          <span>{t.dailyGiftBtn}</span>
        </button>

        {/* Crónicas */}
        {onOpenStoryLog && (
          <button
            type="button"
            onClick={onOpenStoryLog}
            className="flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#e4b674]/40 bg-[#fff5d6]/80 px-1.5 font-bold text-[#78350f] transition-colors hover:bg-[#ffecc0] whitespace-nowrap"
            title={lang === 'en' ? 'Bakery Chronicles & Story Log' : 'Crónicas e Historias del Obrador'}
          >
            <BookOpen strokeWidth={2} className="h-3 w-3 shrink-0 text-[#b45309]" />
            <span>{lang === 'en' ? 'Stories' : 'Crónicas'}</span>
          </button>
        )}

        {/* Guía */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex min-h-[24px] shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#eca646]/45 bg-[#fffcf5] px-1.5 font-bold text-[#4a2010] shadow-2xs transition-colors hover:bg-[#fff2dc] whitespace-nowrap"
          title={lang === 'en' ? 'Guide' : 'Guía'}
          aria-label={lang === 'en' ? 'Guide' : 'Guía'}
        >
          <HelpCircle strokeWidth={2} className="h-3 w-3 shrink-0 text-[#0d9488]" />
          <span>{lang === 'en' ? 'Guide' : 'Guía'}</span>
        </button>
      </div>

      {/* Franja compacta de Evento de Hora Pico cuando está activo */}
      {snapshot.rushHourActive && (
        <div className="pointer-events-none flex max-w-full items-center justify-center">
          <div className="relative flex items-center gap-1 overflow-hidden rounded-md border border-[#fde047]/80 bg-gradient-to-r from-[#b91c1c] via-[#d97706] to-[#b91c1c] px-2 py-[1px] text-[9px] font-extrabold text-white shadow-xs whitespace-nowrap">
            <Zap strokeWidth={2} className="bakery-duel-urgent h-3 w-3 shrink-0 fill-[#fef08a] text-[#fef08a]" />
            <span>{t.rushHourTitle}</span>
            <span aria-hidden="true" className="opacity-70">
              ·
            </span>
            <span className="text-[#fef08a]">{t.rushHourTips}</span>
            <span className="font-mono-tabular rounded bg-black/25 px-1 text-[8.5px]">
              {Math.ceil(snapshot.rushHourRemaining)}s
            </span>
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[1.5px] bg-[#fef08a] transition-[width] duration-150"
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
        </div>
      )}
    </header>
  );
};

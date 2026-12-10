/**
 * @file TopBarHUD.tsx
 * @description HUD superior responsivo en 2 filas compactas para móvil horizontal y escritorio:
 * - Fila 1 (Core): Nivel y barra XP (+ Duelo / Nueva Ciudad), Dinero ($), Boletos/Migas de Oro,
 *   Reputación (⭐), Hora (24h) y Clima Dinámico.
 * - Fila 2 (Operación y Accesos): Hornos, Harina (kg), Capacidad de Vitrina, Racha de Servicio,
 *   Selector de Ciudad/Sucursal, Nombre del local, Regalo Diario, Crónicas y Guía.
 * Cero recortes a la derecha, áreas táctiles cómodas (>= 36px) y sin backdrop-filter sobre WebGL.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  CloudRain,
  Compass,
  Crown,
  Droplets,
  Flame,
  Gift,
  Handshake,
  HelpCircle,
  Map as MapIcon,
  MapPin,
  Moon,
  Pencil,
  Plane,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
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
  getCityMarketProfile,
  getNextLockedCityForLevel,
  getWorldCityByCode,
  TOTAL_WORLD_COUNTRIES,
  WORLD_CITIES,
} from '../data/worldCities';
import { getProductText } from '../i18n/translations';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BakerySnapshot,
  DockTab,
  getOvenBatchStage,
  isProductEligibleForOrders,
  ProductId,
} from '../types/bakery';
import {
  formatCompactCurrency,
  formatCompactNumber,
  getShowcaseCapacitySummary,
} from '../utils/inventorySafe';
import { runWithTapGuard } from '../utils/tapGuard';

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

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
  onOpenBakeryFriends?: () => void;
  onOpenVipBoutique?: () => void;
  pendingFriendGiftsCount?: number;
  onOpenWorldMap: () => void;
  onTravelToCity?: (countryCode: string) => void;
  onOpenGuide: () => void;
  onOpenStoryLog?: () => void;
  onCleanBakery?: () => void;
  onInspectHygiene?: () => void;
  onPullOvenBatch?: (target?: number | string) => void;
  onOpenDockTab?: (tab: DockTab) => void;
  muted?: boolean;
  onToggleMute?: () => void;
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
  onOpenBakeryFriends,
  onOpenVipBoutique,
  pendingFriendGiftsCount = 0,
  onOpenWorldMap,
  onTravelToCity,
  onOpenGuide,
  onOpenStoryLog,
  onCleanBakery,
  onInspectHygiene,
  onPullOvenBatch,
  onOpenDockTab,
  muted = false,
  onToggleMute,
}) => {
  const { lang, text } = useLanguage();
  const t = text.topBar;
  const c = text.common;
  const [quickTravelOpen, setQuickTravelOpen] = useState(false);
  const quickTravelContainerRef = useRef<HTMLDivElement | null>(null);
  const quickTravelTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [reputationOpen, setReputationOpen] = useState(false);
  const reputationContainerRef = useRef<HTMLDivElement | null>(null);
  const reputationTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!quickTravelOpen && !reputationOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        quickTravelOpen &&
        quickTravelContainerRef.current &&
        !quickTravelContainerRef.current.contains(target) &&
        !quickTravelTriggerRef.current?.contains(target)
      ) {
        setQuickTravelOpen(false);
      }
      if (
        reputationOpen &&
        reputationContainerRef.current &&
        !reputationContainerRef.current.contains(target) &&
        !reputationTriggerRef.current?.contains(target)
      ) {
        setReputationOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickTravelOpen(false);
        setReputationOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [quickTravelOpen, reputationOpen]);

  const xpPct = Math.min(100, Math.round((snapshot.xp / Math.max(1, snapshot.xpToNext)) * 100));
  const worldCity = getWorldCityByCode(snapshot.currentCountryCode);
  const cityMarket = getCityMarketProfile(snapshot.currentCountryCode);
  const cityLabel = lang === 'en' ? worldCity.cityEn : worldCity.cityEs;
  const countryLabel = lang === 'en' ? worldCity.countryEn : worldCity.countryEs;
  const cityFlavorSummary =
    lang === 'en' ? cityMarket.flavorSummaryEn : cityMarket.flavorSummaryEs;
  const unlockedSet = useMemo(
    () => new Set(snapshot.unlockedCountries),
    [snapshot.unlockedCountries],
  );
  const unlockedCities = useMemo(
    () => WORLD_CITIES.filter((w) => unlockedSet.has(w.code)),
    [unlockedSet],
  );
  const unlockedCount = unlockedCities.length;
  const hasNewCity = snapshot.unseenUnlockedCountries.length > 0;
  const effectiveWorldLevel = Math.max(
    snapshot.level,
    snapshot.highestCityLevel ?? snapshot.level,
  );
  const nextLocked = getNextLockedCityForLevel(effectiveWorldLevel);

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
  const repSummary = snapshot.reputationSummary;
  const seasonalSnap = snapshot.seasonalTheme;
  const seasonCfg = seasonalSnap.theme;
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
          top: 'max(4px, var(--sat))',
          paddingLeft: `max(6px, calc(var(--sal) / ${hudScale}))`,
          paddingRight: `max(6px, calc(var(--sar) / ${hudScale}))`,
          transform: `scale(${hudScale})`,
          transformOrigin: 'top center',
          width: `${(100 / hudScale).toFixed(2)}%`,
          left: `${((1 - 1 / hudScale) * 50).toFixed(2)}%`,
          right: 'auto',
        }
      : {
          top: 'max(4px, var(--sat))',
          paddingLeft: 'max(6px, var(--sal))',
          paddingRight: 'max(6px, var(--sar))',
        };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <header
      style={scaleStyle}
      className="pointer-events-none fixed right-0 left-0 z-10 flex flex-col items-center gap-1.5"
    >
      {/* FILA 1 (CORE): Nivel/XP, Dinero ($), Boletos/Migas de Oro, Reputación (⭐), Reloj 24h, Clima y Audio/Silencio */}
      <div
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
        className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-[#d9953e]/80 bg-[#fffcf5]/96 px-2.5 py-1 text-[11px] text-[#2e160b] shadow-[0_4px_14px_rgba(45,18,6,0.18)] sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
      >
        {/* Nivel + Barra XP compacta (+ Duelo / Nueva Ciudad) */}
        <div
          className="flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap"
          title={`${c.level} ${snapshot.level} · ${snapshot.xp}/${snapshot.xpToNext} XP`}
        >
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#c4b5fd]/75 bg-[#f3e8ff] px-2 py-0.5 font-mono-tabular text-[11px] font-black text-[#5b21b6] sm:text-xs">
            <Award strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0 text-[#6d28d9]" />
            {t.lvShort}
            {snapshot.level}
          </span>
          <div className="flex flex-col gap-[2px]">
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#ede0fa] ring-1 ring-inset ring-[#c4b5fd]/55 sm:w-14">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  snapshot.duelReady
                    ? 'bg-gradient-to-r from-[#9333ea] via-[#f59e0b] to-[#fde047]'
                    : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
                }`}
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="font-mono-tabular text-[9.5px] leading-none font-bold text-[#6b3fa0]">
              {formatCompactNumber(Math.min(snapshot.xp, snapshot.xpToNext))}/
              {formatCompactNumber(snapshot.xpToNext)} XP
            </span>
          </div>

          {snapshot.duelReady && (
            <button
              type="button"
              onClick={() => runWithTapGuard('top_open_duel', onOpenDuelChallenge, 320)}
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
              onClick={() => runWithTapGuard('top_open_relocate', onOpenRelocateCity, 320)}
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

        {/* Dinero en Caja ($) — jerarquía principal */}
        <div
          ref={cashCounterRef}
          className={`flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 transition-transform duration-150 whitespace-nowrap ${
            cashHighlight
              ? 'scale-105 border-[#10b981] bg-[#bbf7d0]'
              : 'border-[#34d399]/65 bg-[#e6fbf2]'
          }`}
          title={t.cashTitle}
        >
          <BakeryCoinIcon className="h-4 w-4 shrink-0 text-[#047857]" />
          <span className="hidden text-[11px] font-extrabold text-[#065f46] sm:inline">
            {t.cash}
          </span>
          <span className="font-mono-tabular text-xs font-black text-[#065f46] sm:text-[13px]">
            {formatCompactCurrency(snapshot.money)}
          </span>
        </div>

        <div className="h-4 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Boletos y Migas de Oro */}
        <button
          type="button"
          onClick={() => runWithTapGuard('top_open_shop', onOpenShop, 280)}
          className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-2.5 text-[11px] font-extrabold text-[#6e3500] shadow-2xs transition-colors hover:from-[#fff7c7] hover:to-[#ffdc69] whitespace-nowrap sm:text-xs"
          title={t.ticketsTitle}
          aria-label={`${c.goldenTickets}: ${snapshot.goldenTickets}`}
        >
          <span className="inline-flex items-center gap-1">
            <GoldenTicketIcon className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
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

        {/* Reputación local, rango y reseñas */}
        <button
          ref={reputationTriggerRef}
          type="button"
          onClick={() => {
            setQuickTravelOpen(false);
            setReputationOpen((prev) => !prev);
          }}
          aria-expanded={reputationOpen}
          className={`flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
            reputationOpen
              ? 'border-[#d97706] bg-[#fef3c7] text-[#78350f]'
              : 'border-[#f59e0b]/55 bg-[#fff8dc] text-[#92400e] hover:bg-[#fef3c7]'
          }`}
          title={`${t.ratingTitle.replace('{rating}', ratingStr)} · ${
            lang === 'en' ? repSummary.tierLabelEn : repSummary.tierLabelEs
          } (+${repSummary.tipBonusPct}% tips)`}
        >
          <ArtisanStarIcon filled className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
          <span className="font-mono-tabular">{ratingStr}</span>
          {repSummary.tipBonusPct > 0 ? (
            <span className="font-mono-tabular rounded bg-[#fef08a] px-1 text-[9.5px] font-extrabold text-[#78350f]">
              +{repSummary.tipBonusPct}%
            </span>
          ) : trafficBonusPct > 0 ? (
            <span className="font-mono-tabular rounded bg-[#fef08a] px-1 text-[9.5px] font-extrabold text-[#78350f]">
              {t.ratingBonusShort.replace('{pct}', String(trafficBonusPct))}
            </span>
          ) : null}
          <span className="font-mono-tabular hidden text-[10px] font-bold text-[#7c3512] md:inline">
            {Math.round(snapshot.popularity)}%
          </span>
        </button>

        <div className="h-4 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Hora (24h), Clima Dinámico y Temporada rotativa */}
        <div className="flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap">
          <div
            className="flex min-h-[30px] items-center gap-1 rounded-lg border border-[#e4b674]/55 bg-[#fffbeb] px-2 py-0.5 text-[11px] font-bold text-[#78350f]"
            title={`${lang === 'en' ? 'Day' : 'Día'} ${dayNum} · ${timeStr}`}
          >
            {isNight ? (
              <Moon strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#6366f1]" />
            ) : isSunset ? (
              <Sunset strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" />
            ) : (
              <Sunrise strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
            )}
            <span className="font-mono-tabular font-extrabold">{timeStr}</span>
            <span className="font-mono-tabular text-[10px] text-[#b45309]">D{dayNum}</span>
          </div>

          <div
            className={`flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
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
              <CloudRain strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
            ) : snapshot.weatherId === 'festival' ? (
              <FestivalBuntingIcon className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Sun strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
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

          <button
            type="button"
            onClick={() => onOpenDockTab?.('bake')}
            className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#d97706]/50 bg-[#fef9ee] px-2 py-0.5 text-[11px] font-extrabold text-[#78350f] transition-colors hover:bg-[#fef3c7]"
            title={
              lang === 'en'
                ? `${seasonCfg.nameEn}: ${seasonCfg.descriptionEn} (${seasonalSnap.daysRemainingInSeason}d left)`
                : `${seasonCfg.nameEs}: ${seasonCfg.descriptionEs} (${seasonalSnap.daysRemainingInSeason}d rest.)`
            }
          >
            <span aria-hidden="true" className="text-xs leading-none">
              {seasonCfg.icon}
            </span>
            <span className="hidden sm:inline">
              {lang === 'en' ? seasonCfg.shortEn : seasonCfg.shortEs}
            </span>
            <span className="font-mono-tabular text-[#b45309]">+{seasonCfg.tipBonusPct}%</span>
          </button>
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
              <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#dc2626]" />
              <span>{lang === 'en' ? 'CLOSED' : 'CERRADA'}</span>
            </div>
          </>
        )}

        {/* Botón rápido de silencio / volumen (🔊 / 🔇) persistente y cómodo */}
        {onToggleMute && (
          <>
            <div className="h-4 w-px shrink-0 bg-[#e4b674]/45" />
            <button
              type="button"
              onClick={() => runWithTapGuard('top_toggle_mute', onToggleMute, 180)}
              aria-pressed={muted}
              aria-label={
                muted
                  ? lang === 'en'
                    ? 'Unmute sound effects and music'
                    : 'Activar sonido y efectos'
                  : lang === 'en'
                    ? 'Mute sound effects and music'
                    : 'Silenciar sonido y efectos'
              }
              title={
                muted
                  ? lang === 'en'
                    ? 'Sound muted — tap to enable'
                    : 'Sonido silenciado — toca para activar'
                  : lang === 'en'
                    ? 'Sound active — tap to mute'
                    : 'Sonido activo — toca para silenciar'
              }
              className={`flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
                muted
                  ? 'border-[#dc2626]/55 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                  : 'border-[#d99d4e]/65 bg-[#fff5e2] text-[#5c2c10] hover:bg-[#ffe8bf]'
              }`}
            >
              {muted ? (
                <VolumeX strokeWidth={2.2} className="h-4 w-4 shrink-0 text-[#dc2626]" />
              ) : (
                <Volume2 strokeWidth={2.2} className="h-4 w-4 shrink-0 text-[#0f766e]" />
              )}
              <span>
                {muted
                  ? lang === 'en'
                    ? 'Muted'
                    : 'Silencio'
                  : lang === 'en'
                    ? 'Audio'
                    : 'Audio'}
              </span>
            </button>
          </>
        )}
      </div>

      {/* FILA 2 (OPERACIÓN Y ACCESOS): Hornos, Harina, Vitrina, Racha, Ciudad/Sucursal, Nombre, Liga, Regalo, Crónicas y Guía */}
      <div
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
        className="bakery-scroll pointer-events-auto flex w-full max-w-fit items-center gap-1.5 overflow-x-auto rounded-xl border border-[#e0a85b]/70 bg-[#fff9ec]/96 px-2.5 py-1 text-[11px] font-semibold text-[#4a2010] shadow-[0_3px_10px_rgba(45,18,6,0.14)] sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
      >
        {/* Hornos + indicador rápido de Punto Dorado */}
        {(() => {
          const anyOverbaking = snapshot.activeBatches.some(
            (b) => b.elapsed >= b.duration && getOvenBatchStage(b) === 'overbaking',
          );
          const anyGolden = snapshot.activeBatches.some(
            (b) => b.elapsed >= b.duration && getOvenBatchStage(b) === 'golden',
          );
          const readyToPull = anyOverbaking || anyGolden;
          return (
            <button
              type="button"
              onClick={() =>
                runWithTapGuard(
                  'top_oven_btn',
                  () => {
                    if (readyToPull && onPullOvenBatch) {
                      onPullOvenBatch();
                    } else {
                      onOpenDockTab?.('bake');
                    }
                  },
                  240,
                )
              }
              className={`flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 whitespace-nowrap transition-colors ${
                anyOverbaking
                  ? 'animate-pulse bg-[#fee2e2] text-[#991b1b] ring-1 ring-[#ef4444]/60'
                  : anyGolden
                    ? 'bg-[#fef3c7] text-[#92400e] ring-1 ring-[#f59e0b]/65 hover:bg-[#fde68a]'
                    : 'hover:bg-[#ffefd2]'
              }`}
              title={
                anyOverbaking
                  ? lang === 'en'
                    ? 'Tray overbaking! Tap to pull now'
                    : '¡Charola pasándose! Toca para sacar ya'
                  : anyGolden
                    ? lang === 'en'
                      ? 'Golden Bake ready! Tap to pull with bonus'
                      : '¡Punto Dorado listo! Toca para sacar con bono'
                    : `${lang === 'en' ? 'Ovens' : 'Hornos'}: ${snapshot.activeBatches.length}/${snapshot.maxOvenSlots}`
              }
            >
              <ArtisanOvenIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  anyOverbaking
                    ? 'text-[#dc2626]'
                    : anyGolden
                      ? 'text-[#d97706]'
                      : snapshot.activeBatches.length > 0
                        ? 'text-[#ea580c]'
                        : 'text-[#9a5526]'
                }`}
              />
              <span className="font-mono-tabular font-extrabold">
                {snapshot.activeBatches.length}/{snapshot.maxOvenSlots}
              </span>
              {readyToPull && (
                <span className="rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-black">
                  {anyOverbaking
                    ? lang === 'en'
                      ? 'Pull!'
                      : '¡Sacar!'
                    : lang === 'en'
                      ? 'Gold'
                      : 'Dorado'}
                </span>
              )}
            </button>
          );
        })()}

        <span className="h-4 w-px shrink-0 bg-[#e4b674]/50" />

        {/* Harina (kg) */}
        <div
          className="flex min-h-[30px] shrink-0 items-center gap-1 px-1 whitespace-nowrap"
          title={`${t.flourTitle}: ${snapshot.flourKg}/${snapshot.maxFlourKg} kg`}
        >
          <FlourSackIcon
            className={`h-3.5 w-3.5 shrink-0 ${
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

        <span className="h-4 w-px shrink-0 bg-[#e4b674]/50" />

        {/* Capacidad de Vitrina */}
        <div
          className={`flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg px-2 font-extrabold whitespace-nowrap ${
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
          <DisplayVitrineIcon className="h-3.5 w-3.5 shrink-0" />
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

        {/* Estado y mantenimiento de limpieza del salón (pisos + mesas) */}
        {onCleanBakery && (() => {
          const effClean = snapshot.hygieneState?.effectiveCleanliness ?? snapshot.cleanliness;
          const dirtyTables = snapshot.hygieneState?.dirtyTablesCount ?? 0;
          const inspectionWarn = snapshot.hygieneState?.inspectionStatus === 'warning';
          return (
            <>
              <span className="h-4 w-px shrink-0 bg-[#e4b674]/50" />
              <button
                type="button"
                onClick={() =>
                  runWithTapGuard(
                    'top_clean_bakery',
                    () => {
                      onInspectHygiene?.();
                      onCleanBakery();
                    },
                    260,
                  )
                }
                disabled={!onInspectHygiene && effClean >= 99 && dirtyTables === 0}
                className={`flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg px-2 font-bold transition-colors whitespace-nowrap ${
                  inspectionWarn || effClean < 50
                    ? 'cursor-pointer border border-[#ef4444]/70 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                    : effClean < 85 || dirtyTables > 0
                      ? 'cursor-pointer border border-[#f59e0b]/55 bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                      : 'cursor-pointer border border-[#10b981]/35 bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]'
                }`}
                title={
                  lang === 'en'
                    ? `Salon Hygiene ${effClean}% (${dirtyTables} dirty tables) — Tap to clean`
                    : `Higiene del salón ${effClean}% (${dirtyTables} mesas por limpiar) — Toca para limpiar`
                }
              >
                <Droplets
                  strokeWidth={2}
                  className={`h-3.5 w-3.5 shrink-0 ${
                    inspectionWarn || effClean < 50
                      ? 'text-[#dc2626]'
                      : effClean < 85 || dirtyTables > 0
                        ? 'text-[#d97706]'
                        : 'text-[#059669]'
                  }`}
                />
                <span className="font-mono-tabular">{effClean}%</span>
                {(effClean < 90 || dirtyTables > 0) && (
                  <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-extrabold">
                    {lang === 'en' ? 'Clean' : 'Limpiar'}
                  </span>
                )}
              </button>
            </>
          );
        })()}

        {/* Medidor de Racha de Servicio + Momento Festivo + Cargas x3 Horneo Perfecto */}
        {(snapshot.serviceStreak >= 2 ||
          snapshot.festiveStreakRemaining > 0 ||
          snapshot.perfectFreshCharges > 0) && (
          <>
            <span className="h-4 w-px shrink-0 bg-[#e4b674]/50" />
            <div className="flex min-h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap">
              {snapshot.festiveStreakRemaining > 0 ? (
                <span
                  className="inline-flex items-center gap-1 rounded-lg border border-[#f472b6]/80 bg-gradient-to-r from-[#ec4899] via-[#f59e0b] to-[#d97706] px-2 py-1 font-mono-tabular text-[10px] font-black text-white shadow-2xs"
                  title={
                    lang === 'en'
                      ? `Happy Rhythm (${snapshot.serviceStreak} streak): +25% tips & faster ovens for ${snapshot.festiveStreakRemaining}s`
                      : `¡Buen ritmo! (racha ${snapshot.serviceStreak}): +25% propinas y hornos ágiles por ${snapshot.festiveStreakRemaining}s`
                  }
                >
                  <ServiceStreakIcon className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                  <span>
                    {lang === 'en' ? 'Rhythm' : 'Ritmo'} +25% · {snapshot.festiveStreakRemaining}s
                  </span>
                </span>
              ) : (
                snapshot.serviceStreak >= 2 && (
                  <span
                    className="inline-flex items-center gap-1 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-r from-[#fef3c7] to-[#fde68a] px-2 py-1 font-mono-tabular text-[10px] font-black text-[#92400e]"
                    title={
                      lang === 'en'
                        ? `Service Streak: ${snapshot.serviceStreak} happy customers (×${snapshot.serviceStreakTipMult.toFixed(1)} tips — reach 5 for Happy Rhythm!)`
                        : `Racha de atención: ${snapshot.serviceStreak} clientes felices (×${snapshot.serviceStreakTipMult.toFixed(1)} propinas — ¡llega a 5 para activar Buen Ritmo!)`
                    }
                  >
                    <ServiceStreakIcon className="h-3.5 w-3.5 shrink-0 text-[#ea580c]" />
                    <span>
                      {snapshot.serviceStreak} · ×{snapshot.serviceStreakTipMult.toFixed(1)}
                    </span>
                  </span>
                )
              )}
              {snapshot.perfectFreshCharges > 0 && (
                <span
                  className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#d97706] to-[#f59e0b] px-2 py-1 font-mono-tabular text-[10px] font-black text-white shadow-2xs"
                  title={
                    lang === 'en'
                      ? `Perfect Fresh Bake: next ${snapshot.perfectFreshCharges} sales worth x3!`
                      : `Recién Horneada Perfecta: ¡próximas ${snapshot.perfectFreshCharges} ventas valen x3!`
                  }
                >
                  <Flame strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
                  <span>x3 ({snapshot.perfectFreshCharges})</span>
                </span>
              )}
            </div>
          </>
        )}

        <span className="h-4 w-px shrink-0 bg-[#e4b674]/50" />

        {/* Indicador claro de ciudad actual + acceso directo a viaje rápido */}
        <button
          ref={quickTravelTriggerRef}
          type="button"
          onClick={() => {
            if (onTravelToCity) {
              setQuickTravelOpen((prev) => !prev);
            } else {
              onOpenWorldMap();
            }
          }}
          aria-expanded={quickTravelOpen}
          className={`flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:px-3 sm:text-xs ${
            hasNewCity
              ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0f766e] text-white shadow-2xs hover:from-[#26d6bf] hover:to-[#0f766e]'
              : quickTravelOpen
                ? 'border border-[#0f766e] bg-[#ccf7ef] text-[#064e4b]'
                : 'border border-[#14b8a6]/65 bg-[#e6fbf7] text-[#0b5e58] hover:bg-[#ccf7ef]'
          }`}
          title={`${cityLabel}, ${countryLabel} · ${cityFlavorSummary}`}
          aria-label={`${t.mapBtn}: ${cityLabel}, ${countryLabel}`}
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
            style={{ backgroundColor: hexToCss(worldCity.theme3D.roofMainHex) }}
          />
          <MapPin
            strokeWidth={2.2}
            className={`h-3.5 w-3.5 shrink-0 ${hasNewCity ? 'text-[#ffe8a3]' : 'text-[#dc2626]'}`}
          />
          <span className="max-w-[132px] truncate sm:max-w-[180px]">{cityLabel}</span>
          <span className="font-mono-tabular text-[10px] opacity-90">
            {unlockedCount}/{TOTAL_WORLD_COUNTRIES}
          </span>
          {hasNewCity ? (
            <span className="rounded bg-[#ffd24c] px-1 text-[9px] leading-tight font-extrabold text-[#361c10]">
              {t.mapNewBadge}
            </span>
          ) : (
            <ChevronDown
              strokeWidth={2.2}
              className={`h-3.5 w-3.5 shrink-0 transition-transform ${quickTravelOpen ? 'rotate-180' : ''}`}
            />
          )}
        </button>

        {nextLocked && (
          <span
            className="font-mono-tabular hidden items-center gap-1 rounded-lg border border-[#f59e0b]/45 bg-[#fef3c7] px-2 py-1 text-[10px] font-extrabold text-[#92400e] xl:inline-flex"
            title={
              lang === 'en'
                ? `City Conquest Target: ${nextLocked.city.cityEn} at Level ${nextLocked.city.requiredLevel}`
                : `Meta de Conquista: ${nextLocked.city.cityEs} al Nivel ${nextLocked.city.requiredLevel}`
            }
          >
            <Target strokeWidth={2} className="h-3 w-3 shrink-0 text-[#b45309]" />
            <span>
              {lang === 'en' ? 'Target' : 'Meta'}: {lang === 'en' ? nextLocked.city.cityEn : nextLocked.city.cityEs} (Lv.{nextLocked.city.requiredLevel})
            </span>
          </span>
        )}

        {/* Nombre de panadería + Identificador #1234 */}
        <button
          type="button"
          onClick={onOpenRenameBakery}
          className="hidden min-h-[32px] max-w-[175px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[11px] font-bold text-[#7c3512] transition-colors hover:bg-[#ffefd4] hover:text-[#4a2010] sm:flex sm:text-xs"
          title={t.renameBakeryTitle}
          aria-label={text.bakeryNaming.editBadgeAria}
        >
          <StorefrontAwningIcon className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
          <span className="truncate">{snapshot.bakeryName.trim() || text.title.gameName}</span>
          {snapshot.bakeryTagCode && (
            <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-black text-[#b45309]">
              #{snapshot.bakeryTagCode}
            </span>
          )}
          <Pencil strokeWidth={2} className="h-3 w-3 shrink-0 text-[#b45309]/80" />
        </button>

        <span className="h-4 w-px shrink-0 bg-[#e4b674]/45" />

        {/* Liga / Clasificatoria y Amigos en tiempo real */}
        {onOpenBakeryFriends && (
          <button
            type="button"
            onClick={() => runWithTapGuard('top_open_friends', onOpenBakeryFriends, 260)}
            className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d99d4e]/75 bg-gradient-to-b from-[#fff8e6] to-[#ffebc2] px-3 text-[11px] font-extrabold text-[#4a2010] shadow-2xs transition-colors hover:from-[#fffbeb] hover:to-[#ffe0a3] focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:text-xs"
            title={
              lang === 'en'
                ? 'Ranked League Ladder & Friends'
                : 'Liga / Clasificatoria y Amigos'
            }
          >
            <Trophy strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
            <span>{lang === 'en' ? 'Ranked League' : 'Liga / Clasificatoria'}</span>
            {pendingFriendGiftsCount > 0 && (
              <span
                className="font-mono-tabular inline-flex items-center gap-0.5 rounded-full bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-1.5 py-0.5 text-[10px] font-black leading-none text-white shadow-2xs"
                title={
                  lang === 'en'
                    ? `${pendingFriendGiftsCount} pending friend gift(s)`
                    : `${pendingFriendGiftsCount} regalo(s) de amigos pendiente(s)`
                }
              >
                <Gift strokeWidth={2.4} className="h-2.5 w-2.5" />
                {pendingFriendGiftsCount}
              </span>
            )}
          </button>
        )}

        {/* Boutique Premium / Tienda VIP */}
        {onOpenVipBoutique && (
          <button
            type="button"
            onClick={() => runWithTapGuard('top_open_vip_boutique', onOpenVipBoutique, 260)}
            className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#fde047] bg-gradient-to-b from-[#331909] via-[#4d240b] to-[#241106] px-3 text-[11px] font-black text-[#fef08a] shadow-[0_2px_10px_rgba(245,158,11,0.45)] transition-transform hover:scale-[1.02] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[#f59e0b] active:scale-95 whitespace-nowrap sm:text-xs"
            title={
              lang === 'en'
                ? 'VIP Boutique — Exclusive 3D Skins, Luxury Decor & Golden Pass'
                : 'Boutique VIP — Skins 3D exclusivas, decoración de lujo y Pase Dorado'
            }
          >
            <Crown strokeWidth={2.3} className="h-3.5 w-3.5 shrink-0 text-[#fde047]" />
            <span>{lang === 'en' ? 'VIP Boutique' : 'Boutique VIP'}</span>
          </button>
        )}

        {/* Regalo Diario */}
        <button
          type="button"
          onClick={() => runWithTapGuard('top_open_streak', onOpenDailyStreak, 280)}
          className={`flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:text-xs ${
            dailyStreakCanClaim
              ? 'bg-gradient-to-b from-[#ff7a64] to-[#dc2626] text-white shadow-2xs hover:from-[#ff8b78] hover:to-[#ef4444]'
              : 'border border-[#d99d4e]/65 bg-[#fff6e3] text-[#4a2010] hover:bg-[#ffebd0] hover:text-[#36180a]'
          }`}
          title={t.dailyGiftTitle}
        >
          <Gift strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0" />
          <span>{t.dailyGiftBtn}</span>
        </button>

        {/* Crónicas */}
        {onOpenStoryLog && (
          <button
            type="button"
            onClick={onOpenStoryLog}
            className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d99d4e]/65 bg-[#fff4d6] px-3 text-[11px] font-extrabold text-[#4a2010] transition-colors hover:bg-[#ffe9b8] focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:text-xs"
            title={lang === 'en' ? 'Bakery Chronicles & Story Log' : 'Crónicas e Historias del Obrador'}
          >
            <BookOpen strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
            <span>{lang === 'en' ? 'Stories' : 'Crónicas'}</span>
          </button>
        )}

        {/* Indicador rápido de Contrato Local activo o Desgaste de Equipo */}
        {snapshot.localContracts?.activeContract && onOpenDockTab && (
          <button
            type="button"
            onClick={() => onOpenDockTab('contracts')}
            className="font-mono-tabular flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#0284c7]/55 bg-[#e0f2fe] px-2.5 text-[11px] font-extrabold text-[#0c4a6e] transition-colors hover:bg-[#bae6fd] whitespace-nowrap sm:text-xs"
            title={
              lang === 'en'
                ? `${snapshot.localContracts.activeContract.clientNameEn} · Deliver before ${snapshot.localContracts.activeContract.deadlineHour}:00`
                : `${snapshot.localContracts.activeContract.clientNameEs} · Entregar antes de las ${snapshot.localContracts.activeContract.deadlineHour}:00`
            }
          >
            <Handshake strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
            <span>
              {snapshot.localContracts.activeContract.deliveredQty}/
              {snapshot.localContracts.activeContract.requiredQty}
            </span>
          </button>
        )}

        {snapshot.equipmentWearSummary?.needsAttention && onOpenDockTab && (
          <button
            type="button"
            onClick={() => onOpenDockTab('upgrades')}
            className="font-mono-tabular flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d97706]/65 bg-[#fef3c7] px-2.5 text-[11px] font-extrabold text-[#92400e] transition-colors hover:bg-[#fde68a] whitespace-nowrap sm:text-xs"
            title={
              lang === 'en'
                ? 'Equipment worn — open Upgrades to run preventive/corrective maintenance'
                : 'Equipo con desgaste alto — abre Mejoras para darle mantenimiento'
            }
          >
            <Wrench strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
            <span>{Math.max(0, 100 - snapshot.equipmentWearSummary.worstWear)}%</span>
          </button>
        )}

        {/* Guía */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d9953e]/70 bg-[#fffcf5] px-3 text-[11px] font-extrabold text-[#36180a] shadow-2xs transition-colors hover:bg-[#fff2dc] focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:text-xs"
          title={lang === 'en' ? 'Guide' : 'Guía'}
          aria-label={lang === 'en' ? 'Guide' : 'Guía'}
        >
          <HelpCircle strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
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
      {/* Panel emergente compacto de Ciudad Actual y Viaje Rápido (1 toque) */}
      {quickTravelOpen && (
        <div
          ref={quickTravelContainerRef}
          onPointerDown={stopBleed}
          onTouchStart={stopBleed}
          onWheel={stopBleed}
          className="pointer-events-auto mt-0.5 w-[min(92vw,340px)] overflow-hidden rounded-xl border-2 border-[#c87d2e]/75 bg-[#fffcf5] text-[#361c10] shadow-[0_12px_28px_rgba(40,18,8,0.28)]"
        >
          {/* Cabecera: ciudad actual y pulso local */}
          <div className="border-b border-[#e9c896] bg-[#fff4de] px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: hexToCss(worldCity.theme3D.roofMainHex) }}
                />
                <span className="truncate text-[12px] font-extrabold text-[#361c10]">
                  {cityLabel}, {countryLabel}
                </span>
              </div>
              <span className="font-mono-tabular shrink-0 text-[10px] font-extrabold text-[#0f766e]">
                {t.lvShort}
                {snapshot.level} · {formatCompactCurrency(snapshot.money)}
              </span>
            </div>
            <p className="mt-1 flex items-start gap-1 text-[10.5px] leading-snug font-medium text-[#6b3f22]">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#d97706]" />
              <span>{cityFlavorSummary}</span>
            </p>
            {(snapshot.chainBonus.incomeBonusPct > 0 || snapshot.chainBonus.unlockedCities > 1) && (
              <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#e9c896]/65 pt-1 text-[10px] font-bold text-[#0f766e]">
                <span>
                  {lang === 'en' ? 'Chain Bonus' : 'Bono de cadena'} (
                  {snapshot.chainBonus.developedBranches}/{snapshot.chainBonus.unlockedCities})
                </span>
                <span className="font-mono-tabular font-extrabold text-[#047857]">
                  +{snapshot.chainBonus.incomeBonusPct}% $ · +{snapshot.chainBonus.prestigeBonusPct}% ★
                </span>
              </div>
            )}
          </div>

          {/* Lista de ciudades desbloqueadas para viaje directo */}
          <div className="bakery-scroll max-h-[34dvh] space-y-1 overflow-y-auto px-2.5 py-2">
            <div className="flex items-center justify-between px-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-[#8a5b3c]">
              <span className="inline-flex items-center gap-1">
                <Compass className="h-3 w-3 text-[#0d9488]" />
                <span>
                  {lang === 'en' ? 'Quick Travel' : 'Viaje rápido'} ({unlockedCount}/{TOTAL_WORLD_COUNTRIES})
                </span>
              </span>
              {unlockedCount > 1 && (
                <span className="font-semibold normal-case text-[#0f766e]">
                  {lang === 'en' ? '1 tap · progress saved' : '1 toque · guarda al salir'}
                </span>
              )}
            </div>

            {unlockedCities.map((city) => {
              const isCurrent = city.code === snapshot.currentCountryCode;
              const name = lang === 'en' ? city.cityEn : city.cityEs;
              const country = lang === 'en' ? city.countryEn : city.countryEs;
              const branch = snapshot.cityProgressSummary?.[city.code];
              const market = getCityMarketProfile(city.code);
              const marketBrief = lang === 'en' ? market.flavorSummaryEn : market.flavorSummaryEs;
              return (
                <button
                  key={city.code}
                  type="button"
                  disabled={isCurrent}
                  onClick={() =>
                    runWithTapGuard(
                      `quick_travel_${city.code}`,
                      () => {
                        setQuickTravelOpen(false);
                        onTravelToCity?.(city.code);
                      },
                      520,
                    )
                  }
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                    isCurrent
                      ? 'cursor-default border-[#0d9488]/60 bg-[#e6fbf7]'
                      : 'cursor-pointer border-[#e5c290] bg-[#fffaf0] hover:border-[#0d9488] hover:bg-[#f0fdf9]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: hexToCss(city.theme3D.roofMainHex) }}
                      />
                      <span className="truncate text-[11px] font-extrabold text-[#361c10]">
                        {name}
                      </span>
                      <span className="truncate text-[10px] font-medium text-[#7c5134]">
                        · {country}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate pl-4 text-[9.5px] text-[#7c4d2e]">
                      {branch?.hasSavedProgress
                        ? `${lang === 'en' ? 'Branch' : 'Sucursal'} ${t.lvShort}${branch.level} · $${Math.floor(branch.money).toLocaleString()} · ${marketBrief}`
                        : `${lang === 'en' ? 'Ready to open' : 'Lista para abrir'} · ${marketBrief}`}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-extrabold text-[#0f766e]">
                      <Check className="h-3.5 w-3.5" />
                      <span>{lang === 'en' ? 'Here' : 'Aquí'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[10px] font-extrabold text-white shadow-2xs">
                      <Plane className="h-3 w-3" />
                      <span>{lang === 'en' ? 'Go' : 'Ir'}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Pie: próxima ciudad por desbloquear + botón al mapa mundial completo */}
          <div className="flex items-center justify-between gap-2 border-t border-[#e9c896] bg-[#fff6e5] px-2.5 py-1.5">
            <span className="min-w-0 truncate text-[10px] font-semibold text-[#7a4b2a]">
              {nextLocked
                ? lang === 'en'
                  ? `Next: ${nextLocked.city.cityEn} (Lv.${nextLocked.city.requiredLevel})`
                  : `Próxima: ${nextLocked.city.cityEs} (Nv.${nextLocked.city.requiredLevel})`
                : lang === 'en'
                  ? 'All cities unlocked!'
                  : '¡Todas las ciudades desbloqueadas!'}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuickTravelOpen(false);
                onOpenWorldMap();
              }}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#5a2813] px-2.5 py-1 text-[10.5px] font-extrabold text-[#fff9ef] transition-colors hover:bg-[#733419]"
            >
              <MapIcon className="h-3 w-3 text-[#4ae2cd]" />
              <span>{lang === 'en' ? 'World Map' : 'Mapa mundial'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Panel emergente compacto de Reputación Local, Exigencia y Reseñas */}
      {reputationOpen && (
        <div
          ref={reputationContainerRef}
          onPointerDown={stopBleed}
          onTouchStart={stopBleed}
          onWheel={stopBleed}
          className="pointer-events-auto mt-0.5 w-[min(92vw,340px)] overflow-hidden rounded-xl border-2 border-[#d97706]/75 bg-[#fffcf5] text-[#361c10] shadow-[0_12px_28px_rgba(40,18,8,0.28)]"
        >
          <div className="border-b border-[#e9c896] bg-[#fff4de] px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ArtisanStarIcon filled className="h-4 w-4 shrink-0 text-[#d97706]" />
                <span className="text-[12px] font-extrabold text-[#361c10]">
                  {lang === 'en' ? repSummary.tierLabelEn : repSummary.tierLabelEs}
                </span>
              </div>
              <span className="font-mono-tabular rounded bg-[#fef08a] px-1.5 py-0.5 text-[11px] font-black text-[#78350f]">
                {repSummary.score.toFixed(2)}★
              </span>
            </div>
            <p className="mt-0.5 text-[10px] font-semibold text-[#784625]">
              {lang === 'en' ? repSummary.nextTierHintEn : repSummary.nextTierHintEs}
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1 text-center text-[9.5px] font-extrabold">
              <div className="rounded bg-[#ecfdf5] px-1 py-1 text-[#065f46]">
                +{repSummary.tipBonusPct}% {lang === 'en' ? 'Tips' : 'Propinas'}
              </div>
              <div className="rounded bg-[#fffbeb] px-1 py-1 text-[#92400e]">
                +{repSummary.demandingBonusPct}% {lang === 'en' ? 'Foodies' : 'Gourmet'}
              </div>
              <div className="rounded bg-[#eff6ff] px-1 py-1 text-[#1e40af]">
                {Math.round(repSummary.patienceFactor * 100)}% {lang === 'en' ? 'Patience' : 'Paciencia'}
              </div>
            </div>
          </div>

          <div className="bakery-scroll max-h-[30dvh] space-y-1.5 overflow-y-auto px-3 py-2">
            <div className="grid grid-cols-2 gap-1 text-[9.5px] font-semibold">
              <div className="rounded border border-[#a7f3d0] bg-[#f0fdf4] px-2 py-1 text-[#166534]">
                ✨ {lang === 'en' ? 'Fresh service:' : 'Servicio fresco:'}{' '}
                <strong className="font-mono-tabular">{repSummary.metrics.freshServiceCount}</strong>
              </div>
              <div className="rounded border border-[#bae6fd] bg-[#f0f9ff] px-2 py-1 text-[#075985]">
                🛡️ {lang === 'en' ? 'Safe nights:' : 'Noches seguras:'}{' '}
                <strong className="font-mono-tabular">{repSummary.metrics.cleanNightsCount}</strong>
              </div>
              <div className="rounded border border-[#fecaca] bg-[#fef2f2] px-2 py-1 text-[#991b1b]">
                😕 {lang === 'en' ? 'Lost queues:' : 'Filas perdidas:'}{' '}
                <strong className="font-mono-tabular">{repSummary.metrics.abandonedQueueCount}</strong>
              </div>
              <div className="rounded border border-[#fed7aa] bg-[#fff7ed] px-2 py-1 text-[#9a3412]">
                🥐 {lang === 'en' ? 'Spoilage / Thefts:' : 'Merma / Robos:'}{' '}
                <strong className="font-mono-tabular">
                  {repSummary.metrics.spoilageEventsCount + repSummary.metrics.theftsSufferedCount}
                </strong>
              </div>
            </div>

            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#8a5b3c]">
              {lang === 'en' ? 'Recent Local Reviews' : 'Reseñas recientes del barrio'}
            </div>
            {repSummary.metrics.recentReviews.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#e5c290] bg-[#fffaf0] px-2 py-1.5 text-[10px] text-[#7c4d2e]">
                {lang === 'en'
                  ? 'Serve fresh bread, avoid queue delays & protect the shop to gather glowing reviews.'
                  : 'Sirve pan fresco, evita filas largas y cuida el local para sumar reseñas destacadas.'}
              </p>
            ) : (
              <div className="space-y-1">
                {repSummary.metrics.recentReviews.map((rev) => {
                  const isPos = rev.delta >= 0;
                  const breadName = getProductText(rev.productId, lang).shortName;
                  const quote = text.customerReview.reasons[rev.reason].replace('{bread}', breadName);
                  return (
                    <div
                      key={rev.id}
                      className={`rounded-lg border px-2 py-1 text-[10px] ${
                        isPos
                          ? 'border-[#10b981]/45 bg-[#f0fdf9] text-[#115e59]'
                          : 'border-[#ef4444]/45 bg-[#fff5f5] text-[#7f1d1d]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-extrabold">
                        <span className="truncate">
                          {lang === 'en' ? rev.customerNameEn : rev.customerNameEs} · D{rev.dayNumber}
                        </span>
                        <span className="font-mono-tabular shrink-0">
                          {rev.delta >= 0 ? '+' : ''}
                          {rev.delta.toFixed(2)}★
                        </span>
                      </div>
                      <p className="mt-0.5 text-[9.5px] leading-snug font-medium opacity-90">{quote}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

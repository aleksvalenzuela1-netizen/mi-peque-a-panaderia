/**
 * @file WorldCitiesMapModal.tsx
 * @description Mapa interactivo de ciudades desbloqueables por escalones de nivel
 * (+2, +4, +6...) para "Miga Mía". Permite viajar entre ciudades desbloqueadas sin
 * perder el progreso de la panadería, vincula el elenco de 25 personajes por etapas
 * y usa únicamente CSS + un SVG ligero para correr fluido en Android de bajos recursos
 * dentro de 100dvh sin scroll vertical.
 */

import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudRain,
  Compass,
  Flower2,
  Globe,
  Lock,
  MapPin,
  Plane,
  Snowflake,
  Sparkles,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  getCastForCity,
  getUnlockedCastForLevel,
  TOTAL_BAKERY_CAST,
} from '../data/bakeryCast';
import {
  getCityEnvironmentProfile,
  getCityMarketProfile,
  getNextLockedCityForLevel,
  getWorldCityByCode,
  isCityUnlockedAtLevel,
  TOTAL_WORLD_COUNTRIES,
  WeatherKind,
  WORLD_CITIES,
} from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { getProductText } from '../i18n/translations';
import { BakerySnapshot, getCountryRecipeId } from '../types/bakery';
import { NpcPortraitGraphic } from './LoadingHeroScene';

interface WorldCitiesMapModalProps {
  snapshot: BakerySnapshot;
  onTravelToCity: (countryCode: string) => void;
  onClose: () => void;
}

const STAGE_SIZE = 5;
const TOTAL_STAGES = Math.ceil(WORLD_CITIES.length / STAGE_SIZE);

// Coordenadas porcentuales de los 5 nodos a lo largo de la ruta ondulada SVG (viewBox 500x128)
const ROUTE_NODE_COORDS = [
  { xPct: 10, yPct: 62, svgX: 50, svgY: 79 },
  { xPct: 30, yPct: 31, svgX: 150, svgY: 40 },
  { xPct: 50, yPct: 66, svgX: 250, svgY: 84 },
  { xPct: 70, yPct: 31, svgX: 350, svgY: 40 },
  { xPct: 90, yPct: 62, svgX: 450, svgY: 79 },
] as const;

function buildSmoothSegmentPath(
  a: { svgX: number; svgY: number },
  b: { svgX: number; svgY: number },
): string {
  const cx = (a.svgX + b.svgX) / 2;
  return `M ${a.svgX} ${a.svgY} C ${cx} ${a.svgY}, ${cx} ${b.svgY}, ${b.svgX} ${b.svgY}`;
}

function getSegmentMidpointArrow(
  a: { svgX: number; svgY: number },
  b: { svgX: number; svgY: number },
): { mx: number; my: number; angleDeg: number } {
  // Punto medio (t = 0.5) y tangente de la curva Bezier cúbica horizontal simétrica
  const mx = (a.svgX + b.svgX) / 2;
  const my = (a.svgY + b.svgY) / 2;
  const dx = 1.5 * (b.svgX - a.svgX);
  const dy = 1.5 * (b.svgY - a.svgY);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { mx, my, angleDeg };
}

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

const WeatherIcon: React.FC<{ weather: WeatherKind; className?: string }> = ({
  weather,
  className = 'h-3.5 w-3.5',
}) => {
  switch (weather) {
    case 'petals':
      return <Flower2 className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'snow':
      return <Snowflake className={className} />;
    case 'golden':
      return <Sparkles className={className} />;
    default:
      return <Sun className={className} />;
  }
};

export const WorldCitiesMapModal: React.FC<WorldCitiesMapModalProps> = ({
  snapshot,
  onTravelToCity,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const t = text.worldMap;
  const c = text.common;

  const initialIndex = Math.max(
    0,
    WORLD_CITIES.findIndex((city) => city.code === snapshot.currentCountryCode),
  );
  const [stageIdx, setStageIdx] = useState<number>(() =>
    Math.floor(initialIndex / STAGE_SIZE),
  );
  const [selectedCode, setSelectedCode] = useState<string>(
    () => snapshot.currentCountryCode,
  );

  const unseenSet = useMemo(
    () => new Set(snapshot.unseenUnlockedCountries),
    [snapshot.unseenUnlockedCountries],
  );

  const effectiveWorldLevel = Math.max(
    snapshot.level,
    snapshot.highestCityLevel ?? snapshot.level,
  );
  const unlockedSet = useMemo(
    () => new Set(snapshot.unlockedCountries),
    [snapshot.unlockedCountries],
  );
  const cityProgressSummary = snapshot.cityProgressSummary;

  const unlockedCities = useMemo(
    () => WORLD_CITIES.filter((c) => unlockedSet.has(c.code)),
    [unlockedSet],
  );
  const unlockedCast = useMemo(
    () => getUnlockedCastForLevel(effectiveWorldLevel),
    [effectiveWorldLevel],
  );
  const nextLocked = useMemo(
    () => getNextLockedCityForLevel(effectiveWorldLevel),
    [effectiveWorldLevel],
  );

  const stageCities = useMemo(() => {
    const start = stageIdx * STAGE_SIZE;
    return WORLD_CITIES.slice(start, start + STAGE_SIZE);
  }, [stageIdx]);

  const selectedCity = useMemo(
    () => getWorldCityByCode(selectedCode),
    [selectedCode],
  );
  const selectedCityEnv = useMemo(
    () => getCityEnvironmentProfile(selectedCity.code),
    [selectedCity.code],
  );
  const selectedCityMarket = useMemo(
    () => getCityMarketProfile(selectedCity.code),
    [selectedCity.code],
  );
  const conqueredSet = useMemo(
    () => new Set(snapshot.conqueredCountries.map((code) => code.toLowerCase())),
    [snapshot.conqueredCountries],
  );
  const selectedCityUnlocked =
    unlockedSet.has(selectedCity.code) ||
    isCityUnlockedAtLevel(selectedCity.code, effectiveWorldLevel);
  const selectedCityActive = selectedCity.code === snapshot.currentCountryCode;
  const selectedCityConquered = conqueredSet.has(selectedCity.code.toLowerCase());
  const selectedCityProgress = cityProgressSummary?.[selectedCity.code];
  const selectedLevelsRemaining = Math.max(
    0,
    selectedCity.requiredLevel - effectiveWorldLevel,
  );
  const selectedCast = useMemo(
    () => getCastForCity(selectedCity.code),
    [selectedCity.code],
  );

  const selectedCityName = lang === 'en' ? selectedCity.cityEn : selectedCity.cityEs;
  const selectedCountryName =
    lang === 'en' ? selectedCity.countryEn : selectedCity.countryEs;
  const selectedClimate =
    lang === 'en' ? selectedCity.climateEn : selectedCity.climateEs;
  const selectedArchitecture =
    lang === 'en'
      ? selectedCityEnv.architectureTagEn
      : selectedCityEnv.architectureTagEs;
  const selectedSpecialty =
    lang === 'en' ? selectedCity.specialtyEn : selectedCity.specialtyEs;
  const selectedRecipe = getProductText(
    getCountryRecipeId(selectedCity.code),
    lang,
  ).name;

  const handleSelectStage = (nextStage: number) => {
    setStageIdx(nextStage);
    const firstInStage = WORLD_CITIES[nextStage * STAGE_SIZE];
    if (firstInStage) {
      setSelectedCode(firstInStage.code);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/68 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#c87d2e]/65 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[740px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/50 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Globe className="h-4 w-4 shrink-0 text-[#4ae2cd]" />
              <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef] sm:text-lg">
                {t.title}
              </h2>
            </div>
            <p className="hidden truncate text-[11px] text-[#f6d9b3] sm:block [@media(max-height:540px)]:hidden">
              {t.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 text-[11px] font-semibold text-[#ffe8bf] sm:flex">
              <span className="font-mono-tabular">
                {t.citiesCount
                  .replace('{unlocked}', String(unlockedCities.length))
                  .replace('{total}', String(TOTAL_WORLD_COUNTRIES))}
              </span>
              <span aria-hidden="true" className="opacity-60">
                ·
              </span>
              <span className="font-mono-tabular">
                {t.castCount
                  .replace('{unlocked}', String(unlockedCast.length))
                  .replace('{total}', String(TOTAL_BAKERY_CAST))}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={c.close}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{c.close}</span>
            </button>
          </div>
        </div>

        {/* Selector de etapas de 5 ciudades */}
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#e5c290] bg-[#fff5e0] px-3 py-1.5">
          <div className="bakery-scroll flex items-center gap-1 overflow-x-auto">
            {Array.from({ length: TOTAL_STAGES }, (_, idx) => {
              const stageSlice = WORLD_CITIES.slice(
                idx * STAGE_SIZE,
                (idx + 1) * STAGE_SIZE,
              );
              const firstCity = stageSlice[0];
              const lastCity = stageSlice[stageSlice.length - 1];
              const stageUnlockedCount = stageSlice.filter(
                (city) =>
                  unlockedSet.has(city.code) ||
                  isCityUnlockedAtLevel(city.code, effectiveWorldLevel),
              ).length;
              const hasNewInStage = stageSlice.some((city) =>
                unseenSet.has(city.code),
              );
              const activeStage = stageIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectStage(idx)}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    activeStage
                      ? 'border-[#0f766e] bg-gradient-to-b from-[#1fb8a6] to-[#0d8276] text-white shadow-xs'
                      : stageUnlockedCount > 0
                        ? 'border-[#e4bd87] bg-[#fffcf5] text-[#5a2e16] hover:bg-[#ffefd4]'
                        : 'border-[#e6d1b3] bg-[#f7ecda] text-[#8a6549] hover:bg-[#efe0c8]'
                  }`}
                >
                  <span>{t.routeLabel.replace('{num}', String(idx + 1))}</span>
                  <span className="font-mono-tabular text-[10px] opacity-85">
                    ({firstCity.requiredLevel}–{lastCity.requiredLevel})
                  </span>
                  {hasNewInStage && (
                    <span className="ml-0.5 rounded bg-[#fbbf24] px-1 text-[9px] font-extrabold text-[#361c10]">
                      !
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="font-mono-tabular hidden shrink-0 text-[11px] font-extrabold text-[#6d28d9] sm:inline">
            {c.level} {snapshot.level}
          </span>
        </div>

        {/* Franja compacta de Bono de Cadena entre Ciudades */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#d5ede8] bg-[#f0fdfa] px-3 py-1 text-[10.5px] text-[#115e59]">
          <span className="font-extrabold">
            {lang === 'en'
              ? `Chain Bonus: +${snapshot.chainBonus.incomeBonusPct}% revenue · +${snapshot.chainBonus.prestigeBonusPct}% prestige`
              : `Bono de cadena: +${snapshot.chainBonus.incomeBonusPct}% ingresos · +${snapshot.chainBonus.prestigeBonusPct}% prestigio`}
          </span>
          <span className="truncate text-[10px] font-semibold text-[#0f766e]">
            {lang === 'en'
              ? snapshot.chainBonus.nextMilestoneEn
              : snapshot.chainBonus.nextMilestoneEs}
          </span>
        </div>

        {/* Franja de viaje rápido directo cuando ya hay varias ciudades desbloqueadas */}
        {unlockedCities.length > 1 && (
          <div className="flex shrink-0 items-center gap-1.5 border-b border-[#ead0a6] bg-[#fffaf0] px-3 py-1">
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[#0f766e]">
              <Compass className="h-3 w-3 shrink-0" />
              <span>{lang === 'en' ? 'Quick Travel' : 'Viaje rápido'}</span>
            </span>
            <div className="bakery-scroll flex items-center gap-1 overflow-x-auto">
              {unlockedCities.map((city) => {
                const isHere = city.code === snapshot.currentCountryCode;
                const label = lang === 'en' ? city.cityEn : city.cityEs;
                const branch = cityProgressSummary?.[city.code];
                return (
                  <button
                    key={city.code}
                    type="button"
                    onClick={() => {
                      if (!isHere) {
                        onTravelToCity(city.code);
                      } else {
                        setSelectedCode(city.code);
                      }
                    }}
                    className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold transition-colors ${
                      isHere
                        ? 'cursor-default border-[#0d9488] bg-[#d8f8f1] text-[#0b5e58]'
                        : 'cursor-pointer border-[#e0be8b] bg-white text-[#4a2010] hover:border-[#0d9488] hover:bg-[#ecfdf5]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: hexToCss(city.theme3D.roofMainHex) }}
                    />
                    <span>{label}</span>
                    {branch?.hasSavedProgress && (
                      <span className="font-mono-tabular text-[9.5px] opacity-80">
                        {lang === 'en' ? `Lv.${branch.level}` : `Nv.${branch.level}`}
                      </span>
                    )}
                    {isHere ? (
                      <Check className="h-3 w-3 text-[#0d9488]" />
                    ) : (
                      <Plane className="h-2.5 w-2.5 text-[#059669]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Cuerpo con scroll interno limpio: mapa SVG arriba + detalle ciudad/personajes */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5 sm:p-3">
          {/* Mapa visual cartográfico de ruta entre ciudades */}
          <div className="relative h-[138px] shrink-0 overflow-hidden rounded-xl border-2 border-[#0e4d64] bg-gradient-to-br from-[#0e4f68] via-[#156d89] to-[#0a3c52] shadow-inner sm:h-[156px]">
            {/* Siluetas geográficas cálidas + cuadrícula náutica + rutas de doble capa */}
            <svg
              viewBox="0 0 500 128"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {/* Líneas sutiles de mapa náutico */}
              <line x1="0" y1="32" x2="500" y2="32" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.18" />
              <line x1="0" y1="64" x2="500" y2="64" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.22" />
              <line x1="0" y1="96" x2="500" y2="96" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.18" />
              <line x1="125" y1="0" x2="125" y2="128" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.16" />
              <line x1="250" y1="0" x2="250" y2="128" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.18" />
              <line x1="375" y1="0" x2="375" y2="128" stroke="#7dd3fc" strokeWidth="0.6" opacity="0.16" />

              {/* Continentes dorados cálidos con borde definido */}
              <path
                d="M14 26C42 14 78 20 96 42C112 60 98 92 70 104C44 114 14 96 10 66Z"
                fill="#f6dfb0"
                stroke="#b9772c"
                strokeWidth="1.4"
                opacity="0.92"
              />
              <path
                d="M132 16C182 8 242 18 268 46C282 62 270 86 244 96C205 110 156 100 132 72C116 54 116 26 132 16Z"
                fill="#f6dfb0"
                stroke="#b9772c"
                strokeWidth="1.4"
                opacity="0.92"
              />
              <path
                d="M302 22C348 10 412 18 446 42C478 64 474 96 436 108C390 120 336 108 308 82C288 64 282 34 302 22Z"
                fill="#f6dfb0"
                stroke="#b9772c"
                strokeWidth="1.4"
                opacity="0.92"
              />

              {/* Conectores de doble capa con flechas direccionales en el punto medio */}
              {stageCities.slice(0, -1).map((city, i) => {
                const nextCity = stageCities[i + 1];
                const a = ROUTE_NODE_COORDS[i];
                const b = ROUTE_NODE_COORDS[i + 1];
                const d = buildSmoothSegmentPath(a, b);
                const segmentUnlocked =
                  unlockedSet.has(nextCity.code) ||
                  isCityUnlockedAtLevel(nextCity.code, effectiveWorldLevel);
                const { mx, my, angleDeg } = getSegmentMidpointArrow(a, b);
                return (
                  <g key={`${city.code}-${nextCity.code}`}>
                    {/* Borde oscuro base para contraste sobre tierra y mar */}
                    <path
                      d={d}
                      fill="none"
                      stroke="#082836"
                      strokeWidth={6.5}
                      strokeLinecap="round"
                      opacity={segmentUnlocked ? 0.92 : 0.72}
                    />
                    {/* Trazo principal */}
                    <path
                      d={d}
                      fill="none"
                      stroke={segmentUnlocked ? '#2dd4bf' : '#d97706'}
                      strokeWidth={segmentUnlocked ? 3.5 : 2.3}
                      strokeDasharray={segmentUnlocked ? undefined : '6 5'}
                      strokeLinecap="round"
                      opacity={segmentUnlocked ? 1 : 0.88}
                    />
                    {/* Pespunte luminoso central en tramos desbloqueados */}
                    {segmentUnlocked && (
                      <path
                        d={d}
                        fill="none"
                        stroke="#fef08a"
                        strokeWidth={1.3}
                        strokeDasharray="4 7"
                        strokeLinecap="round"
                        opacity={0.95}
                      />
                    )}
                    {/* Marcador direccional */}
                    <g transform={`translate(${mx} ${my}) rotate(${angleDeg})`}>
                      <circle
                        r="5.2"
                        fill={segmentUnlocked ? '#0f766e' : '#334155'}
                        stroke={segmentUnlocked ? '#fef08a' : '#fbbf24'}
                        strokeWidth="1.2"
                      />
                      <path
                        d="M -1.6 -2.2 L 2.2 0 L -1.6 2.2"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Rosa de los vientos en esquina superior izquierda */}
            <div className="pointer-events-none absolute top-1.5 left-2 flex items-center gap-1 rounded-md border border-[#38bdf8]/35 bg-[#082c3a]/85 px-1.5 py-0.5 text-[10px] font-bold text-[#e0f2fe]">
              <Compass className="h-3 w-3 text-[#4ae2cd]" />
              <span>{t.routeLabel.replace('{num}', String(stageIdx + 1))}</span>
            </div>

            {/* Leyenda compacta de estados en esquina inferior derecha */}
            <div className="pointer-events-none absolute right-2 bottom-1.5 hidden items-center gap-2 rounded-md border border-[#38bdf8]/30 bg-[#082c3a]/85 px-2 py-0.5 text-[9.5px] font-bold text-[#f8fafc] sm:flex">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-white bg-[#10b981]" />
                {t.legendActive}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-white bg-[#f59e0b]" />
                {t.legendUnlocked}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-[#cbd5e1] bg-[#334155]" />
                {t.legendLocked}
              </span>
            </div>

            {/* 5 nodos interactivos de alto contraste sobre la ruta */}
            {stageCities.map((city, i) => {
              const coord = ROUTE_NODE_COORDS[i];
              const isUnlocked =
                unlockedSet.has(city.code) ||
                isCityUnlockedAtLevel(city.code, effectiveWorldLevel);
              const isActive = city.code === snapshot.currentCountryCode;
              const isConquered = conqueredSet.has(city.code.toLowerCase());
              const isSelected = city.code === selectedCity.code;
              const isNew = unseenSet.has(city.code);
              const savedBranch = cityProgressSummary?.[city.code];
              const cityLabel = lang === 'en' ? city.cityEn : city.cityEs;

              return (
                <button
                  key={city.code}
                  type="button"
                  onClick={() => setSelectedCode(city.code)}
                  style={{
                    left: `${coord.xPct}%`,
                    top: `${coord.yPct}%`,
                  }}
                  className="group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center focus-visible:outline-none"
                >
                  <div className="relative flex items-center justify-center">
                    <span
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full border-2 text-white shadow-[0_4px_12px_rgba(8,32,46,0.5)] transition-transform duration-150 sm:h-11 sm:w-11 ${
                        isSelected
                          ? 'scale-110 ring-3 ring-[#fbbf24]'
                          : 'group-hover:scale-105'
                      } ${
                        isActive
                          ? 'border-[#fef08a] bg-gradient-to-b from-[#10b981] to-[#047857]'
                          : isUnlocked
                            ? 'border-[#fffbeb]'
                            : 'border-[#94a3b8] bg-[#1e293b] text-[#cbd5e1]'
                      }`}
                      style={
                        isUnlocked && !isActive
                          ? { backgroundColor: city.badgeColor }
                          : undefined
                      }
                    >
                      {isActive ? (
                        <Plane className="h-4 w-4 text-[#fef9c3]" />
                      ) : isConquered ? (
                        <Trophy className="h-4 w-4 text-[#fef08a]" />
                      ) : isUnlocked ? (
                        <Check className="h-4 w-4 stroke-[2.75]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#f59e0b]" />
                      )}

                      {isActive && (
                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded bg-[#fef08a] px-1 text-[8px] leading-tight font-extrabold uppercase text-[#064e3b] shadow-xs">
                          {t.activeTag}
                        </span>
                      )}

                      {!isActive && isNew && (
                        <span className="absolute -top-1.5 -right-2 rounded bg-[#fbbf24] px-1 text-[8px] leading-tight font-extrabold text-[#361c10] shadow-xs">
                          {t.newTag}
                        </span>
                      )}
                    </span>
                  </div>

                  <span
                    className={`mt-1 max-w-[78px] truncate rounded-md border px-1.5 py-0.25 text-center text-[10px] leading-tight font-extrabold shadow-xs sm:max-w-[96px] sm:text-[11px] ${
                      isSelected
                        ? 'border-[#fbbf24] bg-[#361c10] text-[#fff9ef]'
                        : isActive
                          ? 'border-[#34d399] bg-[#064e3b] text-[#ecfdf5]'
                          : isUnlocked
                            ? 'border-[#e5c290] bg-[#fffcf5] text-[#361c10]'
                            : 'border-[#64748b] bg-[#1e293b]/95 text-[#e2e8f0]'
                    }`}
                  >
                    {cityLabel}
                  </span>
                  <span
                    className={`font-mono-tabular mt-0.5 rounded px-1 text-[9px] font-extrabold ${
                      savedBranch?.hasSavedProgress
                        ? 'bg-[#dcfce7] text-[#065f46]'
                        : isUnlocked
                          ? 'bg-[#fffcf5]/95 text-[#0f766e]'
                          : 'bg-[#082c3a]/90 text-[#fbbf24]'
                    }`}
                  >
                    {savedBranch?.hasSavedProgress
                      ? `${text.topBar.lvShort}${savedBranch.level}`
                      : isUnlocked
                        ? lang === 'en'
                          ? 'Open'
                          : 'Abierta'
                        : `${text.topBar.lvShort}${city.requiredLevel}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tarjeta de detalle de la ciudad seleccionada + personajes conectados */}
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
            {/* Info principal de la ciudad */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ee5a4f]" />
                  <h3 className="truncate text-sm font-extrabold text-[#361c10] sm:text-base">
                    {selectedCityName}, {selectedCountryName}
                  </h3>
                  <span
                    className={`text-[11px] font-bold ${
                      selectedCityActive
                        ? 'text-[#0d9488]'
                        : selectedCityConquered
                          ? 'text-[#b45309]'
                          : selectedCityUnlocked
                            ? 'text-[#047857]'
                            : 'text-[#9a6338]'
                    }`}
                  >
                    ·{' '}
                    {selectedCityActive
                      ? t.statusActive
                      : selectedCityConquered
                        ? lang === 'en'
                          ? 'Conquered'
                          : 'Conquistada'
                        : selectedCityUnlocked
                          ? t.statusUnlocked
                          : t.statusLocked}
                  </span>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6b4228]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#361c10]">
                    <WeatherIcon
                      weather={selectedCity.theme3D.weather}
                      className="h-3 w-3 shrink-0 text-[#d97706]"
                    />
                    <span>{selectedClimate}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate font-medium text-[#5a351c]">
                    {selectedArchitecture}
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden truncate sm:inline">{selectedSpecialty}</span>
                </div>

                {/* Ritmo y gusto local de la clientela en esta ciudad */}
                <div className="mt-1 flex items-center gap-1 text-[10.5px] font-semibold text-[#7a4526]">
                  <Sparkles className="h-3 w-3 shrink-0 text-[#d97706]" />
                  <span className="truncate">
                    {lang === 'en'
                      ? selectedCityMarket.flavorSummaryEn
                      : selectedCityMarket.flavorSummaryEs}
                  </span>
                </div>

                {/* Progreso independiente guardado de esta sucursal */}
                {selectedCityProgress?.hasSavedProgress ? (
                  <div className="font-mono-tabular mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-bold text-[#065f46]">
                    <span>
                      {lang === 'en'
                        ? `Branch Lv.${selectedCityProgress.level}`
                        : `Sucursal Nv.${selectedCityProgress.level}`}
                    </span>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <span>
                      {selectedCityProgress.xp ?? 0} XP
                    </span>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <span>
                      ${Math.floor(selectedCityProgress.money).toLocaleString()}
                    </span>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <span>
                      {lang === 'en'
                        ? `${selectedCityProgress.staffCount ?? 0} staff`
                        : `${selectedCityProgress.staffCount ?? 0} empleados`}
                    </span>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <span>
                      {lang === 'en'
                        ? `${selectedCityProgress.zonesCount ?? 0} zones`
                        : `${selectedCityProgress.zonesCount ?? 0} zonas`}
                    </span>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <span>
                      {lang === 'en'
                        ? `${selectedCityProgress.placedCount ?? 0} fixtures`
                        : `${selectedCityProgress.placedCount ?? 0} muebles`}
                    </span>
                  </div>
                ) : selectedCityUnlocked ? (
                  <div className="mt-1 text-[10.5px] font-semibold text-[#0f766e]">
                    {lang === 'en'
                      ? 'Unlocked branch ready to open · Starts fresh with $250 without affecting your other cities.'
                      : 'Sucursal desbloqueada lista para abrir · Arranca con $250 sin alterar tus otras ciudades.'}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="font-mono-tabular text-[11px] font-extrabold text-[#6d28d9]">
                  {selectedCity.stepDelta === 0
                    ? t.stepStart
                    : t.stepDelta
                        .replace('{lv}', String(selectedCity.requiredLevel))
                        .replace('{delta}', String(selectedCity.stepDelta))}
                </span>
                <div className="flex items-center gap-1">
                  {[
                    selectedCity.theme3D.skyHex,
                    selectedCity.theme3D.plasterHex,
                    selectedCity.theme3D.roofMainHex,
                    selectedCity.theme3D.foliageHex,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="h-3 w-3 rounded-full border border-[#361c10]/20"
                      style={{ backgroundColor: hexToCss(hex) }}
                    />
                  ))}
                  <span className="ml-1 truncate text-[10px] font-semibold text-[#7a4526]">
                    {selectedRecipe}
                  </span>
                </div>
              </div>
            </div>

            {/* Personajes conectados a esta ciudad/etapa */}
            <div className="rounded-lg border border-[#e5c290]/80 bg-[#fffcf7] px-2.5 py-1.5">
              <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-[#8a5b3c]">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3 text-[#d97706]" />
                  <span>{t.castSectionTitle}</span>
                </span>
                <span className="font-mono-tabular text-[#6d28d9]">
                  {unlockedCast.length}/{TOTAL_BAKERY_CAST}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {selectedCast.map((char) => {
                  const charUnlocked = effectiveWorldLevel >= char.unlockLevel;
                  const charName = lang === 'en' ? char.nameEn : char.nameEs;
                  const charRole = lang === 'en' ? char.roleEn : char.roleEs;
                  return (
                    <div
                      key={char.id}
                      className={`flex items-center gap-2 rounded-lg border px-2 py-1 ${
                        charUnlocked
                          ? 'border-[#16be7e]/35 bg-[#ecfdf5]/70'
                          : 'border-[#e0c7a5] bg-[#f8efe2]/75 opacity-75'
                      }`}
                    >
                      <svg
                        viewBox="-20 -38 40 70"
                        className={`h-9 w-8 shrink-0 ${charUnlocked ? '' : 'grayscale'}`}
                        aria-hidden="true"
                      >
                        <NpcPortraitGraphic spec={char} showShadow={false} />
                      </svg>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-extrabold text-[#361c10]">
                          {charName}
                        </div>
                        <div className="truncate text-[10px] text-[#6b4228]">
                          {charRole}
                        </div>
                        <div
                          className={`font-mono-tabular text-[9px] font-bold ${
                            charUnlocked ? 'text-[#047857]' : 'text-[#9a6338]'
                          }`}
                        >
                          {charUnlocked
                            ? t.castArriving
                            : t.castLockedAt.replace('{lv}', String(char.unlockLevel))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Acción inferior de la ciudad seleccionada */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {selectedCityActive ? (
                <p className="text-[11px] font-semibold text-[#0d9488]">
                  {t.activeHint}
                </p>
              ) : selectedCityUnlocked ? (
                <>
                  <p className="min-w-0 flex-1 truncate text-[11px] text-[#6b4228]">
                    {selectedCityProgress?.hasSavedProgress
                      ? lang === 'en'
                        ? `Resumes your Lv.${selectedCityProgress.level} branch. Current city is saved before departing.`
                        : `Retoma tu sucursal Nv.${selectedCityProgress.level}. Tu ciudad actual se guarda antes de salir.`
                      : lang === 'en'
                        ? 'Saves your current city first and opens this branch cleanly.'
                        : 'Guarda tu ciudad actual antes de viajar y abre esta sucursal limpia.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onTravelToCity(selectedCity.code)}
                    className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                  >
                    <Plane className="h-3.5 w-3.5" />
                    <span>{t.travelBtn.replace('{city}', selectedCityName)}</span>
                  </button>
                </>
              ) : (
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#9a6338]">
                    {selectedLevelsRemaining === 1
                      ? t.lockedOne.replace('{lv}', String(selectedCity.requiredLevel))
                      : t.lockedNeed
                          .replace('{lv}', String(selectedCity.requiredLevel))
                          .replace('{rem}', String(selectedLevelsRemaining))}
                    {selectedCity.requiredLevel > 6
                      ? lang === 'en'
                        ? ' · Or conquer Level 6 to relocate here.'
                        : ' · O conquista Nivel 6 para mudarte aquí.'
                      : ''}
                  </span>
                  <div className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-[#ecd9bc] sm:w-32">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#f59e0b]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (effectiveWorldLevel / Math.max(1, selectedCity.requiredLevel)) * 100,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pie fijo con próximo hito */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-3.5 py-2 text-xs text-[#6b4228]">
          <span className="min-w-0 truncate text-[11px] font-semibold">
            {nextLocked
              ? (nextLocked.levelsRemaining === 1
                  ? t.nextUnlockOne
                  : t.nextUnlockBanner
                )
                  .replace('{city}', lang === 'en' ? nextLocked.city.cityEn : nextLocked.city.cityEs)
                  .replace('{lv}', String(nextLocked.city.requiredLevel))
                  .replace('{rem}', String(nextLocked.levelsRemaining))
              : t.allUnlockedBanner}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-3.5 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {t.backBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

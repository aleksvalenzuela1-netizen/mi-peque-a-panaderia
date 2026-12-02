/**
 * @file WorldTravelOverlay.tsx
 * @description Pantalla breve y animada de viaje mundial al ganar un Duelo Culinario:
 * celebra el país conquistado, muestra la ruta de vuelo hacia la nueva ciudad aleatoria
 * y presenta el clima y estilo visual local. Respeta max-h-[85vh] y cierre accesible.
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  CloudRain,
  Coins,
  Flower2,
  Globe,
  MapPin,
  Plane,
  Snowflake,
  Sparkles,
  Sun,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import {
  getWorldCityByCode,
  TOTAL_WORLD_COUNTRIES,
  WeatherKind,
} from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { getProductText } from '../i18n/translations';
import { CountryRecipeId, PRODUCTS_CATALOG } from '../types/bakery';

export interface WorldTravelSummary {
  fromCountryCode: string;
  toCountryCode: string;
  newLevel: number;
  rewardMoney: number;
  rewardTickets: number;
  conqueredCount: number;
  unlockedNames: string[];
  unlockedNamesEn: string[];
  unlockedRecipeId?: CountryRecipeId;
}

interface WorldTravelOverlayProps {
  travel: WorldTravelSummary;
  onContinue: () => void;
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

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export const WorldTravelOverlay: React.FC<WorldTravelOverlayProps> = ({
  travel,
  onContinue,
}) => {
  const { lang, text } = useLanguage();
  const t = text.travel;
  const fromCity = getWorldCityByCode(travel.fromCountryCode);
  const toCity = getWorldCityByCode(travel.toCountryCode);

  const fromName = lang === 'en' ? fromCity.cityEn : fromCity.cityEs;
  const fromCountry = lang === 'en' ? fromCity.countryEn : fromCity.countryEs;
  const toName = lang === 'en' ? toCity.cityEn : toCity.cityEs;
  const toCountry = lang === 'en' ? toCity.countryEn : toCity.countryEs;
  const climate = lang === 'en' ? toCity.climateEn : toCity.climateEs;
  const specialty = lang === 'en' ? toCity.specialtyEn : toCity.specialtyEs;
  const unlockedList = lang === 'en' ? travel.unlockedNamesEn : travel.unlockedNames;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/75 p-3 sm:p-4"
      onClick={onContinue}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <Globe className="h-4 w-4 shrink-0 text-[#4ae2cd]" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#ffd54f]">
                {t.kicker
                  .replace('{lv}', String(travel.newLevel))
                  .replace('{count}', String(travel.conqueredCount))
                  .replace('{total}', String(TOTAL_WORLD_COUNTRIES))}
              </div>
              <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef] sm:text-lg">
                {t.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={text.common.close}
          >
            <X className="h-3.5 w-3.5" />
            <span>{text.common.close}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-4">
          {/* Ruta animada de vuelo */}
          <div
            className="relative overflow-hidden rounded-2xl border border-[#e3be8a] p-3.5"
            style={{
              background: `linear-gradient(135deg, ${hexToCss(toCity.theme3D.skyHex)} 0%, #fffcf5 68%, ${hexToCss(toCity.theme3D.neighborWalls[0])} 100%)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              {/* Origen conquistado */}
              <div className="min-w-0 flex-1 rounded-xl border border-[#16be7e]/35 bg-[#fffdf8]/92 px-2.5 py-2 text-left">
                <div className="flex items-center gap-1 text-[10px] font-bold text-[#047857]">
                  <Trophy className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t.conqueredLabel}</span>
                </div>
                <div className="mt-0.5 truncate text-xs font-bold text-[#361c10] sm:text-sm">
                  {fromName}
                </div>
                <div className="truncate text-[11px] text-[#6b4228]">{fromCountry}</div>
              </div>

              {/* Avión animado sobre la ruta */}
              <div className="relative flex w-20 shrink-0 flex-col items-center justify-center sm:w-28">
                <div className="h-px w-full border-t-2 border-dashed border-[#0d9488]/60" />
                <motion.div
                  initial={{ x: -30, y: 4, rotate: -8 }}
                  animate={{ x: 26, y: -4, rotate: 6 }}
                  transition={{
                    duration: 1.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-md"
                >
                  <Plane className="h-3.5 w-3.5" />
                </motion.div>
              </div>

              {/* Nuevo destino */}
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.35 }}
                className="min-w-0 flex-1 rounded-xl border-2 border-[#f59e0b]/75 bg-[#fffdf8]/95 px-2.5 py-2 text-right shadow-xs"
              >
                <div className="flex items-center justify-end gap-1 text-[10px] font-bold text-[#ee5a4f]">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t.newDestination}</span>
                </div>
                <div className="mt-0.5 truncate text-xs font-bold text-[#361c10] sm:text-sm">
                  {toName}
                </div>
                <div className="truncate text-[11px] font-bold text-[#0d9488]">
                  {toCountry}
                </div>
              </motion.div>
            </div>

            {/* Clima, especialidad y muestra de paleta arquitectónica */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3be8a] bg-[#fffcf5]/95 px-3 py-2 text-xs">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-bold text-[#361c10]">
                  <WeatherIcon
                    weather={toCity.theme3D.weather}
                    className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]"
                  />
                  <span>{climate}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#6b4228]">{specialty}</p>
              </div>

              <div
                className="flex shrink-0 items-center gap-1"
                title={t.localPalette}
              >
                {[
                  toCity.theme3D.plasterHex,
                  toCity.theme3D.brickHex,
                  toCity.theme3D.roofMainHex,
                  toCity.theme3D.foliageHex,
                ].map((hex, i) => (
                  <span
                    key={i}
                    className="h-4 w-4 rounded-full border border-[#361c10]/20 shadow-2xs"
                    style={{ backgroundColor: hexToCss(hex) }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Resumen de premios */}
          <div className="mt-3 rounded-xl border border-[#e3be8a] bg-[#fffaf1] px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
              <span className="font-mono-tabular flex items-center gap-1 text-[#047857]">
                <Coins className="h-3.5 w-3.5 text-[#059669]" />
                +€{travel.rewardMoney}
              </span>
              {travel.rewardTickets > 0 && (
                <span className="font-mono-tabular flex items-center gap-1 text-[#b45309]">
                  <Ticket className="h-3.5 w-3.5 text-[#d97706]" />
                  +{travel.rewardTickets} {text.common.goldenTickets}
                </span>
              )}
              <span className="font-extrabold text-[#7c3aed]">
                {text.common.level} {travel.newLevel}
              </span>
            </div>

            {travel.unlockedRecipeId && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff5cc] to-[#ffe699] px-2.5 py-1.5 text-[11px]">
                <span className="min-w-0 truncate font-bold text-[#854000]">
                  {t.recipeUnlocked}{' '}
                  <span className="text-[#361c10]">
                    {getProductText(travel.unlockedRecipeId, lang).name}
                  </span>
                </span>
                <span className="font-mono-tabular shrink-0 font-extrabold text-[#047857]">
                  €{PRODUCTS_CATALOG[travel.unlockedRecipeId].fairPrice.toFixed(2)} · {t.highMargin}
                </span>
              </div>
            )}

            {unlockedList.length > 0 && (
              <p className="mt-1.5 border-t border-[#e5c290] pt-1.5 text-[11px] text-[#6b4228]">
                <strong>{text.challenge.newContent}</strong> {unlockedList.join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Pie fijo */}
        <div className="flex shrink-0 items-center justify-end border-t border-[#e5c290] bg-[#fff4de] px-4 py-2.5">
          <button
            type="button"
            onClick={onContinue}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-2 text-xs font-bold text-white shadow-md transition-colors hover:from-[#1ad18c] hover:to-[#058c65] sm:w-auto sm:text-sm"
          >
            <MapPin className="h-4 w-4" />
            <span>{t.openBakeryBtn.replace('{city}', toName)}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

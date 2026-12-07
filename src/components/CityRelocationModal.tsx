/**
 * @file CityRelocationModal.tsx
 * @description Modal compacto de mudanza opcional ("Nueva Sucursal / Mudarse de Ciudad")
 * tras completar el Duelo Final de Nivel 6. Permite elegir una nueva ciudad del mundo,
 * muestra qué se reinicia y qué se conserva permanentemente (trofeos, álbum VIP/críticos,
 * Billetes Dorados y bono de prestigio +15% en propinas y XP por ciudad conquistada).
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Plane,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  getCityEnvironmentProfile,
  getRelocationCandidateCities,
  getWorldCityByCode,
  WorldCityEntry,
} from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot } from '../types/bakery';

interface CityRelocationModalProps {
  snapshot: BakerySnapshot;
  onConfirmRelocate: (countryCode: string) => void;
  onClose: () => void;
}

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export const CityRelocationModal: React.FC<CityRelocationModalProps> = ({
  snapshot,
  onConfirmRelocate,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const currentCity = useMemo(
    () => getWorldCityByCode(snapshot.currentCountryCode),
    [snapshot.currentCountryCode],
  );
  const candidates = useMemo(
    () =>
      getRelocationCandidateCities(
        snapshot.currentCountryCode,
        snapshot.conqueredCountries,
      ),
    [snapshot.currentCountryCode, snapshot.conqueredCountries],
  );
  const conqueredSet = useMemo(
    () => new Set(snapshot.conqueredCountries),
    [snapshot.conqueredCountries],
  );

  const [selectedCode, setSelectedCode] = useState<string>(
    () => candidates[0]?.code ?? 'fr',
  );

  const selectedCity: WorldCityEntry =
    candidates.find((c) => c.code === selectedCode) ?? candidates[0] ?? currentCity;
  const selectedCityEnv = useMemo(
    () => getCityEnvironmentProfile(selectedCity.code),
    [selectedCity.code],
  );
  const selectedSavedProgress = snapshot.cityProgressSummary?.[selectedCity.code];
  const hasSavedDestination = Boolean(selectedSavedProgress?.hasSavedProgress);

  const nextThiefTier = snapshot.conqueredCountries.length + 1;
  const cityName = isEn ? selectedCity.cityEn : selectedCity.cityEs;
  const countryName = isEn ? selectedCity.countryEn : selectedCity.countryEs;
  const specialtyName = isEn ? selectedCity.specialtyEn : selectedCity.specialtyEs;
  const architectureTag = isEn
    ? selectedCityEnv.architectureTagEn
    : selectedCityEnv.architectureTagEs;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241108]/72 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/60 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[640px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado compacto */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#0f766e] px-3.5 py-2 text-[#fffdf8]">
          <div className="flex min-w-0 items-center gap-2">
            <Plane className="h-4 w-4 shrink-0 text-[#fde047]" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#fef08a]">
                {isEn
                  ? `${currentCity.cityEn} CONQUERED · OPTIONAL EXPANSION`
                  : `${currentCity.cityEs} CONQUISTADA · EXPANSIÓN OPCIONAL`}
              </div>
              <h2 className="font-display truncate text-sm font-bold leading-tight sm:text-base">
                {isEn ? 'Open a New City Branch' : 'Mudarse a Nueva Ciudad'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/30 bg-white/15 px-2 py-1 text-[11px] font-bold text-white transition-colors hover:bg-white/25"
            aria-label={isEn ? 'Close' : 'Cerrar'}
          >
            <X className="h-3.5 w-3.5" />
            <span>{isEn ? 'Close' : 'Cerrar'}</span>
          </button>
        </div>

        {/* Cuerpo compacto con scroll interno limpio */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5 sm:p-3">
          {/* Selector horizontal de ciudades destino */}
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#5a2813]">
              <span>
                {isEn ? 'Choose your next city:' : 'Elige tu próxima ciudad:'}
              </span>
              <span className="text-[10px] font-bold text-[#0f766e]">
                {isEn
                  ? `${snapshot.conqueredCountries.length} conquered`
                  : `${snapshot.conqueredCountries.length} conquistadas`}
              </span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {candidates.slice(0, 10).map((city) => {
                const isSelected = city.code === selectedCity.code;
                const isConquered = conqueredSet.has(city.code);
                const savedBranch = snapshot.cityProgressSummary?.[city.code];
                return (
                  <button
                    key={city.code}
                    type="button"
                    onClick={() => setSelectedCode(city.code)}
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#0d9488] bg-[#e6fcf8] ring-2 ring-[#0d9488]/35'
                        : 'border-[#e3be8a] bg-[#fffaf1] hover:bg-[#fff3dc]'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                      style={{
                        background: `linear-gradient(135deg, ${hexToCss(city.theme3D.skyHex)} 0%, ${hexToCss(city.theme3D.plasterHex)} 55%, ${hexToCss(city.theme3D.roofMainHex)} 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#361c10]">
                        <span>{isEn ? city.cityEn : city.cityEs}</span>
                        {isConquered && (
                          <Check className="h-3 w-3 text-[#059669]" />
                        )}
                      </div>
                      <div className="text-[9.5px] font-semibold text-[#7a4b2a]">
                        {savedBranch?.hasSavedProgress
                          ? isEn
                            ? `Lv.${savedBranch.level} saved`
                            : `Nv.${savedBranch.level} guardada`
                          : isEn
                            ? city.countryEn
                            : city.countryEs}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Vista previa de la ciudad seleccionada */}
          <div className="rounded-xl border border-[#0d9488]/35 bg-gradient-to-br from-[#f0fdfa] via-[#fffdf6] to-[#fef3c7] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-[#0f766e]">
                  {isEn ? 'NEW DESTINATION BACKDROP & MENU' : 'NUEVO ESCENARIO Y MENÚ EXCLUSIVO'}
                </div>
                <h3 className="font-display text-sm font-extrabold text-[#361c10] sm:text-base">
                  {cityName}, {countryName}
                </h3>
                <p className="text-[10.5px] font-semibold text-[#5a351c]">
                  {isEn ? selectedCity.climateEn : selectedCity.climateEs} · {architectureTag}
                </p>
              </div>

              <div className="flex items-center gap-1">
                {[
                  selectedCity.theme3D.skyHex,
                  selectedCity.theme3D.plasterHex,
                  selectedCity.theme3D.brickHex,
                  selectedCity.theme3D.roofMainHex,
                ].map((hex, i) => (
                  <span
                    key={`${selectedCity.code}_sw_${i}`}
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: hexToCss(hex) }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10.5px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#d97706]/35 bg-[#fff8dc] px-2 py-0.5 text-[#92400e]">
                <Sparkles className="h-3 w-3 text-[#d97706]" />
                {isEn ? `Exclusive recipe: ${specialtyName}` : `Receta exclusiva: ${specialtyName}`}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#dc2626]/30 bg-[#fee2e2] px-2 py-0.5 text-[#991b1b]">
                <ShieldAlert className="h-3 w-3 text-[#dc2626]" />
                {isEn
                  ? `Faster night thieves (Tier ${nextThiefTier})`
                  : `Ladrones nocturnos más astutos (Nivel ${nextThiefTier})`}
              </span>
            </div>
          </div>

          {/* Qué se conserva vs Qué se reinicia */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#16be7e]/45 bg-[#ecfdf5] p-2">
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#047857]">
                <Trophy className="h-3.5 w-3.5" />
                <span>{isEn ? 'Kept Permanently' : 'Conservas para Siempre'}</span>
              </div>
              <ul className="mt-1 space-y-0.5 text-[10.5px] font-semibold text-[#065f46]">
                <li>
                  •{' '}
                  {isEn
                    ? `Permanent Prestige Bonus: +${snapshot.prestigeBonusPct}% tips & XP`
                    : `Bono de Prestigio permanente: +${snapshot.prestigeBonusPct}% propinas y XP`}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? `Conquered City Trophies (${snapshot.conqueredCountries.length}) & VIP/Critic Album`
                    : `Trofeos de Ciudades (${snapshot.conqueredCountries.length}) y Álbum VIP/Críticos`}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? `Golden Tickets (${snapshot.goldenTickets}), Achievements & Rewards`
                    : `Billetes Dorados (${snapshot.goldenTickets}), Logros y Recompensas`}
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2">
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#7a4b2a]">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {hasSavedDestination
                    ? isEn
                      ? 'Saved Branch Progress'
                      : 'Progreso Guardado de Sucursal'
                    : isEn
                      ? 'Fresh Branch Start'
                      : 'Inicio Limpio de Sucursal'}
                </span>
              </div>
              <ul className="mt-1 space-y-0.5 text-[10.5px] font-semibold text-[#6b4228]">
                {hasSavedDestination && selectedSavedProgress ? (
                  <>
                    <li className="flex items-center gap-1">
                      <Coins className="h-3 w-3 shrink-0 text-[#059669]" />
                      <span>
                        {isEn
                          ? `Resumes Level ${selectedSavedProgress.level} · $${Math.floor(selectedSavedProgress.money).toLocaleString()}`
                          : `Retoma Nivel ${selectedSavedProgress.level} · $${Math.floor(selectedSavedProgress.money).toLocaleString()}`}
                      </span>
                    </li>
                    <li className="flex items-center gap-1">
                      <Award className="h-3 w-3 shrink-0 text-[#d97706]" />
                      <span>
                        {isEn
                          ? `Keeps ${selectedSavedProgress.staffCount ?? 0} staff, ${selectedSavedProgress.zonesCount ?? 0} zones & ${selectedSavedProgress.placedCount ?? 0} fixtures`
                          : `Conserva ${selectedSavedProgress.staffCount ?? 0} empleados, ${selectedSavedProgress.zonesCount ?? 0} zonas y ${selectedSavedProgress.placedCount ?? 0} muebles`}
                      </span>
                    </li>
                    <li>
                      •{' '}
                      {isEn
                        ? `${currentCity.cityEn} stays saved right where you left it!`
                        : `¡${currentCity.cityEs} queda guardada exactamente como la dejaste!`}
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-center gap-1">
                      <Coins className="h-3 w-3 shrink-0 text-[#059669]" />
                      <span>
                        {isEn ? 'Starter capital: $250 · Level 1' : 'Capital inicial: $250 · Nivel 1'}
                      </span>
                    </li>
                    <li className="flex items-center gap-1">
                      <Award className="h-3 w-3 shrink-0 text-[#d97706]" />
                      <span>
                        {isEn
                          ? 'Fresh layout, upgrades & staff for this new city'
                          : 'Piso limpio, mejoras y personal propios de esta ciudad'}
                      </span>
                    </li>
                    <li>
                      •{' '}
                      {isEn
                        ? `${currentCity.cityEn} stays saved so you can return anytime!`
                        : `¡${currentCity.cityEs} conserva su progreso para volver cuando quieras!`}
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Pie fijo con acciones */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-3.5 py-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-1.5 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
          >
            {isEn ? 'Stay Here' : 'Quedarme Aquí'}
          </button>

          <button
            type="button"
            onClick={() => onConfirmRelocate(selectedCity.code)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm transition-transform hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.98] sm:flex-initial sm:text-sm"
          >
            <Plane className="h-3.5 w-3.5" />
            <span>
              {isEn ? `Relocate to ${cityName}` : `Mudarse a ${cityName}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * @file StudioV11Modal.tsx
 * @description Modal compacto de Expansión v1.1 ("Estudio v1.1") que agrupa de forma limpia:
 * - 4 Skins visuales 3D con cambio en vivo y persistencia
 * - Clima dinámico (Soleado, Lluvia +25% propinas, Festival Callejero +45% clientes)
 * - Libro de 5 Recetas Secretas con multiplicador permanente
 * - Prestigio "Migas de Oro" (+15% ganancias/XP permanente)
 * - Ranking / Leaderboard conectado a CrazyGames SDK v3 con respaldo localStorage
 * Sin backdrop-filter sobre WebGL y sin enlaces externos.
 */

import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  CloudRain,
  Crown,
  Layers,
  Lock,
  Palette,
  RefreshCw,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import {
  ArtisanOvenIcon,
  CityGlobeIcon,
  FestivalBuntingIcon,
  GoldenCrumbIcon,
  GoldenTicketIcon,
} from './BakeryIcons';
import {
  BAKERY_SKINS_CATALOG,
  BakerySkinId,
  DYNAMIC_WEATHER_CONFIG,
  DynamicWeatherId,
  GOLDEN_CRUMB_BONUS_PCT_PER_UNIT,
  PRESTIGE_MIN_LEVEL,
  PRESTIGE_MIN_REVENUE,
  SECRET_RECIPES_CATALOG,
} from '../data/expansionV11';
import { useLanguage } from '../i18n/LanguageContext';
import { LeaderboardMetricId, leaderboardService } from '../services/leaderboardService';
import { BakerySnapshot, ProductId, PRODUCTS_CATALOG } from '../types/bakery';
import { formatCompactCurrency, formatCompactNumber } from '../utils/inventorySafe';

export type StudioV11Tab = 'skins' | 'weather' | 'secrets' | 'prestige' | 'ranking';

interface StudioV11ModalProps {
  open: boolean;
  snapshot: BakerySnapshot;
  initialTab?: StudioV11Tab;
  onClose: () => void;
  onSelectOrBuySkin: (skinId: BakerySkinId) => void;
  onChangeWeather: (weatherId: DynamicWeatherId) => void;
  onPerformPrestige: () => void;
  onSyncLeaderboard: () => void;
  onFulfillExportOrder?: () => void;
}

export const StudioV11Modal: React.FC<StudioV11ModalProps> = ({
  open,
  snapshot,
  initialTab = 'skins',
  onClose,
  onSelectOrBuySkin,
  onChangeWeather,
  onPerformPrestige,
  onSyncLeaderboard,
  onFulfillExportOrder,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<StudioV11Tab>(initialTab);
  const [rankingMetric, setRankingMetric] = useState<LeaderboardMetricId>('total_coins');
  const [confirmPrestige, setConfirmPrestige] = useState(false);
  const [syncPulse, setSyncPulse] = useState(false);

  const weatherCfg = DYNAMIC_WEATHER_CONFIG[snapshot.weatherId];
  const unlockedSkinsSet = useMemo(() => new Set(snapshot.unlockedSkins), [snapshot.unlockedSkins]);
  const unlockedSecretsSet = useMemo(
    () => new Set(snapshot.unlockedSecretRecipes),
    [snapshot.unlockedSecretRecipes],
  );

  const liveMetricScore = useMemo(() => {
    if (rankingMetric === 'total_coins') {
      return Math.floor(
        Math.max(snapshot.lifetimeRevenueAllCycles, snapshot.economy.totalRevenue) + snapshot.money,
      );
    }
    if (rankingMetric === 'nights_survived') {
      return snapshot.nightsSurvived;
    }
    return snapshot.perfectBakesCount;
  }, [
    rankingMetric,
    snapshot.lifetimeRevenueAllCycles,
    snapshot.economy.totalRevenue,
    snapshot.money,
    snapshot.nightsSurvived,
    snapshot.perfectBakesCount,
  ]);

  const board = useMemo(
    () => leaderboardService.getBoardEntries(rankingMetric, snapshot.bakeryName, liveMetricScore),
    [rankingMetric, snapshot.bakeryName, liveMetricScore, syncPulse],
  );
  const records = leaderboardService.getRecords();
  const isCgSdk = leaderboardService.isCrazyGamesActive();

  if (!open) return null;

  const secretProgressFor = (id: string): { cur: number; target: number } => {
    const lifetimeRev = Math.max(snapshot.lifetimeRevenueAllCycles, snapshot.economy.totalRevenue);
    switch (id) {
      case 'masa_madre_ancestral':
        return { cur: snapshot.economy.batchesBaked, target: 15 };
      case 'glaseado_lluvia_miel':
        return { cur: snapshot.economy.customersServed, target: 35 };
      case 'brioche_oro_horno':
        return { cur: snapshot.perfectBakesCount, target: 3 };
      case 'tarta_festival_nocturno':
        return { cur: snapshot.nightsSurvived, target: 3 };
      case 'corona_migas_oro':
      default:
        return {
          cur: snapshot.prestigeResetCount >= 1 || snapshot.goldenCrumbs >= 1 ? 3500 : Math.floor(lifetimeRev),
          target: 3500,
        };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231209]/65 p-2"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Miga Mia Studio v1.1' : 'Estudio v1.1 · Miga Mía'}
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#e69f42]/80 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[760px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/60 bg-gradient-to-r from-[#5a2813] via-[#753519] to-[#5a2813] px-3 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#ffd24c] text-[#4a1e07] shadow-xs">
              <Palette strokeWidth={2} className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-extrabold tracking-tight">
                {isEn ? 'Artisan Studio v1.1' : 'Estudio Artesanal v1.1'}
              </h2>
              <p className="truncate text-[10px] text-[#fde6c4]">
                {isEn
                  ? '3D Skins · Dynamic Weather · Secret Recipes · Golden Crumbs · Ranking'
                  : 'Skins 3D · Clima Dinámico · Recetas Secretas · Migas de Oro · Ranking'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-[#fde6c4] transition-colors hover:bg-white/15 hover:text-white"
            aria-label={isEn ? 'Close' : 'Cerrar'}
          >
            <X strokeWidth={2} className="h-4 w-4" />
          </button>
        </div>

        {/* Pestañas desplazables sin recorte */}
        <div className="bakery-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#ecd1a8] bg-[#fff4df] px-2.5 py-1.5">
          {(
            [
              { id: 'skins', icon: Layers, labelEs: 'Skins 3D', labelEn: '3D Skins' },
              { id: 'weather', icon: CloudRain, labelEs: 'Clima', labelEn: 'Weather' },
              {
                id: 'secrets',
                icon: BookMarked,
                labelEs: `Secretas (${snapshot.unlockedSecretRecipes.length}/5)`,
                labelEn: `Secrets (${snapshot.unlockedSecretRecipes.length}/5)`,
              },
              {
                id: 'prestige',
                icon: GoldenCrumbIcon,
                labelEs: `Migas (${snapshot.goldenCrumbs})`,
                labelEn: `Crumbs (${snapshot.goldenCrumbs})`,
              },
              { id: 'ranking', icon: Trophy, labelEs: 'Ranking', labelEn: 'Ranking' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setConfirmPrestige(false);
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-b from-[#ff7a64] to-[#dc3d36] text-white shadow-xs'
                    : 'bg-[#fffcf5] text-[#6d391c] ring-1 ring-[#e6bd82]/60 hover:bg-[#ffedd0]'
                }`}
              >
                <Icon strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? item.labelEn : item.labelEs}</span>
              </button>
            );
          })}
        </div>

        {/* Contenido interno con scroll limpio */}
        <div className="bakery-scroll flex-1 overflow-y-auto p-3">
          {/* TAB 1: SKINS 3D */}
          {tab === 'skins' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BAKERY_SKINS_CATALOG.map((skin) => {
                const owned = unlockedSkinsSet.has(skin.id);
                const active = snapshot.activeSkinId === skin.id;
                const affordable = snapshot.money >= skin.cost;
                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 transition-colors ${
                      active
                        ? 'border-[#0d9488] bg-[#e6fbf7] ring-1 ring-[#14b8a6]/50'
                        : 'border-[#e6c494] bg-[#fffaf0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#361c10]">
                          {isEn ? skin.nameEn : skin.nameEs}
                        </span>
                        <div className="flex items-center gap-1">
                          {skin.previewSwatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#6c3f21]">
                        {isEn ? skin.descEn : skin.descEs}
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-[#7c4620]">
                        {owned
                          ? active
                            ? isEn
                              ? 'Active in 3D'
                              : 'Activa en 3D'
                            : isEn
                              ? 'Unlocked'
                              : 'Desbloqueada'
                          : formatCompactCurrency(skin.cost)}
                      </span>
                      <button
                        type="button"
                        disabled={active || (!owned && !affordable)}
                        onClick={() => onSelectOrBuySkin(skin.id)}
                        className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                          active
                            ? 'bg-[#0d9488] text-white'
                            : owned
                              ? 'bg-[#ffd24c] text-[#451d08] hover:bg-[#ffdc69]'
                              : 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ad18c] hover:to-[#059669]'
                        }`}
                      >
                        {active ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{isEn ? 'Equipped' : 'Equipada'}</span>
                          </>
                        ) : owned ? (
                          <span>{isEn ? 'Apply' : 'Aplicar'}</span>
                        ) : (
                          <span>
                            {isEn ? 'Unlock' : 'Desbloquear'} ({formatCompactCurrency(skin.cost)})
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: CLIMA DINÁMICO */}
          {tab === 'weather' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6be82] bg-[#fff5de] p-2.5">
                <div className="flex items-center gap-2">
                  {snapshot.weatherId === 'rain' ? (
                    <CloudRain strokeWidth={2} className="h-5 w-5 text-[#2563eb]" />
                  ) : snapshot.weatherId === 'festival' ? (
                    <FestivalBuntingIcon strokeWidth={2} className="h-5 w-5 text-[#d97706]" />
                  ) : (
                    <Sun strokeWidth={2} className="h-5 w-5 text-[#ea580c]" />
                  )}
                  <div>
                    <p className="text-xs font-extrabold text-[#361c10]">
                      {isEn ? 'Active Weather: ' : 'Clima actual: '}
                      {isEn ? weatherCfg.nameEn : weatherCfg.nameEs}
                    </p>
                    <p className="text-[11px] text-[#6d3d1f]">
                      {isEn ? weatherCfg.effectEn : weatherCfg.effectEs}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-[#3a1d10] px-2 py-0.5 text-[11px] font-bold text-[#ffd24c]">
                  {snapshot.weatherRemainingSeconds}s
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(['sunny', 'rain', 'festival'] as DynamicWeatherId[]).map((wid) => {
                  const cfg = DYNAMIC_WEATHER_CONFIG[wid];
                  const isCurrent = snapshot.weatherId === wid;
                  return (
                    <div
                      key={wid}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 ${
                        isCurrent
                          ? 'border-[#0d9488] bg-[#e6fbf7]'
                          : 'border-[#e6c494] bg-[#fffaf0]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
                          {wid === 'rain' ? (
                            <CloudRain strokeWidth={2} className="h-4 w-4 text-[#2563eb]" />
                          ) : wid === 'festival' ? (
                            <FestivalBuntingIcon strokeWidth={2} className="h-4 w-4 text-[#d97706]" />
                          ) : (
                            <Sun strokeWidth={2} className="h-4 w-4 text-[#ea580c]" />
                          )}
                          <span>{isEn ? cfg.nameEn : cfg.nameEs}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#6c3f21]">
                          {isEn ? cfg.effectEn : cfg.effectEs}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => onChangeWeather(wid)}
                        className="mt-2 w-full cursor-pointer rounded-lg bg-[#ffd24c] px-2 py-1 text-[11px] font-extrabold text-[#451d08] transition-colors hover:bg-[#ffdc69] disabled:cursor-not-allowed disabled:bg-[#0d9488] disabled:text-white"
                      >
                        {isCurrent
                          ? isEn
                            ? 'Active Now'
                            : 'En curso'
                          : isEn
                            ? 'Activate Weather'
                            : 'Activar clima'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#f59e0b]/45 bg-[#fffbeb] p-2 text-[11px] text-[#78350f]">
                <strong className="inline-flex items-center gap-1">
                  <ArtisanOvenIcon strokeWidth={2} className="h-3.5 w-3.5 text-[#ea580c]" />
                  {isEn ? 'Perfect Bake QTE:' : 'Horneo Perfecto (QTE opcional):'}
                </strong>{' '}
                {isEn
                  ? `Completed: ${snapshot.perfectBakesCount}. Tap the golden flash over an oven when a batch finishes for bonus coins, XP, and +1 bread (when display has room).`
                  : `Logrados: ${snapshot.perfectBakesCount}. Toca el destello dorado sobre el horno al terminar un lote para ganar monedas extra, XP y +1 pan (si hay espacio en vitrina).`}
              </div>
            </div>
          )}

          {/* TAB 3: RECETAS SECRETAS */}
          {tab === 'secrets' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl border border-[#eab308]/55 bg-[#fff9db] px-3 py-2">
                <span className="text-xs font-extrabold text-[#78350f]">
                  {isEn ? 'Total Permanent Recipe Bonus' : 'Multiplicador permanente de recetas'}
                </span>
                <span className="font-mono-tabular rounded-lg bg-[#d97706] px-2 py-0.5 text-xs font-extrabold text-white">
                  +{snapshot.secretRecipeBonusPct}% $
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SECRET_RECIPES_CATALOG.map((rec) => {
                  const unlocked = unlockedSecretsSet.has(rec.id);
                  const prog = secretProgressFor(rec.id);
                  const pct = Math.min(100, Math.round((prog.cur / Math.max(1, prog.target)) * 100));
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-xl border p-2.5 ${
                        unlocked
                          ? 'border-[#16a34a]/55 bg-[#ecfdf5]'
                          : 'border-[#e6c494] bg-[#fffaf0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#361c10]">
                          {isEn ? rec.nameEn : rec.nameEs}
                        </span>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                            unlocked
                              ? 'bg-[#059669] text-white'
                              : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {unlocked ? <Check className="h-3 w-3" /> : <Lock className="h-2.5 w-2.5" />}
                          +{rec.revenueBonusPct}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#6d3d1f]">
                        {isEn ? rec.conditionEn : rec.conditionEs}
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd4b0]">
                        <div
                          className={`h-full rounded-full ${
                            unlocked ? 'bg-[#059669]' : 'bg-[#f59e0b]'
                          }`}
                          style={{ width: `${unlocked ? 100 : pct}%` }}
                        />
                      </div>
                      <p className="font-mono-tabular mt-1 text-right text-[10px] font-bold text-[#7c4620]">
                        {unlocked
                          ? isEn
                            ? 'Unlocked!'
                            : '¡Desbloqueada!'
                          : `${formatCompactNumber(Math.min(prog.cur, prog.target))} / ${formatCompactNumber(prog.target)}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: PRESTIGIO MIGAS DE ORO */}
          {tab === 'prestige' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-[#f59e0b]/55 bg-[#fff8dc] p-2.5 text-center">
                  <p className="text-[10.5px] font-bold text-[#92400e]">
                    {isEn ? 'Golden Crumbs' : 'Migas de Oro'}
                  </p>
                  <p className="font-mono-tabular mt-0.5 text-xl font-extrabold text-[#b45309]">
                    {snapshot.goldenCrumbs}
                  </p>
                </div>
                <div className="rounded-xl border border-[#14b8a6]/50 bg-[#e6fbf7] p-2.5 text-center">
                  <p className="text-[10.5px] font-bold text-[#0f766e]">
                    {isEn ? 'Permanent Bonus' : 'Bono permanente'}
                  </p>
                  <p className="font-mono-tabular mt-0.5 text-xl font-extrabold text-[#047857]">
                    +{snapshot.goldenCrumbsBonusPct}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#9333ea]/40 bg-[#f5f3ff] p-2.5 text-center">
                  <p className="text-[10.5px] font-bold text-[#6d28d9]">
                    {isEn ? 'Earn on Reset' : 'Ganarás al reiniciar'}
                  </p>
                  <p className="font-mono-tabular mt-0.5 text-xl font-extrabold text-[#7c3aed]">
                    +{snapshot.earnableGoldenCrumbs}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#e6c494] bg-[#fffaf0] p-3 text-[11px] leading-relaxed text-[#5c3018]">
                <p className="font-extrabold text-[#361c10]">
                  {isEn
                    ? `Golden Crumb Franchise: Each Golden Crumb grants +${GOLDEN_CRUMB_BONUS_PCT_PER_UNIT}% permanent global revenue & XP.`
                    : `Franquicia Miga de Oro: Cada Miga de Oro otorga +${GOLDEN_CRUMB_BONUS_PCT_PER_UNIT}% permanente global a ganancias y XP.`}
                </p>
                <p className="mt-1">
                  {isEn
                    ? 'Unlocking your first Golden Crumb opens the Central Super Bakery with massive international export shipments.'
                    : 'Conseguir tu primera Miga de Oro desbloquea la Súper Panadería Central con pedidos masivos de exportación.'}
                </p>
                <p className="mt-1 text-[#92400e]">
                  {isEn
                    ? `Requirement: Reach Level ${PRESTIGE_MIN_LEVEL} or ${formatCompactCurrency(PRESTIGE_MIN_REVENUE)} cycle revenue.`
                    : `Requisito: Alcanzar Nivel ${PRESTIGE_MIN_LEVEL} o ${formatCompactCurrency(PRESTIGE_MIN_REVENUE)} de ingresos en este ciclo.`}
                </p>
              </div>

              {/* RETO FINAL: SÚPER PANADERÍA CENTRAL & PEDIDOS DE EXPORTACIÓN */}
              <div className="rounded-xl border-2 border-[#0d9488]/45 bg-[#ecfdf5] p-3 text-xs text-[#134e4a]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#0f766e]">
                    {isEn
                      ? 'Central Super Bakery · Global Export Orders'
                      : 'Súper Panadería Central · Pedidos de Exportación'}
                  </span>
                  <span className="rounded bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {snapshot.superBakeryUnlocked
                      ? isEn
                        ? 'ACTIVE'
                        : 'ACTIVA'
                      : isEn
                        ? 'LOCKED'
                        : 'BLOQUEADA'}
                  </span>
                </div>
                {!snapshot.superBakeryUnlocked ? (
                  <p className="mt-1 text-[11px] text-[#115e59]">
                    {isEn
                      ? 'Complete your first Golden Crumb Franchise prestige to unlock massive international shipments with huge coin, XP, and Golden Ticket payouts.'
                      : 'Completa tu primer prestigio de Franquicia Miga de Oro para desbloquear exportaciones masivas con grandes pagos de $, XP y Boletos Dorados.'}
                  </p>
                ) : snapshot.activeExportOrder ? (() => {
                  const exp = snapshot.activeExportOrder;
                  const canShip = exp.items.every(
                    (it) => (snapshot.products[it.productId as ProductId]?.stock ?? 0) >= it.required,
                  );
                  return (
                    <div className="mt-2 space-y-2 rounded-lg border border-[#14b8a6]/40 bg-white/85 p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 font-extrabold text-[#0f766e]">
                          <CityGlobeIcon strokeWidth={2} className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                          <span>{isEn ? exp.destinationEn : exp.destinationEs}</span>
                        </span>
                        <span className="font-mono-tabular inline-flex items-center gap-1 rounded bg-[#ccfbf1] px-1.5 py-0.5 text-[10px] font-bold text-[#115e59]">
                          <span>
                            {Math.max(0, Math.ceil(exp.remainingSeconds))}s · +
                            {formatCompactCurrency(exp.rewardMoney)} · +{exp.rewardTickets}
                          </span>
                          <GoldenTicketIcon strokeWidth={2} className="h-3 w-3 shrink-0 text-[#b45309]" />
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {exp.items.map((it) => {
                          const pid = it.productId as ProductId;
                          const stock = snapshot.products[pid]?.stock ?? 0;
                          const ok = stock >= it.required;
                          const name = PRODUCTS_CATALOG[pid]?.shortName ?? pid;
                          return (
                            <span
                              key={pid}
                              className={`rounded-md px-2 py-0.5 font-mono-tabular text-[10.5px] font-extrabold ${
                                ok ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {name}: {stock}/{it.required}
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={!canShip || !onFulfillExportOrder}
                        onClick={() => onFulfillExportOrder?.()}
                        className="w-full cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:from-[#1ad18c] hover:to-[#059669] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {canShip
                          ? isEn
                            ? `Ship Massive Export (+${formatCompactCurrency(exp.rewardMoney)})`
                            : `Enviar Exportación Masiva (+${formatCompactCurrency(exp.rewardMoney)})`
                          : isEn
                            ? 'Bake required stock to ship'
                            : 'Hornea el stock requerido para exportar'}
                      </button>
                    </div>
                  );
                })() : (
                  <p className="mt-1 text-[11px] font-semibold text-[#115e59]">
                    {isEn
                      ? 'Preparing next international export contract...'
                      : 'Preparando el siguiente contrato internacional de exportación...'}
                  </p>
                )}
              </div>

              {snapshot.earnableGoldenCrumbs > 0 ? (
                confirmPrestige ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#dc2626]/65 bg-[#fef2f2] p-2.5">
                    <span className="text-xs font-extrabold text-[#991b1b]">
                      {isEn
                        ? `Confirm Prestige reset for +${snapshot.earnableGoldenCrumbs} Golden Crumbs?`
                        : `¿Confirmar reinicio de Prestigio por +${snapshot.earnableGoldenCrumbs} Migas de Oro?`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmPrestige(false)}
                        className="cursor-pointer rounded-lg border border-[#d6b285] bg-white px-2.5 py-1 text-xs font-bold text-[#5c3018]"
                      >
                        {isEn ? 'Cancel' : 'Cancelar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmPrestige(false);
                          onPerformPrestige();
                        }}
                        className="cursor-pointer rounded-lg bg-[#dc2626] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#b91c1c]"
                      >
                        {isEn ? 'Confirm Prestige' : 'Confirmar Prestigio'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmPrestige(true)}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd24c] to-[#d97706] px-3 py-2 text-xs font-extrabold text-[#3b1704] shadow-sm hover:from-[#ffe073] hover:to-[#e0850f]"
                  >
                    <Crown className="h-4 w-4" />
                    <span>
                      {isEn
                        ? `Launch Golden Crumb Franchise (+${snapshot.earnableGoldenCrumbs} Crumbs)`
                        : `Activar Franquicia Miga de Oro (+${snapshot.earnableGoldenCrumbs} Migas)`}
                    </span>
                  </button>
                )
              ) : (
                <div className="rounded-xl border border-dashed border-[#d9aa6c] bg-[#fff8eb] px-3 py-2 text-center text-[11px] font-bold text-[#8a4d24]">
                  {isEn
                    ? `Progress: Lv ${snapshot.level}/${PRESTIGE_MIN_LEVEL} · Cycle Revenue ${formatCompactCurrency(snapshot.economy.totalRevenue)} / ${formatCompactCurrency(PRESTIGE_MIN_REVENUE)}`
                    : `Progreso: Nv. ${snapshot.level}/${PRESTIGE_MIN_LEVEL} · Ingresos ${formatCompactCurrency(snapshot.economy.totalRevenue)} / ${formatCompactCurrency(PRESTIGE_MIN_REVENUE)}`}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: RANKING / LEADERBOARD */}
          {tab === 'ranking' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'total_coins', labelEs: 'Patrimonio Total', labelEn: 'Total Wealth' },
                      { id: 'nights_survived', labelEs: 'Noches Defendidas', labelEn: 'Nights Defended' },
                      { id: 'perfect_bakes', labelEs: 'Horneos Perf.', labelEn: 'Perfect Bakes' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setRankingMetric(m.id)}
                      className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold ${
                        rankingMetric === m.id
                          ? 'bg-[#5a2813] text-[#ffd24c]'
                          : 'bg-[#fff2dc] text-[#6d391c] hover:bg-[#ffe5bd]'
                      }`}
                    >
                      {isEn ? m.labelEn : m.labelEs}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSyncLeaderboard();
                    setSyncPulse((v) => !v);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#14b8a6]/60 bg-[#e6fbf7] px-2.5 py-1 text-[11px] font-bold text-[#0f766e] hover:bg-[#ccf7ef]"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{isEn ? 'Sync Score' : 'Sincronizar'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#e6c494] bg-[#fff8eb] px-2.5 py-1.5 text-[10.5px] font-bold text-[#6c3f21]">
                <span>
                  {isCgSdk
                    ? 'CrazyGames SDK v3 · Ranking activo'
                    : isEn
                      ? 'Local Leaderboard Backup (localStorage)'
                      : 'Respaldo local persistente (localStorage)'}
                </span>
                <span className="font-mono-tabular text-[#047857]">
                  #{board.playerRank} ·{' '}
                  {rankingMetric === 'total_coins'
                    ? formatCompactCurrency(records.total_coins)
                    : formatCompactNumber(records[rankingMetric])}
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#e6c494] bg-[#fffaf0]">
                {board.entries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between border-b border-[#f0d8b4] px-3 py-1.5 text-xs last:border-b-0 ${
                      entry.isPlayer ? 'bg-[#fef3c7] font-extrabold text-[#451d08]' : 'text-[#4e2612]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono-tabular w-5 text-center font-extrabold text-[#b45309]">
                        #{idx + 1}
                      </span>
                      <span className="truncate">{entry.name}</span>
                      <span className="rounded bg-[#fff2dc] px-1.5 py-0.5 text-[9.5px] font-bold text-[#7c4620]">
                        {entry.badge}
                      </span>
                    </div>
                    <span className="font-mono-tabular shrink-0 font-extrabold text-[#047857]">
                      {rankingMetric === 'total_coins'
                        ? formatCompactCurrency(entry.score)
                        : formatCompactNumber(entry.score)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

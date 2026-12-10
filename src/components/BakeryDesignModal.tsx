/**
 * @file BakeryDesignModal.tsx
 * @description Modal compacto y sin scroll vertical para ampliar el local por etapas
 * y elegir entre 15 colores de pintura para las paredes con precios justos.
 */

import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChefHat,
  Compass,
  Flower2,
  Layers,
  Lock,
  Maximize2,
  Move,
  Paintbrush,
  Pencil,
  Shirt,
  Sparkles,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getWorldCityByCode } from '../data/worldCities';
import {
  CHEF_OUTFITS_CATALOG,
  ChefOutfitId,
  FACADE_PLANTER_STYLES_CATALOG,
  FACADE_SIGN_STYLES_CATALOG,
  FacadePlanterStyleId,
  FacadeSignStyleId,
  getFacadeSignStyleConfig,
  meetsStyleUnlockRequirement,
} from '../services/chefStyleService';
import { BakeryRankTier, RANK_TIERS_META } from '../services/rankedEloService';
import {
  AWNING_STYLES_CATALOG,
  AwningStyleId,
  BakerySnapshot,
  EXPANSION_STAGES,
  FLOOR_STYLES_CATALOG,
  FloorStyleId,
  getBakeryExpansionMetrics,
  LAYOUT_PRESET_SLOTS,
  LayoutPresetSlotId,
  PARKING_COST,
  PATIO_COSTS,
  PatioSide,
  WALL_COLORS_CATALOG,
  WallColorId,
} from '../types/bakery';

export type BakeryDesignTab = 'structure' | 'appearance';

interface BakeryDesignModalProps {
  snapshot: BakerySnapshot;
  initialTab?: BakeryDesignTab;
  rankTier?: BakeryRankTier;
  peakRankTier?: BakeryRankTier;
  onBuyExpansion: () => void;
  onBuyPatio: (side: PatioSide) => void;
  onBuyParking: () => void;
  onSelectWallColor: (colorId: WallColorId) => void;
  onSelectFloorStyle: (styleId: FloorStyleId) => void;
  onSelectAwningStyle: (styleId: AwningStyleId) => void;
  onSelectChefOutfit: (outfitId: ChefOutfitId) => void;
  onSelectFacadeSignStyle: (styleId: FacadeSignStyleId) => void;
  onSelectFacadePlanterStyle: (styleId: FacadePlanterStyleId) => void;
  onEditBakeryName?: () => void;
  onSaveLayoutPreset: (slotId: LayoutPresetSlotId) => void;
  onApplyLayoutPreset: (slotId: LayoutPresetSlotId) => void;
  onOpenMoveMode: () => void;
  onOpenVipBoutique?: () => void;
  onClose: () => void;
}

export const BakeryDesignModal: React.FC<BakeryDesignModalProps> = ({
  snapshot,
  initialTab = 'structure',
  rankTier = 'masa_madre',
  peakRankTier,
  onBuyExpansion,
  onBuyPatio,
  onBuyParking,
  onSelectWallColor,
  onSelectFloorStyle,
  onSelectAwningStyle,
  onSelectChefOutfit,
  onSelectFacadeSignStyle,
  onSelectFacadePlanterStyle,
  onEditBakeryName,
  onSaveLayoutPreset,
  onApplyLayoutPreset,
  onOpenMoveMode,
  onOpenVipBoutique,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<BakeryDesignTab>(initialTab);
  const td = text.design;
  const tp = text.placement;
  const cityInfo = getWorldCityByCode(snapshot.currentCountryCode);
  const branchCityName = lang === 'en' ? cityInfo.cityEn : cityInfo.cityEs;

  const curStage = snapshot.expansionLevel;
  const maxStage = snapshot.maxExpansionLevel;
  const isMaxStage = curStage >= maxStage;
  const nextStageCfg = !isMaxStage ? EXPANSION_STAGES[curStage] : null;

  const curMetrics = getBakeryExpansionMetrics(curStage);
  const curCols = curMetrics.maxGx - curMetrics.minGx + 1;
  const curRows = curMetrics.maxGz - curMetrics.minGz + 1;
  const curCells = curCols * curRows;

  const nextMetrics = nextStageCfg ? getBakeryExpansionMetrics(curStage + 1) : null;
  const nextCols = nextMetrics ? nextMetrics.maxGx - nextMetrics.minGx + 1 : curCols;
  const nextRows = nextMetrics ? nextMetrics.maxGz - nextMetrics.minGz + 1 : curRows;
  const nextCells = nextCols * nextRows;

  const canAffordExpansion =
    nextStageCfg !== null && snapshot.money >= nextStageCfg.costMoney;
  const unlockedSet = new Set<WallColorId>(snapshot.unlockedWallColors);
  const unlockedFloorsSet = new Set<FloorStyleId>(snapshot.unlockedFloorStyles);
  const unlockedAwningsSet = new Set<AwningStyleId>(snapshot.unlockedAwningStyles);
  const unlockedOutfitsSet = new Set<ChefOutfitId>(snapshot.unlockedChefOutfits ?? ['classic_white']);
  const unlockedSignStylesSet = new Set<FacadeSignStyleId>(
    snapshot.unlockedFacadeSignStyles ?? ['artisan_warm'],
  );
  const unlockedPlanterStylesSet = new Set<FacadePlanterStyleId>(
    snapshot.unlockedFacadePlanterStyles ?? ['classic_terracotta'],
  );
  const activeSignCfg = getFacadeSignStyleConfig(snapshot.facadeSignStyleId);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-[94vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/50 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[680px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef] [@media(max-height:540px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <Paintbrush className="h-4 w-4 shrink-0 text-[#ffd24c]" />
            <div className="flex min-w-0 items-center gap-1.5">
              <h2 className="font-display truncate text-sm font-bold sm:text-base">
                {td.title}
              </h2>
              <span className="hidden shrink-0 items-center gap-1 rounded-md border border-[#ffd894]/35 bg-[#3c190a]/65 px-1.5 py-0.5 text-[10px] font-bold text-[#ffe5b4] sm:inline-flex">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cityInfo.badgeColor }}
                />
                <span>{branchCityName}</span>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono-tabular rounded-lg border border-[#ffd24c]/40 bg-[#3c190a]/70 px-2 py-0.5 text-xs font-extrabold text-[#ffd24c]">
              {td.cashLabel}: ${snapshot.money.toFixed(0)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#ffd894]/35 bg-white/10 text-[#fff9ef] transition-colors hover:bg-white/20"
              aria-label={text.common.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Pestañas claras: Estructura y Local vs. Apariencia y Estilo */}
        <div className="flex shrink-0 items-center gap-1.5 border-b border-[#e8cfa5] bg-[#f7ebd4] px-3 py-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('structure')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all sm:flex-none ${
              activeTab === 'structure'
                ? 'bg-gradient-to-b from-[#7a3719] to-[#56240e] text-[#fff9ef] shadow-xs'
                : 'text-[#6e3e1e] hover:bg-[#efe0c1]'
            }`}
          >
            <Paintbrush className="h-3.5 w-3.5 shrink-0" />
            <span>{isEn ? 'Local & Structure' : 'Local y Estructura'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all sm:flex-none ${
              activeTab === 'appearance'
                ? 'bg-gradient-to-b from-[#d97706] to-[#b45309] text-white shadow-xs'
                : 'text-[#6e3e1e] hover:bg-[#efe0c1]'
            }`}
          >
            <Shirt className="h-3.5 w-3.5 shrink-0" />
            <span>{isEn ? 'Appearance & Style' : 'Apariencia y Estilo'}</span>
          </button>
        </div>

        {/* Contenido compacto con scroll interno limpio */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-2.5 sm:p-3">
          {activeTab === 'structure' ? (
            <>
              {/* Bloque 1: Ampliación por etapas del local */}
          <div className="shrink-0 rounded-xl border border-[#e6b87c]/70 bg-gradient-to-br from-[#fff8ea] to-[#fef1d8] p-2 shadow-2xs sm:p-2.5 [@media(max-height:540px)]:p-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                  <span className="text-xs font-extrabold text-[#4e2612] sm:text-sm">
                    {nextStageCfg
                      ? lang === 'en'
                        ? nextStageCfg.titleEn
                        : nextStageCfg.titleEs
                      : td.maxStageTitle}
                  </span>
                  <span className="font-mono-tabular rounded-md bg-[#f5e1bd] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6b391a]">
                    {td.stageLabel} {curStage}/{maxStage}
                  </span>
                </div>

                <p className="mt-0.5 truncate text-[10.5px] leading-snug text-[#6e4123] [@media(max-height:540px)]:hidden">
                  {nextStageCfg
                    ? lang === 'en'
                      ? nextStageCfg.descEn
                      : nextStageCfg.descEs
                    : td.maxStageDesc}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2 [@media(max-height:540px)]:mt-0.5">
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    {Array.from({ length: maxStage }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-2.5 rounded-full sm:w-3.5 ${
                          idx < curStage
                            ? 'bg-gradient-to-r from-[#16be7e] to-[#0d9488]'
                            : 'bg-[#e6cda9]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono-tabular text-[10px] font-bold text-[#0f766e]">
                    {curCols}×{curRows} ({curCells} {td.cellsLabel})
                    {nextStageCfg ? ` → ${nextCols}×${nextRows} (${nextCells} ${td.cellsLabel})` : ''}
                  </span>
                </div>
              </div>

              {isMaxStage ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#d1fae5] px-3 py-1.5 text-xs font-extrabold text-[#065f46]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{text.dock.maxLevel}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onBuyExpansion}
                  disabled={!canAffordExpansion}
                  className="font-mono-tabular shrink-0 cursor-pointer rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:from-[#1ed08c] hover:to-[#058c65] disabled:cursor-not-allowed disabled:opacity-45 [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-1"
                >
                  {td.expandBtn} · ${nextStageCfg?.costMoney}
                </button>
              )}
            </div>
          </div>

          {/* Bloque 1B: Patios contiguos y estacionamiento de repartidores */}
          <div className="shrink-0">
            <div className="mb-1 flex items-center gap-1.5 [@media(max-height:540px)]:mb-0.5">
              <Compass className="h-3.5 w-3.5 text-[#0d9488]" />
              <span className="text-[11px] font-extrabold text-[#4e2612] sm:text-xs">
                {td.outdoorsTitle}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 [@media(max-height:540px)]:gap-1">
              {(
                [
                  {
                    key: 'left',
                    label: td.patioLeftLabel,
                    desc: td.patioDesc,
                    cost: PATIO_COSTS.left,
                    unlocked: snapshot.patioLeftUnlocked,
                    onClick: () => onBuyPatio('left'),
                    isParking: false,
                  },
                  {
                    key: 'right',
                    label: td.patioRightLabel,
                    desc: td.patioDesc,
                    cost: PATIO_COSTS.right,
                    unlocked: snapshot.patioRightUnlocked,
                    onClick: () => onBuyPatio('right'),
                    isParking: false,
                  },
                  {
                    key: 'parking',
                    label: td.parkingLabel,
                    desc: td.parkingDesc,
                    cost: PARKING_COST,
                    unlocked: snapshot.parkingUnlocked,
                    onClick: onBuyParking,
                    isParking: true,
                  },
                ] as const
              ).map((zone) => {
                const canAfford = !zone.unlocked && snapshot.money >= zone.cost;
                return (
                  <button
                    key={zone.key}
                    type="button"
                    disabled={zone.unlocked || !canAfford}
                    onClick={zone.onClick}
                    className={`flex flex-col justify-between rounded-xl border px-2 py-1.5 text-left transition-colors [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:py-1 ${
                      zone.unlocked
                        ? 'border-[#0d9488]/60 bg-[#ecfdf5] text-[#065f46]'
                        : canAfford
                          ? 'cursor-pointer border-[#d99748]/70 bg-white text-[#361c10] hover:border-[#0d9488] hover:bg-[#f0fdfa]'
                          : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] text-[#8d6b4e] opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="min-w-0 flex-1 text-[10.5px] font-extrabold leading-tight break-words sm:text-[11px]">
                        {zone.label}
                      </span>
                      {zone.isParking ? (
                        <Truck className="h-3 w-3 shrink-0 opacity-80" />
                      ) : (
                        <Compass className="h-3 w-3 shrink-0 opacity-80" />
                      )}
                    </div>
                    <span className="truncate text-[9px] leading-tight opacity-80 [@media(max-height:540px)]:hidden">
                      {zone.desc}
                    </span>
                    <div className="mt-1 flex items-center justify-between [@media(max-height:540px)]:mt-0.5">
                      {zone.unlocked ? (
                        <span className="inline-flex items-center gap-0.5 text-[9.5px] font-extrabold text-[#047857]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                          {td.unlockedTag}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-tabular text-[10px] font-extrabold ${
                            canAfford ? 'text-[#0d9488]' : 'text-[#9a785c]'
                          }`}
                        >
                          ${zone.cost}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bloque 2: 15 Colores de pared en cuadrícula responsiva */}
          <div className="flex shrink-0 flex-col">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Paintbrush className="h-3.5 w-3.5 text-[#b45309]" />
                <span className="text-xs font-extrabold text-[#4e2612]">
                  {td.wallsTitle}
                </span>
              </div>
              <span className="hidden text-[11px] font-medium text-[#784625] sm:inline">
                {td.wallsHint}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {WALL_COLORS_CATALOG.map((color) => {
                const isActive = snapshot.wallColorId === color.id;
                const isOwned = unlockedSet.has(color.id) || color.costMoney <= 0;
                const canAfford = isOwned || snapshot.money >= color.costMoney;
                const label = lang === 'en' ? color.nameEn : color.nameEs;

                return (
                  <button
                    key={color.id}
                    type="button"
                    disabled={!canAfford && !isActive}
                    onClick={() => onSelectWallColor(color.id)}
                    className={`group flex cursor-pointer flex-col items-stretch rounded-xl border p-1 text-left transition-colors sm:p-1.5 [@media(max-height:540px)]:p-1 ${
                      isActive
                        ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                        : isOwned
                          ? 'border-[#e6be86]/80 bg-[#fffaf0] hover:border-[#d97706] hover:bg-[#fff3dc]'
                          : canAfford
                            ? 'border-[#ecc38b]/65 bg-white hover:border-[#16be7e] hover:bg-[#f0fdf4]'
                            : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-55'
                    }`}
                  >
                    <div
                      className="relative flex h-4 w-full items-center justify-center rounded-lg border border-black/15 sm:h-5 [@media(max-height:540px)]:h-3.5"
                      style={{ backgroundColor: color.hex }}
                    >
                      {isActive && (
                        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-2xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <span className="mt-1 truncate text-center text-[9.5px] font-bold leading-tight text-[#361c10] sm:text-[10px] [@media(max-height:540px)]:mt-0.5 [@media(max-height:540px)]:text-[9px]">
                      {label}
                    </span>

                    <span
                      className={`font-mono-tabular text-center text-[9px] font-extrabold leading-tight ${
                        isActive
                          ? 'text-[#047857]'
                          : isOwned
                            ? 'text-[#784625]'
                            : canAfford
                              ? 'text-[#b45309]'
                              : 'text-[#9a785c]'
                      }`}
                    >
                      {isActive
                        ? td.inUse
                        : isOwned
                          ? color.costMoney === 0
                            ? td.free
                            : td.owned
                          : `$${color.costMoney}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bloque 2B: Compra y cambio de estilos/colores de suelo */}
          <div className="flex shrink-0 flex-col">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#0d9488]" />
                <span className="text-xs font-extrabold text-[#4e2612]">
                  {td.floorsTitle}
                </span>
              </div>
              <span className="hidden text-[11px] font-medium text-[#784625] sm:inline">
                {td.floorsHint}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {FLOOR_STYLES_CATALOG.map((floor) => {
                const isActive = snapshot.floorStyleId === floor.id;
                const isOwned = unlockedFloorsSet.has(floor.id) || floor.costMoney <= 0;
                const canAfford = isOwned || snapshot.money >= floor.costMoney;
                const label = lang === 'en' ? floor.nameEn : floor.nameEs;

                return (
                  <button
                    key={floor.id}
                    type="button"
                    disabled={!canAfford && !isActive}
                    onClick={() => onSelectFloorStyle(floor.id)}
                    className={`group flex cursor-pointer flex-col items-stretch rounded-xl border p-1 text-left transition-colors sm:p-1.5 [@media(max-height:540px)]:p-1 ${
                      isActive
                        ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                        : isOwned
                          ? 'border-[#e6be86]/80 bg-[#fffaf0] hover:border-[#d97706] hover:bg-[#fff3dc]'
                          : canAfford
                            ? 'border-[#ecc38b]/65 bg-white hover:border-[#16be7e] hover:bg-[#f0fdf4]'
                            : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-55'
                    }`}
                  >
                    <div
                      className="relative flex h-5 w-full items-center justify-center overflow-hidden rounded-lg border border-black/15 [@media(max-height:540px)]:h-4"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${floor.primaryHex} 0%, ${floor.primaryHex} 48%, ${floor.secondaryHex} 48%, ${floor.secondaryHex} 100%)`,
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rotate-45 rounded-[2px] border border-white/80 shadow-2xs"
                        style={{ backgroundColor: floor.accentHex }}
                      />
                      {isActive && (
                        <span className="absolute right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-2xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <span className="mt-1 truncate text-center text-[9.5px] font-bold leading-tight text-[#361c10] sm:text-[10px]">
                      {label}
                    </span>

                    <span
                      className={`font-mono-tabular text-center text-[9px] font-extrabold leading-tight ${
                        isActive
                          ? 'text-[#047857]'
                          : isOwned
                            ? 'text-[#784625]'
                            : canAfford
                              ? 'text-[#b45309]'
                              : 'text-[#9a785c]'
                      }`}
                    >
                      {isActive
                        ? td.inUse
                        : isOwned
                          ? floor.costMoney === 0
                            ? td.free
                            : td.owned
                          : `$${floor.costMoney}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bloque 2C: Diseño de toldo y letrero de fachada (guardado independiente por ciudad) */}
          <div className="flex shrink-0 flex-col">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-[#c85a32]" />
                <span className="text-xs font-extrabold text-[#4e2612]">
                  {lang === 'en' ? 'Awning & Storefront Sign' : 'Toldo y Letrero de Fachada'}
                </span>
              </div>
              <span className="hidden text-[11px] font-medium text-[#784625] sm:inline">
                {lang === 'en'
                  ? `Saved for ${branchCityName}`
                  : `Guardado para ${branchCityName}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {AWNING_STYLES_CATALOG.map((style) => {
                const isActive = snapshot.awningStyleId === style.id;
                const isOwned = unlockedAwningsSet.has(style.id) || style.costMoney <= 0;
                const canAfford = isOwned || snapshot.money >= style.costMoney;
                const label = lang === 'en' ? style.nameEn : style.nameEs;

                return (
                  <button
                    key={style.id}
                    type="button"
                    disabled={!canAfford && !isActive}
                    onClick={() => onSelectAwningStyle(style.id)}
                    className={`group flex cursor-pointer flex-col items-stretch rounded-xl border p-1 text-left transition-colors sm:p-1.5 [@media(max-height:540px)]:p-1 ${
                      isActive
                        ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                        : isOwned
                          ? 'border-[#e6be86]/80 bg-[#fffaf0] hover:border-[#d97706] hover:bg-[#fff3dc]'
                          : canAfford
                            ? 'border-[#ecc38b]/65 bg-white hover:border-[#16be7e] hover:bg-[#f0fdf4]'
                            : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-55'
                    }`}
                  >
                    <div className="relative overflow-hidden rounded-lg border border-black/15">
                      {/* Franjas del toldo */}
                      <div
                        className="h-3.5 w-full"
                        style={{
                          backgroundImage: `repeating-linear-gradient(90deg, ${style.stripePrimaryHex} 0px, ${style.stripePrimaryHex} 8px, ${style.stripeSecondaryHex} 8px, ${style.stripeSecondaryHex} 16px)`,
                        }}
                      />
                      {/* Cenefa + marquesina del letrero */}
                      <div
                        className="h-1 w-full"
                        style={{ backgroundColor: style.trimHex }}
                      />
                      <div
                        className="flex h-2.5 w-full items-center justify-center px-1"
                        style={{ backgroundColor: style.signBgTopHex }}
                      >
                        <span
                          className="h-[2px] w-7 rounded-full"
                          style={{ backgroundColor: style.signBorderHex }}
                        />
                      </div>
                      {isActive && (
                        <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-2xs">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <span className="mt-1 truncate text-center text-[9.5px] font-bold leading-tight text-[#361c10] sm:text-[10px]">
                      {label}
                    </span>

                    <span
                      className={`font-mono-tabular text-center text-[9px] font-extrabold leading-tight ${
                        isActive
                          ? 'text-[#047857]'
                          : isOwned
                            ? 'text-[#784625]'
                            : canAfford
                              ? 'text-[#b45309]'
                              : 'text-[#9a785c]'
                      }`}
                    >
                      {isActive
                        ? td.inUse
                        : isOwned
                          ? style.costMoney === 0
                            ? td.free
                            : td.owned
                          : `$${style.costMoney}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pie compacto con Diseños rápidos (1 y 2) y acceso directo a Mover muebles */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-t border-[#ecc38b]/45 pt-1.5 text-[11px] text-[#6e4123] [@media(max-height:540px)]:pt-1">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] font-extrabold text-[#4e2612]">
                {tp.presetLabel}
              </span>
              {LAYOUT_PRESET_SLOTS.map((slotId) => {
                const isActive = snapshot.activeLayoutPreset === slotId;
                const isSaved = Boolean(snapshot.layoutPresets[slotId]);
                return (
                  <div
                    key={slotId}
                    className={`inline-flex items-center overflow-hidden rounded-lg border text-[10px] font-bold ${
                      isActive
                        ? 'border-[#0d9488] bg-[#ecfdf5] text-[#065f46]'
                        : 'border-[#d99748]/70 bg-[#fff8ea] text-[#4e2612]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onApplyLayoutPreset(slotId)}
                      title={tp.applyPresetTitle.replace('{n}', String(slotId))}
                      className="flex cursor-pointer items-center gap-1 px-2 py-0.5 transition-colors hover:bg-black/5"
                    >
                      <span>{tp.presetSlot.replace('{n}', String(slotId))}</span>
                      {isSaved && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#16be7e]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveLayoutPreset(slotId)}
                      title={tp.savePresetTitle.replace('{n}', String(slotId))}
                      className="flex cursor-pointer items-center gap-0.5 border-l border-[#d99748]/45 bg-[#fef1d8] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#92400e] transition-colors hover:bg-[#fde68a]"
                    >
                      <Bookmark className="h-2.5 w-2.5" />
                      <span>{tp.saveShort}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenMoveMode}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition-colors hover:from-[#26d6bf] hover:to-[#0f766e]"
            >
              <Move className="h-3 w-3" />
              <span>{td.moveFurnitureBtn}</span>
            </button>
          </div>
            </>
          ) : (
            <>
              {/* PESTAÑA APARIENCIA Y ESTILO */}
              {/* 1. Atuendos del Chef 3D */}
              <section className="flex shrink-0 flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <ChefHat className="h-4 w-4 text-[#b45309]" />
                    <h3 className="text-xs font-extrabold text-[#4e2612] sm:text-sm">
                      {isEn ? '3D Chef Outfits' : 'Atuendos del Chef 3D'}
                    </h3>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#784625]">
                    {isEn
                      ? 'Visible in Bakery & Competitive Lobby pedestals'
                      : 'Visible en tu panadería y en los pedestales de Sala Competitiva'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CHEF_OUTFITS_CATALOG.map((outfit) => {
                    const isEquipped = snapshot.chefOutfitId === outfit.id;
                    const isVipExclusive = Boolean(outfit.vipExclusive);
                    const isOwned =
                      unlockedOutfitsSet.has(outfit.id) ||
                      (!isVipExclusive && outfit.costMoney <= 0);
                    const meetsReq =
                      isOwned ||
                      (!isVipExclusive &&
                        meetsStyleUnlockRequirement({
                          level: snapshot.level,
                          requiredLevel: outfit.requiredLevel,
                          rankTier,
                          peakRankTier,
                          requiredRankTier: outfit.requiredRankTier,
                        }));
                    const canAfford =
                      isOwned ||
                      (!isVipExclusive && meetsReq && snapshot.money >= outfit.costMoney);
                    const isClickable = isEquipped || canAfford || (isVipExclusive && Boolean(onOpenVipBoutique));

                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        disabled={!isClickable}
                        onClick={() => {
                          if (isVipExclusive && !isOwned) {
                            onOpenVipBoutique?.();
                            return;
                          }
                          onSelectChefOutfit(outfit.id);
                        }}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${
                          isEquipped
                            ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                            : isOwned
                              ? 'border-[#e6be86] bg-[#fffaf0] hover:border-[#d97706] hover:bg-[#fff3dc]'
                              : isVipExclusive
                                ? 'border-[#d97706]/80 bg-gradient-to-r from-[#fffbeb] to-[#fef3c7] hover:border-[#b45309]'
                                : canAfford
                                  ? 'border-[#ecc38b] bg-white hover:border-[#16be7e] hover:bg-[#f0fdf4]'
                                  : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-70'
                        }`}
                      >
                        {/* Mini silueta visual del Chef 3D */}
                        <div className="relative flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-black/10 bg-gradient-to-b from-[#3b1c0e] to-[#231007] p-1">
                          <span
                            className="h-3.5 w-6 rounded-t-full border border-black/20 shadow-2xs"
                            style={{ backgroundColor: outfit.swatchHat }}
                          />
                          <span
                            className="h-1 w-6"
                            style={{ backgroundColor: outfit.swatchAccent }}
                          />
                          <span
                            className="mt-0.5 flex h-6 w-7 items-end justify-center overflow-hidden rounded-t-md border border-black/20"
                            style={{ backgroundColor: outfit.swatchJacket }}
                          >
                            <span
                              className="h-4 w-5 rounded-t-sm"
                              style={{ backgroundColor: outfit.swatchApron }}
                            />
                          </span>
                          {isEquipped && (
                            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0d9488] text-white shadow-xs">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-extrabold text-[#361c10]">
                              {isEn ? outfit.nameEn : outfit.nameEs}
                            </span>
                            {isVipExclusive && (
                              <span className="shrink-0 rounded-md bg-[#24130a] px-1.5 py-0.5 text-[9px] font-black tracking-wide text-[#fde047]">
                                VIP
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#6e4123]">
                            {isEn ? outfit.descEn : outfit.descEs}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-1">
                            {isEquipped ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#047857]">
                                <Check className="h-3 w-3 stroke-[3]" />
                                {isEn ? 'Equipped' : 'Equipado'}
                              </span>
                            ) : isOwned ? (
                              <span className="text-[10px] font-extrabold text-[#b45309]">
                                {isEn ? 'Owned · Tap to equip' : 'Desbloqueado · Equipar'}
                              </span>
                            ) : isVipExclusive ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#92400e]">
                                <Sparkles className="h-3 w-3 text-[#d97706]" />
                                {isEn ? 'VIP Exclusive · Open Boutique' : 'Exclusivo VIP · Ir a Boutique'}
                              </span>
                            ) : meetsReq ? (
                              <span className="font-mono-tabular text-[10.5px] font-extrabold text-[#047857]">
                                {isEn ? 'Buy' : 'Comprar'} · ${outfit.costMoney}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8a6548]">
                                <Lock className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">
                                  {isEn ? outfit.unlockHintEn : outfit.unlockHintEs}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Letrero Luminoso Personalizado de Fachada */}
              <section className="flex shrink-0 flex-col gap-2 border-t border-[#ecc38b]/45 pt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#d97706]" />
                    <h3 className="text-xs font-extrabold text-[#4e2612] sm:text-sm">
                      {isEn ? 'Illuminated Facade Sign' : 'Letrero Luminoso de Fachada'}
                    </h3>
                  </div>
                  {onEditBakeryName && (
                    <button
                      type="button"
                      onClick={onEditBakeryName}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#d99748]/70 bg-[#fff8ea] px-2 py-0.5 text-[10.5px] font-extrabold text-[#6b391a] transition-colors hover:bg-[#fde8c2]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{isEn ? 'Edit Bakery Name' : 'Cambiar nombre'}</span>
                    </button>
                  )}
                </div>

                {/* Vista previa en vivo del letrero con el nombre del jugador */}
                <div
                  className="flex flex-col items-center justify-center rounded-xl border-2 px-3 py-2 text-center shadow-inner"
                  style={{
                    backgroundImage: `linear-gradient(180deg, ${activeSignCfg.bgTopHex}, ${activeSignCfg.bgBottomHex})`,
                    borderColor: activeSignCfg.borderHex,
                  }}
                >
                  <span
                    className="font-display truncate text-sm font-black tracking-wide sm:text-base"
                    style={{ color: activeSignCfg.textHex }}
                  >
                    {(snapshot.bakeryName || 'Miga Mía').toUpperCase()}
                  </span>
                  <span
                    className="text-[9.5px] font-extrabold tracking-widest"
                    style={{ color: activeSignCfg.subtitleHex }}
                  >
                    {isEn ? '★ ARTISAN BAKERY ★' : '★ HORNO ARTESANAL ★'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {FACADE_SIGN_STYLES_CATALOG.map((sign) => {
                    const isActive = snapshot.facadeSignStyleId === sign.id;
                    const isOwned = unlockedSignStylesSet.has(sign.id) || sign.costMoney <= 0;
                    const meetsReq =
                      isOwned ||
                      meetsStyleUnlockRequirement({
                        level: snapshot.level,
                        requiredLevel: sign.requiredLevel,
                        rankTier,
                        peakRankTier,
                        requiredRankTier: sign.requiredRankTier,
                      });
                    const canAfford = isOwned || (meetsReq && snapshot.money >= sign.costMoney);
                    const tierLabel = sign.requiredRankTier
                      ? RANK_TIERS_META[sign.requiredRankTier][isEn ? 'nameEn' : 'nameEs']
                      : '';

                    return (
                      <button
                        key={sign.id}
                        type="button"
                        disabled={!canAfford && !isActive}
                        onClick={() => onSelectFacadeSignStyle(sign.id)}
                        className={`flex cursor-pointer flex-col items-stretch rounded-xl border p-1.5 text-left transition-all ${
                          isActive
                            ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                            : isOwned
                              ? 'border-[#e6be86]/85 bg-[#fffaf0] hover:border-[#d97706]'
                              : canAfford
                                ? 'border-[#ecc38b]/70 bg-white hover:border-[#16be7e]'
                                : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-60'
                        }`}
                      >
                        <div
                          className="relative flex h-7 w-full items-center justify-center rounded-lg border-2"
                          style={{
                            backgroundImage: `linear-gradient(180deg, ${sign.bgTopHex}, ${sign.bgBottomHex})`,
                            borderColor: sign.borderHex,
                          }}
                        >
                          <span
                            className="h-1.5 w-10 rounded-full"
                            style={{ backgroundColor: sign.textHex }}
                          />
                          {isActive && (
                            <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="mt-1 truncate text-center text-[10px] font-extrabold text-[#361c10]">
                          {isEn ? sign.nameEn : sign.nameEs}
                        </span>
                        <span className="font-mono-tabular text-center text-[9.5px] font-bold text-[#784625]">
                          {isActive
                            ? td.inUse
                            : isOwned
                              ? sign.costMoney === 0
                                ? td.free
                                : td.owned
                              : meetsReq
                                ? `$${sign.costMoney}`
                                : tierLabel
                                  ? `${tierLabel} / Nv.${sign.requiredLevel}`
                                  : `Nv.${sign.requiredLevel}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Toldo Rayado Exterior */}
              <section className="flex shrink-0 flex-col gap-1.5 border-t border-[#ecc38b]/45 pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Store className="h-4 w-4 text-[#c85a32]" />
                    <h3 className="text-xs font-extrabold text-[#4e2612] sm:text-sm">
                      {isEn ? 'Striped Exterior Awning' : 'Toldos Rayados de Fachada'}
                    </h3>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#784625]">
                    {branchCityName}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {AWNING_STYLES_CATALOG.map((style) => {
                    const isActive = snapshot.awningStyleId === style.id;
                    const isOwned = unlockedAwningsSet.has(style.id) || style.costMoney <= 0;
                    const canAfford = isOwned || snapshot.money >= style.costMoney;
                    const label = isEn ? style.nameEn : style.nameEs;

                    return (
                      <button
                        key={style.id}
                        type="button"
                        disabled={!canAfford && !isActive}
                        onClick={() => onSelectAwningStyle(style.id)}
                        className={`flex cursor-pointer flex-col items-stretch rounded-xl border p-1.5 text-left transition-all ${
                          isActive
                            ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                            : isOwned
                              ? 'border-[#e6be86]/85 bg-[#fffaf0] hover:border-[#d97706]'
                              : canAfford
                                ? 'border-[#ecc38b]/70 bg-white hover:border-[#16be7e]'
                                : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-60'
                        }`}
                      >
                        <div className="relative overflow-hidden rounded-lg border border-black/15">
                          <div
                            className="h-5 w-full"
                            style={{
                              backgroundImage: `repeating-linear-gradient(90deg, ${style.stripePrimaryHex} 0px, ${style.stripePrimaryHex} 8px, ${style.stripeSecondaryHex} 8px, ${style.stripeSecondaryHex} 16px)`,
                            }}
                          />
                          <div className="h-1.5 w-full" style={{ backgroundColor: style.trimHex }} />
                          {isActive && (
                            <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="mt-1 truncate text-center text-[10px] font-extrabold text-[#361c10]">
                          {label}
                        </span>
                        <span className="font-mono-tabular text-center text-[9.5px] font-bold text-[#784625]">
                          {isActive
                            ? td.inUse
                            : isOwned
                              ? style.costMoney === 0
                                ? td.free
                                : td.owned
                              : `$${style.costMoney}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. Macetas y Decoración de Entrada */}
              <section className="flex shrink-0 flex-col gap-1.5 border-t border-[#ecc38b]/45 pt-2.5">
                <div className="flex items-center gap-1.5">
                  <Flower2 className="h-4 w-4 text-[#047857]" />
                  <h3 className="text-xs font-extrabold text-[#4e2612] sm:text-sm">
                    {isEn ? 'Entrance Planters & Greenery' : 'Macetas y Decoración de Entrada'}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {FACADE_PLANTER_STYLES_CATALOG.map((planter) => {
                    const isActive = snapshot.facadePlanterStyleId === planter.id;
                    const isOwned =
                      unlockedPlanterStylesSet.has(planter.id) || planter.costMoney <= 0;
                    const meetsReq =
                      isOwned ||
                      meetsStyleUnlockRequirement({
                        level: snapshot.level,
                        requiredLevel: planter.requiredLevel,
                        rankTier,
                        peakRankTier,
                        requiredRankTier: planter.requiredRankTier,
                      });
                    const canAfford = isOwned || (meetsReq && snapshot.money >= planter.costMoney);
                    const tierLabel = planter.requiredRankTier
                      ? RANK_TIERS_META[planter.requiredRankTier][isEn ? 'nameEn' : 'nameEs']
                      : '';

                    return (
                      <button
                        key={planter.id}
                        type="button"
                        disabled={!canAfford && !isActive}
                        onClick={() => onSelectFacadePlanterStyle(planter.id)}
                        className={`flex cursor-pointer flex-col items-stretch rounded-xl border p-1.5 text-left transition-all ${
                          isActive
                            ? 'border-2 border-[#0d9488] bg-[#ecfdf5] shadow-xs'
                            : isOwned
                              ? 'border-[#e6be86]/85 bg-[#fffaf0] hover:border-[#d97706]'
                              : canAfford
                                ? 'border-[#ecc38b]/70 bg-white hover:border-[#16be7e]'
                                : 'cursor-not-allowed border-[#e7d8c3] bg-[#faf4ea] opacity-60'
                        }`}
                      >
                        <div className="relative flex h-7 w-full items-end justify-center gap-1 overflow-hidden rounded-lg border border-black/10 bg-[#f7efe2] px-1 pb-1">
                          <span
                            className="h-3.5 w-full rounded-sm border border-black/15"
                            style={{ backgroundColor: planter.swatchBox }}
                          />
                          <div className="absolute inset-x-0 top-1 flex items-center justify-center gap-1">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: planter.swatchLeaf }}
                            />
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: planter.swatchFlowerA }}
                            />
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: planter.swatchLeaf }}
                            />
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: planter.swatchFlowerB }}
                            />
                          </div>
                          {isActive && (
                            <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="mt-1 truncate text-center text-[10px] font-extrabold text-[#361c10]">
                          {isEn ? planter.nameEn : planter.nameEs}
                        </span>
                        <span className="font-mono-tabular text-center text-[9.5px] font-bold text-[#784625]">
                          {isActive
                            ? td.inUse
                            : isOwned
                              ? planter.costMoney === 0
                                ? td.free
                                : td.owned
                              : meetsReq
                                ? `$${planter.costMoney}`
                                : tierLabel
                                  ? `${tierLabel} / Nv.${planter.requiredLevel}`
                                  : `Nv.${planter.requiredLevel}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

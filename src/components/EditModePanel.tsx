/**
 * @file EditModePanel.tsx
 * @description Ventana flotante arrastrable y minimizable para el Modo Edición de Miga Mía.
 * Conserva exactamente su posición en pantalla, estado abierto/minimizado y pestaña activa
 * al abrir la tienda, comprar muebles/estaciones/mejoras o seleccionar objetos del local.
 */

import React, { useEffect, useRef } from 'react';
import {
  Archive,
  ArrowUpCircle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  GripHorizontal,
  Layers,
  Move,
  RotateCw,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { getMovableObjectName } from '../i18n/translations';
import {
  PlacementCameraView,
  PlacementDraft,
} from '../three/BakeryViewport';
import {
  BakerySnapshot,
  getMovableItemStatPoints,
  getMovableItemUpgradeCost,
  getMovableItemUpgradeStatInfo,
  getMovableRelocationCost,
  LAYOUT_PRESET_SLOTS,
  LayoutPresetSlotId,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  PlacementValidationReason,
  STORE_ITEM_FEE_USD,
} from '../types/bakery';
import { runWithTapGuard } from '../utils/tapGuard';
import { buildStoredObjectGroups } from './GoldenShopModal';

export type EditPanelTab = 'tools' | 'presets' | 'warehouse';

export interface EditPanelPosition {
  x: number;
  y: number;
}

interface EditModePanelProps {
  snapshot: BakerySnapshot;
  hudScale: number;
  editMode: boolean;
  placementDraft: PlacementDraft | null;
  placementValidation: PlacementValidationReason;
  placementView: PlacementCameraView;
  position: EditPanelPosition | null;
  minimized: boolean;
  activeTab: EditPanelTab;
  onChangePosition: (pos: EditPanelPosition | null) => void;
  onToggleMinimized: () => void;
  onChangeTab: (tab: EditPanelTab) => void;
  onUpgradeObject: (id: MovableObjectId) => void;
  onStoreObject: (id: MovableObjectId) => void;
  onStoreAllObjects: () => void;
  onPlaceStoredObject: (id: MovableObjectId) => void;
  onCycleView: () => void;
  onRotatePlacement: () => void;
  onConfirmPlacement: () => void;
  onCancelPlacement: () => void;
  onExitEditMode: () => void;
  onApplyPreset: (slotId: LayoutPresetSlotId) => void;
  onSavePreset: (slotId: LayoutPresetSlotId) => void;
  onOpenShop: () => void;
  shopOpen?: boolean;
}

function clampPanelPos(
  x: number,
  y: number,
  width: number,
  height: number,
): EditPanelPosition {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const margin = 8;
  const maxX = Math.max(margin, vw - width - margin);
  const maxY = Math.max(margin, vh - height - margin);
  return {
    x: Math.round(Math.max(margin, Math.min(maxX, x))),
    y: Math.round(Math.max(margin, Math.min(maxY, y))),
  };
}

export const EditModePanel: React.FC<EditModePanelProps> = ({
  snapshot,
  hudScale,
  editMode,
  placementDraft,
  placementValidation,
  placementView,
  position,
  minimized,
  activeTab,
  onChangePosition,
  onToggleMinimized,
  onChangeTab,
  onUpgradeObject,
  onStoreObject,
  onStoreAllObjects,
  onPlaceStoredObject,
  onCycleView,
  onRotatePlacement,
  onConfirmPlacement,
  onCancelPlacement,
  onExitEditMode,
  onApplyPreset,
  onSavePreset,
  onOpenShop,
  shopOpen = false,
}) => {
  const { lang, text } = useLanguage();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  } | null>(null);

  const onChangePositionRef = useRef(onChangePosition);
  onChangePositionRef.current = onChangePosition;
  const positionRef = useRef(position);
  positionRef.current = position;

  // Mantener coordenadas dentro de la pantalla si cambia el tamaño de la ventana
  useEffect(() => {
    const handleResize = () => {
      const curPos = positionRef.current;
      const el = panelRef.current;
      if (!curPos || !el) return;
      const rect = el.getBoundingClientRect();
      const clamped = clampPanelPos(curPos.x, curPos.y, rect.width, rect.height);
      if (clamped.x !== curPos.x || clamped.y !== curPos.y) {
        onChangePositionRef.current(clamped);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) return;
    const el = panelRef.current;
    if (!el) return;
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Opcional en entornos táctiles
    }
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    const next = clampPanelPos(
      e.clientX - drag.offsetX,
      e.clientY - drag.offsetY,
      drag.width,
      drag.height,
    );
    onChangePosition(next);
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignorar
    }
  };

  const isPlacementInvalid = placementDraft !== null && placementValidation !== 'ok';
  const storedGroups = buildStoredObjectGroups(snapshot);
  const totalStored = storedGroups.reduce((acc, g) => acc + g.instanceIds.length, 0);

  const cityInfo = getWorldCityByCode(snapshot.currentCountryCode);
  const cityLabel = lang === 'en' ? cityInfo.cityEn : cityInfo.cityEs;

  const draftId = placementDraft?.itemId ?? null;
  const itemLv = draftId
    ? Math.max(
        1,
        Math.min(
          MAX_MOVABLE_ITEM_LEVEL,
          snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[draftId] ?? 1,
        ),
      )
    : 1;
  const nextCost = draftId ? getMovableItemUpgradeCost(draftId, itemLv) : null;
  const statInfo = draftId ? getMovableItemUpgradeStatInfo(draftId) : null;
  const canAffordUpgrade = nextCost !== null && snapshot.money >= nextCost;
  const canAffordStore = snapshot.money >= STORE_ITEM_FEE_USD;
  const bonusTotalPts = draftId ? getMovableItemStatPoints(draftId, itemLv) : 0;

  const baseRelocationCost = draftId ? getMovableRelocationCost(draftId) : 0;
  const hasTransformChanged = Boolean(
    placementDraft &&
      (placementDraft.gx !== (placementDraft.origGx ?? placementDraft.gx) ||
        placementDraft.gz !== (placementDraft.origGz ?? placementDraft.gz) ||
        placementDraft.rotSteps !== (placementDraft.origRotSteps ?? placementDraft.rotSteps)),
  );
  const relocationFee =
    placementDraft && !placementDraft.isNewPlacement && hasTransformChanged
      ? baseRelocationCost
      : 0;
  const canAffordRelocation = snapshot.money >= relocationFee;
  const canConfirmPlacement = !isPlacementInvalid && canAffordRelocation;

  const viewLabel =
    placementView === 'top'
      ? text.placement.viewTopLabel
      : placementView === 'iso'
        ? text.placement.viewIsoLabel
        : text.placement.viewSideLabel;

  const containerStyle: React.CSSProperties = position
    ? {
        left: `${position.x}px`,
        top: `${position.y}px`,
        maxWidth: 'calc(100vw - 16px - var(--sal) - var(--sar))',
        transform: hudScale !== 1 ? `scale(${hudScale})` : undefined,
        transformOrigin: 'top left',
      }
    : {
        left: '50%',
        bottom: `calc(${Math.round(36 * hudScale)}px + var(--sab))`,
        maxWidth: 'calc(100vw - 16px - var(--sal) - var(--sar))',
        transform:
          hudScale !== 1 ? `translateX(-50%) scale(${hudScale})` : 'translateX(-50%)',
        transformOrigin: 'bottom center',
      };

  const borderTone = draftId
    ? isPlacementInvalid || !canAffordRelocation
      ? 'border-[#ef4444] bg-[#4e1814]/96 text-[#fff9ef]'
      : 'border-[#f4ba54] bg-[#4e210e]/96 text-[#fff9ef]'
    : 'border-[#2dd4bf] bg-[#134e4a]/96 text-[#f0fdfa]';

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={panelRef}
      style={containerStyle}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
      className={`pointer-events-auto fixed z-40 select-none rounded-xl border-2 shadow-2xl ${borderTone} ${
        minimized
          ? 'w-auto max-w-[calc(100vw-16px)]'
          : 'w-[min(760px,calc(100vw-16px))]'
      }`}
    >
      {/* Cabecera arrastrable: conserva ubicación, estado minimizado y pestaña */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className={`flex cursor-grab touch-none items-center justify-between gap-2 px-2.5 py-1.5 active:cursor-grabbing ${
          minimized ? '' : 'border-b border-white/15'
        }`}
        title={
          lang === 'es'
            ? 'Arrastra para mover esta ventana'
            : 'Drag to move this panel'
        }
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <GripHorizontal className="h-4 w-4 shrink-0 opacity-75" />
          <Move className="h-3.5 w-3.5 shrink-0 text-[#5eead4]" />
          <span className="truncate text-xs font-extrabold text-[#ffd54f]">
            {draftId
              ? `${text.placement.title}: ${getMovableObjectName(draftId, lang)}`
              : text.placement.editModeIdleTitle}
          </span>
          <span className="font-mono-tabular hidden rounded-md border border-[#16be7e]/50 bg-[#064e3b] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6ee7b7] sm:inline-flex">
            {text.placement.autoSavedBadge}
          </span>
          {draftId && (
            <span className="font-mono-tabular rounded-md border border-[#fde047]/60 bg-[#78350f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fef08a]">
              {lang === 'es' ? `Nv.${itemLv}` : `Lv.${itemLv}`}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!minimized && (
            <div className="mr-1 flex items-center gap-0.5 rounded-lg bg-black/25 p-0.5">
              <button
                type="button"
                onClick={() => onChangeTab('tools')}
                className={`flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-extrabold transition-all active:scale-[0.97] sm:min-h-[26px] sm:px-1.5 sm:py-0.5 ${
                  activeTab === 'tools'
                    ? 'bg-[#0d9488] text-white'
                    : 'text-[#ccfbf1]/85 hover:bg-white/10'
                }`}
              >
                <Wrench className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {lang === 'es' ? 'Edición' : 'Edit'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('presets')}
                className={`flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-extrabold transition-all active:scale-[0.97] sm:min-h-[26px] sm:px-1.5 sm:py-0.5 ${
                  activeTab === 'presets'
                    ? 'bg-[#0d9488] text-white'
                    : 'text-[#ccfbf1]/85 hover:bg-white/10'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {lang === 'es' ? 'Diseños' : 'Layouts'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('warehouse')}
                className={`flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-extrabold transition-all active:scale-[0.97] sm:min-h-[26px] sm:px-1.5 sm:py-0.5 ${
                  activeTab === 'warehouse'
                    ? 'bg-[#0d9488] text-white'
                    : 'text-[#ccfbf1]/85 hover:bg-white/10'
                }`}
              >
                <Archive className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {lang === 'es' ? 'Almacén' : 'Storage'}
                </span>
                <span className="font-mono-tabular rounded bg-black/35 px-1 text-[9.5px] text-[#fde047]">
                  {totalStored}
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenShop}
            className={`flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[10.5px] font-extrabold transition-all active:scale-[0.97] sm:min-h-[28px] sm:px-2 ${
              shopOpen
                ? 'border-[#fde047] bg-[#d97706] text-white shadow-xs'
                : 'border-[#fbbf24]/60 bg-[#92400e] text-[#fef3c7] hover:bg-[#b45309]'
            }`}
            title={
              shopOpen
                ? lang === 'es'
                  ? 'Cerrar tienda'
                  : 'Close shop'
                : lang === 'es'
                  ? 'Abrir tienda sin salir de edición'
                  : 'Open shop while staying in edit mode'
            }
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
            <span className="hidden sm:inline">
              {lang === 'es' ? 'Tienda' : 'Shop'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMinimized}
            className="flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-black/25 p-1 text-[#fde68a] transition-all hover:bg-white/15 active:scale-95 sm:min-h-[28px] sm:min-w-[28px]"
            title={
              minimized
                ? lang === 'es'
                  ? 'Expandir panel de edición'
                  : 'Expand edit panel'
                : lang === 'es'
                  ? 'Minimizar panel de edición'
                  : 'Minimize edit panel'
            }
            aria-label={minimized ? 'Expand' : 'Minimize'}
          >
            {minimized ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {minimized && editMode && (
            <button
              type="button"
              onClick={onExitEditMode}
              className="flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-xs transition-transform hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.97] sm:min-h-[28px] sm:px-2"
            >
              <Check className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
              <span>{text.placement.doneBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Cuerpo expandido */}
      {!minimized && (
        <div className="flex flex-col gap-1.5 px-2.5 py-2">
          {/* Pestaña 1: Controles de edición (objeto seleccionado o estado libre) */}
          {activeTab === 'tools' && (
            <>
              {draftId && statInfo ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-tabular rounded-md bg-[#064e3b] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6ee7b7]">
                        {`+${bonusTotalPts} ${lang === 'en' ? statInfo.shortStatEn : statInfo.shortStatEs}`}
                      </span>
                      <span className="font-semibold text-[#fde68a]">
                        {lang === 'es'
                          ? `${statInfo.perLevelEs}/nv (${cityLabel})`
                          : `${statInfo.perLevelEn}/lv (${cityLabel})`}
                      </span>
                      {placementDraft?.isNewPlacement ? (
                        <span className="font-mono-tabular rounded-md border border-[#16be7e]/50 bg-[#064e3b] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6ee7b7]">
                          {lang === 'es' ? 'Colocación inicial gratis' : 'First placement free'}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-tabular rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${
                            !hasTransformChanged
                              ? 'border-[#fde047]/40 bg-black/25 text-[#fde68a]'
                              : canAffordRelocation
                                ? 'border-[#fbbf24]/65 bg-[#78350f] text-[#fef08a]'
                                : 'border-[#ef4444]/70 bg-[#7f1d1d] text-[#fecaca]'
                          }`}
                        >
                          {!hasTransformChanged
                            ? lang === 'es'
                              ? `Mover cuesta $${baseRelocationCost} · Sin cambios ($0)`
                              : `Relocate $${baseRelocationCost} · Unchanged ($0)`
                            : canAffordRelocation
                              ? lang === 'es'
                                ? `Reubicación: $${relocationFee}`
                                : `Relocate fee: $${relocationFee}`
                              : lang === 'es'
                                ? `Saldo insuficiente · $${relocationFee}`
                                : `Low funds · $${relocationFee}`}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[#f6d9b3]">
                      {isPlacementInvalid ? (
                        <span className="font-bold text-[#fca5a5]">
                          {placementValidation === 'blocks_path'
                            ? text.placement.blocksPathWarning
                            : placementValidation === 'out_of_bounds'
                              ? lang === 'es'
                                ? 'Zona inválida o solo interior'
                                : 'Invalid zone or indoor-only item'
                              : text.placement.invalidSpaceWarning}
                        </span>
                      ) : !canAffordRelocation ? (
                        <span className="font-bold text-[#fca5a5]">
                          {lang === 'es'
                            ? `Necesitas $${relocationFee} en caja para confirmar`
                            : `Need $${relocationFee} cash to confirm move`}
                        </span>
                      ) : (
                        <span className="font-semibold text-[#a7f3d0]">
                          {lang === 'es'
                            ? '✓ Posición válida · Rota o Confirma'
                            : '✓ Valid position · Rotate or Confirm'}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-2 w-2 rounded-xs bg-[#22c55e]" />
                        {text.placement.freeLegend}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="inline-block h-2 w-2 rounded-xs bg-[#ef4444]" />
                        {text.placement.occupiedLegend}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        runWithTapGuard(`edit_upgrade_${draftId}`, () => onUpgradeObject(draftId), 420)
                      }
                      disabled={nextCost === null || !canAffordUpgrade}
                      title={
                        lang === 'es'
                          ? `${statInfo.perLevelEs} en ${cityLabel} (máx. Nivel ${MAX_MOVABLE_ITEM_LEVEL})`
                          : `${statInfo.perLevelEn} in ${cityLabel} (max Level ${MAX_MOVABLE_ITEM_LEVEL})`
                      }
                      className={`flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold shadow-xs transition-all sm:min-h-[30px] ${
                        nextCost === null
                          ? 'cursor-default border border-[#fde047]/50 bg-[#78350f]/80 text-[#fef08a]'
                          : canAffordUpgrade
                            ? 'cursor-pointer bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-[#2b1105] hover:from-[#fbbf24] hover:to-[#b45309] active:scale-[0.97]'
                            : 'cursor-not-allowed border border-[#f4ba54]/30 bg-black/30 text-[#f6d9b3]/55'
                      }`}
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono-tabular">
                        {nextCost === null
                          ? lang === 'es'
                            ? `Niv. Máx ${MAX_MOVABLE_ITEM_LEVEL}`
                            : `Max Lv. ${MAX_MOVABLE_ITEM_LEVEL}`
                          : lang === 'es'
                            ? `Mejorar Nv.${itemLv + 1} · $${nextCost.toLocaleString()}`
                            : `Upgrade Lv.${itemLv + 1} · $${nextCost.toLocaleString()}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        runWithTapGuard(`edit_store_${draftId}`, () => onStoreObject(draftId), 420)
                      }
                      disabled={!canAffordStore}
                      title={
                        canAffordStore
                          ? lang === 'es'
                            ? `Guardar en inventario (conserva Nivel ${itemLv})`
                            : `Store in inventory (preserves Level ${itemLv})`
                          : lang === 'es'
                            ? `Fondos insuficientes: necesitas $${STORE_ITEM_FEE_USD} para almacenar`
                            : `Insufficient funds: need $${STORE_ITEM_FEE_USD} to store`
                      }
                      className={`flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold shadow-xs transition-all sm:min-h-[30px] ${
                        canAffordStore
                          ? 'cursor-pointer border-[#f59e0b]/70 bg-[#78350f] text-[#fef3c7] hover:bg-[#92400e] active:scale-[0.97]'
                          : 'cursor-not-allowed border-[#ef4444]/45 bg-[#451a14]/70 text-[#fca5a5]/75'
                      }`}
                    >
                      <Archive className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono-tabular">
                        {STORE_ITEM_FEE_USD > 0
                          ? canAffordStore
                            ? lang === 'es'
                              ? `Almacenar · $${STORE_ITEM_FEE_USD}`
                              : `Store · $${STORE_ITEM_FEE_USD}`
                            : lang === 'es'
                              ? `Almacenar · $${STORE_ITEM_FEE_USD} (Sin saldo)`
                              : `Store · $${STORE_ITEM_FEE_USD} (Low funds)`
                          : lang === 'es'
                            ? 'Almacenar'
                            : 'Store'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onCycleView}
                      title={text.placement.switchViewTitle}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#38bdf8]/55 bg-[#0e4f68] px-2.5 py-1.5 text-xs font-bold text-[#e0f2fe] transition-all hover:bg-[#156d89] active:scale-[0.97] sm:min-h-[30px] sm:px-2"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#4ae2cd]" />
                      <span>{viewLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onRotatePlacement}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/55 bg-[#703318] px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-all hover:bg-[#843d1d] active:scale-[0.97] sm:min-h-[30px] sm:px-2"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>{text.placement.rotateBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        runWithTapGuard(
                          `edit_confirm_${draftId}`,
                          onConfirmPlacement,
                          450,
                        )
                      }
                      disabled={!canConfirmPlacement}
                      title={
                        !canAffordRelocation
                          ? lang === 'es'
                            ? `Fondos insuficientes: necesitas $${relocationFee}`
                            : `Insufficient funds: need $${relocationFee}`
                          : relocationFee > 0
                            ? lang === 'es'
                              ? `Confirmar reubicación por $${relocationFee}`
                              : `Confirm relocation for $${relocationFee}`
                            : undefined
                      }
                      className={`flex min-h-[36px] items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-extrabold shadow-xs transition-all sm:min-h-[30px] sm:px-2.5 ${
                        !canConfirmPlacement
                          ? 'cursor-not-allowed border border-[#ef4444]/60 bg-[#7f1d1d]/80 text-[#fecaca]'
                          : 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.97]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span className="font-mono-tabular">
                        {relocationFee > 0
                          ? `${text.placement.confirmBtn} · $${relocationFee}`
                          : text.placement.confirmBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onCancelPlacement}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffcf5]/15 px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-all hover:bg-[#fffcf5]/25 active:scale-[0.97] sm:min-h-[30px] sm:px-2"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{text.placement.cancelBtn}</span>
                    </button>

                    {editMode && (
                      <button
                        type="button"
                        onClick={onExitEditMode}
                        className="min-h-[36px] cursor-pointer rounded-lg border border-[#2dd4bf]/60 bg-[#0f766e] px-2.5 py-1.5 text-xs font-extrabold text-white transition-all hover:bg-[#115e59] active:scale-[0.97] sm:min-h-[30px]"
                      >
                        {text.placement.doneBtn}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10.5px] text-[#ccfbf1]">
                    {text.placement.editModeIdleHint}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        runWithTapGuard('edit_store_all', onStoreAllObjects, 600)
                      }
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#f59e0b]/60 bg-[#d97706] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition-all hover:bg-[#b45309] active:scale-[0.97] sm:min-h-[30px]"
                      title={
                        lang === 'es'
                          ? 'Guardar todos los objetos colocados en el Almacén'
                          : 'Save all placed objects to Warehouse'
                      }
                    >
                      <Archive className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {lang === 'es'
                          ? 'Guardar todo en el almacén'
                          : 'Save all to Warehouse'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onCycleView}
                      title={text.placement.switchViewTitle}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#5eead4]/50 bg-[#0e4f68] px-2.5 py-1.5 text-xs font-bold text-[#e0f2fe] transition-all hover:bg-[#156d89] active:scale-[0.97] sm:min-h-[30px]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#4ae2cd]" />
                      <span>
                        {text.placement.viewBtnPrefix}: {viewLabel}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onExitEditMode}
                      className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-transform hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.97] sm:min-h-[30px]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{text.placement.doneBtn}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tira rápida del almacén visible también en pestaña Edición cuando hay objetos guardados */}
              {!draftId && storedGroups.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto rounded-lg border border-[#5eead4]/30 bg-[#042f2e]/75 px-2 py-1">
                  <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-extrabold text-[#fde047]">
                    <Archive className="h-3 w-3" />
                    <span>
                      {lang === 'es'
                        ? `Almacén (${totalStored}):`
                        : `Warehouse (${totalStored}):`}
                    </span>
                  </span>
                  {storedGroups.map((group) => (
                    <button
                      key={group.key}
                      type="button"
                      onClick={() => onPlaceStoredObject(group.instanceIds[0])}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#2dd4bf]/50 bg-[#115e59] px-2 py-0.5 text-[10px] font-bold text-[#ecfdf5] transition-colors hover:bg-[#0d9488]"
                    >
                      <span>{getMovableObjectName(group.baseId, lang)}</span>
                      <span className="font-mono-tabular rounded bg-black/30 px-1 text-[9.5px] font-extrabold text-[#fde047]">
                        Nv.{group.level}
                      </span>
                      <span className="font-mono-tabular rounded bg-[#d97706] px-1 text-[9.5px] font-extrabold text-white">
                        x{group.instanceIds.length}
                      </span>
                      <span className="text-[#6ee7b7]">
                        {lang === 'es' ? '+ Colocar' : '+ Place'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Pestaña 2: Presets rápidos de distribución (Diseño 1, 2, 3) */}
          {activeTab === 'presets' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-extrabold text-[#99f6e4]">
                  {text.placement.presetLabel}
                </span>
                {LAYOUT_PRESET_SLOTS.map((slotId) => {
                  const isActive = snapshot.activeLayoutPreset === slotId;
                  const isSaved = Boolean(snapshot.layoutPresets[slotId]);
                  return (
                    <div
                      key={slotId}
                      className={`inline-flex items-center overflow-hidden rounded-lg border text-[11px] font-bold ${
                        isActive
                          ? 'border-[#fde047] bg-[#0d9488] text-white'
                          : 'border-[#5eead4]/40 bg-[#115e59] text-[#ccfbf1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          runWithTapGuard(`edit_apply_preset_${slotId}`, () => onApplyPreset(slotId), 500)
                        }
                        title={text.placement.applyPresetTitle.replace('{n}', String(slotId))}
                        className="flex cursor-pointer items-center gap-1 px-2.5 py-1 transition-colors hover:bg-white/10"
                      >
                        <span>{text.placement.presetSlot.replace('{n}', String(slotId))}</span>
                        {isSaved && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#fde047]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runWithTapGuard(`edit_save_preset_${slotId}`, () => onSavePreset(slotId), 500)
                        }
                        title={text.placement.savePresetTitle.replace('{n}', String(slotId))}
                        className="flex cursor-pointer items-center gap-0.5 border-l border-[#5eead4]/35 bg-[#042f2e]/70 px-2 py-1 text-[10px] font-extrabold text-[#fde047] transition-colors hover:bg-[#042f2e]"
                      >
                        <Bookmark className="h-3 w-3" />
                        <span>{text.placement.saveShort}</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onCycleView}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#5eead4]/50 bg-[#0e4f68] px-2.5 py-1 text-xs font-bold text-[#e0f2fe] hover:bg-[#156d89]"
                >
                  <Eye className="h-3.5 w-3.5 text-[#4ae2cd]" />
                  <span>{viewLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={onExitEditMode}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1 text-xs font-extrabold text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{text.placement.doneBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* Pestaña 3: Inventario completo del almacén */}
          {activeTab === 'warehouse' && (
            <div className="flex flex-col gap-1.5">
              {storedGroups.length === 0 ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/20 px-2.5 py-1.5 text-[11px] text-[#ccfbf1]">
                  <span>
                    {lang === 'es'
                      ? 'No tienes muebles u objetos en el almacén ahora mismo.'
                      : 'You have no furniture or objects in storage right now.'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="shrink-0 cursor-pointer rounded-lg bg-[#d97706] px-2 py-1 text-[10.5px] font-extrabold text-white hover:bg-[#b45309]"
                  >
                    {lang === 'es' ? 'Ir a la Tienda' : 'Open Shop'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 max-h-24 overflow-y-auto rounded-lg border border-[#5eead4]/30 bg-[#042f2e]/75 p-1.5">
                  {storedGroups.map((group) => (
                    <button
                      key={group.key}
                      type="button"
                      onClick={() => onPlaceStoredObject(group.instanceIds[0])}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#2dd4bf]/50 bg-[#115e59] px-2 py-1 text-[10.5px] font-bold text-[#ecfdf5] transition-colors hover:bg-[#0d9488]"
                    >
                      <span>{getMovableObjectName(group.baseId, lang)}</span>
                      <span className="font-mono-tabular rounded bg-black/30 px-1 text-[9.5px] font-extrabold text-[#fde047]">
                        Nv.{group.level}
                      </span>
                      <span className="font-mono-tabular rounded bg-[#d97706] px-1 text-[9.5px] font-extrabold text-white">
                        x{group.instanceIds.length}
                      </span>
                      <span className="text-[#6ee7b7]">
                        {lang === 'es' ? '+ Colocar' : '+ Place'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={onStoreAllObjects}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f59e0b]/60 bg-[#d97706] px-2.5 py-1 text-xs font-extrabold text-white hover:bg-[#b45309]"
                >
                  <Archive className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === 'es'
                      ? 'Guardar todo en el almacén'
                      : 'Save all to Warehouse'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onExitEditMode}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1 text-xs font-extrabold text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{text.placement.doneBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

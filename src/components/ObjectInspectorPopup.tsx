import React from 'react';
import { Archive, ArrowUpCircle, Move, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getMovableObjectName } from '../i18n/translations';
import {
  BakerySnapshot,
  getBaseMovableId,
  getMovableItemStatPoints,
  getMovableItemUpgradeCost,
  getMovableRelocationCost,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  STORE_ITEM_FEE_USD,
} from '../types/bakery';
import { ShopItemIllustration } from './CatalogIllustrations';

interface ObjectInspectorPopupProps {
  objectId: MovableObjectId;
  anchor: { x: number; y: number } | null;
  snapshot: BakerySnapshot;
  onUpgrade: (objectId: MovableObjectId) => void;
  onMove: (objectId: MovableObjectId) => void;
  onStore: (objectId: MovableObjectId) => void;
  onClose: () => void;
}

export const ObjectInspectorPopup: React.FC<ObjectInspectorPopupProps> = ({
  objectId,
  anchor,
  snapshot,
  onUpgrade,
  onMove,
  onStore,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const baseId = getBaseMovableId(objectId);
  const itemName = getMovableObjectName(objectId, lang);

  const curLv = Math.max(
    1,
    Math.min(
      MAX_MOVABLE_ITEM_LEVEL,
      snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[objectId] ?? 1,
    ),
  );
  const ptsInfo = getMovableItemStatPoints(objectId, curLv);
  const upgradeCost = getMovableItemUpgradeCost(objectId, curLv);
  const statLabel = lang === 'es' ? ptsInfo.shortStatEs : ptsInfo.shortStatEn;
  const canAffordUpgrade = upgradeCost !== null && snapshot.money >= upgradeCost;

  const canStore = snapshot.money >= STORE_ITEM_FEE_USD;
  const relocationFee = getMovableRelocationCost(objectId);
  const canAffordRelocate = snapshot.money >= relocationFee;
  const iconItemId: MovableObjectId =
    baseId === 'zone_coffee_bar'
      ? 'machEspressoBarista'
      : baseId === 'zone_cold_pastry_case'
        ? 'objGlassPastryCase'
        : baseId === 'zone_vip_tables'
          ? 'objCushionedBooth'
          : baseId === 'decorFloralArch'
            ? 'ornAromaticFlowerPlanter'
            : baseId;

  // Contar cuántos artículos del mismo tipo y nivel hay ya guardados en el Almacén
  const allStoredIds: MovableObjectId[] = Array.from(
    new Set<MovableObjectId>([
      ...(snapshot.storedShopItems ?? []),
      ...(snapshot.storedMovableObjects ?? []),
    ]),
  );
  const storedSameTypeAndLevelCount = allStoredIds.filter((id) => {
    const lv = Math.max(
      1,
      Math.min(
        MAX_MOVABLE_ITEM_LEVEL,
        snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[id] ?? 1,
      ),
    );
    return getBaseMovableId(id) === baseId && lv === curLv;
  }).length;

  const progressPct = Math.round((curLv / MAX_MOVABLE_ITEM_LEVEL) * 100);

  // Calcular posición flotante cerca del objeto tocado, estrictamente dentro de 100dvh / 100vw
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
  const cardW = Math.min(276, vw - 20);
  const cardH = Math.min(188, Math.max(130, vh - 116));

  let left = Math.round((vw - cardW) / 2);
  let top = Math.round(vh - cardH - 64);

  if (anchor) {
    left = Math.round(anchor.x - cardW / 2);
    top = Math.round(anchor.y - cardH - 18);
    // Si quedaría muy arriba (tapando el HUD superior), colocarlo justo debajo del objeto
    if (top < 64) {
      top = Math.round(anchor.y + 18);
    }
  }

  left = Math.max(10, Math.min(vw - cardW - 10, left));
  top = Math.max(54, Math.min(vh - cardH - 44, top));

  return (
    <div
      className="bakery-scroll pointer-events-auto fixed z-30 max-h-[calc(100dvh-96px)] overflow-y-auto rounded-2xl border-2 border-[#f4ba54] bg-[#4a200e] p-2.5 text-[#fff9ef] shadow-[0_12px_30px_rgba(24,8,2,0.55)]"
      style={{ left, top, width: cardW }}
    >
      {/* Cabecera: ilustración SVG, nombre, nivel y cerrar */}
      <div className="flex items-start justify-between gap-2">
        <ShopItemIllustration itemId={iconItemId} className="h-9 w-9 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-extrabold text-[#ffd54f]">{itemName}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            <span className="font-mono-tabular inline-flex items-center rounded border border-[#fde047]/55 bg-[#78350f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fef08a]">
              {lang === 'es' ? `Nv. ${curLv} / ${MAX_MOVABLE_ITEM_LEVEL}` : `Lv. ${curLv} / ${MAX_MOVABLE_ITEM_LEVEL}`}
            </span>
            <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded bg-[#065f46]/85 px-1.5 py-0.5 text-[10px] font-bold text-[#a7f3d0]">
              <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#34d399]" />
              <span>
                +{ptsInfo.currentPts} {statLabel}
              </span>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 cursor-pointer rounded-md p-1 text-[#f6d9b3] hover:bg-white/15"
          aria-label={text.common.close}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Barra compacta de progreso Nv. 1 -> 25 */}
      <div className="mt-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/35">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#fde047]"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-semibold text-[#f6d9b3]">
          <span>
            {ptsInfo.nextPts !== null
              ? lang === 'es'
                ? `Siguiente nivel: +${ptsInfo.currentPts} pts → +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
                : `Next level: +${ptsInfo.currentPts} pts → +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
              : lang === 'es'
                ? `Nivel máximo alcanzado (+${ptsInfo.maxPts} pts máx.)`
                : `Max level reached (+${ptsInfo.maxPts} pts max)`}
          </span>
        </div>
      </div>

      {/* Botón principal MEJORAR ($Cost) */}
      <button
        type="button"
        onClick={() => onUpgrade(objectId)}
        disabled={upgradeCost === null || !canAffordUpgrade}
        className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold shadow-xs transition-colors ${
          upgradeCost === null
            ? 'cursor-default border border-[#fde047]/45 bg-[#78350f] text-[#fef08a]'
            : canAffordUpgrade
              ? 'cursor-pointer bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#2b1105] hover:from-[#fcd34d] hover:to-[#b45309]'
              : 'cursor-not-allowed bg-black/30 text-[#f6d9b3]/50'
        }`}
      >
        <ArrowUpCircle className="h-3.5 w-3.5 shrink-0" />
        <span className="font-mono-tabular">
          {upgradeCost === null
            ? lang === 'es'
              ? `MÁXIMO · +${ptsInfo.maxPts} pts`
              : `MAX · +${ptsInfo.maxPts} pts`
            : lang === 'es'
              ? `MEJORAR ($${upgradeCost.toLocaleString()}) · +${ptsInfo.deltaPts} pts`
              : `UPGRADE ($${upgradeCost.toLocaleString()}) · +${ptsInfo.deltaPts} pts`}
        </span>
      </button>

      {/* Acciones secundarias: MOVER y ALMACENAR */}
      <div className="mt-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onMove(objectId)}
          title={
            canAffordRelocate
              ? lang === 'es'
                ? `Reubicar en Modo Edición cuesta $${relocationFee}`
                : `Relocating in Edit Mode costs $${relocationFee}`
              : lang === 'es'
                ? `Puedes entrar a Editar, pero confirmar el movimiento cuesta $${relocationFee}`
                : `You can preview moving, but confirming costs $${relocationFee}`
          }
          className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold text-white shadow-xs ${
            canAffordRelocate
              ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] hover:from-[#26d6bf] hover:to-[#0f766e]'
              : 'bg-gradient-to-b from-[#64748b] to-[#475569] hover:from-[#718096] hover:to-[#475569]'
          }`}
        >
          <Move className="h-3 w-3 shrink-0" />
          <span className="font-mono-tabular truncate">
            {lang === 'es' ? `MOVER · $${relocationFee}` : `MOVE · $${relocationFee}`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onStore(objectId)}
          disabled={!canStore}
          title={
            lang === 'es'
              ? 'Retirar del escenario 3D y enviar al Almacén sin perder su nivel'
              : 'Remove from 3D scene and store in Warehouse while keeping its level'
          }
          className={`flex flex-[1.35] items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold shadow-xs transition-colors ${
            canStore
              ? 'cursor-pointer border-[#f4ba54]/55 bg-[#703318] text-[#fff9ef] hover:bg-[#843d1d]'
              : 'cursor-not-allowed border-[#ef4444]/35 bg-[#451a14]/70 text-[#fca5a5]/65'
          }`}
        >
          <Archive className="h-3 w-3 shrink-0 text-[#fde047]" />
          <span className="truncate">
            {lang === 'es'
              ? storedSameTypeAndLevelCount > 0
                ? `ALMACENAR (+1 · x${storedSameTypeAndLevelCount})`
                : 'ALMACENAR'
              : storedSameTypeAndLevelCount > 0
                ? `STORE (+1 · x${storedSameTypeAndLevelCount})`
                : 'STORE'}
          </span>
        </button>
      </div>
    </div>
  );
};

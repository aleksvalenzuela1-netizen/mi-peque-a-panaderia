import React from 'react';
import { Archive, ArrowUpCircle, Move, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getMovableObjectName } from '../i18n/translations';
import {
  BakerySnapshot,
  getBaseMovableId,
  getMovableItemBonusPct,
  getMovableItemUpgradeCost,
  getMovableItemUpgradeStatInfo,
  getShopItemAllInstanceIds,
  isProgressiveArtisanMachine,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  ShopItemId,
  STORE_ITEM_FEE_USD,
} from '../types/bakery';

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
  const curBonusPct = getMovableItemBonusPct(curLv);
  const maxBonusPct = getMovableItemBonusPct(MAX_MOVABLE_ITEM_LEVEL);
  const nextLv = curLv < MAX_MOVABLE_ITEM_LEVEL ? curLv + 1 : null;
  const nextBonusPct = nextLv ? getMovableItemBonusPct(nextLv) : null;
  const deltaPct =
    nextBonusPct !== null ? Math.round((nextBonusPct - curBonusPct) * 10) / 10 : 0;
  const upgradeCost = getMovableItemUpgradeCost(objectId, curLv);
  const statInfo = getMovableItemUpgradeStatInfo(objectId);
  const statLabel = lang === 'es' ? statInfo.shortStatEs : statInfo.shortStatEn;
  const canAffordUpgrade = upgradeCost !== null && snapshot.money >= upgradeCost;

  // Evitar guardar el último Horno Artesanal o la última Vitrina Artesanal colocada
  let isLastEssential = false;
  if (isProgressiveArtisanMachine(baseId)) {
    const allIds = getShopItemAllInstanceIds(baseId as ShopItemId);
    const placedCount = allIds.filter((id) => Boolean(snapshot.placedObjects[id])).length;
    isLastEssential = placedCount <= 1;
  }
  const canStore = !isLastEssential && snapshot.money >= STORE_ITEM_FEE_USD;

  const progressPct = Math.round((curLv / MAX_MOVABLE_ITEM_LEVEL) * 100);

  // Calcular posición flotante cerca del objeto tocado, estrictamente dentro de 100dvh / 100vw
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
  const cardW = Math.min(264, vw - 20);
  const cardH = Math.min(182, Math.max(130, vh - 116));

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
      {/* Cabecera: nombre, nivel y cerrar */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-extrabold text-[#ffd54f]">{itemName}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            <span className="font-mono-tabular inline-flex items-center rounded border border-[#fde047]/55 bg-[#78350f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fef08a]">
              {lang === 'es' ? `Nv. ${curLv} / ${MAX_MOVABLE_ITEM_LEVEL}` : `Lv. ${curLv} / ${MAX_MOVABLE_ITEM_LEVEL}`}
            </span>
            <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded bg-[#065f46]/85 px-1.5 py-0.5 text-[10px] font-bold text-[#a7f3d0]">
              <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#34d399]" />
              <span>
                {statLabel}: +{curBonusPct}%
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

      {/* Barra compacta de progreso Nv. 1 -> 25 (+20% máx.) */}
      <div className="mt-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/35">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#fde047]"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-semibold text-[#f6d9b3]">
          <span>
            {nextBonusPct !== null
              ? lang === 'es'
                ? `Siguiente mejora: +${curBonusPct}% → +${nextBonusPct}% (+${deltaPct}%)`
                : `Next upgrade: +${curBonusPct}% → +${nextBonusPct}% (+${deltaPct}%)`
              : lang === 'es'
                ? `Nivel máximo alcanzado (+${maxBonusPct}% máx.)`
                : `Max level reached (+${maxBonusPct}% max)`}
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
              ? `MÁXIMO · +${maxBonusPct}%`
              : `MAX · +${maxBonusPct}%`
            : lang === 'es'
              ? `MEJORAR ($${upgradeCost.toLocaleString()}) · +${deltaPct}%`
              : `UPGRADE ($${upgradeCost.toLocaleString()}) · +${deltaPct}%`}
        </span>
      </button>

      {/* Acciones secundarias: MOVER y GUARDAR / ALMACENAR */}
      <div className="mt-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onMove(objectId)}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2 py-1 text-[10.5px] font-bold text-white shadow-xs hover:from-[#26d6bf] hover:to-[#0f766e]"
        >
          <Move className="h-3 w-3 shrink-0" />
          <span>{lang === 'es' ? 'MOVER' : 'MOVE'}</span>
        </button>
        <button
          type="button"
          onClick={() => onStore(objectId)}
          disabled={!canStore}
          title={
            isLastEssential
              ? lang === 'es'
                ? 'Debes mantener al menos 1 instalado (usa MOVER)'
                : 'Keep at least 1 placed (use MOVE)'
              : lang === 'es'
                ? 'Guardar en almacén sin perder su nivel (Nv. 1–25)'
                : 'Store in inventory while keeping its level (Lv. 1–25)'
          }
          className={`flex flex-[1.35] items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold shadow-xs transition-colors ${
            canStore
              ? 'cursor-pointer border-[#f4ba54]/55 bg-[#703318] text-[#fff9ef] hover:bg-[#843d1d]'
              : 'cursor-not-allowed border-[#ef4444]/35 bg-[#451a14]/70 text-[#fca5a5]/65'
          }`}
        >
          <Archive className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {lang === 'es' ? 'ALMACENAR' : 'STORE'}
          </span>
        </button>
      </div>
    </div>
  );
};

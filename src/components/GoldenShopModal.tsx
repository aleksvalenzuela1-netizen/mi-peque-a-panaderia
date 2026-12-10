/**
 * @file GoldenShopModal.tsx
 * @description Ventana "Tienda de la Panadería" ordenada con pestañas claras sin recortes:
 * 1) Mobiliario (Mesa de Café, mesas, asientos, cabinas y barras)
 * 2) Máquinas (Hornos, cafeteras, batidoras y vitrinas)
 * 3) Utensilios (Objetos útiles y herramientas de trabajo)
 * 4) Decoración (Adornos, cuadros, plantas y estilos de suelo)
 * 5) Especiales (Artículos VIP, tickets y bonos internos del juego, 100% libre de enlaces externos/PayPal)
 * 6) Almacén (Todos los objetos guardados del escenario 3D agrupados por tipo y nivel, con ilustración,
 *    nombre, nivel, cantidad y botón directo "Colocar" para sacarlos al escenario 3D)
 */

import React, { useEffect, useState } from 'react';
import {
  Archive,
  Armchair,
  ArrowUpCircle,
  BadgePlus,
  Check,
  Clapperboard,
  Factory,
  Flower2,
  Gem,
  Layers,
  Lock,
  MapPin,
  Move,
  ShoppingBag,
  Ticket,
  Tv,
  Wrench,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getGoldenRewardText,
  getMovableObjectName,
  getShopItemText,
} from '../i18n/translations';
import {
  AdRewardType,
  BakerySnapshot,
  FLOOR_STYLES_CATALOG,
  FloorStyleConfig,
  FloorStyleId,
  getBaseMovableId,
  getMovableItemStatPoints,
  getMovableItemUpgradeCost,
  getNextArtisanMachineUnlockLevel,
  getShopItemAllInstanceIds,
  getShopItemLevelCap,
  getShopItemMaxQuantity,
  GOLDEN_SHOP_CATALOG,
  GoldenRewardConfig,
  GoldenRewardId,
  isProgressiveArtisanMachine,
  isShopItemId,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  SHOP_ITEMS_CATALOG,
  ShopItemConfig,
  ShopItemId,
} from '../types/bakery';
import { runWithTapGuard } from '../utils/tapGuard';
import { ShopItemIllustration } from './CatalogIllustrations';

export type ShopCategoryTab =
  | 'seating'
  | 'walls'
  | 'machines'
  | 'tools'
  | 'ornaments'
  | 'vip'
  | 'storage'
  | 'paypal'
  | 'coins';

type PrimaryShopTab =
  | 'seating'
  | 'walls'
  | 'machines'
  | 'tools'
  | 'ornaments'
  | 'vip'
  | 'storage';
type QuickFilterMode = 'all' | 'owned' | 'available';

export interface StoredObjectGroup {
  key: string;
  baseId: MovableObjectId;
  level: number;
  instanceIds: MovableObjectId[];
}

export function buildStoredObjectGroups(
  snapshot: BakerySnapshot,
): StoredObjectGroup[] {
  const rawStored: MovableObjectId[] = Array.from(
    new Set<MovableObjectId>([
      ...(snapshot.storedShopItems ?? []),
      ...(snapshot.storedMovableObjects ?? []),
    ]),
  ).filter((id) => !snapshot.placedObjects[id]);

  // Agrupar respetando el límite máximo para que el almacén nunca muestre más de lo realmente colocable
  const baseStoredCounts = new Map<string, number>();
  const validStored: MovableObjectId[] = [];

  for (const id of rawStored) {
    const baseId = getBaseMovableId(id);
    const maxQty = isShopItemId(baseId)
      ? getShopItemMaxQuantity(baseId as ShopItemId)
      : 99;
    const placedCount = Object.keys(snapshot.placedObjects).filter(
      (pid) => getBaseMovableId(pid as MovableObjectId) === baseId,
    ).length;
    const availableSlotCount = Math.max(0, maxQty - placedCount);
    const curBaseCount = baseStoredCounts.get(baseId) ?? 0;

    if (curBaseCount < availableSlotCount) {
      baseStoredCounts.set(baseId, curBaseCount + 1);
      validStored.push(id);
    }
  }

  const map = new Map<string, StoredObjectGroup>();
  for (const id of validStored) {
    const baseId = getBaseMovableId(id);
    const level = Math.max(
      1,
      Math.min(
        MAX_MOVABLE_ITEM_LEVEL,
        snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[id] ?? 1,
      ),
    );
    const key = `${baseId}__lv_${level}`;
    const existing = map.get(key);
    if (existing) {
      existing.instanceIds.push(id);
    } else {
      map.set(key, {
        key,
        baseId,
        level,
        instanceIds: [id],
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    return a.baseId.localeCompare(b.baseId);
  });
}

interface GoldenShopModalProps {
  snapshot: BakerySnapshot;
  initialTab?: ShopCategoryTab;
  onClose: () => void;
  onRedeem: (rewardId: GoldenRewardId) => void;
  onBuyShopItem: (itemId: ShopItemId) => void;
  onReplaceWallItem?: (
    existingWallId: MovableObjectId,
    newWallBaseId: ShopItemId,
  ) => void;
  onStartMoveItem: (itemId: MovableObjectId) => void;
  onStoreItem: (itemId: MovableObjectId) => void;
  onPlaceStoredItem: (itemId: MovableObjectId) => void;
  onUpgradeItem: (itemId: MovableObjectId) => void;
  onSelectFloorStyle?: (styleId: FloorStyleId) => void;
  onWatchAd: (adType: AdRewardType) => void;
  keepEditPanelVisible?: boolean;
}

function normalizeShopTab(tab?: ShopCategoryTab): PrimaryShopTab {
  if (tab === 'walls') return 'walls';
  if (tab === 'machines') return 'machines';
  if (tab === 'tools') return 'tools';
  if (tab === 'ornaments') return 'ornaments';
  if (tab === 'storage') return 'storage';
  if (tab === 'vip' || tab === 'paypal' || tab === 'coins') return 'vip';
  return 'seating';
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

const FURNITURE_BAR_IDS: ReadonlySet<ShopItemId> = new Set<ShopItemId>([
  'objCutleryCondimentBar',
  'objPastryDisplayIsland',
  'objPackagingStation',
]);

const MACHINE_EXTRA_IDS: ReadonlySet<ShopItemId> = new Set<ShopItemId>([
  'objGlassPastryCase',
]);

const FURNITURE_ORDER: ShopItemId[] = [
  'objCafeTable',
  'objOakBistroTable',
  'objRoundCafeTable',
  'objCushionedBooth',
  'objCornerBench',
  'objCutleryCondimentBar',
  'objPastryDisplayIsland',
  'objPackagingStation',
];

export const GoldenShopModal: React.FC<GoldenShopModalProps> = ({
  snapshot,
  initialTab = 'seating',
  onClose,
  onRedeem,
  onBuyShopItem,
  onReplaceWallItem,
  onStartMoveItem,
  onPlaceStoredItem,
  onUpgradeItem,
  onSelectFloorStyle,
  onWatchAd,
  keepEditPanelVisible = false,
}) => {
  const { lang, text } = useLanguage();
  const t = text.shop;
  const c = text.common;

  const [activeTab, setActiveTab] = useState<PrimaryShopTab>(() =>
    normalizeShopTab(initialTab),
  );
  const [filterMode, setFilterMode] = useState<QuickFilterMode>('all');
  const [previewWallId, setPreviewWallId] = useState<ShopItemId | null>(
    'wallArtisanBrick',
  );
  const [replaceTargetWallId, setReplaceTargetWallId] =
    useState<MovableObjectId | ''>('');

  useEffect(() => {
    setActiveTab(normalizeShopTab(initialTab));
    setFilterMode('all');
  }, [initialTab]);

  // Agrupación completa del Almacén por (tipo, nivel)
  const storedGroups = buildStoredObjectGroups(snapshot);
  const totalStoredItemsCount = storedGroups.reduce(
    (acc, g) => acc + g.instanceIds.length,
    0,
  );

  // 1) Mobiliario: Mesa de Café, mesas, asientos, cabinas y barras (excluye artículos exclusivos VIP)
  const furnitureItems = SHOP_ITEMS_CATALOG.filter(
    (item) => !item.vipOnly && (item.isSeating || FURNITURE_BAR_IDS.has(item.id)),
  ).sort((a, b) => {
    const ia = FURNITURE_ORDER.indexOf(a.id);
    const ib = FURNITURE_ORDER.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  // 1b) Paredes: 5 acabados arquitectónicos 3D con costos en dinero ($) (excluye paredes exclusivas VIP)
  const wallItems = SHOP_ITEMS_CATALOG.filter(
    (item) => !item.vipOnly && item.category === 'wall',
  );

  // Paredes actualmente colocadas en la panadería (para opción de reemplazo en el lugar)
  const placedWallInstanceIds = (
    Object.keys(snapshot.placedObjects) as MovableObjectId[]
  ).filter((pid) => {
    const base = getBaseMovableId(pid);
    return wallItems.some((w) => w.id === base);
  });

  // 2) Máquinas: Hornos, cafeteras, batidoras y vitrinas
  const machineItems = SHOP_ITEMS_CATALOG.filter(
    (item) => !item.vipOnly && (item.category === 'machine' || MACHINE_EXTRA_IDS.has(item.id)),
  );

  // 3) Utensilios: Objetos útiles y herramientas de trabajo
  const toolItems = SHOP_ITEMS_CATALOG.filter(
    (item) =>
      !item.vipOnly &&
      item.category === 'tool' &&
      !item.isSeating &&
      !FURNITURE_BAR_IDS.has(item.id) &&
      !MACHINE_EXTRA_IDS.has(item.id),
  );

  // 4) Decoración: Adornos, cuadros, plantas y estilos de suelo
  const ornamentItems = SHOP_ITEMS_CATALOG.filter(
    (item) => !item.vipOnly && item.category === 'ornament',
  );

  // 5) Especiales: Artículos VIP, tickets y bonos internos del juego
  const specialItems = GOLDEN_SHOP_CATALOG;

  const isShopItemOwned = (item: ShopItemConfig): boolean => {
    const allIds = getShopItemAllInstanceIds(item.id);
    return allIds.some(
      (id) =>
        snapshot.ownedShopItems.includes(id) ||
        Boolean(snapshot.placedObjects[id]) ||
        (snapshot.storedShopItems?.includes(id) ?? false),
    );
  };

  const isFloorOwned = (floor: FloorStyleConfig): boolean => {
    return (
      floor.costMoney <= 0 ||
      (snapshot.unlockedFloorStyles ?? ['classic_checker']).includes(floor.id)
    );
  };

  const isSpecialOwned = (item: GoldenRewardConfig): boolean => {
    if (item.category === 'boost') {
      return getActiveBoostSeconds(item.id) > 0;
    }
    return snapshot.unlockedRewards.includes(item.id);
  };

  const getActiveBoostSeconds = (id: GoldenRewardId): number => {
    if (id === 'doubleRevenueBoost') return snapshot.activeBoosts.doubleRevenue;
    if (id === 'turboOvenBoost') return snapshot.activeBoosts.turboOven;
    if (id === 'vipMagnetBoost') return snapshot.activeBoosts.vipMagnet;
    return 0;
  };

  const filterShopList = (list: ShopItemConfig[]): ShopItemConfig[] => {
    if (filterMode === 'owned') return list.filter(isShopItemOwned);
    if (filterMode === 'available') return list.filter((it) => !isShopItemOwned(it));
    return list;
  };

  const filterFloorList = (list: FloorStyleConfig[]): FloorStyleConfig[] => {
    if (filterMode === 'owned') return list.filter(isFloorOwned);
    if (filterMode === 'available') return list.filter((f) => !isFloorOwned(f));
    return list;
  };

  const filterSpecialList = (list: GoldenRewardConfig[]): GoldenRewardConfig[] => {
    if (filterMode === 'owned') return list.filter(isSpecialOwned);
    if (filterMode === 'available') return list.filter((it) => !isSpecialOwned(it));
    return list;
  };

  const getTabCounts = (): { all: number; owned: number; available: number } => {
    if (activeTab === 'seating') {
      const owned = furnitureItems.filter(isShopItemOwned).length;
      return {
        all: furnitureItems.length,
        owned,
        available: furnitureItems.length - owned,
      };
    }
    if (activeTab === 'walls') {
      const owned = wallItems.filter(isShopItemOwned).length;
      return {
        all: wallItems.length,
        owned,
        available: wallItems.length - owned,
      };
    }
    if (activeTab === 'machines') {
      const owned = machineItems.filter(isShopItemOwned).length;
      return {
        all: machineItems.length,
        owned,
        available: machineItems.length - owned,
      };
    }
    if (activeTab === 'tools') {
      const owned = toolItems.filter(isShopItemOwned).length;
      return {
        all: toolItems.length,
        owned,
        available: toolItems.length - owned,
      };
    }
    if (activeTab === 'ornaments') {
      const total = ornamentItems.length + FLOOR_STYLES_CATALOG.length;
      const owned =
        ornamentItems.filter(isShopItemOwned).length +
        FLOOR_STYLES_CATALOG.filter(isFloorOwned).length;
      return {
        all: total,
        owned,
        available: total - owned,
      };
    }
    if (activeTab === 'storage') {
      return {
        all: totalStoredItemsCount,
        owned: totalStoredItemsCount,
        available: 0,
      };
    }
    const owned = specialItems.filter(isSpecialOwned).length;
    return {
      all: specialItems.length,
      owned,
      available: specialItems.length - owned,
    };
  };

  const tabCounts = getTabCounts();

  const renderStoredGroupCard = (group: StoredObjectGroup) => {
    const primaryId = group.instanceIds[0];
    const itemName = getMovableObjectName(group.baseId, lang);
    const ptsInfo = getMovableItemStatPoints(primaryId, group.level);
    const nextUpgradeCost = getMovableItemUpgradeCost(primaryId, group.level);
    const canAffordUpgrade =
      nextUpgradeCost !== null && snapshot.money >= nextUpgradeCost;
    const count = group.instanceIds.length;

    return (
      <div
        key={group.key}
        className="flex flex-col justify-between rounded-xl border-2 border-[#f59e0b]/60 bg-[#fffbeb] p-2.5 shadow-2xs transition-colors hover:border-[#d97706]"
      >
        {/* Cabecera: Ilustración SVG + Nombre + Nivel + Cantidad */}
        <div className="flex items-center gap-2">
          <ShopItemIllustration
            itemId={group.baseId}
            className="h-11 w-11 shrink-0 rounded-xl shadow-2xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <h4
                title={itemName}
                className="truncate text-xs font-extrabold leading-tight text-[#361c10]"
              >
                {itemName}
              </h4>
              <span className="font-mono-tabular shrink-0 rounded-md bg-[#d97706] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-2xs">
                x{count}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="font-mono-tabular inline-flex items-center rounded border border-[#d97706]/50 bg-[#fef3c7] px-1.5 py-0.25 text-[9.5px] font-extrabold text-[#92400e]">
                {lang === 'es'
                  ? `Nivel ${group.level}/${MAX_MOVABLE_ITEM_LEVEL}`
                  : `Level ${group.level}/${MAX_MOVABLE_ITEM_LEVEL}`}
              </span>
              <span className="font-mono-tabular inline-flex items-center rounded border border-[#0d9488]/45 bg-[#ccfbf1] px-1.5 py-0.25 text-[9.5px] font-extrabold text-[#0f766e]">
                {lang === 'es'
                  ? count === 1
                    ? '1 guardado'
                    : `${count} guardados`
                  : `${count} stored`}
              </span>
            </div>
          </div>
        </div>

        {/* Línea única de beneficio en puntos */}
        <div className="mt-1.5 flex items-center justify-between gap-1 rounded-lg border border-[#059669]/30 bg-white/85 px-2 py-1 text-[10px] font-extrabold text-[#047857]">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <BadgePlus className="h-2.5 w-2.5 shrink-0 text-[#059669]" />
            <span className="truncate">
              +{ptsInfo.currentPts}{' '}
              {lang === 'es' ? ptsInfo.shortStatEs : ptsInfo.shortStatEn}
            </span>
          </span>
          {ptsInfo.nextPts !== null && (
            <span className="font-mono-tabular shrink-0 text-[9px] font-bold text-[#0f766e]">
              → +{ptsInfo.nextPts} pts
            </span>
          )}
        </div>

        {/* Botones de acción: Colocar directo al escenario 3D + Mejorar nivel */}
        <div className="mt-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              runWithTapGuard(`shop_place_stored_${primaryId}`, () => onPlaceStoredItem(primaryId), 400)
            }
            className="flex h-7 flex-[1.4] cursor-pointer items-center justify-center gap-1 truncate rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 text-[10.5px] font-extrabold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
          >
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {lang === 'es'
                ? count > 1
                  ? `Colocar (${count})`
                  : 'Colocar en 3D'
                : count > 1
                  ? `Place (${count})`
                  : 'Place in 3D'}
            </span>
          </button>

          {nextUpgradeCost !== null && (
            <button
              type="button"
              disabled={!canAffordUpgrade}
              onClick={() =>
                runWithTapGuard(`shop_upgrade_stored_${primaryId}`, () => onUpgradeItem(primaryId), 420)
              }
              title={
                lang === 'es'
                  ? `Mejorar a Nv.${group.level + 1} por $${nextUpgradeCost.toLocaleString()}`
                  : `Upgrade to Lv.${group.level + 1} for $${nextUpgradeCost.toLocaleString()}`
              }
              className={`flex h-7 flex-1 items-center justify-center gap-0.5 truncate rounded-lg px-1.5 text-[9.5px] font-extrabold transition-colors ${
                canAffordUpgrade
                  ? 'cursor-pointer border border-[#d97706] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
              }`}
            >
              <ArrowUpCircle className="h-2.5 w-2.5 shrink-0" />
              <span className="font-mono-tabular truncate">
                ${nextUpgradeCost.toLocaleString()}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderShopItemCard = (item: ShopItemConfig) => {
    const iText = getShopItemText(item.id, lang);
    const maxQty = getShopItemMaxQuantity(item.id);

    // Unidades colocadas en el escenario
    const placedInstances = Object.keys(snapshot.placedObjects).filter(
      (id) => getBaseMovableId(id as MovableObjectId) === item.id,
    ) as ShopItemId[];

    // Unidades guardadas en almacén (deduplicadas y excluyendo las colocadas)
    const rawStored = Array.from(
      new Set<ShopItemId>([
        ...(snapshot.storedShopItems ?? []).filter((id) => getBaseMovableId(id) === item.id),
        ...((snapshot.storedMovableObjects ?? []).filter((id) => getBaseMovableId(id) === item.id) as ShopItemId[]),
      ]),
    ).filter((id) => !snapshot.placedObjects[id]);

    // Cantidad máxima que puede estar disponible para colocar desde almacén sin exceder maxQty
    const maxPlaceable = Math.max(0, maxQty - placedInstances.length);
    const storedInstances = rawStored.slice(0, maxPlaceable);

    // Total de unidades reales que posee el jugador (colocadas + en almacén)
    const ownedCount = Math.min(maxQty, placedInstances.length + storedInstances.length);
    const displayedOwnedCount = ownedCount;
    const owned = ownedCount > 0;

    const primaryTargetId: ShopItemId =
      placedInstances[0] ?? storedInstances[0] ?? item.id;
    const isStored = owned && placedInstances.length === 0 && storedInstances.length > 0;
    const locked = snapshot.level < item.requiredLevel;
    const isArtisanMachine = isProgressiveArtisanMachine(item.id);
    const levelCap = getShopItemLevelCap(item.id, snapshot.level);
    const nextUnlockLv = isArtisanMachine
      ? getNextArtisanMachineUnlockLevel(ownedCount)
      : null;
    const canAffordBuy = snapshot.money >= item.costMoney;
    const isMaxOwned = ownedCount >= maxQty;
    const cappedByLevel = isArtisanMachine && !isMaxOwned && ownedCount >= levelCap;
    const canBuyCopy = !locked && !isMaxOwned && !cappedByLevel && canAffordBuy;

    const itemLv = Math.max(
      1,
      Math.min(
        MAX_MOVABLE_ITEM_LEVEL,
        snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[primaryTargetId] ?? 1,
      ),
    );
    const nextUpgradeCost = getMovableItemUpgradeCost(primaryTargetId, itemLv);
    const ptsInfo = getMovableItemStatPoints(primaryTargetId, itemLv);
    const canAffordUpgrade =
      nextUpgradeCost !== null && snapshot.money >= nextUpgradeCost;

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-xl border p-2 transition-colors ${
          isStored
            ? 'border-[#f59e0b]/50 bg-[#fff8dc]'
            : owned
              ? 'border-[#16be7e]/50 bg-[#ecfdf5]/90'
              : locked
                ? 'border-[#e0c7a5] bg-[#f8efe2] opacity-85'
                : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        {/* Cabecera: Ilustración SVG + Nombre corto + Badge compacto de X / Máx y nivel */}
        <div className="flex items-center gap-2">
          <ShopItemIllustration
            itemId={item.id}
            category={
              item.category === 'tool'
                ? 'objects'
                : item.category === 'machine'
                  ? 'machines'
                  : 'ornaments'
            }
            isSeating={item.isSeating}
            className="h-10 w-10 shrink-0 rounded-xl shadow-2xs"
          />
          <div className="min-w-0 flex-1">
            <h4
              title={iText.name}
              className="truncate text-xs font-extrabold leading-tight text-[#361c10]"
            >
              {iText.name}
            </h4>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              <span
                title={
                  lang === 'es'
                    ? `Unidades: ${displayedOwnedCount} de ${maxQty} máx.`
                    : `Units: ${displayedOwnedCount} of ${maxQty} max`
                }
                className={`font-mono-tabular inline-flex items-center rounded border px-1.5 py-0.25 text-[9.5px] font-extrabold ${
                  isMaxOwned
                    ? 'border-[#059669]/60 bg-[#d1fae5] text-[#065f46]'
                    : owned
                      ? 'border-[#0d9488]/45 bg-[#ccfbf1] text-[#0f766e]'
                      : 'border-[#d6b78d] bg-[#fff3dc] text-[#784625]'
                }`}
              >
                {`${displayedOwnedCount} / ${lang === 'es' ? 'Máx' : 'Max'} ${maxQty} · ${lang === 'es' ? 'Nv.' : 'Lv.'}${itemLv}`}
              </span>
              {storedInstances.length > 0 && (
                <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded border border-[#d97706]/50 bg-[#fef3c7] px-1 py-0.25 text-[9px] font-extrabold text-[#92400e]">
                  <Archive className="h-2.5 w-2.5" />
                  <span>{storedInstances.length}</span>
                </span>
              )}
              {owned && nextUpgradeCost !== null && (
                <button
                  type="button"
                  onClick={() => onUpgradeItem(primaryTargetId)}
                  disabled={!canAffordUpgrade}
                  title={
                    lang === 'es'
                      ? `Mejorar a Nv.${itemLv + 1} por $${nextUpgradeCost.toLocaleString()}`
                      : `Upgrade to Lv.${itemLv + 1} for $${nextUpgradeCost.toLocaleString()}`
                  }
                  className={`font-mono-tabular inline-flex items-center gap-0.5 rounded border px-1 py-0.25 text-[9px] font-extrabold transition-colors ${
                    canAffordUpgrade
                      ? 'cursor-pointer border-[#d97706] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                      : 'cursor-not-allowed border-[#e0c7a5] bg-[#f3e8d8] text-[#9b7d66]'
                  }`}
                >
                  <ArrowUpCircle className="h-2.5 w-2.5" />
                  <span>
                    {`${lang === 'es' ? 'Nv.' : 'Lv.'}${itemLv + 1} · $${nextUpgradeCost.toLocaleString()}`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Una sola línea limpia con el beneficio real en puntos */}
        <div className="mt-1.5 flex items-center justify-between gap-1 rounded-lg border border-[#059669]/30 bg-white/80 px-2 py-1 text-[10px] font-extrabold text-[#047857]">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <BadgePlus className="h-2.5 w-2.5 shrink-0 text-[#059669]" />
            <span className="truncate">
              +{ptsInfo.currentPts}{' '}
              {lang === 'es' ? ptsInfo.shortStatEs : ptsInfo.shortStatEn}
            </span>
          </span>
          {ptsInfo.nextPts !== null && (
            <span className="font-mono-tabular shrink-0 text-[9px] font-bold text-[#0f766e]">
              → +{ptsInfo.nextPts} pts
            </span>
          )}
        </div>

        {/* Área de acción limpia inferior: máximo 2 botones bien alineados */}
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          {/* Botón 1: Compra de unidad (bloqueada al alcanzar el tope X / Máx) */}
          <button
            type="button"
            disabled={!canBuyCopy}
            onClick={() =>
              runWithTapGuard(`shop_buy_${item.id}`, () => onBuyShopItem(item.id), 450)
            }
            className={`flex h-7 items-center justify-center gap-1 truncate rounded-lg px-1.5 text-[10px] font-extrabold transition-colors ${
              isMaxOwned
                ? 'cursor-not-allowed border border-[#059669]/40 bg-[#d1fae5]/80 text-[#065f46]'
                : canBuyCopy
                  ? 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-2xs hover:from-[#1ad18c] hover:to-[#058c65]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
            }`}
          >
            {isMaxOwned ? (
              <>
                <Check className="h-3 w-3 shrink-0" />
                <span className="font-mono-tabular truncate">
                  {lang === 'es'
                    ? `Máx (${displayedOwnedCount}/${maxQty})`
                    : `Max (${displayedOwnedCount}/${maxQty})`}
                </span>
              </>
            ) : cappedByLevel && nextUnlockLv ? (
              <>
                <Lock className="h-2.5 w-2.5 shrink-0" />
                <span className="font-mono-tabular truncate">
                  {lang === 'es' ? `Copia Nv.${nextUnlockLv}` : `Copy Lv.${nextUnlockLv}`}
                </span>
              </>
            ) : locked ? (
              <>
                <Lock className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">
                  {lang === 'es' ? `Nv.${item.requiredLevel}` : `Lv.${item.requiredLevel}`}
                </span>
              </>
            ) : (
              <span className="font-mono-tabular truncate">
                {owned
                  ? `+1 · $${item.costMoney.toLocaleString()}`
                  : `${t.buyBtn} · $${item.costMoney.toLocaleString()}`}
              </span>
            )}
          </button>

          {/* Botón 2: Colocar desde Almacén / Mover (o estado limpio cuando aún no se compra) */}
          {storedInstances.length > 0 ? (
            <button
              type="button"
              onClick={() => onPlaceStoredItem(storedInstances[0])}
              className="flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-lg border border-[#d97706]/50 bg-[#fef3c7] px-1.5 text-[10px] font-extrabold text-[#92400e] hover:bg-[#fde68a]"
            >
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {lang === 'es'
                  ? storedInstances.length > 1
                    ? `Colocar (${storedInstances.length})`
                    : 'Colocar en 3D'
                  : storedInstances.length > 1
                    ? `Place (${storedInstances.length})`
                    : 'Place in 3D'}
              </span>
            </button>
          ) : placedInstances.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                onStartMoveItem(placedInstances[placedInstances.length - 1])
              }
              className="flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-1.5 text-[10px] font-extrabold text-white shadow-2xs hover:from-[#26d6bf] hover:to-[#0f766e]"
            >
              <Move className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {lang === 'es' ? 'Colocar / Mover' : 'Place / Move'}
              </span>
            </button>
          ) : (
            <span className="flex h-7 items-center justify-center gap-1 truncate rounded-lg border border-[#e5c290] bg-[#fff4de] px-1.5 text-[9.5px] font-bold text-[#8a5b3c]">
              {locked ? (
                <>
                  <Lock className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">
                    {lang === 'es'
                      ? `Desbloq. Nv.${item.requiredLevel}`
                      : `Unlock Lv.${item.requiredLevel}`}
                  </span>
                </>
              ) : (
                <span className="truncate">
                  {lang === 'es' ? 'Disponible' : 'Available'}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderFloorStyleCard = (floor: FloorStyleConfig) => {
    const isActive = snapshot.floorStyleId === floor.id;
    const isOwned = isFloorOwned(floor);
    const canAfford = isOwned || snapshot.money >= floor.costMoney;
    const label = lang === 'en' ? floor.nameEn : floor.nameEs;

    return (
      <div
        key={`floor_${floor.id}`}
        className={`flex flex-col justify-between rounded-xl border p-2 transition-colors ${
          isActive
            ? 'border-[#0d9488] bg-[#ecfdf5]'
            : isOwned
              ? 'border-[#16be7e]/45 bg-[#f0fdf4]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="flex items-center gap-2">
          <div
            className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/15 shadow-2xs"
            style={{
              backgroundImage: `linear-gradient(135deg, ${floor.primaryHex} 0%, ${floor.primaryHex} 48%, ${floor.secondaryHex} 48%, ${floor.secondaryHex} 100%)`,
            }}
          >
            <span
              className="h-3.5 w-3.5 rotate-45 rounded-[3px] border border-white/80 shadow-2xs"
              style={{ backgroundColor: floor.accentHex }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h4
              title={label}
              className="truncate text-xs font-extrabold leading-tight text-[#361c10]"
            >
              {label}
            </h4>
            <div className="mt-0.5 flex items-center gap-1">
              <span className="font-mono-tabular inline-flex items-center rounded border border-[#0d9488]/40 bg-[#ccfbf1] px-1.5 py-0.25 text-[9.5px] font-extrabold text-[#0f766e]">
                {lang === 'es' ? 'Suelo · Nv.1' : 'Floor · Lv.1'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1 rounded-lg border border-[#059669]/30 bg-white/80 px-2 py-1 text-[10px] font-extrabold text-[#047857]">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <Layers className="h-2.5 w-2.5 shrink-0 text-[#059669]" />
            <span className="truncate">
              {lang === 'es'
                ? '+4 pts Confort/Popularidad'
                : '+4 Comfort/Popularity pts'}
            </span>
          </span>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            disabled={isActive || (!isOwned && !canAfford)}
            onClick={() => onSelectFloorStyle?.(floor.id)}
            className={`flex h-7 items-center justify-center gap-1 truncate rounded-lg px-1.5 text-[10px] font-extrabold transition-colors ${
              isActive
                ? 'cursor-default border border-[#0d9488]/40 bg-[#ccfbf1] text-[#0f766e]'
                : canAfford
                  ? 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-2xs hover:from-[#1ad18c] hover:to-[#058c65]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
            }`}
          >
            <span className="font-mono-tabular truncate">
              {isActive
                ? lang === 'es'
                  ? 'Instalado'
                  : 'Equipped'
                : isOwned
                  ? lang === 'es'
                    ? 'Colocar'
                    : 'Equip'
                  : `${t.buyBtn} · $${floor.costMoney}`}
            </span>
          </button>

          <span className="flex h-7 items-center justify-center gap-1 truncate rounded-lg border border-[#e5c290] bg-[#fff4de] px-1.5 text-[9.5px] font-bold text-[#8a5b3c]">
            {isActive ? (
              <>
                <Check className="h-3 w-3 shrink-0 text-[#047857]" />
                <span className="truncate text-[#047857]">
                  {lang === 'es' ? 'En uso' : 'In use'}
                </span>
              </>
            ) : isOwned ? (
              <>
                <Archive className="h-3 w-3 shrink-0 text-[#b45309]" />
                <span className="truncate text-[#b45309]">
                  {lang === 'es' ? 'En Almacén' : 'In Storage'}
                </span>
              </>
            ) : (
              <span className="truncate">
                {lang === 'es' ? 'Disponible' : 'Available'}
              </span>
            )}
          </span>
        </div>
      </div>
    );
  };

  const renderGoldenCard = (item: GoldenRewardConfig) => {
    const rText = getGoldenRewardText(item.id, lang);
    const isPermanent = item.category !== 'boost';
    const owned = isPermanent && snapshot.unlockedRewards.includes(item.id);
    const activeSeconds =
      item.category === 'boost' ? getActiveBoostSeconds(item.id) : 0;
    const canAfford = snapshot.goldenTickets >= item.cost;
    const disabled = owned || !canAfford;

    const shortBenefitEs =
      item.id === 'doubleRevenueBoost'
        ? '+10 pts Ventas (x2 por 2 min)'
        : item.id === 'turboOvenBoost'
          ? '+10 pts Velocidad (Horno Turbo 2 min)'
          : item.id === 'vipMagnetBoost'
            ? '+10 pts Popularidad (Imán VIP 2 min)'
            : item.id === 'decorFloralArch'
              ? '+6 pts Popularidad · Fachada 3D'
              : item.id === 'decorBrassLamp'
                ? '+5 pts Propinas · Lámpara 3D'
                : item.id === 'decorGoldenMonument'
                  ? '+8 pts Popularidad · Monumento 3D'
                  : '+6 pts Calidad y Prestigio Permanente';

    const shortBenefitEn =
      item.id === 'doubleRevenueBoost'
        ? '+10 Sales pts (2x for 2 min)'
        : item.id === 'turboOvenBoost'
          ? '+10 Speed pts (Turbo Oven 2 min)'
          : item.id === 'vipMagnetBoost'
            ? '+10 Popularity pts (VIP Magnet 2 min)'
            : item.id === 'decorFloralArch'
              ? '+6 Popularity pts · 3D Arch'
              : item.id === 'decorBrassLamp'
                ? '+5 Tips pts · 3D Brass Lamp'
                : item.id === 'decorGoldenMonument'
                  ? '+8 Popularity pts · 3D Monument'
                  : '+6 Permanent Quality & Prestige pts';

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-xl border p-2 transition-colors ${
          owned
            ? 'border-[#16be7e]/50 bg-[#ecfdf5]'
            : activeSeconds > 0
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="flex items-center gap-2">
          <ShopItemIllustration
            itemId={item.id}
            category="vip"
            className="h-10 w-10 shrink-0 rounded-xl shadow-2xs"
          />
          <div className="min-w-0 flex-1">
            <h4
              title={rText.name}
              className="truncate text-xs font-extrabold leading-tight text-[#361c10]"
            >
              {rText.name}
            </h4>
            <div className="mt-0.5 flex items-center gap-1">
              <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded border border-[#f59e0b]/55 bg-[#fff3b0] px-1.5 py-0.25 text-[9.5px] font-extrabold text-[#6e3500]">
                <Ticket className="h-2.5 w-2.5 shrink-0 text-[#c96a00]" />
                {item.cost}
              </span>
              <span className="font-mono-tabular rounded border border-[#d6b78d] bg-[#fff3dc] px-1.5 py-0.25 text-[9px] font-bold text-[#784625]">
                {owned ? '1/1 · Nv.Máx' : '0/1 · VIP'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1 rounded-lg border border-[#d97706]/30 bg-white/80 px-2 py-1 text-[10px] font-extrabold text-[#b45309]">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <Gem className="h-2.5 w-2.5 shrink-0 text-[#d97706]" />
            <span className="truncate">
              {lang === 'es' ? shortBenefitEs : shortBenefitEn}
            </span>
          </span>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              runWithTapGuard(`shop_redeem_${item.id}`, () => onRedeem(item.id), 500)
            }
            className={`flex h-7 items-center justify-center gap-1 truncate rounded-lg px-1.5 text-[10px] font-extrabold transition-colors ${
              owned
                ? 'cursor-default border border-[#16be7e]/35 bg-[#d1fae5] text-[#047857]'
                : canAfford
                  ? 'cursor-pointer bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] shadow-2xs hover:from-[#ffe277] hover:to-[#f09b1d]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
            }`}
          >
            <span className="font-mono-tabular truncate">
              {owned
                ? t.obtained
                : activeSeconds > 0
                  ? t.add2m
                  : `${t.redeem} · ${item.cost}`}
            </span>
          </button>

          {owned && item.category === 'decor' ? (
            (snapshot.storedMovableObjects ?? []).includes(item.id as MovableObjectId) ? (
              <button
                type="button"
                onClick={() => onPlaceStoredItem(item.id as MovableObjectId)}
                className="flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-lg border border-[#d97706]/50 bg-[#fef3c7] px-1.5 text-[10px] font-extrabold text-[#92400e] hover:bg-[#fde68a]"
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {lang === 'es' ? 'Colocar en 3D' : 'Place in 3D'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStartMoveItem(item.id as MovableObjectId)}
                className="flex h-7 cursor-pointer items-center justify-center gap-1 truncate rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-1.5 text-[10px] font-extrabold text-white shadow-2xs hover:from-[#26d6bf] hover:to-[#0f766e]"
              >
                <Move className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {lang === 'es' ? 'Colocar / Mover' : 'Place / Move'}
                </span>
              </button>
            )
          ) : (
            <span className="flex h-7 items-center justify-center gap-1 truncate rounded-lg border border-[#e5c290] bg-[#fff4de] px-1.5 text-[9.5px] font-bold text-[#8a5b3c]">
              {activeSeconds > 0 ? (
                <span className="font-mono-tabular truncate text-[#b45309]">
                  {t.active} {formatTimer(activeSeconds)}
                </span>
              ) : owned ? (
                <>
                  <Check className="h-3 w-3 shrink-0 text-[#047857]" />
                  <span className="truncate text-[#047857]">
                    {lang === 'es' ? 'Instalado' : 'Installed'}
                  </span>
                </>
              ) : (
                <span className="truncate">
                  {item.category === 'boost' ? t.duration2m : t.permanent}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    );
  };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex justify-center p-2 sm:p-3 ${
        keepEditPanelVisible
          ? 'items-start bg-[#241108]/45'
          : 'items-center bg-[#241108]/65'
      }`}
      style={{
        paddingTop: 'max(2.75rem, var(--sat))',
        paddingBottom: 'max(0.75rem, var(--sab))',
        paddingLeft: 'max(0.75rem, var(--sal))',
        paddingRight: 'max(0.75rem, var(--sar))',
        touchAction: 'none',
      }}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
      onClick={onClose}
    >
      <div
        className={`flex w-full max-w-[95vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[810px] ${
          keepEditPanelVisible
            ? 'max-h-[58dvh] sm:max-h-[62dvh]'
            : 'max-h-[82dvh]'
        }`}
        style={{ touchAction: 'pan-y' }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
      >
        {/* Cabecera fija compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3 py-1.5 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <ShoppingBag className="h-4 w-4 shrink-0 text-[#ffd54f]" />
              <h2 className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-base">
                {t.title}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="rounded-lg border border-[#16be7e]/55 bg-[#064e3b]/85 px-2 py-0.5 text-right">
              <div className="font-mono-tabular text-xs font-extrabold text-[#ecfdf5]">
                ${snapshot.money.toFixed(0)}
              </div>
            </div>

            <div className="rounded-lg border border-[#f59e0b]/70 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-2 py-0.5 text-right">
              <div className="font-mono-tabular flex items-center gap-1 text-xs font-extrabold text-[#5c2b00]">
                <Ticket className="h-3 w-3 text-[#c96a00]" />
                <span>{snapshot.goldenTickets}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              title={c.close}
              aria-label={c.close}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{c.close}</span>
            </button>
          </div>
        </div>

        {/* Barra de pestañas completas en cuadrícula responsiva (4 cols en móvil, 7 cols en escritorio): cero recortes */}
        <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-[#e5c290] bg-[#fff7e7] px-2 py-1.5 sm:grid-cols-7">
          <button
            type="button"
            onClick={() => setActiveTab('seating')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'seating'
                ? 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-xs'
                : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Armchair className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Furniture' : 'Mobiliario'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('walls')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'walls'
                ? 'bg-gradient-to-b from-[#c2410c] to-[#9a3412] text-white shadow-xs'
                : 'border border-[#c2410c]/30 bg-[#fff7ed] text-[#9a3412] hover:bg-[#ffedd5]'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Walls' : 'Paredes'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('machines')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'machines'
                ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-xs'
                : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Factory className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Machines' : 'Máquinas'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tools')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'tools'
                ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Utensils' : 'Utensilios'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ornaments')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'ornaments'
                ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Flower2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Decor' : 'Decoración'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vip')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'vip'
                ? 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] shadow-xs'
                : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Ticket className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Specials' : 'Especiales'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`flex cursor-pointer items-center justify-center gap-1 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-extrabold transition-colors sm:text-[11px] ${
              activeTab === 'storage'
                ? 'bg-gradient-to-b from-[#059669] to-[#047857] text-white shadow-xs'
                : totalStoredItemsCount > 0
                  ? 'border border-[#059669]/45 bg-[#ecfdf5] text-[#065f46] hover:bg-[#d1fae5]'
                  : 'bg-[#fffcf5] text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Archive className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Warehouse' : 'Almacén'}
            </span>
            <span
              className={`font-mono-tabular shrink-0 rounded px-1 py-0.2 text-[9px] font-extrabold ${
                activeTab === 'storage'
                  ? 'bg-black/25 text-[#fef08a]'
                  : totalStoredItemsCount > 0
                    ? 'bg-[#059669] text-white'
                    : 'bg-[#e5c290]/60 text-[#6b4228]'
              }`}
            >
              {totalStoredItemsCount}
            </span>
          </button>
        </div>

        {/* Sub-barra con filtro rápido en 1 clic: Todos / Comprados / Disponibles */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#ecd5b2] bg-[#fffaf0] px-2.5 py-1">
          {activeTab === 'storage' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#065f46]">
                <Archive className="h-3.5 w-3.5 text-[#059669]" />
                <span>
                  {lang === 'es'
                    ? `Inventario del Almacén (${totalStoredItemsCount} ${totalStoredItemsCount === 1 ? 'artículo guardado' : 'artículos guardados'})`
                    : `Warehouse Inventory (${totalStoredItemsCount} ${totalStoredItemsCount === 1 ? 'stored item' : 'stored items'})`}
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[#8a5b3c]">
                {lang === 'es'
                  ? 'Conservan su nivel · Pulsa "Colocar" para llevarlos al escenario 3D'
                  : 'Levels are preserved · Tap "Place" to place them back in the 3D scene'}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                    filterMode === 'all'
                      ? 'bg-[#5a2813] text-[#fff9ef]'
                      : 'border border-[#e3be8a] bg-white text-[#6b4228] hover:bg-[#f6e3c2]'
                  }`}
                >
                  {lang === 'en' ? `All (${tabCounts.all})` : `Todos (${tabCounts.all})`}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('owned')}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                    filterMode === 'owned'
                      ? 'bg-[#047857] text-white'
                      : 'border border-[#e3be8a] bg-white text-[#6b4228] hover:bg-[#f6e3c2]'
                  }`}
                >
                  {lang === 'en'
                    ? `Owned (${tabCounts.owned})`
                    : `Comprados (${tabCounts.owned})`}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('available')}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                    filterMode === 'available'
                      ? 'bg-[#d97706] text-white'
                      : 'border border-[#e3be8a] bg-white text-[#6b4228] hover:bg-[#f6e3c2]'
                  }`}
                >
                  {lang === 'en'
                    ? `Available (${tabCounts.available})`
                    : `Disponibles (${tabCounts.available})`}
                </button>
              </div>

              {activeTab === 'vip' ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#ffd95a] to-[#e98c15] px-2 py-0.5 text-[10px] font-extrabold text-[#3f1a06] shadow-2xs"
                  >
                    <Tv className="h-2.5 w-2.5" />
                    <span>{t.adTicketsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-2xs"
                  >
                    <Clapperboard className="h-2.5 w-2.5" />
                    <span>{t.adDoubleBtn}</span>
                  </button>
                </div>
              ) : (
                <span className="hidden text-[10px] font-bold text-[#8a5b3c] sm:inline">
                  {lang === 'es'
                    ? 'Compra unidades y colócalas libremente en el local'
                    : 'Buy units and place them freely in your bakery'}
                </span>
              )}
            </>
          )}
        </div>

        {/* Cuadrícula responsiva fluida (2 cols en móvil, 3 cols en escritorio/laptop) con scroll vertical suave y sin paginación */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-2 sm:p-2.5">
          {activeTab === 'seating' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filterShopList(furnitureItems).map(renderShopItemCard)}
            </div>
          )}

          {activeTab === 'walls' && (() => {
            const activePreviewItem =
              wallItems.find((w) => w.id === previewWallId) ?? wallItems[0];
            const previewText = activePreviewItem
              ? getShopItemText(activePreviewItem.id, lang)
              : null;
            const previewMaxQty = activePreviewItem
              ? getShopItemMaxQuantity(activePreviewItem.id)
              : 12;
            const previewPlaced = activePreviewItem
              ? (Object.keys(snapshot.placedObjects).filter(
                  (id) => getBaseMovableId(id as MovableObjectId) === activePreviewItem.id,
                ) as ShopItemId[])
              : [];
            const previewStored = activePreviewItem
              ? Array.from(
                  new Set<ShopItemId>([
                    ...(snapshot.storedShopItems ?? []).filter(
                      (id) => getBaseMovableId(id) === activePreviewItem.id,
                    ),
                    ...((snapshot.storedMovableObjects ?? []).filter(
                      (id) => getBaseMovableId(id) === activePreviewItem.id,
                    ) as ShopItemId[]),
                  ]),
                ).filter((id) => !snapshot.placedObjects[id])
              : [];
            const previewOwnedCount = Math.min(
              previewMaxQty,
              previewPlaced.length + previewStored.length,
            );
            const previewCanBuy =
              activePreviewItem &&
              snapshot.level >= activePreviewItem.requiredLevel &&
              previewOwnedCount < previewMaxQty &&
              snapshot.money >= activePreviewItem.costMoney;
            const selectedExistingWall =
              (replaceTargetWallId &&
              snapshot.placedObjects[replaceTargetWallId]
                ? replaceTargetWallId
                : placedWallInstanceIds[0]) ?? '';

            return (
              <div className="space-y-2.5">
                {/* Panel superior de Vista Previa y Confirmación de Construcción / Reemplazo de Pared */}
                {activePreviewItem && previewText && (
                  <div className="rounded-xl border-2 border-[#c2410c]/45 bg-gradient-to-r from-[#fff7ed] via-[#ffedd5]/75 to-[#fff7ed] p-2.5 shadow-xs">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-2.5">
                        <ShopItemIllustration
                          itemId={activePreviewItem.id}
                          category="wall"
                          className="h-14 w-14 shrink-0 rounded-xl border border-[#c2410c]/30 bg-white shadow-xs"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#c2410c] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                              {lang === 'en' ? '3D Wall Preview' : 'Vista Previa de Pared 3D'}
                            </span>
                            <span className="font-mono-tabular rounded border border-[#059669]/45 bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#047857]">
                              ${activePreviewItem.costMoney.toLocaleString()}
                            </span>
                            <span className="font-mono-tabular rounded border border-[#d97706]/40 bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#92400e]">
                              {lang === 'en'
                                ? `Owned: ${previewOwnedCount}/${previewMaxQty}`
                                : `En posesión: ${previewOwnedCount}/${previewMaxQty}`}
                            </span>
                          </div>
                          <h3 className="mt-1 text-xs font-extrabold text-[#431407] sm:text-sm">
                            {previewText.name}
                          </h3>
                          <p className="mt-0.5 text-[10.5px] font-medium leading-snug text-[#7c2d12]">
                            {previewText.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col gap-1.5 sm:w-[250px]">
                        <button
                          type="button"
                          disabled={!previewCanBuy && previewStored.length === 0}
                          onClick={() => {
                            if (previewStored.length > 0) {
                              onPlaceStoredItem(previewStored[0]);
                            } else if (previewCanBuy) {
                              runWithTapGuard(
                                `wall_confirm_buy_${activePreviewItem.id}`,
                                () => onBuyShopItem(activePreviewItem.id),
                                420,
                              );
                            }
                          }}
                          className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg px-2.5 text-[10.5px] font-extrabold shadow-xs transition-all ${
                            previewStored.length > 0
                              ? 'cursor-pointer bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white hover:from-[#fbbf24] hover:to-[#b45309]'
                              : previewCanBuy
                                ? 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ad18c] hover:to-[#058c65]'
                                : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {previewStored.length > 0
                              ? lang === 'en'
                                ? `Confirm & Place Stored (${previewStored.length})`
                                : `Confirmar y Colocar del Almacén (${previewStored.length})`
                              : lang === 'en'
                                ? `Confirm & Build Wall ($${activePreviewItem.costMoney})`
                                : `Confirmar y Construir Pared ($${activePreviewItem.costMoney})`}
                          </span>
                        </button>

                        {onReplaceWallItem && placedWallInstanceIds.length > 0 && (
                          <div className="flex items-center gap-1">
                            <select
                              value={selectedExistingWall}
                              onChange={(e) =>
                                setReplaceTargetWallId(e.target.value as MovableObjectId)
                              }
                              aria-label={
                                lang === 'en'
                                  ? 'Select existing wall to replace'
                                  : 'Seleccionar pared colocada para reemplazar'
                              }
                              className="h-7 min-w-0 flex-1 rounded-lg border border-[#c2410c]/40 bg-white px-1.5 text-[9.5px] font-bold text-[#431407]"
                            >
                              {placedWallInstanceIds.map((pid, idx) => {
                                const tf = snapshot.placedObjects[pid];
                                const wName = getMovableObjectName(pid, lang);
                                return (
                                  <option key={pid} value={pid}>
                                    #{idx + 1} {wName} ({tf ? `${tf.gx},${tf.gz}` : ''})
                                  </option>
                                );
                              })}
                            </select>
                            <button
                              type="button"
                              disabled={
                                !selectedExistingWall ||
                                (previewStored.length === 0 && !previewCanBuy)
                              }
                              onClick={() => {
                                if (!selectedExistingWall) return;
                                runWithTapGuard(
                                  `wall_replace_${selectedExistingWall}_${activePreviewItem.id}`,
                                  () =>
                                    onReplaceWallItem(
                                      selectedExistingWall,
                                      activePreviewItem.id,
                                    ),
                                  420,
                                );
                              }}
                              className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#c2410c] bg-[#ffedd5] px-2 text-[9.5px] font-extrabold text-[#9a3412] transition-colors hover:bg-[#fed7aa] disabled:cursor-not-allowed disabled:opacity-50"
                              title={
                                lang === 'en'
                                  ? 'Replace selected wall at its exact position'
                                  : 'Reemplazar la pared seleccionada en su misma posición exacta'
                              }
                            >
                              <Move className="h-3 w-3 shrink-0" />
                              <span>{lang === 'en' ? 'Replace' : 'Reemplazar'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Selector rápido de las 5 variedades de pared para comparar acabado y costo */}
                    <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-[#c2410c]/20 pt-1.5">
                      <span className="text-[9.5px] font-extrabold text-[#9a3412]">
                        {lang === 'en' ? 'Select finish to preview:' : 'Elige acabado para previsualizar:'}
                      </span>
                      {wallItems.map((wItem) => {
                        const wLabel = getShopItemText(wItem.id, lang).name;
                        const isSelected = wItem.id === activePreviewItem.id;
                        return (
                          <button
                            key={`preview_pill_${wItem.id}`}
                            type="button"
                            onClick={() => setPreviewWallId(wItem.id)}
                            className={`cursor-pointer rounded-md px-2 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                              isSelected
                                ? 'bg-[#9a3412] text-white shadow-2xs'
                                : 'border border-[#c2410c]/30 bg-white text-[#7c2d12] hover:bg-[#ffedd5]'
                            }`}
                          >
                            {wLabel} (${wItem.costMoney})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filterShopList(wallItems).map(renderShopItemCard)}
                </div>
              </div>
            );
          })()}

          {activeTab === 'machines' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filterShopList(machineItems).map(renderShopItemCard)}
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filterShopList(toolItems).map(renderShopItemCard)}
            </div>
          )}

          {activeTab === 'ornaments' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filterFloorList(FLOOR_STYLES_CATALOG).map(renderFloorStyleCard)}
              {filterShopList(ornamentItems).map(renderShopItemCard)}
            </div>
          )}

          {activeTab === 'vip' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filterSpecialList(specialItems).map(renderGoldenCard)}
            </div>
          )}

          {activeTab === 'storage' &&
            (storedGroups.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {storedGroups.map(renderStoredGroupCard)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d99b43] bg-[#fffaf0] px-4 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#d97706] shadow-2xs">
                  <Archive className="h-6 w-6" />
                </div>
                <h3 className="mt-2.5 text-sm font-extrabold text-[#361c10]">
                  {lang === 'es'
                    ? 'Tu Almacén está vacío por ahora'
                    : 'Your Warehouse is currently empty'}
                </h3>
                <p className="mt-1 max-w-md text-xs text-[#7a4b2a]">
                  {lang === 'es'
                    ? 'Cuando selecciones cualquier mueble, máquina, adorno o estación en el escenario 3D y pulses "Almacenar", aparecerá aquí con su nivel intacto listo para volver a colocarse cuando quieras.'
                    : 'Whenever you select any furniture, machine, ornament, or station in the 3D scene and tap "Store", it will appear here with its level preserved, ready to be placed again anytime.'}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

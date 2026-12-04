/**
 * @file GoldenShopModal.tsx
 * @description Modal de la Tienda de la Panadería con categorías compactas:
 * Objetos útiles, Adornos 3D, Maquinaria Industrial 3D, Recompensas VIP (Billetes Dorados)
 * y Paquetes de Monedas con flujo limpio de Pago por Transferencia (simulado para web / listo para Android).
 * Conserva exactamente el tamaño compacto (max-h-[85vh] max-w-3xl) sin backdrop-filter.
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Armchair,
  ArrowLeft,
  ArrowUpCircle,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Factory,
  Flower2,
  Landmark,
  Lock,
  MapPin,
  Move,
  Play,
  Sparkles,
  Ticket,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getCoinPackText,
  getGoldenRewardText,
  getShopItemText,
} from '../i18n/translations';
import { AuthUser } from '../services/authService';
import {
  BankTransferSession,
  COIN_PACKS_CATALOG,
  CoinPackConfig,
  paymentService,
  TransferReceipt,
} from '../services/PaymentService';
import { PayPalPayoutRequest, PayoutSubmitResult } from '../services/payoutService';
import {
  formatUsdFromTickets,
  REWARD_ECONOMY_CONFIG,
  ticketsToUsd,
} from '../services/referralService';
import {
  AdRewardType,
  BakerySnapshot,
  getMovableItemStatPoints,
  getMovableItemUpgradeCost,
  getMovableItemUpgradeStatInfo,
  getNextArtisanMachineUnlockLevel,
  getShopItemAllInstanceIds,
  getShopItemLevelCap,
  getShopItemMaxQuantity,
  GOLDEN_SHOP_CATALOG,
  GoldenRewardConfig,
  GoldenRewardId,
  isProgressiveArtisanMachine,
  MAX_MOVABLE_ITEM_LEVEL,
  SHOP_ITEMS_CATALOG,
  ShopItemConfig,
  ShopItemId,
  STORE_ITEM_FEE_USD,
} from '../types/bakery';
import { ShopItemIllustration } from './CatalogIllustrations';

export type ShopCategoryTab =
  | 'seating'
  | 'tools'
  | 'ornaments'
  | 'machines'
  | 'vip'
  | 'paypal'
  | 'coins';

interface GoldenShopModalProps {
  snapshot: BakerySnapshot;
  user: AuthUser | null;
  referralBonusTickets: number;
  referralPendingFraction: number;
  payoutHistory: PayPalPayoutRequest[];
  initialTab?: ShopCategoryTab;
  onClose: () => void;
  onRedeem: (rewardId: GoldenRewardId) => void;
  onBuyShopItem: (itemId: ShopItemId) => void;
  onStartMoveItem: (itemId: ShopItemId) => void;
  onStoreItem: (itemId: ShopItemId) => void;
  onPlaceStoredItem: (itemId: ShopItemId) => void;
  onUpgradeItem: (itemId: ShopItemId) => void;
  onCreditCoinPack: (cashReward: number, bonusTickets: number, referenceCode: string) => void;
  onRequestPayPalPayout: (paypalEmail: string, ticketsAmount: number) => PayoutSubmitResult;
  onWatchAd: (adType: AdRewardType) => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const GoldenShopModal: React.FC<GoldenShopModalProps> = ({
  snapshot,
  user,
  referralBonusTickets,
  referralPendingFraction,
  payoutHistory,
  initialTab = 'seating',
  onClose,
  onRedeem,
  onBuyShopItem,
  onStartMoveItem,
  onStoreItem,
  onPlaceStoredItem,
  onUpgradeItem,
  onCreditCoinPack,
  onRequestPayPalPayout,
  onWatchAd,
}) => {
  const { lang, text } = useLanguage();
  const t = text.shop;
  const tp = text.paypal;
  const c = text.common;

  const [activeTab, setActiveTab] = useState<ShopCategoryTab>(initialTab);
  const [page, setPage] = useState(0);
  const [ornamentsSub, setOrnamentsSub] = useState<'cash' | 'tickets'>('cash');
  const [vipSub, setVipSub] = useState<'boosts' | 'perks'>('boosts');
  const [paypalSub, setPaypalSub] = useState<'withdraw' | 'history'>('withdraw');
  const [transferSession, setTransferSession] = useState<BankTransferSession | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<TransferReceipt | null>(null);
  const [copiedField, setCopiedField] = useState<'account' | 'ref' | null>(null);

  const [paypalEmail, setPaypalEmail] = useState<string>(() =>
    user && !user.isGuest && user.contact?.includes('@') ? user.contact : '',
  );
  const [paypalTicketsInput, setPaypalTicketsInput] = useState<string>(() =>
    String(
      Math.max(
        REWARD_ECONOMY_CONFIG.MIN_PAYPAL_WITHDRAWAL_TICKETS,
        snapshot.goldenTickets,
      ),
    ),
  );
  const [paypalError, setPaypalError] = useState<string | null>(null);
  const [paypalSuccess, setPaypalSuccess] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
    setPage(0);
  }, [initialTab]);

  const seatingOrder: ShopItemId[] = [
    'objOakBistroTable',
    'objRoundCafeTable',
    'objRusticWoodenTable',
    'objCushionedBooth',
    'objPaddedChair',
    'objWroughtIronChair',
    'objTuftedBench',
    'objCornerBench',
    'objCopperBarStool',
    'objVelvetBarStool',
  ];
  const seatingItems = SHOP_ITEMS_CATALOG.filter((item) => item.isSeating).sort((a, b) => {
    const ia = seatingOrder.indexOf(a.id);
    const ib = seatingOrder.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
  // Incluir mesas y sillas individuales al inicio de "Objetos" para comprarlas y moverlas unidad por unidad
  const tools = [
    ...seatingItems,
    ...SHOP_ITEMS_CATALOG.filter((item) => item.category === 'tool' && !item.isSeating),
  ];
  const ornaments = SHOP_ITEMS_CATALOG.filter((item) => item.category === 'ornament');
  const machines = SHOP_ITEMS_CATALOG.filter((item) => item.category === 'machine');

  const boosts = GOLDEN_SHOP_CATALOG.filter((item) => item.category === 'boost');
  const decors = GOLDEN_SHOP_CATALOG.filter((item) => item.category === 'decor');
  const perks = GOLDEN_SHOP_CATALOG.filter((item) => item.category === 'perk');

  const getActiveBoostSeconds = (id: GoldenRewardId): number => {
    if (id === 'doubleRevenueBoost') return snapshot.activeBoosts.doubleRevenue;
    if (id === 'turboOvenBoost') return snapshot.activeBoosts.turboOven;
    if (id === 'vipMagnetBoost') return snapshot.activeBoosts.vipMagnet;
    return 0;
  };

  const handleSelectPack = (pack: CoinPackConfig) => {
    const session = paymentService.createTransferSession(pack.id);
    if (!session) return;
    setTransferError(null);
    setLastReceipt(null);
    setTransferSession(session);
  };

  const handleCopyText = (field: 'account' | 'ref', value: string) => {
    try {
      navigator.clipboard?.writeText(value);
    } catch {
      // Ignorar si clipboard no está disponible en iframe
    }
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1400);
  };

  const handleConfirmTransfer = async () => {
    if (!transferSession || transferBusy) return;
    setTransferBusy(true);
    setTransferError(null);
    const res = await paymentService.confirmTransfer(transferSession);
    setTransferBusy(false);

    if (!res.ok || !res.receipt) {
      setTransferError(t.transferErrMsg);
      return;
    }

    onCreditCoinPack(
      res.receipt.cashReward,
      res.receipt.bonusTickets,
      res.receipt.referenceCode,
    );
    setLastReceipt(res.receipt);
    setTransferSession(null);
  };

  const handleSubmitPayPalPayout = (e: React.FormEvent) => {
    e.preventDefault();
    setPaypalError(null);
    setPaypalSuccess(null);

    const parsedTickets = Math.floor(Number(paypalTicketsInput));
    const res = onRequestPayPalPayout(paypalEmail, parsedTickets);
    if (!res.ok || !res.request) {
      switch (res.error) {
        case 'guest_not_allowed':
          setPaypalError(tp.guestLockedMsg);
          break;
        case 'invalid_email':
          setPaypalError(tp.errEmail);
          break;
        case 'below_minimum':
          setPaypalError(tp.errMin);
          break;
        case 'insufficient_tickets':
          setPaypalError(tp.errBalance);
          break;
        case 'duplicate_request':
        default:
          setPaypalError(tp.errDuplicate);
          break;
      }
      return;
    }

    setPaypalSuccess(
      tp.successMsg
        .replace('{id}', res.request.id)
        .replace('{usd}', res.request.usdAmount.toFixed(2))
        .replace('{tickets}', res.request.ticketsAmount.toLocaleString()),
    );
    setPaypalTicketsInput(String(REWARD_ECONOMY_CONFIG.MIN_PAYPAL_WITHDRAWAL_TICKETS));
  };

  const renderShopItemCard = (item: ShopItemConfig) => {
    const iText = getShopItemText(item.id, lang);
    const allInstanceIds = getShopItemAllInstanceIds(item.id);
    const maxQty = getShopItemMaxQuantity(item.id);
    const ownedInstances = allInstanceIds.filter((id) =>
      snapshot.ownedShopItems.includes(id),
    );
    const ownedCount = ownedInstances.length;
    const owned = ownedCount > 0;
    const storedInstances = ownedInstances.filter(
      (id) =>
        snapshot.storedShopItems.includes(id) ||
        snapshot.storedMovableObjects?.includes(id),
    );
    const placedInstances = ownedInstances.filter(
      (id) => !storedInstances.includes(id),
    );
    const primaryTargetId: ShopItemId =
      placedInstances[0] ?? storedInstances[0] ?? item.id;
    const isStored = owned && placedInstances.length === 0 && storedInstances.length > 0;
    const locked = snapshot.level < item.requiredLevel;
    const isArtisanMachine = isProgressiveArtisanMachine(item.id);
    const levelCap = getShopItemLevelCap(item.id, snapshot.level);
    const nextUnlockLv = isArtisanMachine ? getNextArtisanMachineUnlockLevel(ownedCount) : null;
    const canAfford = snapshot.money >= item.costMoney;
    const isMaxOwned = ownedCount >= maxQty;
    const cappedByLevel = isArtisanMachine && !isMaxOwned && ownedCount >= levelCap;
    const remainingQty = Math.max(0, maxQty - ownedCount);
    const canBuyCopy = !locked && !isMaxOwned && !cappedByLevel && canAfford;

    const itemLv = Math.max(
      1,
      Math.min(
        MAX_MOVABLE_ITEM_LEVEL,
        snapshot.cityItemLevels?.[snapshot.currentCountryCode]?.[primaryTargetId] ?? 1,
      ),
    );
    const nextUpgradeCost = getMovableItemUpgradeCost(primaryTargetId, itemLv);
    const statInfo = getMovableItemUpgradeStatInfo(item.id);
    const ptsInfo = getMovableItemStatPoints(primaryTargetId, itemLv);
    const canAffordUpgrade = nextUpgradeCost !== null && snapshot.money >= nextUpgradeCost;
    const isLastEssentialPlaced = isArtisanMachine && placedInstances.length <= 1;
    const canAffordStore = snapshot.money >= STORE_ITEM_FEE_USD && !isLastEssentialPlaced;

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-xl border p-2 transition-colors ${
          isStored
            ? 'border-[#f59e0b]/45 bg-[#fff8dc]'
            : owned
              ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
              : locked
                ? 'border-[#e0c7a5] bg-[#f8efe2] opacity-85'
                : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="flex items-start gap-2">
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
            className="h-11 w-11 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-1.5">
              <h4 className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10] sm:text-[13px]">
                {iText.name}
              </h4>
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                {(owned || item.isSeating || isArtisanMachine) && (
                  <span
                    className={`font-mono-tabular inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${
                      isMaxOwned
                        ? 'border-[#d97706]/55 bg-[#fef3c7] text-[#92400e]'
                        : cappedByLevel
                          ? 'border-[#d97706]/45 bg-[#fff7ed] text-[#9a3412]'
                          : 'border-[#0d9488]/45 bg-[#ccfbf1] text-[#0f766e]'
                    }`}
                  >
                    {ownedCount}/{maxQty}
                  </span>
                )}
                {owned && (
                  <span className="font-mono-tabular inline-flex items-center rounded border border-[#d97706]/50 bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#92400e]">
                    {lang === 'es' ? `Nv.${itemLv}/${MAX_MOVABLE_ITEM_LEVEL}` : `Lv.${itemLv}/${MAX_MOVABLE_ITEM_LEVEL}`}
                  </span>
                )}
                <span className="font-mono-tabular inline-flex shrink-0 items-center rounded border border-[#16be7e]/40 bg-[#e6fcf4] px-1.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                  ${item.costMoney.toLocaleString()}
                </span>
              </div>
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#6b4228] sm:text-[11px]">
              {iText.description}
            </p>
            {(item.isSeating || isArtisanMachine) && (
              <div
                className={`font-mono-tabular mt-1 inline-flex flex-wrap items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-extrabold sm:text-[10px] ${
                  isMaxOwned
                    ? 'border-[#d97706]/45 bg-[#fef3c7] text-[#92400e]'
                    : cappedByLevel
                      ? 'border-[#d97706]/40 bg-[#fff7ed] text-[#9a3412]'
                      : 'border-[#0d9488]/40 bg-[#e6fffb] text-[#0f766e]'
                }`}
              >
                <span>
                  {lang === 'es'
                    ? `Tienes: ${ownedCount}/${maxQty} · ${
                        remainingQty > 0
                          ? cappedByLevel && nextUnlockLv
                            ? `Puedes comprar ${remainingQty} más (próx. Nv.${nextUnlockLv})`
                            : `Puedes comprar ${remainingQty} más`
                          : 'Límite alcanzado'
                      }`
                    : `Owned: ${ownedCount}/${maxQty} · ${
                        remainingQty > 0
                          ? cappedByLevel && nextUnlockLv
                            ? `Can buy ${remainingQty} more (next Lv.${nextUnlockLv})`
                            : `Can buy ${remainingQty} more`
                          : 'Limit reached'
                      }`}
                </span>
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#059669]/35 bg-[#ecfdf5] px-1.5 py-0.5 text-[9px] font-extrabold tracking-tight text-[#047857] sm:text-[10px]">
                <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#059669]" />
                <span>
                  {lang === 'es'
                    ? `+${ptsInfo.currentPts} ${ptsInfo.shortStatEs}${
                        ptsInfo.nextPts !== null
                          ? ` → Sig. Nv.: +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
                          : ''
                      }`
                    : `+${ptsInfo.currentPts} ${ptsInfo.shortStatEn}${
                        ptsInfo.nextPts !== null
                          ? ` → Next Lv.: +${ptsInfo.nextPts} pts (+${ptsInfo.deltaPts} pts)`
                          : ''
                      }`}
                </span>
              </span>
              <span className="inline-flex items-center rounded-md border border-[#b45309]/30 bg-[#fff7ed] px-1.5 py-0.5 text-[9px] font-bold text-[#9a3412]">
                {lang === 'es'
                  ? `Hasta Nv.${MAX_MOVABLE_ITEM_LEVEL} (${statInfo.perLevelEs})`
                  : `Up to Lv.${MAX_MOVABLE_ITEM_LEVEL} (${statInfo.perLevelEn})`}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
          {isStored ? (
            <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[10px] font-bold text-[#b45309]">
              <Archive className="h-3 w-3 shrink-0" />
              <span className="truncate">{t.storedTag} ({storedInstances.length})</span>
            </span>
          ) : owned ? (
            <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[10px] font-bold text-[#047857]">
              <Check className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {item.has3DModel ? t.installed3D : t.ownedTag}
                {storedInstances.length > 0 ? ` · ${storedInstances.length} ${t.storedTag}` : ''}
              </span>
            </span>
          ) : locked ? (
            <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[10px] font-bold text-[#9a6338]">
              <Lock className="h-3 w-3 shrink-0" />
              <span className="truncate">{t.requiresLv.replace('{lv}', String(item.requiredLevel))}</span>
            </span>
          ) : (
            <span className="truncate text-[10px] font-medium text-[#8a5b3c]">{t.permanent}</span>
          )}

          <div className="flex shrink-0 flex-wrap items-center gap-1">
            {owned && (
              <button
                type="button"
                onClick={() => onUpgradeItem(primaryTargetId)}
                disabled={nextUpgradeCost === null || !canAffordUpgrade}
                title={
                  lang === 'es'
                    ? `Mejorar a Nivel ${itemLv + 1}/${MAX_MOVABLE_ITEM_LEVEL} (+${ptsInfo.deltaPts} ${ptsInfo.shortStatEs})`
                    : `Upgrade to Level ${itemLv + 1}/${MAX_MOVABLE_ITEM_LEVEL} (+${ptsInfo.deltaPts} ${ptsInfo.shortStatEn})`
                }
                className={`flex items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-extrabold shadow-xs transition-colors whitespace-nowrap ${
                  nextUpgradeCost === null
                    ? 'cursor-default border border-[#d97706]/40 bg-[#fef3c7] text-[#92400e]'
                    : canAffordUpgrade
                      ? 'cursor-pointer bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-[#2b1105] hover:from-[#fbbf24] hover:to-[#b45309]'
                      : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
                }`}
              >
                <ArrowUpCircle className="h-3 w-3" />
                <span className="font-mono-tabular">
                  {nextUpgradeCost === null
                    ? `Máx ${MAX_MOVABLE_ITEM_LEVEL}`
                    : `Nv.${itemLv + 1} (+${ptsInfo.deltaPts} pts) · $${nextUpgradeCost.toLocaleString()}`}
                </span>
              </button>
            )}

            {storedInstances.length > 0 && (
              <button
                type="button"
                onClick={() => onPlaceStoredItem(storedInstances[0])}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[10px] font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65] whitespace-nowrap sm:text-[11px]"
              >
                <MapPin className="h-3 w-3" />
                <span>{t.placeItemBtn}</span>
              </button>
            )}

            {placedInstances.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => onStartMoveItem(placedInstances[placedInstances.length - 1])}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2 py-1 text-[10px] font-bold text-white shadow-xs transition-colors hover:from-[#26d6bf] hover:to-[#0f766e] whitespace-nowrap sm:text-[11px]"
                >
                  <Move className="h-3 w-3" />
                  <span>+ {t.moveItemBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStoreItem(placedInstances[placedInstances.length - 1])}
                  disabled={!canAffordStore}
                  title={
                    isLastEssentialPlaced
                      ? lang === 'es'
                        ? 'Debes mantener al menos 1 instalado (usa + Mover)'
                        : 'Keep at least 1 placed (use + Move)'
                      : canAffordStore
                        ? lang === 'es'
                          ? `Almacenar por $${STORE_ITEM_FEE_USD}`
                          : `Store for $${STORE_ITEM_FEE_USD}`
                        : lang === 'es'
                          ? `Necesitas $${STORE_ITEM_FEE_USD} para almacenar`
                          : `Need $${STORE_ITEM_FEE_USD} to store`
                  }
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold shadow-xs transition-colors whitespace-nowrap sm:text-[11px] ${
                    canAffordStore
                      ? 'cursor-pointer border-[#e3be8a] bg-[#fff4de] text-[#7c4314] hover:bg-[#fde8c4]'
                      : 'cursor-not-allowed border-[#e0c7a5] bg-[#ede0ce] text-[#9b7d66]'
                  }`}
                >
                  <Archive className="h-3 w-3" />
                  <span className="font-mono-tabular">
                    {STORE_ITEM_FEE_USD > 0
                      ? `${t.storeItemBtn} · $${STORE_ITEM_FEE_USD}`
                      : t.storeItemBtn}
                  </span>
                </button>
              </>
            )}

            {isMaxOwned ? (
              <button
                type="button"
                disabled
                className="font-mono-tabular shrink-0 cursor-not-allowed rounded-lg border border-[#d97706]/35 bg-[#fef3c7] px-2.5 py-1 text-[10.5px] font-extrabold text-[#92400e] whitespace-nowrap"
              >
                {lang === 'es' ? `Máx. ${maxQty}/${maxQty}` : `Max ${maxQty}/${maxQty}`}
              </button>
            ) : cappedByLevel && nextUnlockLv ? (
              <button
                type="button"
                disabled
                title={
                  lang === 'es'
                    ? `Alcanza el Nivel ${nextUnlockLv} para comprar otra unidad (${ownedCount + 1}/${maxQty})`
                    : `Reach Level ${nextUnlockLv} to buy another unit (${ownedCount + 1}/${maxQty})`
                }
                className="font-mono-tabular inline-flex shrink-0 cursor-not-allowed items-center gap-1 rounded-lg border border-[#d97706]/35 bg-[#fff7ed] px-2.5 py-1 text-[10.5px] font-extrabold text-[#9a3412] whitespace-nowrap"
              >
                <Lock className="h-3 w-3 shrink-0" />
                <span>{lang === 'es' ? `Nv.${nextUnlockLv}` : `Lv.${nextUnlockLv}`}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canBuyCopy}
                onClick={() => onBuyShopItem(item.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                  canBuyCopy
                    ? 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]'
                    : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
                }`}
              >
                {locked
                  ? `${c.level} ${item.requiredLevel}`
                  : owned
                    ? `+ ${t.buyBtn} · $${item.costMoney.toLocaleString()}`
                    : `${t.buyBtn} · $${item.costMoney.toLocaleString()}`}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderGoldenCard = (item: GoldenRewardConfig) => {
    const rText = getGoldenRewardText(item.id, lang);
    const isPermanent = item.category !== 'boost';
    const owned = isPermanent && snapshot.unlockedRewards.includes(item.id);
    const activeSeconds = item.category === 'boost' ? getActiveBoostSeconds(item.id) : 0;
    const canAfford = snapshot.goldenTickets >= item.cost;
    const disabled = owned || !canAfford;

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-xl border p-2 transition-colors ${
          owned
            ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
            : activeSeconds > 0
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="flex items-start gap-2">
          <ShopItemIllustration
            itemId={item.id}
            category="vip"
            className="h-10 w-10 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1.5">
              <h4 className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10] sm:text-[13px]">
                {rText.name}
              </h4>
              <span className="font-mono-tabular inline-flex shrink-0 items-center gap-0.5 rounded border border-[#f59e0b]/55 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-1.5 py-0.5 text-[11px] font-extrabold text-[#6e3500]">
                <Ticket className="h-3 w-3 shrink-0 text-[#c96a00]" />
                {item.cost}
              </span>
            </div>

            <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[#6b4228] sm:text-[11px]">
              {rText.description}
            </p>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-1.5">
          {activeSeconds > 0 ? (
            <span className="font-mono-tabular truncate rounded border border-[#f59e0b]/45 bg-[#fff2c2] px-1.5 py-0.5 text-[10px] font-bold text-[#b45309]">
              {t.active} {formatTimer(activeSeconds)}
            </span>
          ) : owned ? (
            <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[10px] font-bold text-[#047857]">
              <Check className="h-3 w-3 shrink-0" />
              <span className="truncate">{item.category === 'decor' ? t.installed3D : t.unlocked}</span>
            </span>
          ) : (
            <span className="truncate text-[10px] font-medium text-[#8a5b3c]">
              {item.category === 'boost' ? t.duration2m : t.permanent}
            </span>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={() => onRedeem(item.id)}
            className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              owned
                ? 'cursor-default border border-[#16be7e]/35 bg-[#d1fae5] text-[#047857]'
                : canAfford
                  ? 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] shadow-xs hover:from-[#ffe277] hover:to-[#f09b1d]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
            }`}
          >
            {owned
              ? t.obtained
              : activeSeconds > 0
                ? t.add2m
                : `${t.redeem} · ${item.cost}`}
          </button>
        </div>
      </div>
    );
  };

  const selectedPack = transferSession
    ? paymentService.getPackById(transferSession.packId)
    : undefined;

  const ITEMS_PER_PAGE = 4;
  const activeItemCount =
    activeTab === 'seating'
      ? seatingItems.length
      : activeTab === 'tools'
        ? tools.length
        : activeTab === 'ornaments'
          ? ornamentsSub === 'cash'
            ? ornaments.length
            : decors.length
          : activeTab === 'machines'
            ? machines.length
            : activeTab === 'coins' && !transferSession
              ? COIN_PACKS_CATALOG.length
              : activeTab === 'paypal' && paypalSub === 'history'
                ? payoutHistory.length
                : 0;

  const totalPages = Math.max(1, Math.ceil(activeItemCount / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = safePage * ITEMS_PER_PAGE;

  const switchTab = (tab: ShopCategoryTab) => {
    setActiveTab(tab);
    setPage(0);
    if (tab !== 'coins') setTransferSession(null);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[740px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3 py-1.5 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffd54f]" />
              <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef] sm:text-lg">
                {t.title}
              </h2>
            </div>
            <p className="hidden truncate text-[11px] text-[#f6d9b3] sm:block [@media(max-height:540px)]:hidden">
              {t.subtitle}
            </p>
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

        {/* Barra de categorías compacta con scroll horizontal sin recortes */}
        <div className="bakery-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#e5c290] bg-[#fff7e7] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => switchTab('seating')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'seating'
                ? 'bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Armchair className="h-3 w-3 shrink-0" />
            <span>
              {lang === 'en' ? 'Tables & Seating' : 'Mesas y Asientos'} ({seatingItems.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('tools')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'tools'
                ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Wrench className="h-3 w-3 shrink-0" />
            <span>{t.tabTools} ({tools.length})</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('ornaments')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'ornaments'
                ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Flower2 className="h-3 w-3 shrink-0" />
            <span>{t.tabOrnaments} ({ornaments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('machines')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'machines'
                ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Factory className="h-3 w-3 shrink-0" />
            <span>{t.tabMachines} ({machines.length})</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('vip')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'vip'
                ? 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Ticket className="h-3 w-3 shrink-0" />
            <span>{t.tabVip}</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('paypal')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'paypal'
                ? 'bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Wallet className="h-3 w-3 shrink-0" />
            <span>{t.tabPaypal}</span>
          </button>

          <button
            type="button"
            onClick={() => switchTab('coins')}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeTab === 'coins'
                ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Coins className="h-3 w-3 shrink-0" />
            <span>{t.tabCoins}</span>
          </button>
        </div>

        {/* Contenido interno desplazable para evitar cortes en cualquier pantalla */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-2 sm:p-2.5">
          {activeTab === 'seating' && (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#b45309]">
                  <Armchair className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === 'en'
                      ? 'Tables, Chairs & Seating'
                      : 'Mesas, Sillas y Asientos'}
                  </span>
                </div>
                <span className="rounded-md border border-[#16be7e]/35 bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                  {lang === 'en'
                    ? 'Buy multiple copies anytime with $'
                    : 'Compra varias unidades cuando tengas $'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {seatingItems.slice(pageStart, pageStart + ITEMS_PER_PAGE).map(renderShopItemCard)}
              </div>
            </section>
          )}

          {activeTab === 'tools' && (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0d9488]">
                  <Wrench className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.toolsSection}</span>
                </div>
                <span className="rounded-md border border-[#0d9488]/35 bg-[#e6fffb] px-2 py-0.5 text-[10px] font-bold text-[#0f766e]">
                  {lang === 'en'
                    ? 'Tables & chairs: buy 1 by 1 (up to 10) and place with + Move'
                    : 'Mesas y sillas: compra 1 a 1 (hasta 10) y colócalas con + Mover'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {tools.slice(pageStart, pageStart + ITEMS_PER_PAGE).map(renderShopItemCard)}
              </div>
            </section>
          )}

          {activeTab === 'ornaments' && (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOrnamentsSub('cash');
                    setPage(0);
                  }}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                    ornamentsSub === 'cash'
                      ? 'bg-[#e04c42] text-white'
                      : 'border border-[#e3be8a] bg-[#fff4de] text-[#6b4228]'
                  }`}
                >
                  <Flower2 className="h-3 w-3 shrink-0" />
                  <span>{t.ornamentsCashSection}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrnamentsSub('tickets');
                    setPage(0);
                  }}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                    ornamentsSub === 'tickets'
                      ? 'bg-[#d97706] text-white'
                      : 'border border-[#e3be8a] bg-[#fff4de] text-[#6b4228]'
                  }`}
                >
                  <Ticket className="h-3 w-3 shrink-0" />
                  <span>{t.decorSection}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ornamentsSub === 'cash'
                  ? ornaments.slice(pageStart, pageStart + ITEMS_PER_PAGE).map(renderShopItemCard)
                  : decors.slice(pageStart, pageStart + ITEMS_PER_PAGE).map(renderGoldenCard)}
              </div>
            </section>
          )}

          {activeTab === 'machines' && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7c3aed]">
                <Factory className="h-3.5 w-3.5 shrink-0" />
                <span>{t.machinesSection}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {machines.slice(pageStart, pageStart + ITEMS_PER_PAGE).map(renderShopItemCard)}
              </div>
            </section>
          )}

          {activeTab === 'vip' && (
            <div className="flex flex-col gap-2">
              {/* Fila compacta de resumen VIP + anuncios AdMob */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/55 bg-[#fff8dc] px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6b4228]">
                  <span>
                    {t.vipServed}{' '}
                    <strong className="font-mono-tabular text-[#361c10]">
                      {snapshot.economy.vipServed}
                    </strong>
                  </span>
                  <span>
                    {t.totalTicketsEarned}{' '}
                    <strong className="font-mono-tabular text-[#b45309]">
                      {snapshot.economy.goldenTicketsEarned}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2.5 py-1 text-[11px] font-bold text-[#3f1a06] shadow-xs transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                  >
                    <Play className="h-3 w-3" />
                    <span>{t.adTicketsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                  >
                    <Play className="h-3 w-3" />
                    <span>{t.adDoubleBtn}</span>
                  </button>
                </div>
              </div>

              {/* Sub-selector Boosts / Mejoras Exclusivas */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVipSub('boosts')}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    vipSub === 'boosts'
                      ? 'bg-[#b45309] text-white'
                      : 'border border-[#e3be8a] bg-[#fff4de] text-[#6b4228]'
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  <span>{t.boostsSection}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVipSub('perks')}
                  className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    vipSub === 'perks'
                      ? 'bg-[#7c3aed] text-white'
                      : 'border border-[#e3be8a] bg-[#fff4de] text-[#6b4228]'
                  }`}
                >
                  <Award className="h-3 w-3" />
                  <span>{t.perksSection}</span>
                </button>
              </div>

              {vipSub === 'boosts' ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 [@media(max-height:540px)]:grid-cols-3">
                  {boosts.map(renderGoldenCard)}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {perks.map(renderGoldenCard)}
                </div>
              )}
            </div>
          )}

          {activeTab === 'paypal' && (() => {
            const minTickets = REWARD_ECONOMY_CONFIG.MIN_PAYPAL_WITHDRAWAL_TICKETS;
            const currentTickets = snapshot.goldenTickets;
            const progressPct = Math.min(100, Math.round((currentTickets / minTickets) * 100));
            const remaining = Math.max(0, minTickets - currentTickets);
            const isGuestAccount = !user || user.isGuest;
            const parsedAmount = Math.max(0, Math.floor(Number(paypalTicketsInput) || 0));
            const previewUsd = ticketsToUsd(parsedAmount);
            const canSubmitPayout =
              !isGuestAccount && currentTickets >= minTickets && parsedAmount >= minTickets && parsedAmount <= currentTickets;

            return (
              <div className="flex flex-col gap-2">
                {/* Barra superior con tasa + sub-pestañas Retiro / Historial */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaypalSub('withdraw');
                        setPage(0);
                      }}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        paypalSub === 'withdraw'
                          ? 'bg-[#1d4ed8] text-white'
                          : 'border border-[#c7d2fe] bg-[#eff6ff] text-[#1e40af]'
                      }`}
                    >
                      <Wallet className="h-3 w-3" />
                      <span>{tp.formTitle}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaypalSub('history');
                        setPage(0);
                      }}
                      className={`flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        paypalSub === 'history'
                          ? 'bg-[#6e3319] text-white'
                          : 'border border-[#e3be8a] bg-[#fff4de] text-[#6b4228]'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span>
                        {tp.historyTitle} ({payoutHistory.length})
                      </span>
                    </button>
                  </div>

                  <span className="font-mono-tabular rounded border border-[#2563eb]/30 bg-[#eff6ff] px-2 py-0.5 text-[10px] font-bold text-[#1e40af]">
                    {tp.rateBadge}
                  </span>
                </div>

                {paypalSub === 'withdraw' ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                    {/* Columna izquierda: Saldo + Progreso */}
                    <div className="flex flex-col justify-between gap-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        <div className="rounded-xl border border-[#f59e0b]/55 bg-[#fff9e2] p-2">
                          <div className="truncate text-[9px] font-bold uppercase text-[#92400e]">
                            {tp.balanceLabel}
                          </div>
                          <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#5c2b00]">
                            {currentTickets.toLocaleString()}
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#16be7e]/50 bg-[#ecfdf5] p-2">
                          <div className="truncate text-[9px] font-bold uppercase text-[#047857]">
                            {tp.usdValueLabel}
                          </div>
                          <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#065f46]">
                            {formatUsdFromTickets(currentTickets, 2)}
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#14b8a6]/45 bg-[#f0fdfa] p-2">
                          <div className="flex items-center gap-0.5 truncate text-[9px] font-bold uppercase text-[#0f766e]">
                            <Users className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate">{tp.referralBonusLabel}</span>
                          </div>
                          <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#115e59]">
                            +{referralBonusTickets.toLocaleString()}
                            {referralPendingFraction > 0 && (
                              <span className="text-[10px] font-bold">
                                (+{referralPendingFraction.toFixed(1)})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="truncate font-bold text-[#361c10]">{tp.minProgressTitle}</span>
                          <span className="font-mono-tabular shrink-0 font-extrabold text-[#1d4ed8]">
                            {progressPct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#ecd9bc]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              remaining === 0
                                ? 'bg-gradient-to-r from-[#16be7e] to-[#059669]'
                                : 'bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#2563eb]'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="truncate text-[10px] font-semibold text-[#6b4228]">
                            {remaining === 0
                              ? tp.minReached
                              : tp.minProgressNeed.replace('{need}', remaining.toLocaleString())}
                          </span>
                          <button
                            type="button"
                            onClick={() => onWatchAd('free_tickets')}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2 py-1 text-[10px] font-bold text-[#3f1a06] shadow-xs"
                          >
                            <Play className="h-3 w-3" />
                            <span>{tp.watchAdBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Columna derecha: Formulario compacto */}
                    <form
                      onSubmit={handleSubmitPayPalPayout}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#c7d2fe] bg-white p-2.5"
                    >
                      {isGuestAccount && (
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#f59e0b]/45 bg-[#fff8dc] px-2 py-1 text-[10px] font-semibold text-[#92400e]">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span className="line-clamp-2">{tp.guestLockedMsg}</span>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="block">
                          <span className="block text-[10px] font-bold text-[#361c10]">
                            {tp.emailLabel}
                          </span>
                          <input
                            type="email"
                            value={paypalEmail}
                            onChange={(e) => setPaypalEmail(e.target.value)}
                            placeholder={tp.emailPlaceholder}
                            disabled={isGuestAccount}
                            required
                            className="mt-0.5 h-8 w-full rounded-lg border border-[#d6b78d] bg-[#fffcf5] px-2.5 text-xs font-medium text-[#361c10] focus:border-[#2563eb] focus:outline-none disabled:opacity-60"
                          />
                        </label>

                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <label
                              htmlFor="paypal-tickets-input"
                              className="text-[10px] font-bold text-[#361c10]"
                            >
                              {tp.amountLabel}
                            </label>
                            <span className="font-mono-tabular text-[10px] font-extrabold text-[#047857]">
                              = ${previewUsd.toFixed(2)} USD
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1">
                            <input
                              id="paypal-tickets-input"
                              type="number"
                              min={minTickets}
                              step={1}
                              value={paypalTicketsInput}
                              onChange={(e) => setPaypalTicketsInput(e.target.value)}
                              disabled={isGuestAccount}
                              required
                              className="font-mono-tabular h-8 w-full rounded-lg border border-[#d6b78d] bg-[#fffcf5] px-2.5 text-xs font-bold text-[#361c10] focus:border-[#2563eb] focus:outline-none disabled:opacity-60"
                            />
                            <button
                              type="button"
                              disabled={isGuestAccount}
                              onClick={() => setPaypalTicketsInput(String(minTickets))}
                              className="h-8 shrink-0 cursor-pointer rounded-lg border border-[#dfb580] bg-[#fff4de] px-2 text-[10px] font-bold text-[#6b4228] hover:bg-[#ffebca] disabled:opacity-50"
                            >
                              {tp.minBtn}
                            </button>
                            <button
                              type="button"
                              disabled={isGuestAccount || currentTickets < minTickets}
                              onClick={() => setPaypalTicketsInput(String(currentTickets))}
                              className="h-8 shrink-0 cursor-pointer rounded-lg border border-[#16be7e]/45 bg-[#ecfdf5] px-2 text-[10px] font-bold text-[#047857] hover:bg-[#d1fae5] disabled:opacity-50"
                            >
                              {tp.maxBtn}
                            </button>
                          </div>
                        </div>
                      </div>

                      {paypalError && (
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#ef4444]/40 bg-[#fef2f2] px-2 py-1 text-[10px] font-bold text-[#b91c1c]">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span className="line-clamp-2">{paypalError}</span>
                        </div>
                      )}

                      {paypalSuccess && (
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#16be7e]/50 bg-[#ecfdf5] px-2 py-1 text-[10px] font-bold text-[#065f46]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                          <span className="line-clamp-2">{paypalSuccess}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={!canSubmitPayout}
                        className={`flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-extrabold shadow-xs transition-colors ${
                          canSubmitPayout
                            ? 'bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-white hover:from-[#3b82f6] hover:to-[#1e40af]'
                            : 'cursor-not-allowed bg-[#e5d8c6] text-[#8d7461]'
                        }`}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>{tp.submitBtn}</span>
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                    {payoutHistory.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#8a5b3c]">{tp.noHistory}</p>
                    ) : (
                      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {payoutHistory
                          .slice(pageStart, pageStart + ITEMS_PER_PAGE)
                          .map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[#ead3b0] bg-white px-2.5 py-1.5 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-mono-tabular font-bold text-[#361c10]">
                                  ${item.usdAmount.toFixed(2)} USD{' '}
                                  <span className="text-[10px] font-normal text-[#7a4b2a]">
                                    ({item.ticketsAmount.toLocaleString()} {c.ticketPlural})
                                  </span>
                                </div>
                                <div className="truncate text-[10px] text-[#6b4228]">
                                  {item.paypalEmail} · {new Date(item.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              <span className="shrink-0 rounded border border-[#f59e0b]/45 bg-[#fff8dc] px-1.5 py-0.5 text-[10px] font-extrabold text-[#b45309]">
                                {tp.statusPending}
                              </span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {activeTab === 'coins' && !transferSession && (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                  <Coins className="h-3.5 w-3.5" />
                  <span>{t.coinsSection}</span>
                </div>
                {lastReceipt && (
                  <div className="flex items-center gap-1 rounded-lg border border-[#16be7e]/55 bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-[#065f46]">
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-[#059669]" />
                    <span className="truncate">
                      {t.transferSuccessTitle} (+${lastReceipt.cashReward.toLocaleString()})
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {COIN_PACKS_CATALOG.slice(pageStart, pageStart + ITEMS_PER_PAGE).map((pack) => {
                  const pText = getCoinPackText(pack.id, lang);
                  return (
                    <div
                      key={pack.id}
                      className={`relative flex flex-col justify-between rounded-xl border p-2 ${
                        pack.badge === 'best_value'
                          ? 'border-[#f59e0b]/70 bg-gradient-to-b from-[#fff9e2] to-[#fff2c2]'
                          : pack.badge === 'popular'
                            ? 'border-[#16be7e]/55 bg-[#f2fdf8]'
                            : 'border-[#e3be8a] bg-[#fffaf1]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10] sm:text-[13px]">
                            {pText.name}
                          </h4>
                          {pack.badge && (
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                pack.badge === 'best_value'
                                  ? 'bg-[#f59e0b] text-[#3b1806]'
                                  : 'bg-[#16be7e] text-white'
                              }`}
                            >
                              {pack.badge === 'best_value' ? t.bestValueBadge : t.popularBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-[#6b4228]">{pText.subtitle}</p>

                        <div className="font-mono-tabular mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                          <span className="rounded border border-[#16be7e]/35 bg-[#e6fcf4] px-1.5 py-0.5 text-[#047857]">
                            +${pack.cashReward.toLocaleString()}
                          </span>
                          {pack.bonusTickets > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-[#f59e0b]/45 bg-[#fff3c4] px-1.5 py-0.5 text-[#92400e]">
                              <Ticket className="h-3 w-3 text-[#d97706]" />+{pack.bonusTickets}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-[#e5c290]/60 pt-1.5">
                        <span className="font-mono-tabular text-sm font-extrabold text-[#361c10]">
                          {pack.fiatDisplay}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectPack(pack)}
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                        >
                          <Landmark className="h-3 w-3" />
                          <span>{t.selectPackBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'coins' && transferSession && selectedPack && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Landmark className="h-4 w-4 text-[#047857]" />
                  <h3 className="text-xs font-extrabold text-[#361c10] sm:text-sm">{t.transferTitle}</h3>
                </div>
                <button
                  type="button"
                  disabled={transferBusy}
                  onClick={() => {
                    setTransferSession(null);
                    setTransferError(null);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfb580] bg-[#fff4de] px-2 py-0.5 text-[11px] font-bold text-[#6b4228] hover:bg-[#ffebca]"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>{t.transferBackBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                {/* Columna izquierda: Datos bancarios */}
                <div className="space-y-1.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2 border-b border-[#ecd5b2] pb-1">
                    <span className="text-[#7a4b2a]">{t.transferBeneficiary}</span>
                    <span className="truncate font-bold text-[#361c10]">{transferSession.beneficiary}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#ecd5b2] pb-1">
                    <span className="text-[#7a4b2a]">{t.transferBank}</span>
                    <span className="truncate font-bold text-[#361c10]">{transferSession.bankName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 border-b border-[#ecd5b2] pb-1">
                    <span className="shrink-0 text-[#7a4b2a]">{t.transferAccount}</span>
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="font-mono-tabular truncate font-bold text-[#361c10]">
                        {transferSession.ibanOrClabe}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('account', transferSession.ibanOrClabe)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded border border-[#dfb580] bg-[#fff4de] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228]"
                      >
                        <Copy className="h-2.5 w-2.5" />
                        <span>{copiedField === 'account' ? t.transferCopied : t.transferCopy}</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="shrink-0 text-[#7a4b2a]">{t.transferReference}</span>
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="font-mono-tabular rounded bg-[#fff3c4] px-1.5 py-0.5 font-extrabold text-[#92400e]">
                        {transferSession.referenceCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('ref', transferSession.referenceCode)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded border border-[#dfb580] bg-[#fff4de] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228]"
                      >
                        <Copy className="h-2.5 w-2.5" />
                        <span>{copiedField === 'ref' ? t.transferCopied : t.transferCopy}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Columna derecha: Resumen + nota + acciones */}
                <div className="flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#16be7e]/45 bg-[#ecfdf5] px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-[#065f46]">
                        {getCoinPackText(selectedPack.id, lang).name}
                      </div>
                      <div className="font-mono-tabular text-[11px] font-bold text-[#047857]">
                        +${selectedPack.cashReward.toLocaleString()}
                        {selectedPack.bonusTickets > 0
                          ? ` · +${selectedPack.bonusTickets} ${c.ticketPlural}`
                          : ''}
                      </div>
                    </div>
                    <div className="font-mono-tabular shrink-0 rounded-lg bg-[#047857] px-2.5 py-1 text-xs font-extrabold text-white">
                      {transferSession.amountDisplay}
                    </div>
                  </div>

                  <p className="line-clamp-2 rounded-lg border border-[#f59e0b]/40 bg-[#fff8dc] px-2.5 py-1.5 text-[10px] leading-snug text-[#78350f]">
                    {t.transferSimNote}
                  </p>

                  {transferError && (
                    <p className="rounded-lg border border-[#ef4444]/40 bg-[#fef2f2] px-2.5 py-1 text-[11px] font-bold text-[#b91c1c]">
                      {transferError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={transferBusy}
                      onClick={() => {
                        setTransferSession(null);
                        setTransferError(null);
                      }}
                      className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-1.5 text-xs font-bold text-[#6b4228] hover:bg-[#ffeed2]"
                    >
                      {c.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={transferBusy}
                      onClick={handleConfirmTransfer}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65] disabled:opacity-70"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{transferBusy ? t.transferProcessing : t.transferConfirmBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Pie fijo con paginación ligera cuando la categoría supera 4 tarjetas */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-3.5 py-2 text-xs text-[#6b4228]">
          {totalPages > 1 ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#dfb580] bg-[#fffcf5] text-[#6b4228] transition-colors hover:bg-[#ffeed2] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-tabular px-1 text-[11px] font-extrabold text-[#5a2813]">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#dfb580] bg-[#fffcf5] text-[#6b4228] transition-colors hover:bg-[#ffeed2] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate pr-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
              <span className="truncate text-[11px]">{t.footerHint}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-3.5 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {t.backToShop}
          </button>
        </div>
      </div>
    </div>
  );
};

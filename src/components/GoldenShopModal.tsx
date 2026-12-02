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
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Factory,
  Flower2,
  Landmark,
  Lock,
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
  GOLDEN_SHOP_CATALOG,
  GoldenRewardConfig,
  GoldenRewardId,
  SHOP_ITEMS_CATALOG,
  ShopItemConfig,
  ShopItemId,
} from '../types/bakery';

export type ShopCategoryTab = 'tools' | 'ornaments' | 'machines' | 'vip' | 'paypal' | 'coins';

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
  initialTab = 'tools',
  onClose,
  onRedeem,
  onBuyShopItem,
  onStartMoveItem,
  onCreditCoinPack,
  onRequestPayPalPayout,
  onWatchAd,
}) => {
  const { lang, text } = useLanguage();
  const t = text.shop;
  const tp = text.paypal;
  const c = text.common;

  const [activeTab, setActiveTab] = useState<ShopCategoryTab>(initialTab);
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
  }, [initialTab]);

  const tools = SHOP_ITEMS_CATALOG.filter((item) => item.category === 'tool');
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
    const owned = snapshot.ownedShopItems.includes(item.id);
    const locked = snapshot.level < item.requiredLevel;
    const canAfford = snapshot.money >= item.costMoney;
    const disabled = owned || locked || !canAfford;

    return (
      <div
        key={item.id}
        className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
          owned
            ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
            : locked
              ? 'border-[#e0c7a5] bg-[#f8efe2] opacity-85'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold text-[#361c10]">{iText.name}</h4>
            <span className="font-mono-tabular inline-flex shrink-0 items-center rounded-md border border-[#16be7e]/40 bg-[#e6fcf4] px-2 py-0.5 text-xs font-extrabold text-[#047857]">
              €{item.costMoney.toLocaleString()}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6b4228]">{iText.description}</p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          {owned ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857]">
              <Check className="h-3.5 w-3.5" />
              {item.has3DModel ? t.installed3D : t.ownedTag}
            </span>
          ) : locked ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9a6338]">
              <Lock className="h-3 w-3" />
              {t.requiresLv.replace('{lv}', String(item.requiredLevel))}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[#8a5b3c]">{t.permanent}</span>
          )}

          {owned ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStartMoveItem(item.id)}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:from-[#26d6bf] hover:to-[#0f766e] whitespace-nowrap"
              >
                <Move className="h-3.5 w-3.5" />
                <span>{t.moveItemBtn}</span>
              </button>
              <span className="rounded-lg border border-[#16be7e]/35 bg-[#d1fae5] px-2.5 py-1.5 text-xs font-bold text-[#047857] whitespace-nowrap">
                {t.obtained}
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onBuyShopItem(item.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                !locked && canAfford
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
              }`}
            >
              {locked
                ? `${c.level} ${item.requiredLevel}`
                : `${t.buyBtn} · €${item.costMoney.toLocaleString()}`}
            </button>
          )}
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
        className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
          owned
            ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
            : activeSeconds > 0
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-bold text-[#361c10]">{rText.name}</h4>
            <span className="font-mono-tabular inline-flex shrink-0 items-center gap-1 rounded-md border border-[#f59e0b]/55 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-2 py-0.5 text-xs font-extrabold text-[#6e3500]">
              <Ticket className="h-3 w-3 text-[#c96a00]" />
              {item.cost}
            </span>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[#6b4228]">{rText.description}</p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          {activeSeconds > 0 ? (
            <span className="font-mono-tabular rounded-md border border-[#f59e0b]/45 bg-[#fff2c2] px-2 py-0.5 text-[11px] font-bold text-[#b45309]">
              {t.active} {formatTimer(activeSeconds)}
            </span>
          ) : owned ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857]">
              <Check className="h-3.5 w-3.5" />
              {item.category === 'decor' ? t.installed3D : t.unlocked}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[#8a5b3c]">
              {item.category === 'boost' ? t.duration2m : t.permanent}
            </span>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={() => onRedeem(item.id)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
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

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 shrink-0 text-[#ffd54f]" />
              <h2 className="font-display truncate text-xl font-bold text-[#fff9ef]">
                {t.title}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#f6d9b3]">{t.subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded-xl border border-[#16be7e]/55 bg-[#064e3b]/80 px-2.5 py-1 text-right">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#a7f3d0]">
                {t.yourCash}
              </div>
              <div className="font-mono-tabular text-sm font-extrabold text-[#ecfdf5]">
                €{snapshot.money.toFixed(0)}
              </div>
            </div>

            <div className="rounded-xl border border-[#f59e0b]/70 bg-gradient-to-b from-[#fff3b0] to-[#ffd24c] px-2.5 py-1 text-right shadow-xs">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#854000]">
                {t.yourTickets}
              </div>
              <div className="font-mono-tabular flex items-center justify-end gap-1 text-sm font-extrabold text-[#5c2b00]">
                <Ticket className="h-3.5 w-3.5 text-[#c96a00]" />
                <span>{snapshot.goldenTickets}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-2 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              title={c.close}
              aria-label={c.close}
            >
              <X className="h-4 w-4" />
              <span>{c.close}</span>
            </button>
          </div>
        </div>

        {/* Barra de categorías compacta */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#e5c290] bg-[#fff7e7] px-4 py-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('tools');
              setTransferSession(null);
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'tools'
                ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>{t.tabTools}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ornaments');
              setTransferSession(null);
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'ornaments'
                ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Flower2 className="h-3.5 w-3.5" />
            <span>{t.tabOrnaments}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('machines');
              setTransferSession(null);
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'machines'
                ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Factory className="h-3.5 w-3.5" />
            <span>{t.tabMachines}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('vip');
              setTransferSession(null);
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'vip'
                ? 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>{t.tabVip}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('paypal');
              setTransferSession(null);
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'paypal'
                ? 'bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>{t.tabPaypal}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('coins')}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'coins'
                ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Coins className="h-3.5 w-3.5" />
            <span>{t.tabCoins}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'tools' && (
            <section>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d9488]">
                <Wrench className="h-4 w-4" />
                <span>{t.toolsSection}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {tools.map(renderShopItemCard)}
              </div>
            </section>
          )}

          {activeTab === 'ornaments' && (
            <div className="space-y-5">
              <section>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#e04c42]">
                  <Flower2 className="h-4 w-4" />
                  <span>{t.ornamentsCashSection}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ornaments.map(renderShopItemCard)}
                </div>
              </section>

              <section>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d9488]">
                  <Ticket className="h-4 w-4 text-[#d97706]" />
                  <span>{t.decorSection}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {decors.map(renderGoldenCard)}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'machines' && (
            <section>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                <Factory className="h-4 w-4" />
                <span>{t.machinesSection}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {machines.map(renderShopItemCard)}
              </div>
            </section>
          )}

          {activeTab === 'vip' && (
            <div className="space-y-4">
              {/* Resumen VIP */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3be8a] bg-[#fff4de] px-4 py-2 text-xs text-[#6b4228]">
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

              {/* Espacios AdMob Recompensados */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#f59e0b]/55 bg-[#fff8dc] p-3.5 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-extrabold text-[#92400e]">{t.adTitle}</div>
                  <p className="mt-0.5 text-[11px] text-[#6b4228]">{t.adDesc}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-2 text-xs font-bold text-[#3f1a06] shadow-xs transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{t.adTicketsBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>{t.adDoubleBtn}</span>
                  </button>
                </div>
              </div>

              {/* Potenciadores Temporales */}
              <section>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#b45309]">
                  <Zap className="h-4 w-4 text-[#ee5a4f]" />
                  <span>{t.boostsSection}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {boosts.map(renderGoldenCard)}
                </div>
              </section>

              {/* Mejoras Exclusivas */}
              <section>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                  <Award className="h-4 w-4 text-[#d97706]" />
                  <span>{t.perksSection}</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {perks.map(renderGoldenCard)}
                </div>
              </section>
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
              <div className="space-y-3.5">
                {/* Cabecera de tasa de conversión */}
                <div className="rounded-xl border border-[#2563eb]/35 bg-gradient-to-r from-[#eff6ff] via-[#f8fafc] to-[#ecfdf5] px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#1d4ed8]">
                      <Wallet className="h-4 w-4 shrink-0" />
                      <span>{tp.title}</span>
                    </div>
                    <span className="font-mono-tabular rounded-md border border-[#2563eb]/30 bg-white px-2 py-0.5 text-[11px] font-bold text-[#1e40af]">
                      {tp.rateBadge}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#475569]">{tp.earnRuleNote}</p>
                </div>

                {/* Tarjetas de saldo, USD exacto y referidos */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#f59e0b]/55 bg-[#fff9e2] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#92400e]">
                      <Ticket className="h-3.5 w-3.5 text-[#d97706]" />
                      <span>{tp.balanceLabel}</span>
                    </div>
                    <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#5c2b00]">
                      {currentTickets.toLocaleString()}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#16be7e]/50 bg-[#ecfdf5] p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                      {tp.usdValueLabel}
                    </div>
                    <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#065f46]">
                      {formatUsdFromTickets(currentTickets, 4)}{' '}
                      <span className="text-xs font-bold">USD</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#14b8a6]/45 bg-[#f0fdfa] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">
                      <Users className="h-3.5 w-3.5 text-[#0d9488]" />
                      <span>{tp.referralBonusLabel}</span>
                    </div>
                    <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#115e59]">
                      +{referralBonusTickets.toLocaleString()}
                      {referralPendingFraction > 0 && (
                        <span className="ml-1.5 text-[11px] font-bold text-[#0f766e]">
                          (+{referralPendingFraction.toFixed(1)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Barra de progreso hacia el mínimo de $5.00 USD */}
                <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#361c10]">{tp.minProgressTitle}</span>
                    <span className="font-mono-tabular font-extrabold text-[#1d4ed8]">
                      {currentTickets.toLocaleString()} / {minTickets.toLocaleString()} ({progressPct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ecd9bc]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        remaining === 0
                          ? 'bg-gradient-to-r from-[#16be7e] to-[#059669]'
                          : 'bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#2563eb]'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#6b4228]">
                      {remaining === 0
                        ? tp.minReached
                        : tp.minProgressNeed.replace('{need}', remaining.toLocaleString())}
                    </span>
                    <button
                      type="button"
                      onClick={() => onWatchAd('free_tickets')}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-1.5 text-xs font-bold text-[#3f1a06] shadow-xs transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{tp.watchAdBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Formulario compacto de retiro PayPal */}
                <form
                  onSubmit={handleSubmitPayPalPayout}
                  className="space-y-3 rounded-xl border border-[#c7d2fe] bg-white p-3.5"
                >
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#1e40af]">
                    {tp.formTitle}
                  </div>

                  {isGuestAccount && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#f59e0b]/45 bg-[#fff8dc] px-3 py-2 text-xs font-semibold text-[#92400e]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{tp.guestLockedMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="block text-[11px] font-bold text-[#361c10]">
                        {tp.emailLabel}
                      </span>
                      <input
                        type="email"
                        value={paypalEmail}
                        onChange={(e) => setPaypalEmail(e.target.value)}
                        placeholder={tp.emailPlaceholder}
                        disabled={isGuestAccount}
                        required
                        className="mt-1 w-full rounded-lg border border-[#d6b78d] bg-[#fffcf5] px-3 py-2 text-xs font-medium text-[#361c10] focus:border-[#2563eb] focus:outline-none disabled:opacity-60"
                      />
                    </label>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="paypal-tickets-input"
                          className="text-[11px] font-bold text-[#361c10]"
                        >
                          {tp.amountLabel}
                        </label>
                        <span className="font-mono-tabular text-[11px] font-extrabold text-[#047857]">
                          = ${previewUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          id="paypal-tickets-input"
                          type="number"
                          min={minTickets}
                          step={1}
                          value={paypalTicketsInput}
                          onChange={(e) => setPaypalTicketsInput(e.target.value)}
                          disabled={isGuestAccount}
                          required
                          className="font-mono-tabular w-full rounded-lg border border-[#d6b78d] bg-[#fffcf5] px-3 py-2 text-xs font-bold text-[#361c10] focus:border-[#2563eb] focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={isGuestAccount}
                          onClick={() => setPaypalTicketsInput(String(minTickets))}
                          className="shrink-0 cursor-pointer rounded-lg border border-[#dfb580] bg-[#fff4de] px-2 py-2 text-[10px] font-bold text-[#6b4228] hover:bg-[#ffebca] disabled:opacity-50"
                        >
                          {tp.minBtn}
                        </button>
                        <button
                          type="button"
                          disabled={isGuestAccount || currentTickets < minTickets}
                          onClick={() => setPaypalTicketsInput(String(currentTickets))}
                          className="shrink-0 cursor-pointer rounded-lg border border-[#16be7e]/45 bg-[#ecfdf5] px-2 py-2 text-[10px] font-bold text-[#047857] hover:bg-[#d1fae5] disabled:opacity-50"
                        >
                          {tp.maxBtn}
                        </button>
                      </div>
                    </div>
                  </div>

                  {paypalError && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#ef4444]/40 bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#b91c1c]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{paypalError}</span>
                    </div>
                  )}

                  {paypalSuccess && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#16be7e]/50 bg-[#ecfdf5] px-3 py-2 text-xs font-bold text-[#065f46]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                      <span>{paypalSuccess}</span>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!canSubmitPayout}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold shadow-xs transition-colors ${
                        canSubmitPayout
                          ? 'bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-white hover:from-[#3b82f6] hover:to-[#1e40af]'
                          : 'cursor-not-allowed bg-[#e5d8c6] text-[#8d7461]'
                      }`}
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      <span>{tp.submitBtn}</span>
                    </button>
                  </div>
                </form>

                {/* Historial de retiros por cuenta */}
                <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#6b4228]">
                    <Clock className="h-3.5 w-3.5 text-[#d97706]" />
                    <span>{tp.historyTitle}</span>
                  </div>
                  {payoutHistory.length === 0 ? (
                    <p className="text-xs text-[#8a5b3c]">{tp.noHistory}</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {payoutHistory.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ead3b0] bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-mono-tabular font-bold text-[#361c10]">
                              ${item.usdAmount.toFixed(2)} USD{' '}
                              <span className="font-normal text-[#7a4b2a]">
                                ({item.ticketsAmount.toLocaleString()} {c.ticketPlural})
                              </span>
                            </div>
                            <div className="truncate text-[11px] text-[#6b4228]">
                              {item.paypalEmail} · {new Date(item.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md border border-[#f59e0b]/45 bg-[#fff8dc] px-2 py-0.5 text-[10px] font-extrabold text-[#b45309]">
                            {tp.statusPending}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })()}

          {activeTab === 'coins' && !transferSession && (
            <section className="space-y-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#047857]">
                  <Coins className="h-4 w-4" />
                  <span>{t.coinsSection}</span>
                </div>
                <p className="mt-0.5 text-xs text-[#6b4228]">{t.coinsSubtitle}</p>
              </div>

              {lastReceipt && (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#16be7e]/55 bg-[#ecfdf5] px-3.5 py-2.5 text-xs text-[#065f46]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <div>
                    <strong className="font-bold">{t.transferSuccessTitle}</strong>{' '}
                    <span>
                      {(lastReceipt.bonusTickets > 0
                        ? t.transferSuccessBody
                        : t.transferSuccessBodyCashOnly
                      )
                        .replace('{money}', lastReceipt.cashReward.toLocaleString())
                        .replace('{tickets}', String(lastReceipt.bonusTickets))
                        .replace('{ref}', lastReceipt.referenceCode)}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COIN_PACKS_CATALOG.map((pack) => {
                  const pText = getCoinPackText(pack.id, lang);
                  return (
                    <div
                      key={pack.id}
                      className={`relative flex flex-col justify-between rounded-xl border p-3.5 ${
                        pack.badge === 'best_value'
                          ? 'border-[#f59e0b]/70 bg-gradient-to-b from-[#fff9e2] to-[#fff2c2]'
                          : pack.badge === 'popular'
                            ? 'border-[#16be7e]/55 bg-[#f2fdf8]'
                            : 'border-[#e3be8a] bg-[#fffaf1]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#361c10]">{pText.name}</h4>
                          {pack.badge && (
                            <span
                              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                                pack.badge === 'best_value'
                                  ? 'bg-[#f59e0b] text-[#3b1806]'
                                  : 'bg-[#16be7e] text-white'
                              }`}
                            >
                              {pack.badge === 'best_value' ? t.bestValueBadge : t.popularBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#6b4228]">{pText.subtitle}</p>

                        <div className="font-mono-tabular mt-2.5 flex flex-wrap items-center gap-2 text-sm font-extrabold">
                          <span className="rounded-lg border border-[#16be7e]/35 bg-[#e6fcf4] px-2.5 py-1 text-[#047857]">
                            +€{pack.cashReward.toLocaleString()}
                          </span>
                          {pack.bonusTickets > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#f59e0b]/45 bg-[#fff3c4] px-2.5 py-1 text-[#92400e]">
                              <Ticket className="h-3.5 w-3.5 text-[#d97706]" />+{pack.bonusTickets}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e5c290]/60 pt-2.5">
                        <span className="font-mono-tabular text-base font-extrabold text-[#361c10]">
                          {pack.fiatDisplay}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectPack(pack)}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                        >
                          <Landmark className="h-3.5 w-3.5" />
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
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-[#047857]" />
                  <h3 className="text-sm font-extrabold text-[#361c10]">{t.transferTitle}</h3>
                </div>
                <button
                  type="button"
                  disabled={transferBusy}
                  onClick={() => {
                    setTransferSession(null);
                    setTransferError(null);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfb580] bg-[#fff4de] px-2.5 py-1 text-xs font-bold text-[#6b4228] hover:bg-[#ffebca]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{t.transferBackBtn}</span>
                </button>
              </div>

              <p className="text-xs text-[#6b4228]">{t.transferSubtitle}</p>

              {/* Resumen del paquete */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#16be7e]/45 bg-[#ecfdf5] px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-extrabold text-[#065f46]">
                    {getCoinPackText(selectedPack.id, lang).name}
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-xs font-bold text-[#047857]">
                    {t.transferIncludes} +€{selectedPack.cashReward.toLocaleString()}
                    {selectedPack.bonusTickets > 0
                      ? ` · +${selectedPack.bonusTickets} ${c.ticketPlural}`
                      : ''}
                  </div>
                </div>
                <div className="font-mono-tabular rounded-lg bg-[#047857] px-3 py-1 text-sm font-extrabold text-white">
                  {transferSession.amountDisplay}
                </div>
              </div>

              {/* Datos bancarios simulados */}
              <div className="space-y-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#ecd5b2] pb-1.5">
                  <span className="text-[#7a4b2a]">{t.transferBeneficiary}</span>
                  <span className="font-bold text-[#361c10]">{transferSession.beneficiary}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#ecd5b2] pb-1.5">
                  <span className="text-[#7a4b2a]">{t.transferBank}</span>
                  <span className="font-bold text-[#361c10]">{transferSession.bankName}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ecd5b2] pb-1.5">
                  <span className="text-[#7a4b2a]">{t.transferAccount}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular font-bold text-[#361c10]">
                      {transferSession.ibanOrClabe}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('account', transferSession.ibanOrClabe)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dfb580] bg-[#fff4de] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228] hover:bg-[#ffebca]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedField === 'account' ? t.transferCopied : t.transferCopy}</span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#7a4b2a]">{t.transferReference}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular rounded bg-[#fff3c4] px-2 py-0.5 font-extrabold text-[#92400e]">
                      {transferSession.referenceCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('ref', transferSession.referenceCode)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dfb580] bg-[#fff4de] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228] hover:bg-[#ffebca]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedField === 'ref' ? t.transferCopied : t.transferCopy}</span>
                    </button>
                  </div>
                </div>
              </div>

              <p className="rounded-lg border border-[#f59e0b]/40 bg-[#fff8dc] px-3 py-2 text-[11px] text-[#78350f]">
                {t.transferSimNote}
              </p>

              {transferError && (
                <p className="rounded-lg border border-[#ef4444]/40 bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#b91c1c]">
                  {transferError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={transferBusy}
                  onClick={() => {
                    setTransferSession(null);
                    setTransferError(null);
                  }}
                  className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-4 py-2 text-xs font-bold text-[#6b4228] hover:bg-[#ffeed2]"
                >
                  {c.cancel}
                </button>
                <button
                  type="button"
                  disabled={transferBusy}
                  onClick={handleConfirmTransfer}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65] disabled:cursor-wait disabled:opacity-70"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{transferBusy ? t.transferProcessing : t.transferConfirmBtn}</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Pie fijo */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#e5c290] bg-[#fff4de] px-5 py-2.5 text-xs text-[#6b4228]">
          <span className="inline-flex items-center gap-1.5 truncate pr-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
            <span className="truncate">{t.footerHint}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-4 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {t.backToShop}
          </button>
        </div>
      </div>
    </div>
  );
};

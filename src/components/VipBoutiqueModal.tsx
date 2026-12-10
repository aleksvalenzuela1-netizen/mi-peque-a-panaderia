/**
 * @file VipBoutiqueModal.tsx
 * @description Boutique Premium (Tienda VIP) de "Mi Pequeña Panadería — Simulador de Panadería 3D".
 * Ofrece 4 categorías de artículos 100% cosméticos/decorativos adquiribles exclusivamente con dinero real
 * (Google Play Billing, Stripe / Mercado Pago Web Checkout o Modo Sandbox de prueba claramente etiquetado),
 * sin otorgar ventajas injustas en los duelos clasificatorios.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  Gem,
  Palette,
  Receipt,
  ShieldCheck,
  Shirt,
  Sparkles,
  Store,
  Trophy,
  X,
} from 'lucide-react';
import {
  VIP_CATALOG,
  VIP_SEASON_1_PREMIUM_TRACK,
  VipCatalogItem,
  VipCategoryId,
  VipDuelEffectId,
  VipSkuId,
} from '../data/vipCatalog';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CHEF_OUTFITS_CATALOG,
  ChefOutfitId,
} from '../services/chefStyleService';
import {
  PaymentAdapterInfo,
  PremiumInventoryState,
  PurchaseReceiptRecord,
  vipPaymentService,
  VipPurchaseResult,
} from '../services/paymentService';
import { BakeryAvatarPreset } from '../services/playerProfileService';
import { BakeryRankTier, RANK_TIERS_META } from '../services/rankedEloService';
import { BakeryAvatarFrameId } from '../services/seasonRewardsService';
import { ShopItemId } from '../types/bakery';
import { BakeryAvatar } from './BakeryAvatar';
import { ShopItemIllustration } from './CatalogIllustrations';

type BoutiqueTabId = VipCategoryId | 'receipts';

interface VipBoutiqueModalProps {
  accountId: string | null;
  bakeryName: string;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedChefOutfitId: ChefOutfitId;
  equippedAvatarFrameId: BakeryAvatarFrameId;
  rankTier: BakeryRankTier;
  peakRankTier: BakeryRankTier;
  premiumInventory: PremiumInventoryState;
  initialTab?: VipCategoryId;
  onPurchaseSuccess: (result: VipPurchaseResult) => void;
  onEquipChefOutfit: (outfitId: ChefOutfitId) => void;
  onEquipAvatarFrame: (frameId: BakeryAvatarFrameId) => void;
  onToggleDuelEffect: (effectId: VipDuelEffectId) => void;
  onPlaceVipDecor: (shopItemId: ShopItemId) => void;
  onClaimVipPassTier?: (tier: BakeryRankTier) => Promise<void> | void;
  onClose: () => void;
}

const RANK_ORDER: BakeryRankTier[] = [
  'masa_madre',
  'hornero',
  'panadero_artesanal',
  'maestro_pastelero',
  'gran_maestro',
];

const ChefSkinPreviewStage: React.FC<{ item: VipCatalogItem }> = ({ item }) => {
  const outfit = CHEF_OUTFITS_CATALOG.find((o) => o.id === item.chefOutfitId);
  const hatColor = outfit?.swatchHat ?? item.previewAccent;
  const jacketColor = outfit?.swatchJacket ?? '#1f2937';
  const apronColor = outfit?.swatchApron ?? item.previewAccentSecondary;
  const accentColor = outfit?.swatchAccent ?? item.previewAccent;

  return (
    <div
      className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[#f59e0b]/45"
      style={{
        background: `radial-gradient(circle at 50% 25%, ${item.previewBgFrom}, ${item.previewBgTo})`,
      }}
    >
      {/* Pedestal luminoso */}
      <div
        className="absolute bottom-2 h-3 w-24 rounded-full opacity-80"
        style={{
          background: `radial-gradient(ellipse at center, ${item.previewAccent} 0%, transparent 72%)`,
        }}
      />

      {/* Partículas orbitales animadas para skin mítica */}
      {item.hasParticlesPreview && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span className="h-20 w-20 animate-[spin_8s_linear_infinite] rounded-full border border-dashed border-[#fde047]/65 motion-reduce:animate-none" />
          <span className="absolute left-6 top-4 h-1.5 w-1.5 animate-pulse rounded-full bg-[#fef08a]" />
          <span className="absolute right-7 top-6 h-2 w-2 animate-pulse rounded-full bg-[#fbbf24]" />
          <span className="absolute bottom-5 left-9 h-1.5 w-1.5 animate-pulse rounded-full bg-[#fde047]" />
          <span className="absolute bottom-6 right-9 h-1.5 w-1.5 animate-pulse rounded-full bg-[#fef08a]" />
        </div>
      )}

      {/* Miniatura estilizada 3D del Chef */}
      <svg viewBox="0 0 88 96" className="relative z-10 h-24 w-24 drop-shadow-md" aria-hidden="true">
        {/* Toque de Chef */}
        <path
          d="M27 31C22 29 21 22 26 19C28 14 35 11 44 11C53 11 60 14 62 19C67 22 66 29 61 31V37H27V31Z"
          fill={hatColor}
          stroke="#1c1109"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Banda del gorro */}
        <rect
          x="27"
          y="33"
          width="34"
          height="5.5"
          rx="2"
          fill={accentColor}
          stroke="#1c1109"
          strokeWidth="1.6"
        />
        {/* Rostro estilizado */}
        <circle cx="44" cy="46" r="10.5" fill="#f3c59b" stroke="#1c1109" strokeWidth="1.8" />
        <circle cx="40.5" cy="45" r="1.4" fill="#1c1109" />
        <circle cx="47.5" cy="45" r="1.4" fill="#1c1109" />
        <path d="M40.5 49.5Q44 52 47.5 49.5" stroke="#6b281c" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        {/* Pañuelo al cuello */}
        <path d="M35 55L44 62L53 55Z" fill={accentColor} stroke="#1c1109" strokeWidth="1.4" />
        {/* Filipina cruzada */}
        <path
          d="M25 57C25 54 31 53 44 53C57 53 63 54 63 57L66 86H22L25 57Z"
          fill={jacketColor}
          stroke="#1c1109"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Mandil */}
        <path
          d="M32 64H56L58 86H30L32 64Z"
          fill={apronColor}
          stroke="#1c1109"
          strokeWidth="1.6"
        />
        {/* Botones dorados */}
        <circle cx="38" cy="60" r="1.5" fill={accentColor} />
        <circle cx="50" cy="60" r="1.5" fill={accentColor} />
      </svg>
    </div>
  );
};

export const VipBoutiqueModal: React.FC<VipBoutiqueModalProps> = ({
  accountId,
  bakeryName,
  avatarUrl,
  avatarPreset,
  equippedChefOutfitId,
  equippedAvatarFrameId,
  rankTier,
  peakRankTier,
  premiumInventory,
  initialTab = 'skins',
  onPurchaseSuccess,
  onEquipChefOutfit,
  onEquipAvatarFrame,
  onToggleDuelEffect,
  onPlaceVipDecor,
  onClaimVipPassTier,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState<BoutiqueTabId>(initialTab);
  const [currency, setCurrency] = useState<'MXN' | 'USD'>('MXN');
  const [confirmItem, setConfirmItem] = useState<VipCatalogItem | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseBanner, setPurchaseBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
    receiptId?: string;
    purchasedItem?: VipCatalogItem;
  } | null>(null);
  const [receipts, setReceipts] = useState<PurchaseReceiptRecord[]>([]);
  const [loadingReceipts, setLoadingReceipts] = useState(false);

  const adapterInfo: PaymentAdapterInfo = useMemo(
    () => vipPaymentService.detectAdapter(),
    [],
  );

  const ownedSet = useMemo(
    () => new Set<VipSkuId>(premiumInventory.ownedItemIds),
    [premiumInventory.ownedItemIds],
  );

  const highestRankIdx = Math.max(
    RANK_ORDER.indexOf(rankTier),
    RANK_ORDER.indexOf(peakRankTier),
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmItem && !isPurchasing) {
          setConfirmItem(null);
        } else if (!isPurchasing) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmItem, isPurchasing, onClose]);

  useEffect(() => {
    if (activeTab !== 'receipts') return;
    let active = true;
    setLoadingReceipts(true);
    vipPaymentService
      .loadPurchaseReceipts(accountId)
      .then((list) => {
        if (active) setReceipts(list);
      })
      .finally(() => {
        if (active) setLoadingReceipts(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, accountId, premiumInventory.lastReceiptId]);

  const formatPrice = (item: VipCatalogItem): string =>
    currency === 'MXN' ? item.priceDisplayMxn : item.priceDisplayUsd;

  const handleConfirmPurchase = async () => {
    if (!confirmItem || isPurchasing) return;
    setIsPurchasing(true);
    setPurchaseBanner(null);

    try {
      const result = await vipPaymentService.purchaseVipItem({
        accountId,
        skuId: confirmItem.skuId,
        currency,
      });

      if (!result.ok) {
        const msg =
          result.error === 'already_owned'
            ? isEn
              ? 'You already own this VIP item.'
              : 'Ya tienes este artículo VIP en tu cuenta.'
            : result.error === 'cancelled'
              ? isEn
                ? 'Purchase cancelled.'
                : 'Compra cancelada.'
              : isEn
                ? 'Could not complete the transaction. Please try again.'
                : 'No se pudo completar la transacción. Intenta de nuevo.';
        setPurchaseBanner({ tone: 'error', text: msg });
        setConfirmItem(null);
        return;
      }

      onPurchaseSuccess(result);
      setPurchaseBanner({
        tone: 'success',
        text: isEn
          ? `${confirmItem.nameEn} unlocked and saved to your account!`
          : `¡${confirmItem.nameEs} desbloqueado y guardado en tu cuenta!`,
        receiptId: result.receipt?.receiptId,
        purchasedItem: confirmItem,
      });
      setConfirmItem(null);
    } finally {
      setIsPurchasing(false);
    }
  };

  const categoryItems = useMemo(() => {
    if (activeTab === 'receipts') return [];
    return VIP_CATALOG.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const renderItemPreview = (item: VipCatalogItem) => {
    if (item.category === 'skins') {
      return <ChefSkinPreviewStage item={item} />;
    }
    if (item.category === 'decor' && item.shopItemId) {
      return (
        <div
          className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[#f59e0b]/45"
          style={{
            background: `radial-gradient(circle at 50% 25%, ${item.previewBgFrom}, ${item.previewBgTo})`,
          }}
        >
          <ShopItemIllustration itemId={item.shopItemId} className="h-20 w-20 drop-shadow-md" />
          {item.shopGrantCount && item.shopGrantCount > 1 && (
            <span className="absolute bottom-2 right-2 rounded-md border border-[#fde047]/60 bg-[#1a0f08]/90 px-1.5 py-0.5 text-[10px] font-black text-[#fde047]">
              ×{item.shopGrantCount} {isEn ? 'Segments' : 'Tramos'}
            </span>
          )}
        </div>
      );
    }
    if (item.avatarFrameId) {
      return (
        <div
          className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[#f59e0b]/45"
          style={{
            background: `radial-gradient(circle at 50% 25%, ${item.previewBgFrom}, ${item.previewBgTo})`,
          }}
        >
          <BakeryAvatar
            bakeryName={bakeryName}
            avatarUrl={avatarUrl}
            avatarPreset={avatarPreset}
            frameId={item.avatarFrameId}
            size="xl"
            darkRing
          />
        </div>
      );
    }
    if (item.duelEffectId) {
      return (
        <div
          className="relative flex h-28 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#f59e0b]/45"
          style={{
            background: `radial-gradient(circle at 50% 20%, ${item.previewBgFrom}, ${item.previewBgTo})`,
          }}
        >
          {[14, 28, 42, 56, 70, 84].map((x, idx) => (
            <span
              key={x}
              className="absolute top-3 h-2.5 w-2.5 animate-bounce rounded-sm bg-gradient-to-br from-[#fef08a] to-[#f59e0b] motion-reduce:animate-none"
              style={{
                left: `${x}%`,
                animationDelay: `${idx * 110}ms`,
                transform: `rotate(${idx * 25}deg)`,
              }}
            />
          ))}
          <Sparkles className="h-9 w-9 text-[#fde047] drop-shadow" />
          <span className="mt-1 text-[11px] font-black tracking-wide text-[#fef08a]">
            {isEn ? 'Victory Golden Burst' : 'Destello de Victoria'}
          </span>
        </div>
      );
    }
    if (item.unlocksVipEmotes) {
      return (
        <div
          className="relative flex h-28 w-full flex-wrap items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[#f59e0b]/45 p-2.5"
          style={{
            background: `radial-gradient(circle at 50% 25%, ${item.previewBgFrom}, ${item.previewBgTo})`,
          }}
        >
          {[
            { icon: '👑', label: isEn ? 'Majestic!' : '¡Majestuoso!' },
            { icon: '🥂', label: isEn ? 'VIP Toast!' : '¡Brindis VIP!' },
            { icon: '💎', label: isEn ? 'Masterpiece!' : '¡Obra de arte!' },
            { icon: '🌟', label: isEn ? 'Michelin Tier!' : '¡Nivel Michelin!' },
          ].map((e) => (
            <span
              key={e.icon}
              className="inline-flex items-center gap-1 rounded-lg border border-[#f59e0b]/70 bg-[#24130a] px-2 py-1 text-[10.5px] font-extrabold text-[#fef08a]"
            >
              <span>{e.icon}</span>
              <span>{e.label}</span>
            </span>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderCardAction = (item: VipCatalogItem) => {
    const isOwned = ownedSet.has(item.skuId);

    if (!isOwned) {
      return (
        <button
          type="button"
          onClick={() => setConfirmItem(item)}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#fef08a]/70 bg-gradient-to-b from-[#fbbf24] via-[#f59e0b] to-[#b45309] px-3 py-2 text-xs font-black text-[#1d0e05] shadow-md transition-transform hover:brightness-105 active:scale-95"
        >
          <Crown className="h-4 w-4 shrink-0" />
          <span>{isEn ? 'Buy' : 'Comprar'} · {formatPrice(item)}</span>
        </button>
      );
    }

    if (item.chefOutfitId) {
      const equipped = equippedChefOutfitId === item.chefOutfitId;
      return (
        <button
          type="button"
          disabled={equipped}
          onClick={() => onEquipChefOutfit(item.chefOutfitId!)}
          className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition-all ${
            equipped
              ? 'cursor-default border-[#10b981]/70 bg-[#064e3b] text-[#a7f3d0]'
              : 'border-[#f59e0b] bg-[#2a170b] text-[#fde047] hover:bg-[#3c2110]'
          }`}
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>
            {equipped
              ? isEn
                ? 'Equipped on 3D Chef'
                : 'Equipado en Chef 3D'
              : isEn
                ? 'Equip Now'
                : 'Equipar ahora'}
          </span>
        </button>
      );
    }

    if (item.avatarFrameId) {
      const equipped = equippedAvatarFrameId === item.avatarFrameId;
      return (
        <button
          type="button"
          disabled={equipped}
          onClick={() => onEquipAvatarFrame(item.avatarFrameId!)}
          className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition-all ${
            equipped
              ? 'cursor-default border-[#10b981]/70 bg-[#064e3b] text-[#a7f3d0]'
              : 'border-[#f59e0b] bg-[#2a170b] text-[#fde047] hover:bg-[#3c2110]'
          }`}
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>
            {equipped
              ? isEn
                ? 'Active Profile Frame'
                : 'Marco Activo'
              : isEn
                ? 'Equip Frame'
                : 'Equipar Marco'}
          </span>
        </button>
      );
    }

    if (item.duelEffectId) {
      const active = premiumInventory.equippedDuelEffectId === item.duelEffectId;
      return (
        <button
          type="button"
          onClick={() => onToggleDuelEffect(active ? 'none' : item.duelEffectId!)}
          className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition-all ${
            active
              ? 'border-[#10b981]/70 bg-[#064e3b] text-[#a7f3d0] hover:bg-[#065f46]'
              : 'border-[#f59e0b] bg-[#2a170b] text-[#fde047] hover:bg-[#3c2110]'
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            {active
              ? isEn
                ? 'Active in Duels (Tap to Disable)'
                : 'Activo en Duelos (Desactivar)'
              : isEn
                ? 'Activate in Duels'
                : 'Activar en Duelos'}
          </span>
        </button>
      );
    }

    if (item.shopItemId) {
      return (
        <button
          type="button"
          onClick={() => onPlaceVipDecor(item.shopItemId!)}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#10b981]/70 bg-[#065f46] px-3 py-2 text-xs font-black text-white transition-transform hover:brightness-110 active:scale-95"
        >
          <Store className="h-4 w-4 shrink-0" />
          <span>{isEn ? 'Place / Manage in Bakery' : 'Colocar en Panadería'}</span>
        </button>
      );
    }

    return (
      <div className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#10b981]/70 bg-[#064e3b] px-3 py-2 text-xs font-black text-[#a7f3d0]">
        <Check className="h-4 w-4 shrink-0" />
        <span>{isEn ? 'Unlocked in Duels' : 'Desbloqueado en Duelos'}</span>
      </div>
    );
  };

  const seasonPassItem = VIP_CATALOG.find((i) => i.skuId === 'vip_season_pass_s1')!;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120905]/80 p-2 sm:p-4"
      onClick={() => {
        if (!isPurchasing) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'VIP Boutique Premium Store' : 'Boutique Premium Tienda VIP'}
        className="relative flex max-h-[92dvh] w-full max-w-[96vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b]/80 bg-[#19100b] text-[#fff8eb] shadow-[0_24px_64px_rgba(0,0,0,0.75)] sm:max-w-[820px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado dorado de alto contraste */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#f59e0b]/45 bg-gradient-to-r from-[#2c1508] via-[#4a230b] to-[#2c1508] px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#fef08a]/60 bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309] text-[#1c0d04] shadow-md">
              <Crown className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display truncate text-base font-black tracking-tight text-[#fef08a] sm:text-lg">
                  {isEn ? 'VIP Boutique' : 'Boutique VIP'}
                </h2>
                <span className="rounded-md border border-[#fde047]/50 bg-[#1d0e06] px-1.5 py-0.5 text-[10px] font-black tracking-wide text-[#fde047]">
                  {isEn ? 'REAL MONEY · COSMETIC ONLY' : 'EXCLUSIVO VIP · 100% COSMÉTICO'}
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-[#f5d7a3]">
                {isEn
                  ? '3D Chef skins, luxury marble decor, animated frames & Golden Pass · Zero PvP advantage.'
                  : 'Skins 3D, arquitectura de mármol y oro, marcos animados y Pase Dorado · Sin ventajas en Duelos.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Selector de moneda MXN / USD */}
            <div className="inline-flex rounded-xl border border-[#f59e0b]/45 bg-[#120905] p-0.5">
              {(['MXN', 'USD'] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 text-[11px] font-black transition-colors ${
                    currency === cur
                      ? 'bg-[#f59e0b] text-[#1c0d04]'
                      : 'text-[#e9c896] hover:text-white'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isPurchasing}
              aria-label={isEn ? 'Close VIP Boutique' : 'Cerrar Boutique VIP'}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#f59e0b]/50 bg-[#2b1509] text-[#fef08a] transition-colors hover:bg-[#3f1f0d] disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Barra de transparencia de pasarela y juego limpio */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#f59e0b]/25 bg-[#23150d] px-3.5 py-1.5 text-[11px]">
          <div className="flex items-center gap-1.5 text-[#a7f3d0]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
            <span className="font-bold">
              {isEn
                ? 'Fair Play: Ranked +12 LP & 10 minigames stay 100% skill-based.'
                : 'Juego Limpio: Duelos (+12 LP) y 10 minijuegos son 100% habilidad.'}
            </span>
          </div>
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${
              adapterInfo.isSandbox
                ? 'border-[#fbbf24]/60 bg-[#422006] text-[#fde68a]'
                : 'border-[#34d399]/60 bg-[#064e3b] text-[#a7f3d0]'
            }`}
          >
            {isEn ? adapterInfo.labelEn : adapterInfo.labelEs}
          </span>
        </div>

        {/* Pestañas de categorías */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#f59e0b]/30 bg-[#140c08] px-3 py-2">
          {(
            [
              {
                id: 'skins',
                icon: Shirt,
                labelEs: 'Skins Chef 3D',
                labelEn: '3D Chef Skins',
              },
              {
                id: 'decor',
                icon: Palette,
                labelEs: 'Decoración y Paredes',
                labelEn: 'Luxury Decor & Walls',
              },
              {
                id: 'profile_duel',
                icon: Sparkles,
                labelEs: 'Marcos y Duelo',
                labelEn: 'Frames & Duel FX',
              },
              {
                id: 'season_pass',
                icon: Trophy,
                labelEs: 'Pase Dorado S1',
                labelEn: 'Golden Pass S1',
              },
              {
                id: 'receipts',
                icon: Receipt,
                labelEs: 'Recibos',
                labelEn: 'Receipts',
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-black transition-all ${
                  active
                    ? 'border-[#fde047] bg-gradient-to-b from-[#fbbf24] to-[#b45309] text-[#1c0d04] shadow-sm'
                    : 'border-[#5a351c] bg-[#24150d] text-[#f3d9ad] hover:border-[#d97706] hover:bg-[#321d12]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? tab.labelEn : tab.labelEs}</span>
              </button>
            );
          })}
        </div>

        {/* Notificación instantánea tras compra */}
        {purchaseBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mx-3 mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
              purchaseBanner.tone === 'success'
                ? 'border-[#34d399]/70 bg-[#064e3b] text-[#ecfdf5]'
                : 'border-[#f87171]/70 bg-[#7f1d1d] text-[#fee2e2]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="font-black">{purchaseBanner.text}</p>
              {purchaseBanner.receiptId && (
                <p className="font-mono-tabular text-[10px] text-[#a7f3d0]">
                  {isEn ? 'Verified Receipt:' : 'Recibo verificado:'} {purchaseBanner.receiptId}
                </p>
              )}
            </div>
            {purchaseBanner.purchasedItem?.chefOutfitId && (
              <button
                type="button"
                onClick={() => onEquipChefOutfit(purchaseBanner.purchasedItem!.chefOutfitId!)}
                className="min-h-[34px] cursor-pointer rounded-lg bg-[#fde047] px-3 text-[11px] font-black text-[#1c0d04]"
              >
                {isEn ? 'Equip Now' : 'Equipar ahora'}
              </button>
            )}
            {purchaseBanner.purchasedItem?.avatarFrameId && (
              <button
                type="button"
                onClick={() => onEquipAvatarFrame(purchaseBanner.purchasedItem!.avatarFrameId!)}
                className="min-h-[34px] cursor-pointer rounded-lg bg-[#fde047] px-3 text-[11px] font-black text-[#1c0d04]"
              >
                {isEn ? 'Equip Frame' : 'Equipar Marco'}
              </button>
            )}
            {purchaseBanner.purchasedItem?.shopItemId && (
              <button
                type="button"
                onClick={() => onPlaceVipDecor(purchaseBanner.purchasedItem!.shopItemId!)}
                className="min-h-[34px] cursor-pointer rounded-lg bg-[#fde047] px-3 text-[11px] font-black text-[#1c0d04]"
              >
                {isEn ? 'Open in Bakery' : 'Ver en Panadería'}
              </button>
            )}
          </div>
        )}

        {/* Contenido principal desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {activeTab === 'season_pass' ? (
            <div className="flex flex-col gap-3">
              {/* Tarjeta hero del Pase Dorado */}
              <div className="rounded-2xl border-2 border-[#f59e0b]/75 bg-gradient-to-br from-[#3b1c0a] via-[#271207] to-[#1a0c05] p-4 shadow-lg">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#fde047] px-2 py-0.5 text-[10px] font-black text-[#1c0d04]">
                        <Flame className="h-3 w-3" />
                        {isEn ? 'VIP EXCLUSIVE' : 'EXCLUSIVO VIP'}
                      </span>
                      <span className="rounded-md border border-[#f59e0b]/50 bg-[#1a0d06] px-2 py-0.5 text-[10px] font-extrabold text-[#fcd34d]">
                        {isEn ? 'Season 1 · Golden Hearth' : 'Temporada 1 · Horno Dorado'}
                      </span>
                    </div>
                    <h3 className="font-display mt-2 text-lg font-black text-[#fef08a] sm:text-xl">
                      {isEn ? seasonPassItem.nameEn : seasonPassItem.nameEs}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#f3d9ad]">
                      {isEn ? seasonPassItem.descEn : seasonPassItem.descEs}
                    </p>
                  </div>

                  <div className="w-full shrink-0 sm:w-52">
                    {premiumInventory.seasonPassActive ? (
                      <div className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#34d399]/75 bg-[#064e3b] px-4 py-2 text-xs font-black text-[#a7f3d0]">
                        <Check className="h-4 w-4 shrink-0" />
                        <span>{isEn ? 'Golden Pass Active' : 'Pase Dorado Activo'}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmItem(seasonPassItem)}
                        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#fef08a]/80 bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309] px-4 py-2 text-sm font-black text-[#1d0e05] shadow-md transition-transform hover:brightness-105 active:scale-95"
                      >
                        <Crown className="h-4 w-4 shrink-0" />
                        <span>
                          {isEn ? 'Unlock' : 'Activar'} · {formatPrice(seasonPassItem)}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Fila de recompensas del Pase Dorado */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {VIP_SEASON_1_PREMIUM_TRACK.map((reward, idx) => {
                  const tierMeta = RANK_TIERS_META[reward.tier];
                  const reached = highestRankIdx >= idx;
                  const claimed = premiumInventory.claimedVipPassTiers.includes(reward.tier);
                  const canClaim =
                    premiumInventory.seasonPassActive && reached && !claimed && Boolean(onClaimVipPassTier);

                  return (
                    <div
                      key={reward.tier}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
                        claimed
                          ? 'border-[#34d399]/60 bg-[#0d281f]'
                          : premiumInventory.seasonPassActive && reached
                            ? 'border-[#fbbf24] bg-[#2f1a0c]'
                            : 'border-[#5a351c] bg-[#22140d]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-black uppercase tracking-wider text-[#fbbf24]">
                            {isEn ? tierMeta.nameEn : tierMeta.nameEs}
                          </span>
                          <span className="font-mono-tabular rounded-md bg-[#140b07] px-1.5 py-0.5 text-[10px] font-bold text-[#fde68a]">
                            +${reward.rewardCoins} · 🎟️ {reward.bonusTicketCount}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-extrabold text-white">
                          {isEn ? reward.titleEn : reward.titleEs}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#e9c896]">
                          {isEn ? reward.cosmeticNoteEn : reward.cosmeticNoteEs}
                        </p>
                      </div>

                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#6ee7b7]">
                          <Check className="h-3.5 w-3.5" />
                          {isEn ? 'Claimed' : 'Reclamado'}
                        </span>
                      ) : canClaim ? (
                        <button
                          type="button"
                          onClick={() => onClaimVipPassTier?.(reward.tier)}
                          className="min-h-[38px] cursor-pointer rounded-lg bg-[#fbbf24] px-3 text-xs font-black text-[#1c0d04] hover:brightness-105"
                        >
                          {isEn ? 'Claim Golden Reward' : 'Reclamar Recompensa'}
                        </button>
                      ) : (
                        <span className="text-[10.5px] font-bold text-[#c79d6c]">
                          {!premiumInventory.seasonPassActive
                            ? isEn
                              ? 'Requires Golden Pass VIP'
                              : 'Requiere Pase Dorado VIP'
                            : isEn
                              ? `Reach ${tierMeta.nameEn} in League`
                              : `Alcanza ${tierMeta.nameEs} en Liga`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'receipts' ? (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#fde047]">
                  {isEn ? 'Verified Purchase Receipts' : 'Historial de Recibos Verificados'}
                </h3>
                <span className="text-[11px] font-bold text-[#e9c896]">
                  {receipts.length} {isEn ? 'records' : 'registros'}
                </span>
              </div>

              {loadingReceipts ? (
                <div className="rounded-xl border border-[#5a351c] bg-[#22140d] p-6 text-center text-xs font-bold text-[#e9c896]">
                  {isEn ? 'Loading verified receipts...' : 'Cargando recibos verificados...'}
                </div>
              ) : receipts.length === 0 ? (
                <div className="rounded-xl border border-[#5a351c] bg-[#22140d] p-6 text-center text-xs font-bold text-[#d8b484]">
                  {isEn
                    ? 'No VIP purchases recorded yet. Any purchase made in Boutique VIP will appear here with its receipt ID.'
                    : 'Aún no tienes compras VIP registradas. Cada compra realizada en la Boutique VIP aparecerá aquí con su folio de recibo.'}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {receipts.map((rec) => {
                    const item = VIP_CATALOG.find((i) => i.skuId === rec.skuId);
                    const dateStr = new Date(rec.createdAt).toLocaleString(
                      isEn ? 'en-US' : 'es-MX',
                      { dateStyle: 'medium', timeStyle: 'short' },
                    );
                    return (
                      <div
                        key={rec.receiptId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#5a351c] bg-[#24150d] px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-[#fef08a]">
                            {item ? (isEn ? item.nameEn : item.nameEs) : rec.skuId}
                          </p>
                          <p className="font-mono-tabular text-[10.5px] text-[#d8b484]">
                            {rec.receiptId} · {dateStr}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-md border border-[#f59e0b]/45 bg-[#190e08] px-2 py-0.5 text-[10px] font-black text-[#fde68a]">
                            {rec.environment === 'sandbox' ? 'SANDBOX' : rec.provider}
                          </span>
                          <span className="font-mono-tabular font-black text-[#6ee7b7]">
                            {rec.currency === 'USD'
                              ? `$${rec.priceUsd.toFixed(2)} USD`
                              : `$${rec.priceMxn} MXN`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {categoryItems.map((item) => {
                const isOwned = ownedSet.has(item.skuId);
                return (
                  <article
                    key={item.skuId}
                    className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3 shadow-md transition-colors ${
                      isOwned
                        ? 'border-[#34d399]/65 bg-[#1b241d]'
                        : 'border-[#6b3f1e] bg-[#23150d] hover:border-[#f59e0b]'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      {/* Etiquetas superiores */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#fde047]/45 bg-[#150b06] px-2 py-0.5 text-[10px] font-black tracking-wide text-[#fde047]">
                          <Gem className="h-3 w-3 shrink-0" />
                          <span>{isEn ? 'VIP EXCLUSIVE' : 'EXCLUSIVO VIP'}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(item.badgeEs || item.badgeEn) && (
                            <span className="rounded-md bg-[#b45309] px-1.5 py-0.5 text-[10px] font-black text-white">
                              {isEn ? item.badgeEn : item.badgeEs}
                            </span>
                          )}
                          <span className="font-mono-tabular rounded-md bg-[#3c1f0d] px-2 py-0.5 text-[11px] font-black text-[#fef08a]">
                            {formatPrice(item)}
                          </span>
                        </div>
                      </div>

                      {/* Vista previa visual */}
                      {renderItemPreview(item)}

                      {/* Nombre y descripción */}
                      <div>
                        <h3 className="text-sm font-black text-[#fff8eb]">
                          {isEn ? item.nameEn : item.nameEs}
                        </h3>
                        <p className="text-[10.5px] font-bold text-[#fbbf24]">
                          {isEn ? item.subtitleEn : item.subtitleEs}
                        </p>
                        <p className="mt-1 text-[11.5px] leading-snug text-[#ead0a6]">
                          {isEn ? item.descEn : item.descEs}
                        </p>
                      </div>
                    </div>

                    {/* Botón de compra o acción inmediata */}
                    <div className="pt-1">{renderCardAction(item)}</div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Diálogo de confirmación de compra con claridad de pasarela / Sandbox */}
        {confirmItem && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d0704]/85 p-3"
            onClick={() => {
              if (!isPurchasing) setConfirmItem(null);
            }}
          >
            <div
              className="w-full max-w-md rounded-2xl border-2 border-[#fbbf24] bg-[#21130b] p-4 text-[#fff8eb] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#fde047]">
                  <Crown className="h-4 w-4" />
                  {isEn ? 'Confirm VIP Purchase' : 'Confirmar Compra VIP'}
                </span>
                <button
                  type="button"
                  disabled={isPurchasing}
                  onClick={() => setConfirmItem(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#351d10] text-[#fef08a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 rounded-xl border border-[#f59e0b]/40 bg-[#160c07] p-3">
                <p className="text-sm font-black text-[#fef08a]">
                  {isEn ? confirmItem.nameEn : confirmItem.nameEs}
                </p>
                <p className="mt-0.5 text-xs text-[#e9c896]">
                  {isEn ? confirmItem.subtitleEn : confirmItem.subtitleEs}
                </p>
                <div className="mt-2.5 flex items-center justify-between border-t border-[#f59e0b]/25 pt-2">
                  <span className="text-xs font-bold text-[#d8b484]">
                    {isEn ? 'Total price:' : 'Precio total:'}
                  </span>
                  <span className="font-mono-tabular text-base font-black text-[#fde047]">
                    {formatPrice(confirmItem)}
                  </span>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-[#fbbf24]/45 bg-[#331a08] p-2.5 text-[11px] leading-snug text-[#fde68a]">
                <p className="font-black">
                  {isEn ? adapterInfo.labelEn : adapterInfo.labelEs}
                </p>
                <p className="mt-0.5 text-[#f5d7a3]">
                  {adapterInfo.isSandbox
                    ? isEn
                      ? 'Test mode active: no real card is charged. A verified Sandbox receipt will be saved to Firestore so you can equip and test the VIP item immediately.'
                      : 'Modo de prueba activo: no se realiza ningún cargo real. Se guardará un recibo de prueba verificado en Firestore para que puedas equipar y probar tu artículo VIP de inmediato.'
                    : isEn
                      ? 'Processed securely through your configured payment provider. Your VIP item unlocks permanently on your account upon verification.'
                      : 'Procesado de forma segura mediante tu pasarela de pago configurada. Tu artículo VIP queda vinculado permanentemente a tu cuenta al verificarse.'}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPurchasing}
                  onClick={() => setConfirmItem(null)}
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[#6b3f1e] bg-[#2b170d] px-3 text-xs font-extrabold text-[#f3d9ad] hover:bg-[#3a2012] disabled:opacity-50"
                >
                  {isEn ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="button"
                  disabled={isPurchasing}
                  onClick={handleConfirmPurchase}
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[#fef08a]/80 bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309] px-3 text-xs font-black text-[#1c0d04] shadow-md hover:brightness-105 disabled:opacity-60"
                >
                  {isPurchasing
                    ? isEn
                      ? 'Processing...'
                      : 'Procesando...'
                    : isEn
                      ? `Confirm · ${formatPrice(confirmItem)}`
                      : `Confirmar · ${formatPrice(confirmItem)}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

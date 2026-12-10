import type { Unsubscribe } from 'firebase/firestore';
import type { VipCatalogItem, VipDuelEffectId, VipSkuId } from '../data/vipCatalog';
import type { BakeryRankTier } from './rankedEloService';

export type PaymentProviderId =
  | 'google_play_billing'
  | 'stripe_web'
  | 'mercadopago_web'
  | 'sandbox_test';

export interface PaymentAdapterInfo {
  provider: PaymentProviderId;
  environment: 'production' | 'sandbox';
  labelEs: string;
  labelEn: string;
  isSandbox: boolean;
  checkoutEndpoint?: string;
}

export interface PremiumInventoryState {
  ownedItemIds: VipSkuId[];
  equippedDuelEffectId: VipDuelEffectId;
  seasonPassActive: boolean;
  seasonPassId: 's1_horno_dorado';
  claimedVipPassTiers: BakeryRankTier[];
  lastReceiptId: string;
  updatedAt: number;
}

export interface PurchaseReceiptRecord {
  receiptId: string;
  ownerId: string;
  skuId: VipSkuId | string;
  category: string;
  priceMxn: number;
  priceUsd: number;
  currency: 'MXN' | 'USD';
  provider: PaymentProviderId | string;
  environment: 'production' | 'sandbox';
  transactionToken: string;
  status: 'verified';
  createdAt: number;
}

export interface VipPurchaseResult {
  ok: boolean;
  error?:
    | 'invalid_sku'
    | 'already_owned'
    | 'cancelled'
    | 'sku_unavailable_in_store'
    | 'payment_request_unavailable'
    | 'checkout_rejected'
    | 'checkout_pending'
    | 'network_error'
    | 'validation_rejected';
  item?: VipCatalogItem;
  receipt?: PurchaseReceiptRecord;
  inventory?: PremiumInventoryState;
  syncedToCloud?: boolean;
}

export function createEmptyPremiumInventory(): PremiumInventoryState;
export function loadLocalPremiumInventory(accountId: string | null): PremiumInventoryState;
export function saveLocalPremiumInventory(
  accountId: string | null,
  inventory: PremiumInventoryState,
): void;
export function loadLocalPurchaseReceipts(accountId: string | null): PurchaseReceiptRecord[];
export function detectPaymentAdapter(): PaymentAdapterInfo;

export const vipPaymentService: {
  getCatalog: () => readonly VipCatalogItem[];
  detectAdapter: () => PaymentAdapterInfo;
  subscribeToPremiumInventory: (
    accountId: string | null,
    onUpdate: (inventory: PremiumInventoryState) => void,
  ) => Unsubscribe;
  loadPurchaseReceipts: (accountId: string | null) => Promise<PurchaseReceiptRecord[]>;
  purchaseVipItem: (params: {
    accountId: string | null;
    skuId: VipSkuId;
    currency?: 'MXN' | 'USD';
  }) => Promise<VipPurchaseResult>;
  setEquippedDuelEffect: (
    accountId: string | null,
    effectId: VipDuelEffectId,
  ) => Promise<PremiumInventoryState>;
  claimVipSeasonPassTier: (
    accountId: string | null,
    tier: BakeryRankTier,
  ) => Promise<{
    claimed: boolean;
    rewardCoins: number;
    bonusTicketCount: number;
    inventory?: PremiumInventoryState;
  }>;
};

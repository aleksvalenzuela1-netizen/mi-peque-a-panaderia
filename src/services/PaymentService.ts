/**
 * @file PaymentService.ts
 * @description Servicio de paquetes de monedas y flujo de Pago por Transferencia
 * (simulado para web con referencia única y protección anti-duplicado, estructurado
 * para integrarse con Google Play Billing / pasarela nativa al compilar con Capacitor).
 */

export type CoinPackId =
  | 'starter_coins'
  | 'artisan_coins'
  | 'master_coins'
  | 'imperial_coins';

export interface CoinPackConfig {
  id: CoinPackId;
  cashReward: number;
  bonusTickets: number;
  fiatPriceEur: number;
  fiatDisplay: string;
  badge?: 'popular' | 'best_value';
}

export interface BankTransferSession {
  packId: CoinPackId;
  referenceCode: string;
  beneficiary: string;
  bankName: string;
  ibanOrClabe: string;
  amountDisplay: string;
  createdAt: number;
}

export interface TransferReceipt {
  referenceCode: string;
  packId: CoinPackId;
  cashReward: number;
  bonusTickets: number;
  amountDisplay: string;
  channel: 'web_transfer_sim' | 'native_mobile_iap';
  completedAt: number;
}

export interface TransferConfirmationResult {
  ok: boolean;
  error?: 'invalid_pack' | 'already_processed' | 'native_cancelled';
  receipt?: TransferReceipt;
}

export const BANK_TRANSFER_INFO = {
  beneficiary: 'Mi Pequeña Panadería Studio S.L.',
  bankName: 'Banco Artesanal Digital',
  ibanOrClabe: 'ES76 2100 0418 4502 0005 1332',
} as const;

export const COIN_PACKS_CATALOG: CoinPackConfig[] = [
  {
    id: 'starter_coins',
    cashReward: 500,
    bonusTickets: 0,
    fiatPriceEur: 1.99,
    fiatDisplay: '€1.99',
  },
  {
    id: 'artisan_coins',
    cashReward: 1550,
    bonusTickets: 0,
    fiatPriceEur: 4.99,
    fiatDisplay: '€4.99',
    badge: 'popular',
  },
  {
    id: 'master_coins',
    cashReward: 3800,
    bonusTickets: 0,
    fiatPriceEur: 9.99,
    fiatDisplay: '€9.99',
  },
  {
    id: 'imperial_coins',
    cashReward: 9200,
    bonusTickets: 0,
    fiatPriceEur: 19.99,
    fiatDisplay: '€19.99',
    badge: 'best_value',
  },
];

const RECEIPTS_STORAGE_KEY = 'bakery_transfer_receipts_v1';
const processedRefsInMemory = new Set<string>();

function readReceipts(): TransferReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TransferReceipt[]) : [];
  } catch {
    return [];
  }
}

function saveReceipt(receipt: TransferReceipt): void {
  try {
    const prev = readReceipts();
    const next = [receipt, ...prev].slice(0, 40);
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

function getPackCode(packId: CoinPackId): string {
  switch (packId) {
    case 'starter_coins':
      return 'INI';
    case 'artisan_coins':
      return 'ART';
    case 'master_coins':
      return 'MST';
    case 'imperial_coins':
      return 'IMP';
  }
}

interface NativePaymentBridge {
  purchaseCoinPack?: (payload: {
    packId: CoinPackId;
    referenceCode: string;
    fiatPriceEur: number;
  }) => Promise<{ approved: boolean }>;
}

function getNativePaymentBridge(): NativePaymentBridge | null {
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { BakeryBilling?: NativePaymentBridge } };
  };
  if (win.Capacitor?.isNativePlatform?.() && win.Capacitor.Plugins?.BakeryBilling) {
    return win.Capacitor.Plugins.BakeryBilling;
  }
  return null;
}

export const paymentService = {
  getPackById(packId: CoinPackId): CoinPackConfig | undefined {
    return COIN_PACKS_CATALOG.find((p) => p.id === packId);
  },

  isNativeGatewayAvailable(): boolean {
    return getNativePaymentBridge() !== null;
  },

  createTransferSession(packId: CoinPackId): BankTransferSession | null {
    const pack = this.getPackById(packId);
    if (!pack) return null;
    const randNum = Math.floor(100000 + Math.random() * 900000);
    const referenceCode = `MPP-${getPackCode(packId)}-${randNum}`;
    return {
      packId,
      referenceCode,
      beneficiary: BANK_TRANSFER_INFO.beneficiary,
      bankName: BANK_TRANSFER_INFO.bankName,
      ibanOrClabe: BANK_TRANSFER_INFO.ibanOrClabe,
      amountDisplay: pack.fiatDisplay,
      createdAt: Date.now(),
    };
  },

  async confirmTransfer(session: BankTransferSession): Promise<TransferConfirmationResult> {
    const pack = this.getPackById(session.packId);
    if (!pack) {
      return { ok: false, error: 'invalid_pack' };
    }

    if (processedRefsInMemory.has(session.referenceCode)) {
      return { ok: false, error: 'already_processed' };
    }

    const existing = readReceipts().some((r) => r.referenceCode === session.referenceCode);
    if (existing) {
      return { ok: false, error: 'already_processed' };
    }

    processedRefsInMemory.add(session.referenceCode);

    // Punto de integración listo para pasarela nativa / Google Play Billing en Android
    const nativeBridge = getNativePaymentBridge();
    if (nativeBridge?.purchaseCoinPack) {
      try {
        const res = await nativeBridge.purchaseCoinPack({
          packId: pack.id,
          referenceCode: session.referenceCode,
          fiatPriceEur: pack.fiatPriceEur,
        });
        if (!res?.approved) {
          processedRefsInMemory.delete(session.referenceCode);
          return { ok: false, error: 'native_cancelled' };
        }
        const receipt: TransferReceipt = {
          referenceCode: session.referenceCode,
          packId: pack.id,
          cashReward: pack.cashReward,
          bonusTickets: pack.bonusTickets,
          amountDisplay: pack.fiatDisplay,
          channel: 'native_mobile_iap',
          completedAt: Date.now(),
        };
        saveReceipt(receipt);
        return { ok: true, receipt };
      } catch {
        processedRefsInMemory.delete(session.referenceCode);
        return { ok: false, error: 'native_cancelled' };
      }
    }

    // Simulación limpia de verificación de transferencia para pruebas en Web
    await new Promise((resolve) => window.setTimeout(resolve, 450));

    const receipt: TransferReceipt = {
      referenceCode: session.referenceCode,
      packId: pack.id,
      cashReward: pack.cashReward,
      bonusTickets: pack.bonusTickets,
      amountDisplay: pack.fiatDisplay,
      channel: 'web_transfer_sim',
      completedAt: Date.now(),
    };
    saveReceipt(receipt);
    return { ok: true, receipt };
  },

  getRecentReceipts(): TransferReceipt[] {
    return readReceipts();
  },
};

/**
 * @file payoutService.ts
 * @description Servicio de solicitudes de retiro por PayPal aislado por cuenta en localStorage.
 * Valida formato de correo PayPal, saldo disponible y mínimo de $5.00 USD (33,334 Tickets),
 * registra historial con estado "Pendiente / En revisión" y previene envíos duplicados.
 */

import { REWARD_ECONOMY_CONFIG, ticketsToUsd } from './referralService';

export type PayoutStatus = 'pending_review';

export type PayoutErrorCode =
  | 'guest_not_allowed'
  | 'invalid_email'
  | 'below_minimum'
  | 'insufficient_tickets'
  | 'duplicate_request';

export interface PayPalPayoutRequest {
  id: string;
  accountId: string;
  paypalEmail: string;
  ticketsAmount: number;
  usdAmount: number;
  status: PayoutStatus;
  createdAt: number;
}

export interface PayoutSubmitResult {
  ok: boolean;
  error?: PayoutErrorCode;
  request?: PayPalPayoutRequest;
}

const PAYOUT_KEY_PREFIX = 'bakery_paypal_payouts_';
const MAX_PAYOUT_HISTORY = 30;
const recentSubmissionTimestamps = new Map<string, number>();

function getStorageKey(accountId: string): string {
  return `${PAYOUT_KEY_PREFIX}${accountId}`;
}

export function isValidPayPalEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

function readAccountPayouts(accountId: string): PayPalPayoutRequest[] {
  if (!accountId || accountId === 'guest') return [];
  try {
    const raw = localStorage.getItem(getStorageKey(accountId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PayPalPayoutRequest =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.paypalEmail === 'string' &&
        typeof item.ticketsAmount === 'number' &&
        typeof item.usdAmount === 'number',
    );
  } catch {
    return [];
  }
}

function writeAccountPayouts(accountId: string, list: PayPalPayoutRequest[]): void {
  if (!accountId || accountId === 'guest') return;
  try {
    localStorage.setItem(getStorageKey(accountId), JSON.stringify(list.slice(0, MAX_PAYOUT_HISTORY)));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

export const payoutService = {
  getHistory(accountId: string | null): PayPalPayoutRequest[] {
    if (!accountId || accountId === 'guest') return [];
    return readAccountPayouts(accountId);
  },

  validateAndCreateRequest(params: {
    accountId: string | null;
    isGuest: boolean;
    paypalEmail: string;
    ticketsAmount: number;
    currentTicketBalance: number;
  }): PayoutSubmitResult {
    const { accountId, isGuest, paypalEmail, ticketsAmount, currentTicketBalance } = params;

    if (!accountId || isGuest || accountId === 'guest') {
      return { ok: false, error: 'guest_not_allowed' };
    }

    const cleanEmail = paypalEmail.trim().toLowerCase();
    if (!isValidPayPalEmail(cleanEmail)) {
      return { ok: false, error: 'invalid_email' };
    }

    const safeTickets = Math.floor(Number(ticketsAmount));
    if (!Number.isFinite(safeTickets) || safeTickets < REWARD_ECONOMY_CONFIG.MIN_PAYPAL_WITHDRAWAL_TICKETS) {
      return { ok: false, error: 'below_minimum' };
    }

    const safeBalance = Math.max(0, Math.floor(currentTicketBalance));
    if (safeTickets > safeBalance) {
      return { ok: false, error: 'insufficient_tickets' };
    }

    // Protección anti-doble envío (mín. 1.5s entre solicitudes de la misma cuenta)
    const now = Date.now();
    const lastTs = recentSubmissionTimestamps.get(accountId) ?? 0;
    if (now - lastTs < 1500) {
      return { ok: false, error: 'duplicate_request' };
    }
    recentSubmissionTimestamps.set(accountId, now);

    const usdAmount = Math.round(ticketsToUsd(safeTickets) * 100) / 100;
    const request: PayPalPayoutRequest = {
      id: `PP-${now.toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      accountId,
      paypalEmail: cleanEmail,
      ticketsAmount: safeTickets,
      usdAmount,
      status: 'pending_review',
      createdAt: now,
    };

    const existing = readAccountPayouts(accountId);
    writeAccountPayouts(accountId, [request, ...existing]);

    return { ok: true, request };
  },
};

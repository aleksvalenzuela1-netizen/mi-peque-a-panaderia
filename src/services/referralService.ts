/**
 * @file referralService.ts
 * @description Sistema centralizado de referidos y configuración de reparto económico
 * para Mi Pequeña Panadería:
 * - Constante ajustable del 50% (PLAYER_REWARD_SHARE_FACTOR = 0.5) aplicada sobre las
 *   recompensas base estimadas de anuncios.
 * - Enlaces y códigos de invitación únicos por cuenta (`?ref=<codigo>`).
 * - Bono del 10% en Billetes Dorados por cada anuncio recompensado con tickets que
 *   completen los invitados, con acumulación exacta de fracciones (evita abusos por redondeo),
 *   prevención de duplicados y estructura de repositorio lista para migrarse a la nube.
 */

// ============================================================================
// Configuración económica centralizada (fácil de ajustar en un solo lugar)
// ============================================================================
export const REWARD_ECONOMY_CONFIG = {
  /** Factor de reparto aplicado sobre la ganancia base estimada (50% = 0.5). */
  PLAYER_REWARD_SHARE_FACTOR: 0.5,
  /** Tickets brutos mínimo/máximo por anuncio antes del factor 0.5 (6..10 * 0.5 = 3..5 Tickets). */
  BASE_AD_TICKETS_MIN_GROSS: 6,
  BASE_AD_TICKETS_MAX_GROSS: 10,
  /** Valor de conversión oficial: 10,000 Tickets = $1.50 USD (1 Ticket = $0.00015 USD). */
  TICKETS_PER_USD_BUNDLE: 10000,
  USD_PER_TICKET_BUNDLE: 1.5,
  USD_PER_TICKET: 0.00015,
  /** Retiro mínimo por PayPal: $5.00 USD = 33,334 Tickets. */
  MIN_PAYPAL_WITHDRAWAL_USD: 5.0,
  MIN_PAYPAL_WITHDRAWAL_TICKETS: 33334,
  /** Duración bruta base (s) del boost 2× por anuncio antes del factor 0.5 (240 * 0.5 = 120s). */
  BASE_AD_DOUBLE_REV_SECONDS_GROSS: 240,
  /** Bono extra bruto del multiplicador offline antes del factor 0.5 (1 + 2.0 * 0.5 = 2×). */
  BASE_AD_OFFLINE_EXTRA_MULT_GROSS: 2.0,
  /** Porcentaje de tickets generados por invitados que recibe la cuenta invitadora (10% = 0.10). */
  REFERRAL_INVITEE_TICKET_RATE: 0.1,
} as const;

export function getNetAdTicketsRange(): { min: number; max: number } {
  const min = Math.max(
    1,
    Math.round(
      REWARD_ECONOMY_CONFIG.BASE_AD_TICKETS_MIN_GROSS *
        REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR,
    ),
  );
  const max = Math.max(
    min,
    Math.round(
      REWARD_ECONOMY_CONFIG.BASE_AD_TICKETS_MAX_GROSS *
        REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR,
    ),
  );
  return { min, max };
}

/** Devuelve +3 a +5 Tickets netos por cada anuncio recompensado completado. */
export function rollNetAdTicketsReward(): number {
  const { min, max } = getNetAdTicketsRange();
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function getNetAdTicketsReward(): number {
  return rollNetAdTicketsReward();
}

/** Convierte una cantidad de Tickets a su valor exacto en USD ($0.00015 USD/ticket). */
export function ticketsToUsd(tickets: number): number {
  const safe = Math.max(0, Number(tickets) || 0);
  return (
    (safe * REWARD_ECONOMY_CONFIG.USD_PER_TICKET_BUNDLE) /
    REWARD_ECONOMY_CONFIG.TICKETS_PER_USD_BUNDLE
  );
}

export function formatUsdFromTickets(tickets: number, decimals = 4): string {
  return `$${ticketsToUsd(tickets).toFixed(decimals)}`;
}

export function getNetAdDoubleRevenueSeconds(): number {
  return Math.max(
    30,
    Math.round(
      REWARD_ECONOMY_CONFIG.BASE_AD_DOUBLE_REV_SECONDS_GROSS *
        REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR,
    ),
  );
}

export function getNetOfflineAdMultiplier(): number {
  const extra = Math.max(
    0.1,
    REWARD_ECONOMY_CONFIG.BASE_AD_OFFLINE_EXTRA_MULT_GROSS *
      REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR,
  );
  return Math.round((1 + extra) * 100) / 100;
}

// ============================================================================
// Tipos del sistema de referidos (compatibles con localStorage y futuro backend)
// ============================================================================
export interface ReferralHistoryEntry {
  id: string;
  inviteeId: string;
  inviteeName: string;
  inviteeTicketsEarned: number;
  bonusFractionAdded: number;
  wholeTicketsAwarded: number;
  createdAt: number;
}

export interface InviteeSummary {
  id: string;
  displayName: string;
  joinedAt: number;
}

export interface AccountReferralLedger {
  accountId: string;
  invitees: InviteeSummary[];
  /** Fracción acumulada pendiente (< 1.0) hacia el siguiente billete completo */
  pendingTicketFraction: number;
  /** Billetes enteros listos para acreditarse automáticamente al abrir sesión */
  unclaimedWholeTickets: number;
  /** Total acumulado de billetes enteros generados por invitados (+10%) */
  totalBonusTicketsEarned: number;
  /** Historial reciente de bonos recibidos */
  history: ReferralHistoryEntry[];
  /** IDs de eventos ya procesados para evitar acreditación duplicada */
  processedEventIds: string[];
}

export interface ReferralStoreState {
  version: number;
  ledgers: Record<string, AccountReferralLedger>;
}

export interface IReferralRepository {
  getLedger(accountId: string): AccountReferralLedger;
  recordInviteeSignup(inviterId: string, invitee: InviteeSummary): void;
  recordInviteeAdTickets(params: {
    inviterId: string;
    inviteeId: string;
    inviteeName: string;
    ticketsEarned: number;
    eventId: string;
  }): { bonusAdded: number; wholeTicketsAwarded: number } | null;
  consumeUnclaimedTickets(accountId: string): number;
}

const REFERRALS_STORAGE_KEY = 'bakery_referrals_v1';
const PENDING_REF_STORAGE_KEY = 'bakery_pending_ref_v1';
const MAX_HISTORY_ITEMS = 20;
const MAX_PROCESSED_EVENTS = 120;

export function sanitizeReferralCode(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

/**
 * Genera un código corto y legible único basado en el nombre e ID de la cuenta.
 */
export function generateReferralCode(
  accountId: string,
  displayName: string,
  existingCodes: Set<string>,
): string {
  const prefix =
    displayName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3) || 'PAN';

  let hash = 2166136261;
  for (let i = 0; i < accountId.length; i += 1) {
    hash ^= accountId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const baseHex = (hash >>> 0).toString(36).toUpperCase().padStart(5, '0').slice(0, 5);
  let candidate = `PAN-${prefix}${baseHex}`;
  let suffix = 1;
  while (existingCodes.has(candidate)) {
    candidate = `PAN-${prefix}${baseHex}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function buildPersonalReferralLink(referralCode: string): string {
  const cleanCode = sanitizeReferralCode(referralCode);
  if (!cleanCode) return '';
  if (typeof window === 'undefined') return `?ref=${encodeURIComponent(cleanCode)}`;
  try {
    const url = new URL(window.location.href);
    if (!url.origin || url.origin === 'null' || url.protocol === 'about:') {
      return `?ref=${encodeURIComponent(cleanCode)}`;
    }
    url.search = '';
    url.hash = '';
    url.searchParams.set('ref', cleanCode);
    return url.toString();
  } catch {
    return `?ref=${encodeURIComponent(cleanCode)}`;
  }
}

function createEmptyLedger(accountId: string): AccountReferralLedger {
  return {
    accountId,
    invitees: [],
    pendingTicketFraction: 0,
    unclaimedWholeTickets: 0,
    totalBonusTicketsEarned: 0,
    history: [],
    processedEventIds: [],
  };
}

class LocalReferralRepository implements IReferralRepository {
  private readStore(): ReferralStoreState {
    try {
      const raw = localStorage.getItem(REFERRALS_STORAGE_KEY);
      if (!raw) return { version: 1, ledgers: {} };
      const parsed = JSON.parse(raw) as Partial<ReferralStoreState>;
      if (!parsed || typeof parsed.ledgers !== 'object' || !parsed.ledgers) {
        return { version: 1, ledgers: {} };
      }
      return { version: 1, ledgers: parsed.ledgers };
    } catch {
      return { version: 1, ledgers: {} };
    }
  }

  private writeStore(store: ReferralStoreState): void {
    try {
      localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }

  public getLedger(accountId: string): AccountReferralLedger {
    if (!accountId || accountId === 'guest') {
      return createEmptyLedger(accountId || 'guest');
    }
    const store = this.readStore();
    const existing = store.ledgers[accountId];
    if (!existing) return createEmptyLedger(accountId);
    return {
      accountId,
      invitees: Array.isArray(existing.invitees) ? existing.invitees : [],
      pendingTicketFraction: Math.max(0, Number(existing.pendingTicketFraction) || 0),
      unclaimedWholeTickets: Math.max(0, Math.floor(Number(existing.unclaimedWholeTickets) || 0)),
      totalBonusTicketsEarned: Math.max(
        0,
        Math.floor(Number(existing.totalBonusTicketsEarned) || 0),
      ),
      history: Array.isArray(existing.history) ? existing.history : [],
      processedEventIds: Array.isArray(existing.processedEventIds)
        ? existing.processedEventIds
        : [],
    };
  }

  public recordInviteeSignup(inviterId: string, invitee: InviteeSummary): void {
    if (!inviterId || !invitee.id || inviterId === invitee.id || inviterId === 'guest') {
      return;
    }
    const store = this.readStore();
    const ledger = this.getLedger(inviterId);
    const alreadyExists = ledger.invitees.some((item) => item.id === invitee.id);
    if (!alreadyExists) {
      ledger.invitees = [invitee, ...ledger.invitees];
      store.ledgers[inviterId] = ledger;
      this.writeStore(store);
    }
  }

  public recordInviteeAdTickets(params: {
    inviterId: string;
    inviteeId: string;
    inviteeName: string;
    ticketsEarned: number;
    eventId: string;
  }): { bonusAdded: number; wholeTicketsAwarded: number } | null {
    const { inviterId, inviteeId, inviteeName, ticketsEarned, eventId } = params;
    if (
      !inviterId ||
      !inviteeId ||
      inviterId === inviteeId ||
      inviterId === 'guest' ||
      ticketsEarned <= 0 ||
      !eventId
    ) {
      return null;
    }

    const store = this.readStore();
    const ledger = this.getLedger(inviterId);

    // Anti-duplicado por ID de sesión de anuncio
    if (ledger.processedEventIds.includes(eventId)) {
      return null;
    }

    const bonusAdded =
      Math.round(ticketsEarned * REWARD_ECONOMY_CONFIG.REFERRAL_INVITEE_TICKET_RATE * 10000) /
      10000;
    if (bonusAdded <= 0) return null;

    const totalFraction = Math.round((ledger.pendingTicketFraction + bonusAdded) * 10000) / 10000;
    const wholeTicketsAwarded = Math.floor(totalFraction + 1e-9);
    const remainder = Math.max(0, Math.round((totalFraction - wholeTicketsAwarded) * 10000) / 10000);

    ledger.pendingTicketFraction = remainder;
    if (wholeTicketsAwarded > 0) {
      ledger.unclaimedWholeTickets += wholeTicketsAwarded;
      ledger.totalBonusTicketsEarned += wholeTicketsAwarded;
    }

    const entry: ReferralHistoryEntry = {
      id: eventId,
      inviteeId,
      inviteeName,
      inviteeTicketsEarned: ticketsEarned,
      bonusFractionAdded: bonusAdded,
      wholeTicketsAwarded,
      createdAt: Date.now(),
    };
    ledger.history = [entry, ...ledger.history].slice(0, MAX_HISTORY_ITEMS);
    ledger.processedEventIds = [eventId, ...ledger.processedEventIds].slice(
      0,
      MAX_PROCESSED_EVENTS,
    );

    // Garantiza que el invitado figure en la lista del invitador
    if (!ledger.invitees.some((i) => i.id === inviteeId)) {
      ledger.invitees = [{ id: inviteeId, displayName: inviteeName, joinedAt: Date.now() }, ...ledger.invitees];
    }

    store.ledgers[inviterId] = ledger;
    this.writeStore(store);

    return { bonusAdded, wholeTicketsAwarded };
  }

  public consumeUnclaimedTickets(accountId: string): number {
    if (!accountId || accountId === 'guest') return 0;
    const store = this.readStore();
    const ledger = this.getLedger(accountId);
    const count = ledger.unclaimedWholeTickets;
    if (count <= 0) return 0;

    ledger.unclaimedWholeTickets = 0;
    store.ledgers[accountId] = ledger;
    this.writeStore(store);
    return count;
  }
}

const repo: IReferralRepository = new LocalReferralRepository();

export const referralService = {
  /**
   * Captura `?ref=<codigo>` de la URL actual de forma segura y lo persiste
   * temporalmente para prellenar el registro de nuevas cuentas.
   */
  captureReferralFromUrl(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawRef = params.get('ref');
      const clean = sanitizeReferralCode(rawRef);
      if (clean.length >= 4) {
        localStorage.setItem(PENDING_REF_STORAGE_KEY, clean);
        return clean;
      }
    } catch {
      // Ignorar URL inválida o storage restringido
    }
    return this.getPendingReferralCode();
  },

  getPendingReferralCode(): string | null {
    try {
      const raw = localStorage.getItem(PENDING_REF_STORAGE_KEY);
      const clean = sanitizeReferralCode(raw);
      return clean.length >= 4 ? clean : null;
    } catch {
      return null;
    }
  },

  clearPendingReferralCode(): void {
    try {
      localStorage.removeItem(PENDING_REF_STORAGE_KEY);
    } catch {
      // Ignorar
    }
  },

  getLedger(accountId: string): AccountReferralLedger {
    return repo.getLedger(accountId);
  },

  recordInviteeSignup(inviterId: string, invitee: InviteeSummary): void {
    repo.recordInviteeSignup(inviterId, invitee);
  },

  recordInviteeAdTickets(params: {
    inviterId: string;
    inviteeId: string;
    inviteeName: string;
    ticketsEarned: number;
    eventId: string;
  }) {
    return repo.recordInviteeAdTickets(params);
  },

  consumeUnclaimedTickets(accountId: string): number {
    return repo.consumeUnclaimedTickets(accountId);
  },
};

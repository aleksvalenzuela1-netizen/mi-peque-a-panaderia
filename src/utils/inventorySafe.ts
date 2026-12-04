/**
 * @file inventorySafe.ts
 * @description Utilidades seguras para control de inventario (panes, ingredientes, harina,
 * capacidad de vitrinas/hornos) con límites estrictos [0, maxCapacity], actualizaciones
 * funcionales inmutables y formateo compacto de números grandes para el HUD.
 */

export type StockChangeRejectReason = 'insufficient' | 'full' | 'invalid' | 'noop';

export interface SafeStockTransition {
  /** Verdadero solo cuando el movimiento es válido y modificó al menos 1 unidad */
  ok: boolean;
  /** Nuevo valor estrictamente acotado a [0, maxCapacity] */
  next: number;
  /** Cambio real aplicado (positivo o negativo). Siempre 0 si se rechazó o no hubo movimiento */
  actualDelta: number;
  /** Motivo de rechazo cuando ok === false */
  reason?: StockChangeRejectReason;
}

export interface SafeStockOptions {
  /**
   * Para restas (ventas/consumo): si es true (predeterminado), rechaza la operación
   * si no alcanza el stock disponible (evita -1 y ventas sin existencias).
   */
  requireFullAmount?: boolean;
  /**
   * Para sumas (horneo/reposición): si es true, rechaza cuando la suma supera maxCapacity
   * en lugar de aceptar el espacio restante. Predeterminado: false (llena hasta maxCapacity
   * y reporta exactamente el `actualDelta` real añadido; si ya estaba llena, rechaza con 'full').
   */
  rejectPartialOverflow?: boolean;
}

/**
 * Acota cualquier valor numérico al rango entero seguro [0, maxCapacity].
 */
export function clampStockValue(value: number, maxCapacity: number): number {
  const safeMax = Number.isFinite(maxCapacity) ? Math.max(0, Math.floor(maxCapacity)) : 0;
  const safeVal = Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, Math.min(safeMax, safeVal));
}

/**
 * Aplica un cambio seguro de inventario garantizando estrictamente 0 <= next <= maxCapacity.
 * - Si falta stock para restar: rechaza limpiamente (`ok: false, actualDelta: 0`), jamás produce -1.
 * - Si la vitrina/depósito ya está lleno al sumar: rechaza limpiamente (`ok: false, reason: 'full'`).
 * - Devuelve `actualDelta` exacto para que los textos flotantes solo aparezcan si `actualDelta !== 0`.
 */
export function adjustStockSafe(
  current: number,
  delta: number,
  maxCapacity: number,
  options: SafeStockOptions = {},
): SafeStockTransition {
  const safeMax = Number.isFinite(maxCapacity) ? Math.max(0, Math.floor(maxCapacity)) : 0;
  const safeCurrent = clampStockValue(current, safeMax);

  if (!Number.isFinite(delta)) {
    return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'invalid' };
  }

  const intDelta = Math.trunc(delta);
  if (intDelta === 0) {
    return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'noop' };
  }

  // Resta (venta, consumo de harina, encargo)
  if (intDelta < 0) {
    const needed = Math.abs(intDelta);
    const requireFull = options.requireFullAmount !== false;
    if (requireFull && safeCurrent < needed) {
      return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'insufficient' };
    }
    const next = Math.max(0, safeCurrent - needed);
    const actualDelta = next - safeCurrent;
    if (actualDelta === 0) {
      return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'insufficient' };
    }
    return { ok: true, next, actualDelta };
  }

  // Suma (lote horneado, compra de harina, reposición)
  const room = safeMax - safeCurrent;
  if (room <= 0) {
    return { ok: false, next: safeMax, actualDelta: 0, reason: 'full' };
  }
  if (options.rejectPartialOverflow && intDelta > room) {
    return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'full' };
  }

  const applied = Math.min(intDelta, room);
  const next = clampStockValue(safeCurrent + applied, safeMax);
  const actualDelta = next - safeCurrent;
  if (actualDelta <= 0) {
    return { ok: false, next: safeCurrent, actualDelta: 0, reason: 'full' };
  }
  return { ok: true, next, actualDelta };
}

/**
 * Actualización funcional inmutable sobre mapas/registros de existencias (útil con setState(prev => ...)).
 */
export function updateRecordStockSafe<K extends string>(
  prevRecord: Record<K, number>,
  key: K,
  delta: number,
  maxCapacity: number,
  options?: SafeStockOptions,
): { state: Record<K, number>; transition: SafeStockTransition } {
  const current = prevRecord[key] ?? 0;
  const transition = adjustStockSafe(current, delta, maxCapacity, options);
  if (!transition.ok) {
    return { state: prevRecord, transition };
  }
  return {
    state: {
      ...prevRecord,
      [key]: transition.next,
    },
    transition,
  };
}

/**
 * Resumen de capacidad de vitrina para mostrar indicadores claros (Llena / Vacía / Parcial).
 */
export interface ShowcaseCapacitySummary {
  totalStock: number;
  totalCapacity: number;
  isEmpty: boolean;
  isFull: boolean;
  fullProductsCount: number;
  emptyProductsCount: number;
}

export function getShowcaseCapacitySummary(
  items: ReadonlyArray<{ stock: number }>,
  maxPerProduct: number,
): ShowcaseCapacitySummary {
  const safeMax = Math.max(1, Math.floor(maxPerProduct));
  let totalStock = 0;
  let fullProductsCount = 0;
  let emptyProductsCount = 0;

  for (let i = 0; i < items.length; i++) {
    const s = clampStockValue(items[i].stock, safeMax);
    totalStock += s;
    if (s >= safeMax) fullProductsCount++;
    if (s <= 0) emptyProductsCount++;
  }

  const totalCapacity = Math.max(safeMax, items.length * safeMax);
  return {
    totalStock,
    totalCapacity,
    isEmpty: items.length > 0 && totalStock === 0,
    isFull: items.length > 0 && totalStock >= totalCapacity,
    fullProductsCount,
    emptyProductsCount,
  };
}

/**
 * Formatea números grandes de forma compacta y legible para el HUD (1.2K, 15.4K, 2.3M, etc.).
 */
export function formatCompactNumber(value: number, decimalsBelowThousand = 0): string {
  if (!Number.isFinite(value)) return '0';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);

  if (abs >= 1_000_000_000) {
    const scaled = abs / 1_000_000_000;
    return `${sign}${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    const scaled = abs / 1_000_000;
    return `${sign}${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    const scaled = abs / 1_000;
    return `${sign}${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, '')}K`;
  }

  if (decimalsBelowThousand > 0) {
    return `${sign}${abs.toFixed(decimalsBelowThousand)}`;
  }
  return `${sign}${Math.round(abs)}`;
}

/**
 * Formatea moneda `$` compacta en el HUD:
 * - Menor a $1,000: `$180.50`
 * - $1,000 o más: `$1.2K`, `$15.4K`, `$2.3M`
 */
export function formatCompactCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return '$0.00';
  const safe = Math.max(0, amount);
  if (safe >= 1_000) {
    return `$${formatCompactNumber(safe)}`;
  }
  return `$${safe.toFixed(2)}`;
}

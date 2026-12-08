/**
 * @file tapGuard.ts
 * @description Protección ligera anti-doble toque para controles críticos (compras, cobros,
 * movimientos con costo, apertura de tienda y confirmaciones de cierre de día).
 */

const globalActionTimestamps = new Map<string, number>();

/**
 * Ejecuta `action` solo si no se ha disparado la misma clave `key` dentro de `cooldownMs`.
 */
export function runWithTapGuard(
  key: string,
  action: () => void,
  cooldownMs = 420,
): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const prev = globalActionTimestamps.get(key) ?? -Infinity;
  if (now - prev < cooldownMs) {
    return false;
  }
  globalActionTimestamps.set(key, now);
  if (globalActionTimestamps.size > 160) {
    // Limpieza ligera para mantener el mapa acotado
    for (const [k, ts] of globalActionTimestamps.entries()) {
      if (now - ts > 5000) {
        globalActionTimestamps.delete(k);
      }
    }
  }
  action();
  return true;
}

/**
 * Envuelve un manejador con enfriamiento anti-doble toque.
 */
export function createGuardedHandler<TArgs extends unknown[]>(
  key: string,
  fn: (...args: TArgs) => void,
  cooldownMs = 420,
): (...args: TArgs) => void {
  return (...args: TArgs) => {
    runWithTapGuard(key, () => fn(...args), cooldownMs);
  };
}

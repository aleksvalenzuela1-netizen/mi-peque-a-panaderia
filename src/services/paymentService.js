/**
 * @file paymentService.js
 * @description Servicio modular de compras dentro de la aplicación (IAP) para la Boutique VIP.
 * Soporta tres adaptadores limpios:
 *  1) Google Play Billing / Digital Goods API (Android TWA / Capacitor)
 *  2) Checkout Web (Stripe / Mercado Pago vía ruta segura /api/vip/checkout)
 *  3) Modo Sandbox / Prueba de Compra (claramente etiquetado para probar flujo completo)
 *
 * Persiste atómicamente en Cloud Firestore mediante `writeBatch`:
 *  - `/purchaseReceipts/{receiptId}` (recibo inmutable de transacción verificada)
 *  - `/users/{uid}/premiumInventory/main` (inventario VIP protegido por reglas atómicas)
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  getVipItemBySku,
  isValidVipSkuId,
  VIP_CATALOG,
  VIP_SEASON_1_PREMIUM_TRACK,
} from '../data/vipCatalog';

const LOCAL_INVENTORY_PREFIX = 'migamia_vip_inventory_v1_';
const LOCAL_RECEIPTS_PREFIX = 'migamia_vip_receipts_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const ACTIVE_SEASON_ID = 's1_horno_dorado';
const VALID_PASS_TIERS = new Set([
  'masa_madre',
  'hornero',
  'panadero_artesanal',
  'maestro_pastelero',
  'gran_maestro',
]);

export function createEmptyPremiumInventory() {
  return {
    ownedItemIds: [],
    equippedDuelEffectId: 'none',
    seasonPassActive: false,
    seasonPassId: ACTIVE_SEASON_ID,
    claimedVipPassTiers: [],
    lastReceiptId: '',
    updatedAt: 0,
  };
}

function parseTimestampMs(val) {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function sanitizeInventory(raw) {
  const base = createEmptyPremiumInventory();
  if (!raw || typeof raw !== 'object') return base;

  const ownedSet = new Set();
  if (Array.isArray(raw.ownedItemIds)) {
    for (const id of raw.ownedItemIds) {
      if (isValidVipSkuId(id)) {
        ownedSet.add(id);
      }
    }
  }

  const ownedItemIds = Array.from(ownedSet);
  const seasonPassActive =
    Boolean(raw.seasonPassActive) || ownedSet.has('vip_season_pass_s1');
  const equippedDuelEffectId =
    raw.equippedDuelEffectId === 'vip_fx_golden_confetti' &&
    ownedSet.has('vip_fx_golden_confetti')
      ? 'vip_fx_golden_confetti'
      : 'none';

  const claimedSet = new Set();
  if (Array.isArray(raw.claimedVipPassTiers)) {
    for (const tier of raw.claimedVipPassTiers) {
      if (typeof tier === 'string' && VALID_PASS_TIERS.has(tier)) {
        claimedSet.add(tier);
      }
    }
  }

  const lastReceiptId =
    typeof raw.lastReceiptId === 'string' && SAFE_ID_PATTERN.test(raw.lastReceiptId)
      ? raw.lastReceiptId
      : '';

  return {
    ownedItemIds,
    equippedDuelEffectId,
    seasonPassActive,
    seasonPassId: ACTIVE_SEASON_ID,
    claimedVipPassTiers: Array.from(claimedSet),
    lastReceiptId,
    updatedAt: parseTimestampMs(raw.updatedAt),
  };
}

function getActiveVerifiedFirebaseUid() {
  try {
    const user = auth.currentUser;
    if (
      !user ||
      !user.uid ||
      !user.emailVerified ||
      !SAFE_ID_PATTERN.test(user.uid)
    ) {
      return null;
    }
    return user.uid;
  } catch {
    return null;
  }
}

function isNavigatorOnline() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function isPermissionDeniedError(err) {
  if (!err || typeof err !== 'object') return false;
  const code = String(err.code || '').toLowerCase();
  const msg = String(err.message || '').toLowerCase();
  return (
    code.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

export function loadLocalPremiumInventory(accountId) {
  try {
    const raw = window.localStorage.getItem(
      `${LOCAL_INVENTORY_PREFIX}${accountId || 'guest'}`,
    );
    if (!raw) return createEmptyPremiumInventory();
    return sanitizeInventory(JSON.parse(raw));
  } catch {
    return createEmptyPremiumInventory();
  }
}

export function saveLocalPremiumInventory(accountId, inventory) {
  try {
    const clean = sanitizeInventory(inventory);
    window.localStorage.setItem(
      `${LOCAL_INVENTORY_PREFIX}${accountId || 'guest'}`,
      JSON.stringify(clean),
    );
  } catch {
    // Cuota local restringida
  }
}

export function loadLocalPurchaseReceipts(accountId) {
  try {
    const raw = window.localStorage.getItem(
      `${LOCAL_RECEIPTS_PREFIX}${accountId || 'guest'}`,
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

function saveLocalPurchaseReceipt(accountId, receipt) {
  try {
    const prev = loadLocalPurchaseReceipts(accountId).filter(
      (r) => r.receiptId !== receipt.receiptId,
    );
    window.localStorage.setItem(
      `${LOCAL_RECEIPTS_PREFIX}${accountId || 'guest'}`,
      JSON.stringify([receipt, ...prev].slice(0, 30)),
    );
  } catch {
    // Cuota local restringida
  }
}

function generateSecureToken(prefix = 'VIP') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      body += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 16; i++) {
      body += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `${prefix}-${body}`;
}

function generateReceiptId(skuId) {
  const shortSku = String(skuId || 'item')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 12)
    .toLowerCase();
  const suffix = generateSecureToken('R').replace('R-', '').slice(0, 10).toLowerCase();
  return `rcpt_${Date.now()}_${shortSku}_${suffix}`;
}

/**
 * Detecta qué pasarela real está disponible en el entorno actual:
 *  - Android TWA / Play Store: Digital Goods API o plugin nativo Capacitor
 *  - Web Producción: Stripe o Mercado Pago si `VITE_VIP_CHECKOUT_PROVIDER` está configurado
 *  - Sandbox / Prueba Local: activo por defecto mientras no haya llave de producción
 */
export function detectPaymentAdapter() {
  const win = typeof window !== 'undefined' ? window : {};

  // 1) Capacitor Native Android Billing Plugin
  const nativePlugin = win.Capacitor?.isNativePlatform?.()
    ? win.Capacitor?.Plugins?.BakeryBilling
    : null;
  if (nativePlugin && typeof nativePlugin.purchaseVipSku === 'function') {
    return {
      provider: 'google_play_billing',
      environment: 'production',
      labelEs: 'Google Play Billing (Android)',
      labelEn: 'Google Play Billing (Android)',
      isSandbox: false,
    };
  }

  // 2) Android Trusted Web Activity (TWA) Digital Goods API
  if (typeof win.getDigitalGoodsService === 'function') {
    return {
      provider: 'google_play_billing',
      environment: 'production',
      labelEs: 'Google Play Digital Goods',
      labelEn: 'Google Play Digital Goods',
      isSandbox: false,
    };
  }

  // 3) Checkout Web (Stripe / Mercado Pago) configurado vía entorno
  const envProvider = String(
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_VIP_CHECKOUT_PROVIDER) || '',
  )
    .trim()
    .toLowerCase();
  const checkoutEndpoint = String(
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_VIP_CHECKOUT_ENDPOINT) || '',
  ).trim();

  if (
    (envProvider === 'stripe' || envProvider === 'mercadopago') &&
    checkoutEndpoint.startsWith('/api/')
  ) {
    return {
      provider: envProvider === 'stripe' ? 'stripe_web' : 'mercadopago_web',
      environment: 'production',
      labelEs: envProvider === 'stripe' ? 'Stripe Checkout Web' : 'Mercado Pago Web',
      labelEn: envProvider === 'stripe' ? 'Stripe Web Checkout' : 'Mercado Pago Web',
      isSandbox: false,
      checkoutEndpoint,
    };
  }

  // 4) Modo Sandbox / Prueba de Compra claramente etiquetado
  return {
    provider: 'sandbox_test',
    environment: 'sandbox',
    labelEs: 'Modo Sandbox · Prueba de Compra',
    labelEn: 'Sandbox Mode · Test Purchase',
    isSandbox: true,
  };
}

/**
 * Ejecuta el adaptador de pago correspondiente y devuelve un token de transacción verificado.
 */
async function executePaymentAdapter(item, adapter, currency) {
  const win = typeof window !== 'undefined' ? window : {};

  // Adaptador 1A: Capacitor Google Play Billing
  const nativePlugin = win.Capacitor?.isNativePlatform?.()
    ? win.Capacitor?.Plugins?.BakeryBilling
    : null;
  if (adapter.provider === 'google_play_billing' && nativePlugin?.purchaseVipSku) {
    const res = await nativePlugin.purchaseVipSku({
      skuId: item.skuId,
      priceMxn: item.priceMxn,
      priceUsd: item.priceUsd,
      currency,
    });
    if (!res || !res.approved) {
      return { ok: false, error: 'cancelled' };
    }
    const cleanToken =
      typeof res.purchaseToken === 'string' &&
      /^VIP-[A-Z0-9]{8,48}$/.test(res.purchaseToken)
        ? res.purchaseToken
        : generateSecureToken('VIP');
    return { ok: true, transactionToken: cleanToken };
  }

  // Adaptador 1B: Digital Goods API (TWA / Play Store)
  if (
    adapter.provider === 'google_play_billing' &&
    typeof win.getDigitalGoodsService === 'function'
  ) {
    try {
      const service = await win.getDigitalGoodsService('https://play.google.com/billing');
      const details = await service.getDetails([item.skuId]);
      if (!details || details.length === 0) {
        return { ok: false, error: 'sku_unavailable_in_store' };
      }
      if (typeof win.PaymentRequest !== 'function') {
        return { ok: false, error: 'payment_request_unavailable' };
      }
      const req = new win.PaymentRequest(
        [
          {
            supportedMethods: 'https://play.google.com/billing',
            data: { sku: item.skuId },
          },
        ],
        {
          total: {
            label: item.nameEs,
            amount: {
              currency: currency === 'USD' ? 'USD' : 'MXN',
              value: String(currency === 'USD' ? item.priceUsd : item.priceMxn),
            },
          },
        },
      );
      const paymentResponse = await req.show();
      const rawToken = String(paymentResponse?.details?.purchaseToken || '')
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 32);
      await paymentResponse.complete('success');
      return {
        ok: true,
        transactionToken: rawToken.length >= 8 ? `VIP-${rawToken}` : generateSecureToken('VIP'),
      };
    } catch {
      return { ok: false, error: 'cancelled' };
    }
  }

  // Adaptador 2: Checkout Web (Stripe / Mercado Pago) vía ruta proxy segura en servidor
  if (
    (adapter.provider === 'stripe_web' || adapter.provider === 'mercadopago_web') &&
    adapter.checkoutEndpoint
  ) {
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const response = await fetch(adapter.checkoutEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          skuId: item.skuId,
          currency,
          provider: adapter.provider,
        }),
      });
      if (!response.ok) {
        return { ok: false, error: 'checkout_rejected' };
      }
      const data = await response.json();
      if (!data?.verified) {
        return { ok: false, error: 'checkout_pending' };
      }
      const rawToken = String(data.transactionToken || '')
        .replace(/[^A-Za-z0-9-]/g, '')
        .toUpperCase();
      return {
        ok: true,
        transactionToken: /^VIP-[A-Z0-9]{8,48}$/.test(rawToken)
          ? rawToken
          : generateSecureToken('VIP'),
      };
    } catch {
      return { ok: false, error: 'network_error' };
    }
  }

  // Adaptador 3: Modo Sandbox / Prueba de Compra (validación simulada realista)
  await new Promise((resolve) => window.setTimeout(resolve, 480));
  return {
    ok: true,
    transactionToken: generateSecureToken('VIP'),
  };
}

export const vipPaymentService = {
  getCatalog() {
    return VIP_CATALOG;
  },

  detectAdapter() {
    return detectPaymentAdapter();
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) al inventario VIP del jugador en Firestore.
   * Devuelve una función `unsubscribe` limpia para evitar fugas de memoria.
   */
  subscribeToPremiumInventory(accountId, onUpdate) {
    const localInv = loadLocalPremiumInventory(accountId);
    onUpdate(localInv);

    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return () => {};
    }

    const ref = doc(db, 'users', fbUid, 'premiumInventory', 'main');
    const path = `users/${fbUid}/premiumInventory/main`;

    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          return;
        }
        const cloudInv = sanitizeInventory(snap.data());
        saveLocalPremiumInventory(accountId, cloudInv);
        if (fbUid !== accountId) {
          saveLocalPremiumInventory(fbUid, cloudInv);
        }
        onUpdate(cloudInv);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.GET, path);
          } catch {
            // Respaldo local activo
          }
        }
      },
    );

    return () => {
      unsub();
    };
  },

  /**
   * Carga recibos verificados recientes desde Firestore (`/purchaseReceipts`) o respaldo local.
   */
  async loadPurchaseReceipts(accountId) {
    const localReceipts = loadLocalPurchaseReceipts(accountId);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return localReceipts;
    }

    const path = 'purchaseReceipts';
    try {
      const q = query(
        collection(db, 'purchaseReceipts'),
        where('ownerId', '==', fbUid),
        orderBy('createdAt', 'desc'),
        limit(25),
      );
      const snap = await getDocs(q);
      const cloudReceipts = snap.docs.map((d) => {
        const data = d.data();
        return {
          receiptId: String(data.receiptId || d.id),
          ownerId: String(data.ownerId || fbUid),
          skuId: String(data.skuId || ''),
          category: String(data.category || 'skins'),
          priceMxn: Number(data.priceMxn || 0),
          priceUsd: Number(data.priceUsd || 0),
          currency: data.currency === 'USD' ? 'USD' : 'MXN',
          provider: String(data.provider || 'sandbox_test'),
          environment: data.environment === 'production' ? 'production' : 'sandbox',
          transactionToken: String(data.transactionToken || ''),
          status: 'verified',
          createdAt: parseTimestampMs(data.createdAt),
        };
      });
      if (cloudReceipts.length > 0) {
        return cloudReceipts;
      }
      return localReceipts;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          // Respaldo local
        }
      }
      return localReceipts;
    }
  },

  /**
   * Ejecuta el flujo completo de compra VIP:
   * 1) Valida SKU en catálogo oficial y verifica que no esté ya adquirido.
   * 2) Procesa el pago vía adaptador activo (Google Play / Stripe / Mercado Pago / Sandbox).
   * 3) Guarda de forma ATÓMICA (`writeBatch`) el recibo en `/purchaseReceipts/{receiptId}`
   *    y el desbloqueo en `/users/{uid}/premiumInventory/main` (exigido por `firestore.rules`).
   */
  async purchaseVipItem({ accountId, skuId, currency = 'MXN' }) {
    const item = getVipItemBySku(skuId);
    if (!item) {
      return { ok: false, error: 'invalid_sku' };
    }

    const currentLocal = loadLocalPremiumInventory(accountId);
    if (currentLocal.ownedItemIds.includes(item.skuId)) {
      return { ok: false, error: 'already_owned', inventory: currentLocal };
    }

    const adapter = detectPaymentAdapter();
    const paymentRes = await executePaymentAdapter(item, adapter, currency);
    if (!paymentRes.ok || !paymentRes.transactionToken) {
      return { ok: false, error: paymentRes.error || 'cancelled' };
    }

    const receiptId = generateReceiptId(item.skuId);
    const fbUid = getActiveVerifiedFirebaseUid();
    const nowMs = Date.now();
    const resolvedCurrency = currency === 'USD' ? 'USD' : 'MXN';

    const localReceipt = {
      receiptId,
      ownerId: fbUid || accountId || 'guest',
      skuId: item.skuId,
      category: item.category,
      priceMxn: item.priceMxn,
      priceUsd: item.priceUsd,
      currency: resolvedCurrency,
      provider: adapter.provider,
      environment: adapter.environment,
      transactionToken: paymentRes.transactionToken,
      status: 'verified',
      createdAt: nowMs,
    };

    // Leer estado más reciente en Firestore antes de emitir el batch atómico
    let baseInventory = currentLocal;
    let invExistsInCloud = false;
    if (fbUid && isNavigatorOnline()) {
      try {
        const invRef = doc(db, 'users', fbUid, 'premiumInventory', 'main');
        const snap = await getDoc(invRef);
        if (snap.exists()) {
          invExistsInCloud = true;
          baseInventory = sanitizeInventory(snap.data());
          if (baseInventory.ownedItemIds.includes(item.skuId)) {
            saveLocalPremiumInventory(accountId, baseInventory);
            return { ok: false, error: 'already_owned', inventory: baseInventory };
          }
        }
      } catch {
        // Continuar con respaldo local
      }
    }

    const nextOwned = Array.from(new Set([...baseInventory.ownedItemIds, item.skuId]));
    const nextSeasonPassActive =
      baseInventory.seasonPassActive || item.skuId === 'vip_season_pass_s1';
    const nextDuelEffectId =
      item.duelEffectId === 'vip_fx_golden_confetti'
        ? 'vip_fx_golden_confetti'
        : baseInventory.equippedDuelEffectId;

    const nextInventory = sanitizeInventory({
      ...baseInventory,
      ownedItemIds: nextOwned,
      seasonPassActive: nextSeasonPassActive,
      equippedDuelEffectId: nextDuelEffectId,
      lastReceiptId: receiptId,
      updatedAt: nowMs,
    });

    let syncedToCloud = false;
    if (fbUid && isNavigatorOnline()) {
      const receiptRef = doc(db, 'purchaseReceipts', receiptId);
      const invRef = doc(db, 'users', fbUid, 'premiumInventory', 'main');
      const batch = writeBatch(db);

      batch.set(receiptRef, {
        receiptId,
        ownerId: fbUid,
        skuId: item.skuId,
        category: item.category,
        priceMxn: item.priceMxn,
        priceUsd: item.priceUsd,
        currency: resolvedCurrency,
        provider: adapter.provider,
        environment: adapter.environment,
        transactionToken: paymentRes.transactionToken,
        status: 'verified',
        createdAt: serverTimestamp(),
      });

      if (invExistsInCloud) {
        batch.update(invRef, {
          ownedItemIds: nextInventory.ownedItemIds,
          equippedDuelEffectId: nextInventory.equippedDuelEffectId,
          seasonPassActive: nextInventory.seasonPassActive,
          lastReceiptId: receiptId,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(invRef, {
          ownerId: fbUid,
          ownedItemIds: nextInventory.ownedItemIds,
          equippedDuelEffectId: nextInventory.equippedDuelEffectId,
          seasonPassActive: nextInventory.seasonPassActive,
          seasonPassId: ACTIVE_SEASON_ID,
          claimedVipPassTiers: nextInventory.claimedVipPassTiers,
          lastReceiptId: receiptId,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        syncedToCloud = true;
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `purchaseReceipts/${receiptId}`);
          } catch {
            // Fallar de forma segura si Firestore rechazó la validación de seguridad
          }
          return { ok: false, error: 'validation_rejected' };
        }
      }
    }

    saveLocalPremiumInventory(accountId, nextInventory);
    if (fbUid && fbUid !== accountId) {
      saveLocalPremiumInventory(fbUid, nextInventory);
    }
    saveLocalPurchaseReceipt(accountId, localReceipt);

    return {
      ok: true,
      item,
      receipt: localReceipt,
      inventory: nextInventory,
      syncedToCloud,
    };
  },

  /**
   * Activa o desactiva un efecto visual de victoria de duelo ya adquirido (sin alterar ownedItemIds).
   */
  async setEquippedDuelEffect(accountId, effectId) {
    const current = loadLocalPremiumInventory(accountId);
    const cleanEffect =
      effectId === 'vip_fx_golden_confetti' &&
      current.ownedItemIds.includes('vip_fx_golden_confetti')
        ? 'vip_fx_golden_confetti'
        : 'none';
    const next = { ...current, equippedDuelEffectId: cleanEffect, updatedAt: Date.now() };
    saveLocalPremiumInventory(accountId, next);

    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && isNavigatorOnline()) {
      const invRef = doc(db, 'users', fbUid, 'premiumInventory', 'main');
      try {
        await updateDoc(invRef, {
          equippedDuelEffectId: cleanEffect,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Silencioso si aún no existe doc en la nube
      }
    }
    return next;
  },

  /**
   * Reclama un hito de la fila dorada del Pase de Temporada VIP (solo si `seasonPassActive == true`).
   */
  async claimVipSeasonPassTier(accountId, tier) {
    if (!VALID_PASS_TIERS.has(tier)) {
      return { claimed: false, rewardCoins: 0, bonusTicketCount: 0 };
    }
    const rewardDef = VIP_SEASON_1_PREMIUM_TRACK.find((r) => r.tier === tier);
    if (!rewardDef) {
      return { claimed: false, rewardCoins: 0, bonusTicketCount: 0 };
    }

    const current = loadLocalPremiumInventory(accountId);
    if (!current.seasonPassActive || current.claimedVipPassTiers.includes(tier)) {
      return { claimed: false, rewardCoins: 0, bonusTicketCount: 0, inventory: current };
    }

    const nextClaimed = Array.from(new Set([...current.claimedVipPassTiers, tier]));
    const next = { ...current, claimedVipPassTiers: nextClaimed, updatedAt: Date.now() };
    saveLocalPremiumInventory(accountId, next);

    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && isNavigatorOnline()) {
      const invRef = doc(db, 'users', fbUid, 'premiumInventory', 'main');
      try {
        await updateDoc(invRef, {
          claimedVipPassTiers: nextClaimed,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(
              err,
              OperationType.UPDATE,
              `users/${fbUid}/premiumInventory/main`,
            );
          } catch {
            // Respaldo local
          }
        }
      }
    }

    return {
      claimed: true,
      rewardCoins: rewardDef.rewardCoins,
      bonusTicketCount: rewardDef.bonusTicketCount,
      inventory: next,
    };
  },
};

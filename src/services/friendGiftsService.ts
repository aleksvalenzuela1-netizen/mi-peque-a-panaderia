/**
 * @file friendGiftsService.ts
 * @description Sistema de Regalos Diarios entre Amigos (Sinergia Social):
 *  - Permite enviar 1 regalo al día por amigo (sin restar saldo al remitente).
 *  - Cada regalo entrega una Caja de Monedas (+$200) o Caja de Ingredientes Especiales
 *    (+6 sacos de Harina Artesanal y +$120) al amigo destinatario.
 *  - Sincronizado en tiempo real con Cloud Firestore (`/friendGifts/{giftId}` con ID determinista
 *    `senderUid__recipientUid__YYYY-MM-DD`) + respaldo local limpio para cuentas sin conexión.
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export type FriendGiftType = 'coins_box' | 'artisan_ingredients';
export type FriendGiftStatus = 'pending' | 'claimed';

export interface DailyFriendGift {
  giftId: string;
  senderUid: string;
  senderBakeryName: string;
  senderTagCode: string;
  senderFullTag: string;
  recipientUid: string;
  dateKey: string;
  giftType: FriendGiftType;
  rewardCoins: number;
  rewardFlour: number;
  status: FriendGiftStatus;
  createdAtMs: number;
}

const LOCAL_SENT_GIFTS_PREFIX = 'migamia_friend_gifts_sent_v1_';
const LOCAL_PENDING_GIFTS_PREFIX = 'migamia_friend_gifts_pending_v1_';
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function getTodayGiftDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildDeterministicGiftId(
  senderUid: string,
  recipientUid: string,
  dateKey: string,
): string {
  return `${senderUid}__${recipientUid}__${dateKey}`;
}

function getVerifiedFirebaseUid(): string | null {
  const u = auth.currentUser;
  if (!u || !u.uid || !u.emailVerified) return null;
  return u.uid;
}

function isNavigatorOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    code.includes('permission-denied') ||
    msg.toLowerCase().includes('missing or insufficient permissions')
  );
}

function pickDailyGiftPayload(
  senderUid: string,
  recipientUid: string,
  dateKey: string,
): { giftType: FriendGiftType; rewardCoins: number; rewardFlour: number } {
  const seedStr = `${senderUid}:${recipientUid}:${dateKey}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  if (hash % 2 === 0) {
    return {
      giftType: 'artisan_ingredients',
      rewardCoins: 120,
      rewardFlour: 6,
    };
  }
  return {
    giftType: 'coins_box',
    rewardCoins: 220,
    rewardFlour: 0,
  };
}

function loadSentMapLocal(accountId: string | null, dateKey: string): string[] {
  try {
    const raw = localStorage.getItem(
      `${LOCAL_SENT_GIFTS_PREFIX}${accountId || 'guest'}_${dateKey}`,
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function markSentLocal(accountId: string | null, recipientUid: string, dateKey: string): void {
  try {
    const current = new Set(loadSentMapLocal(accountId, dateKey));
    current.add(recipientUid);
    localStorage.setItem(
      `${LOCAL_SENT_GIFTS_PREFIX}${accountId || 'guest'}_${dateKey}`,
      JSON.stringify(Array.from(current)),
    );
  } catch {
    // Ignorar cuota local
  }
}

function loadLocalPendingGifts(accountId: string | null): DailyFriendGift[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_PENDING_GIFTS_PREFIX}${accountId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DailyFriendGift[]) : [];
  } catch {
    return [];
  }
}

function saveLocalPendingGifts(accountId: string | null, gifts: DailyFriendGift[]): void {
  try {
    localStorage.setItem(
      `${LOCAL_PENDING_GIFTS_PREFIX}${accountId || 'guest'}`,
      JSON.stringify(gifts.slice(0, 30)),
    );
  } catch {
    // Ignorar cuota local
  }
}

function parseGiftDoc(id: string, data: Record<string, unknown>): DailyFriendGift | null {
  const senderUid = typeof data.senderUid === 'string' ? data.senderUid : '';
  const recipientUid = typeof data.recipientUid === 'string' ? data.recipientUid : '';
  if (!senderUid || !recipientUid) return null;
  const createdAtRaw = data.createdAt;
  const createdAtMs =
    createdAtRaw instanceof Timestamp
      ? createdAtRaw.toMillis()
      : typeof createdAtRaw === 'number'
        ? createdAtRaw
        : Date.now();
  const giftType: FriendGiftType =
    data.giftType === 'artisan_ingredients' ? 'artisan_ingredients' : 'coins_box';
  const status: FriendGiftStatus = data.status === 'claimed' ? 'claimed' : 'pending';
  return {
    giftId: typeof data.giftId === 'string' && data.giftId ? data.giftId : id,
    senderUid,
    senderBakeryName:
      typeof data.senderBakeryName === 'string' && data.senderBakeryName
        ? data.senderBakeryName
        : 'Panadería Amiga',
    senderTagCode:
      typeof data.senderTagCode === 'string' && /^[0-9]{4}$/.test(data.senderTagCode)
        ? data.senderTagCode
        : '0000',
    senderFullTag:
      typeof data.senderFullTag === 'string' && data.senderFullTag
        ? data.senderFullTag
        : 'Panadería Amiga#0000',
    recipientUid,
    dateKey: typeof data.dateKey === 'string' ? data.dateKey : getTodayGiftDateKey(),
    giftType,
    rewardCoins: Math.max(0, Math.min(2000, Math.floor(Number(data.rewardCoins ?? 200)) || 0)),
    rewardFlour: Math.max(0, Math.min(30, Math.floor(Number(data.rewardFlour ?? 0)) || 0)),
    status,
    createdAtMs,
  };
}

export const friendGiftsService = {
  getSentRecipientUidsLocalToday(accountId: string | null): Set<string> {
    const today = getTodayGiftDateKey();
    return new Set(loadSentMapLocal(accountId, today));
  },

  async loadSentRecipientUidsToday(accountId: string | null): Promise<Set<string>> {
    const today = getTodayGiftDateKey();
    const sentSet = new Set(loadSentMapLocal(accountId, today));
    const fbUid = getVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) return sentSet;

    try {
      const q = query(
        collection(db, 'friendGifts'),
        where('senderUid', '==', fbUid),
        where('dateKey', '==', today),
        limit(50),
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const recUid = d.data()?.recipientUid;
        if (typeof recUid === 'string' && recUid) {
          sentSet.add(recUid);
          markSentLocal(accountId, recUid, today);
        }
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'friendGifts');
        } catch {
          // Respaldo local
        }
      }
    }
    return sentSet;
  },

  subscribeToIncomingPendingGifts(
    accountId: string | null,
    onGiftsChange: (gifts: DailyFriendGift[]) => void,
  ): () => void {
    const localInitial = loadLocalPendingGifts(accountId).filter((g) => g.status === 'pending');
    onGiftsChange(localInitial);

    const fbUid = getVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline()) {
      return () => {};
    }

    const q = query(
      collection(db, 'friendGifts'),
      where('recipientUid', '==', fbUid),
      where('status', '==', 'pending'),
      limit(30),
    );

    return onSnapshot(
      q,
      (snap) => {
        const list: DailyFriendGift[] = [];
        snap.forEach((docSnap) => {
          const parsed = parseGiftDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
          if (parsed && parsed.status === 'pending') {
            list.push(parsed);
          }
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        saveLocalPendingGifts(accountId, list);
        onGiftsChange(list);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'friendGifts');
          } catch {
            // Ignorar si la sesión está transicionando
          }
        }
      },
    );
  },

  async sendDailyGiftToFriend(params: {
    accountId: string | null;
    senderBakeryName: string;
    senderTagCode: string;
    recipientUid: string;
  }): Promise<{
    ok: boolean;
    alreadySentToday?: boolean;
    syncedToCloud: boolean;
    giftType: FriendGiftType;
    rewardCoins: number;
    rewardFlour: number;
  }> {
    const today = getTodayGiftDateKey();
    const sentToday = loadSentMapLocal(params.accountId, today);
    const cleanSenderName = (params.senderBakeryName.trim() || 'Miga Mía').slice(0, 64);
    const cleanTag = /^[0-9]{4}$/.test(params.senderTagCode) ? params.senderTagCode : '0000';
    const senderFullTag = `${cleanSenderName}#${cleanTag}`.slice(0, 70);
    const fbUid = getVerifiedFirebaseUid();
    const effectiveSenderUid = fbUid || params.accountId || 'guest';

    const payload = pickDailyGiftPayload(effectiveSenderUid, params.recipientUid, today);

    if (sentToday.includes(params.recipientUid)) {
      return {
        ok: false,
        alreadySentToday: true,
        syncedToCloud: false,
        ...payload,
      };
    }

    if (
      !fbUid ||
      !isNavigatorOnline() ||
      !SAFE_ID_PATTERN.test(params.recipientUid) ||
      params.recipientUid === fbUid ||
      params.recipientUid.startsWith('ghost_') ||
      params.recipientUid.startsWith('demo_')
    ) {
      markSentLocal(params.accountId, params.recipientUid, today);
      return {
        ok: true,
        syncedToCloud: false,
        ...payload,
      };
    }

    const giftId = buildDeterministicGiftId(fbUid, params.recipientUid, today);
    if (!SAFE_ID_PATTERN.test(giftId) || giftId.length > 128) {
      markSentLocal(params.accountId, params.recipientUid, today);
      return { ok: true, syncedToCloud: false, ...payload };
    }

    const path = `friendGifts/${giftId}`;
    try {
      await setDoc(doc(db, 'friendGifts', giftId), {
        giftId,
        senderUid: fbUid,
        senderBakeryName: cleanSenderName,
        senderTagCode: cleanTag,
        senderFullTag,
        recipientUid: params.recipientUid,
        dateKey: today,
        giftType: payload.giftType,
        rewardCoins: payload.rewardCoins,
        rewardFlour: payload.rewardFlour,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      markSentLocal(params.accountId, params.recipientUid, today);
      if (fbUid !== params.accountId) markSentLocal(fbUid, params.recipientUid, today);
      return {
        ok: true,
        syncedToCloud: true,
        ...payload,
      };
    } catch (err) {
      // Si el documento ya existía hoy (create bloqueado por actualización), marcar como enviado hoy
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Respaldo seguro
        }
      }
      markSentLocal(params.accountId, params.recipientUid, today);
      return {
        ok: true,
        syncedToCloud: false,
        ...payload,
      };
    }
  },

  async claimFriendGift(
    accountId: string | null,
    gift: DailyFriendGift,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const remaining = loadLocalPendingGifts(accountId).filter((g) => g.giftId !== gift.giftId);
    saveLocalPendingGifts(accountId, remaining);

    const fbUid = getVerifiedFirebaseUid();
    if (!fbUid || !isNavigatorOnline() || !SAFE_ID_PATTERN.test(gift.giftId)) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `friendGifts/${gift.giftId}`;
    try {
      await updateDoc(doc(db, 'friendGifts', gift.giftId), {
        status: 'claimed',
        updatedAt: serverTimestamp(),
      });
      return { ok: true, syncedToCloud: true };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Respaldo local ya actualizado
        }
      }
      return { ok: true, syncedToCloud: false };
    }
  },
};

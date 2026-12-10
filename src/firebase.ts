/**
 * @file firebase.ts
 * @description Inicialización oficial de Firebase (Auth + Cloud Firestore) usando
 * `firebase-applet-config.json`, prueba inicial de conexión al servidor y manejo
 * estructurado de errores de Firestore.
 */

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isCrazyGamesEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const host = (window.location.hostname || '').toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    const combined = `${host} ${ref}`;
    return (
      combined.includes('crazygames.com') ||
      combined.includes('crazygames-gameframe.com') ||
      combined.includes('1001juegos.com')
    );
  } catch {
    return false;
  }
}

export type FirestoreConnectionState = 'checking' | 'connected' | 'offline';

let firestoreConnectionState: FirestoreConnectionState =
  typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'checking';
const connectionListeners = new Set<(state: FirestoreConnectionState) => void>();

function setFirestoreConnectionState(next: FirestoreConnectionState): void {
  if (firestoreConnectionState === next) return;
  firestoreConnectionState = next;
  for (const listener of connectionListeners) {
    try {
      listener(next);
    } catch {
      // Ignore listener errors
    }
  }
}

export function getFirestoreConnectionState(): FirestoreConnectionState {
  return firestoreConnectionState;
}

export function subscribeFirestoreConnectionState(
  listener: (state: FirestoreConnectionState) => void,
): () => void {
  connectionListeners.add(listener);
  listener(firestoreConnectionState);
  return () => {
    connectionListeners.delete(listener);
  };
}

export async function testConnection(): Promise<FirestoreConnectionState> {
  if (typeof window === 'undefined') return 'connected';
  if (isCrazyGamesEnvironment()) {
    setFirestoreConnectionState('offline');
    return 'offline';
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setFirestoreConnectionState('offline');
    return 'offline';
  }
  setFirestoreConnectionState('checking');
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    setFirestoreConnectionState('connected');
    return 'connected';
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    // If Firestore responds with permission-denied or not-found, server connectivity IS working
    if (message.includes('permission') || message.includes('insufficient')) {
      setFirestoreConnectionState('connected');
      return 'connected';
    }
    if (message.includes('the client is offline') || message.includes('unavailable') || message.includes('network')) {
      if (message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
      setFirestoreConnectionState('offline');
      return 'offline';
    }
    setFirestoreConnectionState('connected');
    return 'connected';
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => setFirestoreConnectionState('offline'));
  window.addEventListener('online', () => {
    void testConnection();
  });
}

void testConnection();

/**
 * @file usePWAInstall.ts
 * @description Captura temprana del evento `beforeinstallprompt` del navegador,
 * detección de modo instalado (`standalone`) / iOS Safari y estado online/offline.
 */

import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

// Almacenamiento a nivel de módulo para no perder `beforeinstallprompt` si se dispara antes de montar React
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function notifyPromptListeners(): void {
  promptListeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyPromptListeners();
  });
}

function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // Web fallback
  }
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true
  );
}

function detectIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

function detectEmbeddedOrPortalEnvironment(): boolean {
  if (typeof window === 'undefined') return false;

  // 1) CrazyGames SDK activo (entorno portal) o dominio/referrer de CrazyGames
  try {
    const cgEnv = window.CrazyGames?.SDK?.environment;
    if (cgEnv === 'crazygames') return true;
    const host = (window.location.hostname || '').toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    const combined = `${host} ${ref}`;
    if (
      combined.includes('crazygames.com') ||
      combined.includes('crazygames-gameframe.com') ||
      combined.includes('1001juegos.com')
    ) {
      return true;
    }
  } catch {
    return true;
  }

  // 2) Incrustado dentro de un iframe de portal (CrazyGames, Poki, etc.)
  try {
    if (window.self !== window.top) return true;
  } catch {
    // Cross-origin iframe lanza SecurityError al acceder a window.top
    return true;
  }

  return false;
}

export interface UsePWAInstallResult {
  /** Verdadero si el navegador entregó `beforeinstallprompt` listo para instalar con un toque */
  canNativePrompt: boolean;
  /** Verdadero si ya corre instalada como PWA standalone o app nativa */
  isInstalled: boolean;
  /** Verdadero cuando corre dentro de CrazyGames o embebido en iframe de portal */
  isEmbeddedOrPortal: boolean;
  /** Verdadero en iPhone / iPad (Safari requiere Compartir -> Agregar a inicio) */
  isIOS: boolean;
  /** Dispara el diálogo nativo de instalación si está disponible */
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export function usePWAInstall(): UsePWAInstallResult {
  const [hasPrompt, setHasPrompt] = useState<boolean>(() => deferredInstallPrompt !== null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [isEmbeddedOrPortal, setIsEmbeddedOrPortal] = useState<boolean>(() =>
    detectEmbeddedOrPortalEnvironment(),
  );
  const [isIOS] = useState<boolean>(() => detectIOSDevice());

  useEffect(() => {
    const sync = () => {
      setHasPrompt(deferredInstallPrompt !== null);
      if (detectStandaloneMode()) {
        setIsInstalled(true);
      }
      if (detectEmbeddedOrPortalEnvironment()) {
        setIsEmbeddedOrPortal(true);
      }
    };

    promptListeners.add(sync);

    // Revalidar brevemente tras la carga asíncrona del SDK de CrazyGames
    const sdkRecheckTimer = window.setTimeout(() => {
      if (detectEmbeddedOrPortalEnvironment()) {
        setIsEmbeddedOrPortal(true);
      }
    }, 1200);

    const onInstalled = () => {
      deferredInstallPrompt = null;
      setHasPrompt(false);
      setIsInstalled(true);
    };
    window.addEventListener('appinstalled', onInstalled);

    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMqChange);
    }

    return () => {
      window.clearTimeout(sdkRecheckTimer);
      promptListeners.delete(sync);
      window.removeEventListener('appinstalled', onInstalled);
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', onMqChange);
      }
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    const promptEvent = deferredInstallPrompt;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      deferredInstallPrompt = null;
      setHasPrompt(false);
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      return outcome;
    } catch {
      return 'unavailable';
    }
  }, []);

  return {
    canNativePrompt: hasPrompt && !isInstalled && !isEmbeddedOrPortal,
    isInstalled,
    isEmbeddedOrPortal,
    isIOS,
    triggerInstall,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

/**
 * @file platformBridge.ts
 * @description Capa unificada y desacoplada de integración de plataforma, anuncios y ciclo de vida
 * para portales web (CrazyGames SDK v3, Poki, AdSense H5) y empaquetado móvil (Google Play / Capacitor).
 *
 * Responsabilidades clave:
 * 1. Anuncios unificados (recompensados e intersticiales opcionales) con respaldo seguro que jamás
 *    congela ni bloquea el progreso cuando no hay SDK disponible.
 * 2. Ciclo de vida deduplicado (visibilitychange, blur/focus, pagehide/pageshow, beforeunload,
 *    eventos nativos pause/resume de Capacitor/Cordova y cambios de orientación/viewport) con un
 *    único registro global para evitar listeners duplicados y pérdida de estado.
 * 3. Notificaciones limpias de sesión (inicio de partida, carga, cambio de nivel/ciudad, pausa,
 *    reanudación y cierre de día) compatibles con CrazyGames SDK v3 y Google Play.
 */

import { Capacitor } from '@capacitor/core';
import { AdRewardType } from '../types/bakery';
import { AdManager } from './AdManager';
import {
  AdService,
  InterstitialAdResult,
  InterstitialPlacement,
  RewardedAdCompletionResult,
  ShowRewardedAdOptions,
} from './AdService';

export type PlatformRuntime = 'crazygames' | 'android_capacitor' | 'google_play_twa' | 'poki' | 'web';
export type PlatformChannel = 'crazygames' | 'google_play' | 'poki' | 'web';

export interface PlatformRuntimeSummary {
  runtime: PlatformRuntime;
  channel: PlatformChannel;
  labelEs: string;
  labelEn: string;
  adSourceLabelEs: string;
  adSourceLabelEn: string;
  isCrazyGames: boolean;
  isGooglePlay: boolean;
  isNativeAndroid: boolean;
  isAndroidTWA: boolean;
  isOffline: boolean;
}

export interface PlatformSessionContext {
  accountId?: string;
  cityCode: string;
  level: number;
  dayNumber: number;
}

export interface PlatformCityChangeEvent {
  fromCityCode: string;
  toCityCode: string;
  branchLevel: number;
  isRelocation: boolean;
}

export interface PlatformDayClosedEvent {
  dayNumber: number;
  cityCode: string;
  netProfit: number;
  level: number;
  justWatchedRewardedAd?: boolean;
}

export interface AppLifecycleSubscriber {
  onSuspend?: () => void;
  onResume?: () => void;
  onVisibilityHidden?: (hidden: boolean) => void;
  onBeforeUnload?: () => void;
  onViewportChange?: () => void;
}

export interface InterstitialOptions {
  /** Día actual (por defecto se omiten intersticiales en el Día 1 para un arranque fluido) */
  dayNumber?: number;
  /** Si el jugador acaba de ver un anuncio recompensado en esta misma pantalla, omitir intersticial */
  justWatchedRewardedAd?: boolean;
  /** Cooldown mínimo entre intersticiales en ms (default 120s) */
  minCooldownMs?: number;
}

interface CustomPlatformHook {
  onSessionEvent?: (eventName: string, payload: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    __MIGA_PLATFORM_HOOK__?: CustomPlatformHook;
  }
}

class PlatformBridgeController {
  private initialized = false;
  private listenersAttached = false;
  private orientationSettleTimer: number | null = null;
  private subscribers = new Set<AppLifecycleSubscriber>();

  private suspended = false;
  private gameplayActive = false;
  private lastUnloadFlushAt = 0;
  private lastNotifiedSessionKey: string | null = null;
  private lastNotifiedCityCode: string | null = null;
  private lastNotifiedCityLevel = new Map<string, number>();

  private isAndroidTWAOrBridge(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const ref = (typeof document !== 'undefined' ? document.referrer : '').toLowerCase();
      if (ref.startsWith('android-app://')) return true;
      const winAny = window as unknown as Record<string, unknown>;
      if (Boolean(winAny.AndroidBridge || winAny.PlayGames || winAny.GooglePlayBilling)) {
        return true;
      }
      const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '').toLowerCase();
      const isAndroidUa = ua.includes('android');
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)').matches === true ||
        window.matchMedia?.('(display-mode: fullscreen)').matches === true;
      if (isAndroidUa && (isStandalone || ua.includes('; wv)'))) {
        return true;
      }
    } catch {
      // Ignorar errores de inspección de entorno
    }
    return false;
  }

  /**
   * Detecta la plataforma de ejecución actual de manera automática y segura.
   */
  public getRuntime(): PlatformRuntime {
    try {
      if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
        return 'android_capacitor';
      }
    } catch {
      // Ignorar fuera de Capacitor
    }
    if (AdManager.isCrazyGamesPortal()) {
      return 'crazygames';
    }
    if (typeof window !== 'undefined' && Boolean(window.PokiSDK)) {
      return 'poki';
    }
    if (this.isAndroidTWAOrBridge()) {
      return 'google_play_twa';
    }
    return 'web';
  }

  public getPlatformSummary(): PlatformRuntimeSummary {
    const runtime = this.getRuntime();
    const isOffline = typeof navigator !== 'undefined' ? !navigator.onLine : false;
    const isNativeAndroid = runtime === 'android_capacitor';
    const isAndroidTWA = runtime === 'google_play_twa';
    const isCrazyGames = runtime === 'crazygames';
    const isGooglePlay = isNativeAndroid || isAndroidTWA;
    const channel: PlatformChannel = isCrazyGames
      ? 'crazygames'
      : isGooglePlay
        ? 'google_play'
        : runtime === 'poki'
          ? 'poki'
          : 'web';

    const labelEs =
      channel === 'crazygames'
        ? 'CrazyGames Web'
        : channel === 'google_play'
          ? isNativeAndroid
            ? 'Google Play (Android)'
            : 'Google Play (Android Web)'
          : channel === 'poki'
            ? 'Poki Web'
            : 'Navegador Web';

    const labelEn =
      channel === 'crazygames'
        ? 'CrazyGames Web'
        : channel === 'google_play'
          ? isNativeAndroid
            ? 'Google Play (Android)'
            : 'Google Play (Android Web)'
          : channel === 'poki'
            ? 'Poki Web'
            : 'Web Browser';

    const adSourceLabelEs = isOffline
      ? 'Sin conexión (anuncios en pausa)'
      : isNativeAndroid
        ? 'AdMob Android'
        : isCrazyGames
          ? 'CrazyGames SDK v3'
          : channel === 'poki'
            ? 'Poki SDK'
            : AdManager.isLiveAdSenseConfigured()
              ? 'AdSense H5'
              : 'Vista previa Web';

    const adSourceLabelEn = isOffline
      ? 'Offline (ads paused)'
      : isNativeAndroid
        ? 'Android AdMob'
        : isCrazyGames
          ? 'CrazyGames SDK v3'
          : channel === 'poki'
            ? 'Poki SDK'
            : AdManager.isLiveAdSenseConfigured()
              ? 'AdSense H5'
              : 'Web Preview';

    return {
      runtime,
      channel,
      labelEs,
      labelEn,
      adSourceLabelEs,
      adSourceLabelEn,
      isCrazyGames,
      isGooglePlay,
      isNativeAndroid,
      isAndroidTWA,
      isOffline,
    };
  }

  public isMobileTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (Capacitor.isNativePlatform()) return true;
    } catch {
      // Ignorar
    }
    return (
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.matchMedia?.('(pointer: coarse)').matches === true
    );
  }

  /**
   * Inicializa la capa de plataforma y los SDKs de anuncios (idempotente).
   */
  public initialize(adLifecycleHooks?: { onBeforeAd?: () => void; onAfterAd?: () => void }): void {
    if (adLifecycleHooks) {
      AdManager.setLifecycleHooks(adLifecycleHooks);
    }
    if (this.initialized) return;
    this.initialized = true;

    AdManager.init();
    void AdService.initialize().then(() => {
      AdService.preloadRewardedAd('double_revenue');
      AdService.preloadInterstitialAd();
    });
  }

  /**
   * Limpia hooks de anuncios registrados por el componente raíz al desmontar.
   */
  public clearAdLifecycleHooks(): void {
    AdManager.setLifecycleHooks({});
  }

  /**
   * Emite un evento estructurado hacia un hook externo opcional (analítica/wrapper nativo)
   * sin contaminar consola ni afectar el rendimiento.
   */
  private emitPortalEvent(eventName: string, payload: Record<string, unknown>): void {
    if (typeof window === 'undefined') return;
    try {
      window.__MIGA_PLATFORM_HOOK__?.onSessionEvent?.(eventName, {
        runtime: this.getRuntime(),
        ts: Date.now(),
        ...payload,
      });
    } catch {
      // Nunca permitir que un hook externo interrumpa el juego
    }
  }

  // ==========================================================================
  // 1. Ciclo de vida global deduplicado (sin listeners duplicados)
  // ==========================================================================

  private handleSuspend = (): void => {
    if (this.suspended) return;
    this.suspended = true;
    this.notifyGameplayState(false);
    this.emitPortalEvent('app_suspend', {});
    this.subscribers.forEach((sub) => {
      try {
        sub.onSuspend?.();
      } catch {
        // Aislar errores por suscriptor
      }
    });
  };

  private handleResume = (): void => {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.suspended) return;
    this.suspended = false;
    this.emitPortalEvent('app_resume', {});
    this.subscribers.forEach((sub) => {
      try {
        sub.onResume?.();
      } catch {
        // Aislar errores por suscriptor
      }
    });
  };

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    const isHidden = document.hidden || document.visibilityState === 'hidden';
    this.subscribers.forEach((sub) => {
      try {
        sub.onVisibilityHidden?.(isHidden);
      } catch {
        // Aislar errores por suscriptor
      }
    });
    if (isHidden) {
      this.handleSuspend();
    } else {
      this.handleResume();
    }
  };

  private flushUnloadOnce = (): void => {
    const now = Date.now();
    // Evita doble guardado consecutivo cuando el navegador dispara beforeunload + pagehide juntos
    if (now - this.lastUnloadFlushAt < 600) return;
    this.lastUnloadFlushAt = now;
    this.subscribers.forEach((sub) => {
      try {
        sub.onBeforeUnload?.();
      } catch {
        // Aislar errores
      }
    });
  };

  private handlePageHide = (): void => {
    this.subscribers.forEach((sub) => {
      try {
        sub.onVisibilityHidden?.(true);
      } catch {
        // Aislar errores
      }
    });
    this.handleSuspend();
    AdService.resetTransientOnUnload();
    this.flushUnloadOnce();
  };

  private handlePageShow = (e: PageTransitionEvent): void => {
    if (e.persisted || (typeof document !== 'undefined' && !document.hidden)) {
      if (e.persisted) {
        // Restauración limpia desde bfcache (recarga/vuelta rápida en móvil o Safari)
        AdService.resetTransientOnUnload();
        this.notifyViewportChange();
      }
      this.subscribers.forEach((sub) => {
        try {
          sub.onVisibilityHidden?.(false);
        } catch {
          // Aislar errores
        }
      });
      this.handleResume();
    }
  };

  private handleBeforeUnload = (): void => {
    this.notifyGameplayState(false);
    AdService.resetTransientOnUnload();
    this.flushUnloadOnce();
  };

  private handleUserReturn = (): void => {
    if (typeof document !== 'undefined' && !document.hidden && this.suspended) {
      this.handleResume();
    }
  };

  private notifyViewportChange = (): void => {
    this.subscribers.forEach((sub) => {
      try {
        sub.onViewportChange?.();
      } catch {
        // Aislar errores
      }
    });
  };

  private handleOrientationChange = (): void => {
    this.notifyViewportChange();
    if (typeof window === 'undefined') return;
    if (this.orientationSettleTimer !== null) {
      window.clearTimeout(this.orientationSettleTimer);
    }
    // En móviles WebView / Safari, las dimensiones finales tras girar pantalla se estabilizan tras ~150ms
    this.orientationSettleTimer = window.setTimeout(() => {
      this.orientationSettleTimer = null;
      this.notifyViewportChange();
    }, 150);
  };

  private handleNetworkOnline = (): void => {
    this.emitPortalEvent('network_online', {});
    AdService.preloadRewardedAd('double_revenue');
    AdService.preloadInterstitialAd();
    this.notifyViewportChange();
  };

  private attachGlobalListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersAttached = true;

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    // Page Lifecycle API (Chrome Android / TWA / WebView) y eventos nativos Capacitor/Cordova
    document.addEventListener('freeze', this.handleSuspend);
    document.addEventListener('pause', this.handleSuspend);
    document.addEventListener('resume', this.handleResume);

    window.addEventListener('blur', this.handleSuspend);
    window.addEventListener('focus', this.handleResume);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('pageshow', this.handlePageShow);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('online', this.handleNetworkOnline);
    window.addEventListener('pointerdown', this.handleUserReturn, { passive: true });
    window.addEventListener('keydown', this.handleUserReturn);
    window.addEventListener('resize', this.notifyViewportChange);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.notifyViewportChange);
  }

  private detachGlobalListeners(): void {
    if (!this.listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersAttached = false;

    if (this.orientationSettleTimer !== null) {
      window.clearTimeout(this.orientationSettleTimer);
      this.orientationSettleTimer = null;
    }

    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('freeze', this.handleSuspend);
    document.removeEventListener('pause', this.handleSuspend);
    document.removeEventListener('resume', this.handleResume);

    window.removeEventListener('blur', this.handleSuspend);
    window.removeEventListener('focus', this.handleResume);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('pageshow', this.handlePageShow);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('online', this.handleNetworkOnline);
    window.removeEventListener('pointerdown', this.handleUserReturn);
    window.removeEventListener('keydown', this.handleUserReturn);
    window.removeEventListener('resize', this.notifyViewportChange);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.notifyViewportChange);
  }

  /**
   * Suscribe un consumidor al ciclo de vida global deduplicado.
   * Devuelve una función de limpieza idempotente.
   */
  public subscribeAppLifecycle(subscriber: AppLifecycleSubscriber): () => void {
    this.subscribers.add(subscriber);
    this.attachGlobalListeners();

    return () => {
      this.subscribers.delete(subscriber);
      if (this.subscribers.size === 0) {
        this.detachGlobalListeners();
      }
    };
  }

  // ==========================================================================
  // 2. Eventos de ciclo de juego y sesión (CrazyGames / Google Play)
  // ==========================================================================

  public notifyLoadingStart(): void {
    AdManager.loadingStart();
    this.emitPortalEvent('loading_start', {});
  }

  public notifyLoadingStop(): void {
    AdManager.loadingStop();
    this.emitPortalEvent('loading_stop', {});
  }

  public notifySessionStart(ctx: PlatformSessionContext): void {
    const key = `${ctx.accountId ?? 'guest'}:${ctx.cityCode}:${ctx.dayNumber}`;
    if (this.lastNotifiedSessionKey === key) return;
    this.lastNotifiedSessionKey = key;
    this.lastNotifiedCityCode = ctx.cityCode;
    this.lastNotifiedCityLevel.set(ctx.cityCode, ctx.level);
    this.emitPortalEvent('session_start', {
      cityCode: ctx.cityCode,
      level: ctx.level,
      dayNumber: ctx.dayNumber,
    });
  }

  public notifyGameplayState(active: boolean): void {
    const next = active && !this.suspended;
    if (this.gameplayActive === next) return;
    this.gameplayActive = next;
    if (next) {
      AdManager.gameplayStart();
      this.emitPortalEvent('gameplay_start', {});
    } else {
      AdManager.gameplayStop();
      this.emitPortalEvent('gameplay_stop', {});
    }
  }

  public notifyLevelProgress(cityCode: string, level: number): void {
    const prevLevel = this.lastNotifiedCityLevel.get(cityCode);
    this.lastNotifiedCityLevel.set(cityCode, level);
    if (prevLevel !== undefined && level > prevLevel) {
      AdManager.happytime();
      this.emitPortalEvent('level_up', { cityCode, level, prevLevel });
    }
  }

  public notifyCityChanged(evt: PlatformCityChangeEvent): void {
    if (this.lastNotifiedCityCode === evt.toCityCode && !evt.isRelocation) return;
    this.lastNotifiedCityCode = evt.toCityCode;
    // Registrar el nivel independiente de la ciudad destino sin disparar un falso level_up
    this.lastNotifiedCityLevel.set(evt.toCityCode, evt.branchLevel);
    if (evt.isRelocation) {
      AdManager.happytime();
    }
    this.emitPortalEvent('city_change', {
      fromCityCode: evt.fromCityCode,
      toCityCode: evt.toCityCode,
      branchLevel: evt.branchLevel,
      isRelocation: evt.isRelocation,
    });
  }

  public notifyDayClosed(evt: PlatformDayClosedEvent): void {
    this.emitPortalEvent('day_closed', {
      dayNumber: evt.dayNumber,
      cityCode: evt.cityCode,
      netProfit: evt.netProfit,
      level: evt.level,
    });
  }

  // ==========================================================================
  // 3. Fachada unificada de anuncios (recompensados + intersticiales seguros)
  // ==========================================================================

  public showRewardedAd(
    rewardType: AdRewardType,
    onRewardGranted: (result: RewardedAdCompletionResult) => void,
    options?: ShowRewardedAdOptions,
  ): boolean {
    this.emitPortalEvent('ad_rewarded_request', { rewardType });
    return AdService.showRewardedAd(
      rewardType,
      (result) => {
        this.emitPortalEvent('ad_rewarded_complete', {
          rewardType,
          source: result.source,
          ticketsGranted: result.ticketsGranted,
        });
        onRewardGranted(result);
      },
      {
        onDismissed: () => {
          this.emitPortalEvent('ad_rewarded_dismissed', { rewardType });
          options?.onDismissed?.();
        },
        onFailed: (reason) => {
          this.emitPortalEvent('ad_rewarded_failed', { rewardType, reason });
          options?.onFailed?.(reason);
        },
      },
    );
  }

  /**
   * Solicita un anuncio intersticial opcional en transiciones naturales (ej. al cerrar el día).
   * - Nunca se muestra en el Día 1 ni si el jugador ya vio un anuncio recompensado en esa pantalla.
   * - Cuando no hay SDK cargado, resuelve de inmediato sin bloquear ni congelar el progreso.
   */
  public async showInterstitial(
    placement: InterstitialPlacement,
    options?: InterstitialOptions,
  ): Promise<InterstitialAdResult> {
    if (options?.dayNumber !== undefined && options.dayNumber <= 1) {
      return { shown: false, source: 'none', reason: 'first_day_protected' };
    }
    if (options?.justWatchedRewardedAd) {
      return { shown: false, source: 'none', reason: 'already_watched_rewarded' };
    }
    this.emitPortalEvent('ad_interstitial_request', { placement });
    const res = await AdService.showInterstitialAd(placement, {
      minCooldownMs: options?.minCooldownMs,
    });
    this.emitPortalEvent('ad_interstitial_result', {
      placement,
      shown: res.shown,
      source: res.source,
      reason: res.reason ?? null,
    });
    return res;
  }
}

export const platformBridge = new PlatformBridgeController();

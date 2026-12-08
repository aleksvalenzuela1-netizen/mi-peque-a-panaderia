/**
 * @file AdService.ts
 * @description Servicio centralizado para los anuncios recompensados de Mi Pequeña Panadería
 * (duplicar ganancias 2×, ganancias offline ×2 y Tickets gratis).
 *
 * - En plataforma nativa Android (Capacitor + @capacitor-community/admob), inicializa y ejecuta
 *   el SDK oficial de Google AdMob y dispara onRewardGranted() únicamente cuando el usuario
 *   completa el anuncio recompensado.
 * - En navegador web o vista previa, utiliza el modal simulado (AdRewardModal) manteniendo el
 *   mismo flujo de validación, reparto del 50% y bono de referidos (+10%).
 * - Blinda contra doble toque, solicitudes concurrentes y recompensas duplicadas.
 */

import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { AdRewardType } from '../types/bakery';
import { AdManager, WebAdLiveSource } from './AdManager';
import {
  getNetAdTicketsRange,
  REWARD_ECONOMY_CONFIG,
  rollNetAdTicketsReward,
} from './referralService';

// ============================================================================
// Configuración de Google AdMob (Android) — Mi Pequeña Panadería
// ============================================================================

/** IDs oficiales de prueba de Google AdMob (Android) */
export const ADMOB_TEST_IDS = {
  ANDROID_APP_ID: 'ca-app-pub-3940256099942544~3347511713',
  REWARDED_AD_UNIT_ID: 'ca-app-pub-3940256099942544/5224354917',
  INTERSTITIAL_AD_UNIT_ID: 'ca-app-pub-3940256099942544/1033173712',
} as const;

/** IDs reales de producción de Google AdMob (Android) */
export const ADMOB_PROD_IDS = {
  ANDROID_APP_ID: 'ca-app-pub-6355988050308103~1498970725',
  REWARDED_AD_UNIT_ID: 'ca-app-pub-6355988050308103/1878244671',
  INTERSTITIAL_AD_UNIT_ID: '',
} as const;

/**
 * Interruptor de modo de prueba:
 * - Mientras sea `true`, se usan automáticamente los IDs oficiales de prueba de Google.
 * - Para compilar la versión final de Android con tus IDs reales, define
 *   `VITE_ADMOB_USE_PROD_IDS=true` en el entorno de compilación (o cambia
 *   `DEFAULT_ADMOB_IS_TESTING` a `false`).
 * - Recuerda también reflejar `ADMOB_PROD_IDS.ANDROID_APP_ID` en
 *   `android/app/src/main/AndroidManifest.xml` (`com.google.android.gms.ads.APPLICATION_ID`)
 *   al generar el APK/AAB de producción.
 */
const DEFAULT_ADMOB_IS_TESTING = true;

const envObj = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
const rawUseProdFlag = String(envObj?.VITE_ADMOB_USE_PROD_IDS ?? '')
  .trim()
  .toLowerCase();
const ENV_USE_PROD_IDS =
  rawUseProdFlag === 'true' ? true : rawUseProdFlag === 'false' ? false : null;

export const ADMOB_IS_TESTING: boolean =
  ENV_USE_PROD_IDS !== null ? !ENV_USE_PROD_IDS : DEFAULT_ADMOB_IS_TESTING;

export const ADMOB_APP_ID: string = ADMOB_IS_TESTING
  ? ADMOB_TEST_IDS.ANDROID_APP_ID
  : envObj?.VITE_ADMOB_ANDROID_APP_ID?.trim() || ADMOB_PROD_IDS.ANDROID_APP_ID;

export const REWARDED_AD_UNIT_ID: string = ADMOB_IS_TESTING
  ? ADMOB_TEST_IDS.REWARDED_AD_UNIT_ID
  : envObj?.VITE_ADMOB_REWARDED_AD_UNIT_ID?.trim() || ADMOB_PROD_IDS.REWARDED_AD_UNIT_ID;

export const INTERSTITIAL_AD_UNIT_ID: string = ADMOB_IS_TESTING
  ? ADMOB_TEST_IDS.INTERSTITIAL_AD_UNIT_ID
  : envObj?.VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID?.trim() || ADMOB_PROD_IDS.INTERSTITIAL_AD_UNIT_ID;

/** Factor de reparto sobre la ganancia base estimada (50% = 0.5) */
export const AD_REWARD_SHARE_FACTOR = REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR;

/** Bono porcentual de Tickets para la cuenta invitadora (10% = 0.1) */
export const AD_REFERRAL_BONUS_RATE = REWARD_ECONOMY_CONFIG.REFERRAL_INVITEE_TICKET_RATE;

/** Tiempo mínimo entre anuncios consecutivos para evitar toques dobles rápidos (ms) */
const AD_COOLDOWN_MS = 450;

export interface ActiveAdMobConfig {
  isTesting: boolean;
  appId: string;
  rewardedAdUnitId: string;
  platform: string;
  isNativeAndroid: boolean;
  rewardShareFactor: number;
  referralBonusRate: number;
  netTicketsRange: { min: number; max: number };
}

export interface AdPlacementConfig {
  id: AdRewardType;
  adUnitId: string;
  title: string;
  sponsorName: string;
  sponsorTagline: string;
  rewardSummary: string;
  durationSeconds: number;
}

const ticketRange = getNetAdTicketsRange();
const SIMULATED_AD_DURATION_SECONDS = AdManager.getSimulatedDurationSeconds();

export const AD_PLACEMENTS: Record<AdRewardType, AdPlacementConfig> = {
  double_revenue: {
    id: 'double_revenue',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Duplicar Ganancias (2× $)',
    sponsorName: 'Molinos del Valle Dorado',
    sponsorTagline: 'Harina artesanal molida en piedra para panaderías exigentes.',
    rewardSummary: `2× ganancias por ventas (2 min) + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  free_tickets: {
    id: 'free_tickets',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Tickets Gratis',
    sponsorName: 'Hornos Imperiales Sol',
    sponsorTagline: 'Calor envolvente y cocción uniforme para tu negocio.',
    rewardSummary: `+${ticketRange.min} a +${ticketRange.max} Tickets al instante (10,000 = $1.50 USD)`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  offline_double: {
    id: 'offline_double',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Duplicar Ganancias Offline (×2)',
    sponsorName: 'Café & Granos del Sur',
    sponsorTagline: 'El mejor acompañante para el pan recién salido del horno.',
    rewardSummary: `Duplica (×2) ganancias offline + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  session_mission_double: {
    id: 'session_mission_double',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Duplicar Recompensa de Misión (×2)',
    sponsorName: 'Escuela Maestra de Panadería',
    sponsorTagline: 'Premiamos tu agilidad y buen ritmo en cada jornada.',
    rewardSummary: `Duplica (×2) la recompensa de tu misión + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  bonus_flour: {
    id: 'bonus_flour',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Harina Artesanal Gratis (+20 kg)',
    sponsorName: 'Molinos del Valle Dorado',
    sponsorTagline: 'Saco extra de harina fina para que nunca se detengan tus hornos.',
    rewardSummary: `+20 kg de harina al instante + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  duel_retry: {
    id: 'duel_retry',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Revancha Rápida de Duelo',
    sponsorName: 'Copa Maestra Panadera',
    sponsorTagline: 'Vuelve al duelo culinario con energía renovada y tickets extra.',
    rewardSummary: `Reintento inmediato del duelo + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  end_of_day_double: {
    id: 'end_of_day_double',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Duplicar Ganancia del Día (×2)',
    sponsorName: 'Caja Dorada Artesanal',
    sponsorTagline: 'Duplica el cierre de caja de tu jornada en un instante.',
    rewardSummary: `×2 ganancia neta del día + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
  rush_speed_boost: {
    id: 'rush_speed_boost',
    adUnitId: REWARDED_AD_UNIT_ID,
    title: 'Impulso Turbo y Clientes ×2',
    sponsorName: 'Aroma de Barrio Express',
    sponsorTagline: 'Hornos al doble de velocidad y oleada de clientes felices.',
    rewardSummary: `Hornos 2× + Oleada de clientes (90s) + ${ticketRange.min} a ${ticketRange.max} Tickets`,
    durationSeconds: SIMULATED_AD_DURATION_SECONDS,
  },
};

export interface WebAdRequest {
  sessionId: number;
  rewardType: AdRewardType;
}

export type RewardedAdSource = 'native_admob' | WebAdLiveSource;

export interface RewardedAdCompletionResult {
  sessionId: number;
  eventId: string;
  rewardType: AdRewardType;
  /** Tickets netos otorgados aplicando el reparto del 50% sobre la ganancia base */
  ticketsGranted: number;
  /** Factor de reparto aplicado (0.5 = 50%) */
  rewardShareFactor: number;
  /** Tasa de bono para la cuenta invitadora si el usuario fue referido (0.10 = 10%) */
  referralBonusRate: number;
  /** Origen del anuncio completado */
  source: RewardedAdSource;
}

export type InterstitialPlacement = 'day_close' | 'city_travel';

export interface InterstitialAdResult {
  shown: boolean;
  source: RewardedAdSource | 'none';
  reason?: string;
}

export interface ShowRewardedAdOptions {
  onDismissed?: () => void;
  onFailed?: (reason: string) => void;
}

export interface AdServiceStateSnapshot {
  isBusy: boolean;
  isNativeAdActive: boolean;
  webAdRequest: WebAdRequest | null;
}

type StateListener = (state: AdServiceStateSnapshot) => void;

interface ActiveAdSession {
  id: number;
  rewardType: AdRewardType;
  settled: boolean;
  grantOnce: (source: RewardedAdSource) => void;
  onDismissed?: () => void;
  onFailed?: (reason: string) => void;
}

function getRuntimePlatform(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

function isCapacitorNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

function canUseNativeCommunityAdMob(): boolean {
  try {
    if (!Capacitor.isNativePlatform()) return false;
    if (Capacitor.getPlatform() !== 'android') return false;
    return Capacitor.isPluginAvailable('AdMob');
  } catch {
    return false;
  }
}

export function getActiveAdMobConfig(): ActiveAdMobConfig {
  return {
    isTesting: ADMOB_IS_TESTING,
    appId: ADMOB_APP_ID,
    rewardedAdUnitId: REWARDED_AD_UNIT_ID,
    platform: getRuntimePlatform(),
    isNativeAndroid: isCapacitorNativeAndroid(),
    rewardShareFactor: AD_REWARD_SHARE_FACTOR,
    referralBonusRate: AD_REFERRAL_BONUS_RATE,
    netTicketsRange: getNetAdTicketsRange(),
  };
}

class RewardedAdService {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private preparedAdUnitId: string | null = null;
  private preparedInterstitialUnitId: string | null = null;
  private interstitialBusy = false;
  private lastInterstitialAt = 0;
  private sessionSeq = 1;
  private activeSession: ActiveAdSession | null = null;
  private isNativeAdActive = false;
  private webAdRequest: WebAdRequest | null = null;
  private lastFinishedAt = 0;
  private listeners = new Set<StateListener>();

  public getConfig(): ActiveAdMobConfig {
    return getActiveAdMobConfig();
  }

  public getState(): AdServiceStateSnapshot {
    return {
      isBusy: this.activeSession !== null,
      isNativeAdActive: this.isNativeAdActive,
      webAdRequest: this.webAdRequest,
    };
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(): void {
    const snap = this.getState();
    this.listeners.forEach((listener) => listener(snap));
  }

  public isBusy(): boolean {
    return this.activeSession !== null || this.interstitialBusy;
  }

  public getLastRewardedFinishedAt(): number {
    return Math.max(this.lastFinishedAt, AdManager.getLastAdFinishedAt());
  }

  public isNativeAdMobAvailable(): boolean {
    return canUseNativeCommunityAdMob();
  }

  private withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    errorCode: string,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timerId = window.setTimeout(() => {
        reject(new Error(errorCode));
      }, timeoutMs);
      promise.then(
        (value) => {
          window.clearTimeout(timerId);
          resolve(value);
        },
        (err) => {
          window.clearTimeout(timerId);
          reject(err);
        },
      );
    });
  }

  /**
   * Inicializa @capacitor-community/admob en plataforma nativa Android.
   * En navegador web es una operación segura sin efectos secundarios.
   */
  public async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    if (!canUseNativeCommunityAdMob()) {
      AdManager.init();
      this.initialized = true;
      return;
    }

    this.initPromise = (async () => {
      try {
        await this.withTimeout(
          AdMob.initialize({
            initializeForTesting: ADMOB_IS_TESTING,
          }),
          12_000,
          'admob_init_timeout',
        );
        this.initialized = true;
      } catch {
        // Si falla la inicialización o expira por red lenta, se volverá a intentar al mostrar el anuncio
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /**
   * Precarga la unidad de anuncio recompensado en Android nativo para reducir latencia.
   */
  public preloadRewardedAd(rewardType: AdRewardType): void {
    if (!canUseNativeCommunityAdMob()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const adUnitId = AD_PLACEMENTS[rewardType]?.adUnitId || REWARDED_AD_UNIT_ID;
    void this.initialize().then(async () => {
      try {
        await this.withTimeout(
          AdMob.prepareRewardVideoAd({
            adId: adUnitId,
            isTesting: ADMOB_IS_TESTING,
          }),
          16_000,
          'admob_preload_timeout',
        );
        this.preparedAdUnitId = adUnitId;
      } catch {
        this.preparedAdUnitId = null;
      }
    });
  }

  /**
   * Precarga el anuncio intersticial en Android nativo si existe un ID configurado.
   */
  public preloadInterstitialAd(): void {
    if (!canUseNativeCommunityAdMob() || !INTERSTITIAL_AD_UNIT_ID) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const adUnitId = INTERSTITIAL_AD_UNIT_ID;
    void this.initialize().then(async () => {
      try {
        await this.withTimeout(
          AdMob.prepareInterstitial({
            adId: adUnitId,
            isTesting: ADMOB_IS_TESTING,
          }),
          14_000,
          'admob_interstitial_preload_timeout',
        );
        this.preparedInterstitialUnitId = adUnitId;
      } catch {
        this.preparedInterstitialUnitId = null;
      }
    });
  }

  /**
   * Solicita un anuncio intersticial opcional y seguro (nunca congela ni bloquea el juego).
   * Respeta un cooldown mínimo entre intersticiales y tras anuncios recompensados recientes.
   */
  public async showInterstitialAd(
    placement: InterstitialPlacement = 'day_close',
    options?: { minCooldownMs?: number; skipIfRecentRewardedMs?: number },
  ): Promise<InterstitialAdResult> {
    const now = Date.now();
    const minCooldownMs = options?.minCooldownMs ?? 120_000;
    const skipIfRecentRewardedMs = options?.skipIfRecentRewardedMs ?? 75_000;

    if (this.isBusy() || AdManager.isAdPlaying()) {
      return { shown: false, source: 'none', reason: 'ad_busy' };
    }
    if (now - this.lastInterstitialAt < minCooldownMs) {
      return { shown: false, source: 'none', reason: 'interstitial_cooldown' };
    }
    if (now - this.getLastRewardedFinishedAt() < skipIfRecentRewardedMs) {
      return { shown: false, source: 'none', reason: 'recent_rewarded_ad' };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { shown: false, source: 'none', reason: 'offline' };
    }

    // 1) Android nativo (Google Play / Capacitor AdMob)
    if (canUseNativeCommunityAdMob()) {
      if (!INTERSTITIAL_AD_UNIT_ID) {
        return { shown: false, source: 'none', reason: 'no_interstitial_unit_id' };
      }
      this.interstitialBusy = true;
      this.isNativeAdActive = true;
      AdManager.beginAdPresentation();
      this.emitState();

      const listenerHandles: PluginListenerHandle[] = [];
      let shown = false;
      let reason: string | undefined;

      try {
        await this.initialize();
        const failedLoadHandle = await AdMob.addListener(
          InterstitialAdPluginEvents.FailedToLoad,
          () => {
            reason = 'native_interstitial_failed_to_load';
          },
        );
        listenerHandles.push(failedLoadHandle);

        const failedShowHandle = await AdMob.addListener(
          InterstitialAdPluginEvents.FailedToShow,
          () => {
            reason = 'native_interstitial_failed_to_show';
          },
        );
        listenerHandles.push(failedShowHandle);

        if (this.preparedInterstitialUnitId !== INTERSTITIAL_AD_UNIT_ID) {
          await this.withTimeout(
            AdMob.prepareInterstitial({
              adId: INTERSTITIAL_AD_UNIT_ID,
              isTesting: ADMOB_IS_TESTING,
            }),
            10_000,
            'native_interstitial_prepare_timeout',
          );
          this.preparedInterstitialUnitId = INTERSTITIAL_AD_UNIT_ID;
        }

        await this.withTimeout(
          AdMob.showInterstitial(),
          45_000,
          'native_interstitial_show_timeout',
        );
        this.preparedInterstitialUnitId = null;
        shown = true;
        this.lastInterstitialAt = Date.now();
      } catch (err) {
        this.preparedInterstitialUnitId = null;
        reason = err instanceof Error ? err.message : 'native_interstitial_error';
      } finally {
        for (const handle of listenerHandles) {
          try {
            await handle.remove();
          } catch {
            // Ignorar errores al limpiar listeners
          }
        }
        this.interstitialBusy = false;
        this.isNativeAdActive = false;
        this.lastFinishedAt = Date.now();
        AdManager.endAdPresentation();
        this.emitState();
        this.preloadInterstitialAd();
      }

      return { shown, source: shown ? 'native_admob' : 'none', reason };
    }

    // 2) Web / CrazyGames / Poki / AdSense H5 (si no hay SDK cargado, resuelve al instante)
    this.interstitialBusy = true;
    this.emitState();
    try {
      const res = await AdManager.showInterstitialAd(placement);
      if (res.shown) {
        this.lastInterstitialAt = Date.now();
      }
      return res;
    } catch {
      return { shown: false, source: 'none', reason: 'web_interstitial_exception' };
    } finally {
      this.interstitialBusy = false;
      this.emitState();
    }
  }

  /**
   * Libera cualquier bloqueo de anuncio transitorio durante recarga rápida o cambio de página (bfcache).
   */
  public resetTransientOnUnload(): void {
    this.interstitialBusy = false;
    this.isNativeAdActive = false;
    if (this.activeSession) {
      this.activeSession.settled = true;
      this.activeSession = null;
    }
    this.webAdRequest = null;
    AdManager.resetTransientState();
    this.emitState();
  }

  /**
   * Punto de entrada único para todos los anuncios recompensados del juego.
   * - Evita doble toque y cobros duplicados mediante bloqueo de sesión + grantOnce + cooldown.
   * - En Android nativo usa @capacitor-community/admob con el ID de unidad configurado
   *   (pruebas o producción según ADMOB_IS_TESTING) y solo premia cuando se completa el anuncio.
   * - En navegador web muestra el modal simulado (AdRewardModal).
   * - Aplica estrictamente el reparto del 50% sobre la ganancia base estimada para otorgar
   *   únicamente los Tickets configurados (3 a 5 Tickets).
   */
  public showRewardedAd(
    rewardType: AdRewardType,
    onRewardGranted: (result: RewardedAdCompletionResult) => void,
    options?: ShowRewardedAdOptions,
  ): boolean {
    const now = Date.now();
    if (
      this.isBusy() ||
      AdManager.isAdPlaying() ||
      now - this.lastFinishedAt < AD_COOLDOWN_MS
    ) {
      return false;
    }

    const sessionId = this.sessionSeq++;
    const session: ActiveAdSession = {
      id: sessionId,
      rewardType,
      settled: false,
      grantOnce: (source) => {
        if (session.settled) return;
        session.settled = true;

        // Aplica el reparto del 50% (REWARD_ECONOMY_CONFIG.PLAYER_REWARD_SHARE_FACTOR = 0.5)
        // sobre la ganancia base estimada, ignorando montos arbitrarios del SDK externo.
        const ticketsGranted = rollNetAdTicketsReward();
        const eventId = `ad_${source}_${sessionId}_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 7)}`;

        onRewardGranted({
          sessionId,
          eventId,
          rewardType,
          ticketsGranted,
          rewardShareFactor: AD_REWARD_SHARE_FACTOR,
          referralBonusRate: AD_REFERRAL_BONUS_RATE,
          source,
        });
      },
      onDismissed: options?.onDismissed,
      onFailed: options?.onFailed,
    };

    this.activeSession = session;

    if (canUseNativeCommunityAdMob()) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        session.settled = true;
        this.activeSession = null;
        this.isNativeAdActive = false;
        this.emitState();
        options?.onFailed?.('offline');
        return true;
      }
      this.isNativeAdActive = true;
      this.webAdRequest = null;
      AdManager.beginAdPresentation();
      this.emitState();
      void this.runNativeAndroidRewardedAd(session);
    } else {
      this.isNativeAdActive = false;
      this.webAdRequest = null;
      this.emitState();

      AdManager.showRewardedAd(
        (liveSource) => {
          if (this.activeSession?.id !== sessionId) return;
          try {
            session.grantOnce(liveSource);
          } finally {
            this.releaseSession(sessionId);
          }
        },
        {
          placementName: rewardType,
          onDismissed: () => {
            if (this.activeSession?.id !== sessionId) return;
            session.settled = true;
            const onDismissed = session.onDismissed;
            this.releaseSession(sessionId);
            onDismissed?.();
          },
          onFailed: (reason) => {
            if (this.activeSession?.id !== sessionId) return;
            session.settled = true;
            const onFailed = session.onFailed;
            this.releaseSession(sessionId);
            onFailed?.(reason);
          },
          onFallbackToSimulatedModal: () => {
            if (this.activeSession?.id !== sessionId) return;
            this.webAdRequest = { sessionId, rewardType };
            this.emitState();
          },
        },
      );
    }

    return true;
  }

  /**
   * Llamado por AdRewardModal en navegador web cuando el usuario completa el conteo y reclama.
   */
  public completeWebAd(sessionId: number): void {
    const session = this.activeSession;
    if (!session || session.id !== sessionId) return;

    try {
      session.grantOnce('web_simulated');
    } finally {
      this.releaseSession(sessionId);
    }
  }

  /**
   * Llamado por AdRewardModal (o tecla Escape) si se cierra antes de completar.
   * Nunca otorga recompensa.
   */
  public dismissWebAd(sessionId: number): void {
    const session = this.activeSession;
    if (!session || session.id !== sessionId) return;

    session.settled = true;
    const onDismissed = session.onDismissed;
    this.releaseSession(sessionId);
    onDismissed?.();
  }

  /**
   * Cancela de forma segura cualquier sesión web activa (útil al reiniciar partida,
   * cambiar de cuenta o desmontar overlays sin depender de closures viejos).
   */
  public cancelActiveWebAd(): void {
    if (this.webAdRequest) {
      this.dismissWebAd(this.webAdRequest.sessionId);
    }
  }

  private releaseSession(sessionId: number): void {
    if (this.activeSession?.id !== sessionId) return;
    this.activeSession = null;
    this.isNativeAdActive = false;
    this.webAdRequest = null;
    this.lastFinishedAt = Date.now();
    AdManager.endAdPresentation();
    this.emitState();
  }

  private async runNativeAndroidRewardedAd(session: ActiveAdSession): Promise<void> {
    const adUnitId = AD_PLACEMENTS[session.rewardType]?.adUnitId || REWARDED_AD_UNIT_ID;
    const listenerHandles: PluginListenerHandle[] = [];

    try {
      await this.initialize();

      let rewardEarned = false;
      let loadOrShowFailedReason: string | null = null;

      const rewardHandle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        rewardEarned = true;
      });
      listenerHandles.push(rewardHandle);

      const failedLoadHandle = await AdMob.addListener(
        RewardAdPluginEvents.FailedToLoad,
        () => {
          loadOrShowFailedReason = 'native_ad_failed_to_load';
        },
      );
      listenerHandles.push(failedLoadHandle);

      const failedShowHandle = await AdMob.addListener(
        RewardAdPluginEvents.FailedToShow,
        () => {
          loadOrShowFailedReason = 'native_ad_failed_to_show';
        },
      );
      listenerHandles.push(failedShowHandle);

      const dismissedHandle = await AdMob.addListener(
        RewardAdPluginEvents.Dismissed,
        () => {
          this.preparedAdUnitId = null;
        },
      );
      listenerHandles.push(dismissedHandle);

      if (this.preparedAdUnitId !== adUnitId) {
        await this.withTimeout(
          AdMob.prepareRewardVideoAd({
            adId: adUnitId,
            isTesting: ADMOB_IS_TESTING,
          }),
          18_000,
          'native_ad_prepare_timeout',
        );
        this.preparedAdUnitId = adUnitId;
      }

      const rewardItem = await this.withTimeout(
        AdMob.showRewardVideoAd({ adId: adUnitId }),
        75_000,
        'native_ad_show_timeout',
      );
      this.preparedAdUnitId = null;

      const hasValidRewardItem =
        Boolean(rewardItem) &&
        typeof rewardItem === 'object' &&
        (rewardItem.amount === undefined || Number(rewardItem.amount) > 0);

      if (rewardEarned || hasValidRewardItem) {
        session.grantOnce('native_admob');
      } else if (loadOrShowFailedReason) {
        session.settled = true;
        session.onFailed?.(loadOrShowFailedReason);
      } else {
        session.settled = true;
        session.onDismissed?.();
      }
    } catch (err) {
      this.preparedAdUnitId = null;
      session.settled = true;
      const reason = err instanceof Error ? err.message : 'native_ad_failed';
      session.onFailed?.(reason);
    } finally {
      for (const handle of listenerHandles) {
        try {
          await handle.remove();
        } catch {
          // Ignorar errores al limpiar listeners nativos
        }
      }
      this.releaseSession(session.id);
      this.preloadRewardedAd(session.rewardType);
    }
  }
}

export const AdService = new RewardedAdService();

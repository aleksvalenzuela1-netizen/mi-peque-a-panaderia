/**
 * @file AdManager.ts
 * @description Gestor centralizado de anuncios recompensados y ciclo de juego para Web
 * (CrazyGames SDK v3, Google AdSense H5 Games, Poki y fallback simulado de 3 segundos).
 *
 * ============================================================================
 * INTEGRACIÓN CRAZYGAMES SDK v3 & MONETIZACIÓN WEB
 * ============================================================================
 * 1. CrazyGames SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`):
 *    - Se inicializa de forma segura cuando `window.CrazyGames?.SDK` está activo
 *      en CrazyGames (`environment === 'crazygames'` o QA local de CrazyGames).
 *    - Todos los botones recompensados (2× $, harina extra, tickets gratis, revancha de duelo, etc.)
 *      llaman a `window.CrazyGames.SDK.ad.requestAd('rewarded', { adStarted, adFinished, adError })`,
 *      pausando el reloj de 24h y silenciando el audio durante el anuncio, y otorgando la
 *      recompensa únicamente dentro de `adFinished`.
 *    - Expone `AdManager.gameplayStart()` y `AdManager.gameplayStop()` sincronizados con
 *      `window.CrazyGames.SDK.game.gameplayStart()` / `gameplayStop()`.
 * 2. Fuera de CrazyGames (Vercel, vista previa local o PWA instalada):
 *    - Usa Google AdSense H5 Games si se configuró `VITE_ADSENSE_PUBLISHER_ID`.
 *    - De lo contrario, ejecuta una vista previa simulada limpia de 3 segundos sin errores.
 */

import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';

// ============================================================================
// Configuración de Proveedores Web (Reemplaza estos placeholders al publicar)
// ============================================================================

const envObj = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;

export type WebAdProviderMode = 'auto' | 'crazygames' | 'adsense_h5' | 'poki' | 'simulated';

export const AD_MANAGER_CONFIG = {
  /** 'auto' detecta SDK en vivo (CrazyGames v3 / Poki / AdSense H5); si no, fallback de 3s */
  provider: (envObj?.VITE_WEB_AD_PROVIDER?.trim() as WebAdProviderMode) || 'auto',

  /**
   * Google AdSense H5 Games Publisher ID (usado solo fuera de CrazyGames).
   * Ejemplo real: 'ca-pub-1234567890123456'
   */
  adsensePublisherId: envObj?.VITE_ADSENSE_PUBLISHER_ID?.trim() || '',

  /** Canal opcional de AdSense H5 Games (data-ad-channel) */
  adsenseAdChannel: envObj?.VITE_ADSENSE_AD_CHANNEL?.trim() || '',

  /** Cuando es true añade data-adbreak-test="on" solo si se pide explícitamente o en desarrollo */
  enableTestMode:
    envObj?.VITE_ADSENSE_TEST_MODE !== undefined
      ? String(envObj.VITE_ADSENSE_TEST_MODE).trim().toLowerCase() === 'true'
      : Boolean((envObj as Record<string, unknown> | undefined)?.DEV),

  /** Duración de la vista previa simulada cuando se ejecuta fuera de CrazyGames sin SDK en vivo */
  simulatedDurationSeconds: 3,
} as const;

export type WebAdLiveSource = 'web_adsense_h5' | 'web_portal_sdk' | 'web_simulated';

export interface WebAdLifecycleHooks {
  onBeforeAd?: () => void;
  onAfterAd?: () => void;
}

export interface AdManagerRewardOptions {
  /** Identificador de ubicación (ej. 'double_revenue', 'free_tickets', 'bonus_flour', 'duel_retry') */
  placementName?: string;
  /** Callback opcional si el usuario cierra el anuncio antes de terminar */
  onDismissed?: () => void;
  /** Callback opcional si ocurre un error de red o bloqueo */
  onFailed?: (reason: string) => void;
  /**
   * Si se proporciona, AdManager delega el fallback simulado de 3s a la UI de React (AdRewardModal).
   * Si no se proporciona (ej. llamada directa a window.AdManager.showRewardedAd(cb)),
   * AdManager ejecuta un temporizador seguro de 3s internamente.
   */
  onFallbackToSimulatedModal?: () => void;
}

// ============================================================================
// Declaraciones globales para CrazyGames SDK v3, Google AdSense H5 Games y Poki
// ============================================================================

interface AdSenseAdBreakConfig {
  type: 'reward' | 'next' | 'start' | 'pause' | 'browse';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: {
    breakType: string;
    breakName: string;
    breakFormat: string;
    breakStatus:
      | 'notReady'
      | 'timeout'
      | 'invalid'
      | 'error'
      | 'noAdPreloaded'
      | 'frequencyCapped'
      | 'ignored'
      | 'other'
      | 'dismissed'
      | 'viewed';
  }) => void;
}

interface AdSenseAdConfigParams {
  preloadAdBreaks?: 'on' | 'auto';
  sound?: 'on' | 'off';
  onReady?: () => void;
}

interface PokiSDKGlobal {
  rewardedBreak?: (options?: { onStart?: () => void }) => Promise<boolean>;
  commercialBreak?: (options?: { onStart?: () => void }) => Promise<void>;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
}

export interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

export interface CrazyGamesSDKv3 {
  init?: () => Promise<void>;
  environment?: 'crazygames' | 'local' | 'disabled' | string;
  ad?: {
    requestAd?: (type: 'midgame' | 'rewarded', callbacks: CrazyGamesAdCallbacks) => void;
  };
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
  };
}

interface CrazyGamesSDKGlobal {
  SDK?: CrazyGamesSDKv3;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (config: AdSenseAdBreakConfig) => void;
    adConfig?: (config: AdSenseAdConfigParams) => void;
    PokiSDK?: PokiSDKGlobal;
    CrazyGames?: CrazyGamesSDKGlobal;
    AdManager?: WebAdManagerController;
  }
}

function isValidAdSensePublisherId(id: string): boolean {
  if (!id) return false;
  if (id.includes('XXXX') || id.includes('TU_ID')) return false;
  return /^ca-pub-\d{10,20}$/.test(id);
}

function isCrazyGamesHost(): boolean {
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

class WebAdManagerController {
  private adsenseInjected = false;
  private crazyGamesInitPromise: Promise<boolean> | null = null;
  private crazyGamesReady = false;
  private adPlaying = false;
  private gameplayActive = false;
  private loadingActive = false;
  private lastAdFinishedAt = 0;
  private lifecycleHooks: WebAdLifecycleHooks = {};
  private simulatedFallbackTimer: number | null = null;
  private adWatchdogTimer: number | null = null;

  /**
   * Registra callbacks de la aplicación (pausar/reanudar el reloj de 24h, etc.).
   */
  public setLifecycleHooks(hooks: WebAdLifecycleHooks): void {
    this.lifecycleHooks = hooks;
  }

  /**
   * Verdadero si el juego corre dentro del portal CrazyGames (o su entorno QA).
   */
  public isCrazyGamesPortal(): boolean {
    if (typeof window === 'undefined') return false;
    const sdk = window.CrazyGames?.SDK;
    if (sdk?.environment === 'crazygames') return true;
    return isCrazyGamesHost();
  }

  /**
   * Verdadero si el SDK v3 de CrazyGames está disponible y habilitado para servir anuncios
   * (entorno 'crazygames' o QA oficial de CrazyGames). En Vercel / preview devuelve false
   * cuando `environment === 'disabled'`, manteniendo el fallback simulado de 3s.
   */
  public isCrazyGamesSDKEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk) return false;
    const env = sdk.environment;
    if (env === 'disabled' || env === 'uninitialized') return false;
    try {
      if (typeof sdk.ad?.requestAd !== 'function') return false;
    } catch {
      return false;
    }
    if (env === 'crazygames') return true;
    // Si está en CrazyGames host aunque init siga en progreso
    if (isCrazyGamesHost()) return true;
    // Si el SDK está en modo 'local' (CrazyGames QA Tool en localhost)
    if (env === 'local') {
      const host = (window.location.hostname || '').toLowerCase();
      return host === 'localhost' || host === '127.0.0.1';
    }
    return false;
  }

  /**
   * Inicializa CrazyGames SDK v3 de manera segura e idempotente.
   */
  public async ensureCrazyGamesInitialized(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk) return false;
    if (this.crazyGamesReady) {
      return this.isCrazyGamesSDKEnabled();
    }
    if (!this.crazyGamesInitPromise) {
      this.crazyGamesInitPromise = (async () => {
        let timeoutId: number | null = null;
        try {
          if (typeof sdk.init === 'function') {
            await Promise.race([
              sdk.init(),
              new Promise<void>((resolve) => {
                timeoutId = window.setTimeout(resolve, 6000);
              }),
            ]);
          }
          this.crazyGamesReady = true;
          return this.isCrazyGamesSDKEnabled();
        } catch {
          this.crazyGamesReady = true;
          return false;
        } finally {
          if (timeoutId !== null) {
            window.clearTimeout(timeoutId);
          }
        }
      })();
    }
    return this.crazyGamesInitPromise;
  }

  /**
   * Devuelve true si el entorno tiene un Publisher ID válido de Google AdSense H5 Games.
   */
  public isLiveAdSenseConfigured(): boolean {
    return isValidAdSensePublisherId(AD_MANAGER_CONFIG.adsensePublisherId);
  }

  /**
   * Devuelve la duración (en segundos) de la vista previa simulada cuando no hay SDK en vivo.
   */
  public getSimulatedDurationSeconds(): number {
    return AD_MANAGER_CONFIG.simulatedDurationSeconds;
  }

  /**
   * Notifica a CrazyGames SDK v3 que el jugador está en juego activo.
   * Es idempotente para mantener pares balanceados start/stop.
   */
  public gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    if (typeof window === 'undefined') return;
    const sdk = window.CrazyGames?.SDK;
    if (sdk && sdk.environment !== 'disabled') {
      void this.ensureCrazyGamesInitialized().then((enabled) => {
        if (!enabled || !this.gameplayActive) return;
        try {
          window.CrazyGames?.SDK?.game?.gameplayStart?.();
        } catch {
          // Ignorar errores fuera del portal
        }
      });
    }
    try {
      window.PokiSDK?.gameplayStart?.();
    } catch {
      // Ignorar si Poki no está presente
    }
  }

  /**
   * Notifica a CrazyGames SDK v3 / Poki que el juego se pausó (modales, videos de historia,
   * pantalla de pausa, portada o anuncio activo).
   */
  public gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    if (typeof window === 'undefined') return;
    const sdk = window.CrazyGames?.SDK;
    if (sdk && sdk.environment !== 'disabled' && sdk.environment !== 'uninitialized') {
      try {
        sdk.game?.gameplayStop?.();
      } catch {
        // Ignorar errores fuera del portal
      }
    }
    try {
      window.PokiSDK?.gameplayStop?.();
    } catch {
      // Ignorar si Poki no está presente
    }
  }

  /**
   * Notifica al portal web que comenzó la carga de escena/recursos (idempotente).
   */
  public loadingStart(): void {
    if (this.loadingActive) return;
    this.loadingActive = true;
    if (typeof window === 'undefined') return;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk || sdk.environment === 'disabled') return;
    void this.ensureCrazyGamesInitialized().then((enabled) => {
      if (!enabled || !this.loadingActive) return;
      try {
        window.CrazyGames?.SDK?.game?.loadingStart?.();
      } catch {
        // Ignorar errores fuera del portal
      }
    });
  }

  /**
   * Notifica al portal web que terminó la carga inicial o transición (idempotente).
   */
  public loadingStop(): void {
    if (!this.loadingActive) return;
    this.loadingActive = false;
    if (typeof window === 'undefined') return;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk || sdk.environment === 'disabled' || sdk.environment === 'uninitialized') return;
    try {
      sdk.game?.loadingStop?.();
    } catch {
      // Ignorar errores fuera del portal
    }
  }

  /**
   * Notifica un hito positivo al portal (subida de nivel, nueva ciudad, gran racha).
   */
  public happytime(): void {
    if (typeof window === 'undefined') return;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk || sdk.environment === 'disabled' || sdk.environment === 'uninitialized') return;
    try {
      sdk.game?.happytime?.();
    } catch {
      // Ignorar errores fuera del portal
    }
  }

  public getLastAdFinishedAt(): number {
    return this.lastAdFinishedAt;
  }

  /**
   * Inicializa CrazyGames SDK v3 (si está cargado) y opcionalmente Google AdSense H5 Games
   * únicamente fuera de CrazyGames cuando existe un Publisher ID real.
   */
  public init(): void {
    if (typeof window === 'undefined') return;

    // 1) Inicializar CrazyGames SDK v3 si el script ya cargó (o esperar a onload)
    if (window.CrazyGames?.SDK) {
      void this.ensureCrazyGamesInitialized();
    } else {
      const cgScript = document.querySelector<HTMLScriptElement>(
        'script[src*="crazygames-sdk-v3.js"]',
      );
      if (cgScript) {
        cgScript.addEventListener(
          'load',
          () => {
            void this.ensureCrazyGamesInitialized();
          },
          { once: true },
        );
      }
    }

    // 2) No inyectar AdSense dentro de CrazyGames ni en modo simulado
    if (this.isCrazyGamesPortal() || AD_MANAGER_CONFIG.provider === 'simulated') {
      return;
    }

    if (this.adsenseInjected || !this.isLiveAdSenseConfigured()) {
      return;
    }

    this.adsenseInjected = true;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adBreak =
        window.adBreak ||
        function (o: AdSenseAdBreakConfig) {
          window.adsbygoogle?.push(o);
        };
      window.adConfig =
        window.adConfig ||
        function (o: AdSenseAdConfigParams) {
          window.adsbygoogle?.push(o);
        };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[data-miga-adsense-h5="true"]',
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.dataset.migaAdsenseH5 = 'true';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          AD_MANAGER_CONFIG.adsensePublisherId,
        )}`;
        script.setAttribute('data-ad-frequency-hint', '30s');
        if (AD_MANAGER_CONFIG.adsenseAdChannel) {
          script.setAttribute('data-ad-channel', AD_MANAGER_CONFIG.adsenseAdChannel);
        }
        if (AD_MANAGER_CONFIG.enableTestMode) {
          script.setAttribute('data-adbreak-test', 'on');
        }
        document.head.appendChild(script);
      }

      window.adConfig({
        preloadAdBreaks: 'on',
        sound: soundEngine.isMuted() ? 'off' : 'on',
      });
    } catch {
      // Si falla la carga del SDK (offline o bloqueador), el juego seguirá usando el fallback seguro
    }
  }

  /**
   * Marca el inicio de cualquier anuncio (SDK real o vista previa simulada):
   * silencia el motor de audio/voz sin alterar los ajustes del usuario y notifica pausa del reloj.
   */
  public beginAdPresentation(): void {
    if (this.adPlaying) return;
    this.adPlaying = true;
    this.clearAdTimers();
    this.gameplayStop();
    voiceEngine.stopSpeech();
    soundEngine.setExternalMediaActive(true);
    if (typeof window !== 'undefined') {
      // Salvaguarda: si un SDK externo deja de responder por mala red, liberar pausa/audio sin colgar el juego
      this.adWatchdogTimer = window.setTimeout(() => {
        this.adWatchdogTimer = null;
        if (this.adPlaying) {
          this.endAdPresentation();
        }
      }, 45_000);
    }
    try {
      this.lifecycleHooks.onBeforeAd?.();
    } catch {
      // Ignorar errores de hooks externos
    }
  }

  /**
   * Finaliza la presentación del anuncio:
   * restaura el estado previo del audio y reanuda el reloj del juego.
   */
  public endAdPresentation(): void {
    this.clearAdTimers();
    if (!this.adPlaying) return;
    this.adPlaying = false;
    this.lastAdFinishedAt = Date.now();
    soundEngine.setExternalMediaActive(false);
    try {
      this.lifecycleHooks.onAfterAd?.();
    } catch {
      // Ignorar errores de hooks externos
    }
  }

  public isAdPlaying(): boolean {
    return this.adPlaying;
  }

  /**
   * Muestra un anuncio intersticial / midgame opcional (ej. al cerrar una jornada o cambiar de ciudad)
   * únicamente si existe un SDK de portal web activo y en línea.
   * Si no hay SDK cargado (vista previa, Vercel, offline o modo simulado), resuelve de inmediato
   * sin bloquear ni congelar el progreso del jugador.
   */
  public async showInterstitialAd(
    placementName = 'day_close',
  ): Promise<{ shown: boolean; source: WebAdLiveSource | 'none'; reason?: string }> {
    if (this.adPlaying) {
      return { shown: false, source: 'none', reason: 'ad_already_playing' };
    }
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    if (!isOnline || typeof window === 'undefined') {
      return { shown: false, source: 'none', reason: 'offline' };
    }
    const provider = AD_MANAGER_CONFIG.provider;
    if (provider === 'simulated') {
      return { shown: false, source: 'none', reason: 'simulated_skip' };
    }

    // 1) CrazyGames SDK v3 midgame ad
    if (
      (provider === 'auto' || provider === 'crazygames') &&
      window.CrazyGames?.SDK &&
      window.CrazyGames.SDK.environment !== 'disabled'
    ) {
      const enabled = await this.ensureCrazyGamesInitialized();
      if (enabled && typeof window.CrazyGames?.SDK?.ad?.requestAd === 'function') {
        return new Promise((resolve) => {
          let settled = false;
          let safetyTimer: number | null = null;
          const finish = (shown: boolean, reason?: string) => {
            if (settled) return;
            settled = true;
            if (safetyTimer !== null) {
              window.clearTimeout(safetyTimer);
              safetyTimer = null;
            }
            this.endAdPresentation();
            resolve({ shown, source: shown ? 'web_portal_sdk' : 'none', reason });
          };

          this.beginAdPresentation();
          safetyTimer = window.setTimeout(() => finish(false, 'crazygames_midgame_timeout'), 25_000);

          try {
            window.CrazyGames?.SDK?.ad?.requestAd?.('midgame', {
              adStarted: () => {
                this.beginAdPresentation();
              },
              adFinished: () => finish(true),
              adError: () => finish(false, 'crazygames_midgame_error'),
            });
          } catch {
            finish(false, 'crazygames_midgame_exception');
          }
        });
      }
    }

    // 2) Poki commercialBreak (con temporizador limpio para evitar fugas si resuelve pronto)
    if (
      (provider === 'auto' || provider === 'poki') &&
      typeof window.PokiSDK?.commercialBreak === 'function'
    ) {
      this.beginAdPresentation();
      let timeoutId: number | null = null;
      try {
        await Promise.race([
          window.PokiSDK.commercialBreak(),
          new Promise<void>((resolve) => {
            timeoutId = window.setTimeout(resolve, 25_000);
          }),
        ]);
        return { shown: true, source: 'web_portal_sdk' };
      } catch {
        return { shown: false, source: 'none', reason: 'poki_error' };
      } finally {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
          timeoutId = null;
        }
        this.endAdPresentation();
      }
    }

    // 3) Google AdSense H5 Games interstitial ('next') fuera de CrazyGames
    if (
      !this.isCrazyGamesPortal() &&
      (provider === 'auto' || provider === 'adsense_h5') &&
      this.isLiveAdSenseConfigured()
    ) {
      this.init();
      if (typeof window.adBreak === 'function') {
        return new Promise((resolve) => {
          let settled = false;
          let safetyTimer: number | null = null;
          const finish = (shown: boolean, reason?: string) => {
            if (settled) return;
            settled = true;
            if (safetyTimer !== null) {
              window.clearTimeout(safetyTimer);
              safetyTimer = null;
            }
            this.endAdPresentation();
            resolve({ shown, source: shown ? 'web_adsense_h5' : 'none', reason });
          };
          safetyTimer = window.setTimeout(() => finish(false, 'adsense_timeout'), 15_000);
          try {
            window.adBreak?.({
              type: 'next',
              name: placementName,
              beforeAd: () => this.beginAdPresentation(),
              afterAd: () => this.endAdPresentation(),
              adBreakDone: (info) => {
                finish(info.breakStatus === 'viewed', info.breakStatus);
              },
            });
          } catch {
            finish(false, 'adsense_exception');
          }
        });
      }
    }

    // 4) Sin SDK en vivo: nunca bloquear ni congelar el flujo
    return { shown: false, source: 'none', reason: 'no_sdk' };
  }

  /**
   * Punto de entrada principal para anuncios recompensados en Web:
   * `AdManager.showRewardedAd(onRewardCallback, options?)`
   *
   * 1. Si `window.CrazyGames?.SDK` está activo, solicita un anuncio recompensado oficial
   *    (`requestAd('rewarded', { adStarted, adFinished, adError })`), pausando reloj y audio,
   *    y otorgando la recompensa únicamente en `adFinished`.
   * 2. Si corre en Poki o con Google AdSense H5 Games configurado, usa ese SDK en vivo.
   * 3. Fuera de CrazyGames (Vercel, vista previa local o sin conexión), ejecuta el fallback
   *    simulado limpio de 3 segundos sin errores.
   */
  public showRewardedAd(
    onRewardCallback: (source: WebAdLiveSource) => void,
    options?: AdManagerRewardOptions,
  ): void {
    if (this.adPlaying) {
      return;
    }
    const placementName = options?.placementName || 'rewarded_bonus';
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    const provider = AD_MANAGER_CONFIG.provider;

    // Sin conexión en portal web real (CrazyGames / Poki): avisar de forma limpia sin errores ni cuelgues
    if (!isOnline && (this.isCrazyGamesPortal() || Boolean(typeof window !== 'undefined' && window.PokiSDK))) {
      options?.onFailed?.('offline');
      return;
    }

    // 1) CrazyGames SDK v3 (prioridad máxima cuando corre en CrazyGames)
    if (
      isOnline &&
      (provider === 'auto' || provider === 'crazygames') &&
      typeof window !== 'undefined' &&
      window.CrazyGames?.SDK &&
      window.CrazyGames.SDK.environment !== 'disabled'
    ) {
      void this.ensureCrazyGamesInitialized().then((enabled) => {
        if (!enabled || !window.CrazyGames?.SDK?.ad?.requestAd) {
          // Fuera de CrazyGames (ej. Vercel o vista previa donde SDK quedó 'disabled') -> fallback 3s
          this.continueNonCrazyGamesFlow(placementName, onRewardCallback, options);
          return;
        }

        let settled = false;
        let safetyTimer: number | null = null;
        const clearSafety = () => {
          if (safetyTimer !== null && typeof window !== 'undefined') {
            window.clearTimeout(safetyTimer);
            safetyTimer = null;
          }
        };

        this.beginAdPresentation();
        if (typeof window !== 'undefined') {
          safetyTimer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            safetyTimer = null;
            this.endAdPresentation();
            if (this.isCrazyGamesPortal()) {
              options?.onFailed?.('crazygames_rewarded_timeout');
            } else {
              this.runSimulatedFallback(onRewardCallback, options);
            }
          }, 35_000);
        }

        try {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adStarted: () => {
              this.beginAdPresentation();
            },
            adFinished: () => {
              if (settled) return;
              settled = true;
              clearSafety();
              this.endAdPresentation();
              onRewardCallback('web_portal_sdk');
            },
            adError: (error) => {
              if (settled) return;
              settled = true;
              clearSafety();
              this.endAdPresentation();

              // En portal real de CrazyGames respetamos el fallo/cierre del anuncio sin recompensa gratuita;
              // fuera de CrazyGames (entorno local/Vercel) caemos al fallback simulado de 3 segundos.
              if (this.isCrazyGamesPortal()) {
                const reason =
                  typeof error === 'object' && error !== null && 'code' in error
                    ? String((error as { code?: unknown }).code || 'crazygames_ad_error')
                    : 'crazygames_ad_error';
                options?.onFailed?.(reason);
              } else {
                this.runSimulatedFallback(onRewardCallback, options);
              }
            },
          });
        } catch {
          if (!settled) {
            settled = true;
            clearSafety();
            this.endAdPresentation();
            if (this.isCrazyGamesPortal()) {
              options?.onFailed?.('crazygames_ad_exception');
            } else {
              this.runSimulatedFallback(onRewardCallback, options);
            }
          }
        }
      });
      return;
    }

    this.continueNonCrazyGamesFlow(placementName, onRewardCallback, options);
  }

  private continueNonCrazyGamesFlow(
    placementName: string,
    onRewardCallback: (source: WebAdLiveSource) => void,
    options?: AdManagerRewardOptions,
  ): void {
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    const provider = AD_MANAGER_CONFIG.provider;

    // 2) Poki Web Portal SDK (si está presente en el entorno, con timeout de seguridad)
    if (
      isOnline &&
      (provider === 'auto' || provider === 'poki') &&
      typeof window !== 'undefined' &&
      typeof window.PokiSDK?.rewardedBreak === 'function'
    ) {
      let settled = false;
      let safetyTimer: number | null = null;
      const clearSafety = () => {
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
      };

      this.beginAdPresentation();
      safetyTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        safetyTimer = null;
        this.endAdPresentation();
        options?.onFailed?.('poki_rewarded_timeout');
      }, 35_000);

      void window.PokiSDK.rewardedBreak()
        .then((success) => {
          if (settled) return;
          settled = true;
          clearSafety();
          this.endAdPresentation();
          if (success) {
            onRewardCallback('web_portal_sdk');
          } else {
            options?.onDismissed?.();
          }
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          clearSafety();
          this.endAdPresentation();
          this.runSimulatedFallback(onRewardCallback, options);
        });
      return;
    }

    // 3) Google AdSense H5 Games (`adBreak` con type: 'reward', solo fuera de CrazyGames)
    if (
      isOnline &&
      !this.isCrazyGamesPortal() &&
      (provider === 'auto' || provider === 'adsense_h5') &&
      this.isLiveAdSenseConfigured() &&
      typeof window !== 'undefined'
    ) {
      this.init();
      if (typeof window.adBreak === 'function') {
        let settled = false;
        let rewardAccepted = false;
        let safetyTimer: number | null = null;
        const clearSafety = () => {
          if (safetyTimer !== null) {
            window.clearTimeout(safetyTimer);
            safetyTimer = null;
          }
        };

        safetyTimer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          safetyTimer = null;
          this.endAdPresentation();
          this.runSimulatedFallback(onRewardCallback, options);
        }, 18_000);

        try {
          window.adBreak({
            type: 'reward',
            name: placementName,
            beforeAd: () => {
              this.beginAdPresentation();
            },
            afterAd: () => {
              this.endAdPresentation();
            },
            beforeReward: (showAdFn) => {
              rewardAccepted = true;
              showAdFn();
            },
            adDismissed: () => {
              if (settled) return;
              settled = true;
              clearSafety();
              this.endAdPresentation();
              options?.onDismissed?.();
            },
            adViewed: () => {
              if (settled) return;
              settled = true;
              clearSafety();
              this.endAdPresentation();
              onRewardCallback('web_adsense_h5');
            },
            adBreakDone: (placementInfo) => {
              if (settled) return;
              clearSafety();
              this.endAdPresentation();
              if (
                !rewardAccepted ||
                (placementInfo.breakStatus !== 'viewed' &&
                  placementInfo.breakStatus !== 'dismissed')
              ) {
                settled = true;
                this.runSimulatedFallback(onRewardCallback, options);
              }
            },
          });
          return;
        } catch {
          clearSafety();
          this.endAdPresentation();
        }
      }
    }

    // 4) Fallback limpio de 3 segundos (Vercel / preview local / sin clave / sin conexión)
    this.runSimulatedFallback(onRewardCallback, options);
  }

  /**
   * Limpia temporizadores y estados transitorios ante recarga rápida o restauración bfcache.
   */
  public resetTransientState(): void {
    this.clearAdTimers();
    if (this.adPlaying) {
      this.endAdPresentation();
    }
    this.loadingActive = false;
    this.gameplayActive = false;
  }

  private clearAdTimers(): void {
    if (this.simulatedFallbackTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.simulatedFallbackTimer);
      this.simulatedFallbackTimer = null;
    }
    if (this.adWatchdogTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.adWatchdogTimer);
      this.adWatchdogTimer = null;
    }
  }

  private runSimulatedFallback(
    onRewardCallback: (source: WebAdLiveSource) => void,
    options?: AdManagerRewardOptions,
  ): void {
    this.clearAdTimers();
    this.beginAdPresentation();

    if (options?.onFallbackToSimulatedModal) {
      options.onFallbackToSimulatedModal();
      return;
    }

    // Fallback directo si alguien invoca `window.AdManager.showRewardedAd(cb)` fuera de React
    this.simulatedFallbackTimer = window.setTimeout(() => {
      this.simulatedFallbackTimer = null;
      this.endAdPresentation();
      onRewardCallback('web_simulated');
    }, AD_MANAGER_CONFIG.simulatedDurationSeconds * 1000);
  }
}

export const AdManager = new WebAdManagerController();

if (typeof window !== 'undefined') {
  window.AdManager = AdManager;
}

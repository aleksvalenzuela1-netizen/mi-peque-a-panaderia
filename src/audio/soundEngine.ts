/**
 * @file soundEngine.ts
 * @description Motor de audio procedural con Web Audio API (sin archivos externos).
 * Incluye:
 * - Bus independiente de Música Ambiental estilo cafetería/panadería acogedora (bucle procedural).
 * - Bus independiente de Efectos de Sonido (SFX): timbre de horno, caja registradora, mejoras y alertas.
 * - Adaptación suave de volumen y tempo según pausa o velocidad del juego (1x, 2x, 3x).
 */

import { SimSpeed } from '../types/bakery';
import {
  CityMusicTheme,
  DEFAULT_COUNTRY_MUSIC_CODE,
  getCityMusicTheme,
} from './cityMusicThemes';

class BakerySoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFadeGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private muted = false;
  private musicMuted = false;
  private musicVolume = 0.55; // 0..1
  private sfxVolume = 0.8;    // 0..1
  private pausedDuck = false;
  private externalMediaActive = false;
  private sceneMode: 'title' | 'gameplay' = 'title';
  private simSpeed: SimSpeed = 1;
  private isBackgrounded = false;
  private lifecycleBound = false;

  // Tema musical por ciudad/país + estado del secuenciador procedural
  private currentCountryCode = DEFAULT_COUNTRY_MUSIC_CODE;
  private activeTheme: CityMusicTheme = getCityMusicTheme(DEFAULT_COUNTRY_MUSIC_CODE);
  private crossfadeTimer: number | null = null;
  private musicStarted = false;
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0; // 0..31 (4 compases × 8 corcheas)
  private lastSfxTs: Record<string, number> = {};

  private canPlayThrottled(key: string, minGapMs = 110): boolean {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastSfxTs[key] ?? -Infinity;
    if (nowMs - prev < minGapMs) return false;
    this.lastSfxTs[key] = nowMs;
    return true;
  }

  private suspendAudioForBackground() {
    if (this.isBackgrounded) return;
    this.isBackgrounded = true;
    this.stopScheduler();
    if (this.crossfadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.crossfadeTimer);
      this.crossfadeTimer = null;
      this.activeTheme = getCityMusicTheme(this.currentCountryCode);
    }
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      } catch {
        // Ignorar si el contexto ya cerró
      }
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
  }

  private resumeAudioFromBackground() {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.isBackgrounded && (!this.ctx || this.ctx.state === 'running')) return;
    this.isBackgrounded = false;
    if (!this.ctx) return;

    const finishResume = () => {
      if (this.isBackgrounded || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      // Entrada suave al volver desde segundo plano para evitar chasquidos en bocinas móviles
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0.0001, now);
      if (this.musicFadeGain) {
        this.musicFadeGain.gain.cancelScheduledValues(now);
        this.musicFadeGain.gain.setValueAtTime(1, now);
      }
      this.applyGainsSmooth();

      if (this.shouldPlayMusic()) {
        this.nextStepTime = now + 0.08;
        this.startScheduler();
      }
    };

    if (!this.muted) {
      this.ctx.resume().then(finishResume).catch(() => {});
    }
  }

  /**
   * Pausa/silencia de forma segura todo el audio cuando la pestaña o app móvil
   * pasa a segundo plano o pierde foco, y lo reanuda limpiamente al regresar.
   */
  public setAppSuspended(suspended: boolean) {
    if (suspended) {
      this.suspendAudioForBackground();
    } else {
      this.resumeAudioFromBackground();
    }
  }

  private bindLifecycleListeners() {
    if (this.lifecycleBound || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const handleHidden = () => this.suspendAudioForBackground();
    const handleVisible = () => this.resumeAudioFromBackground();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        handleHidden();
      } else {
        handleVisible();
      }
    });
    window.addEventListener('blur', handleHidden);
    window.addEventListener('focus', () => {
      if (!document.hidden) {
        handleVisible();
      }
    });
    window.addEventListener('pagehide', handleHidden);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted || !document.hidden) {
        handleVisible();
      }
    });
  }

  private shouldPlayMusic(): boolean {
    return (
      this.musicStarted &&
      !this.muted &&
      !this.musicMuted &&
      !this.externalMediaActive &&
      !this.isBackgrounded &&
      this.musicVolume > 0.001
    );
  }

  private startScheduler() {
    if (
      this.schedulerTimer !== null ||
      !this.shouldPlayMusic() ||
      typeof window === 'undefined'
    ) {
      return;
    }
    this.schedulerTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 105);
  }

  private stopScheduler() {
    if (this.schedulerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if ((this.muted && !allowWhenMuted) || this.isBackgrounded) return null;
    if (typeof document !== 'undefined' && document.hidden) return null;
    this.bindLifecycleListeners();
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.musicFadeGain = this.ctx.createGain();
        this.musicFilter = this.ctx.createBiquadFilter();

        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = this.getEffectiveFilterHz();
        this.musicFilter.Q.value = 0.5;
        this.musicFadeGain.gain.value = 1;

        this.sfxGain.connect(this.masterGain);
        this.musicFilter.connect(this.musicFadeGain);
        this.musicFadeGain.connect(this.musicGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.applyGainsImmediate();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.isBackgrounded) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getEffectiveFilterHz(): number {
    const base = this.activeTheme.filterHz;
    if (this.sceneMode === 'title') {
      return Math.max(880, Math.round(base * 0.88));
    }
    if (this.pausedDuck) {
      return Math.max(920, Math.round(base * 0.92));
    }
    return Math.min(1480, Math.round(base * 1.08));
  }

  private getEffectiveMusicGain(): number {
    if (this.musicMuted || this.externalMediaActive) return 0;
    const titleMult = this.sceneMode === 'title' ? 0.72 : 1.0;
    const duckMult = this.sceneMode === 'title' ? 1.0 : this.pausedDuck ? 0.32 : 1.0;
    // Escala calibrada para ambiente suave durante sesiones largas
    return Math.max(0, Math.min(1, this.musicVolume)) * 0.22 * titleMult * duckMult;
  }

  private getEffectiveSfxGain(): number {
    return Math.max(0, Math.min(1, this.sfxVolume));
  }

  private applyGainsImmediate() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setValueAtTime(this.muted || this.isBackgrounded ? 0 : 1, now);
    this.sfxGain.gain.setValueAtTime(this.getEffectiveSfxGain(), now);
    this.musicGain.gain.setValueAtTime(this.getEffectiveMusicGain(), now);
    if (this.musicFilter) {
      this.musicFilter.frequency.setValueAtTime(this.getEffectiveFilterHz(), now);
    }
  }

  private applyGainsSmooth() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted || this.isBackgrounded ? 0 : 1, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.getEffectiveMusicGain(), now, 0.26);
    if (this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(this.getEffectiveFilterHz(), now, 0.28);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGainsSmooth();
    if (muted) {
      this.stopScheduler();
    } else if (this.shouldPlayMusic()) {
      const ctx = this.ensureContext(true);
      if (ctx) {
        this.nextStepTime = ctx.currentTime + 0.08;
        this.startScheduler();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    this.applyGainsSmooth();
    if (muted || this.musicVolume <= 0.001) {
      this.stopScheduler();
    } else if (this.shouldPlayMusic()) {
      const ctx = this.ensureContext(true);
      if (ctx) {
        this.nextStepTime = ctx.currentTime + 0.08;
        this.startScheduler();
      }
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicVolume(volume01: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume01));
    this.applyGainsSmooth();
    if (this.musicVolume <= 0.001) {
      this.stopScheduler();
    } else if (this.shouldPlayMusic()) {
      const ctx = this.ensureContext(true);
      if (ctx) {
        this.nextStepTime = ctx.currentTime + 0.08;
        this.startScheduler();
      }
    }
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setSfxVolume(volume01: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume01));
    this.applyGainsSmooth();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  /** Cambia el tema musical ambiental según la ciudad/país activo con transición suave */
  public setCountryMusic(countryCode: string) {
    const nextTheme = getCityMusicTheme(countryCode);
    const nextCode = nextTheme.code;
    if (nextCode === this.currentCountryCode && this.activeTheme.code === nextCode) {
      return;
    }

    this.currentCountryCode = nextCode;
    if (this.crossfadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.crossfadeTimer);
      this.crossfadeTimer = null;
    }

    // Si la música no está sonando activamente, cambiar el tema al instante sin temporizador
    if (
      !this.ctx ||
      !this.musicFadeGain ||
      !this.shouldPlayMusic() ||
      this.ctx.state !== 'running' ||
      typeof window === 'undefined'
    ) {
      this.activeTheme = nextTheme;
      this.currentStep = 0;
      if (this.musicFadeGain && this.ctx) {
        this.musicFadeGain.gain.setValueAtTime(1, this.ctx.currentTime);
      }
      this.applyGainsSmooth();
      return;
    }

    const now = this.ctx.currentTime;
    const fadeGain = this.musicFadeGain.gain;
    fadeGain.cancelScheduledValues(now);
    fadeGain.setValueAtTime(Math.max(0.001, fadeGain.value), now);
    fadeGain.linearRampToValueAtTime(0.001, now + 0.42);

    this.crossfadeTimer = window.setTimeout(() => {
      this.crossfadeTimer = null;
      if (this.currentCountryCode !== nextCode) return;

      this.activeTheme = nextTheme;
      this.currentStep = 0;

      if (!this.ctx || !this.musicFadeGain) return;
      const swapTime = this.ctx.currentTime;
      this.nextStepTime = Math.max(this.nextStepTime, swapTime + 0.05);
      if (this.musicFilter) {
        this.musicFilter.frequency.setTargetAtTime(this.getEffectiveFilterHz(), swapTime, 0.25);
      }
      const fg = this.musicFadeGain.gain;
      fg.cancelScheduledValues(swapTime);
      fg.setValueAtTime(0.001, swapTime);
      fg.linearRampToValueAtTime(1.0, swapTime + 0.7);
    }, 430);
  }

  /** Alterna entre ambiente suave de portada (más cálido y pausado) y música activa de partida */
  public setSceneMode(mode: 'title' | 'gameplay') {
    if (this.sceneMode === mode) return;
    this.sceneMode = mode;
    this.applyGainsSmooth();
  }

  /** Adapta el volumen y el pulso suave de la música al estado de pausa/menús y velocidad 1x/2x/3x */
  public setGameplayTempo(speed: SimSpeed, isPausedOverlay: boolean) {
    this.simSpeed = speed;
    this.pausedDuck = isPausedOverlay || speed === 0;
    if (this.ctx && this.nextStepTime < this.ctx.currentTime - 0.15) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }
    this.applyGainsSmooth();
  }

  /** Silencia temporalmente la música ambiental cuando hay un video cinemático con audio propio */
  public setExternalMediaActive(active: boolean) {
    if (this.externalMediaActive === active) return;
    this.externalMediaActive = active;
    this.applyGainsSmooth();
    if (active) {
      this.stopScheduler();
    } else if (this.shouldPlayMusic() && this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.08;
      this.startScheduler();
    }
  }

  /**
   * Inicia la música ambiental procedural en bucle (tanto en portada como en partida).
   * Respeta el estado de silencio y las políticas de autoplay móvil.
   */
  public startMusic() {
    if (this.isBackgrounded) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    this.musicStarted = true;
    if (ctx.state === 'suspended' && !this.muted) {
      ctx.resume().catch(() => {});
    }

    if (this.musicFadeGain && this.crossfadeTimer === null) {
      this.musicFadeGain.gain.setTargetAtTime(1, ctx.currentTime, 0.28);
    }

    if (this.schedulerTimer === null && this.shouldPlayMusic()) {
      this.nextStepTime = ctx.currentTime + 0.08;
      this.startScheduler();
    }
  }

  private getStepDurationSeconds(subStep?: number): number {
    // Tempo siempre relajado y agradable para sesiones largas (sin acelerar de más en 2x/3x)
    const baseBpm = this.activeTheme.bpm;
    const effectiveBpm =
      this.sceneMode === 'title'
        ? Math.max(56, baseBpm - 2)
        : this.pausedDuck
          ? baseBpm
          : this.simSpeed === 3
            ? baseBpm + 8
            : this.simSpeed === 2
              ? baseBpm + 4
              : baseBpm;
    const eighthNote = 60 / effectiveBpm / 2;
    if (subStep === undefined || this.activeTheme.swing <= 0) {
      return eighthNote;
    }
    const sw = this.activeTheme.swing;
    return subStep % 2 === 0 ? eighthNote * (1 + sw) : eighthNote * (1 - sw);
  }

  private scheduleMusicAhead() {
    if (!this.ctx || !this.musicFilter || !this.shouldPlayMusic()) return;
    if (this.ctx.state !== 'running') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.nextStepTime = this.ctx.currentTime + 0.1;
      return;
    }

    const lookahead = 0.28;
    // Evitar ráfaga si la pestaña estuvo suspendida mucho tiempo
    if (this.nextStepTime < this.ctx.currentTime - 0.5) {
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const subStep = this.currentStep % 8;
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += this.getStepDurationSeconds(subStep);
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private scheduleStep(stepIndex: number, time: number) {
    if (!this.ctx || !this.musicFilter) return;

    const theme = this.activeTheme;
    const bar = Math.floor(stepIndex / 8); // 0..3
    const subStep = stepIndex % 8;         // 0..7 (corcheas)
    const chord = theme.progression[bar % theme.progression.length];
    const stepDur = this.getStepDurationSeconds();

    // 1. Acompañamiento suave según el patrón cultural de cada ciudad (baja polifonía para Android)
    if (theme.pattern === 'arpeggio') {
      if (subStep === 0) {
        this.triggerMusicVoice(chord.bass, time, stepDur * 5.0, 0.21, 'sine');
        chord.notes.forEach((freq, idx) => {
          this.triggerMusicVoice(
            freq,
            time + idx * Math.min(0.16, stepDur * 0.42),
            stepDur * 4.2,
            0.085,
            theme.chordWave,
          );
        });
      } else if (subStep === 4) {
        this.triggerMusicVoice(chord.bass * 1.5, time, stepDur * 2.5, 0.08, 'sine');
        this.triggerMusicVoice(chord.notes[1], time, stepDur * 2.6, 0.055, theme.chordWave);
      }
    } else if (theme.pattern === 'bossa') {
      if (subStep === 0) {
        this.triggerMusicVoice(chord.bass, time, stepDur * 3.4, 0.21, 'sine');
        this.triggerMusicVoice(chord.notes[0], time, stepDur * 2.2, 0.075, theme.chordWave);
        this.triggerMusicVoice(chord.notes[2], time + 0.02, stepDur * 2.2, 0.068, theme.chordWave);
      } else if (subStep === 3) {
        this.triggerMusicVoice(chord.notes[1], time, stepDur * 2.0, 0.065, theme.chordWave);
        this.triggerMusicVoice(chord.notes[2], time + 0.018, stepDur * 2.0, 0.06, theme.chordWave);
      } else if (subStep === 4) {
        this.triggerMusicVoice(chord.bass * 1.5, time, stepDur * 2.4, 0.1, 'sine');
      } else if (subStep === 6) {
        this.triggerMusicVoice(chord.notes[0], time, stepDur * 1.8, 0.055, theme.chordWave);
      }
    } else if (theme.pattern === 'waltz') {
      if (subStep === 0) {
        this.triggerMusicVoice(chord.bass, time, stepDur * 3.8, 0.21, 'sine');
      } else if (subStep === 3) {
        this.triggerMusicVoice(chord.notes[0], time, stepDur * 2.1, 0.07, theme.chordWave);
        this.triggerMusicVoice(chord.notes[1], time + 0.02, stepDur * 2.1, 0.065, theme.chordWave);
      } else if (subStep === 6) {
        this.triggerMusicVoice(chord.notes[1], time, stepDur * 2.0, 0.065, theme.chordWave);
        this.triggerMusicVoice(chord.notes[2], time + 0.02, stepDur * 2.0, 0.06, theme.chordWave);
      }
    } else {
      // 'pad': ambiente envolvente espaciado
      if (subStep === 0) {
        this.triggerMusicVoice(chord.bass, time, stepDur * 6.5, 0.19, 'sine', 0.07);
        chord.notes.forEach((freq, idx) => {
          this.triggerMusicVoice(
            freq,
            time + idx * 0.06,
            stepDur * 6.6,
            0.072,
            theme.chordWave,
            0.085,
          );
        });
      } else if (subStep === 4) {
        this.triggerMusicVoice(chord.notes[2], time, stepDur * 3.4, 0.045, 'sine', 0.06);
      }
    }

    // 2. Melodía suave sin armónicos agudos para sesiones largas cómodas
    const phrase = theme.phrases[bar % theme.phrases.length];
    const noteSlot = phrase[subStep];
    if (noteSlot >= 0) {
      const freq = chord.melodyPool[noteSlot % chord.melodyPool.length];
      this.triggerMusicVoice(freq, time, stepDur * 2.3, 0.105, theme.melodyWave, 0.04);
    }
  }

  private triggerMusicVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
    attackSec = 0.035,
  ) {
    if (!this.ctx || !this.musicFilter) return;

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const safeDur = Math.max(0.14, duration);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attackSec);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDur);

    osc.connect(env);
    env.connect(this.musicFilter);

    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Ignorar si ya desconectado
      }
    };

    osc.start(startTime);
    osc.stop(startTime + safeDur + 0.04);
  }

  // --- Efectos de sonido (SFX) ---

  private getSfxDestination(): { ctx: AudioContext; dest: AudioNode } | null {
    if (this.externalMediaActive) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxVolume <= 0.001) return null;
    return { ctx, dest: this.sfxGain };
  }

  private bindAutoDisconnect(osc: OscillatorNode, ...nodes: AudioNode[]) {
    osc.onended = () => {
      try {
        osc.disconnect();
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].disconnect();
        }
      } catch {
        // Ignorar si ya desconectado
      }
    };
  }

  private getSpeedScaledGap(baseMs: number): number {
    if (this.simSpeed >= 3) return Math.round(baseMs * 1.65);
    if (this.simSpeed === 2) return Math.round(baseMs * 1.3);
    return baseMs;
  }

  /** Micro-sonido sutil de toque cálido al cambiar pestaña, idioma o abrir Ajustes */
  public playUiTap() {
    if (!this.canPlayThrottled('uiTap', 45)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.038);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);

    osc.connect(gain);
    gain.connect(dest);
    this.bindAutoDisconnect(osc, gain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Acorde corto y acogedor al entrar a la panadería desde la portada */
  public playUiStart() {
    if (!this.canPlayThrottled('uiStart', 220)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.042;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  /** Timbre metálico suave cuando sale un lote del horno */
  public playOvenDing() {
    if (!this.canPlayThrottled('ovenDing', this.getSpeedScaledGap(160))) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1318.5, now); // E6
    osc.frequency.exponentialRampToValueAtTime(1308, now + 0.55);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(gain);
    gain.connect(dest);
    this.bindAutoDisconnect(osc, gain);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  /** Sonido de caja registradora / moneda al completar una venta */
  public playCashRegister() {
    if (!this.canPlayThrottled('cashRegister', this.getSpeedScaledGap(140))) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const freqs = [987.77, 1318.51]; // B5 -> E6
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Sonido suave y discreto de máquina expendedora al despachar snacks/refrescos (sin ruido molesto) */
  public playVendingDispense() {
    if (!this.canPlayThrottled('vendingDispense', 2600)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    // 1. Breve toque suave de moneda/botón
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(660, now);
    clickOsc.frequency.exponentialRampToValueAtTime(880, now + 0.045);

    clickGain.gain.setValueAtTime(0.0005, now);
    clickGain.gain.linearRampToValueAtTime(0.038, now + 0.008);
    clickGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);

    clickOsc.connect(clickGain);
    clickGain.connect(dest);
    clickOsc.onended = () => {
      try {
        clickOsc.disconnect();
        clickGain.disconnect();
      } catch {
        // Ignorar
      }
    };
    clickOsc.start(now);
    clickOsc.stop(now + 0.1);

    // 2. Caída amortiguada y timbre discreto de entrega
    const dropOsc = ctx.createOscillator();
    const dropGain = ctx.createGain();
    dropOsc.type = 'triangle';
    const t2 = now + 0.075;
    dropOsc.frequency.setValueAtTime(340, t2);
    dropOsc.frequency.exponentialRampToValueAtTime(220, t2 + 0.075);

    dropGain.gain.setValueAtTime(0.0005, t2);
    dropGain.gain.linearRampToValueAtTime(0.032, t2 + 0.01);
    dropGain.gain.exponentialRampToValueAtTime(0.0005, t2 + 0.11);

    dropOsc.connect(dropGain);
    dropGain.connect(dest);
    dropOsc.onended = () => {
      try {
        dropOsc.disconnect();
        dropGain.disconnect();
      } catch {
        // Ignorar
      }
    };
    dropOsc.start(t2);
    dropOsc.stop(t2 + 0.12);
  }

  /** Sonido suave al iniciar horneado o comprar harina */
  public playBakeStart() {
    if (!this.canPlayThrottled('bakeStart', 95)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(dest);
    this.bindAutoDisconnect(osc, gain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Acorde ascendente al comprar una mejora */
  public playUpgrade() {
    if (!this.canPlayThrottled('upgrade', 130)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** Tono grave breve si un cliente se va molesto */
  public playCustomerUnhappy() {
    if (!this.canPlayThrottled('unhappy', this.getSpeedScaledGap(240))) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(dest);
    this.bindAutoDisconnect(osc, gain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Destello dorado al acertar un Horneo Perfecto */
  public playPerfectBake() {
    if (!this.canPlayThrottled('perfectBake', 180)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [783.99, 987.77, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  /** Acorde culinario cálido al desbloquear una receta nueva */
  public playRecipeUnlock() {
    if (!this.canPlayThrottled('recipeUnlock', 220)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.105, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  /** Fanfarria alegre al reclamar un logro o meta diaria */
  public playAchievementClaim() {
    if (!this.canPlayThrottled('achievement', 220)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.115, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Doble pulso nítido de alerta nocturna ante ladrón */
  public playThiefAlert() {
    if (!this.canPlayThrottled('thiefAlert', 480)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [622.25, 466.16, 622.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  /** Campanilla protectora con destello de moneda al frustrar robo o superar la noche */
  public playSecurityReward() {
    if (!this.canPlayThrottled('securityReward', 240)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }

  /** Destello dorado al recibir Billetes Dorados de un cliente VIP */
  public playGoldenTicket() {
    if (!this.canPlayThrottled('goldenTicket', 180)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [880, 1108.73, 1318.51, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Fanfarria cálida al subir de nivel la panadería */
  public playLevelUp() {
    if (!this.canPlayThrottled('levelUp', 350)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** Destello breve ascendente al subir de nivel el multiplicador de combo */
  public playComboUp(multiplier: number) {
    if (!this.canPlayThrottled('comboUp', 180)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.4, 0.95 + multiplier * 0.14);

    [659.25 * pitchBoost, 880 * pitchBoost].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      osc.connect(gain);
      gain.connect(dest);
      this.bindAutoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  /** Campanilla cálida, amigable y nada estridente al iniciar la Hora Pico */
  public playRushHourStart() {
    if (!this.canPlayThrottled('rushHour', 450)) return;
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const chimeFilter = ctx.createBiquadFilter();
    chimeFilter.type = 'lowpass';
    chimeFilter.frequency.setValueAtTime(1950, now);
    chimeFilter.Q.value = 0.55;
    chimeFilter.connect(dest);

    const notes = [523.25, 659.25, 783.99, 987.77]; // C5 - E5 - G5 - B5 cálido
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.075;
      const isLast = i === notes.length - 1;
      const dur = isLast ? 0.5 : 0.34;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(isLast ? 0.09 : 0.075, t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + dur);

      osc.connect(gain);
      gain.connect(chimeFilter);

      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
          if (isLast) chimeFilter.disconnect();
        } catch {
          // Ignorar si ya desconectado
        }
      };

      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  /** Sonido de caja / monedas */
  public playCash() {
    this.playCashRegister();
  }

  /** Campanilla cálida para notificaciones y escenas con historia */
  public playChime() {
    this.playRushHourStart();
  }

  /**
   * Emite un blip melódico corto estilo diálogo cozy (Animal Crossing) sincronizado con el texto.
   * Respeta automáticamente el volumen de SFX y el silencio general.
   */
  public playCharacterVoiceBlip(options: {
    baseFreq: number;
    endFreq: number;
    waveform: OscillatorType;
    filterFreq: number;
    durationSec: number;
    gainLevel: number;
    harmonicGain?: number;
  }) {
    const audio = this.getSfxDestination();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const dur = Math.max(0.032, Math.min(0.11, options.durationSec));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.filterFreq, now);
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(options.gainLevel, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const osc = ctx.createOscillator();
    osc.type = options.waveform;
    osc.frequency.setValueAtTime(options.baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, options.endFreq), now + dur * 0.85);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    this.bindAutoDisconnect(osc, filter, env);

    osc.start(now);
    osc.stop(now + dur + 0.012);

    // Armónico sutil para dar calidez vocal sin resultar estridente
    if (options.harmonicGain && options.harmonicGain > 0) {
      const harmOsc = ctx.createOscillator();
      const harmEnv = ctx.createGain();
      harmOsc.type = 'sine';
      harmOsc.frequency.setValueAtTime(options.baseFreq * 1.5, now);
      harmOsc.frequency.exponentialRampToValueAtTime(
        Math.max(120, options.endFreq * 1.5),
        now + dur * 0.85,
      );
      harmEnv.gain.setValueAtTime(0.0001, now);
      harmEnv.gain.linearRampToValueAtTime(options.harmonicGain, now + 0.01);
      harmEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.9);

      harmOsc.connect(harmEnv);
      harmEnv.connect(dest);
      this.bindAutoDisconnect(harmOsc, harmEnv);
      harmOsc.start(now);
      harmOsc.stop(now + dur + 0.01);
    }
  }
}

export const soundEngine = new BakerySoundEngine();

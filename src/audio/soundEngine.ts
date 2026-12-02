/**
 * @file soundEngine.ts
 * @description Motor de audio procedural con Web Audio API (sin archivos externos).
 * Incluye:
 * - Bus independiente de Música Ambiental estilo cafetería/panadería acogedora (bucle procedural).
 * - Bus independiente de Efectos de Sonido (SFX): timbre de horno, caja registradora, mejoras y alertas.
 * - Adaptación suave de volumen y tempo según pausa o velocidad del juego (1x, 2x, 3x).
 */

import { SimSpeed } from '../types/bakery';

interface ChordDef {
  bass: number;
  notes: number[];
  melodyPool: number[];
}

// Progresión cálida de cafetería en Fa Mayor (Fmaj7 -> Dm9 -> Bbmaj7 -> C9sus4)
const CAFE_PROGRESSION: ChordDef[] = [
  {
    bass: 174.61, // F3
    notes: [261.63, 329.63, 349.23, 440.0], // C4, E4, F4, A4
    melodyPool: [523.25, 587.33, 659.25, 698.46, 880.0], // C5, D5, E5, F5, A5
  },
  {
    bass: 146.83, // D3
    notes: [220.0, 261.63, 329.63, 349.23], // A3, C4, E4, F4
    melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46], // A4, C5, D5, E5, F5
  },
  {
    bass: 116.54, // Bb2
    notes: [233.08, 293.66, 349.23, 440.0], // Bb3, D4, F4, A4
    melodyPool: [587.33, 659.25, 698.46, 783.99, 880.0], // D5, E5, F5, G5, A5
  },
  {
    bass: 130.81, // C3
    notes: [233.08, 261.63, 293.66, 392.0], // Bb3, C4, D4, G4
    melodyPool: [523.25, 587.33, 659.25, 783.99, 659.25], // C5, D5, E5, G5, E5
  },
];

// Patrón rítmico suave por compás (8 pasos en corcheas: -1 = silencio)
const MELODY_PHRASES: number[][] = [
  [2, -1, 3, 2, -1, 1, 0, -1],
  [4, -1, 3, -1, 2, 1, -1, 2],
  [1, 2, -1, 3, -1, 4, 2, -1],
  [3, -1, 2, 1, 0, -1, 1, -1],
];

class BakerySoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  private muted = false;
  private musicVolume = 0.55; // 0..1
  private sfxVolume = 0.8;    // 0..1
  private pausedDuck = false;
  private simSpeed: SimSpeed = 1;

  // Estado del secuenciador procedural de música
  private musicStarted = false;
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0; // 0..31 (4 compases × 8 corcheas)

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this.muted && !allowWhenMuted) return null;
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
        this.musicFilter = this.ctx.createBiquadFilter();

        this.musicFilter.type = 'lowpass';
        this.musicFilter.frequency.value = 1480;
        this.musicFilter.Q.value = 0.55;

        this.sfxGain.connect(this.masterGain);
        this.musicFilter.connect(this.musicGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.applyGainsImmediate();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getEffectiveMusicGain(): number {
    const duckMult = this.pausedDuck ? 0.34 : 1.0;
    // Escala musical calibrada para quedar cálida y no saturar los efectos
    return Math.max(0, Math.min(1, this.musicVolume)) * 0.24 * duckMult;
  }

  private getEffectiveSfxGain(): number {
    return Math.max(0, Math.min(1, this.sfxVolume));
  }

  private applyGainsImmediate() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, now);
    this.sfxGain.gain.setValueAtTime(this.getEffectiveSfxGain(), now);
    this.musicGain.gain.setValueAtTime(this.getEffectiveMusicGain(), now);
  }

  private applyGainsSmooth() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.getEffectiveMusicGain(), now, 0.2);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGainsSmooth();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicVolume(volume01: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume01));
    this.applyGainsSmooth();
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

  /** Adapta el volumen y el pulso suave de la música al estado de pausa y velocidad 1x/2x/3x */
  public setGameplayTempo(speed: SimSpeed, isPausedOverlay: boolean) {
    this.simSpeed = speed;
    this.pausedDuck = isPausedOverlay || speed === 0;
    this.applyGainsSmooth();
  }

  /**
   * Inicia la música ambiental procedural en bucle.
   * Debe llamarse tras una interacción directa del usuario (ej. clic en "Jugar").
   */
  public startMusic() {
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    if (this.musicStarted) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return;
    }

    this.musicStarted = true;
    this.nextStepTime = ctx.currentTime + 0.08;
    this.currentStep = 0;

    if (this.schedulerTimer === null && typeof window !== 'undefined') {
      this.schedulerTimer = window.setInterval(() => {
        this.scheduleMusicAhead();
      }, 90);
    }
  }

  private getStepDurationSeconds(): number {
    // Tempo tranquilo en BPM que acelera ligeramente sin distorsionar el tono
    const bpm = this.pausedDuck
      ? 72
      : this.simSpeed === 3
        ? 92
        : this.simSpeed === 2
          ? 84
          : 76;
    const eighthNote = 60 / bpm / 2;
    return eighthNote;
  }

  private scheduleMusicAhead() {
    if (!this.ctx || !this.musicFilter || !this.musicStarted) return;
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
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += this.getStepDurationSeconds();
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private scheduleStep(stepIndex: number, time: number) {
    if (!this.ctx || !this.musicFilter) return;

    const bar = Math.floor(stepIndex / 8); // 0..3
    const subStep = stepIndex % 8;         // 0..7 (corcheas)
    const chord = CAFE_PROGRESSION[bar];
    const stepDur = this.getStepDurationSeconds();

    // 1. Acorde cálido de acompañamiento en tiempo 1 (subStep 0) y ligero rasgueo en tiempo 3 (subStep 4)
    if (subStep === 0) {
      // Bajo suave cálido
      this.triggerMusicVoice(chord.bass, time, stepDur * 5.2, 0.24, 'sine');
      // Voces del acorde tipo piano eléctrico cálido con micro-arpegio
      chord.notes.forEach((freq, idx) => {
        this.triggerMusicVoice(
          freq,
          time + idx * 0.032,
          stepDur * 6.4,
          0.11,
          'triangle',
        );
      });
    } else if (subStep === 4) {
      // Re-acentuación suave en medio compás
      this.triggerMusicVoice(chord.bass * 1.5, time, stepDur * 2.8, 0.1, 'sine');
      this.triggerMusicVoice(chord.notes[1], time, stepDur * 3.0, 0.065, 'triangle');
      this.triggerMusicVoice(chord.notes[2], time + 0.025, stepDur * 3.0, 0.065, 'triangle');
    }

    // 2. Melodía suave estilo cafetería sobre los acordes
    const phrase = MELODY_PHRASES[bar];
    const noteSlot = phrase[subStep];
    if (noteSlot >= 0) {
      const freq = chord.melodyPool[noteSlot % chord.melodyPool.length];
      this.triggerMusicVoice(freq, time, stepDur * 2.1, 0.125, 'sine');
      // Armónico dulce muy tenue
      this.triggerMusicVoice(freq * 2, time, stepDur * 1.1, 0.02, 'sine');
    }
  }

  private triggerMusicVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
  ) {
    if (!this.ctx || !this.musicFilter) return;

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.12, duration));

    osc.connect(env);
    env.connect(this.musicFilter);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  // --- Efectos de sonido (SFX) ---

  private getSfxDestination(): { ctx: AudioContext; dest: AudioNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.sfxVolume <= 0.001) return null;
    return { ctx, dest: this.sfxGain };
  }

  /** Timbre metálico suave cuando sale un lote del horno */
  public playOvenDing() {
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
    osc.start(now);
    osc.stop(now + 0.62);
  }

  /** Sonido de caja registradora / moneda al completar una venta */
  public playCashRegister() {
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
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Sonido suave al iniciar horneado o comprar harina */
  public playBakeStart() {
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
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Acorde ascendente al comprar una mejora */
  public playUpgrade() {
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
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** Tono grave breve si un cliente se va molesto */
  public playCustomerUnhappy() {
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
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Destello dorado al recibir Billetes Dorados de un cliente VIP */
  public playGoldenTicket() {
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
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Fanfarria cálida al subir de nivel la panadería */
  public playLevelUp() {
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
      osc.start(t);
      osc.stop(t + 0.38);
    });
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
      harmOsc.start(now);
      harmOsc.stop(now + dur + 0.01);
    }
  }
}

export const soundEngine = new BakerySoundEngine();

/**
 * @file voiceEngine.ts
 * @description Motor de voces para diálogos de Mi Pequeña Panadería.
 * Soporta dos modos seleccionables desde el cuadro de diálogo:
 * 1) "blips" (Voz de juego): blips melódicos procedurales estilo Animal Crossing usando Web Audio API,
 *    con timbre y altura propios para cada personaje (mentora, rivales por país, clientes VIP) y
 *    matices según la emoción del diálogo.
 * 2) "speech" (Voz narrada): Web Speech API en español o inglés (ES/EN), ajustando tono/ritmo por
 *    personaje y respetando el deslizador de volumen SFX y el silencio general.
 */

import { Language } from '../i18n/translations';
import { soundEngine } from './soundEngine';

export type VoiceMode = 'blips' | 'speech';
export type VoiceProfileId = 'mentor' | 'rival' | 'vip';
export type VoiceExpression = 'happy' | 'surprised' | 'challenging' | 'celebrating';

// Escala pentatónica cálida (semitonos) para que cada sílaba suene musical y agradable
const PENTATONIC_OFFSETS = [0, 2, 4, 7, 9, 12, 7, 4];

interface CharacterVoiceSpec {
  baseFreq: number;
  waveform: OscillatorType;
  filterFreq: number;
  durationSec: number;
  gainLevel: number;
  harmonicGain: number;
  speechPitch: number;
  speechRate: number;
}

const VOICE_SPECS: Record<VoiceProfileId, CharacterVoiceSpec> = {
  mentor: {
    baseFreq: 495,
    waveform: 'triangle',
    filterFreq: 2100,
    durationSec: 0.062,
    gainLevel: 0.115,
    harmonicGain: 0.028,
    speechPitch: 1.18,
    speechRate: 1.04,
  },
  rival: {
    baseFreq: 215,
    waveform: 'sawtooth',
    filterFreq: 980,
    durationSec: 0.068,
    gainLevel: 0.085,
    harmonicGain: 0.02,
    speechPitch: 0.84,
    speechRate: 0.98,
  },
  vip: {
    baseFreq: 370,
    waveform: 'sine',
    filterFreq: 1850,
    durationSec: 0.058,
    gainLevel: 0.11,
    harmonicGain: 0.036,
    speechPitch: 1.06,
    speechRate: 1.0,
  },
};

function hashSeed(seed?: string): number {
  if (!seed) return 0;
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

class BakeryVoiceEngine {
  private lastBlipMs = 0;

  constructor() {
    if (this.isSpeechSupported()) {
      try {
        // Precargar lista de voces del navegador para ES/EN
        window.speechSynthesis.getVoices();
      } catch {
        // Ignorar si el navegador bloquea el acceso inicial
      }
    }
  }

  public isSpeechSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  }

  public getMode(): VoiceMode {
    return this.isSpeechSupported() ? 'speech' : 'blips';
  }

  /**
   * Emite un sonido corto de sílaba sincronizado con el texto letra por letra.
   */
  public playCharBlip(
    profile: VoiceProfileId,
    char: string,
    expression: VoiceExpression,
    voiceSeed?: string,
  ): void {
    if (soundEngine.isMuted() || soundEngine.getSfxVolume() <= 0.001) return;
    if (!char || /\s/.test(char)) return;

    const nowMs = performance.now();
    // Evita apilar demasiados blips si el texto avanza rápido
    if (nowMs - this.lastBlipMs < 46) return;
    this.lastBlipMs = nowMs;

    const spec = VOICE_SPECS[profile];
    const seedOffset = voiceSeed ? ((hashSeed(voiceSeed) % 7) - 3) * 0.025 : 0;

    // Variación musical determinista según letra
    const code = char.toLowerCase().charCodeAt(0);
    const semi = PENTATONIC_OFFSETS[code % PENTATONIC_OFFSETS.length];
    const noteRatio = Math.pow(2, semi / 12);

    // Modulación expresiva según la emoción actual
    let exprMult = 1.0;
    let glideMult = 1.04;
    if (expression === 'happy') {
      exprMult = 1.05;
      glideMult = 1.08;
    } else if (expression === 'surprised') {
      exprMult = 1.14;
      glideMult = 1.18;
    } else if (expression === 'challenging') {
      exprMult = 0.92;
      glideMult = 0.95;
    } else if (expression === 'celebrating') {
      exprMult = 1.11;
      glideMult = 1.14;
    }

    // Inflexión natural en signos de exclamación o pregunta
    if (char === '?' || char === '¿') {
      glideMult = 1.24;
    } else if (char === '!' || char === '¡') {
      exprMult *= 1.07;
      glideMult = 1.12;
    } else if (char === '.' || char === ',') {
      return;
    }

    const startFreq = spec.baseFreq * (1 + seedOffset) * exprMult * (0.94 + (noteRatio - 1) * 0.35);
    const endFreq = startFreq * glideMult;

    soundEngine.playCharacterVoiceBlip({
      baseFreq: startFreq,
      endFreq,
      waveform: spec.waveform,
      filterFreq: spec.filterFreq,
      durationSec: spec.durationSec,
      gainLevel: spec.gainLevel,
      harmonicGain: spec.harmonicGain,
    });
  }

  /**
   * Reproduce la frase completa con Web Speech API (en modo narrado),
   * respetando idioma ES/EN, silencio general y deslizador de volumen SFX.
   */
  public speakLine(
    text: string,
    lang: Language,
    profile: VoiceProfileId,
    expression: VoiceExpression,
    voiceSeed?: string,
    onStart?: () => void,
    onEnd?: () => void,
  ): boolean {
    if (!this.isSpeechSupported()) return false;
    if (soundEngine.isMuted() || soundEngine.getSfxVolume() <= 0.001) {
      onEnd?.();
      return false;
    }

    const cleanText = text.trim();
    if (!cleanText) {
      onEnd?.();
      return false;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const utter = new SpeechSynthesisUtterance(cleanText);
      const targetLang = lang === 'en' ? 'en-US' : 'es-ES';
      utter.lang = targetLang;
      utter.volume = Math.max(0, Math.min(1, soundEngine.getSfxVolume()));

      const spec = VOICE_SPECS[profile];
      const seedPitchDelta = voiceSeed ? ((hashSeed(voiceSeed) % 5) - 2) * 0.04 : 0;
      let exprPitch = 0;
      let exprRate = 0;
      if (expression === 'happy') {
        exprPitch = 0.06;
        exprRate = 0.03;
      } else if (expression === 'surprised') {
        exprPitch = 0.14;
        exprRate = 0.06;
      } else if (expression === 'challenging') {
        exprPitch = -0.08;
        exprRate = -0.02;
      } else if (expression === 'celebrating') {
        exprPitch = 0.12;
        exprRate = 0.06;
      }

      utter.pitch = Math.max(0.6, Math.min(1.65, spec.speechPitch + seedPitchDelta + exprPitch));
      utter.rate = Math.max(0.8, Math.min(1.3, spec.speechRate + exprRate));

      const voices = synth.getVoices();
      const langPrefix = lang === 'en' ? 'en' : 'es';
      const matchingVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (matchingVoices.length > 0) {
        // Selecciona una voz estable según perfil si hay varias disponibles
        const idx =
          profile === 'mentor'
            ? 0
            : profile === 'rival'
              ? matchingVoices.length > 1
                ? 1
                : 0
              : matchingVoices.length > 2
                ? 2
                : 0;
        utter.voice = matchingVoices[idx % matchingVoices.length];
      }

      utter.onstart = () => onStart?.();
      utter.onend = () => onEnd?.();
      utter.onerror = () => onEnd?.();

      synth.speak(utter);
      return true;
    } catch {
      onEnd?.();
      return false;
    }
  }

  public stopSpeech(): void {
    if (!this.isSpeechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignorar
    }
  }
}

export const voiceEngine = new BakeryVoiceEngine();

/**
 * @file cityMusicThemes.ts
 * @description Catálogo de 20 temas musicales ambientales relajados inspirados en la cultura
 * de cada ciudad/país de "Miga Mía". Diseñados con escalas suaves, tempos calmados (58-72 BPM)
 * y baja densidad armónica para sesiones largas sin fatiga auditiva en Android.
 */

export interface CityChordDef {
  bass: number;
  notes: readonly [number, number, number];
  melodyPool: readonly number[];
}

export type CityChordPattern = 'arpeggio' | 'bossa' | 'waltz' | 'pad';

export type CityAmbienceKind =
  | 'plaza_warm'
  | 'cafe_cozy'
  | 'zen_chime'
  | 'coastal_breeze'
  | 'rain_cozy'
  | 'alpine_air'
  | 'bazaar_evening';

export interface CityAmbienceProfile {
  kind: CityAmbienceKind;
  filterType: BiquadFilterType;
  filterHz: number;
  filterQ: number;
  bedGain: number;
  labelEs: string;
  labelEn: string;
}

export interface CityMusicTheme {
  code: string;
  bpm: number;
  filterHz: number;
  chordWave: OscillatorType;
  melodyWave: OscillatorType;
  pattern: CityChordPattern;
  swing: number; // 0..0.14 sutil desplazamiento en corcheas pares
  progression: readonly [CityChordDef, CityChordDef, CityChordDef, CityChordDef];
  phrases: readonly [
    readonly number[],
    readonly number[],
    readonly number[],
    readonly number[],
  ];
}

export const DEFAULT_COUNTRY_MUSIC_CODE = 'mx';

export const CITY_MUSIC_THEMES: Record<string, CityMusicTheme> = {
  // 🇲🇽 Ciudad de México: bolero / marimba acústica cálida en Fa Mayor
  mx: {
    code: 'mx',
    bpm: 64,
    filterHz: 1180,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.05,
    progression: [
      { bass: 174.61, notes: [261.63, 329.63, 440.0], melodyPool: [523.25, 587.33, 659.25, 698.46, 880.0] },
      { bass: 196.0, notes: [293.66, 349.23, 466.16], melodyPool: [587.33, 659.25, 698.46, 783.99, 880.0] },
      { bass: 130.81, notes: [233.08, 293.66, 392.0], melodyPool: [523.25, 587.33, 659.25, 783.99, 698.46] },
      { bass: 174.61, notes: [261.63, 349.23, 440.0], melodyPool: [440.0, 523.25, 659.25, 698.46, 587.33] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 2, 1, -1],
      [3, -1, 2, -1, 1, 2, -1, 0],
      [1, 2, -1, 4, -1, 3, 2, -1],
      [2, -1, 1, 0, -1, 2, 1, -1],
    ],
  },

  // 🇫🇷 París: café musette suave / vals luminoso del Sena
  fr: {
    code: 'fr',
    bpm: 66,
    filterHz: 1240,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'waltz',
    swing: 0.04,
    progression: [
      { bass: 174.61, notes: [261.63, 329.63, 440.0], melodyPool: [523.25, 659.25, 698.46, 783.99, 880.0] },
      { bass: 146.83, notes: [220.0, 261.63, 349.23], melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46] },
      { bass: 196.0, notes: [233.08, 293.66, 349.23], melodyPool: [587.33, 659.25, 698.46, 783.99, 880.0] },
      { bass: 130.81, notes: [233.08, 293.66, 392.0], melodyPool: [523.25, 587.33, 659.25, 783.99, 659.25] },
    ],
    phrases: [
      [2, -1, 3, 2, -1, 1, 0, -1],
      [4, -1, 3, -1, 2, 1, -1, 2],
      [1, 2, -1, 3, -1, 4, 2, -1],
      [3, -1, 2, 1, 0, -1, 1, -1],
    ],
  },

  // 🇯🇵 Tokio: lo-fi pentatónico sakura / koto suave
  jp: {
    code: 'jp',
    bpm: 60,
    filterHz: 1080,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'pad',
    swing: 0.02,
    progression: [
      { bass: 146.83, notes: [220.0, 277.18, 329.63], melodyPool: [587.33, 659.25, 739.99, 880.0, 987.77] },
      { bass: 123.47, notes: [220.0, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 739.99, 880.0] },
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 880.0] },
      { bass: 110.0, notes: [220.0, 293.66, 329.63], melodyPool: [440.0, 493.88, 587.33, 659.25, 739.99] },
    ],
    phrases: [
      [0, -1, 2, -1, 3, -1, 2, -1],
      [4, -1, -1, 3, 2, -1, 1, -1],
      [1, -1, 2, 3, -1, 4, -1, 2],
      [3, -1, 1, -1, 0, -1, 2, -1],
    ],
  },

  // 🇮🇹 Roma: sol mediterráneo / acústica suave en Sol Mayor
  it: {
    code: 'it',
    bpm: 66,
    filterHz: 1260,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.03,
    progression: [
      { bass: 196.0, notes: [246.94, 293.66, 369.99], melodyPool: [587.33, 659.25, 739.99, 783.99, 987.77] },
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 739.99, 783.99] },
      { bass: 130.81, notes: [246.94, 293.66, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 146.83, notes: [220.0, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 739.99, 659.25] },
    ],
    phrases: [
      [1, 2, -1, 3, -1, 2, 0, -1],
      [3, -1, 4, 2, -1, 1, 2, -1],
      [0, -1, 2, 3, -1, 4, -1, 2],
      [2, 1, -1, 0, -1, 2, 3, -1],
    ],
  },

  // 🇩🇪 Múnich: calma alpina acústica en Do Mayor
  de: {
    code: 'de',
    bpm: 62,
    filterHz: 1120,
    chordWave: 'triangle',
    melodyWave: 'triangle',
    pattern: 'waltz',
    swing: 0.0,
    progression: [
      { bass: 130.81, notes: [261.63, 329.63, 392.0], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 110.0, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 523.25, 587.33, 659.25, 783.99] },
      { bass: 174.61, notes: [261.63, 349.23, 440.0], melodyPool: [523.25, 587.33, 698.46, 783.99, 880.0] },
      { bass: 196.0, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 659.25] },
    ],
    phrases: [
      [0, -1, 2, -1, 3, 2, -1, 1],
      [2, -1, 1, 0, -1, 2, -1, 3],
      [3, -1, 4, -1, 2, 1, -1, 0],
      [1, -1, 2, 3, -1, 2, 0, -1],
    ],
  },

  // 🇦🇷 Buenos Aires: milonga/tango crepuscular suave en La menor
  ar: {
    code: 'ar',
    bpm: 63,
    filterHz: 1100,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'bossa',
    swing: 0.05,
    progression: [
      { bass: 110.0, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 493.88, 523.25, 659.25, 783.99] },
      { bass: 146.83, notes: [220.0, 261.63, 349.23], melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46] },
      { bass: 196.0, notes: [246.94, 293.66, 349.23], melodyPool: [493.88, 587.33, 659.25, 783.99, 698.46] },
      { bass: 130.81, notes: [246.94, 261.63, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 659.25] },
    ],
    phrases: [
      [2, -1, -1, 3, 2, -1, 1, -1],
      [3, -1, 2, 1, -1, 2, 0, -1],
      [1, 2, -1, 3, -1, 4, -1, 2],
      [3, -1, 2, -1, 1, 0, -1, 2],
    ],
  },

  // 🇧🇷 Río de Janeiro: bossa nova tibia y relajada
  br: {
    code: 'br',
    bpm: 68,
    filterHz: 1280,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'bossa',
    swing: 0.06,
    progression: [
      { bass: 174.61, notes: [220.0, 261.63, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 196.0, notes: [246.94, 293.66, 329.63], melodyPool: [587.33, 659.25, 783.99, 880.0, 698.46] },
      { bass: 196.0, notes: [233.08, 293.66, 349.23], melodyPool: [523.25, 587.33, 698.46, 783.99, 659.25] },
      { bass: 130.81, notes: [233.08, 293.66, 329.63], melodyPool: [440.0, 523.25, 587.33, 659.25, 783.99] },
    ],
    phrases: [
      [2, -1, 3, -1, 1, -1, 2, 3],
      [4, -1, 3, 2, -1, 1, -1, 2],
      [0, -1, 2, -1, 3, 4, -1, 2],
      [3, -1, 2, 1, -1, 0, 1, -1],
    ],
  },

  // 🇪🇸 Barcelona: brisa española mediterránea en Mi menor cálido
  es: {
    code: 'es',
    bpm: 64,
    filterHz: 1220,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.04,
    progression: [
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 739.99, 783.99] },
      { bass: 130.81, notes: [246.94, 261.63, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 110.0, notes: [246.94, 261.63, 329.63], melodyPool: [440.0, 493.88, 587.33, 659.25, 783.99] },
      { bass: 123.47, notes: [220.0, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 739.99, 587.33] },
    ],
    phrases: [
      [0, 1, -1, 2, -1, 3, 2, -1],
      [4, -1, 3, 2, -1, 1, 0, -1],
      [1, -1, 2, 3, -1, 4, 2, -1],
      [3, 2, -1, 1, -1, 0, 1, -1],
    ],
  },

  // 🇨🇦 Montreal: jazz invernal junto a la chimenea en Mib Mayor
  ca: {
    code: 'ca',
    bpm: 60,
    filterHz: 1060,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'pad',
    swing: 0.05,
    progression: [
      { bass: 155.56, notes: [233.08, 293.66, 392.0], melodyPool: [466.16, 523.25, 587.33, 698.46, 783.99] },
      { bass: 130.81, notes: [233.08, 293.66, 311.13], melodyPool: [466.16, 523.25, 587.33, 622.25, 783.99] },
      { bass: 103.83, notes: [207.65, 261.63, 392.0], melodyPool: [415.3, 466.16, 523.25, 622.25, 698.46] },
      { bass: 116.54, notes: [207.65, 261.63, 349.23], melodyPool: [466.16, 523.25, 587.33, 698.46, 622.25] },
    ],
    phrases: [
      [1, -1, 2, -1, 3, -1, 2, 0],
      [4, -1, 3, -1, 2, 1, -1, -1],
      [0, -1, 2, 3, -1, 4, -1, 2],
      [2, -1, 1, -1, 0, 1, -1, -1],
    ],
  },

  // 🇰🇷 Seúl: indie chillhop pastel en La Mayor
  kr: {
    code: 'kr',
    bpm: 64,
    filterHz: 1200,
    chordWave: 'sine',
    melodyWave: 'triangle',
    pattern: 'bossa',
    swing: 0.04,
    progression: [
      { bass: 110.0, notes: [220.0, 277.18, 415.3], melodyPool: [440.0, 554.37, 659.25, 739.99, 830.61] },
      { bass: 185.0, notes: [220.0, 277.18, 329.63], melodyPool: [493.88, 554.37, 659.25, 739.99, 880.0] },
      { bass: 146.83, notes: [220.0, 277.18, 369.99], melodyPool: [440.0, 493.88, 554.37, 659.25, 739.99] },
      { bass: 164.81, notes: [246.94, 277.18, 329.63], melodyPool: [493.88, 554.37, 659.25, 830.61, 659.25] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 4, 2, -1],
      [3, -1, 2, -1, 1, 2, -1, 0],
      [1, 2, -1, 4, -1, 3, 2, -1],
      [2, -1, 1, 0, -1, 2, -1, 1],
    ],
  },

  // 🇹🇷 Estambul: atardecer sereno del Bósforo en Re menor suave
  tr: {
    code: 'tr',
    bpm: 61,
    filterHz: 1120,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.03,
    progression: [
      { bass: 146.83, notes: [220.0, 261.63, 349.23], melodyPool: [587.33, 622.25, 698.46, 783.99, 880.0] },
      { bass: 155.56, notes: [233.08, 293.66, 392.0], melodyPool: [587.33, 622.25, 698.46, 783.99, 932.33] },
      { bass: 130.81, notes: [233.08, 293.66, 349.23], melodyPool: [523.25, 587.33, 698.46, 783.99, 622.25] },
      { bass: 146.83, notes: [220.0, 293.66, 349.23], melodyPool: [440.0, 523.25, 587.33, 622.25, 698.46] },
    ],
    phrases: [
      [0, 1, -1, 2, -1, 3, -1, 2],
      [4, -1, 3, 2, -1, 1, 0, -1],
      [1, -1, 2, -1, 3, 2, 1, -1],
      [2, -1, 1, 0, -1, 2, -1, 0],
    ],
  },

  // 🇲🇦 Marrakech: noche especiada tranquila del desierto
  ma: {
    code: 'ma',
    bpm: 60,
    filterHz: 1080,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.04,
    progression: [
      { bass: 164.81, notes: [246.94, 329.63, 392.0], melodyPool: [493.88, 523.25, 659.25, 698.46, 783.99] },
      { bass: 174.61, notes: [220.0, 261.63, 349.23], melodyPool: [523.25, 587.33, 659.25, 698.46, 880.0] },
      { bass: 196.0, notes: [246.94, 329.63, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 698.46] },
      { bass: 164.81, notes: [246.94, 293.66, 329.63], melodyPool: [440.0, 493.88, 523.25, 659.25, 587.33] },
    ],
    phrases: [
      [0, -1, 1, 2, -1, 3, -1, 2],
      [3, -1, 4, -1, 2, 1, -1, 0],
      [1, 2, -1, 3, -1, 2, 1, -1],
      [2, -1, 1, 0, -1, 1, -1, 2],
    ],
  },

  // 🇮🇳 Jaipur: calma raga pastel con bordón suave en Do
  in: {
    code: 'in',
    bpm: 59,
    filterHz: 1140,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'pad',
    swing: 0.02,
    progression: [
      { bass: 130.81, notes: [261.63, 329.63, 392.0], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 146.83, notes: [261.63, 329.63, 392.0], melodyPool: [587.33, 659.25, 783.99, 880.0, 1046.5] },
      { bass: 196.0, notes: [261.63, 329.63, 392.0], melodyPool: [523.25, 659.25, 783.99, 880.0, 783.99] },
      { bass: 130.81, notes: [261.63, 329.63, 392.0], melodyPool: [440.0, 523.25, 587.33, 659.25, 783.99] },
    ],
    phrases: [
      [0, -1, 1, 2, -1, 3, -1, 2],
      [4, -1, 3, -1, 2, 1, 0, -1],
      [1, -1, 2, 3, -1, 2, -1, 0],
      [2, 3, -1, 1, -1, 0, -1, 1],
    ],
  },

  // 🇦🇺 Sídney: mañana costera soleada en Re Mayor abierto
  au: {
    code: 'au',
    bpm: 67,
    filterHz: 1320,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'bossa',
    swing: 0.03,
    progression: [
      { bass: 146.83, notes: [220.0, 277.18, 369.99], melodyPool: [587.33, 659.25, 739.99, 880.0, 987.77] },
      { bass: 110.0, notes: [220.0, 277.18, 329.63], melodyPool: [493.88, 554.37, 659.25, 739.99, 880.0] },
      { bass: 123.47, notes: [220.0, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 739.99, 880.0] },
      { bass: 196.0, notes: [246.94, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 739.99, 659.25] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 4, -1, 2],
      [3, -1, 2, -1, 1, 2, -1, 0],
      [1, 2, -1, 3, -1, 4, 2, -1],
      [3, -1, 1, 2, -1, 0, -1, 1],
    ],
  },

  // 🇬🇧 Londres: piano cálido bajo llovizna acogedora en Sib Mayor
  gb: {
    code: 'gb',
    bpm: 59,
    filterHz: 1020,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'pad',
    swing: 0.02,
    progression: [
      { bass: 116.54, notes: [233.08, 293.66, 440.0], melodyPool: [466.16, 523.25, 587.33, 698.46, 783.99] },
      { bass: 196.0, notes: [233.08, 293.66, 349.23], melodyPool: [466.16, 523.25, 587.33, 698.46, 880.0] },
      { bass: 155.56, notes: [233.08, 293.66, 392.0], melodyPool: [466.16, 523.25, 587.33, 622.25, 783.99] },
      { bass: 174.61, notes: [233.08, 261.63, 349.23], melodyPool: [440.0, 466.16, 523.25, 587.33, 698.46] },
    ],
    phrases: [
      [1, -1, 2, -1, 3, -1, 2, -1],
      [4, -1, -1, 3, 2, -1, 1, -1],
      [0, -1, 2, -1, 3, 2, -1, 1],
      [2, -1, 1, 0, -1, -1, 1, -1],
    ],
  },

  // 🇬🇷 Atenas: horizonte luminoso del Egeo en Re mixolidio suave
  gr: {
    code: 'gr',
    bpm: 64,
    filterHz: 1240,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.03,
    progression: [
      { bass: 146.83, notes: [220.0, 293.66, 369.99], melodyPool: [587.33, 659.25, 739.99, 783.99, 880.0] },
      { bass: 130.81, notes: [246.94, 261.63, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 196.0, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 739.99] },
      { bass: 146.83, notes: [220.0, 293.66, 369.99], melodyPool: [440.0, 523.25, 587.33, 659.25, 739.99] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 2, 1, -1],
      [4, -1, 3, -1, 2, 1, 0, -1],
      [1, 2, -1, 3, -1, 4, 2, -1],
      [3, -1, 2, 1, -1, 0, 2, -1],
    ],
  },

  // 🇹🇭 Bangkok: noche tropical serena de marimba bambú en Sol pentatónico
  th: {
    code: 'th',
    bpm: 65,
    filterHz: 1190,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'bossa',
    swing: 0.03,
    progression: [
      { bass: 196.0, notes: [246.94, 293.66, 329.63], melodyPool: [493.88, 587.33, 659.25, 783.99, 880.0] },
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 987.77] },
      { bass: 130.81, notes: [261.63, 293.66, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 880.0] },
      { bass: 146.83, notes: [220.0, 293.66, 329.63], melodyPool: [440.0, 493.88, 587.33, 659.25, 783.99] },
    ],
    phrases: [
      [0, 1, -1, 3, -1, 2, 1, -1],
      [4, -1, 3, 2, -1, 1, -1, 0],
      [1, -1, 2, 3, -1, 4, 2, -1],
      [2, -1, 1, 0, -1, 1, 2, -1],
    ],
  },

  // 🇵🇹 Lisboa: fado acústico nostálgico y cálido del Atlántico
  pt: {
    code: 'pt',
    bpm: 60,
    filterHz: 1120,
    chordWave: 'triangle',
    melodyWave: 'sine',
    pattern: 'waltz',
    swing: 0.04,
    progression: [
      { bass: 110.0, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 523.25, 587.33, 659.25, 783.99] },
      { bass: 174.61, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 523.25, 659.25, 698.46, 880.0] },
      { bass: 146.83, notes: [220.0, 261.63, 349.23], melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46] },
      { bass: 164.81, notes: [220.0, 246.94, 329.63], melodyPool: [440.0, 493.88, 523.25, 659.25, 587.33] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 2, 1, -1],
      [4, -1, 3, -1, 2, 1, 0, -1],
      [1, 2, -1, 3, -1, 2, -1, 0],
      [2, -1, 1, 0, -1, 2, 1, -1],
    ],
  },

  // 🇸🇪 Estocolmo: ambiente nórdico cristalino fika
  se: {
    code: 'se',
    bpm: 58,
    filterHz: 1050,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'pad',
    swing: 0.0,
    progression: [
      { bass: 130.81, notes: [246.94, 293.66, 329.63], melodyPool: [523.25, 587.33, 659.25, 783.99, 987.77] },
      { bass: 123.47, notes: [246.94, 293.66, 369.99], melodyPool: [493.88, 587.33, 659.25, 783.99, 880.0] },
      { bass: 110.0, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 523.25, 587.33, 659.25, 783.99] },
      { bass: 174.61, notes: [220.0, 261.63, 329.63], melodyPool: [440.0, 523.25, 587.33, 659.25, 698.46] },
    ],
    phrases: [
      [1, -1, -1, 2, 3, -1, 2, -1],
      [4, -1, 3, -1, 1, -1, 2, -1],
      [0, -1, 2, -1, 3, -1, 1, -1],
      [2, -1, 1, -1, 0, -1, 2, -1],
    ],
  },

  // 🇵🇪 Cusco: brisa andina pentatónica suave (quena/charango cálido)
  pe: {
    code: 'pe',
    bpm: 62,
    filterHz: 1140,
    chordWave: 'sine',
    melodyWave: 'sine',
    pattern: 'arpeggio',
    swing: 0.02,
    progression: [
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [493.88, 587.33, 659.25, 783.99, 987.77] },
      { bass: 196.0, notes: [246.94, 293.66, 329.63], melodyPool: [493.88, 587.33, 659.25, 783.99, 880.0] },
      { bass: 146.83, notes: [220.0, 293.66, 329.63], melodyPool: [440.0, 493.88, 587.33, 659.25, 783.99] },
      { bass: 164.81, notes: [246.94, 293.66, 392.0], melodyPool: [440.0, 493.88, 587.33, 659.25, 783.99] },
    ],
    phrases: [
      [0, -1, 2, 3, -1, 2, -1, 1],
      [4, -1, 3, -1, 2, 1, 0, -1],
      [1, -1, 2, 3, -1, 2, 1, -1],
      [3, -1, 2, 1, -1, 0, -1, 1],
    ],
  },
};

export const CITY_AMBIENCE_PROFILES: Record<string, CityAmbienceProfile> = {
  mx: {
    kind: 'plaza_warm',
    filterType: 'lowpass',
    filterHz: 460,
    filterQ: 0.7,
    bedGain: 0.018,
    labelEs: 'Bolero cálido · Brisa de plaza',
    labelEn: 'Warm bolero · Plaza breeze',
  },
  fr: {
    kind: 'cafe_cozy',
    filterType: 'lowpass',
    filterHz: 420,
    filterQ: 0.65,
    bedGain: 0.017,
    labelEs: 'Vals del Sena · Café acogedor',
    labelEn: 'Seine waltz · Cozy café',
  },
  jp: {
    kind: 'zen_chime',
    filterType: 'bandpass',
    filterHz: 540,
    filterQ: 0.9,
    bedGain: 0.015,
    labelEs: 'Koto suave · Campanillas de brisa',
    labelEn: 'Soft koto · Gentle wind chimes',
  },
  it: {
    kind: 'cafe_cozy',
    filterType: 'lowpass',
    filterHz: 470,
    filterQ: 0.65,
    bedGain: 0.018,
    labelEs: 'Acústica romana · Terraza soleada',
    labelEn: 'Roman acoustic · Sunny terrace',
  },
  de: {
    kind: 'alpine_air',
    filterType: 'bandpass',
    filterHz: 480,
    filterQ: 0.85,
    bedGain: 0.016,
    labelEs: 'Calma alpina · Aire fresco',
    labelEn: 'Alpine calm · Crisp air',
  },
  ar: {
    kind: 'plaza_warm',
    filterType: 'lowpass',
    filterHz: 430,
    filterQ: 0.7,
    bedGain: 0.017,
    labelEs: 'Milonga suave · Tarde porteña',
    labelEn: 'Soft milonga · Evening breeze',
  },
  br: {
    kind: 'coastal_breeze',
    filterType: 'bandpass',
    filterHz: 560,
    filterQ: 0.75,
    bedGain: 0.02,
    labelEs: 'Bossa tibia · Brisa costera',
    labelEn: 'Warm bossa · Coastal breeze',
  },
  es: {
    kind: 'plaza_warm',
    filterType: 'lowpass',
    filterHz: 490,
    filterQ: 0.65,
    bedGain: 0.018,
    labelEs: 'Brisa mediterránea · Rambla cálida',
    labelEn: 'Mediterranean breeze · Warm rambla',
  },
  ca: {
    kind: 'alpine_air',
    filterType: 'lowpass',
    filterHz: 390,
    filterQ: 0.7,
    bedGain: 0.016,
    labelEs: 'Jazz invernal · Calidez de cabaña',
    labelEn: 'Winter jazz · Fireside warmth',
  },
  kr: {
    kind: 'zen_chime',
    filterType: 'bandpass',
    filterHz: 520,
    filterQ: 0.85,
    bedGain: 0.016,
    labelEs: 'Indie pastel · Brisa de Seúl',
    labelEn: 'Pastel indie · Seoul breeze',
  },
  tr: {
    kind: 'bazaar_evening',
    filterType: 'lowpass',
    filterHz: 440,
    filterQ: 0.7,
    bedGain: 0.018,
    labelEs: 'Atardecer del Bósforo · Bazar sereno',
    labelEn: 'Bosphorus dusk · Serene bazaar',
  },
  ma: {
    kind: 'bazaar_evening',
    filterType: 'lowpass',
    filterHz: 410,
    filterQ: 0.75,
    bedGain: 0.017,
    labelEs: 'Noche especiada · Patio sereno',
    labelEn: 'Spiced evening · Serene courtyard',
  },
  in: {
    kind: 'zen_chime',
    filterType: 'bandpass',
    filterHz: 500,
    filterQ: 0.85,
    bedGain: 0.016,
    labelEs: 'Raga suave · Mañana tranquila',
    labelEn: 'Gentle raga · Calm morning',
  },
  au: {
    kind: 'coastal_breeze',
    filterType: 'bandpass',
    filterHz: 600,
    filterQ: 0.7,
    bedGain: 0.02,
    labelEs: 'Mañana costera · Brisa marina',
    labelEn: 'Coastal morning · Sea breeze',
  },
  gb: {
    kind: 'rain_cozy',
    filterType: 'bandpass',
    filterHz: 760,
    filterQ: 0.65,
    bedGain: 0.024,
    labelEs: 'Piano cálido · Llovizna acogedora',
    labelEn: 'Warm piano · Cozy drizzle',
  },
  gr: {
    kind: 'coastal_breeze',
    filterType: 'bandpass',
    filterHz: 580,
    filterQ: 0.72,
    bedGain: 0.019,
    labelEs: 'Horizonte del Egeo · Brisa marina',
    labelEn: 'Aegean horizon · Sea breeze',
  },
  th: {
    kind: 'bazaar_evening',
    filterType: 'lowpass',
    filterHz: 470,
    filterQ: 0.68,
    bedGain: 0.018,
    labelEs: 'Marimba bambú · Noche tropical',
    labelEn: 'Bamboo marimba · Tropical night',
  },
  pt: {
    kind: 'coastal_breeze',
    filterType: 'bandpass',
    filterHz: 520,
    filterQ: 0.75,
    bedGain: 0.019,
    labelEs: 'Fado acústico · Brisa del Atlántico',
    labelEn: 'Acoustic fado · Atlantic breeze',
  },
  se: {
    kind: 'alpine_air',
    filterType: 'lowpass',
    filterHz: 410,
    filterQ: 0.7,
    bedGain: 0.015,
    labelEs: 'Ambiente fika · Calma nórdica',
    labelEn: 'Fika ambience · Nordic calm',
  },
  pe: {
    kind: 'alpine_air',
    filterType: 'bandpass',
    filterHz: 510,
    filterQ: 0.85,
    bedGain: 0.017,
    labelEs: 'Brisa andina · Quena serena',
    labelEn: 'Andean breeze · Serene flute',
  },
};

export function getCityMusicTheme(countryCode: string): CityMusicTheme {
  return CITY_MUSIC_THEMES[countryCode] ?? CITY_MUSIC_THEMES[DEFAULT_COUNTRY_MUSIC_CODE];
}

export function getCityAmbienceProfile(countryCode: string): CityAmbienceProfile {
  return CITY_AMBIENCE_PROFILES[countryCode] ?? CITY_AMBIENCE_PROFILES[DEFAULT_COUNTRY_MUSIC_CODE];
}

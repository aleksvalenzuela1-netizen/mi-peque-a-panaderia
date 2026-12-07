/**
 * @file worldCities.ts
 * @description Catálogo mundial de 20 ciudades/países para la progresión global de
 * "Boulangerie Sol". Cada país incluye textos bilingües (ES/EN), rival Maestro Panadero,
 * especialidad local y paleta/clima visual para transformar el entorno 3D al mudarse.
 */

import { CityDuelConfig, getBakeryExpansionMetrics } from '../types/bakery';

export type WeatherKind = 'clear' | 'petals' | 'rain' | 'snow' | 'golden';

export type CityVegetationStyle =
  | 'broadleaf'
  | 'sakura'
  | 'cypress'
  | 'palm'
  | 'pine';

export type CityLandmarkStyle =
  | 'fiesta'
  | 'parisian'
  | 'sakura_lane'
  | 'mediterranean'
  | 'bazaar'
  | 'tropical'
  | 'nordic';

export interface CityEnvironmentProfile {
  vegetationStyle: CityVegetationStyle;
  landmarkStyle: CityLandmarkStyle;
  groundTintHex: number;
  sidewalkTintHex: number;
  curbTintHex: number;
  streetTintHex: number;
  crosswalkTintHex: number;
  treeAccentHex: number;
  trunkTintHex: number;
  lampGlowHex: number;
  rimLightHex: number;
  sunAzimuthDeg: number;
  sunElevation: number;
  architectureTagEs: string;
  architectureTagEn: string;
  /** Márgenes interiores de seguridad propios del mapa para Primera Persona */
  fpWallInsetX: number;
  fpWallInsetBackZ: number;
  fpDoorInsetFrontZ: number;
  fpDefaultYaw: number;
  isoCamOffsetX: number;
  isoCamOffsetZ: number;
}

export interface CityMapInteriorBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  defaultYaw: number;
}

export type CityDemandFocus =
  | 'pan_dulce'
  | 'coffee_cafe'
  | 'artisan_crust'
  | 'pastry_vip'
  | 'bustling_street';

export interface CityMarketProfile {
  focus: CityDemandFocus;
  /** Multiplicador suave de afluencia de clientes (0.94 – 1.14) */
  trafficMult: number;
  /** Multiplicador de propinas locales (1.0 – 1.15) */
  tipMult: number;
  /** Segundos extra de paciencia en zonas relajadas (0 – 5) */
  patienceBonusSec: number;
  /** Sesgos suaves de preferencia al pedir (0 – 0.34) */
  sweetBias: number;
  coffeeBias: number;
  artisanBias: number;
  signatureBias: number;
  /** Colores de carrocería de vehículos urbanos locales (2 autos + 1 scooter/compacto) */
  vehicleColors: [number, number, number];
  /** Paleta de ropa de transeúntes ambientales lejanos */
  pedestrianCoats: [number, number, number];
  /** Velocidad relativa del tráfico callejero de la ciudad */
  streetPace: number;
  /** Descripción natural y breve del pulso comercial local */
  flavorSummaryEs: string;
  flavorSummaryEn: string;
}

export interface WorldTheme3D {
  skyHex: number;
  fogDensity: number;
  plasterHex: number;
  brickHex: number;
  roofMainHex: number;
  roofAltHex: number;
  neighborWalls: [number, number, number, number, number];
  foliageHex: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  weather: WeatherKind;
}

export interface WorldCityEntry {
  code: string;
  requiredLevel: number;
  stepDelta: number;
  cityEs: string;
  countryEs: string;
  cityEn: string;
  countryEn: string;
  climateEs: string;
  climateEn: string;
  specialtyEs: string;
  specialtyEn: string;
  badgeColor: string;
  rivalName: string;
  rivalTitleEs: string;
  rivalTitleEn: string;
  rivalQuoteEs: string;
  rivalQuoteEn: string;
  challengeTitleEs: string;
  challengeTitleEn: string;
  avatarPalette: CityDuelConfig['avatarPalette'];
  theme3D: WorldTheme3D;
}

export const STARTING_COUNTRY_CODE = 'mx';

/**
 * Escalón de niveles requerido respecto a la ciudad anterior:
 * Ciudad 1: inicio (0), Ciudad 2: +2, Ciudad 3: +4, Ciudad 4: +6, Ciudad 5: +8...
 */
export function getCityStepDelta(index: number): number {
  const safeIdx = Math.max(0, Math.floor(index));
  return safeIdx * 2;
}

/**
 * Meta de nivel acumulativa para desbloquear la ciudad en `index`:
 * 1, 3 (+2), 7 (+4), 13 (+6), 21 (+8), 31 (+10), 43 (+12)...
 */
export function getCityUnlockLevel(index: number): number {
  const safeIdx = Math.max(0, Math.floor(index));
  return 1 + safeIdx * (safeIdx + 1);
}

type RawWorldCityEntry = Omit<WorldCityEntry, 'requiredLevel' | 'stepDelta'>;

const RAW_WORLD_CITIES: RawWorldCityEntry[] = [
  {
    code: 'mx',
    cityEs: 'Ciudad de México',
    countryEs: 'México',
    cityEn: 'Mexico City',
    countryEn: 'Mexico',
    climateEs: 'Sol cálido del valle',
    climateEn: 'Warm valley sunshine',
    specialtyEs: 'Conchas tibias y pan dulce artesanal',
    specialtyEn: 'Warm conchas & artisan pan dulce',
    badgeColor: '#c95d2b',
    rivalName: 'Maestro Mateo Morales',
    rivalTitleEs: 'Guardián del Horno de Piedra',
    rivalTitleEn: 'Keeper of the Stone Oven',
    rivalQuoteEs:
      'En la capital el pan recién horneado conquista por aroma y corazón. ¡Demuestra tu sazón!',
    rivalQuoteEn:
      'In the capital, fresh bread wins hearts by aroma and craft. Show me your baking spirit!',
    challengeTitleEs: 'Desafío de la Plaza Mayor',
    challengeTitleEn: 'Grand Plaza Oven Trial',
    avatarPalette: {
      coatColor: '#fffdf9',
      apronColor: '#c95d2b',
      scarfColor: '#2a6f40',
      skinColor: '#e5b28c',
      hairColor: '#2d1c15',
    },
    theme3D: {
      skyHex: 0xe8d9c5,
      fogDensity: 0.017,
      plasterHex: 0xf4ead8,
      brickHex: 0x9b543b,
      roofMainHex: 0xc9735b,
      roofAltHex: 0x7d8a97,
      neighborWalls: [0xc5d8c0, 0xf4d8ba, 0xc7d8e8, 0xdfd0e8, 0xf4e3b8],
      foliageHex: 0x739c62,
      sunHex: 0xfff0d4,
      sunIntensity: 1.85,
      hemiSkyHex: 0xd9e8f5,
      hemiGroundHex: 0x8f6b4a,
      weather: 'clear',
    },
  },
  {
    code: 'fr',
    cityEs: 'París',
    countryEs: 'Francia',
    cityEn: 'Paris',
    countryEn: 'France',
    climateEs: 'Mañana luminosa del Sena',
    climateEn: 'Crisp Seine morning',
    specialtyEs: 'Baguettes crujientes y croissants hojaldrados',
    specialtyEn: 'Crisp baguettes & flaky croissants',
    badgeColor: '#3f628a',
    rivalName: 'Chef Marcel Dupuis',
    rivalTitleEs: 'Rey de la Masa Madre',
    rivalTitleEn: 'King of Sourdough',
    rivalQuoteEs:
      'En París una corteza sin crujido no merece vitrina. ¿Aguantarás el ritmo matutino?',
    rivalQuoteEn:
      'In Paris, a crust without crackle does not belong in the window. Can you keep up?',
    challengeTitleEs: 'Copa de Montmartre',
    challengeTitleEn: 'Montmartre Bakery Cup',
    avatarPalette: {
      coatColor: '#fffdf9',
      apronColor: '#3f628a',
      scarfColor: '#a8382c',
      skinColor: '#f5cbb0',
      hairColor: '#5b3922',
    },
    theme3D: {
      skyHex: 0xdce6f2,
      fogDensity: 0.016,
      plasterHex: 0xf6f1e6,
      brickHex: 0x8f6b58,
      roofMainHex: 0x5c6b7a,
      roofAltHex: 0x738291,
      neighborWalls: [0xede6da, 0xe2e7ee, 0xf2e8dc, 0xd8e0e8, 0xf3ead7],
      foliageHex: 0x678f5c,
      sunHex: 0xfff5e4,
      sunIntensity: 1.8,
      hemiSkyHex: 0xcfe2f7,
      hemiGroundHex: 0x7c6a5a,
      weather: 'clear',
    },
  },
  {
    code: 'jp',
    cityEs: 'Tokio',
    countryEs: 'Japón',
    cityEn: 'Tokyo',
    countryEn: 'Japan',
    climateEs: 'Brisa de cerezos en flor',
    climateEn: 'Cherry blossom breeze',
    specialtyEs: 'Shokupan esponjoso y melonpan dorado',
    specialtyEn: 'Fluffy shokupan & golden melonpan',
    badgeColor: '#c95c7c',
    rivalName: 'Maestro Kenji Sato',
    rivalTitleEs: 'Artesano de la Miga Perfecta',
    rivalTitleEn: 'Artisan of the Perfect Crumb',
    rivalQuoteEs:
      'Cada gramo y cada segundo cuentan en mi horno. Veamos la disciplina de tus manos.',
    rivalQuoteEn:
      'Every gram and every second counts in my oven. Show me the discipline of your hands.',
    challengeTitleEs: 'Duelo de Primavera Sakura',
    challengeTitleEn: 'Sakura Spring Duel',
    avatarPalette: {
      coatColor: '#fcfaf6',
      apronColor: '#36495c',
      scarfColor: '#d4748f',
      skinColor: '#f3d0b5',
      hairColor: '#221e21',
    },
    theme3D: {
      skyHex: 0xf4e3ea,
      fogDensity: 0.016,
      plasterHex: 0xfaf3ee,
      brickHex: 0x8f6756,
      roofMainHex: 0x5a5f6b,
      roofAltHex: 0x7d6b75,
      neighborWalls: [0xf7e1e8, 0xf2ebe1, 0xe3e8ef, 0xf5e5d8, 0xeadde8],
      foliageHex: 0xf2a7bd,
      sunHex: 0xfff2ee,
      sunIntensity: 1.85,
      hemiSkyHex: 0xf9dce8,
      hemiGroundHex: 0x8f736d,
      weather: 'petals',
    },
  },
  {
    code: 'it',
    cityEs: 'Roma',
    countryEs: 'Italia',
    cityEn: 'Rome',
    countryEn: 'Italy',
    climateEs: 'Sol dorado del Mediterráneo',
    climateEn: 'Golden Mediterranean sun',
    specialtyEs: 'Focaccia con romero y ciabatta rústica',
    specialtyEn: 'Rosemary focaccia & rustic ciabatta',
    badgeColor: '#c77c28',
    rivalName: 'Maestro Lorenzo Bellini',
    rivalTitleEs: 'Escultor del Brioche y la Focaccia',
    rivalTitleEn: 'Sculptor of Brioche & Focaccia',
    rivalQuoteEs:
      'En Roma horneamos con pasión desde el amanecer. ¿Podrás igualar el calor de mi forno?',
    rivalQuoteEn:
      'In Rome we bake with passion from dawn. Can you match the heat of my forno?',
    challengeTitleEs: 'Torneo del Forno Romano',
    challengeTitleEn: 'Roman Forno Tournament',
    avatarPalette: {
      coatColor: '#fffaf2',
      apronColor: '#2f6a48',
      scarfColor: '#b84336',
      skinColor: '#eab794',
      hairColor: '#4a362a',
    },
    theme3D: {
      skyHex: 0xf3dec2,
      fogDensity: 0.016,
      plasterHex: 0xf7e3c3,
      brickHex: 0xb66341,
      roofMainHex: 0xc25f3f,
      roofAltHex: 0xaa6c45,
      neighborWalls: [0xf3cfa4, 0xefdcb8, 0xe8bfa2, 0xf2e0c4, 0xd8d3b5],
      foliageHex: 0x6c8c4c,
      sunHex: 0xffe4b3,
      sunIntensity: 1.98,
      hemiSkyHex: 0xfbe5c8,
      hemiGroundHex: 0x996d46,
      weather: 'golden',
    },
  },
  {
    code: 'de',
    cityEs: 'Múnich',
    countryEs: 'Alemania',
    cityEn: 'Munich',
    countryEn: 'Germany',
    climateEs: 'Aire fresco alpino',
    climateEn: 'Crisp alpine air',
    specialtyEs: 'Pretzels crujientes y panes de centeno',
    specialtyEn: 'Crusty pretzels & hearty rye loaves',
    badgeColor: '#4f7350',
    rivalName: 'Maestra Greta Hoffman',
    rivalTitleEs: 'Reina del Centeno y el Pretzel',
    rivalTitleEn: 'Queen of Rye & Pretzels',
    rivalQuoteEs:
      'La precisión bávara no admite errores de temperatura. ¡Enciende tus hornos!',
    rivalQuoteEn:
      'Bavarian precision allows zero temperature mistakes. Fire up your ovens!',
    challengeTitleEs: 'Prueba del Horno Bávaro',
    challengeTitleEn: 'Bavarian Hearth Trial',
    avatarPalette: {
      coatColor: '#f8f5ef',
      apronColor: '#4f7350',
      scarfColor: '#c98827',
      skinColor: '#f7d5bc',
      hairColor: '#c29049',
    },
    theme3D: {
      skyHex: 0xdbe6de,
      fogDensity: 0.018,
      plasterHex: 0xf3eee3,
      brickHex: 0x8c563c,
      roofMainHex: 0xa64e3d,
      roofAltHex: 0x616b62,
      neighborWalls: [0xdfe7d7, 0xf0e6ce, 0xd6e0e6, 0xebdfd2, 0xe8e5c5],
      foliageHex: 0x567d4f,
      sunHex: 0xfcf2dc,
      sunIntensity: 1.72,
      hemiSkyHex: 0xd4e5e8,
      hemiGroundHex: 0x7a6b54,
      weather: 'clear',
    },
  },
  {
    code: 'ar',
    cityEs: 'Buenos Aires',
    countryEs: 'Argentina',
    cityEn: 'Buenos Aires',
    countryEn: 'Argentina',
    climateEs: 'Tarde templada porteña',
    climateEn: 'Mild River Plate afternoon',
    specialtyEs: 'Medialunas de manteca y facturas dulces',
    specialtyEn: 'Butter medialunas & sweet pastries',
    badgeColor: '#4784b5',
    rivalName: 'Maestra Lucía Valdés',
    rivalTitleEs: 'Virtuosa de la Medialuna',
    rivalTitleEn: 'Virtuoso of Medialunas',
    rivalQuoteEs:
      'Acá las medialunas salen doradas y brillantes o no salen. ¡Mostrá tu oficio!',
    rivalQuoteEn:
      'Here medialunas come out glossy and golden or not at all. Show your craft!',
    challengeTitleEs: 'Copa Porteña de Pastelería',
    challengeTitleEn: 'Buenos Aires Pastry Cup',
    avatarPalette: {
      coatColor: '#fdf8f0',
      apronColor: '#3f6e8c',
      scarfColor: '#d49a2c',
      skinColor: '#f1c2a0',
      hairColor: '#2d1c16',
    },
    theme3D: {
      skyHex: 0xdde9f5,
      fogDensity: 0.016,
      plasterHex: 0xf6ede3,
      brickHex: 0xa35a4b,
      roofMainHex: 0xb86d57,
      roofAltHex: 0x6a7d8f,
      neighborWalls: [0xf2d2d5, 0xd0e2f0, 0xf4e3be, 0xdbe7d5, 0xe6d6eb],
      foliageHex: 0x77916d,
      sunHex: 0xfff0d6,
      sunIntensity: 1.88,
      hemiSkyHex: 0xcbe3fa,
      hemiGroundHex: 0x876a55,
      weather: 'clear',
    },
  },
  {
    code: 'br',
    cityEs: 'Río de Janeiro',
    countryEs: 'Brasil',
    cityEn: 'Rio de Janeiro',
    countryEn: 'Brazil',
    climateEs: 'Sol tropical costero',
    climateEn: 'Sunny tropical coast',
    specialtyEs: 'Pão de queijo y panes de coco tibios',
    specialtyEn: 'Warm pão de queijo & coconut rolls',
    badgeColor: '#2a8c5a',
    rivalName: 'Chef Rafael Costa',
    rivalTitleEs: 'Estrella del Horno Carioca',
    rivalTitleEn: 'Star of the Carioca Oven',
    rivalQuoteEs:
      'Con este ritmo alegre los clientes llegan en oleadas. ¡Mantén la bandeja llena!',
    rivalQuoteEn:
      'With this lively beat, customers arrive in waves. Keep every tray full!',
    challengeTitleEs: 'Festival Dorado de Copacabana',
    challengeTitleEn: 'Copacabana Golden Festival',
    avatarPalette: {
      coatColor: '#fffdf7',
      apronColor: '#2a8c5a',
      scarfColor: '#e6b12e',
      skinColor: '#d69b72',
      hairColor: '#241812',
    },
    theme3D: {
      skyHex: 0xd9f0ee,
      fogDensity: 0.015,
      plasterHex: 0xfbf4dc,
      brickHex: 0xb86d42,
      roofMainHex: 0xd17947,
      roofAltHex: 0x4b8f8c,
      neighborWalls: [0xf7e39c, 0xc3e8dd, 0xf7cfa8, 0xc7e3f5, 0xf2d4d2],
      foliageHex: 0x458f48,
      sunHex: 0xfff3c4,
      sunIntensity: 2.0,
      hemiSkyHex: 0xbceef2,
      hemiGroundHex: 0x8f744c,
      weather: 'golden',
    },
  },
  {
    code: 'es',
    cityEs: 'Barcelona',
    countryEs: 'España',
    cityEn: 'Barcelona',
    countryEn: 'Spain',
    climateEs: 'Brisa luminosa mediterránea',
    climateEn: 'Bright Mediterranean breeze',
    specialtyEs: 'Ensaimadas, coca dulce y pan de payés',
    specialtyEn: 'Ensaimadas, sweet coca & country loaves',
    badgeColor: '#c94c38',
    rivalName: 'Maestra Carmen Vidal',
    rivalTitleEs: 'Dama del Pan de Payés',
    rivalTitleEn: 'Lady of Country Bread',
    rivalQuoteEs:
      'En Barcelona el arte está hasta en el glaseado. ¡Sorpréndeme en este duelo!',
    rivalQuoteEn:
      'In Barcelona, artistry shines even in the glaze. Surprise me in this duel!',
    challengeTitleEs: 'Reto Modernista de Obradores',
    challengeTitleEn: 'Modernist Bakers Challenge',
    avatarPalette: {
      coatColor: '#fffaf2',
      apronColor: '#c94c38',
      scarfColor: '#e3a634',
      skinColor: '#ecc09e',
      hairColor: '#3b241c',
    },
    theme3D: {
      skyHex: 0xefe3ce,
      fogDensity: 0.016,
      plasterHex: 0xf7ebd6,
      brickHex: 0xb86646,
      roofMainHex: 0xc96c44,
      roofAltHex: 0x4f7899,
      neighborWalls: [0xf4d8b3, 0xe8d9c5, 0xcfe1eb, 0xf0c9b8, 0xf2e4b8],
      foliageHex: 0x628c54,
      sunHex: 0xffebd0,
      sunIntensity: 1.94,
      hemiSkyHex: 0xdcebf7,
      hemiGroundHex: 0x946e4b,
      weather: 'clear',
    },
  },
  {
    code: 'ca',
    cityEs: 'Montreal',
    countryEs: 'Canadá',
    cityEn: 'Montreal',
    countryEn: 'Canada',
    climateEs: 'Nieve suave de invierno',
    climateEn: 'Gentle winter snowfall',
    specialtyEs: 'Bagels al horno de leña y brioche de arce',
    specialtyEn: 'Wood-fired bagels & maple brioche',
    badgeColor: '#567896',
    rivalName: 'Chef Étienne Gagnon',
    rivalTitleEs: 'Maestro del Horno de Arce',
    rivalTitleEn: 'Master of the Maple Hearth',
    rivalQuoteEs:
      'Cuando nieva afuera, el olor a pan caliente vale oro. ¡Demuestra tu calidez!',
    rivalQuoteEn:
      'When it snows outside, the scent of warm bread is pure gold. Show your warmth!',
    challengeTitleEs: 'Duelo Invernal de Montreal',
    challengeTitleEn: 'Montreal Winter Duel',
    avatarPalette: {
      coatColor: '#f7f9fc',
      apronColor: '#8c312b',
      scarfColor: '#4c7091',
      skinColor: '#f6d0b8',
      hairColor: '#5a3b26',
    },
    theme3D: {
      skyHex: 0xdbe5f0,
      fogDensity: 0.02,
      plasterHex: 0xf2f4f7,
      brickHex: 0x8f4b3e,
      roofMainHex: 0x5c6c7d,
      roofAltHex: 0x7c8a99,
      neighborWalls: [0xe3e8ef, 0xe8d9cf, 0xd4dfe8, 0xede8e1, 0xdce6e0],
      foliageHex: 0xb7cfc7,
      sunHex: 0xebf3ff,
      sunIntensity: 1.68,
      hemiSkyHex: 0xd8e8fa,
      hemiGroundHex: 0x878d96,
      weather: 'snow',
    },
  },
  {
    code: 'kr',
    cityEs: 'Seúl',
    countryEs: 'Corea del Sur',
    cityEn: 'Seoul',
    countryEn: 'South Korea',
    climateEs: 'Primavera suave con pétalos',
    climateEn: 'Soft spring with drifting petals',
    specialtyEs: 'Pan de crema de leche y bollos de té verde',
    specialtyEn: 'Milk cream buns & matcha pastries',
    badgeColor: '#5f8778',
    rivalName: 'Maestra Ji-Hoon Park',
    rivalTitleEs: 'Innovadora del Hojaldre',
    rivalTitleEn: 'Puff Pastry Innovator',
    rivalQuoteEs:
      'En Seúl los clientes aman la estética y la velocidad. ¡Prepárate para competir!',
    rivalQuoteEn:
      'In Seoul, guests love both artistry and speed. Get ready to compete!',
    challengeTitleEs: 'Copa Artesanal de Seúl',
    challengeTitleEn: 'Seoul Artisan Cup',
    avatarPalette: {
      coatColor: '#fcfaf8',
      apronColor: '#5f8778',
      scarfColor: '#d98a7c',
      skinColor: '#f5d4bc',
      hairColor: '#211d24',
    },
    theme3D: {
      skyHex: 0xede6f0,
      fogDensity: 0.017,
      plasterHex: 0xf7f2eb,
      brickHex: 0x8c6e62,
      roofMainHex: 0x5a6875,
      roofAltHex: 0x73857b,
      neighborWalls: [0xdfe8e3, 0xf4dfd8, 0xe5dff0, 0xf2eadc, 0xd8e6ee],
      foliageHex: 0xedb2c6,
      sunHex: 0xfff4eb,
      sunIntensity: 1.82,
      hemiSkyHex: 0xe6e0f5,
      hemiGroundHex: 0x84766c,
      weather: 'petals',
    },
  },
  {
    code: 'tr',
    cityEs: 'Estambul',
    countryEs: 'Turquía',
    cityEn: 'Istanbul',
    countryEn: 'Turkey',
    climateEs: 'Atardecer dorado del Bósforo',
    climateEn: 'Golden Bosphorus dusk',
    specialtyEs: 'Simit de ajonjolí y hojaldres con miel',
    specialtyEn: 'Sesame simit & honeyed pastries',
    badgeColor: '#b87624',
    rivalName: 'Maestro Demir Kaya',
    rivalTitleEs: 'Señor del Simit Crujiente',
    rivalTitleEn: 'Lord of Crispy Simit',
    rivalQuoteEs:
      'Entre dos continentes solo triunfa el pan con carácter. ¡Veamos qué tienes!',
    rivalQuoteEn:
      'Between two continents, only bread with character triumphs. Show what you have!',
    challengeTitleEs: 'Desafío del Gran Bazar',
    challengeTitleEn: 'Grand Bazaar Challenge',
    avatarPalette: {
      coatColor: '#fdf7ec',
      apronColor: '#1f7078',
      scarfColor: '#d48d28',
      skinColor: '#e6b894',
      hairColor: '#2b1d17',
    },
    theme3D: {
      skyHex: 0xf2d9bc,
      fogDensity: 0.017,
      plasterHex: 0xf6e6ce,
      brickHex: 0xb35f3c,
      roofMainHex: 0xc2693e,
      roofAltHex: 0x3b7a82,
      neighborWalls: [0xf2d5b1, 0xc7e0e0, 0xebd1c0, 0xf5e3be, 0xd8d7c5],
      foliageHex: 0x6f8f54,
      sunHex: 0xffd9a3,
      sunIntensity: 1.95,
      hemiSkyHex: 0xfadcc0,
      hemiGroundHex: 0x996b45,
      weather: 'golden',
    },
  },
  {
    code: 'ma',
    cityEs: 'Marrakech',
    countryEs: 'Marruecos',
    cityEn: 'Marrakech',
    countryEn: 'Morocco',
    climateEs: 'Sol especiado del desierto',
    climateEn: 'Spiced desert sunshine',
    specialtyEs: 'Khobz dorado y pastelillos de almendra',
    specialtyEn: 'Golden khobz & almond pastries',
    badgeColor: '#b84c35',
    rivalName: 'Maestra Nadia Benali',
    rivalTitleEs: 'Alquimista de las Especias',
    rivalTitleEn: 'Alchemist of Spices',
    rivalQuoteEs:
      'El calor de Marrakech exige reflejos rápidos y precisión absoluta. ¡Adelante!',
    rivalQuoteEn:
      'The warmth of Marrakech demands sharp reflexes and exact timing. Begin!',
    challengeTitleEs: 'Duelo de la Medina Dorada',
    challengeTitleEn: 'Golden Medina Duel',
    avatarPalette: {
      coatColor: '#fcf5e8',
      apronColor: '#b84c35',
      scarfColor: '#d9a12b',
      skinColor: '#dba680',
      hairColor: '#241712',
    },
    theme3D: {
      skyHex: 0xf2d2b5,
      fogDensity: 0.017,
      plasterHex: 0xf0cdb0,
      brickHex: 0xb8593d,
      roofMainHex: 0xb85239,
      roofAltHex: 0x9e6340,
      neighborWalls: [0xeec1a4, 0xf2d4b1, 0xe8b59a, 0xf0dcb8, 0xd5c9b6],
      foliageHex: 0x6d8c4d,
      sunHex: 0xffd79e,
      sunIntensity: 2.02,
      hemiSkyHex: 0xfad6b8,
      hemiGroundHex: 0xa16944,
      weather: 'golden',
    },
  },
  {
    code: 'in',
    cityEs: 'Jaipur',
    countryEs: 'India',
    cityEn: 'Jaipur',
    countryEn: 'India',
    climateEs: 'Luz cálida de la Ciudad Rosa',
    climateEn: 'Warm Pink City glow',
    specialtyEs: 'Panes aromáticos de cardamomo y azafrán',
    specialtyEn: 'Cardamom & saffron aromatic bakes',
    badgeColor: '#c95e6a',
    rivalName: 'Chef Arjun Mehta',
    rivalTitleEs: 'Maestro del Azafrán',
    rivalTitleEn: 'Master of Saffron',
    rivalQuoteEs:
      'En Jaipur el aroma se percibe desde tres calles atrás. ¡Compite con elegancia!',
    rivalQuoteEn:
      'In Jaipur our aroma carries three streets away. Compete with grace!',
    challengeTitleEs: 'Copa del Palacio de los Vientos',
    challengeTitleEn: 'Palace of Winds Cup',
    avatarPalette: {
      coatColor: '#fff9f0',
      apronColor: '#c95e6a',
      scarfColor: '#e09a26',
      skinColor: '#cc9168',
      hairColor: '#1f1714',
    },
    theme3D: {
      skyHex: 0xf5d9cc,
      fogDensity: 0.016,
      plasterHex: 0xf5d6cc,
      brickHex: 0xc26a5b,
      roofMainHex: 0xc96b59,
      roofAltHex: 0xd49448,
      neighborWalls: [0xf3c6be, 0xf5d9b8, 0xebc2b8, 0xf7e1c4, 0xe8c9d4],
      foliageHex: 0x5d8c4a,
      sunHex: 0xffe2ba,
      sunIntensity: 1.98,
      hemiSkyHex: 0xfadbd0,
      hemiGroundHex: 0x9c6b50,
      weather: 'golden',
    },
  },
  {
    code: 'au',
    cityEs: 'Sídney',
    countryEs: 'Australia',
    cityEn: 'Sydney',
    countryEn: 'Australia',
    climateEs: 'Cielo despejado de bahía',
    climateEn: 'Clear harbor sky',
    specialtyEs: 'Pasteles de crema y masa madre costera',
    specialtyEn: 'Custard tarts & coastal sourdough',
    badgeColor: '#37829c',
    rivalName: 'Maestra Chloe Bennett',
    rivalTitleEs: 'Campeona de la Bahía',
    rivalTitleEn: 'Harbor Baking Champion',
    rivalQuoteEs:
      'Aquí servimos el primer café y el primer pan antes del alba. ¡A ver si me alcanzas!',
    rivalQuoteEn:
      'We serve our first coffee and loaf before sunrise. Let us see if you can keep up!',
    challengeTitleEs: 'Desafío de la Bahía Dorada',
    challengeTitleEn: 'Golden Harbor Challenge',
    avatarPalette: {
      coatColor: '#ffffff',
      apronColor: '#37829c',
      scarfColor: '#e09c38',
      skinColor: '#f2c8a8',
      hairColor: '#b88340',
    },
    theme3D: {
      skyHex: 0xd6edf7,
      fogDensity: 0.015,
      plasterHex: 0xf8f6f0,
      brickHex: 0xa67456,
      roofMainHex: 0x5e7d8f,
      roofAltHex: 0xb87654,
      neighborWalls: [0xf5f0e6, 0xd4eaf2, 0xf2e6d0, 0xd6e8df, 0xedf2f5],
      foliageHex: 0x5a8c66,
      sunHex: 0xfff8e6,
      sunIntensity: 1.96,
      hemiSkyHex: 0xc4e7fa,
      hemiGroundHex: 0x87745c,
      weather: 'clear',
    },
  },
  {
    code: 'gb',
    cityEs: 'Londres',
    countryEs: 'Reino Unido',
    cityEn: 'London',
    countryEn: 'United Kingdom',
    climateEs: 'Llovizna acogedora londinense',
    climateEn: 'Cozy London drizzle',
    specialtyEs: 'Scones con mermelada y tartas de té',
    specialtyEn: 'Jam scones & afternoon tea tarts',
    badgeColor: '#5c527a',
    rivalName: 'Chef Arthur Sterling',
    rivalTitleEs: 'Caballero de la Hora del Té',
    rivalTitleEn: 'Knight of Afternoon Tea',
    rivalQuoteEs:
      'Bajo la lluvia de Londres nada reconforta más que un bollo perfecto. ¡Demuestra tu clase!',
    rivalQuoteEn:
      'Under London rain, nothing comforts like a flawless pastry. Show your finesse!',
    challengeTitleEs: 'Copa Real de la Hora del Té',
    challengeTitleEn: 'Royal Tea-Time Cup',
    avatarPalette: {
      coatColor: '#f7f5f0',
      apronColor: '#4e426b',
      scarfColor: '#a83c3c',
      skinColor: '#f6d2bc',
      hairColor: '#8c7e74',
    },
    theme3D: {
      skyHex: 0xc9d4de,
      fogDensity: 0.022,
      plasterHex: 0xede8df,
      brickHex: 0x854438,
      roofMainHex: 0x515b66,
      roofAltHex: 0x67707a,
      neighborWalls: [0xe6dfd5, 0xd5dce3, 0xe8d9d3, 0xdce3dc, 0xe0dae6],
      foliageHex: 0x527551,
      sunHex: 0xe3ecf5,
      sunIntensity: 1.52,
      hemiSkyHex: 0xbccad6,
      hemiGroundHex: 0x6c665f,
      weather: 'rain',
    },
  },
  {
    code: 'gr',
    cityEs: 'Atenas',
    countryEs: 'Grecia',
    cityEn: 'Athens',
    countryEn: 'Greece',
    climateEs: 'Sol radiante del Egeo',
    climateEn: 'Radiant Aegean sunshine',
    specialtyEs: 'Tsoureki trenzado y hojaldres de miel',
    specialtyEn: 'Braided tsoureki & honey phyllo',
    badgeColor: '#2d73b8',
    rivalName: 'Maestra Elena Nikos',
    rivalTitleEs: 'Guardiana del Egeo',
    rivalTitleEn: 'Guardian of the Aegean',
    rivalQuoteEs:
      'Nuestros panes brillan bajo el sol azul de Grecia. ¿Estás listo para el reto?',
    rivalQuoteEn:
      'Our loaves shine beneath the blue skies of Greece. Are you ready for the trial?',
    challengeTitleEs: 'Duelo del Horizonte Azul',
    challengeTitleEn: 'Blue Horizon Duel',
    avatarPalette: {
      coatColor: '#ffffff',
      apronColor: '#2d73b8',
      scarfColor: '#e0a938',
      skinColor: '#edc29f',
      hairColor: '#2b1e19',
    },
    theme3D: {
      skyHex: 0xcfe8fa,
      fogDensity: 0.014,
      plasterHex: 0xfbfaf7,
      brickHex: 0x6c90b5,
      roofMainHex: 0x3b7ec2,
      roofAltHex: 0x5c96cc,
      neighborWalls: [0xfaf9f5, 0xe3f0fa, 0xf7f4ec, 0xdcebf7, 0xf2f0e8],
      foliageHex: 0x6d8f59,
      sunHex: 0xfff9e8,
      sunIntensity: 2.02,
      hemiSkyHex: 0xbfe3fc,
      hemiGroundHex: 0x8a7d6c,
      weather: 'clear',
    },
  },
  {
    code: 'th',
    cityEs: 'Bangkok',
    countryEs: 'Tailandia',
    cityEn: 'Bangkok',
    countryEn: 'Thailand',
    climateEs: 'Brisa cálida tropical',
    climateEn: 'Warm tropical breeze',
    specialtyEs: 'Bollos de pandan y pan tostado con crema',
    specialtyEn: 'Pandan buns & custard toast',
    badgeColor: '#9e6b24',
    rivalName: 'Chef Somchai Chaiya',
    rivalTitleEs: 'Maestro del Pandan Dorado',
    rivalTitleEn: 'Master of Golden Pandan',
    rivalQuoteEs:
      'En Bangkok el ritmo nunca se detiene y los clientes premian la rapidez. ¡Vamos!',
    rivalQuoteEn:
      'In Bangkok the rhythm never slows and guests reward quick hands. Let us go!',
    challengeTitleEs: 'Reto del Mercado Nocturno',
    challengeTitleEn: 'Night Market Challenge',
    avatarPalette: {
      coatColor: '#fffbf0',
      apronColor: '#2d7556',
      scarfColor: '#d99924',
      skinColor: '#dca57e',
      hairColor: '#1f1816',
    },
    theme3D: {
      skyHex: 0xebe3ca,
      fogDensity: 0.017,
      plasterHex: 0xf7eed8,
      brickHex: 0xa6633b,
      roofMainHex: 0xb8762c,
      roofAltHex: 0x2f755d,
      neighborWalls: [0xf4e3be, 0xd4e8dc, 0xf5d6bc, 0xede6cb, 0xdbe3cf],
      foliageHex: 0x4b8f4d,
      sunHex: 0xffebc2,
      sunIntensity: 1.94,
      hemiSkyHex: 0xe6eccf,
      hemiGroundHex: 0x8c704c,
      weather: 'golden',
    },
  },
  {
    code: 'pt',
    cityEs: 'Lisboa',
    countryEs: 'Portugal',
    cityEn: 'Lisbon',
    countryEn: 'Portugal',
    climateEs: 'Brisa dorada del Atlántico',
    climateEn: 'Golden Atlantic breeze',
    specialtyEs: 'Pastéis de nata y pan de alfarroba',
    specialtyEn: 'Pastéis de nata & artisan loaves',
    badgeColor: '#c98827',
    rivalName: 'Maestra Inês Ferreira',
    rivalTitleEs: 'Virtuosa del Pastel de Nata',
    rivalTitleEn: 'Virtuoso of Pastel de Nata',
    rivalQuoteEs:
      'El punto caramelizado exacto separa a un aprendiz de un verdadero maestro.',
    rivalQuoteEn:
      'The exact caramelized finish separates an apprentice from a true master.',
    challengeTitleEs: 'Copa de los Azulejos',
    challengeTitleEn: 'Azulejo Bakery Cup',
    avatarPalette: {
      coatColor: '#fffdf8',
      apronColor: '#366a94',
      scarfColor: '#d99c2b',
      skinColor: '#f0c3a1',
      hairColor: '#3d271c',
    },
    theme3D: {
      skyHex: 0xe2eaf2,
      fogDensity: 0.016,
      plasterHex: 0xf7f0df,
      brickHex: 0xb86d4b,
      roofMainHex: 0xc96949,
      roofAltHex: 0x4c789c,
      neighborWalls: [0xf5e2ad, 0xd2e3f0, 0xf2cfc2, 0xe8e5d8, 0xd6e6df],
      foliageHex: 0x628c56,
      sunHex: 0xfff1d6,
      sunIntensity: 1.9,
      hemiSkyHex: 0xd0e6fa,
      hemiGroundHex: 0x8f7154,
      weather: 'clear',
    },
  },
  {
    code: 'se',
    cityEs: 'Estocolmo',
    countryEs: 'Suecia',
    cityEn: 'Stockholm',
    countryEn: 'Sweden',
    climateEs: 'Nevada nórdica serena',
    climateEn: 'Serene Nordic snowfall',
    specialtyEs: 'Kanelbullar de canela y panes de cardamomo',
    specialtyEn: 'Cinnamon kanelbullar & cardamom buns',
    badgeColor: '#486d8a',
    rivalName: 'Maestro Astrid Lindqvist',
    rivalTitleEs: 'Leyenda del Fika y la Canela',
    rivalTitleEn: 'Legend of Fika & Cinnamon',
    rivalQuoteEs:
      'En Estocolmo la pausa del café es sagrada y el pan debe salir perfecto.',
    rivalQuoteEn:
      'In Stockholm, fika is sacred and every bun must come out flawless.',
    challengeTitleEs: 'Gran Duelo Nórdico Fika',
    challengeTitleEn: 'Nordic Fika Grand Duel',
    avatarPalette: {
      coatColor: '#f8fafc',
      apronColor: '#486d8a',
      scarfColor: '#d9a434',
      skinColor: '#f7d8c2',
      hairColor: '#d9ba73',
    },
    theme3D: {
      skyHex: 0xd9e4ee,
      fogDensity: 0.019,
      plasterHex: 0xf4eee2,
      brickHex: 0xa65c42,
      roofMainHex: 0x556470,
      roofAltHex: 0x8f4e3c,
      neighborWalls: [0xf2dc9e, 0xe8c9b8, 0xd6e3ed, 0xf0ebe1, 0xdde6de],
      foliageHex: 0xb9d1ca,
      sunHex: 0xedf4ff,
      sunIntensity: 1.72,
      hemiSkyHex: 0xd1e5f7,
      hemiGroundHex: 0x828891,
      weather: 'snow',
    },
  },
  {
    code: 'pe',
    cityEs: 'Cusco',
    countryEs: 'Perú',
    cityEn: 'Cusco',
    countryEn: 'Peru',
    climateEs: 'Sol puro de los Andes',
    climateEn: 'Crisp Andean sunshine',
    specialtyEs: 'Pan chuta tradicional y panes de quinua',
    specialtyEn: 'Traditional chuta & quinoa loaves',
    badgeColor: '#a84732',
    rivalName: 'Maestro Diego Quispe',
    rivalTitleEs: 'Heredero del Horno Andino',
    rivalTitleEn: 'Heir of the Andean Hearth',
    rivalQuoteEs:
      'A esta altura solo el verdadero oficio logra una miga dorada y esponjosa.',
    rivalQuoteEn:
      'At this altitude, only true mastery yields a golden, airy crumb.',
    challengeTitleEs: 'Desafío de la Cordillera',
    challengeTitleEn: 'Andean Highlands Challenge',
    avatarPalette: {
      coatColor: '#fcf8f0',
      apronColor: '#a84732',
      scarfColor: '#d99a26',
      skinColor: '#dba57e',
      hairColor: '#241914',
    },
    theme3D: {
      skyHex: 0xdfe8f2,
      fogDensity: 0.015,
      plasterHex: 0xf6efe3,
      brickHex: 0xa8553b,
      roofMainHex: 0xb8593c,
      roofAltHex: 0x8f553c,
      neighborWalls: [0xf3e8d8, 0xead8c3, 0xdbe3e8, 0xf0dfd1, 0xe8e2cc],
      foliageHex: 0x62854d,
      sunHex: 0xfff4d9,
      sunIntensity: 1.96,
      hemiSkyHex: 0xcce2f7,
      hemiGroundHex: 0x8c6b4d,
      weather: 'clear',
    },
  },
];

export const WORLD_CITIES: WorldCityEntry[] = RAW_WORLD_CITIES.map((city, idx) => ({
  ...city,
  requiredLevel: getCityUnlockLevel(idx),
  stepDelta: getCityStepDelta(idx),
}));

export const TOTAL_WORLD_COUNTRIES = WORLD_CITIES.length;

const CITY_ENVIRONMENT_PROFILES: Record<string, CityEnvironmentProfile> = {
  mx: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'fiesta',
    groundTintHex: 0xd9c7ad,
    sidewalkTintHex: 0xc9b79f,
    curbTintHex: 0xd6c6b2,
    streetTintHex: 0x9e9790,
    crosswalkTintHex: 0xfff3d6,
    treeAccentHex: 0xe87a38,
    trunkTintHex: 0x6f4e37,
    lampGlowHex: 0xffc66e,
    rimLightHex: 0xffd59e,
    sunAzimuthDeg: 38,
    sunElevation: 16.5,
    architectureTagEs: 'Plaza colonial y papel picado',
    architectureTagEn: 'Colonial plaza & papel picado',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0,
    isoCamOffsetZ: 0,
  },
  fr: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'parisian',
    groundTintHex: 0xc8c7c4,
    sidewalkTintHex: 0xb5b8bf,
    curbTintHex: 0xd2d4d8,
    streetTintHex: 0x868c96,
    crosswalkTintHex: 0xf8fafc,
    treeAccentHex: 0x8db57a,
    trunkTintHex: 0x5c4738,
    lampGlowHex: 0xffe4a8,
    rimLightHex: 0xcfe2ff,
    sunAzimuthDeg: 28,
    sunElevation: 15.8,
    architectureTagEs: 'Bulevar parisino y faroles de hierro',
    architectureTagEn: 'Parisian boulevard & wrought-iron lamps',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.25,
    isoCamOffsetZ: 0.1,
  },
  jp: {
    vegetationStyle: 'sakura',
    landmarkStyle: 'sakura_lane',
    groundTintHex: 0xd9d2d4,
    sidewalkTintHex: 0xcac3c7,
    curbTintHex: 0xded8dc,
    streetTintHex: 0x8a8791,
    crosswalkTintHex: 0xfff5f8,
    treeAccentHex: 0xffc7d9,
    trunkTintHex: 0x4a3533,
    lampGlowHex: 0xffb8a6,
    rimLightHex: 0xffd9e6,
    sunAzimuthDeg: 46,
    sunElevation: 15.5,
    architectureTagEs: 'Callejón sakura con faroles chochin',
    architectureTagEn: 'Sakura lane & chochin lanterns',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.25,
    isoCamOffsetZ: -0.1,
  },
  it: {
    vegetationStyle: 'cypress',
    landmarkStyle: 'mediterranean',
    groundTintHex: 0xdfd0b4,
    sidewalkTintHex: 0xd9c6a5,
    curbTintHex: 0xe6d7bc,
    streetTintHex: 0xaba092,
    crosswalkTintHex: 0xfff6e0,
    treeAccentHex: 0x8da665,
    trunkTintHex: 0x6b5039,
    lampGlowHex: 0xffc978,
    rimLightHex: 0xffe2b3,
    sunAzimuthDeg: 52,
    sunElevation: 17.0,
    architectureTagEs: 'Piazza de piedra travertino y cipreses',
    architectureTagEn: 'Travertine piazza & cypress trees',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: 0.15,
  },
  de: {
    vegetationStyle: 'pine',
    landmarkStyle: 'nordic',
    groundTintHex: 0xc7cbc3,
    sidewalkTintHex: 0xb7bdb4,
    curbTintHex: 0xcfd4cc,
    streetTintHex: 0x878d8b,
    crosswalkTintHex: 0xf7f9f5,
    treeAccentHex: 0x6d9964,
    trunkTintHex: 0x594230,
    lampGlowHex: 0xffd996,
    rimLightHex: 0xd6edd9,
    sunAzimuthDeg: 24,
    sunElevation: 15.2,
    architectureTagEs: 'Avenida alpina de madera y pinos',
    architectureTagEn: 'Alpine timber avenue & evergreens',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.2,
    isoCamOffsetZ: -0.1,
  },
  ar: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'fiesta',
    groundTintHex: 0xd1c8be,
    sidewalkTintHex: 0xc0bab4,
    curbTintHex: 0xd6d0c9,
    streetTintHex: 0x8d8e94,
    crosswalkTintHex: 0xfff8eb,
    treeAccentHex: 0x9c82c9,
    trunkTintHex: 0x614b3c,
    lampGlowHex: 0xffd68a,
    rimLightHex: 0xd6e8ff,
    sunAzimuthDeg: 35,
    sunElevation: 16.2,
    architectureTagEs: 'Vereda porteña con jacarandás',
    architectureTagEn: 'Buenos Aires sidewalk & jacarandas',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.1,
    isoCamOffsetZ: 0.1,
  },
  br: {
    vegetationStyle: 'palm',
    landmarkStyle: 'tropical',
    groundTintHex: 0xe3d8be,
    sidewalkTintHex: 0xd9d2c0,
    curbTintHex: 0xede6d5,
    streetTintHex: 0x999993,
    crosswalkTintHex: 0xfffbe8,
    treeAccentHex: 0x62b858,
    trunkTintHex: 0x856648,
    lampGlowHex: 0xffda78,
    rimLightHex: 0xbef5ea,
    sunAzimuthDeg: 48,
    sunElevation: 17.5,
    architectureTagEs: 'Malecón tropical de palmeras y sombrillas',
    architectureTagEn: 'Tropical boardwalk with palms & parasols',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.25,
    isoCamOffsetZ: 0.15,
  },
  es: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'parisian',
    groundTintHex: 0xdccbb2,
    sidewalkTintHex: 0xcfc0aa,
    curbTintHex: 0xe0d2bd,
    streetTintHex: 0x96918c,
    crosswalkTintHex: 0xfff6e5,
    treeAccentHex: 0x7da85e,
    trunkTintHex: 0x694d38,
    lampGlowHex: 0xffd082,
    rimLightHex: 0xffe4bd,
    sunAzimuthDeg: 44,
    sunElevation: 16.8,
    architectureTagEs: 'Rambla modernista y maceteros florales',
    architectureTagEn: 'Modernist rambla & floral planters',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.15,
    isoCamOffsetZ: 0.15,
  },
  ca: {
    vegetationStyle: 'pine',
    landmarkStyle: 'nordic',
    groundTintHex: 0xcfd9e3,
    sidewalkTintHex: 0xd8e1ea,
    curbTintHex: 0xeaf0f6,
    streetTintHex: 0x85909c,
    crosswalkTintHex: 0xffffff,
    treeAccentHex: 0xeaf4fa,
    trunkTintHex: 0x574437,
    lampGlowHex: 0xffe2a3,
    rimLightHex: 0xd4ebff,
    sunAzimuthDeg: 22,
    sunElevation: 14.5,
    architectureTagEs: 'Calle nevada de pinos y faroles cálidos',
    architectureTagEn: 'Snowy evergreen street & warm lanterns',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.2,
    isoCamOffsetZ: 0,
  },
  kr: {
    vegetationStyle: 'sakura',
    landmarkStyle: 'sakura_lane',
    groundTintHex: 0xd4cfd8,
    sidewalkTintHex: 0xc6c2cc,
    curbTintHex: 0xdcd8e2,
    streetTintHex: 0x878691,
    crosswalkTintHex: 0xfff7fa,
    treeAccentHex: 0xffd0e0,
    trunkTintHex: 0x4f3b3a,
    lampGlowHex: 0xffcf9e,
    rimLightHex: 0xe6d9ff,
    sunAzimuthDeg: 42,
    sunElevation: 15.8,
    architectureTagEs: 'Paseo de cerezos y faroles artesanales',
    architectureTagEn: 'Blossom promenade & craft lanterns',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: -0.1,
  },
  tr: {
    vegetationStyle: 'cypress',
    landmarkStyle: 'mediterranean',
    groundTintHex: 0xdec8aa,
    sidewalkTintHex: 0xd1b99a,
    curbTintHex: 0xe3cfaf,
    streetTintHex: 0x9c9082,
    crosswalkTintHex: 0xfff2d6,
    treeAccentHex: 0x7d9e59,
    trunkTintHex: 0x694d36,
    lampGlowHex: 0xffbf66,
    rimLightHex: 0xffd9a3,
    sunAzimuthDeg: 54,
    sunElevation: 16.0,
    architectureTagEs: 'Callejón del Bósforo con ánforas y cipreses',
    architectureTagEn: 'Bosphorus lane with amphorae & cypresses',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.15,
    isoCamOffsetZ: 0.1,
  },
  ma: {
    vegetationStyle: 'palm',
    landmarkStyle: 'bazaar',
    groundTintHex: 0xdfb996,
    sidewalkTintHex: 0xd6ad89,
    curbTintHex: 0xe8c4a2,
    streetTintHex: 0xa88b74,
    crosswalkTintHex: 0xfff0d4,
    treeAccentHex: 0x7ba356,
    trunkTintHex: 0x7d5a3c,
    lampGlowHex: 0xffb347,
    rimLightHex: 0xffcca3,
    sunAzimuthDeg: 58,
    sunElevation: 17.2,
    architectureTagEs: 'Medina ocre con arcos y faroles de latón',
    architectureTagEn: 'Ochre medina with arches & brass lanterns',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.25,
    isoCamOffsetZ: 0.1,
  },
  in: {
    vegetationStyle: 'palm',
    landmarkStyle: 'bazaar',
    groundTintHex: 0xe3c2b6,
    sidewalkTintHex: 0xd9b3a6,
    curbTintHex: 0xebc8bc,
    streetTintHex: 0xa18c87,
    crosswalkTintHex: 0xfff2de,
    treeAccentHex: 0x6ea352,
    trunkTintHex: 0x75543c,
    lampGlowHex: 0xffbf5e,
    rimLightHex: 0xffd2c7,
    sunAzimuthDeg: 55,
    sunElevation: 17.0,
    architectureTagEs: 'Avenida terracota con pilares ornamentales',
    architectureTagEn: 'Terracotta avenue with ornate pillars',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: 0.1,
  },
  au: {
    vegetationStyle: 'palm',
    landmarkStyle: 'tropical',
    groundTintHex: 0xdad5c7,
    sidewalkTintHex: 0xd1cdc2,
    curbTintHex: 0xe8e4da,
    streetTintHex: 0x8c9499,
    crosswalkTintHex: 0xffffff,
    treeAccentHex: 0x67ad73,
    trunkTintHex: 0x7d6247,
    lampGlowHex: 0xffe49e,
    rimLightHex: 0xbfe8ff,
    sunAzimuthDeg: 45,
    sunElevation: 17.4,
    architectureTagEs: 'Paseo marítimo luminoso con palmeras',
    architectureTagEn: 'Bright harbor boardwalk with palms',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: 0.15,
  },
  gb: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'parisian',
    groundTintHex: 0xb3b9bf,
    sidewalkTintHex: 0xa4acb3,
    curbTintHex: 0xc2c8ce,
    streetTintHex: 0x727a82,
    crosswalkTintHex: 0xf1f5f9,
    treeAccentHex: 0x648f60,
    trunkTintHex: 0x4c3c31,
    lampGlowHex: 0xffdc94,
    rimLightHex: 0xc4d9eb,
    sunAzimuthDeg: 20,
    sunElevation: 14.4,
    architectureTagEs: 'Esquina londinense con adoquín húmedo',
    architectureTagEn: 'London corner with damp cobblestone',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.25,
    isoCamOffsetZ: 0,
  },
  gr: {
    vegetationStyle: 'cypress',
    landmarkStyle: 'mediterranean',
    groundTintHex: 0xe3dfd5,
    sidewalkTintHex: 0xe8e5dc,
    curbTintHex: 0xf7f5ef,
    streetTintHex: 0x9da3ab,
    crosswalkTintHex: 0xffffff,
    treeAccentHex: 0x84a86c,
    trunkTintHex: 0x705842,
    lampGlowHex: 0xffe3a1,
    rimLightHex: 0xbde2ff,
    sunAzimuthDeg: 50,
    sunElevation: 17.6,
    architectureTagEs: 'Terraza encalada del Egeo y cipreses',
    architectureTagEn: 'Whitewashed Aegean terrace & cypresses',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: 0.1,
  },
  th: {
    vegetationStyle: 'palm',
    landmarkStyle: 'bazaar',
    groundTintHex: 0xd9ceb4,
    sidewalkTintHex: 0xcbc0a6,
    curbTintHex: 0xded4bc,
    streetTintHex: 0x918c82,
    crosswalkTintHex: 0xfff5db,
    treeAccentHex: 0x5ca858,
    trunkTintHex: 0x75593d,
    lampGlowHex: 0xffc866,
    rimLightHex: 0xffe8b0,
    sunAzimuthDeg: 47,
    sunElevation: 17.0,
    architectureTagEs: 'Mercado tropical de faroles dorados',
    architectureTagEn: 'Tropical market with golden lanterns',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0.2,
    isoCamOffsetZ: 0.1,
  },
  pt: {
    vegetationStyle: 'broadleaf',
    landmarkStyle: 'parisian',
    groundTintHex: 0xd9d2c3,
    sidewalkTintHex: 0xd4cec2,
    curbTintHex: 0xe6e0d5,
    streetTintHex: 0x8f9296,
    crosswalkTintHex: 0xfffaf0,
    treeAccentHex: 0x79a667,
    trunkTintHex: 0x634b38,
    lampGlowHex: 0xffd78a,
    rimLightHex: 0xd1e8ff,
    sunAzimuthDeg: 40,
    sunElevation: 16.5,
    architectureTagEs: 'Calzada lisboeta de piedra clara',
    architectureTagEn: 'Lisbon pale-stone calçada street',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.15,
    isoCamOffsetZ: 0.1,
  },
  se: {
    vegetationStyle: 'pine',
    landmarkStyle: 'nordic',
    groundTintHex: 0xd1dae3,
    sidewalkTintHex: 0xdbe3eb,
    curbTintHex: 0xedf2f7,
    streetTintHex: 0x869099,
    crosswalkTintHex: 0xffffff,
    treeAccentHex: 0xeef5fa,
    trunkTintHex: 0x594639,
    lampGlowHex: 0xffe09c,
    rimLightHex: 0xcfe7ff,
    sunAzimuthDeg: 25,
    sunElevation: 14.6,
    architectureTagEs: 'Muelle nórdico nevado y pinos escarchados',
    architectureTagEn: 'Snowy Nordic quay & frosted pines',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: -0.2,
    isoCamOffsetZ: -0.05,
  },
  pe: {
    vegetationStyle: 'pine',
    landmarkStyle: 'fiesta',
    groundTintHex: 0xd9cbb6,
    sidewalkTintHex: 0xcbbba4,
    curbTintHex: 0xded0bc,
    streetTintHex: 0x948c84,
    crosswalkTintHex: 0xfff4dc,
    treeAccentHex: 0x779c5b,
    trunkTintHex: 0x694d38,
    lampGlowHex: 0xffcb75,
    rimLightHex: 0xd9ecff,
    sunAzimuthDeg: 36,
    sunElevation: 17.2,
    architectureTagEs: 'Callejón empedrado andino y banderines',
    architectureTagEn: 'Andean stone alley & festive banners',
    fpWallInsetX: 0.64,
    fpWallInsetBackZ: 0.64,
    fpDoorInsetFrontZ: 0.84,
    fpDefaultYaw: 0,
    isoCamOffsetX: 0,
    isoCamOffsetZ: -0.05,
  },
};

export function getCityEnvironmentProfile(code: string): CityEnvironmentProfile {
  const key = String(code || STARTING_COUNTRY_CODE).toLowerCase();
  return CITY_ENVIRONMENT_PROFILES[key] ?? CITY_ENVIRONMENT_PROFILES.mx;
}

/**
 * Calcula los límites interiores seguros de Primera Persona respetando las dimensiones
 * exactas del mapa/ciudad actual y su nivel de ampliación para impedir salir a la calle
 * o atravesar paredes/ventanales.
 */
export function getCityMapInteriorBounds(
  countryCode: string,
  expansionLevel: number,
): CityMapInteriorBounds {
  const m = getBakeryExpansionMetrics(expansionLevel);
  const env = getCityEnvironmentProfile(countryCode);
  const minX = m.minX + env.fpWallInsetX;
  const maxX = m.maxX - env.fpWallInsetX;
  const minZ = m.minZ + env.fpWallInsetBackZ;
  const maxZ = m.maxZ - env.fpDoorInsetFrontZ;
  return {
    minX: Math.min(minX, 0),
    maxX: Math.max(maxX, 0),
    minZ: Math.min(minZ, 0),
    maxZ: Math.max(maxZ, 0.5),
    defaultYaw: env.fpDefaultYaw,
  };
}

const CITY_MARKET_PROFILES: Record<string, CityMarketProfile> = {
  mx: {
    focus: 'pan_dulce',
    trafficMult: 1.07,
    tipMult: 1.06,
    patienceBonusSec: 2,
    sweetBias: 0.3,
    coffeeBias: 0.18,
    artisanBias: 0.08,
    signatureBias: 0.22,
    vehicleColors: [0xe64980, 0xf5c84c, 0x22b8cf],
    pedestrianCoats: [0xe05d44, 0x2a8f7a, 0xd99b26],
    streetPace: 1.05,
    flavorSummaryEs: 'Antojo de pan dulce y café de olla · Flujo alegre',
    flavorSummaryEn: 'Strong sweet-bread & coffee cravings · Lively flow',
  },
  fr: {
    focus: 'artisan_crust',
    trafficMult: 1.02,
    tipMult: 1.12,
    patienceBonusSec: 2,
    sweetBias: 0.18,
    coffeeBias: 0.2,
    artisanBias: 0.32,
    signatureBias: 0.22,
    vehicleColors: [0x2c4260, 0xf4efe6, 0xa8383b],
    pedestrianCoats: [0x33475c, 0x8f4048, 0xb89668],
    streetPace: 0.96,
    flavorSummaryEs: 'Amor por baguettes, croissants y buenas propinas',
    flavorSummaryEn: 'High baguette & croissant demand · Generous tips',
  },
  jp: {
    focus: 'bustling_street',
    trafficMult: 1.14,
    tipMult: 1.06,
    patienceBonusSec: 1,
    sweetBias: 0.26,
    coffeeBias: 0.16,
    artisanBias: 0.14,
    signatureBias: 0.28,
    vehicleColors: [0xf7f7f9, 0xd94862, 0x5c7c99],
    pedestrianCoats: [0x3b4a5e, 0xd47a92, 0x64748b],
    streetPace: 1.15,
    flavorSummaryEs: 'Ritmo ágil con gran flujo y gusto por bollos suaves',
    flavorSummaryEn: 'Brisk foot traffic & craving for soft specialty buns',
  },
  it: {
    focus: 'coffee_cafe',
    trafficMult: 1.02,
    tipMult: 1.1,
    patienceBonusSec: 4,
    sweetBias: 0.14,
    coffeeBias: 0.32,
    artisanBias: 0.22,
    signatureBias: 0.2,
    vehicleColors: [0xc94a38, 0xf5ead2, 0x3b6e5c],
    pedestrianCoats: [0xa65336, 0x3b6e5c, 0xc79238],
    streetPace: 1.04,
    flavorSummaryEs: 'Cultura de espresso y sobremesa tranquila (+paciencia)',
    flavorSummaryEn: 'Espresso culture & relaxed dining (+patience)',
  },
  de: {
    focus: 'artisan_crust',
    trafficMult: 1.0,
    tipMult: 1.09,
    patienceBonusSec: 3,
    sweetBias: 0.12,
    coffeeBias: 0.16,
    artisanBias: 0.34,
    signatureBias: 0.22,
    vehicleColors: [0x3b5946, 0xe8e5dd, 0x4b5c73],
    pedestrianCoats: [0x456348, 0x7a4e32, 0x3b4d63],
    streetPace: 0.94,
    flavorSummaryEs: 'Pasión por panes rústicos y horneado tradicional',
    flavorSummaryEn: 'Hearty rustic loaves & steady neighborhood pace',
  },
  ar: {
    focus: 'pan_dulce',
    trafficMult: 1.05,
    tipMult: 1.08,
    patienceBonusSec: 3,
    sweetBias: 0.32,
    coffeeBias: 0.24,
    artisanBias: 0.1,
    signatureBias: 0.24,
    vehicleColors: [0x3b7cb8, 0xf2f0eb, 0x262b33],
    pedestrianCoats: [0x3c6b94, 0x8f4a5c, 0x5c6e58],
    streetPace: 1.02,
    flavorSummaryEs: 'Fiebre de facturas dulces y cafecito por la tarde',
    flavorSummaryEn: 'Afternoon sweet-pastry & café favorite',
  },
  br: {
    focus: 'bustling_street',
    trafficMult: 1.14,
    tipMult: 1.05,
    patienceBonusSec: 2,
    sweetBias: 0.24,
    coffeeBias: 0.22,
    artisanBias: 0.1,
    signatureBias: 0.26,
    vehicleColors: [0xf2b705, 0x1aa698, 0xf7f5eb],
    pedestrianCoats: [0x1ea36b, 0xeb9b28, 0x2b8cc4],
    streetPace: 1.12,
    flavorSummaryEs: 'Calle súper movida con oleadas alegres de clientes',
    flavorSummaryEn: 'Vibrant street with energetic customer waves',
  },
  es: {
    focus: 'coffee_cafe',
    trafficMult: 1.06,
    tipMult: 1.09,
    patienceBonusSec: 3,
    sweetBias: 0.24,
    coffeeBias: 0.24,
    artisanBias: 0.18,
    signatureBias: 0.22,
    vehicleColors: [0xd94e3b, 0xf5c94c, 0x3d7299],
    pedestrianCoats: [0xc9523c, 0x3b6e8c, 0xd49635],
    streetPace: 1.04,
    flavorSummaryEs: 'Paseo luminoso con demanda pareja de café y repostería',
    flavorSummaryEn: 'Sunny promenade with balanced coffee & pastry demand',
  },
  ca: {
    focus: 'coffee_cafe',
    trafficMult: 0.96,
    tipMult: 1.14,
    patienceBonusSec: 5,
    sweetBias: 0.22,
    coffeeBias: 0.3,
    artisanBias: 0.18,
    signatureBias: 0.22,
    vehicleColors: [0xa63832, 0xe8eef5, 0x42617d],
    pedestrianCoats: [0x8c342e, 0x3a5a78, 0x5c7361],
    streetPace: 0.88,
    flavorSummaryEs: 'Ambiente nevado acogedor · Buscan café caliente y propinas altas',
    flavorSummaryEn: 'Cozy winter pace · Hot coffee demand & warm tips',
  },
  kr: {
    focus: 'pastry_vip',
    trafficMult: 1.11,
    tipMult: 1.1,
    patienceBonusSec: 1,
    sweetBias: 0.3,
    coffeeBias: 0.24,
    artisanBias: 0.1,
    signatureBias: 0.26,
    vehicleColors: [0xf4f2f7, 0x628c7d, 0xd98a9e],
    pedestrianCoats: [0x587a6e, 0xc77389, 0x4b5563],
    streetPace: 1.12,
    flavorSummaryEs: 'Alto apetito por repostería fina, café y estética',
    flavorSummaryEn: 'High appetite for fine pastries & specialty coffee',
  },
  tr: {
    focus: 'pan_dulce',
    trafficMult: 1.09,
    tipMult: 1.08,
    patienceBonusSec: 2,
    sweetBias: 0.26,
    coffeeBias: 0.22,
    artisanBias: 0.2,
    signatureBias: 0.26,
    vehicleColors: [0xe6a12e, 0x267880, 0xf2e4cc],
    pedestrianCoats: [0x1f7078, 0xc97b2c, 0x993e38],
    streetPace: 1.08,
    flavorSummaryEs: 'Paso constante del bazar con antojo de panes dorados',
    flavorSummaryEn: 'Bustling bazaar footfall & golden-bake cravings',
  },
  ma: {
    focus: 'pan_dulce',
    trafficMult: 1.06,
    tipMult: 1.11,
    patienceBonusSec: 3,
    sweetBias: 0.28,
    coffeeBias: 0.2,
    artisanBias: 0.18,
    signatureBias: 0.28,
    vehicleColors: [0xc25438, 0xe8b548, 0x2e7d78],
    pedestrianCoats: [0xb84c35, 0x29736e, 0xc98b2c],
    streetPace: 1.0,
    flavorSummaryEs: 'Sabores especiados, pastelillos dulces y trato cálido',
    flavorSummaryEn: 'Spiced sweet pastries & warm generous guests',
  },
  in: {
    focus: 'bustling_street',
    trafficMult: 1.13,
    tipMult: 1.07,
    patienceBonusSec: 2,
    sweetBias: 0.28,
    coffeeBias: 0.2,
    artisanBias: 0.12,
    signatureBias: 0.28,
    vehicleColors: [0xd96674, 0xf0a830, 0x2c8c68],
    pedestrianCoats: [0xc95264, 0xd98e26, 0x2d7a5e],
    streetPace: 1.12,
    flavorSummaryEs: 'Avenida vibrante con mucha demanda de pan aromático',
    flavorSummaryEn: 'Lively avenue with brisk aromatic-bake demand',
  },
  au: {
    focus: 'coffee_cafe',
    trafficMult: 1.05,
    tipMult: 1.11,
    patienceBonusSec: 3,
    sweetBias: 0.18,
    coffeeBias: 0.34,
    artisanBias: 0.22,
    signatureBias: 0.2,
    vehicleColors: [0x3892b0, 0xf7f5ed, 0xe09634],
    pedestrianCoats: [0x2d7d99, 0xd48e32, 0x4f8a65],
    streetPace: 1.02,
    flavorSummaryEs: 'Obsesión por el café de especialidad y masa madre',
    flavorSummaryEn: 'Specialty coffee obsession & coastal sourdough',
  },
  gb: {
    focus: 'pastry_vip',
    trafficMult: 0.98,
    tipMult: 1.13,
    patienceBonusSec: 4,
    sweetBias: 0.28,
    coffeeBias: 0.26,
    artisanBias: 0.14,
    signatureBias: 0.24,
    vehicleColors: [0x23272e, 0xc93434, 0x3b546b],
    pedestrianCoats: [0x3f4759, 0x8f3338, 0x4b6352],
    streetPace: 0.94,
    flavorSummaryEs: 'Hora del té y tartas con clientes pacientes y buenas propinas',
    flavorSummaryEn: 'Tea-time tarts with patient guests & strong tips',
  },
  gr: {
    focus: 'coffee_cafe',
    trafficMult: 1.03,
    tipMult: 1.12,
    patienceBonusSec: 4,
    sweetBias: 0.24,
    coffeeBias: 0.26,
    artisanBias: 0.18,
    signatureBias: 0.24,
    vehicleColors: [0x2b75bd, 0xfaf9f5, 0x5696cf],
    pedestrianCoats: [0x2b73b8, 0xc78f32, 0x4e7a59],
    streetPace: 0.96,
    flavorSummaryEs: 'Ritmo soleado del Egeo · Café, miel y clientes sin prisa',
    flavorSummaryEn: 'Sunny Aegean pace · Coffee, honey bakes & patient guests',
  },
  th: {
    focus: 'bustling_street',
    trafficMult: 1.14,
    tipMult: 1.06,
    patienceBonusSec: 1,
    sweetBias: 0.3,
    coffeeBias: 0.22,
    artisanBias: 0.08,
    signatureBias: 0.28,
    vehicleColors: [0xe8a025, 0x268567, 0xd94c64],
    pedestrianCoats: [0x2b7a5e, 0xd48d24, 0xbf4d5f],
    streetPace: 1.14,
    flavorSummaryEs: 'Pulso de mercado activo · Gran demanda de pan dulce y crema',
    flavorSummaryEn: 'Active market energy · High sweet-bun & cream demand',
  },
  pt: {
    focus: 'pan_dulce',
    trafficMult: 1.04,
    tipMult: 1.1,
    patienceBonusSec: 3,
    sweetBias: 0.32,
    coffeeBias: 0.24,
    artisanBias: 0.14,
    signatureBias: 0.26,
    vehicleColors: [0xe6b029, 0x3b6e99, 0xf2ece1],
    pedestrianCoats: [0x35648c, 0xc7862c, 0x8f463c],
    streetPace: 0.98,
    flavorSummaryEs: 'Fanáticos del pastelito caramelizado y café de esquina',
    flavorSummaryEn: 'Caramelized pastry & neighborhood espresso lovers',
  },
  se: {
    focus: 'coffee_cafe',
    trafficMult: 0.96,
    tipMult: 1.15,
    patienceBonusSec: 5,
    sweetBias: 0.26,
    coffeeBias: 0.34,
    artisanBias: 0.14,
    signatureBias: 0.24,
    vehicleColors: [0x456e8f, 0xf2ede1, 0xd69e32],
    pedestrianCoats: [0x3d5c78, 0x9e5942, 0x4f6e62],
    streetPace: 0.88,
    flavorSummaryEs: 'Tradición fika · Roles de canela, café y propinas top',
    flavorSummaryEn: 'Fika tradition · Cinnamon buns, coffee & top tips',
  },
  pe: {
    focus: 'artisan_crust',
    trafficMult: 1.04,
    tipMult: 1.09,
    patienceBonusSec: 3,
    sweetBias: 0.2,
    coffeeBias: 0.18,
    artisanBias: 0.3,
    signatureBias: 0.28,
    vehicleColors: [0xb54834, 0xe8a832, 0x366d7a],
    pedestrianCoats: [0xa64432, 0xc98b24, 0x366873],
    streetPace: 0.98,
    flavorSummaryEs: 'Gusto por hogazas artesanales y panes tradicionales tibios',
    flavorSummaryEn: 'Love for artisan loaves & warm traditional bakes',
  },
};

export function getCityMarketProfile(code: string): CityMarketProfile {
  const key = String(code || STARTING_COUNTRY_CODE).toLowerCase();
  return CITY_MARKET_PROFILES[key] ?? CITY_MARKET_PROFILES.mx;
}

export function getWorldCityByCode(code: string): WorldCityEntry {
  return WORLD_CITIES.find((c) => c.code === code) ?? WORLD_CITIES[0];
}

export function isCityUnlockedAtLevel(code: string, level: number): boolean {
  const city = getWorldCityByCode(code);
  return Math.max(1, Math.floor(level)) >= city.requiredLevel;
}

export function getUnlockedCitiesForLevel(level: number): WorldCityEntry[] {
  const safeLv = Math.max(1, Math.floor(level));
  return WORLD_CITIES.filter((c) => c.requiredLevel <= safeLv);
}

export function getNextLockedCityForLevel(
  level: number,
): { city: WorldCityEntry; levelsRemaining: number } | null {
  const safeLv = Math.max(1, Math.floor(level));
  const next = WORLD_CITIES.find((c) => c.requiredLevel > safeLv);
  if (!next) return null;
  return {
    city: next,
    levelsRemaining: Math.max(1, next.requiredLevel - safeLv),
  };
}

/**
 * Elige la siguiente ciudad recién desbloqueada o desbloqueada aún no visitada
 * sin permitir viajar a ciudades que todavía requieren más nivel.
 */
export function pickNextRandomUnvisitedCity(
  visitedCountryCodes: string[],
  currentCountryCode: string,
  level = 999,
): WorldCityEntry {
  const visitedSet = new Set(visitedCountryCodes);
  const unlockedPool = getUnlockedCitiesForLevel(level);
  const unvisitedUnlocked = unlockedPool.filter((c) => !visitedSet.has(c.code));
  if (unvisitedUnlocked.length > 0) {
    return unvisitedUnlocked[0];
  }
  return getWorldCityByCode(currentCountryCode);
}

/**
 * Devuelve las ciudades candidatas para mudarse al abrir una nueva sucursal,
 * priorizando ciudades aún no conquistadas y excluyendo la ciudad actual.
 */
export function getRelocationCandidateCities(
  currentCountryCode: string,
  conqueredCountries: string[],
): WorldCityEntry[] {
  const conqueredSet = new Set(conqueredCountries);
  const others = WORLD_CITIES.filter((c) => c.code !== currentCountryCode);
  const unconquered = others.filter((c) => !conqueredSet.has(c.code));
  const conquered = others.filter((c) => conqueredSet.has(c.code));
  return [...unconquered, ...conquered];
}

interface LevelDuelTierSpec {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  durationSec: number;
  targetScore: number;
  rewardMoney: number;
  rewardTickets: number;
  nameEs: string;
  nameEn: string;
  objectiveEs: string;
  objectiveEn: string;
  isCityFinale?: boolean;
}

const LEVEL_DUEL_TIERS: LevelDuelTierSpec[] = [
  {
    tier: 1,
    durationSec: 35,
    targetScore: 680,
    rewardMoney: 280,
    rewardTickets: 0,
    nameEs: 'Hora Pico Matutina',
    nameEn: 'Morning Rush Bake & Serve',
    objectiveEs: 'Hornea y sirve panes básicos (Baguette, Croissant, Hogaza) al ritmo de la mañana.',
    objectiveEn: 'Bake and serve core morning breads (Baguette, Croissant, Loaf) under rush pressure.',
  },
  {
    tier: 2,
    durationSec: 38,
    targetScore: 980,
    rewardMoney: 480,
    rewardTickets: 0,
    nameEs: 'Salón de Café y Pan',
    nameEn: 'Seated Coffee & Bread Service',
    objectiveEs: 'Combina Brioche y café recién hecho con pedidos cronometrados para mesas satisfechas.',
    objectiveEn: 'Pair fresh Brioche and coffee in timed combos to keep seated guests delighted.',
  },
  {
    tier: 3,
    durationSec: 40,
    targetScore: 1280,
    rewardMoney: 760,
    rewardTickets: 1,
    nameEs: 'Defensa Nocturna Antirrobo',
    nameEn: 'Night-Shift Theft Defense',
    objectiveEs: 'Hornea de noche y activa la alarma al instante cuando aparezca un ladrón nocturno.',
    objectiveEn: 'Bake on the night shift and trigger the security alarm fast whenever a prowler strikes.',
  },
  {
    tier: 4,
    durationSec: 42,
    targetScore: 1620,
    rewardMoney: 1120,
    rewardTickets: 1,
    nameEs: 'Desafío de Catering Cronometrado',
    nameEn: 'Timed Catering Challenge',
    objectiveEs: 'Completa grandes bandejas de catering de 5 piezas contra reloj sin perder tu racha.',
    objectiveEn: 'Assemble large 5-item catering trays against the clock without breaking your streak.',
  },
  {
    tier: 5,
    durationSec: 44,
    targetScore: 1960,
    rewardMoney: 1540,
    rewardTickets: 2,
    nameEs: 'Exhibición Maestro Chocolatero',
    nameEn: 'Master Chocolatier Showcase',
    objectiveEs: 'Precisión milimétrica en el horno y combos de repostería fina y tartas de autor.',
    objectiveEn: 'Razor-thin oven timing paired with fine pastry and signature tart combinations.',
  },
  {
    tier: 6,
    durationSec: 48,
    targetScore: 2350,
    rewardMoney: 2200,
    rewardTickets: 3,
    nameEs: 'Gran Final de la Ciudad',
    nameEn: 'Full-Service City Finale',
    objectiveEs: 'Prueba definitiva: horneado experto, banquetes gourmet y defensa antirrobo en vivo.',
    objectiveEn: 'Ultimate showdown: precision baking, gourmet banquets, and live night-theft defense.',
    isCityFinale: true,
  },
];

/**
 * Construye la configuración del Duelo de Promoción de Nivel (Niveles 1–6)
 * combinando la dificultad escalada del nivel actual con el Maestro Panadero de la ciudad.
 */
export function buildCityChallengeForWorld(
  currentLevel: number,
  countryCode: string,
): CityDuelConfig {
  const safeLv = Math.max(1, Math.min(6, Math.floor(currentLevel)));
  const city = getWorldCityByCode(countryCode);
  const spec = LEVEL_DUEL_TIERS[safeLv - 1] ?? LEVEL_DUEL_TIERS[0];

  return {
    fromLevel: safeLv,
    targetLevel: spec.isCityFinale ? 6 : safeLv + 1,
    countryCode: city.code,
    cityName: city.cityEs,
    countryName: city.countryEs,
    rivalName: city.rivalName,
    rivalTitle: city.rivalTitleEs,
    rivalQuote: city.rivalQuoteEs,
    challengeTitle: city.challengeTitleEs,
    duelDurationSeconds: spec.durationSec,
    rivalTargetScore: spec.targetScore,
    rewardMoney: spec.rewardMoney,
    rewardTickets: spec.rewardTickets,
    duelTier: spec.tier,
    tierNameEs: spec.nameEs,
    tierNameEn: spec.nameEn,
    tierObjectiveEs: spec.objectiveEs,
    tierObjectiveEn: spec.objectiveEn,
    isCityFinale: Boolean(spec.isCityFinale),
    avatarPalette: city.avatarPalette,
  };
}

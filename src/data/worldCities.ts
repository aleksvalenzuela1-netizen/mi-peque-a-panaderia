/**
 * @file worldCities.ts
 * @description Catálogo mundial de 20 ciudades/países para la progresión global de
 * "Boulangerie Sol". Cada país incluye textos bilingües (ES/EN), rival Maestro Panadero,
 * especialidad local y paleta/clima visual para transformar el entorno 3D al mudarse.
 */

import { CityDuelConfig } from '../types/bakery';

export type WeatherKind = 'clear' | 'petals' | 'rain' | 'snow' | 'golden';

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

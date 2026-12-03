/**
 * @file bakeryCast.ts
 * @description Elenco unificado de 25 personajes variados (clientes habituales, frecuentes
 * y críticos VIP) vinculados progresivamente a los niveles y ciudades del mapa mundial.
 * Reutilizado por la pantalla de carga inicial, el mapa de ciudades y la simulación 3D.
 */

import { CustomerTier } from '../types/bakery';
import { getWorldCityByCode } from './worldCities';

export type CastHairStyle = 'short' | 'bob' | 'bun' | 'curly' | 'long' | 'part';
export type CastAccessory =
  | 'none'
  | 'beret'
  | 'cap'
  | 'glasses'
  | 'monocle'
  | 'scarf'
  | 'chef'
  | 'sunhat'
  | 'bowtie'
  | 'bag';

export interface CastCharacterSpec {
  id: number;
  nameEs: string;
  nameEn: string;
  roleEs: string;
  roleEn: string;
  cityCode: string;
  unlockLevel: number;
  tier: CustomerTier;
  x: number;
  y: number;
  scale: number;
  layer: 'a' | 'b';
  skin: string;
  hair: string;
  coat: string;
  accent: string;
  hairStyle: CastHairStyle;
  accessory: CastAccessory;
}

function hexStringToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0x3b82f6;
}

export function getCastCoatHexNum(char: CastCharacterSpec): number {
  return hexStringToNumber(char.coat);
}

export function getCastHairHexNum(char: CastCharacterSpec): number {
  return hexStringToNumber(char.hair);
}

export const BAKERY_CAST: readonly CastCharacterSpec[] = [
  // Etapa 1 · Ciudad de México (Nv. 1-2)
  {
    id: 1,
    nameEs: 'Tomás',
    nameEn: 'Tomas',
    roleEs: 'Vecino madrugador',
    roleEn: 'Early-bird neighbor',
    cityCode: 'mx',
    unlockLevel: 1,
    tier: 'regular',
    x: 24,
    y: 74,
    scale: 0.56,
    layer: 'a',
    skin: '#F4C7A1',
    hair: '#3B2314',
    coat: '#D9534F',
    accent: '#FFE2B3',
    hairStyle: 'short',
    accessory: 'cap',
  },
  {
    id: 2,
    nameEs: 'Valeria',
    nameEn: 'Valeria',
    roleEs: 'Lectora de café',
    roleEn: 'Café bookworm',
    cityCode: 'mx',
    unlockLevel: 1,
    tier: 'regular',
    x: 52,
    y: 66,
    scale: 0.58,
    layer: 'b',
    skin: '#B97D56',
    hair: '#1E1612',
    coat: '#1D8A84',
    accent: '#FFD670',
    hairStyle: 'curly',
    accessory: 'glasses',
  },
  {
    id: 3,
    nameEs: 'Emilio',
    nameEn: 'Emilio',
    roleEs: 'Ciclista del barrio',
    roleEn: 'Local cyclist',
    cityCode: 'mx',
    unlockLevel: 2,
    tier: 'frequent',
    x: 118,
    y: 132,
    scale: 0.74,
    layer: 'a',
    skin: '#F7D2B5',
    hair: '#5C3824',
    coat: '#C44D47',
    accent: '#FFE5AC',
    hairStyle: 'short',
    accessory: 'bag',
  },

  // Etapa 2 · París (Nv. 3-5)
  {
    id: 4,
    nameEs: 'Camille',
    nameEn: 'Camille',
    roleEs: 'Pintora de Montmartre',
    roleEn: 'Montmartre painter',
    cityCode: 'fr',
    unlockLevel: 3,
    tier: 'frequent',
    x: 80,
    y: 60,
    scale: 0.58,
    layer: 'a',
    skin: '#FCE0C8',
    hair: '#9D4B28',
    coat: '#7C4D9C',
    accent: '#F8D488',
    hairStyle: 'bob',
    accessory: 'beret',
  },
  {
    id: 5,
    nameEs: 'Henri',
    nameEn: 'Henri',
    roleEs: 'Crítico del Sena',
    roleEn: 'Seine food critic',
    cityCode: 'fr',
    unlockLevel: 5,
    tier: 'critic',
    x: 138,
    y: 96,
    scale: 0.78,
    layer: 'a',
    skin: '#C88D66',
    hair: '#2A1B13',
    coat: '#2E6299',
    accent: '#FFD56A',
    hairStyle: 'part',
    accessory: 'monocle',
  },

  // Etapa 3 · Tokio (Nv. 7-10)
  {
    id: 6,
    nameEs: 'Haruka',
    nameEn: 'Haruka',
    roleEs: 'Amante del shokupan',
    roleEn: 'Shokupan enthusiast',
    cityCode: 'jp',
    unlockLevel: 7,
    tier: 'frequent',
    x: 109,
    y: 56,
    scale: 0.6,
    layer: 'b',
    skin: '#DDA378',
    hair: '#2C1B12',
    coat: '#C77B22',
    accent: '#FFF1D0',
    hairStyle: 'part',
    accessory: 'scarf',
  },
  {
    id: 7,
    nameEs: 'Ren',
    nameEn: 'Ren',
    roleEs: 'Maestro de té matcha',
    roleEn: 'Matcha tea artisan',
    cityCode: 'jp',
    unlockLevel: 10,
    tier: 'critic',
    x: 226,
    y: 49,
    scale: 0.58,
    layer: 'b',
    skin: '#C78A62',
    hair: '#251812',
    coat: '#2B7A78',
    accent: '#FDE49E',
    hairStyle: 'bob',
    accessory: 'glasses',
  },

  // Etapa 4 · Roma (Nv. 13-17)
  {
    id: 8,
    nameEs: 'Giulia',
    nameEn: 'Giulia',
    roleEs: 'Cantante de plaza',
    roleEn: 'Plaza singer',
    cityCode: 'it',
    unlockLevel: 13,
    tier: 'frequent',
    x: 167,
    y: 51,
    scale: 0.6,
    layer: 'b',
    skin: '#F8D2B4',
    hair: '#D9A441',
    coat: '#35669A',
    accent: '#F7D77E',
    hairStyle: 'long',
    accessory: 'sunhat',
  },
  {
    id: 9,
    nameEs: 'Matteo',
    nameEn: 'Matteo',
    roleEs: 'Catador de focaccia',
    roleEn: 'Focaccia taster',
    cityCode: 'it',
    unlockLevel: 17,
    tier: 'critic',
    x: 282,
    y: 53,
    scale: 0.6,
    layer: 'b',
    skin: '#A36B49',
    hair: '#191310',
    coat: '#546E9B',
    accent: '#FFD46E',
    hairStyle: 'part',
    accessory: 'bowtie',
  },

  // Etapa 5 · Múnich (Nv. 21)
  {
    id: 10,
    nameEs: 'Lukas',
    nameEn: 'Lukas',
    roleEs: 'Catador de pretzels',
    roleEn: 'Pretzel connoisseur',
    cityCode: 'de',
    unlockLevel: getWorldCityByCode('de').requiredLevel,
    tier: 'frequent',
    x: 194,
    y: 49,
    scale: 0.58,
    layer: 'a',
    skin: '#E5AE87',
    hair: '#4B2E1E',
    coat: '#A84457',
    accent: '#FFE0AE',
    hairStyle: 'short',
    accessory: 'chef',
  },

  // Etapa 6 · Buenos Aires (Nv. 31)
  {
    id: 11,
    nameEs: 'Julieta',
    nameEn: 'Julieta',
    roleEs: 'Fan de medialunas',
    roleEn: 'Medialuna fan',
    cityCode: 'ar',
    unlockLevel: getWorldCityByCode('ar').requiredLevel,
    tier: 'frequent',
    x: 253,
    y: 51,
    scale: 0.6,
    layer: 'a',
    skin: '#FBE1CC',
    hair: '#6A3A22',
    coat: '#C45B3B',
    accent: '#FFF0CB',
    hairStyle: 'curly',
    accessory: 'none',
  },

  // Etapa 7 · Río de Janeiro (Nv. 43)
  {
    id: 12,
    nameEs: 'Thiago',
    nameEn: 'Thiago',
    roleEs: 'Músico costero',
    roleEn: 'Coastal musician',
    cityCode: 'br',
    unlockLevel: getWorldCityByCode('br').requiredLevel,
    tier: 'regular',
    x: 138,
    y: 53,
    scale: 0.6,
    layer: 'a',
    skin: '#8C5638',
    hair: '#1A1310',
    coat: '#3E7B5A',
    accent: '#FFE6A8',
    hairStyle: 'bun',
    accessory: 'none',
  },

  // Etapa 8 · Barcelona (Nv. 57)
  {
    id: 13,
    nameEs: 'Núria',
    nameEn: 'Nuria',
    roleEs: 'Arquitecta dulce',
    roleEn: 'Pastry architect',
    cityCode: 'es',
    unlockLevel: getWorldCityByCode('es').requiredLevel,
    tier: 'frequent',
    x: 311,
    y: 56,
    scale: 0.6,
    layer: 'a',
    skin: '#F2C39C',
    hair: '#8B4223',
    coat: '#D4892A',
    accent: '#FFF3D4',
    hairStyle: 'bun',
    accessory: 'beret',
  },

  // Etapa 9 · Montreal (Nv. 73)
  {
    id: 14,
    nameEs: 'Chloé',
    nameEn: 'Chloe',
    roleEs: 'Patrona invernal',
    roleEn: 'Winter patron',
    cityCode: 'ca',
    unlockLevel: getWorldCityByCode('ca').requiredLevel,
    tier: 'regular',
    x: 340,
    y: 60,
    scale: 0.58,
    layer: 'b',
    skin: '#7F4D32',
    hair: '#1B1411',
    coat: '#B54263',
    accent: '#FFE4A3',
    hairStyle: 'long',
    accessory: 'scarf',
  },

  // Etapa 10 · Seúl (Nv. 91)
  {
    id: 15,
    nameEs: 'Minho',
    nameEn: 'Minho',
    roleEs: 'Fotógrafo culinario',
    roleEn: 'Food photographer',
    cityCode: 'kr',
    unlockLevel: getWorldCityByCode('kr').requiredLevel,
    tier: 'frequent',
    x: 368,
    y: 66,
    scale: 0.58,
    layer: 'a',
    skin: '#F6CFAF',
    hair: '#573624',
    coat: '#2E8B6E',
    accent: '#FBE094',
    hairStyle: 'short',
    accessory: 'cap',
  },

  // Etapa 11 · Estambul (Nv. 111)
  {
    id: 16,
    nameEs: 'Leyla',
    nameEn: 'Leyla',
    roleEs: 'Cronista del Bósforo',
    roleEn: 'Bosphorus chronicler',
    cityCode: 'tr',
    unlockLevel: getWorldCityByCode('tr').requiredLevel,
    tier: 'critic',
    x: 396,
    y: 74,
    scale: 0.56,
    layer: 'b',
    skin: '#D4986F',
    hair: '#C8B8A6',
    coat: '#6F5899',
    accent: '#FFE8B6',
    hairStyle: 'bun',
    accessory: 'glasses',
  },

  // Etapa 12 · Marrakech (Nv. 133)
  {
    id: 17,
    nameEs: 'Yasmine',
    nameEn: 'Yasmine',
    roleEs: 'Mercader de especias',
    roleEn: 'Spice merchant',
    cityCode: 'ma',
    unlockLevel: getWorldCityByCode('ma').requiredLevel,
    tier: 'frequent',
    x: 38,
    y: 112,
    scale: 0.72,
    layer: 'b',
    skin: '#E9B68E',
    hair: '#311E14',
    coat: '#E0604A',
    accent: '#FFE4AC',
    hairStyle: 'bob',
    accessory: 'bag',
  },

  // Etapa 13 · Jaipur (Nv. 157)
  {
    id: 18,
    nameEs: 'Aarav',
    nameEn: 'Aarav',
    roleEs: 'Catador de azafrán',
    roleEn: 'Saffron connoisseur',
    cityCode: 'in',
    unlockLevel: getWorldCityByCode('in').requiredLevel,
    tier: 'regular',
    x: 70,
    y: 104,
    scale: 0.74,
    layer: 'a',
    skin: '#9D6545',
    hair: '#1C1410',
    coat: '#1E887E',
    accent: '#FFD974',
    hairStyle: 'short',
    accessory: 'cap',
  },

  // Etapa 14 · Sídney (Nv. 183)
  {
    id: 19,
    nameEs: 'Clara',
    nameEn: 'Clara',
    roleEs: 'Anfitriona de bahía',
    roleEn: 'Harbor hostess',
    cityCode: 'au',
    unlockLevel: getWorldCityByCode('au').requiredLevel,
    tier: 'critic',
    x: 104,
    y: 98,
    scale: 0.76,
    layer: 'b',
    skin: '#FADAC0',
    hair: '#D2C2B0',
    coat: '#8E4E88',
    accent: '#FFF1C9',
    hairStyle: 'bun',
    accessory: 'glasses',
  },

  // Etapa 15 · Londres (Nv. 211)
  {
    id: 20,
    nameEs: 'Eleanor',
    nameEn: 'Eleanor',
    roleEs: 'Dama de la hora del té',
    roleEn: 'Afternoon tea patron',
    cityCode: 'gb',
    unlockLevel: getWorldCityByCode('gb').requiredLevel,
    tier: 'frequent',
    x: 169,
    y: 105,
    scale: 0.75,
    layer: 'b',
    skin: '#F5C7A3',
    hair: '#7D3B20',
    coat: '#CC6A2E',
    accent: '#FFF2D6',
    hairStyle: 'long',
    accessory: 'beret',
  },

  // Etapa 16 · Atenas (Nv. 241)
  {
    id: 21,
    nameEs: 'Nikos',
    nameEn: 'Nikos',
    roleEs: 'Viajero del Egeo',
    roleEn: 'Aegean traveler',
    cityCode: 'gr',
    unlockLevel: getWorldCityByCode('gr').requiredLevel,
    tier: 'frequent',
    x: 251,
    y: 105,
    scale: 0.75,
    layer: 'a',
    skin: '#875236',
    hair: '#1A1310',
    coat: '#2B8E6C',
    accent: '#FFE39D',
    hairStyle: 'curly',
    accessory: 'bag',
  },

  // Etapa 17 · Bangkok (Nv. 273)
  {
    id: 22,
    nameEs: 'Mali',
    nameEn: 'Mali',
    roleEs: 'Exploradora de sabores',
    roleEn: 'Flavor explorer',
    cityCode: 'th',
    unlockLevel: getWorldCityByCode('th').requiredLevel,
    tier: 'frequent',
    x: 282,
    y: 96,
    scale: 0.78,
    layer: 'b',
    skin: '#FBE0C9',
    hair: '#B87836',
    coat: '#B9475E',
    accent: '#FFF0C6',
    hairStyle: 'bob',
    accessory: 'scarf',
  },

  // Etapa 18 · Lisboa (Nv. 307)
  {
    id: 23,
    nameEs: 'Tiago',
    nameEn: 'Tiago',
    roleEs: 'Maestro pastelero',
    roleEn: 'Pastry connoisseur',
    cityCode: 'pt',
    unlockLevel: getWorldCityByCode('pt').requiredLevel,
    tier: 'critic',
    x: 316,
    y: 98,
    scale: 0.76,
    layer: 'a',
    skin: '#DFAA82',
    hair: '#2D1D14',
    coat: '#4D6B9E',
    accent: '#FFD770',
    hairStyle: 'short',
    accessory: 'chef',
  },

  // Etapa 19 · Estocolmo (Nv. 343)
  {
    id: 24,
    nameEs: 'Soren',
    nameEn: 'Soren',
    roleEs: 'Embajador del Fika',
    roleEn: 'Fika ambassador',
    cityCode: 'se',
    unlockLevel: getWorldCityByCode('se').requiredLevel,
    tier: 'critic',
    x: 350,
    y: 104,
    scale: 0.74,
    layer: 'b',
    skin: '#B47953',
    hair: '#1F1612',
    coat: '#D38B26',
    accent: '#FFF1CC',
    hairStyle: 'part',
    accessory: 'bowtie',
  },

  // Etapa 20 · Cusco (Nv. 381)
  {
    id: 25,
    nameEs: 'Paloma',
    nameEn: 'Paloma',
    roleEs: 'Guardiana andina',
    roleEn: 'Andean guardian',
    cityCode: 'pe',
    unlockLevel: getWorldCityByCode('pe').requiredLevel,
    tier: 'critic',
    x: 382,
    y: 112,
    scale: 0.72,
    layer: 'a',
    skin: '#F3C7A4',
    hair: '#4F2D1C',
    coat: '#3E8262',
    accent: '#FFE4AC',
    hairStyle: 'bun',
    accessory: 'sunhat',
  },
];

export const TOTAL_BAKERY_CAST = BAKERY_CAST.length;

export function getCastForCity(cityCode: string): CastCharacterSpec[] {
  return BAKERY_CAST.filter((c) => c.cityCode === cityCode);
}

export function getUnlockedCastForLevel(level: number): CastCharacterSpec[] {
  const safeLv = Math.max(1, Math.floor(level));
  return BAKERY_CAST.filter((c) => c.unlockLevel <= safeLv);
}

export function getNextLockedCastForLevel(level: number): CastCharacterSpec | null {
  const safeLv = Math.max(1, Math.floor(level));
  const sorted = [...BAKERY_CAST]
    .filter((c) => c.unlockLevel > safeLv)
    .sort((a, b) => a.unlockLevel - b.unlockLevel);
  return sorted[0] ?? null;
}

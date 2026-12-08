/**
 * @file neighborhoodRegulars.ts
 * @description Generador determinista de vecinos habituales por ciudad y tabla de niveles de lealtad
 * para "Miga Mía". Cada sucursal tiene 4 clientes recurrentes reconocibles con gustos,
 * propinas fijas desbloqueables y pedidos personalizados más rentables.
 */

import { getCountryRecipeId, ProductId, RegularNeighborState } from '../types/bakery';

export interface LoyaltyTierSpec {
  level: number;
  fixedTipBonus: number;
  customOrderBonusPct: number;
  xpToNext: number;
}

export const REGULAR_LOYALTY_TIERS: LoyaltyTierSpec[] = [
  { level: 1, fixedTipBonus: 0.6, customOrderBonusPct: 10, xpToNext: 45 },
  { level: 2, fixedTipBonus: 1.25, customOrderBonusPct: 18, xpToNext: 75 },
  { level: 3, fixedTipBonus: 1.95, customOrderBonusPct: 26, xpToNext: 115 },
  { level: 4, fixedTipBonus: 2.8, customOrderBonusPct: 36, xpToNext: 165 },
  { level: 5, fixedTipBonus: 3.9, customOrderBonusPct: 48, xpToNext: 999 },
];

export function getLoyaltyTierSpec(level: number): LoyaltyTierSpec {
  const clamped = Math.max(1, Math.min(5, Math.floor(level || 1)));
  return REGULAR_LOYALTY_TIERS[clamped - 1];
}

interface RegularSeedTemplate {
  nameEs: string;
  nameEn: string;
  roleEs: string;
  roleEn: string;
  favoriteProductId: ProductId;
  coatColor: number;
  hairColor: number;
}

const CITY_REGULAR_TEMPLATES: Record<string, RegularSeedTemplate[]> = {
  mx: [
    {
      nameEs: 'Don Aurelio',
      nameEn: 'Mr. Aurelio',
      roleEs: 'Relojero de la esquina',
      roleEn: 'Corner Watchmaker',
      favoriteProductId: 'baguette',
      coatColor: 0x1d4ed8,
      hairColor: 0x9ca3af,
    },
    {
      nameEs: 'Marisol',
      nameEn: 'Marisol',
      roleEs: 'Florista de la plaza',
      roleEn: 'Plaza Florist',
      favoriteProductId: 'croissant',
      coatColor: 0xdb2777,
      hairColor: 0x3b2314,
    },
    {
      nameEs: 'Profe Ernesto',
      nameEn: 'Prof. Ernesto',
      roleEs: 'Maestro de música',
      roleEn: 'Music Teacher',
      favoriteProductId: 'cafe_espresso',
      coatColor: 0x0f766e,
      hairColor: 0x1f2937,
    },
    {
      nameEs: 'Doña Lupe',
      nameEn: 'Mrs. Lupe',
      roleEs: 'Costurera del barrio',
      roleEn: 'Neighborhood Tailor',
      favoriteProductId: 'canela',
      coatColor: 0xb45309,
      hairColor: 0x6b7280,
    },
  ],
  fr: [
    {
      nameEs: 'Madame Delacroix',
      nameEn: 'Madame Delacroix',
      roleEs: 'Anticuaria vecina',
      roleEn: 'Local Antiquarian',
      favoriteProductId: 'croissant',
      coatColor: 0x7c3aed,
      hairColor: 0x9ca3af,
    },
    {
      nameEs: 'Henri',
      nameEn: 'Henri',
      roleEs: 'Librero del bulevar',
      roleEn: 'Boulevard Bookseller',
      favoriteProductId: 'baguette',
      coatColor: 0x1e40af,
      hairColor: 0x4b2e1b,
    },
    {
      nameEs: 'Camille',
      nameEn: 'Camille',
      roleEs: 'Violinista del parque',
      roleEn: 'Park Violinist',
      favoriteProductId: 'tarta',
      coatColor: 0xe11d48,
      hairColor: 0xb45309,
    },
    {
      nameEs: 'Monsieur Marcel',
      nameEn: 'Monsieur Marcel',
      roleEs: 'Pintor de acuarelas',
      roleEn: 'Watercolor Painter',
      favoriteProductId: 'brioche',
      coatColor: 0x0d9488,
      hairColor: 0x4b5563,
    },
  ],
  jp: [
    {
      nameEs: 'Haruki',
      nameEn: 'Haruki',
      roleEs: 'Ceramista artesanal',
      roleEn: 'Artisan Potter',
      favoriteProductId: 'brioche',
      coatColor: 0x1e3a8a,
      hairColor: 0x111827,
    },
    {
      nameEs: 'Aoi',
      nameEn: 'Aoi',
      roleEs: 'Diseñadora botánica',
      roleEn: 'Botanical Designer',
      favoriteProductId: 'croissant',
      coatColor: 0x047857,
      hairColor: 0x1f2937,
    },
    {
      nameEs: 'Kenji',
      nameEn: 'Kenji',
      roleEs: 'Arquitecto local',
      roleEn: 'Local Architect',
      favoriteProductId: 'cafe_espresso',
      coatColor: 0x374151,
      hairColor: 0x111827,
    },
    {
      nameEs: 'Sora',
      nameEn: 'Sora',
      roleEs: 'Ilustradora de barrio',
      roleEn: 'Neighborhood Illustrator',
      favoriteProductId: 'tarta',
      coatColor: 0xd97706,
      hairColor: 0x3b2314,
    },
  ],
  it: [
    {
      nameEs: 'Signora Bellini',
      nameEn: 'Signora Bellini',
      roleEs: 'Soprano retirada',
      roleEn: 'Retired Soprano',
      favoriteProductId: 'tarta',
      coatColor: 0x9f1239,
      hairColor: 0x9ca3af,
    },
    {
      nameEs: 'Lorenzo',
      nameEn: 'Lorenzo',
      roleEs: 'Tostador de espresso',
      roleEn: 'Espresso Roaster',
      favoriteProductId: 'cafe_espresso',
      coatColor: 0x78350f,
      hairColor: 0x1f2937,
    },
    {
      nameEs: 'Giulia',
      nameEn: 'Giulia',
      roleEs: 'Restauradora de arte',
      roleEn: 'Art Restorer',
      favoriteProductId: 'croissant',
      coatColor: 0x0f766e,
      hairColor: 0x5c341d,
    },
    {
      nameEs: 'Matteo',
      nameEn: 'Matteo',
      roleEs: 'Mensajero en Vespa',
      roleEn: 'Vespa Courier',
      favoriteProductId: 'baguette',
      coatColor: 0x0284c7,
      hairColor: 0x27272a,
    },
  ],
};

const GENERIC_POOL: RegularSeedTemplate[] = [
  {
    nameEs: 'Clara',
    nameEn: 'Clara',
    roleEs: 'Vecina madrugadora',
    roleEn: 'Early-Bird Neighbor',
    favoriteProductId: 'baguette',
    coatColor: 0x0284c7,
    hairColor: 0x4b2e1b,
  },
  {
    nameEs: 'Sebastián',
    nameEn: 'Sebastian',
    roleEs: 'Periodista local',
    roleEn: 'Local Columnist',
    favoriteProductId: 'croissant',
    coatColor: 0x15803d,
    hairColor: 0x1f2937,
  },
  {
    nameEs: 'Valeria',
    nameEn: 'Valeria',
    roleEs: 'Galerista de la avenida',
    roleEn: 'Avenue Gallerist',
    favoriteProductId: 'tarta',
    coatColor: 0xc026d3,
    hairColor: 0x78350f,
  },
  {
    nameEs: 'Don Tomás',
    nameEn: 'Mr. Thomas',
    roleEs: 'Jardinero municipal',
    roleEn: 'Park Gardener',
    favoriteProductId: 'hogaza',
    coatColor: 0xb45309,
    hairColor: 0x9ca3af,
  },
];

export function createCityRegularNeighbors(countryCode: string): RegularNeighborState[] {
  const code = String(countryCode || 'mx').toLowerCase();
  const baseTemplates = CITY_REGULAR_TEMPLATES[code] ?? GENERIC_POOL;
  const localSignatureId = getCountryRecipeId(code);
  const spec = getLoyaltyTierSpec(1);

  return baseTemplates.map((tpl, idx) => {
    // El 4º vecino frecuente adopta la especialidad regional de la ciudad en cuanto esté disponible
    const favoriteProductId: ProductId =
      idx === 3 ? localSignatureId : tpl.favoriteProductId;
    return {
      id: `reg_${code}_${idx}`,
      nameEs: tpl.nameEs,
      nameEn: tpl.nameEn,
      roleEs: tpl.roleEs,
      roleEn: tpl.roleEn,
      favoriteProductId,
      loyaltyLevel: 1,
      loyaltyXp: 0,
      loyaltyXpNext: spec.xpToNext,
      visitsCount: 0,
      happyVisitsCount: 0,
      fixedTipBonus: spec.fixedTipBonus,
      customOrderBonusPct: spec.customOrderBonusPct,
      coatColor: tpl.coatColor,
      hairColor: tpl.hairColor,
      lastSeenDay: 0,
    };
  });
}

export function normalizeRegularNeighborsList(
  raw: RegularNeighborState[] | undefined,
  countryCode: string,
): RegularNeighborState[] {
  const defaults = createCityRegularNeighbors(countryCode);
  if (!Array.isArray(raw) || raw.length === 0) return defaults;
  return defaults.map((def, idx) => {
    const saved = raw.find((item) => item && item.id === def.id) ?? raw[idx];
    if (!saved || typeof saved !== 'object') return def;
    const lv = Math.max(1, Math.min(5, Math.floor(Number(saved.loyaltyLevel) || 1)));
    const spec = getLoyaltyTierSpec(lv);
    return {
      ...def,
      favoriteProductId: saved.favoriteProductId || def.favoriteProductId,
      loyaltyLevel: lv,
      loyaltyXp: Math.max(0, Math.floor(Number(saved.loyaltyXp) || 0)),
      loyaltyXpNext: spec.xpToNext,
      visitsCount: Math.max(0, Math.floor(Number(saved.visitsCount) || 0)),
      happyVisitsCount: Math.max(0, Math.floor(Number(saved.happyVisitsCount) || 0)),
      fixedTipBonus: spec.fixedTipBonus,
      customOrderBonusPct: spec.customOrderBonusPct,
      lastSeenDay: Math.max(0, Math.floor(Number(saved.lastSeenDay) || 0)),
    };
  });
}

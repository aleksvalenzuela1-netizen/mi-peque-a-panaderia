/**
 * @file expansionV11.ts
 * @description Catálogos y reglas de la Expansión v1.1 de Miga Mía:
 * - 4 Skins visuales para la escena 3D (Ladrillo Clásico, Talavera Mexicana, Bistró París, Neón Nocturno)
 * - Clima dinámico (Soleado, Lluvia con +25% propinas, Festival Callejero con +45% clientes)
 * - Libro de Recetas Secretas desbloqueables con multiplicador permanente de ganancias
 * - Configuración de Prestigio ("Migas de Oro") y Horneo Perfecto (QTE opcional)
 */

export type BakerySkinId =
  | 'classic_brick'
  | 'mexican_talavera'
  | 'paris_bistro'
  | 'night_neon';

export type DynamicWeatherId = 'sunny' | 'rain' | 'festival';

export type SecretRecipeId =
  | 'masa_madre_ancestral'
  | 'glaseado_lluvia_miel'
  | 'brioche_oro_horno'
  | 'tarta_festival_nocturno'
  | 'corona_migas_oro';

export interface BakerySkinConfig {
  id: BakerySkinId;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  cost: number;
  previewSwatches: [string, string, string];
  /** Paleta 3D aplicada en vivo sobre los materiales de la escena */
  palette: {
    brickHex: number;
    plasterHex: number;
    wainscotHex: number;
    floorTintHex: number;
    roofMainHex: number;
    roofAltHex: number;
    trimHex: number;
    marqueeColorHex: number;
    marqueeEmissiveHex: number;
    neonBoost: number;
  };
}

export const BAKERY_SKINS_CATALOG: ReadonlyArray<BakerySkinConfig> = [
  {
    id: 'classic_brick',
    nameEs: 'Ladrillo Clásico',
    nameEn: 'Classic Brick',
    descEs: 'Fachada artesanal de ladrillo cálido, madera miel y luces doradas.',
    descEn: 'Warm artisan brick facade, honey wood trim, and golden marquee bulbs.',
    cost: 0,
    previewSwatches: ['#c86f4d', '#fff5e4', '#f5b841'],
    palette: {
      brickHex: 0xd98a68,
      plasterHex: 0xfff5e4,
      wainscotHex: 0xf1e5cf,
      floorTintHex: 0xffffff,
      roofMainHex: 0xc96446,
      roofAltHex: 0x6b7b8c,
      trimHex: 0xfff0d4,
      marqueeColorHex: 0xffe9a3,
      marqueeEmissiveHex: 0xffb84d,
      neonBoost: 0,
    },
  },
  {
    id: 'mexican_talavera',
    nameEs: 'Talavera Mexicana',
    nameEn: 'Mexican Talavera',
    descEs: 'Azulejo azul cobalto, estuco blanco solar, terracota y detalles cempasúchil.',
    descEn: 'Cobalt blue tile accents, sunlit white plaster, terracotta, and marigold trim.',
    cost: 220,
    previewSwatches: ['#1d4ed8', '#f8fafc', '#ea580c'],
    palette: {
      brickHex: 0xd96b38,
      plasterHex: 0xf7fbff,
      wainscotHex: 0x2b6cb0,
      floorTintHex: 0xdfeeff,
      roofMainHex: 0x1e4e8c,
      roofAltHex: 0xea7a2e,
      trimHex: 0x3b82f6,
      marqueeColorHex: 0xffd166,
      marqueeEmissiveHex: 0xf59e0b,
      neonBoost: 0.12,
    },
  },
  {
    id: 'paris_bistro',
    nameEs: 'Bistró París',
    nameEn: 'Paris Bistro',
    descEs: 'Elegancia parisina en crema champán, pizarra azulada y toldos burdeos.',
    descEn: 'Parisian elegance with champagne plaster, slate roofs, and burgundy bistro trim.',
    cost: 420,
    previewSwatches: ['#881337', '#fef3c7', '#334155'],
    palette: {
      brickHex: 0x9f3b4d,
      plasterHex: 0xfdf6e7,
      wainscotHex: 0x3b4d63,
      floorTintHex: 0xf5efe6,
      roofMainHex: 0x334155,
      roofAltHex: 0x881337,
      trimHex: 0xfde68a,
      marqueeColorHex: 0xfff3c4,
      marqueeEmissiveHex: 0xfbbf24,
      neonBoost: 0.1,
    },
  },
  {
    id: 'night_neon',
    nameEs: 'Neón Nocturno',
    nameEn: 'Night Neon',
    descEs: 'Estética nocturna índigo con reflejos cian y magenta para veladas vibrantes.',
    descEn: 'Midnight indigo masonry with vibrant cyan and magenta neon marquee glow.',
    cost: 650,
    previewSwatches: ['#1e1b4b', '#06b6d4', '#ec4899'],
    palette: {
      brickHex: 0x2e2a5c,
      plasterHex: 0x3b376e,
      wainscotHex: 0x1e1b4b,
      floorTintHex: 0xcbd5f5,
      roofMainHex: 0x1e1b4b,
      roofAltHex: 0x701a75,
      trimHex: 0x22d3ee,
      marqueeColorHex: 0x67e8f9,
      marqueeEmissiveHex: 0xec4899,
      neonBoost: 0.65,
    },
  },
];

export function getBakerySkinConfig(skinId: BakerySkinId): BakerySkinConfig {
  return BAKERY_SKINS_CATALOG.find((s) => s.id === skinId) ?? BAKERY_SKINS_CATALOG[0];
}

export interface DynamicWeatherConfig {
  id: DynamicWeatherId;
  nameEs: string;
  nameEn: string;
  effectEs: string;
  effectEn: string;
  tipBonusPct: number;
  trafficMult: number;
  defaultDurationSec: number;
}

export const DYNAMIC_WEATHER_CONFIG: Record<DynamicWeatherId, DynamicWeatherConfig> = {
  sunny: {
    id: 'sunny',
    nameEs: 'Soleado',
    nameEn: 'Sunny',
    effectEs: 'Jornada despejada y ritmo equilibrado.',
    effectEn: 'Clear sky and balanced bakery rhythm.',
    tipBonusPct: 0,
    trafficMult: 1.0,
    defaultDurationSec: 95,
  },
  rain: {
    id: 'rain',
    nameEs: 'Lluvia',
    nameEn: 'Rain',
    effectEs: '+25% propinas: los clientes agradecen el calor del horno.',
    effectEn: '+25% tips: guests tip extra for warm fresh bread.',
    tipBonusPct: 25,
    trafficMult: 0.95,
    defaultDurationSec: 75,
  },
  festival: {
    id: 'festival',
    nameEs: 'Festival Callejero',
    nameEn: 'Street Festival',
    effectEs: '+45% afluencia de clientes y ambiente festivo.',
    effectEn: '+45% customer foot traffic and festive atmosphere.',
    tipBonusPct: 10,
    trafficMult: 1.45,
    defaultDurationSec: 65,
  },
};

export interface SecretRecipeConfig {
  id: SecretRecipeId;
  nameEs: string;
  nameEn: string;
  conditionEs: string;
  conditionEn: string;
  revenueBonusPct: number;
}

export const SECRET_RECIPES_CATALOG: ReadonlyArray<SecretRecipeConfig> = [
  {
    id: 'masa_madre_ancestral',
    nameEs: 'Masa Madre Ancestral',
    nameEn: 'Ancient Sourdough',
    conditionEs: 'Hornea 15 lotes artesanales.',
    conditionEn: 'Bake 15 artisan batches.',
    revenueBonusPct: 12,
  },
  {
    id: 'glaseado_lluvia_miel',
    nameEs: 'Glaseado Lluvia de Miel',
    nameEn: 'Rainy Honey Glaze',
    conditionEs: 'Atiende a 35 clientes felices.',
    conditionEn: 'Serve 35 happy customers.',
    revenueBonusPct: 15,
  },
  {
    id: 'brioche_oro_horno',
    nameEs: 'Brioche de Horno Perfecto',
    nameEn: 'Perfect-Bake Brioche',
    conditionEs: 'Logra 3 Horneos Perfectos (destello dorado).',
    conditionEn: 'Hit 3 Perfect Bake golden flashes.',
    revenueBonusPct: 18,
  },
  {
    id: 'tarta_festival_nocturno',
    nameEs: 'Tarta del Festival Nocturno',
    nameEn: 'Night Festival Tart',
    conditionEs: 'Supera 3 noches completas en el obrador.',
    conditionEn: 'Survive 3 full bakery nights.',
    revenueBonusPct: 20,
  },
  {
    id: 'corona_migas_oro',
    nameEs: 'Corona Migas de Oro',
    nameEn: 'Golden Crumb Crown',
    conditionEs: 'Alcanza $3.5K acumulados o realiza 1 Prestigio.',
    conditionEn: 'Reach $3.5K lifetime revenue or 1 Prestige.',
    revenueBonusPct: 25,
  },
];

export interface PerfectBakeOpportunity {
  id: string;
  ovenIndex: number;
  productId: string;
  remainingSeconds: number;
  totalSeconds: number;
}

export type PrincipalBakerId = 'master_baker' | 'master_cashier' | 'master_barista';

export type BakerUniformStyleId =
  | 'match_skin'
  | 'classic_cream'
  | 'talavera_cobalt'
  | 'paris_burgundy'
  | 'neon_midnight'
  | 'royal_gold';

export interface BakerUniformPalette {
  id: BakerUniformStyleId;
  nameEs: string;
  nameEn: string;
  apronHex: number;
  hatHex: number;
  accentHex: number;
  swatchHex: string;
}

export const BAKER_UNIFORM_STYLES: ReadonlyArray<BakerUniformPalette> = [
  {
    id: 'match_skin',
    nameEs: 'Según Skin del Local',
    nameEn: 'Match Bakery Skin',
    apronHex: 0xfffcf5,
    hatHex: 0xfffcf5,
    accentHex: 0xd97706,
    swatchHex: '#f59e0b',
  },
  {
    id: 'classic_cream',
    nameEs: 'Crema Artesanal',
    nameEn: 'Artisan Cream',
    apronHex: 0xfff8eb,
    hatHex: 0xfffcf5,
    accentHex: 0xe05a47,
    swatchHex: '#fff3d6',
  },
  {
    id: 'talavera_cobalt',
    nameEs: 'Azul Talavera',
    nameEn: 'Talavera Cobalt',
    apronHex: 0x1d4ed8,
    hatHex: 0xf8fafc,
    accentHex: 0xf97316,
    swatchHex: '#1d4ed8',
  },
  {
    id: 'paris_burgundy',
    nameEs: 'Burdeos Bistró',
    nameEn: 'Bistro Burgundy',
    apronHex: 0x881337,
    hatHex: 0xfef3c7,
    accentHex: 0xfbbf24,
    swatchHex: '#881337',
  },
  {
    id: 'neon_midnight',
    nameEs: 'Índigo Neón',
    nameEn: 'Midnight Neon',
    apronHex: 0x1e1b4b,
    hatHex: 0x22d3ee,
    accentHex: 0xec4899,
    swatchHex: '#312e81',
  },
  {
    id: 'royal_gold',
    nameEs: 'Maestro Dorado',
    nameEn: 'Royal Gold',
    apronHex: 0xb45309,
    hatHex: 0xfef08a,
    accentHex: 0xfde047,
    swatchHex: '#d97706',
  },
];

export function resolveBakerUniformPalette(
  styleId: BakerUniformStyleId,
  activeSkinId: BakerySkinId,
): BakerUniformPalette {
  if (styleId === 'match_skin') {
    if (activeSkinId === 'mexican_talavera') {
      return BAKER_UNIFORM_STYLES.find((s) => s.id === 'talavera_cobalt')!;
    }
    if (activeSkinId === 'paris_bistro') {
      return BAKER_UNIFORM_STYLES.find((s) => s.id === 'paris_burgundy')!;
    }
    if (activeSkinId === 'night_neon') {
      return BAKER_UNIFORM_STYLES.find((s) => s.id === 'neon_midnight')!;
    }
    return BAKER_UNIFORM_STYLES.find((s) => s.id === 'classic_cream')!;
  }
  return BAKER_UNIFORM_STYLES.find((s) => s.id === styleId) ?? BAKER_UNIFORM_STYLES[1];
}

export interface PrincipalBakerProfile {
  id: PrincipalBakerId;
  speedLevel: number;    // 1..10
  carryLevel: number;    // 1..10
  charismaLevel: number; // 1..10
  uniformStyle: BakerUniformStyleId;
}

export const MAX_PRINCIPAL_SKILL_LEVEL = 10;

export function getPrincipalSkillUpgradeCost(currentLevel: number): number | null {
  if (currentLevel >= MAX_PRINCIPAL_SKILL_LEVEL) return null;
  const lv = Math.max(1, Math.floor(currentLevel));
  return Math.round((75 * Math.pow(1.42, lv - 1)) / 5) * 5;
}

export function clampEmployeeSkillLevel(level: number): number {
  return Math.max(1, Math.min(MAX_PRINCIPAL_SKILL_LEVEL, Math.floor(level || 1)));
}

/**
 * Velocidad de Cobro del Cajero (Nv. 1..10):
 * Reduce el tiempo por cliente de 1.45s (Nv. 1) a 0.48s (Nv. 10) a velocidad 1x.
 */
export function getCashierServeSeconds(speedLevel: number): number {
  const lv = clampEmployeeSkillLevel(speedLevel);
  return Math.round((1.45 - ((lv - 1) / (MAX_PRINCIPAL_SKILL_LEVEL - 1)) * 0.97) * 100) / 100;
}

/** Carisma / Propinas del Cajero: inicia en +3% en Nv.1 (+3 pts Propinas/Carisma por nivel) */
export function getCashierTipBonusPct(charismaLevel: number): number {
  return Math.round(clampEmployeeSkillLevel(charismaLevel) * 3.2);
}

/** Eficiencia de Fila del Cajero: inicia en +5% en Nv.1 (+5% Paciencia por nivel) */
export function getCashierQueuePatienceBonusPct(carryLevel: number): number {
  return Math.round(clampEmployeeSkillLevel(carryLevel) * 5.0);
}

/**
 * Velocidad de Horneado del Panadero de Hornos (Nv. 1..10):
 * Reduce el tiempo por pan producido de 1.45s (Nv. 1) a 0.50s (Nv. 10) a velocidad 1x.
 */
export function getBakerSecondsPerBread(speedLevel: number): number {
  const lv = clampEmployeeSkillLevel(speedLevel);
  return Math.round((1.45 - ((lv - 1) / (MAX_PRINCIPAL_SKILL_LEVEL - 1)) * 0.95) * 100) / 100;
}

/** Capacidad de Charola del Panadero: +1 pan extra en Nv.2–3, +2 en Nv.4–5, +3 en Nv.6–7, +4 en Nv.8–9 y +5 en Nv.10 */
export function getBakerTrayExtraBreads(carryLevel: number): number {
  const lv = clampEmployeeSkillLevel(carryLevel);
  return lv >= 2 ? Math.floor(lv / 2) : 0;
}

/** Maestro Artesano del Panadero: probabilidad (4%..40%) de tanda de calidad dorada (+50% valor) */
export function getBakerGoldenChancePct(charismaLevel: number): number {
  const lv = clampEmployeeSkillLevel(charismaLevel);
  return 4 + (lv - 1) * 4;
}

/**
 * Velocidad de preparación del Barista en Máquina de Cafetería / Espresso (Nv. 1..10):
 * 1.45s -> 0.48s por bebida servida.
 */
export function getBaristaBrewSeconds(speedLevel: number): number {
  const lv = clampEmployeeSkillLevel(speedLevel);
  return Math.round((1.45 - ((lv - 1) / (MAX_PRINCIPAL_SKILL_LEVEL - 1)) * 0.97) * 100) / 100;
}

/** Bono al ticket promedio de cafetería por Barista (carryLevel) */
export function getBaristaTicketBonusPct(carryLevel: number): number {
  return Math.round(clampEmployeeSkillLevel(carryLevel) * 4.2);
}

/** Bono de satisfacción y propinas por Arte Latte del Barista (charismaLevel) */
export function getBaristaTipBonusPct(charismaLevel: number): number {
  return Math.round(clampEmployeeSkillLevel(charismaLevel) * 3.5);
}

/**
 * Devuelve puntos claros (sin "0%") para cada habilidad de Cajero, Panadero o Barista,
 * mostrando el valor actual en puntos y lo que suma el siguiente nivel.
 */
export function getPrincipalSkillPointsInfo(
  employeeId: PrincipalBakerId,
  skill: 'speedLevel' | 'carryLevel' | 'charismaLevel',
  level: number,
): {
  currentPts: number;
  nextPts: number | null;
  deltaPts: number;
  unitEs: string;
  unitEn: string;
  shortCurrentEs: string;
  shortCurrentEn: string;
  nextGainEs: string;
  nextGainEn: string;
} {
  const lv = clampEmployeeSkillLevel(level);
  const hasNext = lv < MAX_PRINCIPAL_SKILL_LEVEL;

  let ptsPerLevel = 2;
  let unitEs = 'pts Velocidad';
  let unitEn = 'Speed pts';

  if (employeeId === 'master_cashier') {
    if (skill === 'speedLevel') {
      ptsPerLevel = 2;
      unitEs = 'pts Velocidad';
      unitEn = 'Speed pts';
    } else if (skill === 'charismaLevel') {
      ptsPerLevel = 3;
      unitEs = 'pts Propinas/Carisma';
      unitEn = 'Tips/Charisma pts';
    } else {
      ptsPerLevel = 2;
      unitEs = 'pts Paciencia';
      unitEn = 'Patience pts';
    }
  } else if (employeeId === 'master_baker') {
    if (skill === 'speedLevel') {
      ptsPerLevel = 2;
      unitEs = 'pts Velocidad';
      unitEn = 'Speed pts';
    } else if (skill === 'carryLevel') {
      ptsPerLevel = 2;
      unitEs = 'pts Capacidad';
      unitEn = 'Capacity pts';
    } else {
      ptsPerLevel = 3;
      unitEs = 'pts Calidad/Oro';
      unitEn = 'Quality/Gold pts';
    }
  } else {
    // master_barista
    if (skill === 'speedLevel') {
      ptsPerLevel = 2;
      unitEs = 'pts Velocidad';
      unitEn = 'Speed pts';
    } else if (skill === 'carryLevel') {
      ptsPerLevel = 3;
      unitEs = 'pts Ticket Café';
      unitEn = 'Cafe Ticket pts';
    } else {
      ptsPerLevel = 3;
      unitEs = 'pts Satisfacción';
      unitEn = 'Satisfaction pts';
    }
  }

  const currentPts = lv * ptsPerLevel;
  const nextPts = hasNext ? (lv + 1) * ptsPerLevel : null;
  return {
    currentPts,
    nextPts,
    deltaPts: ptsPerLevel,
    unitEs,
    unitEn,
    shortCurrentEs: `+${currentPts} ${unitEs}`,
    shortCurrentEn: `+${currentPts} ${unitEn}`,
    nextGainEs: hasNext ? `Sig: +${ptsPerLevel} pts (→ +${nextPts} pts)` : 'Nivel Máximo',
    nextGainEn: hasNext ? `Next: +${ptsPerLevel} pts (→ +${nextPts} pts)` : 'Max Level',
  };
}

export interface VipCriticOrderItem {
  productId: string;
  required: number;
}

export interface VipCriticOrder {
  id: string;
  criticNameEs: string;
  criticNameEn: string;
  criticTitleEs: string;
  criticTitleEn: string;
  items: VipCriticOrderItem[];
  remainingSeconds: number;
  totalSeconds: number;
  rewardMoney: number;
  rewardXp: number;
  rewardReputation: number;
}

export interface VipRewardChestPayload {
  id: string;
  criticNameEs: string;
  criticNameEn: string;
  money: number;
  xp: number;
  reputationBoost: number;
}

export interface GlobalExportOrderItem {
  productId: string;
  required: number;
}

export interface GlobalExportOrder {
  id: string;
  destinationEs: string;
  destinationEn: string;
  items: GlobalExportOrderItem[];
  rewardMoney: number;
  rewardXp: number;
  rewardTickets: number;
  remainingSeconds: number;
  totalSeconds: number;
}

export const GOLDEN_CRUMB_BONUS_PCT_PER_UNIT = 25;
export const PRESTIGE_MIN_LEVEL = 4;
export const PRESTIGE_MIN_REVENUE = 1500;

export function calculateEarnableGoldenCrumbs(totalRevenue: number, level: number): number {
  const safeRev = Math.max(0, Number.isFinite(totalRevenue) ? totalRevenue : 0);
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv < PRESTIGE_MIN_LEVEL && safeRev < PRESTIGE_MIN_REVENUE) return 0;
  const fromRev = Math.floor(Math.sqrt(safeRev / 450));
  const fromLv = Math.max(0, safeLv - 3);
  return Math.max(1, fromRev + fromLv);
}

export function getServiceStreakTipMultiplier(streak: number): number {
  const safe = Math.max(0, Math.floor(streak));
  return Math.min(2.5, Math.round((1 + safe * 0.08) * 100) / 100);
}


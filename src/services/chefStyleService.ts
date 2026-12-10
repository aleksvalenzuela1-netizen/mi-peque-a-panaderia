/**
 * @file chefStyleService.ts
 * @description Catálogo y evaluación de personalización visual del Chef 3D (filipina clásica,
 * mandil artesanal de cuero café, uniforme negro de maestro pastelero y gorro dorado de campeón)
 * y personalización exterior de la panadería (letrero luminoso y macetas/decoración de entrada).
 */

import { BakeryRankTier, RANK_TIER_ORDER } from './rankedEloService';

export type ChefOutfitId =
  | 'classic_white'
  | 'artisan_leather'
  | 'master_noir'
  | 'champion_gold'
  | 'vip_royal_chocolatier'
  | 'vip_cyber_neon'
  | 'vip_golden_oven_emperor'
  | 'vip_imperial_chef';

export type FacadeSignStyleId =
  | 'artisan_warm'
  | 'boulangerie_neon'
  | 'paris_emerald'
  | 'royal_champion';

export type FacadePlanterStyleId =
  | 'classic_terracotta'
  | 'lavender_provence'
  | 'golden_olive'
  | 'royal_roses';

export const VALID_CHEF_OUTFITS: readonly ChefOutfitId[] = [
  'classic_white',
  'artisan_leather',
  'master_noir',
  'champion_gold',
  'vip_royal_chocolatier',
  'vip_cyber_neon',
  'vip_golden_oven_emperor',
  'vip_imperial_chef',
] as const;

export const VALID_FACADE_SIGN_STYLES: readonly FacadeSignStyleId[] = [
  'artisan_warm',
  'boulangerie_neon',
  'paris_emerald',
  'royal_champion',
] as const;

export const VALID_FACADE_PLANTER_STYLES: readonly FacadePlanterStyleId[] = [
  'classic_terracotta',
  'lavender_provence',
  'golden_olive',
  'royal_roses',
] as const;

export const DEFAULT_CHEF_OUTFIT: ChefOutfitId = 'classic_white';
export const DEFAULT_FACADE_SIGN_STYLE: FacadeSignStyleId = 'artisan_warm';
export const DEFAULT_FACADE_PLANTER_STYLE: FacadePlanterStyleId = 'classic_terracotta';

export function isValidChefOutfitId(value: unknown): value is ChefOutfitId {
  return typeof value === 'string' && (VALID_CHEF_OUTFITS as readonly string[]).includes(value);
}

export function isValidFacadeSignStyleId(value: unknown): value is FacadeSignStyleId {
  return (
    typeof value === 'string' && (VALID_FACADE_SIGN_STYLES as readonly string[]).includes(value)
  );
}

export function isValidFacadePlanterStyleId(value: unknown): value is FacadePlanterStyleId {
  return (
    typeof value === 'string' &&
    (VALID_FACADE_PLANTER_STYLES as readonly string[]).includes(value)
  );
}

export interface ChefOutfitConfig {
  id: ChefOutfitId;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  costMoney: number;
  requiredLevel: number;
  requiredRankTier?: BakeryRankTier;
  unlockHintEs: string;
  unlockHintEn: string;
  // Paleta 3D PBR (panadería principal y pedestales de Sala Competitiva)
  jacketHex: number;
  jacketRoughness: number;
  apronHex: number;
  apronRoughness: number;
  apronMetalness: number;
  scarfHex: number;
  hatHex: number;
  hatMetalness: number;
  hatRoughness: number;
  hatBandHex: number;
  pantsHex: number;
  // Colores CSS para vista previa en UI
  swatchJacket: string;
  swatchApron: string;
  swatchHat: string;
  swatchAccent: string;
  /** Exclusivo de la Boutique VIP (dinero real) */
  vipExclusive?: boolean;
  vipSkuId?: string;
  /** Emisión luminosa o aura de partículas 3D */
  emissiveHex?: number;
  emissiveIntensity?: number;
  hasParticles?: boolean;
}

export const CHEF_OUTFITS_CATALOG: readonly ChefOutfitConfig[] = [
  {
    id: 'classic_white',
    nameEs: 'Filipina Clásica Blanca',
    nameEn: 'Classic White Chef Coat',
    descEs: 'Filipina cruzada tradicional, delantal crema y toque francés impecable.',
    descEn: 'Traditional double-breasted white coat, cream apron, and crisp French toque.',
    costMoney: 0,
    requiredLevel: 1,
    unlockHintEs: 'Incluido desde el inicio',
    unlockHintEn: 'Included from the start',
    jacketHex: 0xfbf6ec,
    jacketRoughness: 0.62,
    apronHex: 0xf2e4cc,
    apronRoughness: 0.72,
    apronMetalness: 0.02,
    scarfHex: 0xc93b44,
    hatHex: 0xffffff,
    hatMetalness: 0.02,
    hatRoughness: 0.62,
    hatBandHex: 0xc93b44,
    pantsHex: 0x2c3240,
    swatchJacket: '#fbf6ec',
    swatchApron: '#f2e4cc',
    swatchHat: '#ffffff',
    swatchAccent: '#c93b44',
  },
  {
    id: 'artisan_leather',
    nameEs: 'Mandil Artesanal de Cuero Café',
    nameEn: 'Artisan Brown Leather Apron',
    descEs: 'Camisa de lino tostado con mandil de cuero curtido y remaches de cobre.',
    descEn: 'Toasted linen coat paired with stitched brown leather apron and copper accents.',
    costMoney: 380,
    requiredLevel: 2,
    unlockHintEs: 'Nivel 2 · $380',
    unlockHintEn: 'Level 2 · $380',
    jacketHex: 0xf3e5ce,
    jacketRoughness: 0.68,
    apronHex: 0x7a4220,
    apronRoughness: 0.42,
    apronMetalness: 0.14,
    scarfHex: 0xd47d32,
    hatHex: 0xfff8ea,
    hatMetalness: 0.04,
    hatRoughness: 0.64,
    hatBandHex: 0xb45309,
    pantsHex: 0x35251b,
    swatchJacket: '#f3e5ce',
    swatchApron: '#7a4220',
    swatchHat: '#fff8ea',
    swatchAccent: '#d47d32',
  },
  {
    id: 'master_noir',
    nameEs: 'Uniforme Negro de Maestro Pastelero',
    nameEn: 'Master Pastry Chef Noir',
    descEs: 'Elegante filipina negra mate con botones dorados y pañoleta de seda áurea.',
    descEn: 'Sleek matte-black pastry coat with brushed gold buttons and golden silk neckerchief.',
    costMoney: 1250,
    requiredLevel: 5,
    requiredRankTier: 'hornero',
    unlockHintEs: 'Liga Hornero o Nivel 5 · $1,250',
    unlockHintEn: 'Hornero League or Lv. 5 · $1,250',
    jacketHex: 0x1f1d24,
    jacketRoughness: 0.54,
    apronHex: 0x2f292b,
    apronRoughness: 0.58,
    apronMetalness: 0.08,
    scarfHex: 0xebb63b,
    hatHex: 0x24222a,
    hatMetalness: 0.12,
    hatRoughness: 0.48,
    hatBandHex: 0xf4c44e,
    pantsHex: 0x16151a,
    swatchJacket: '#1f1d24',
    swatchApron: '#3a3235',
    swatchHat: '#24222a',
    swatchAccent: '#f4c44e',
  },
  {
    id: 'champion_gold',
    nameEs: 'Gorro Dorado de Campeón',
    nameEn: 'Champion Golden Toque',
    descEs: 'Filipina marfil de gala, mandil burdeos y toque metálico dorado de campeón.',
    descEn: 'Ivory gala jacket, burgundy velvet apron, and radiant brushed-gold champion toque.',
    costMoney: 2400,
    requiredLevel: 8,
    requiredRankTier: 'panadero_artesanal',
    unlockHintEs: 'Liga Panadero Artesanal o Nivel 8 · $2,400',
    unlockHintEn: 'Artisan Baker League or Lv. 8 · $2,400',
    jacketHex: 0xfffaf0,
    jacketRoughness: 0.48,
    apronHex: 0x6e1a2c,
    apronRoughness: 0.52,
    apronMetalness: 0.12,
    scarfHex: 0xf4c44e,
    hatHex: 0xf4c44e,
    hatMetalness: 0.78,
    hatRoughness: 0.24,
    hatBandHex: 0x8b1e34,
    pantsHex: 0x251a1d,
    swatchJacket: '#fffaf0',
    swatchApron: '#6e1a2c',
    swatchHat: '#f4c44e',
    swatchAccent: '#eab308',
  },
  {
    id: 'vip_royal_chocolatier',
    nameEs: 'Maestro Chocolatier Real',
    nameEn: 'Royal Master Chocolatier',
    descEs: 'Terciopelo cacao real, solapas con bordado dorado y toque de chocolatero de lujo.',
    descEn: 'Royal cocoa velvet coat with antique gold embroidery and luxury chocolatier toque.',
    costMoney: 0,
    requiredLevel: 1,
    unlockHintEs: 'Exclusivo VIP · Boutique Premium',
    unlockHintEn: 'VIP Exclusive · Premium Boutique',
    jacketHex: 0x3f1d13,
    jacketRoughness: 0.44,
    apronHex: 0x6e1f2d,
    apronRoughness: 0.48,
    apronMetalness: 0.16,
    scarfHex: 0xebb94a,
    hatHex: 0x2b120b,
    hatMetalness: 0.24,
    hatRoughness: 0.36,
    hatBandHex: 0xf4c44e,
    pantsHex: 0x1d0f0b,
    swatchJacket: '#3f1d13',
    swatchApron: '#6e1f2d',
    swatchHat: '#2b120b',
    swatchAccent: '#f4c44e',
    vipExclusive: true,
    vipSkuId: 'vip_skin_royal_chocolatier',
    emissiveHex: 0x3b2106,
    emissiveIntensity: 0.18,
  },
  {
    id: 'vip_cyber_neon',
    nameEs: 'Chef Cibernético de Neón',
    nameEn: 'Cyber Neon Chef',
    descEs: 'Filipina técnica obsidiana con brillo neón cian-ámbar y gorro visor de vanguardia.',
    descEn: 'Obsidian tech-weave coat with glowing cyan-amber neon trim and vanguard visor toque.',
    costMoney: 0,
    requiredLevel: 1,
    unlockHintEs: 'Exclusivo VIP · Boutique Premium',
    unlockHintEn: 'VIP Exclusive · Premium Boutique',
    jacketHex: 0x111a26,
    jacketRoughness: 0.34,
    apronHex: 0x0f2d3d,
    apronRoughness: 0.32,
    apronMetalness: 0.45,
    scarfHex: 0x22d3ee,
    hatHex: 0x152232,
    hatMetalness: 0.52,
    hatRoughness: 0.28,
    hatBandHex: 0x22d3ee,
    pantsHex: 0x0b111b,
    swatchJacket: '#111a26',
    swatchApron: '#0f2d3d',
    swatchHat: '#152232',
    swatchAccent: '#22d3ee',
    vipExclusive: true,
    vipSkuId: 'vip_skin_cyber_neon',
    emissiveHex: 0x0891b2,
    emissiveIntensity: 0.48,
  },
  {
    id: 'vip_golden_oven_emperor',
    nameEs: 'Emperador del Horno Dorado',
    nameEn: 'Golden Oven Emperor',
    descEs: 'Filipina marfil imperial, mandil carmesí real y toque resplandeciente de oro 24K.',
    descEn: 'Imperial ivory coat, royal crimson apron, and gleaming 24K brushed-gold toque.',
    costMoney: 0,
    requiredLevel: 1,
    unlockHintEs: 'Exclusivo VIP · Boutique Premium',
    unlockHintEn: 'VIP Exclusive · Premium Boutique',
    jacketHex: 0xfff8e7,
    jacketRoughness: 0.36,
    apronHex: 0x9b1c2c,
    apronRoughness: 0.42,
    apronMetalness: 0.25,
    scarfHex: 0xfbbf24,
    hatHex: 0xf6c343,
    hatMetalness: 0.88,
    hatRoughness: 0.18,
    hatBandHex: 0xb91c1c,
    pantsHex: 0x271515,
    swatchJacket: '#fff8e7',
    swatchApron: '#9b1c2c',
    swatchHat: '#f6c343',
    swatchAccent: '#fbbf24',
    vipExclusive: true,
    vipSkuId: 'vip_skin_golden_emperor',
    emissiveHex: 0x854d0e,
    emissiveIntensity: 0.44,
  },
  {
    id: 'vip_imperial_chef',
    nameEs: 'Chef Imperial con Partículas',
    nameEn: 'Imperial Chef with Particles',
    descEs: 'Uniforme imperial azul medianoche y oro bruñido con aura 3D de partículas doradas.',
    descEn: 'Midnight-blue and burnished-gold imperial uniform with orbiting 3D golden particles.',
    costMoney: 0,
    requiredLevel: 1,
    unlockHintEs: 'Exclusivo VIP · Boutique Premium',
    unlockHintEn: 'VIP Exclusive · Premium Boutique',
    jacketHex: 0x1a173d,
    jacketRoughness: 0.34,
    apronHex: 0x312361,
    apronRoughness: 0.38,
    apronMetalness: 0.38,
    scarfHex: 0xfde047,
    hatHex: 0xf5c542,
    hatMetalness: 0.9,
    hatRoughness: 0.16,
    hatBandHex: 0x4f46e5,
    pantsHex: 0x120f29,
    swatchJacket: '#1a173d',
    swatchApron: '#312361',
    swatchHat: '#f5c542',
    swatchAccent: '#fde047',
    vipExclusive: true,
    vipSkuId: 'vip_skin_imperial_particles',
    emissiveHex: 0x92600a,
    emissiveIntensity: 0.55,
    hasParticles: true,
  },
] as const;

export interface FacadeSignStyleConfig {
  id: FacadeSignStyleId;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  costMoney: number;
  requiredLevel: number;
  requiredRankTier?: BakeryRankTier;
  bgTopHex: string;
  bgBottomHex: string;
  borderHex: string;
  textHex: string;
  subtitleHex: string;
  frameHexNum: number;
  emissiveHexNum: number;
  emissiveIntensity: number;
  bulbHex: string;
}

export const FACADE_SIGN_STYLES_CATALOG: readonly FacadeSignStyleConfig[] = [
  {
    id: 'artisan_warm',
    nameEs: 'Letrero Horno Clásico',
    nameEn: 'Classic Hearth Sign',
    descEs: 'Madera cálida iluminada con marco de latón artesanal.',
    descEn: 'Warm backlit wood sign framed in antique brass.',
    costMoney: 0,
    requiredLevel: 1,
    bgTopHex: '#4b2413',
    bgBottomHex: '#2f1409',
    borderHex: '#f4bd52',
    textHex: '#fff6de',
    subtitleHex: '#ffd77b',
    frameHexNum: 0x6b3b20,
    emissiveHexNum: 0xffd27a,
    emissiveIntensity: 0.42,
    bulbHex: '#ffe29c',
  },
  {
    id: 'boulangerie_neon',
    nameEs: 'Neón Dorado Boutique',
    nameEn: 'Golden Boutique Neon',
    descEs: 'Contorno luminoso ámbar cálido con brillo de panadería nocturna.',
    descEn: 'Warm amber luminous outline with boutique evening glow.',
    costMoney: 420,
    requiredLevel: 2,
    bgTopHex: '#25140d',
    bgBottomHex: '#150a06',
    borderHex: '#ffcf54',
    textHex: '#fff9e6',
    subtitleHex: '#ffae3d',
    frameHexNum: 0xc58a2d,
    emissiveHexNum: 0xffc44d,
    emissiveIntensity: 0.78,
    bulbHex: '#ffd86b',
  },
  {
    id: 'paris_emerald',
    nameEs: 'Marquesina Esmeralda París',
    nameEn: 'Parisian Emerald Marquee',
    descEs: 'Panel verde esmeralda retroiluminado con filetes dorados.',
    descEn: 'Backlit emerald green sign with Parisian gold trim.',
    costMoney: 850,
    requiredLevel: 4,
    bgTopHex: '#0f3d33',
    bgBottomHex: '#08241e',
    borderHex: '#f6d170',
    textHex: '#fdf7e3',
    subtitleHex: '#7ce7c6',
    frameHexNum: 0x164e3f,
    emissiveHexNum: 0x6ee7b7,
    emissiveIntensity: 0.62,
    bulbHex: '#fde68a',
  },
  {
    id: 'royal_champion',
    nameEs: 'Letrero Real de Campeón',
    nameEn: 'Royal Champion Sign',
    descEs: 'Fondo burdeos imperial con letras doradas luminosas de prestigio.',
    descEn: 'Imperial burgundy marquee with radiant gold lettering.',
    costMoney: 1450,
    requiredLevel: 6,
    requiredRankTier: 'hornero',
    bgTopHex: '#4f1222',
    bgBottomHex: '#2a0811',
    borderHex: '#ffe07d',
    textHex: '#fff4c7',
    subtitleHex: '#ffd166',
    frameHexNum: 0xd4a138,
    emissiveHexNum: 0xffd166,
    emissiveIntensity: 0.85,
    bulbHex: '#fff1b3',
  },
] as const;

export interface FacadePlanterStyleConfig {
  id: FacadePlanterStyleId;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  costMoney: number;
  requiredLevel: number;
  requiredRankTier?: BakeryRankTier;
  boxHex: number;
  trimHex: number;
  leafDarkHex: number;
  leafLightHex: number;
  flowerPalette: readonly [number, number, number, number];
  swatchBox: string;
  swatchLeaf: string;
  swatchFlowerA: string;
  swatchFlowerB: string;
}

export const FACADE_PLANTER_STYLES_CATALOG: readonly FacadePlanterStyleConfig[] = [
  {
    id: 'classic_terracotta',
    nameEs: 'Macetas Terracota Clásicas',
    nameEn: 'Classic Terracotta Planters',
    descEs: 'Jardineras de madera y barro con flores cálidas de temporada.',
    descEn: 'Warm timber and terracotta boxes with lively seasonal blooms.',
    costMoney: 0,
    requiredLevel: 1,
    boxHex: 0xa6693a,
    trimHex: 0x5c361d,
    leafDarkHex: 0x3eb44c,
    leafLightHex: 0x5ed166,
    flowerPalette: [0xff5e73, 0xffcf40, 0xf47a55, 0xffa63d],
    swatchBox: '#a6693a',
    swatchLeaf: '#48b856',
    swatchFlowerA: '#ff5e73',
    swatchFlowerB: '#ffcf40',
  },
  {
    id: 'lavender_provence',
    nameEs: 'Lavanda Provenzal',
    nameEn: 'Provence Lavender Boxes',
    descEs: 'Macetas piedra crema con romero plateado y ramilletes de lavanda.',
    descEn: 'Cream stone planters bursting with sage leaves and violet lavender.',
    costMoney: 320,
    requiredLevel: 2,
    boxHex: 0xe6d8c3,
    trimHex: 0xb8a386,
    leafDarkHex: 0x4e8a6b,
    leafLightHex: 0x73ad8e,
    flowerPalette: [0x9f7aea, 0xc084fc, 0x8b5cf6, 0xe9d5ff],
    swatchBox: '#e6d8c3',
    swatchLeaf: '#5a9476',
    swatchFlowerA: '#9f7aea',
    swatchFlowerB: '#c084fc',
  },
  {
    id: 'golden_olive',
    nameEs: 'Olivo y Cítricos Dorados',
    nameEn: 'Golden Olive & Citrus',
    descEs: 'Jardineras nogal oscuro con borde bronce, olivos y naranjos en flor.',
    descEn: 'Dark walnut boxes with bronze trim, olive foliage, and golden citrus.',
    costMoney: 680,
    requiredLevel: 4,
    boxHex: 0x4d3121,
    trimHex: 0xc99642,
    leafDarkHex: 0x4f7848,
    leafLightHex: 0x7ca36b,
    flowerPalette: [0xffb703, 0xfb8500, 0xffe066, 0xfff3c4],
    swatchBox: '#4d3121',
    swatchLeaf: '#5f8a54',
    swatchFlowerA: '#ffb703',
    swatchFlowerB: '#fb8500',
  },
  {
    id: 'royal_roses',
    nameEs: 'Jardín Real de Rosas',
    nameEn: 'Royal Rose Garden',
    descEs: 'Macetas de mármol marfil con filigrana dorada y rosas carmesí.',
    descEn: 'Ivory marble planters with brushed-gold trim and crimson roses.',
    costMoney: 1150,
    requiredLevel: 6,
    requiredRankTier: 'panadero_artesanal',
    boxHex: 0xf5efe2,
    trimHex: 0xdca53a,
    leafDarkHex: 0x1e6b43,
    leafLightHex: 0x2e8f5c,
    flowerPalette: [0xe11d48, 0xfb7185, 0xfacc15, 0xbe123c],
    swatchBox: '#f5efe2',
    swatchLeaf: '#1e6b43',
    swatchFlowerA: '#e11d48',
    swatchFlowerB: '#facc15',
  },
] as const;

export function getChefOutfitConfig(id: ChefOutfitId | string | undefined): ChefOutfitConfig {
  return (
    CHEF_OUTFITS_CATALOG.find((item) => item.id === id) ?? CHEF_OUTFITS_CATALOG[0]
  );
}

export function getFacadeSignStyleConfig(
  id: FacadeSignStyleId | string | undefined,
): FacadeSignStyleConfig {
  return (
    FACADE_SIGN_STYLES_CATALOG.find((item) => item.id === id) ?? FACADE_SIGN_STYLES_CATALOG[0]
  );
}

export function getFacadePlanterStyleConfig(
  id: FacadePlanterStyleId | string | undefined,
): FacadePlanterStyleConfig {
  return (
    FACADE_PLANTER_STYLES_CATALOG.find((item) => item.id === id) ??
    FACADE_PLANTER_STYLES_CATALOG[0]
  );
}

export function hasReachedRankTier(
  currentTier: BakeryRankTier,
  requiredTier?: BakeryRankTier,
  peakTier?: BakeryRankTier,
): boolean {
  if (!requiredTier) return true;
  const reqIdx = RANK_TIER_ORDER.indexOf(requiredTier);
  const curIdx = RANK_TIER_ORDER.indexOf(currentTier);
  const peakIdx = peakTier ? RANK_TIER_ORDER.indexOf(peakTier) : curIdx;
  return Math.max(curIdx, peakIdx) >= reqIdx;
}

/**
 * Un cosmético es elegible para comprarse/equiparse si cumple el nivel requerido O alcanzó la liga requerida.
 */
export function meetsStyleUnlockRequirement(params: {
  level: number;
  requiredLevel: number;
  rankTier: BakeryRankTier;
  peakRankTier?: BakeryRankTier;
  requiredRankTier?: BakeryRankTier;
}): boolean {
  if (params.level >= params.requiredLevel) return true;
  if (params.requiredRankTier) {
    return hasReachedRankTier(params.rankTier, params.requiredRankTier, params.peakRankTier);
  }
  return false;
}

const LOCAL_CHEF_OUTFIT_PREFIX = 'migamia_chef_outfit_v1_';

export function loadLocalEquippedChefOutfit(accountId: string | null): ChefOutfitId {
  try {
    const raw = localStorage.getItem(`${LOCAL_CHEF_OUTFIT_PREFIX}${accountId || 'guest'}`);
    return isValidChefOutfitId(raw) ? raw : DEFAULT_CHEF_OUTFIT;
  } catch {
    return DEFAULT_CHEF_OUTFIT;
  }
}

export function saveLocalEquippedChefOutfit(
  accountId: string | null,
  outfitId: ChefOutfitId,
): void {
  try {
    localStorage.setItem(`${LOCAL_CHEF_OUTFIT_PREFIX}${accountId || 'guest'}`, outfitId);
  } catch {
    // Ignorar cuota local
  }
}

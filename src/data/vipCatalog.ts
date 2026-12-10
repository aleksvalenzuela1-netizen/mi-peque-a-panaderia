/**
 * @file vipCatalog.ts
 * @description Catálogo oficial de la Boutique Premium (Tienda VIP) de
 * "Mi Pequeña Panadería — Simulador de Panadería 3D".
 * Todos los artículos son 100% cosméticos/decorativos (sin ventajas competitivas en duelos)
 * y exclusivamente adquiribles con dinero real (MXN / USD).
 */

import type { ChefOutfitId } from '../services/chefStyleService';
import type { BakeryAvatarFrameId } from '../services/seasonRewardsService';
import type { ShopItemId } from '../types/bakery';

export type VipCategoryId = 'skins' | 'decor' | 'profile_duel' | 'season_pass';

export type VipSkuId =
  | 'vip_skin_royal_chocolatier'
  | 'vip_skin_cyber_neon'
  | 'vip_skin_golden_emperor'
  | 'vip_skin_imperial_particles'
  | 'vip_decor_marble_gold_wall'
  | 'vip_decor_crystal_copper_oven'
  | 'vip_decor_gala_display'
  | 'vip_decor_neon_vip_sign'
  | 'vip_frame_solar_gold'
  | 'vip_frame_imperial_aurora'
  | 'vip_fx_golden_confetti'
  | 'vip_emotes_royal_pack'
  | 'vip_season_pass_s1';

export type VipDuelEffectId = 'none' | 'vip_fx_golden_confetti';

export interface VipCatalogItem {
  skuId: VipSkuId;
  category: VipCategoryId;
  nameEs: string;
  nameEn: string;
  subtitleEs: string;
  subtitleEn: string;
  descEs: string;
  descEn: string;
  priceMxn: number;
  priceUsd: number;
  priceDisplayMxn: string;
  priceDisplayUsd: string;
  badgeEs?: string;
  badgeEn?: string;
  /** Vínculos con los sistemas visuales del juego */
  chefOutfitId?: ChefOutfitId;
  shopItemId?: ShopItemId;
  shopGrantCount?: number;
  avatarFrameId?: BakeryAvatarFrameId;
  duelEffectId?: VipDuelEffectId;
  unlocksVipEmotes?: boolean;
  unlocksSeasonPassId?: 's1_horno_dorado';
  /** Paleta de tarjeta / vista previa visual */
  previewBgFrom: string;
  previewBgTo: string;
  previewAccent: string;
  previewAccentSecondary: string;
  hasParticlesPreview?: boolean;
}

export const VIP_CATALOG: readonly VipCatalogItem[] = [
  // 1. Skins Exclusivas de Chef 3D
  {
    skuId: 'vip_skin_royal_chocolatier',
    category: 'skins',
    nameEs: 'Maestro Chocolatier Real',
    nameEn: 'Royal Master Chocolatier',
    subtitleEs: 'Skin 3D · Panadería y Sala Competitiva',
    subtitleEn: '3D Skin · Bakery & Competitive Lobby',
    descEs:
      'Filipina de terciopelo cacao real con bordados de oro antiguo, pañoleta carmesí y toque artesanal de chocolatero.',
    descEn:
      'Royal cocoa velvet double-breasted coat with antique gold embroidery, crimson scarf, and master chocolatier toque.',
    priceMxn: 49,
    priceUsd: 2.99,
    priceDisplayMxn: '$49 MXN',
    priceDisplayUsd: '$2.99 USD',
    chefOutfitId: 'vip_royal_chocolatier',
    previewBgFrom: '#3b1c12',
    previewBgTo: '#1c0c07',
    previewAccent: '#e6b85c',
    previewAccentSecondary: '#9f2a3b',
  },
  {
    skuId: 'vip_skin_cyber_neon',
    category: 'skins',
    nameEs: 'Chef Cibernético de Neón',
    nameEn: 'Cyber Neon Chef',
    subtitleEs: 'Skin 3D · Panadería y Sala Competitiva',
    subtitleEn: '3D Skin · Bakery & Competitive Lobby',
    descEs:
      'Uniforme técnico obsidiana con ribetes luminosos cian-dorado, mandil metálico satinado y gorro de visor futurista.',
    descEn:
      'Obsidian tech-weave uniform with luminous cyan-gold piping, satin metallic apron, and futuristic visor toque.',
    priceMxn: 49,
    priceUsd: 2.99,
    priceDisplayMxn: '$49 MXN',
    priceDisplayUsd: '$2.99 USD',
    chefOutfitId: 'vip_cyber_neon',
    previewBgFrom: '#0c1f2c',
    previewBgTo: '#09101a',
    previewAccent: '#22d3ee',
    previewAccentSecondary: '#f59e0b',
  },
  {
    skuId: 'vip_skin_golden_emperor',
    category: 'skins',
    nameEs: 'Emperador del Horno Dorado',
    nameEn: 'Golden Oven Emperor',
    subtitleEs: 'Skin 3D · Acabado Oro 24K',
    subtitleEn: '3D Skin · 24K Brushed Gold Finish',
    descEs:
      'Filipina marfil imperial con solapas de oro pulido, mandil escarlata real y gorro metálico resplandeciente.',
    descEn:
      'Imperial ivory jacket with polished gold lapels, royal scarlet apron, and gleaming metallic crown toque.',
    priceMxn: 99,
    priceUsd: 4.99,
    priceDisplayMxn: '$99 MXN',
    priceDisplayUsd: '$4.99 USD',
    badgeEs: 'Popular',
    badgeEn: 'Popular',
    chefOutfitId: 'vip_golden_oven_emperor',
    previewBgFrom: '#58270a',
    previewBgTo: '#240d04',
    previewAccent: '#fbbf24',
    previewAccentSecondary: '#dc2626',
  },
  {
    skuId: 'vip_skin_imperial_particles',
    category: 'skins',
    nameEs: 'Chef Imperial con Partículas',
    nameEn: 'Imperial Chef with Particles',
    subtitleEs: 'Skin 3D Mítica · Aura de Partículas Doradas',
    subtitleEn: 'Mythic 3D Skin · Orbiting Gold Particles',
    descEs:
      'Uniforme imperial azul medianoche y oro bruñido rodeado de destellos dorados flotantes en tu panadería y en el Coliseo.',
    descEn:
      'Midnight-blue and burnished gold imperial uniform encircled by floating golden sparks in your bakery and the Coliseum.',
    priceMxn: 149,
    priceUsd: 7.99,
    priceDisplayMxn: '$149 MXN',
    priceDisplayUsd: '$7.99 USD',
    badgeEs: 'Edición Mítica',
    badgeEn: 'Mythic Edition',
    chefOutfitId: 'vip_imperial_chef',
    previewBgFrom: '#171333',
    previewBgTo: '#0d091c',
    previewAccent: '#fde047',
    previewAccentSecondary: '#818cf8',
    hasParticlesPreview: true,
  },

  // 2. Decoraciones y Paredes de Lujo (No disponibles con monedas normales)
  {
    skuId: 'vip_decor_marble_gold_wall',
    category: 'decor',
    nameEs: 'Pared de Mármol Negro con Vetas de Oro',
    nameEn: 'Black Marble & Gold Vein Wall',
    subtitleEs: 'Arquitectura 3D VIP · Incluye 6 Tramos',
    subtitleEn: 'VIP 3D Architecture · Includes 6 Segments',
    descEs:
      'Muro arquitectónico de mármol negro pulido con vetas doradas y zoclo de latón. Exclusivo VIP: no disponible con monedas.',
    descEn:
      'Polished black marble architectural wall with luminous gold veins and brass trim. VIP exclusive, unavailable for coins.',
    priceMxn: 49,
    priceUsd: 2.99,
    priceDisplayMxn: '$49 MXN',
    priceDisplayUsd: '$2.99 USD',
    shopItemId: 'vipWallBlackMarbleGold',
    shopGrantCount: 6,
    previewBgFrom: '#1c1917',
    previewBgTo: '#0c0a09',
    previewAccent: '#eab308',
    previewAccentSecondary: '#fde68a',
  },
  {
    skuId: 'vip_decor_crystal_copper_oven',
    category: 'decor',
    nameEs: 'Horno de Cristal y Cobre Pulido',
    nameEn: 'Crystal & Polished Copper Oven',
    subtitleEs: 'Pieza Central 3D de Lujo · Decoración VIP',
    subtitleEn: 'Luxury 3D Centerpiece · VIP Decor',
    descEs:
      'Horno escultórico de cobre martillado y cámara panorámica de cristal templado con luz cálida de exhibición.',
    descEn:
      'Sculptural hammered-copper hearth with panoramic tempered crystal dome and warm showcase firelight.',
    priceMxn: 99,
    priceUsd: 4.99,
    priceDisplayMxn: '$99 MXN',
    priceDisplayUsd: '$4.99 USD',
    badgeEs: 'Lujo 3D',
    badgeEn: '3D Luxury',
    shopItemId: 'vipOvenCrystalCopper',
    shopGrantCount: 1,
    previewBgFrom: '#4d2312',
    previewBgTo: '#1f0d06',
    previewAccent: '#f59e0b',
    previewAccentSecondary: '#93c5fd',
  },
  {
    skuId: 'vip_decor_gala_display',
    category: 'decor',
    nameEs: 'Vitrina Iluminada de Gala',
    nameEn: 'Illuminated Gala Display Case',
    subtitleEs: 'Exhibidor 3D VIP · Cristal y Latón Dorado',
    subtitleEn: 'VIP 3D Showcase · Crystal & Brushed Brass',
    descEs:
      'Vitrina de alta repostería de tres niveles con focos cálidos integrados, base de mármol y remates dorados.',
    descEn:
      'Three-tier haute patisserie display case with integrated warm spotlights, marble plinth, and golden trim.',
    priceMxn: 99,
    priceUsd: 4.99,
    priceDisplayMxn: '$99 MXN',
    priceDisplayUsd: '$4.99 USD',
    shopItemId: 'vipGalaDisplayCase',
    shopGrantCount: 1,
    previewBgFrom: '#3b2412',
    previewBgTo: '#1b0f07',
    previewAccent: '#fde047',
    previewAccentSecondary: '#e2e8f0',
  },
  {
    skuId: 'vip_decor_neon_vip_sign',
    category: 'decor',
    nameEs: 'Letrero Neón VIP',
    nameEn: 'VIP Golden Neon Sign',
    subtitleEs: 'Decoración Luminosa 3D · Alta Visibilidad',
    subtitleEn: 'Luminous 3D Decor · High-Contrast Glow',
    descEs:
      'Tótem luminoso con insignia VIP en neón dorado cálido sobre pedestal de nogal y bronce para la entrada de tu panadería.',
    descEn:
      'Warm golden neon VIP marquee standing on a walnut and bronze pedestal to crown your bakery entrance.',
    priceMxn: 19,
    priceUsd: 0.99,
    priceDisplayMxn: '$19 MXN',
    priceDisplayUsd: '$0.99 USD',
    shopItemId: 'vipNeonSign',
    shopGrantCount: 1,
    previewBgFrom: '#2e101c',
    previewBgTo: '#14070d',
    previewAccent: '#facc15',
    previewAccentSecondary: '#f472b6',
  },

  // 3. Marcos de Perfil Animados y Efectos de Duelo
  {
    skuId: 'vip_frame_solar_gold',
    category: 'profile_duel',
    nameEs: 'Marco Animado Halo Solar',
    nameEn: 'Animated Solar Halo Frame',
    subtitleEs: 'Marco de Perfil con Brillo Animado',
    subtitleEn: 'Animated Shimmering Profile Frame',
    descEs:
      'Borde animado de oro líquido que recorre tu foto de perfil en la Liga, Amigos y la Sala Competitiva.',
    descEn:
      'Animated liquid-gold border sweeping around your profile photo across League, Friends, and the Competitive Lobby.',
    priceMxn: 19,
    priceUsd: 0.99,
    priceDisplayMxn: '$19 MXN',
    priceDisplayUsd: '$0.99 USD',
    avatarFrameId: 'vip_solar_gold',
    previewBgFrom: '#452008',
    previewBgTo: '#1d0d04',
    previewAccent: '#fde047',
    previewAccentSecondary: '#f97316',
  },
  {
    skuId: 'vip_frame_imperial_aurora',
    category: 'profile_duel',
    nameEs: 'Marco Animado Corona Imperial',
    nameEn: 'Animated Imperial Crown Frame',
    subtitleEs: 'Marco de Perfil Animado · Rubí y Oro',
    subtitleEn: 'Animated Profile Frame · Ruby & Gold',
    descEs:
      'Marco de gala rubí imperial con destellos dorados animados y corona superior de prestigio.',
    descEn:
      'Imperial ruby gala frame with animated golden shimmer highlights and a crowned top ornament.',
    priceMxn: 49,
    priceUsd: 2.99,
    priceDisplayMxn: '$49 MXN',
    priceDisplayUsd: '$2.99 USD',
    avatarFrameId: 'vip_imperial_aurora',
    previewBgFrom: '#450a1e',
    previewBgTo: '#1c050d',
    previewAccent: '#fbbf24',
    previewAccentSecondary: '#fb7185',
  },
  {
    skuId: 'vip_fx_golden_confetti',
    category: 'profile_duel',
    nameEs: 'Efecto de Duelo: Lluvia de Oro',
    nameEn: 'Duel Victory FX: Golden Shower',
    subtitleEs: 'Efecto Visual al Ganar Minijuegos',
    subtitleEn: 'Visual Celebration on Minigame Wins',
    descEs:
      'Despliega un destello dorado y confeti artesanal cada vez que ganas una ronda en los 10 minijuegos (100% visual).',
    descEn:
      'Triggers a golden burst and artisan confetti shower every time you win a round in the 10 minigames (100% visual).',
    priceMxn: 49,
    priceUsd: 2.99,
    priceDisplayMxn: '$49 MXN',
    priceDisplayUsd: '$2.99 USD',
    duelEffectId: 'vip_fx_golden_confetti',
    previewBgFrom: '#3d2207',
    previewBgTo: '#1b0e04',
    previewAccent: '#facc15',
    previewAccentSecondary: '#fb923c',
  },
  {
    skuId: 'vip_emotes_royal_pack',
    category: 'profile_duel',
    nameEs: 'Paquete de Emotes Reales VIP',
    nameEn: 'Royal VIP Emote Pack',
    subtitleEs: '4 Reacciones Exclusivas en Duelos',
    subtitleEn: '4 Exclusive Live Duel Reactions',
    descEs:
      'Desbloquea 4 emotes exclusivos en vivo durante los duelos: 👑 ¡Majestuoso!, 🥂 ¡Brindis VIP!, 💎 ¡Obra de arte! y 🌟 ¡Nivel Michelin!.',
    descEn:
      'Unlocks 4 exclusive live duel emotes: 👑 Majestic!, 🥂 VIP Toast!, 💎 Masterpiece! and 🌟 Michelin Tier!.',
    priceMxn: 19,
    priceUsd: 0.99,
    priceDisplayMxn: '$19 MXN',
    priceDisplayUsd: '$0.99 USD',
    unlocksVipEmotes: true,
    previewBgFrom: '#2b1b0e',
    previewBgTo: '#140c06',
    previewAccent: '#fbbf24',
    previewAccentSecondary: '#38bdf8',
  },

  // 4. Pase Dorado de Temporada (Season Pass VIP)
  {
    skuId: 'vip_season_pass_s1',
    category: 'season_pass',
    nameEs: 'Pase Dorado · Temporada 1: Horno Dorado',
    nameEn: 'Golden Pass · Season 1: Golden Hearth',
    subtitleEs: 'Fila Premium Completa de Temporada',
    subtitleEn: 'Full Premium Season Reward Track',
    descEs:
      'Desbloquea la fila dorada de recompensas cosméticas de la Temporada 1 al avanzar en Liga (marcos, monedas de panadería y distinciones VIP sin alterar el LP).',
    descEn:
      'Unlocks the golden cosmetic reward track for Season 1 as you climb leagues (frames, bakery coins & VIP prestige honors with zero LP advantage).',
    priceMxn: 149,
    priceUsd: 7.99,
    priceDisplayMxn: '$149 MXN',
    priceDisplayUsd: '$7.99 USD',
    badgeEs: 'Mejor Valor',
    badgeEn: 'Best Value',
    unlocksSeasonPassId: 's1_horno_dorado',
    previewBgFrom: '#542609',
    previewBgTo: '#1f0d04',
    previewAccent: '#fde047',
    previewAccentSecondary: '#f59e0b',
    hasParticlesPreview: true,
  },
] as const;

export const VALID_VIP_SKU_IDS: readonly VipSkuId[] = VIP_CATALOG.map((item) => item.skuId);

export function isValidVipSkuId(value: unknown): value is VipSkuId {
  return typeof value === 'string' && (VALID_VIP_SKU_IDS as readonly string[]).includes(value);
}

export function getVipItemBySku(skuId: VipSkuId | string): VipCatalogItem | undefined {
  return VIP_CATALOG.find((item) => item.skuId === skuId);
}

export interface VipSeasonPassTierReward {
  tier: 'masa_madre' | 'hornero' | 'panadero_artesanal' | 'maestro_pastelero' | 'gran_maestro';
  titleEs: string;
  titleEn: string;
  rewardCoins: number;
  bonusTicketCount: number;
  cosmeticNoteEs: string;
  cosmeticNoteEn: string;
}

export const VIP_SEASON_1_PREMIUM_TRACK: readonly VipSeasonPassTierReward[] = [
  {
    tier: 'masa_madre',
    titleEs: 'Sello Dorado de Entrada',
    titleEn: 'Golden Entry Seal',
    rewardCoins: 450,
    bonusTicketCount: 3,
    cosmeticNoteEs: 'Insignia Pase Dorado + 3 Boletos Dorados',
    cosmeticNoteEn: 'Golden Pass Badge + 3 Golden Tickets',
  },
  {
    tier: 'hornero',
    titleEs: 'Cofre del Horno Imperial',
    titleEn: 'Imperial Hearth Chest',
    rewardCoins: 900,
    bonusTicketCount: 5,
    cosmeticNoteEs: 'Bono decorativo de panadería + 5 Boletos',
    cosmeticNoteEn: 'Bakery decor fund + 5 Golden Tickets',
  },
  {
    tier: 'panadero_artesanal',
    titleEs: 'Gala de Alta Repostería',
    titleEn: 'Haute Patisserie Gala',
    rewardCoins: 1600,
    bonusTicketCount: 8,
    cosmeticNoteEs: 'Distinción Artesanal VIP + 8 Boletos',
    cosmeticNoteEn: 'VIP Artisan Honor + 8 Golden Tickets',
  },
  {
    tier: 'maestro_pastelero',
    titleEs: 'Reserva Real de Oro',
    titleEn: 'Royal Gold Reserve',
    rewardCoins: 2800,
    bonusTicketCount: 12,
    cosmeticNoteEs: 'Fondo de Lujo + 12 Boletos Dorados',
    cosmeticNoteEn: 'Luxury Fund + 12 Golden Tickets',
  },
  {
    tier: 'gran_maestro',
    titleEs: 'Tesoro Supremo Horno Dorado',
    titleEn: 'Supreme Golden Hearth Vault',
    rewardCoins: 5000,
    bonusTicketCount: 20,
    cosmeticNoteEs: 'Distinción Suprema S1 + 20 Boletos Dorados',
    cosmeticNoteEn: 'S1 Supreme Honor + 20 Golden Tickets',
  },
] as const;

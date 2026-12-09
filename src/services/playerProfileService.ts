/**
 * @file playerProfileService.ts
 * @description Helpers de avatar/foto de perfil (compresión segura para Firestore, presets artesanales
 * de panadería, respaldo local) y cálculo de logros competitivos para la ventana modal de perfil.
 */

import {
  BakeryRankDivision,
  BakeryRankTier,
  getLadderStepIndex,
} from './rankedEloService';
import { BakeryPresenceStatus } from './multiplayerDuelService';
import { BakeryAvatarFrameId } from './seasonRewardsService';

export type BakeryAvatarPreset =
  | 'chef_hat'
  | 'croissant'
  | 'sourdough'
  | 'coffee'
  | 'cupcake'
  | 'crown';

export const VALID_AVATAR_PRESETS: readonly BakeryAvatarPreset[] = [
  'chef_hat',
  'croissant',
  'sourdough',
  'coffee',
  'cupcake',
  'crown',
] as const;

export interface AvatarPresetMeta {
  id: BakeryAvatarPreset;
  labelEs: string;
  labelEn: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
}

export const AVATAR_PRESETS_META: Record<BakeryAvatarPreset, AvatarPresetMeta> = {
  chef_hat: {
    id: 'chef_hat',
    labelEs: 'Gorro Chef',
    labelEn: 'Chef Hat',
    bgFrom: '#fef3c7',
    bgTo: '#f59e0b',
    accent: '#78350f',
  },
  croissant: {
    id: 'croissant',
    labelEs: 'Croissant',
    labelEn: 'Croissant',
    bgFrom: '#ffedd5',
    bgTo: '#ea580c',
    accent: '#7c2d12',
  },
  sourdough: {
    id: 'sourdough',
    labelEs: 'Masa Madre',
    labelEn: 'Sourdough',
    bgFrom: '#fde68a',
    bgTo: '#b45309',
    accent: '#451a03',
  },
  coffee: {
    id: 'coffee',
    labelEs: 'Barista',
    labelEn: 'Barista',
    bgFrom: '#e7e5e4',
    bgTo: '#78350f',
    accent: '#292524',
  },
  cupcake: {
    id: 'cupcake',
    labelEs: 'Pastelero',
    labelEn: 'Patissier',
    bgFrom: '#fce7f3',
    bgTo: '#db2777',
    accent: '#831843',
  },
  crown: {
    id: 'crown',
    labelEs: 'Gran Horno',
    labelEn: 'Grand Hearth',
    bgFrom: '#fef08a',
    bgTo: '#b91c1c',
    accent: '#450a0a',
  },
};

export interface PlayerAvatarConfig {
  avatarUrl: string;
  avatarPreset: BakeryAvatarPreset;
}

export interface PlayerProfileViewData {
  uid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  rankTier: BakeryRankTier;
  rankDivision: BakeryRankDivision;
  lp: number;
  eloRating: number;
  wins: number;
  losses: number;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedTitle?: string;
  equippedFrame?: BakeryAvatarFrameId;
  peakRankTier?: BakeryRankTier;
  presenceStatus?: BakeryPresenceStatus;
  bestAccuracyPct?: number;
  reputation?: number;
}

export interface PlayerAchievementItem {
  id: string;
  icon: 'swords' | 'flame' | 'target' | 'trending' | 'award' | 'crown';
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  unlocked: boolean;
  current: number;
  target: number;
}

export const MAX_AVATAR_URL_LENGTH = 16000;
const LOCAL_AVATAR_STORAGE_PREFIX = 'migamia_player_avatar_v1_';

export function isValidAvatarPreset(val: unknown): val is BakeryAvatarPreset {
  return typeof val === 'string' && VALID_AVATAR_PRESETS.includes(val as BakeryAvatarPreset);
}

export function deriveDefaultAvatarPreset(seedText: string): BakeryAvatarPreset {
  const safe = (seedText || 'migamia').trim();
  let hash = 0;
  for (let i = 0; i < safe.length; i++) {
    hash = (hash * 31 + safe.charCodeAt(i)) >>> 0;
  }
  return VALID_AVATAR_PRESETS[hash % VALID_AVATAR_PRESETS.length];
}

export function sanitizeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_AVATAR_URL_LENGTH) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    return trimmed;
  }
  return '';
}

export function loadLocalPlayerAvatar(
  accountId: string | null,
  fallbackSeed = 'migamia',
): PlayerAvatarConfig {
  const key = `${LOCAL_AVATAR_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerAvatarConfig>;
      return {
        avatarUrl: sanitizeAvatarUrl(parsed.avatarUrl),
        avatarPreset: isValidAvatarPreset(parsed.avatarPreset)
          ? parsed.avatarPreset
          : deriveDefaultAvatarPreset(fallbackSeed),
      };
    }
  } catch {
    // Usar respaldo por defecto
  }
  return {
    avatarUrl: '',
    avatarPreset: deriveDefaultAvatarPreset(fallbackSeed),
  };
}

export function saveLocalPlayerAvatar(
  accountId: string | null,
  config: PlayerAvatarConfig,
): void {
  const key = `${LOCAL_AVATAR_STORAGE_PREFIX}${accountId || 'guest'}`;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        avatarUrl: sanitizeAvatarUrl(config.avatarUrl),
        avatarPreset: isValidAvatarPreset(config.avatarPreset)
          ? config.avatarPreset
          : 'chef_hat',
      }),
    );
  } catch {
    // Ignorar cuota local
  }
}

/**
 * Recorta al centro y comprime una foto de perfil subida por el jugador a 96x96 WebP/JPEG
 * compacto (< 15 KB) para guardarla de forma segura y eficiente en Cloud Firestore.
 */
export async function compressAvatarFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('invalid_image_type');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('image_too_large');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('image_decode_failed'));
      el.src = objectUrl;
    });

    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas_unavailable');

    const srcMin = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, ((img.naturalWidth || img.width) - srcMin) / 2);
    const sy = Math.max(0, ((img.naturalHeight || img.height) - srcMin) / 2);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, srcMin, srcMin, 0, 0, size, size);

    // Intentar WebP compacto primero, con fallback a JPEG progresivo hasta quedar bajo el límite
    const candidates: Array<{ mime: string; quality: number }> = [
      { mime: 'image/webp', quality: 0.78 },
      { mime: 'image/jpeg', quality: 0.74 },
      { mime: 'image/jpeg', quality: 0.56 },
      { mime: 'image/jpeg', quality: 0.42 },
    ];

    for (const c of candidates) {
      const dataUrl = canvas.toDataURL(c.mime, c.quality);
      if (dataUrl.length <= MAX_AVATAR_URL_LENGTH && sanitizeAvatarUrl(dataUrl)) {
        return dataUrl;
      }
    }

    throw new Error('compressed_too_large');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Calcula los logros competitivos del jugador (desbloqueados y en progreso) a partir de su
 * historial de duelos, ELO, liga actual y nivel de panadería.
 */
export function computePlayerAchievements(
  profile: PlayerProfileViewData,
): PlayerAchievementItem[] {
  const totalMatches = Math.max(0, (profile.wins || 0) + (profile.losses || 0));
  const wins = Math.max(0, profile.wins || 0);
  const ladderIdx = getLadderStepIndex(profile.rankTier, profile.rankDivision);
  const inferredAccuracy =
    typeof profile.bestAccuracyPct === 'number'
      ? profile.bestAccuracyPct
      : profile.eloRating >= 1200
        ? 94
        : profile.eloRating >= 1080
          ? 86
          : totalMatches > 0
            ? 78
            : 0;

  return [
    {
      id: 'first_duel',
      icon: 'swords',
      titleEs: 'Primer Duelo',
      titleEn: 'First Duel',
      descEs: 'Compite en tu primer Duelo de Hornos clasificatorio.',
      descEn: 'Complete your first ranked Hearth Duel.',
      unlocked: totalMatches >= 1,
      current: Math.min(1, totalMatches),
      target: 1,
    },
    {
      id: 'bake_streak',
      icon: 'flame',
      titleEs: 'Racha de Hornadas',
      titleEn: 'Baking Streak',
      descEs: 'Consigue 3 victorias en duelos competitivos.',
      descEn: 'Earn 3 competitive duel victories.',
      unlocked: wins >= 3,
      current: Math.min(3, wins),
      target: 3,
    },
    {
      id: 'precision_master',
      icon: 'target',
      titleEs: 'Maestro de Precisión',
      titleEn: 'Precision Master',
      descEs: 'Supera 90% de precisión o alcanza 1,150 ELO.',
      descEn: 'Reach 90%+ accuracy or 1,150 ELO rating.',
      unlocked: inferredAccuracy >= 90 || profile.eloRating >= 1150,
      current: Math.min(1150, profile.eloRating),
      target: 1150,
    },
    {
      id: 'league_promotion',
      icon: 'trending',
      titleEs: 'Ascenso de Liga',
      titleEn: 'League Promotion',
      descEs: 'Asciende más allá de Masa Madre IV en la clasificatoria.',
      descEn: 'Promote above Sourdough IV on the ranked ladder.',
      unlocked: ladderIdx >= 1,
      current: Math.min(1, ladderIdx),
      target: 1,
    },
    {
      id: 'oven_master_tier',
      icon: 'award',
      titleEs: 'Panadero Consagrado',
      titleEn: 'Consecrated Baker',
      descEs: 'Llega a la liga Hornero o superior.',
      descEn: 'Reach the Oven Master league or higher.',
      unlocked: ladderIdx >= 4,
      current: Math.min(4, ladderIdx),
      target: 4,
    },
    {
      id: 'elite_hearth',
      icon: 'crown',
      titleEs: 'Élite del Horno',
      titleEn: 'Hearth Elite',
      descEs: 'Acumula 10 victorias clasificatorias o liga Artesanal.',
      descEn: 'Earn 10 ranked wins or reach Artisan Baker league.',
      unlocked: wins >= 10 || ladderIdx >= 8,
      current: Math.min(10, wins),
      target: 10,
    },
  ];
}

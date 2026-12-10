/**
 * @file bakeryDirectoryService.ts
 * @description Servicio modular de identidad de panadería (`NombrePanadería#1234`),
 * verificación de unicidad, directorio público de búsqueda y lista de panaderías amigas
 * sincronizada con Cloud Firestore (`/bakeryProfiles/{uid}` y `/users/{uid}/friends/{friendId}`).
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BakeryPresenceStatus,
  BidirectionalFriendshipRecord,
  multiplayerDuelService,
} from './multiplayerDuelService';
import {
  BakeryAvatarPreset,
  deriveDefaultAvatarPreset,
  isValidAvatarPreset,
  loadLocalPlayerAvatar,
  PlayerAvatarConfig,
  sanitizeAvatarUrl,
  saveLocalPlayerAvatar,
} from './playerProfileService';
import {
  BakeryRankDivision,
  BakeryRankTier,
  deriveRivalRankedStats,
  loadLocalRankedStats,
  sanitizeRankedStats,
} from './rankedEloService';
import {
  BakeryTitleId,
  DEFAULT_EQUIPPED_TITLE,
  isValidBakeryTitleId,
  loadLocalEquippedTitle,
  saveLocalEquippedTitle,
} from './duelMissionsAndTitlesService';
import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  isValidAvatarFrameId,
  loadLocalEquippedFrame,
  saveLocalEquippedFrame,
} from './seasonRewardsService';
import {
  ChefOutfitId,
  DEFAULT_CHEF_OUTFIT,
  isValidChefOutfitId,
  loadLocalEquippedChefOutfit,
  saveLocalEquippedChefOutfit,
} from './chefStyleService';

export interface BakeryIdentityProfile {
  uid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  bakeryNameLower: string;
  fullTagLower: string;
  normalizedName: string;
  normalizedFullTag: string;
  cityCode: string;
  level: number;
  visibility: 'public';
  rankTier: BakeryRankTier;
  rankDivision: BakeryRankDivision;
  lp: number;
  eloRating: number;
  wins: number;
  losses: number;
  presenceStatus: BakeryPresenceStatus;
  lastActiveAt: number;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedTitle?: BakeryTitleId;
  equippedFrame?: BakeryAvatarFrameId;
  equippedOutfit?: ChefOutfitId;
  updatedAt: number;
}

export interface BakeryFriendContact {
  ownerId: string;
  friendUid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  addedAt: number;
}

export interface IncomingFriendRequest {
  friendshipId: string;
  fromUid: string;
  fromBakeryName: string;
  fromTagCode: string;
  fromFullTag: string;
  fromCityCode: string;
  fromLevel: number;
  createdAt: number;
}

export interface RegisterBakeryIdentityResult {
  ok: boolean;
  profile?: BakeryIdentityProfile;
  reason?: 'invalid_name' | 'invalid_tag' | 'tag_taken' | 'network_error';
  syncedToCloud: boolean;
}

export interface SearchBakeriesResult {
  ok: boolean;
  results: BakeryIdentityProfile[];
  source: 'firestore' | 'local_fallback';
  errorCode?: 'network_error' | 'unauthenticated';
}

const LOCAL_IDENTITY_STORAGE_PREFIX = 'migamia_bakery_identity_v1_';
const LOCAL_DIRECTORY_CACHE_KEY = 'migamia_bakery_directory_cache_v1';
const LOCAL_FRIENDS_STORAGE_PREFIX = 'migamia_bakery_friends_v1_';

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const TAG_CODE_PATTERN = /^\d{4}$/;
export const MIN_BAKERY_NAME_LENGTH = 2;
export const MAX_BAKERY_NAME_LENGTH = 24;
const NETWORK_TIMEOUT_MS = 8500;

/**
 * Semilla de panaderías de la comunidad disponibles en el directorio
 * para pruebas inmediatas y respaldo local.
 */
const COMMUNITY_SEED_PROFILES: ReadonlyArray<BakeryIdentityProfile> = [
  {
    uid: 'community_sol_1234',
    bakeryName: 'PanaderíaSol',
    tagCode: '1234',
    fullTag: 'PanaderíaSol#1234',
    bakeryNameLower: 'panaderíasol',
    fullTagLower: 'panaderíasol#1234',
    normalizedName: 'panaderiasol',
    normalizedFullTag: 'panaderiasol#1234',
    cityCode: 'mx',
    level: 6,
    visibility: 'public',
    rankTier: 'hornero',
    rankDivision: 'III',
    lp: 64,
    eloRating: 1210,
    wins: 14,
    losses: 7,
    presenceStatus: 'online',
    lastActiveAt: 1733680000000,
    avatarPreset: 'sourdough',
    equippedTitle: 'hornero_implacable',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_espiga_4821',
    bakeryName: 'Panadería La Espiga',
    tagCode: '4821',
    fullTag: 'Panadería La Espiga#4821',
    bakeryNameLower: 'panadería la espiga',
    fullTagLower: 'panadería la espiga#4821',
    normalizedName: 'panaderia la espiga',
    normalizedFullTag: 'panaderia la espiga#4821',
    cityCode: 'es',
    level: 10,
    visibility: 'public',
    rankTier: 'panadero_artesanal',
    rankDivision: 'II',
    lp: 78,
    eloRating: 1485,
    wins: 28,
    losses: 11,
    presenceStatus: 'online',
    lastActiveAt: 1733680000000,
    avatarPreset: 'chef_hat',
    equippedTitle: 'maestro_pastelero',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_sol_1042',
    bakeryName: 'Horno del Sol',
    tagCode: '1042',
    fullTag: 'Horno del Sol#1042',
    bakeryNameLower: 'horno del sol',
    fullTagLower: 'horno del sol#1042',
    normalizedName: 'horno del sol',
    normalizedFullTag: 'horno del sol#1042',
    cityCode: 'mx',
    level: 7,
    visibility: 'public',
    rankTier: 'hornero',
    rankDivision: 'I',
    lp: 42,
    eloRating: 1315,
    wins: 19,
    losses: 9,
    presenceStatus: 'in_lobby',
    lastActiveAt: 1733680000000,
    avatarPreset: 'croissant',
    equippedTitle: 'mano_de_oro',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_miga_2480',
    bakeryName: 'La Miga Dorada',
    tagCode: '2480',
    fullTag: 'La Miga Dorada#2480',
    bakeryNameLower: 'la miga dorada',
    fullTagLower: 'la miga dorada#2480',
    normalizedName: 'la miga dorada',
    normalizedFullTag: 'la miga dorada#2480',
    cityCode: 'fr',
    level: 11,
    visibility: 'public',
    rankTier: 'maestro_pastelero',
    rankDivision: 'III',
    lp: 55,
    eloRating: 1790,
    wins: 41,
    losses: 15,
    presenceStatus: 'online',
    lastActiveAt: 1733680000000,
    avatarPreset: 'cupcake',
    equippedTitle: 'maestro_pastelero',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_cafe_7715',
    bakeryName: 'Café & Canela',
    tagCode: '7715',
    fullTag: 'Café & Canela#7715',
    bakeryNameLower: 'café & canela',
    fullTagLower: 'café & canela#7715',
    normalizedName: 'cafe & canela',
    normalizedFullTag: 'cafe & canela#7715',
    cityCode: 'co',
    level: 5,
    visibility: 'public',
    rankTier: 'masa_madre',
    rankDivision: 'I',
    lp: 82,
    eloRating: 1120,
    wins: 10,
    losses: 6,
    presenceStatus: 'online',
    lastActiveAt: 1733680000000,
    avatarPreset: 'coffee',
    equippedTitle: 'panadero_madrugador',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_dulce_3391',
    bakeryName: 'Dulce Trigo',
    tagCode: '3391',
    fullTag: 'Dulce Trigo#3391',
    bakeryNameLower: 'dulce trigo',
    fullTagLower: 'dulce trigo#3391',
    normalizedName: 'dulce trigo',
    normalizedFullTag: 'dulce trigo#3391',
    cityCode: 'es',
    level: 9,
    visibility: 'public',
    rankTier: 'panadero_artesanal',
    rankDivision: 'IV',
    lp: 36,
    eloRating: 1410,
    wins: 22,
    losses: 12,
    presenceStatus: 'in_duel',
    lastActiveAt: 1733680000000,
    avatarPreset: 'sourdough',
    equippedTitle: 'hornero_implacable',
    updatedAt: 1733680000000,
  },
  {
    uid: 'community_sakura_8804',
    bakeryName: 'Panadería Sakura',
    tagCode: '8804',
    fullTag: 'Panadería Sakura#8804',
    bakeryNameLower: 'panadería sakura',
    fullTagLower: 'panadería sakura#8804',
    normalizedName: 'panaderia sakura',
    normalizedFullTag: 'panaderia sakura#8804',
    cityCode: 'jp',
    level: 14,
    visibility: 'public',
    rankTier: 'gran_maestro',
    rankDivision: 'APEX',
    lp: 245,
    eloRating: 2180,
    wins: 64,
    losses: 14,
    presenceStatus: 'online',
    lastActiveAt: 1733680000000,
    avatarPreset: 'crown',
    equippedTitle: 'leyenda_horno',
    updatedAt: 1733680000000,
  },
];

export function normalizeSearchText(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function normalizeLowerText(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Elimina espacios y acentos para comparar etiquetas con o sin espacios (ej. `PanaderíaLaEspiga` == `Panadería La Espiga`) */
function toCompactKey(raw: string): string {
  return normalizeSearchText(raw).replace(/\s+/g, '');
}

export function cleanBakeryName(raw: string): string {
  return (raw || '').trim().replace(/\s+/g, ' ').slice(0, MAX_BAKERY_NAME_LENGTH);
}

export function isValidTagCode(code: string): boolean {
  return TAG_CODE_PATTERN.test((code || '').trim());
}

export function formatTagCodeInput(raw: string): string {
  return (raw || '').replace(/\D+/g, '').slice(0, 4);
}

export function generateRandomTagCode(): string {
  const num = Math.floor(Math.random() * 10000);
  return String(num).padStart(4, '0');
}

export function buildFullBakeryTag(bakeryName: string, tagCode: string): string {
  const cleanName = cleanBakeryName(bakeryName) || 'Miga Mía';
  const cleanTag = formatTagCodeInput(tagCode).padStart(4, '0');
  return `${cleanName}#${cleanTag}`;
}

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '').toLowerCase();
  const msg = String((err as { message?: unknown }).message || '').toLowerCase();
  return (
    code.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission_denied')
  );
}

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new Error(`firestore_timeout:${label}`));
    }, NETWORK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

function parseTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return Date.now();
}

function getActiveVerifiedFirebaseUid(): string | null {
  try {
    const currentUser = auth.currentUser;
    if (
      !currentUser ||
      !currentUser.uid ||
      !currentUser.emailVerified ||
      !SAFE_ID_PATTERN.test(currentUser.uid)
    ) {
      return null;
    }
    return currentUser.uid;
  } catch {
    return null;
  }
}

function getActiveSignedInFirebaseUid(): string | null {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.uid || !SAFE_ID_PATTERN.test(currentUser.uid)) {
      return null;
    }
    return currentUser.uid;
  } catch {
    return null;
  }
}

function readLocalDirectoryCache(): BakeryIdentityProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_DIRECTORY_CACHE_KEY);
    if (!raw) return [...COMMUNITY_SEED_PROFILES];
    const parsed = JSON.parse(raw) as BakeryIdentityProfile[];
    if (!Array.isArray(parsed)) return [...COMMUNITY_SEED_PROFILES];
    const byUid = new Map<string, BakeryIdentityProfile>();
    for (const seed of COMMUNITY_SEED_PROFILES) {
      byUid.set(seed.uid, seed);
    }
    for (const item of parsed) {
      if (item && typeof item.uid === 'string' && typeof item.fullTag === 'string') {
        const normalized = docToIdentityProfile(item.uid, item as unknown as Record<string, unknown>);
        if (normalized) {
          byUid.set(normalized.uid, normalized);
        }
      }
    }
    return Array.from(byUid.values());
  } catch {
    return [...COMMUNITY_SEED_PROFILES];
  }
}

function upsertLocalDirectoryCache(profile: BakeryIdentityProfile): void {
  try {
    const existing = readLocalDirectoryCache();
    const byUid = new Map<string, BakeryIdentityProfile>();
    for (const item of existing) {
      byUid.set(item.uid, item);
    }
    byUid.set(profile.uid, profile);
    localStorage.setItem(LOCAL_DIRECTORY_CACHE_KEY, JSON.stringify(Array.from(byUid.values())));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

function saveLocalIdentityProfile(accountId: string, profile: BakeryIdentityProfile): void {
  try {
    localStorage.setItem(`${LOCAL_IDENTITY_STORAGE_PREFIX}${accountId}`, JSON.stringify(profile));
    upsertLocalDirectoryCache(profile);
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

export function loadLocalIdentityProfile(accountId: string | null): BakeryIdentityProfile | null {
  if (!accountId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_IDENTITY_STORAGE_PREFIX}${accountId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed) return null;
    return docToIdentityProfile(String(parsed.uid || accountId), parsed);
  } catch {
    return null;
  }
}

function readLocalFriends(accountId: string): BakeryFriendContact[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_FRIENDS_STORAGE_PREFIX}${accountId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BakeryFriendContact[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f) =>
        f &&
        typeof f.friendUid === 'string' &&
        typeof f.bakeryName === 'string' &&
        typeof f.tagCode === 'string',
    );
  } catch {
    return [];
  }
}

function writeLocalFriends(accountId: string, friends: BakeryFriendContact[]): void {
  try {
    localStorage.setItem(`${LOCAL_FRIENDS_STORAGE_PREFIX}${accountId}`, JSON.stringify(friends));
  } catch {
    // Ignorar errores de cuota
  }
}

function docToIdentityProfile(id: string, data: Record<string, unknown>): BakeryIdentityProfile | null {
  const uid = typeof data.uid === 'string' && data.uid ? data.uid : id;
  const bakeryName = typeof data.bakeryName === 'string' ? cleanBakeryName(data.bakeryName) : '';
  const tagCode = typeof data.tagCode === 'string' ? data.tagCode.trim() : '';
  if (!bakeryName || !isValidTagCode(tagCode)) return null;
  const fullTag =
    typeof data.fullTag === 'string' && data.fullTag.includes('#')
      ? data.fullTag.trim()
      : `${bakeryName}#${tagCode}`;
  const bakeryNameLower =
    typeof data.bakeryNameLower === 'string' && data.bakeryNameLower
      ? normalizeLowerText(data.bakeryNameLower)
      : normalizeLowerText(bakeryName);
  const fullTagLower =
    typeof data.fullTagLower === 'string' && data.fullTagLower
      ? normalizeLowerText(data.fullTagLower)
      : `${bakeryNameLower}#${tagCode}`;
  const normalizedName =
    typeof data.normalizedName === 'string' && data.normalizedName
      ? normalizeSearchText(data.normalizedName)
      : normalizeSearchText(bakeryName);
  const normalizedFullTag =
    typeof data.normalizedFullTag === 'string' && data.normalizedFullTag
      ? normalizeSearchText(data.normalizedFullTag)
      : `${normalizedName}#${tagCode}`;
  const cityCode =
    typeof data.cityCode === 'string' && data.cityCode ? data.cityCode.toLowerCase() : 'mx';
  const level =
    typeof data.level === 'number' && Number.isFinite(data.level)
      ? Math.max(1, Math.floor(data.level))
      : 1;

  const hasExplicitRank = typeof data.rankTier === 'string';
  const ranked = hasExplicitRank
    ? sanitizeRankedStats({
        rankTier: data.rankTier as BakeryRankTier,
        rankDivision: data.rankDivision as BakeryRankDivision,
        lp: Number(data.lp ?? 0),
        eloRating: Number(data.eloRating ?? 1000),
        wins: Number(data.wins ?? 0),
        losses: Number(data.losses ?? 0),
      })
    : uid.startsWith('community_')
      ? deriveRivalRankedStats(level, tagCode.charCodeAt(0) || 1)
      : sanitizeRankedStats(undefined);

  const rawPresence = data.presenceStatus;
  const presenceStatus: BakeryPresenceStatus =
    rawPresence === 'online' ||
    rawPresence === 'in_lobby' ||
    rawPresence === 'in_duel' ||
    rawPresence === 'offline'
      ? rawPresence
      : 'online';

  const updatedAtMs = parseTimestampMs(data.updatedAt);
  const lastActiveAt =
    typeof data.lastActiveAt === 'number' && Number.isFinite(data.lastActiveAt)
      ? data.lastActiveAt
      : updatedAtMs;

  const avatarUrl = sanitizeAvatarUrl(data.avatarUrl);
  const avatarPreset: BakeryAvatarPreset = isValidAvatarPreset(data.avatarPreset)
    ? data.avatarPreset
    : deriveDefaultAvatarPreset(bakeryName);
  const equippedTitle: BakeryTitleId = isValidBakeryTitleId(data.equippedTitle)
    ? data.equippedTitle
    : DEFAULT_EQUIPPED_TITLE;
  const equippedFrame: BakeryAvatarFrameId = isValidAvatarFrameId(data.equippedFrame)
    ? data.equippedFrame
    : DEFAULT_EQUIPPED_FRAME;
  const equippedOutfit: ChefOutfitId = isValidChefOutfitId(data.equippedOutfit)
    ? data.equippedOutfit
    : DEFAULT_CHEF_OUTFIT;

  return {
    uid,
    bakeryName,
    tagCode,
    fullTag,
    bakeryNameLower,
    fullTagLower,
    normalizedName,
    normalizedFullTag,
    cityCode,
    level,
    visibility: 'public',
    rankTier: ranked.rankTier,
    rankDivision: ranked.rankDivision,
    lp: ranked.lp,
    eloRating: ranked.eloRating,
    wins: ranked.wins,
    losses: ranked.losses,
    presenceStatus,
    lastActiveAt,
    avatarUrl,
    avatarPreset,
    equippedTitle,
    equippedFrame,
    equippedOutfit,
    updatedAt: updatedAtMs,
  };
}

/**
 * Evalúa si un perfil coincide con la consulta de búsqueda (insensible a mayúsculas/minúsculas,
 * acentos y espacios extras, soportando etiqueta completa, solo código con/sin `#`, o nombre parcial/exacto).
 */
function matchesSearchQuery(
  profile: BakeryIdentityProfile,
  parsedQuery: {
    mode: 'recent' | 'tag_only' | 'full_tag' | 'name';
    targetTag: string;
    targetNameLower: string;
    targetNormalizedName: string;
    targetCompactName: string;
    targetFullTagLower: string;
    targetNormalizedFullTag: string;
    targetCompactFullTag: string;
    rawDigits: string;
  },
): boolean {
  if (parsedQuery.mode === 'recent') return true;

  const profileNameLower = profile.bakeryNameLower || normalizeLowerText(profile.bakeryName);
  const profileFullTagLower = profile.fullTagLower || `${profileNameLower}#${profile.tagCode}`;
  const profileNormName = profile.normalizedName || normalizeSearchText(profile.bakeryName);
  const profileNormFull = profile.normalizedFullTag || `${profileNormName}#${profile.tagCode}`;
  const profileCompactName = toCompactKey(profile.bakeryName);
  const profileCompactFull = `${profileCompactName}#${profile.tagCode}`;

  if (parsedQuery.mode === 'tag_only') {
    return profile.tagCode === parsedQuery.targetTag;
  }

  if (parsedQuery.mode === 'full_tag') {
    if (
      profileFullTagLower === parsedQuery.targetFullTagLower ||
      profileNormFull === parsedQuery.targetNormalizedFullTag ||
      profileCompactFull === parsedQuery.targetCompactFullTag
    ) {
      return true;
    }
    // También permitir coincidencia cuando el código coincide y el nombre es parcial o sin espacios (ej. PanaderíaLaEspiga#4821)
    if (profile.tagCode === parsedQuery.targetTag) {
      return (
        profileNormName.includes(parsedQuery.targetNormalizedName) ||
        parsedQuery.targetNormalizedName.includes(profileNormName) ||
        profileCompactName.includes(parsedQuery.targetCompactName) ||
        parsedQuery.targetCompactName.includes(profileCompactName)
      );
    }
    return false;
  }

  // Modo 'name' (coincidencia parcial o exacta del nombre, con o sin espacios/acentos, o dígitos parciales)
  if (
    profileNameLower.includes(parsedQuery.targetNameLower) ||
    profileNormName.includes(parsedQuery.targetNormalizedName) ||
    profileFullTagLower.includes(parsedQuery.targetNameLower) ||
    profileNormFull.includes(parsedQuery.targetNormalizedName)
  ) {
    return true;
  }
  if (
    parsedQuery.targetCompactName.length >= 2 &&
    (profileCompactName.includes(parsedQuery.targetCompactName) ||
      profileCompactFull.includes(parsedQuery.targetCompactName))
  ) {
    return true;
  }
  if (parsedQuery.rawDigits.length >= 2 && profile.tagCode.includes(parsedQuery.rawDigits)) {
    return true;
  }
  return false;
}

export const bakeryDirectoryService = {
  /**
   * Verifica si la combinación `NombrePanadería#1234` está disponible para este jugador.
   * Devuelve `true` si está libre o si ya pertenece al mismo `uid`.
   */
  async checkFullTagAvailability(
    bakeryName: string,
    tagCode: string,
    currentUid: string,
  ): Promise<{ available: boolean; source: 'firestore' | 'local' }> {
    const cleanedName = cleanBakeryName(bakeryName);
    const cleanedTag = formatTagCodeInput(tagCode);
    if (cleanedName.length < MIN_BAKERY_NAME_LENGTH || !isValidTagCode(cleanedTag)) {
      return { available: false, source: 'local' };
    }

    const normalizedName = normalizeSearchText(cleanedName);
    const normalizedFullTag = `${normalizedName}#${cleanedTag}`;
    const compactTarget = `${toCompactKey(cleanedName)}#${cleanedTag}`;

    const signedInUid = getActiveSignedInFirebaseUid();
    if (signedInUid && isNavigatorOnline()) {
      const path = 'bakeryProfiles';
      try {
        const q = query(
          collection(db, 'bakeryProfiles'),
          where('visibility', '==', 'public'),
          where('normalizedFullTag', '==', normalizedFullTag),
          limit(5),
        );
        const snap = await withTimeout(getDocs(q), 'check_tag_availability');
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          if (docSnap.id !== signedInUid && data.uid !== signedInUid) {
            return { available: false, source: 'firestore' };
          }
        }
        return { available: true, source: 'firestore' };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Registrar contexto estructurado y continuar con verificación local
          }
        }
      }
    }

    const localProfiles = readLocalDirectoryCache();
    const conflict = localProfiles.some(
      (p) =>
        (p.normalizedFullTag === normalizedFullTag ||
          `${toCompactKey(p.bakeryName)}#${p.tagCode}` === compactTarget) &&
        p.uid !== currentUid &&
        p.uid !== signedInUid,
    );
    return { available: !conflict, source: 'local' };
  },

  /**
   * Registra o actualiza el perfil completo de la panadería (`bakeryName`, `tagCode`,
   * `fullTag`, `bakeryNameLower`, `fullTagLower`, `normalizedName`, `normalizedFullTag`, `uid`, `updatedAt`)
   * en Firestore y caché local.
   */
  async registerOrUpdateBakeryProfile(params: {
    accountId: string;
    bakeryName: string;
    tagCode: string;
    cityCode?: string;
    level?: number;
  }): Promise<RegisterBakeryIdentityResult> {
    const cleanedName = cleanBakeryName(params.bakeryName);
    const cleanedTag = formatTagCodeInput(params.tagCode);

    if (
      cleanedName.length < MIN_BAKERY_NAME_LENGTH ||
      cleanedName.length > MAX_BAKERY_NAME_LENGTH
    ) {
      return { ok: false, reason: 'invalid_name', syncedToCloud: false };
    }
    if (!isValidTagCode(cleanedTag)) {
      return { ok: false, reason: 'invalid_tag', syncedToCloud: false };
    }

    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveUid = fbUid || params.accountId || 'guest';
    const availability = await this.checkFullTagAvailability(
      cleanedName,
      cleanedTag,
      effectiveUid,
    );
    if (!availability.available) {
      return { ok: false, reason: 'tag_taken', syncedToCloud: false };
    }

    const fullTag = `${cleanedName}#${cleanedTag}`;
    const bakeryNameLower = normalizeLowerText(cleanedName);
    const fullTagLower = `${bakeryNameLower}#${cleanedTag}`;
    const normalizedName = normalizeSearchText(cleanedName);
    const normalizedFullTag = `${normalizedName}#${cleanedTag}`;
    const safeCity =
      (params.cityCode || 'mx')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 16) || 'mx';
    const safeLevel = Math.max(1, Math.min(10000, Math.floor(params.level || 1)));

    const localRanked = loadLocalRankedStats(params.accountId || fbUid || 'guest');
    const localAvatar = loadLocalPlayerAvatar(params.accountId || fbUid || 'guest', cleanedName);
    const localTitle = loadLocalEquippedTitle(params.accountId || fbUid || 'guest');
    const localFrame = loadLocalEquippedFrame(params.accountId || fbUid || 'guest');
    const nowMs = Date.now();
    const profile: BakeryIdentityProfile = {
      uid: effectiveUid,
      bakeryName: cleanedName,
      tagCode: cleanedTag,
      fullTag,
      bakeryNameLower,
      fullTagLower,
      normalizedName,
      normalizedFullTag,
      cityCode: safeCity,
      level: safeLevel,
      visibility: 'public',
      rankTier: localRanked.rankTier,
      rankDivision: localRanked.rankDivision,
      lp: localRanked.lp,
      eloRating: localRanked.eloRating,
      wins: localRanked.wins,
      losses: localRanked.losses,
      presenceStatus: 'online',
      lastActiveAt: nowMs,
      avatarUrl: localAvatar.avatarUrl,
      avatarPreset: localAvatar.avatarPreset,
      equippedTitle: localTitle,
      equippedFrame: localFrame,
      equippedOutfit: loadLocalEquippedChefOutfit(fbUid || params.accountId),
      updatedAt: nowMs,
    };

    saveLocalIdentityProfile(params.accountId || 'guest', profile);
    if (fbUid && fbUid !== params.accountId) {
      saveLocalIdentityProfile(fbUid, profile);
    }

    if (fbUid && isNavigatorOnline()) {
      const path = `bakeryProfiles/${fbUid}`;
      const profileRef = doc(db, 'bakeryProfiles', fbUid);
      try {
        const existingSnap = await withTimeout(getDoc(profileRef), 'profile_get');
        const existingData = existingSnap.exists() ? existingSnap.data() : null;
        const mergedRanked = existingData && typeof existingData.rankTier === 'string'
          ? sanitizeRankedStats({
              rankTier: existingData.rankTier as BakeryRankTier,
              rankDivision: existingData.rankDivision as BakeryRankDivision,
              lp: Number(existingData.lp ?? localRanked.lp),
              eloRating: Number(existingData.eloRating ?? localRanked.eloRating),
              wins: Number(existingData.wins ?? localRanked.wins),
              losses: Number(existingData.losses ?? localRanked.losses),
            })
          : localRanked;

        const mergedAvatarUrl =
          localAvatar.avatarUrl || sanitizeAvatarUrl(existingData?.avatarUrl);
        const mergedAvatarPreset = isValidAvatarPreset(localAvatar.avatarPreset)
          ? localAvatar.avatarPreset
          : isValidAvatarPreset(existingData?.avatarPreset)
            ? existingData.avatarPreset
            : deriveDefaultAvatarPreset(cleanedName);
        const mergedTitle: BakeryTitleId = isValidBakeryTitleId(existingData?.equippedTitle)
          ? existingData.equippedTitle
          : localTitle;
        const mergedFrame: BakeryAvatarFrameId = isValidAvatarFrameId(existingData?.equippedFrame)
          ? existingData.equippedFrame
          : localFrame;
        const localOutfit = loadLocalEquippedChefOutfit(fbUid || params.accountId);
        const mergedOutfit: ChefOutfitId = isValidChefOutfitId(existingData?.equippedOutfit)
          ? existingData.equippedOutfit
          : localOutfit;

        const payload = {
          uid: fbUid,
          bakeryName: cleanedName,
          tagCode: cleanedTag,
          fullTag,
          bakeryNameLower,
          fullTagLower,
          normalizedName,
          normalizedFullTag,
          cityCode: safeCity,
          level: safeLevel,
          visibility: 'public' as const,
          rankTier: mergedRanked.rankTier,
          rankDivision: mergedRanked.rankDivision,
          lp: mergedRanked.lp,
          eloRating: mergedRanked.eloRating,
          wins: mergedRanked.wins,
          losses: mergedRanked.losses,
          presenceStatus: 'online' as const,
          lastActiveAt: nowMs,
          avatarUrl: mergedAvatarUrl,
          avatarPreset: mergedAvatarPreset,
          equippedTitle: mergedTitle,
          equippedFrame: mergedFrame,
          equippedOutfit: mergedOutfit,
        };

        if (existingSnap.exists()) {
          await withTimeout(
            updateDoc(profileRef, {
              ...payload,
              updatedAt: serverTimestamp(),
            }),
            'profile_update',
          );
        } else {
          await withTimeout(
            setDoc(profileRef, {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
            'profile_create',
          );
        }
        return {
          ok: true,
          profile: {
            ...profile,
            ...mergedRanked,
            avatarUrl: mergedAvatarUrl,
            avatarPreset: mergedAvatarPreset,
            equippedTitle: mergedTitle,
            equippedFrame: mergedFrame,
            equippedOutfit: mergedOutfit,
          },
          syncedToCloud: true,
        };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.WRITE, path);
          } catch {
            // Continuar reportando estado local/red
          }
        }
        return { ok: true, profile, syncedToCloud: false };
      }
    }

    return { ok: true, profile, syncedToCloud: false };
  },

  /**
   * Busca panaderías de otros jugadores sin importar mayúsculas/minúsculas, acentos o espacios extras,
   * soportando:
   * - Etiqueta completa (ej. `PanaderíaLaEspiga#4821` o `Panadería La Espiga #4821`)
   * - Solo el código con numeral o sin numeral (ej. `#4821` o `4821`)
   * - Coincidencia parcial o exacta del nombre de la panadería (ej. `La Espiga`)
   */
  async searchBakeries(
    rawQuery: string,
    excludeUid?: string | null,
  ): Promise<SearchBakeriesResult> {
    const trimmed = (rawQuery || '').trim().replace(/\s+/g, ' ');
    const signedInUid = getActiveSignedInFirebaseUid();
    const selfUids = new Set<string>();
    if (excludeUid) selfUids.add(excludeUid);
    if (signedInUid) selfUids.add(signedInUid);

    let mode: 'recent' | 'tag_only' | 'full_tag' | 'name' = 'recent';
    let targetTag = '';
    let targetNameLower = '';
    let targetNormalizedName = '';
    let targetCompactName = '';
    let targetFullTagLower = '';
    let targetNormalizedFullTag = '';
    let targetCompactFullTag = '';
    const rawDigits = trimmed.replace(/\D+/g, '');

    // 1) Detectar si es solo código de 4 dígitos con o sin '#' (ej. "#4821", "4821", "# 4821")
    const tagOnlyMatch = trimmed.match(/^#?\s*(\d{4})$/);
    // 2) Detectar si contiene nombre + código de 4 dígitos con '#' (ej. "PanaderíaLaEspiga#4821" o "La Espiga # 4821")
    const fullTagMatch = trimmed.match(/^(.+?)\s*#\s*(\d{4})$/);

    if (!trimmed) {
      mode = 'recent';
    } else if (tagOnlyMatch) {
      mode = 'tag_only';
      targetTag = tagOnlyMatch[1];
    } else if (fullTagMatch) {
      const namePart = fullTagMatch[1].trim();
      const tagPart = fullTagMatch[2].trim();
      mode = 'full_tag';
      targetTag = tagPart;
      targetNameLower = normalizeLowerText(namePart);
      targetNormalizedName = normalizeSearchText(namePart);
      targetCompactName = toCompactKey(namePart);
      targetFullTagLower = `${targetNameLower}#${targetTag}`;
      targetNormalizedFullTag = `${targetNormalizedName}#${targetTag}`;
      targetCompactFullTag = `${targetCompactName}#${targetTag}`;
    } else {
      const cleanNameQuery = trimmed.replace(/#/g, ' ').trim();
      mode = 'name';
      targetNameLower = normalizeLowerText(cleanNameQuery);
      targetNormalizedName = normalizeSearchText(cleanNameQuery);
      targetCompactName = toCompactKey(cleanNameQuery);
    }

    const parsedQuery = {
      mode,
      targetTag,
      targetNameLower,
      targetNormalizedName,
      targetCompactName,
      targetFullTagLower,
      targetNormalizedFullTag,
      targetCompactFullTag,
      rawDigits,
    };

    const filterLocalMatches = (pool: BakeryIdentityProfile[]): BakeryIdentityProfile[] => {
      return pool
        .filter((p) => !selfUids.has(p.uid))
        .filter((p) => matchesSearchQuery(p, parsedQuery))
        .slice(0, 20);
    };

    if (!isNavigatorOnline()) {
      return {
        ok: false,
        results: filterLocalMatches(readLocalDirectoryCache()),
        source: 'local_fallback',
        errorCode: 'network_error',
      };
    }

    if (signedInUid) {
      const path = 'bakeryProfiles';
      try {
        const colRef = collection(db, 'bakeryProfiles');
        const foundById = new Map<string, BakeryIdentityProfile>();

        const collectMatchingDocs = (snap: Awaited<ReturnType<typeof getDocs>>) => {
          for (const docSnap of snap.docs) {
            const parsed = docToIdentityProfile(
              docSnap.id,
              docSnap.data() as Record<string, unknown>,
            );
            if (parsed) {
              upsertLocalDirectoryCache(parsed);
              if (!selfUids.has(parsed.uid) && matchesSearchQuery(parsed, parsedQuery)) {
                foundById.set(parsed.uid, parsed);
              }
            }
          }
        };

        if (mode === 'tag_only') {
          const qTag = query(
            colRef,
            where('visibility', '==', 'public'),
            where('tagCode', '==', targetTag),
            limit(25),
          );
          const qDirectoryBatch = query(
            colRef,
            where('visibility', '==', 'public'),
            limit(25),
          );
          const [snapTag, snapBatch] = await Promise.all([
            withTimeout(getDocs(qTag), 'search_tag'),
            withTimeout(getDocs(qDirectoryBatch), 'search_tag_batch'),
          ]);
          collectMatchingDocs(snapTag);
          collectMatchingDocs(snapBatch);
        } else if (mode === 'full_tag') {
          const qNormFull = query(
            colRef,
            where('visibility', '==', 'public'),
            where('normalizedFullTag', '==', targetNormalizedFullTag),
            limit(10),
          );
          const qLowerFull = query(
            colRef,
            where('visibility', '==', 'public'),
            where('fullTagLower', '==', targetFullTagLower),
            limit(10),
          );
          const qTagFallback = query(
            colRef,
            where('visibility', '==', 'public'),
            where('tagCode', '==', targetTag),
            limit(25),
          );
          const [snapNorm, snapLower, snapTag] = await Promise.all([
            withTimeout(getDocs(qNormFull), 'search_norm_full_tag'),
            withTimeout(getDocs(qLowerFull), 'search_lower_full_tag'),
            withTimeout(getDocs(qTagFallback), 'search_tag_fallback'),
          ]);
          collectMatchingDocs(snapNorm);
          collectMatchingDocs(snapLower);
          collectMatchingDocs(snapTag);
        } else if (mode === 'name') {
          const qExactNorm = query(
            colRef,
            where('visibility', '==', 'public'),
            where('normalizedName', '==', targetNormalizedName),
            limit(20),
          );
          const qExactLower = query(
            colRef,
            where('visibility', '==', 'public'),
            where('bakeryNameLower', '==', targetNameLower),
            limit(20),
          );
          const qDirectoryBatch = query(
            colRef,
            where('visibility', '==', 'public'),
            limit(25),
          );
          const [snapNorm, snapLower, snapBatch] = await Promise.all([
            withTimeout(getDocs(qExactNorm), 'search_exact_norm_name'),
            withTimeout(getDocs(qExactLower), 'search_exact_lower_name'),
            withTimeout(getDocs(qDirectoryBatch), 'search_directory_batch'),
          ]);
          collectMatchingDocs(snapNorm);
          collectMatchingDocs(snapLower);
          collectMatchingDocs(snapBatch);
        } else {
          const qRecent = query(colRef, where('visibility', '==', 'public'), limit(25));
          collectMatchingDocs(await withTimeout(getDocs(qRecent), 'search_recent'));
        }

        // Incluir también coincidencias de la caché local y perfiles semilla de la comunidad
        for (const cachedMatch of filterLocalMatches(readLocalDirectoryCache())) {
          if (!foundById.has(cachedMatch.uid)) {
            foundById.set(cachedMatch.uid, cachedMatch);
          }
        }

        return {
          ok: true,
          results: Array.from(foundById.values()).slice(0, 20),
          source: 'firestore',
        };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Continuar para informar error amigable en la UI
          }
        }
        return {
          ok: false,
          results: filterLocalMatches(readLocalDirectoryCache()),
          source: 'local_fallback',
          errorCode: 'network_error',
        };
      }
    }

    return {
      ok: true,
      results: filterLocalMatches(readLocalDirectoryCache()),
      source: 'local_fallback',
    };
  },

  /**
   * Obtiene la lista de amigos/contactos del jugador desde Firestore (o respaldo local).
   */
  async listFriends(accountId: string | null): Promise<{
    ok: boolean;
    friends: BakeryFriendContact[];
    errorCode?: 'network_error';
  }> {
    const safeAccount = accountId || 'guest';
    const fbUid = getActiveVerifiedFirebaseUid();
    const localList = readLocalFriends(fbUid || safeAccount);

    if (fbUid && isNavigatorOnline()) {
      const path = `users/${fbUid}/friends`;
      try {
        const q = query(
          collection(db, 'users', fbUid, 'friends'),
          where('ownerId', '==', fbUid),
          limit(50),
        );
        const snap = await withTimeout(getDocs(q), 'list_friends');
        const byFriendUid = new Map<string, BakeryFriendContact>();
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const friendUid =
            typeof data.friendUid === 'string' && data.friendUid ? data.friendUid : docSnap.id;
          const bakeryName =
            typeof data.bakeryName === 'string' ? cleanBakeryName(data.bakeryName) : 'Panadería';
          const tagCode =
            typeof data.tagCode === 'string' && isValidTagCode(data.tagCode)
              ? data.tagCode
              : '0000';
          const fullTag =
            typeof data.fullTag === 'string' && data.fullTag.includes('#')
              ? data.fullTag
              : `${bakeryName}#${tagCode}`;
          const cityCode =
            typeof data.cityCode === 'string' && data.cityCode ? data.cityCode : 'mx';
          const level =
            typeof data.level === 'number' && Number.isFinite(data.level)
              ? Math.max(1, Math.floor(data.level))
              : 1;
          byFriendUid.set(friendUid, {
            ownerId: fbUid,
            friendUid,
            bakeryName,
            tagCode,
            fullTag,
            cityCode,
            level,
            addedAt: parseTimestampMs(data.addedAt),
          });
        }
        const merged = Array.from(byFriendUid.values()).sort((a, b) => b.addedAt - a.addedAt);
        writeLocalFriends(fbUid, merged);
        return { ok: true, friends: merged };
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch {
            // Continuar con respaldo local
          }
        }
        return { ok: false, friends: localList, errorCode: 'network_error' };
      }
    }

    return { ok: true, friends: localList };
  },

  /**
   * Agrega una panadería a la lista de amigos/contactos en Firestore (`/users/{uid}/friends/{friendUid}`).
   */
  async addFriend(
    accountId: string | null,
    target: BakeryIdentityProfile,
  ): Promise<{
    ok: boolean;
    status: 'added' | 'already_added' | 'network_error' | 'invalid_target';
    contact?: BakeryFriendContact;
    syncedToCloud?: boolean;
  }> {
    if (
      !target ||
      !target.uid ||
      !SAFE_ID_PATTERN.test(target.uid) ||
      !isValidTagCode(target.tagCode)
    ) {
      return { ok: false, status: 'invalid_target', syncedToCloud: false };
    }

    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveOwnerId = fbUid || accountId || 'guest';
    if (target.uid === effectiveOwnerId) {
      return { ok: false, status: 'invalid_target', syncedToCloud: false };
    }

    const cleanedName = cleanBakeryName(target.bakeryName) || 'Panadería';
    const cleanedTag = target.tagCode.trim();
    const fullTag = `${cleanedName}#${cleanedTag}`;
    const fullTagLower = fullTag.toLowerCase();

    const existingLocal = readLocalFriends(effectiveOwnerId);
    const existingMatch = existingLocal.find(
      (f) => f.friendUid === target.uid || f.fullTag.toLowerCase() === fullTagLower,
    );
    if (existingMatch) {
      return {
        ok: true,
        status: 'already_added',
        contact: existingMatch,
        syncedToCloud: Boolean(fbUid),
      };
    }

    const safeCity =
      (target.cityCode || 'mx')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 16) || 'mx';
    const safeLevel = Math.max(1, Math.min(10000, Math.floor(target.level || 1)));

    const newContact: BakeryFriendContact = {
      ownerId: effectiveOwnerId,
      friendUid: target.uid,
      bakeryName: cleanedName,
      tagCode: cleanedTag,
      fullTag,
      cityCode: safeCity,
      level: safeLevel,
      addedAt: Date.now(),
    };

    let syncedToCloud = false;
    if (fbUid) {
      if (!isNavigatorOnline()) {
        return { ok: false, status: 'network_error', syncedToCloud: false };
      }
      const path = `users/${fbUid}/friends/${target.uid}`;
      const friendRef = doc(db, 'users', fbUid, 'friends', target.uid);
      try {
        const snap = await withTimeout(getDoc(friendRef), 'check_friend');
        if (snap.exists()) {
          const updatedList = [
            newContact,
            ...existingLocal.filter(
              (f) => f.friendUid !== target.uid && f.fullTag.toLowerCase() !== fullTagLower,
            ),
          ];
          writeLocalFriends(effectiveOwnerId, updatedList);
          return { ok: true, status: 'already_added', contact: newContact, syncedToCloud: true };
        }

        await withTimeout(
          setDoc(friendRef, {
            ownerId: fbUid,
            friendUid: target.uid,
            bakeryName: cleanedName,
            tagCode: cleanedTag,
            fullTag,
            cityCode: safeCity,
            level: safeLevel,
            addedAt: serverTimestamp(),
          }),
          'add_friend',
        );
        syncedToCloud = true;
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.CREATE, path);
          } catch {
            // Continuar para informar error en UI
          }
        }
        return { ok: false, status: 'network_error', syncedToCloud: false };
      }

      // Sincronizar también la relación bidireccional en `/friendships/{uidA__uidB}` para que el otro jugador lo vea en tiempo real
      const selfLocal = loadLocalIdentityProfile(fbUid) ?? loadLocalIdentityProfile(accountId);
      if (selfLocal && !target.uid.startsWith('community_') && !target.uid.startsWith('tag_')) {
        void multiplayerDuelService.createBidirectionalFriendship({
          self: {
            uid: fbUid,
            bakeryName: selfLocal.bakeryName,
            tagCode: selfLocal.tagCode,
            fullTag: selfLocal.fullTag,
            cityCode: selfLocal.cityCode,
            level: selfLocal.level,
          },
          target: {
            uid: target.uid,
            bakeryName: cleanedName,
            tagCode: cleanedTag,
            fullTag,
            cityCode: safeCity,
            level: safeLevel,
          },
        });
      }
    }

    const updatedLocal = [
      newContact,
      ...existingLocal.filter(
        (f) => f.friendUid !== target.uid && f.fullTag.toLowerCase() !== fullTagLower,
      ),
    ];
    writeLocalFriends(effectiveOwnerId, updatedLocal);
    return { ok: true, status: 'added', contact: newContact, syncedToCloud };
  },

  /**
   * Elimina una panadería de la lista de contactos del jugador (y su enlace bidireccional).
   */
  async removeFriend(
    accountId: string | null,
    friendUid: string,
  ): Promise<{ ok: boolean; errorCode?: 'network_error' }> {
    const fbUid = getActiveVerifiedFirebaseUid();
    const effectiveOwnerId = fbUid || accountId || 'guest';

    if (fbUid) {
      if (!isNavigatorOnline()) {
        return { ok: false, errorCode: 'network_error' };
      }
      const path = `users/${fbUid}/friends/${friendUid}`;
      try {
        await withTimeout(deleteDoc(doc(db, 'users', fbUid, 'friends', friendUid)), 'remove_friend');
        if (!friendUid.startsWith('community_') && !friendUid.startsWith('tag_')) {
          void multiplayerDuelService.removeBidirectionalFriendship(friendUid);
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.DELETE, path);
          } catch {
            // Continuar
          }
        }
        return { ok: false, errorCode: 'network_error' };
      }
    }

    const nextLocal = readLocalFriends(effectiveOwnerId).filter((f) => f.friendUid !== friendUid);
    writeLocalFriends(effectiveOwnerId, nextLocal);
    return { ok: true };
  },

  /**
   * Acepta una solicitud de amistad entrante guardando al remitente en `/users/{uid}/friends/{fromUid}`.
   */
  async acceptIncomingFriendRequest(
    accountId: string | null,
    request: IncomingFriendRequest,
  ): Promise<{ ok: boolean; contact?: BakeryFriendContact; syncedToCloud: boolean }> {
    const cleanName = cleanBakeryName(request.fromBakeryName) || 'Panadería';
    const cleanTag = formatTagCodeInput(request.fromTagCode).padStart(4, '0');
    const lowerName = normalizeLowerText(cleanName);
    const normName = normalizeSearchText(cleanName);
    const derivedRanked = deriveRivalRankedStats(request.fromLevel, cleanTag.charCodeAt(0) || 2);
    const targetProfile: BakeryIdentityProfile = {
      uid: request.fromUid,
      bakeryName: cleanName,
      tagCode: cleanTag,
      fullTag: request.fromFullTag || `${cleanName}#${cleanTag}`,
      bakeryNameLower: lowerName,
      fullTagLower: `${lowerName}#${cleanTag}`,
      normalizedName: normName,
      normalizedFullTag: `${normName}#${cleanTag}`,
      cityCode: request.fromCityCode || 'mx',
      level: Math.max(1, request.fromLevel || 1),
      visibility: 'public',
      rankTier: derivedRanked.rankTier,
      rankDivision: derivedRanked.rankDivision,
      lp: derivedRanked.lp,
      eloRating: derivedRanked.eloRating,
      wins: derivedRanked.wins,
      losses: derivedRanked.losses,
      presenceStatus: 'online',
      lastActiveAt: Date.now(),
      avatarPreset: deriveDefaultAvatarPreset(request.fromFullTag || cleanName),
      updatedAt: Date.now(),
    };
    const res = await this.addFriend(accountId, targetProfile);
    return {
      ok: res.ok,
      contact: res.contact,
      syncedToCloud: Boolean(res.syncedToCloud),
    };
  },

  /**
   * Rechaza una solicitud de amistad entrante eliminando el enlace pendiente en `/friendships/{friendshipId}`.
   */
  async declineIncomingFriendRequest(fromUid: string): Promise<boolean> {
    if (!fromUid || !SAFE_ID_PATTERN.test(fromUid)) return false;
    await multiplayerDuelService.removeBidirectionalFriendship(fromUid);
    return true;
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) a la lista de amigos combinando la subcolección privada
   * `/users/{uid}/friends` y las amistades bidireccionales `/friendships`.
   * Detecta automáticamente solicitudes de amistad entrantes (`createdBy !== uid` aún no confirmadas
   * en `/users/{uid}/friends`) sin abrir listeners adicionales.
   */
  subscribeToFriendsRealtime(
    accountId: string | null,
    onFriendsChange: (friends: BakeryFriendContact[]) => void,
    onIncomingRequestsChange?: (requests: IncomingFriendRequest[]) => void,
  ): Unsubscribe {
    const signedInUid = getActiveSignedInFirebaseUid();
    const safeAccount = signedInUid || accountId || 'guest';

    // Emisión inicial desde caché local para 0ms de espera
    onFriendsChange(readLocalFriends(safeAccount));
    onIncomingRequestsChange?.([]);

    if (!signedInUid || !isNavigatorOnline()) {
      return () => {};
    }

    const privateMap = new Map<string, BakeryFriendContact>();
    const biRecordsMap = new Map<string, BidirectionalFriendshipRecord>();
    let privateSnapReady = false;

    const emitMerged = (): void => {
      const merged = new Map<string, BakeryFriendContact>();
      const pendingRequests: IncomingFriendRequest[] = [];

      for (const rec of biRecordsMap.values()) {
        const isSelfA: boolean = rec.userA === signedInUid;
        const friendUid: string = isSelfA ? rec.userB : rec.userA;
        if (!friendUid || friendUid === signedInUid) continue;

        const fromBakeryName: string = isSelfA ? rec.userBBakeryName : rec.userABakeryName;
        const fromTagCode: string = isSelfA ? rec.userBTagCode : rec.userATagCode;
        const fromFullTag: string = isSelfA ? rec.userBFullTag : rec.userAFullTag;
        const fromCityCode: string = isSelfA ? rec.userBCityCode : rec.userACityCode;
        const fromLevel: number = isSelfA ? rec.userBLevel : rec.userALevel;

        const isIncomingPending: boolean =
          privateSnapReady &&
          Boolean(rec.createdBy) &&
          rec.createdBy !== signedInUid &&
          !privateMap.has(friendUid);

        if (isIncomingPending) {
          pendingRequests.push({
            friendshipId: rec.friendshipId,
            fromUid: friendUid,
            fromBakeryName,
            fromTagCode,
            fromFullTag,
            fromCityCode,
            fromLevel,
            createdAt: rec.createdAt,
          });
        } else if (privateMap.has(friendUid) || rec.createdBy === signedInUid || !rec.createdBy) {
          merged.set(friendUid, {
            ownerId: signedInUid,
            friendUid,
            bakeryName: fromBakeryName,
            tagCode: fromTagCode,
            fullTag: fromFullTag,
            cityCode: fromCityCode,
            level: fromLevel,
            addedAt: rec.createdAt,
          });
        }
      }

      for (const [k, v] of privateMap.entries()) {
        merged.set(k, v);
      }

      const list = Array.from(merged.values()).sort((a, b) => b.addedAt - a.addedAt);
      writeLocalFriends(signedInUid, list);
      onFriendsChange(list);

      if (onIncomingRequestsChange && privateSnapReady) {
        pendingRequests.sort((a, b) => b.createdAt - a.createdAt);
        onIncomingRequestsChange(pendingRequests);
      }
    };

    const qPrivate = query(
      collection(db, 'users', signedInUid, 'friends'),
      where('ownerId', '==', signedInUid),
      limit(50),
    );
    const unsubPrivate = onSnapshot(
      qPrivate,
      (snap) => {
        privateSnapReady = true;
        privateMap.clear();
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const friendUid =
            typeof data.friendUid === 'string' && data.friendUid ? data.friendUid : docSnap.id;
          const bakeryName =
            typeof data.bakeryName === 'string' ? cleanBakeryName(data.bakeryName) : 'Panadería';
          const tagCode =
            typeof data.tagCode === 'string' && isValidTagCode(data.tagCode) ? data.tagCode : '0000';
          const fullTag =
            typeof data.fullTag === 'string' && data.fullTag.includes('#')
              ? data.fullTag
              : `${bakeryName}#${tagCode}`;
          const cityCode =
            typeof data.cityCode === 'string' && data.cityCode ? data.cityCode : 'mx';
          const level =
            typeof data.level === 'number' && Number.isFinite(data.level)
              ? Math.max(1, Math.floor(data.level))
              : 1;
          privateMap.set(friendUid, {
            ownerId: signedInUid,
            friendUid,
            bakeryName,
            tagCode,
            fullTag,
            cityCode,
            level,
            addedAt: parseTimestampMs(data.addedAt),
          });
        }
        emitMerged();
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, `users/${signedInUid}/friends`);
          } catch {
            // Mantener estado actual
          }
        }
      },
    );

    const unsubBi = multiplayerDuelService.subscribeToBidirectionalFriendships(
      (records: BidirectionalFriendshipRecord[]) => {
        biRecordsMap.clear();
        for (const rec of records) {
          biRecordsMap.set(rec.friendshipId, rec);
        }
        emitMerged();
      },
    );

    return () => {
      unsubPrivate();
      unsubBi();
    };
  },

  /**
   * Suscripción en tiempo real (`onSnapshot`) a perfiles públicos del directorio
   * para reflejar al instante estados de presencia (`En línea`, `En sala`, `En duelo`) y rangos ELO/LP.
   */
  subscribeToDirectoryProfiles(
    onProfilesMap: (profilesByUid: Record<string, BakeryIdentityProfile>) => void,
  ): Unsubscribe {
    const buildSeedMap = (): Record<string, BakeryIdentityProfile> => {
      const map: Record<string, BakeryIdentityProfile> = {};
      for (const item of readLocalDirectoryCache()) {
        map[item.uid] = item;
      }
      return map;
    };

    onProfilesMap(buildSeedMap());

    const signedInUid = getActiveSignedInFirebaseUid();
    if (!signedInUid || !isNavigatorOnline()) {
      return () => {};
    }

    const qDir = query(
      collection(db, 'bakeryProfiles'),
      where('visibility', '==', 'public'),
      limit(25),
    );
    return onSnapshot(
      qDir,
      (snap) => {
        const nextMap = buildSeedMap();
        for (const docSnap of snap.docs) {
          const parsed = docToIdentityProfile(
            docSnap.id,
            docSnap.data() as Record<string, unknown>,
          );
          if (parsed) {
            upsertLocalDirectoryCache(parsed);
            nextMap[parsed.uid] = parsed;
          }
        }
        onProfilesMap(nextMap);
      },
      (err) => {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.LIST, 'bakeryProfiles');
          } catch {
            // Mantener mapa local
          }
        }
      },
    );
  },

  /**
   * Actualiza la foto o avatar artesanal del jugador en Firestore (`/bakeryProfiles/{uid}`)
   * y en caché local para que aparezca al instante en perfiles, liga y sala de duelo.
   */
  async updatePlayerAvatar(
    accountId: string | null,
    config: PlayerAvatarConfig,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const cleanUrl = sanitizeAvatarUrl(config.avatarUrl);
    const cleanPreset: BakeryAvatarPreset = isValidAvatarPreset(config.avatarPreset)
      ? config.avatarPreset
      : 'chef_hat';

    saveLocalPlayerAvatar(accountId, { avatarUrl: cleanUrl, avatarPreset: cleanPreset });
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalPlayerAvatar(fbUid, { avatarUrl: cleanUrl, avatarPreset: cleanPreset });
    }

    const localProfile = loadLocalIdentityProfile(fbUid || accountId);
    if (localProfile) {
      saveLocalIdentityProfile(fbUid || accountId || 'guest', {
        ...localProfile,
        avatarUrl: cleanUrl,
        avatarPreset: cleanPreset,
      });
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      const snap = await withTimeout(getDoc(ref), 'avatar_profile_check');
      if (snap.exists()) {
        await withTimeout(
          updateDoc(ref, {
            avatarUrl: cleanUrl,
            avatarPreset: cleanPreset,
            updatedAt: serverTimestamp(),
          }),
          'avatar_profile_update',
        );
        return { ok: true, syncedToCloud: true };
      }
      return { ok: true, syncedToCloud: false };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Seguir con respaldo local
        }
      }
      return { ok: false, syncedToCloud: false };
    }
  },

  /**
   * Actualiza el título competitivo equipado del jugador en Firestore (`/bakeryProfiles/{uid}`)
   * y en respaldo local para mostrarlo en el ranking, la sala de espera y el perfil.
   */
  async updateEquippedTitle(
    accountId: string | null,
    titleId: BakeryTitleId,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const cleanTitle: BakeryTitleId = isValidBakeryTitleId(titleId)
      ? titleId
      : DEFAULT_EQUIPPED_TITLE;

    saveLocalEquippedTitle(accountId, cleanTitle);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalEquippedTitle(fbUid, cleanTitle);
    }

    const localProfile = loadLocalIdentityProfile(fbUid || accountId);
    if (localProfile) {
      saveLocalIdentityProfile(fbUid || accountId || 'guest', {
        ...localProfile,
        equippedTitle: cleanTitle,
      });
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      const snap = await withTimeout(getDoc(ref), 'title_profile_check');
      if (snap.exists()) {
        await withTimeout(
          updateDoc(ref, {
            equippedTitle: cleanTitle,
            updatedAt: serverTimestamp(),
          }),
          'title_profile_update',
        );
        return { ok: true, syncedToCloud: true };
      }
      return { ok: true, syncedToCloud: false };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Seguir con respaldo local
        }
      }
      return { ok: false, syncedToCloud: false };
    }
  },

  /**
   * Actualiza el marco de foto de perfil (Temporada 1) en Firestore (`/bakeryProfiles/{uid}`)
   * y en respaldo local para lucirlo en la sala de espera, el ranking y el perfil.
   */
  async updateEquippedFrame(
    accountId: string | null,
    frameId: BakeryAvatarFrameId,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const cleanFrame: BakeryAvatarFrameId = isValidAvatarFrameId(frameId)
      ? frameId
      : DEFAULT_EQUIPPED_FRAME;

    saveLocalEquippedFrame(accountId, cleanFrame);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalEquippedFrame(fbUid, cleanFrame);
    }

    const localProfile = loadLocalIdentityProfile(fbUid || accountId);
    if (localProfile) {
      saveLocalIdentityProfile(fbUid || accountId || 'guest', {
        ...localProfile,
        equippedFrame: cleanFrame,
      });
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      const snap = await withTimeout(getDoc(ref), 'frame_profile_check');
      if (snap.exists()) {
        await withTimeout(
          updateDoc(ref, {
            equippedFrame: cleanFrame,
            updatedAt: serverTimestamp(),
          }),
          'frame_profile_update',
        );
        return { ok: true, syncedToCloud: true };
      }
      return { ok: true, syncedToCloud: false };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Seguir con respaldo local
        }
      }
      return { ok: false, syncedToCloud: false };
    }
  },

  /**
   * Actualiza el atuendo 3D del Chef en Firestore (`/bakeryProfiles/{uid}`)
   * y en respaldo local para lucirlo tanto en la panadería como en los pedestales de la Sala Competitiva.
   */
  async updateEquippedOutfit(
    accountId: string | null,
    outfitId: ChefOutfitId,
  ): Promise<{ ok: boolean; syncedToCloud: boolean }> {
    const cleanOutfit: ChefOutfitId = isValidChefOutfitId(outfitId)
      ? outfitId
      : DEFAULT_CHEF_OUTFIT;

    saveLocalEquippedChefOutfit(accountId, cleanOutfit);
    const fbUid = getActiveVerifiedFirebaseUid();
    if (fbUid && fbUid !== accountId) {
      saveLocalEquippedChefOutfit(fbUid, cleanOutfit);
    }

    const localProfile = loadLocalIdentityProfile(fbUid || accountId);
    if (localProfile) {
      saveLocalIdentityProfile(fbUid || accountId || 'guest', {
        ...localProfile,
        equippedOutfit: cleanOutfit,
      });
    }

    if (!fbUid || !isNavigatorOnline()) {
      return { ok: true, syncedToCloud: false };
    }

    const path = `bakeryProfiles/${fbUid}`;
    const ref = doc(db, 'bakeryProfiles', fbUid);
    try {
      const snap = await withTimeout(getDoc(ref), 'outfit_profile_check');
      if (snap.exists()) {
        await withTimeout(
          updateDoc(ref, {
            equippedOutfit: cleanOutfit,
            updatedAt: serverTimestamp(),
          }),
          'outfit_profile_update',
        );
        return { ok: true, syncedToCloud: true };
      }
      return { ok: true, syncedToCloud: false };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, path);
        } catch {
          // Seguir con respaldo local
        }
      }
      return { ok: false, syncedToCloud: false };
    }
  },
};

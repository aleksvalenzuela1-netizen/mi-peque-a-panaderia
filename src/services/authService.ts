/**
 * @file authService.ts
 * @description Sistema completo de autenticación local por cuentas para Mi Pequeña Panadería.
 * Persiste el directorio de cuentas registradas en `bakery_users` y la sesión activa en
 * `bakery_active_user` en localStorage. Cada cuenta recibe un `id` único para aislar su
 * progreso en `bakery_save_${userId}` (y `bakery_save_guest` para invitado).
 */

import {
  generateReferralCode,
  referralService,
  sanitizeReferralCode,
} from './referralService';
import { cloudSyncService, type CloudUserIdentity } from './cloudSyncService';

export type AuthProviderId =
  | 'google'
  | 'facebook'
  | 'apple'
  | 'email'
  | 'phone'
  | 'guest';

export type SocialProviderId = 'google' | 'facebook' | 'apple';

export type AuthMode = 'login' | 'register' | 'guest';

export type AuthErrorCode =
  | 'empty_name'
  | 'invalid_contact'
  | 'short_password'
  | 'duplicate_account'
  | 'account_not_found'
  | 'wrong_password'
  | 'invalid_social_id'
  | 'invalid_referral_code'
  | 'self_referral'
  | 'offline'
  | 'popup_closed'
  | 'cloud_unavailable'
  | 'generic';

export class AuthServiceError extends Error {
  public readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'AuthServiceError';
    this.code = code;
  }
}

export interface AuthUser {
  id: string;
  displayName: string;
  provider: AuthProviderId;
  contact?: string;
  isGuest: boolean;
  cloudSynced?: boolean;
  referralCode?: string;
  referredBy?: string | null;
  referredByName?: string | null;
}

export interface StoredBakeryUser {
  id: string;
  displayName: string;
  contact: string;
  contactKey: string;
  passwordHash: string;
  provider: Exclude<AuthProviderId, 'guest'>;
  createdAt: number;
  referralCode: string;
  referredBy?: string | null;
  referredByName?: string | null;
}

export interface RegisterCredentials {
  displayName: string;
  contact: string;
  password: string;
  referralCode?: string;
  referralSource?: 'manual' | 'url';
}

export interface LoginCredentials {
  contact: string;
  password: string;
}

export interface LastProfileHint {
  displayName: string;
  contact?: string;
  isGuest: boolean;
  provider: AuthProviderId;
}

export const USERS_DIRECTORY_KEY = 'bakery_users';
export const ACTIVE_USER_KEY = 'bakery_active_user';
const LAST_PROFILE_KEY = 'bakery_last_profile';
const LEGACY_SESSION_KEY = 'boulangerie_sol_session_v1';
const INTRO_SEEN_KEY_PREFIX = 'bakery_intro_seen_';

function sanitizeIdPart(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._@-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Hash determinista ligero para evitar guardar contraseñas en texto plano directo en localStorage.
 */
function hashPassword(password: string, salt: string): string {
  const input = `bakery_v2::${salt}::${password}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

interface ParsedContact {
  provider: 'email' | 'phone';
  normalizedKey: string;
  displayContact: string;
  idSegment: string;
}

function parseEmailOrPhone(raw: string): ParsedContact | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes('@')) {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
    if (!emailValid) return null;
    const lower = trimmed.toLowerCase();
    return {
      provider: 'email',
      normalizedKey: `email:${lower}`,
      displayContact: trimmed,
      idSegment: `email_${sanitizeIdPart(lower)}`,
    };
  }

  // Teléfono: solo caracteres telefónicos válidos y entre 7 y 15 dígitos
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  return {
    provider: 'phone',
    normalizedKey: `phone:${digits}`,
    displayContact: trimmed,
    idSegment: `phone_${digits}`,
  };
}

/**
 * Devuelve la clave única de almacenamiento para el perfil activo.
 * - Invitado -> 'guest' (`bakery_save_guest`)
 * - Cuenta registrada o social -> `user.id` (`bakery_save_${userId}`)
 * - Sin sesión -> null
 */
export function getAccountProfileId(user: AuthUser | null): string | null {
  if (!user) return null;
  if (user.isGuest || user.provider === 'guest') return 'guest';
  // Preserve exact case-sensitive Firebase UID for cloud-synced accounts so Firestore paths match request.auth.uid
  if (user.cloudSynced && /^[a-zA-Z0-9_-]{1,128}$/.test(user.id)) {
    return user.id;
  }
  const cleanId = sanitizeIdPart(user.id);
  return cleanId || null;
}

function getIntroKey(accountId?: string | null): string {
  return `${INTRO_SEEN_KEY_PREFIX}${accountId || 'guest'}`;
}

export interface IAuthAdapter {
  getSession(): AuthUser | null;
  getLastProfileHint(): LastProfileHint | null;
  getRegisteredUsers(): StoredBakeryUser[];
  findUserByReferralCode(code: string): StoredBakeryUser | null;
  registerAccount(creds: RegisterCredentials): AuthUser;
  loginAccount(creds: LoginCredentials): AuthUser;
  signInWithSocial(
    provider: SocialProviderId,
    identifier: string,
    referralCode?: string,
  ): {
    user: AuthUser;
    isNewAccount: boolean;
  };
  signInWithFirebaseGoogle(): Promise<{
    user: AuthUser;
    isNewAccount: boolean;
  }>;
  applyCloudIdentity(identity: CloudUserIdentity): AuthUser;
  signInAsGuest(): AuthUser;
  signOut(): void;
  hasSeenIntro(accountId?: string | null): boolean;
  markIntroSeen(accountId?: string | null): void;
  resetIntroSeen(accountId?: string | null): void;
}

class LocalDirectoryAuthAdapter implements IAuthAdapter {
  public getRegisteredUsers(): StoredBakeryUser[] {
    try {
      const raw = localStorage.getItem(USERS_DIRECTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const validUsers = parsed.filter(
        (u): u is Partial<StoredBakeryUser> & Pick<StoredBakeryUser, 'id' | 'displayName' | 'contactKey'> =>
          Boolean(u) &&
          typeof u.id === 'string' &&
          typeof u.displayName === 'string' &&
          typeof u.contactKey === 'string',
      );

      const usedCodes = new Set<string>();
      for (const u of validUsers) {
        const clean = sanitizeReferralCode(u.referralCode);
        if (clean.length >= 4) {
          usedCodes.add(clean);
        }
      }

      let mutated = false;
      const normalized: StoredBakeryUser[] = validUsers.map((u) => {
        let code = sanitizeReferralCode(u.referralCode);
        if (code.length < 4) {
          code = generateReferralCode(u.id, u.displayName, usedCodes);
          usedCodes.add(code);
          mutated = true;
        }
        return {
          id: u.id,
          displayName: u.displayName,
          contact: typeof u.contact === 'string' ? u.contact : u.displayName,
          contactKey: u.contactKey,
          passwordHash: typeof u.passwordHash === 'string' ? u.passwordHash : '',
          provider: (u.provider ?? 'email') as Exclude<AuthProviderId, 'guest'>,
          createdAt: typeof u.createdAt === 'number' ? u.createdAt : Date.now(),
          referralCode: code,
          referredBy: typeof u.referredBy === 'string' ? u.referredBy : null,
          referredByName: typeof u.referredByName === 'string' ? u.referredByName : null,
        };
      });

      if (mutated) {
        this.saveRegisteredUsers(normalized);
      }
      return normalized;
    } catch {
      return [];
    }
  }

  public findUserByReferralCode(code: string): StoredBakeryUser | null {
    const clean = sanitizeReferralCode(code);
    if (clean.length < 4) return null;
    const users = this.getRegisteredUsers();
    return (
      users.find(
        (u) =>
          sanitizeReferralCode(u.referralCode) === clean ||
          sanitizeReferralCode(u.id) === clean,
      ) ?? null
    );
  }

  private saveRegisteredUsers(users: StoredBakeryUser[]): void {
    try {
      localStorage.setItem(USERS_DIRECTORY_KEY, JSON.stringify(users));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }

  private toAuthUser(record: StoredBakeryUser): AuthUser {
    return {
      id: record.id,
      displayName: record.displayName,
      provider: record.provider,
      contact: record.contact,
      isGuest: false,
      referralCode: record.referralCode,
      referredBy: record.referredBy ?? null,
      referredByName: record.referredByName ?? null,
    };
  }

  private resolveReferralOnSignup(
    users: StoredBakeryUser[],
    rawCode: string | undefined,
    newId: string,
    newContactKey: string,
    source: 'manual' | 'url',
  ): { referredBy: string | null; referredByName: string | null } {
    const trimmed = (rawCode ?? '').trim();
    if (!trimmed) {
      return { referredBy: null, referredByName: null };
    }

    const cleanCode = sanitizeReferralCode(trimmed);
    if (cleanCode.length < 4) {
      if (source === 'manual') {
        throw new AuthServiceError('invalid_referral_code');
      }
      return { referredBy: null, referredByName: null };
    }

    const inviter =
      users.find(
        (u) =>
          sanitizeReferralCode(u.referralCode) === cleanCode ||
          sanitizeReferralCode(u.id) === cleanCode,
      ) ?? null;

    if (!inviter) {
      if (source === 'manual') {
        throw new AuthServiceError('invalid_referral_code');
      }
      return { referredBy: null, referredByName: null };
    }

    // Bloqueo estricto contra auto-invitación
    if (inviter.id === newId || inviter.contactKey === newContactKey) {
      throw new AuthServiceError('self_referral');
    }

    return {
      referredBy: inviter.id,
      referredByName: inviter.displayName,
    };
  }

  public getSession(): AuthUser | null {
    try {
      const raw = localStorage.getItem(ACTIVE_USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AuthUser>;
      if (!parsed || typeof parsed.id !== 'string' || typeof parsed.displayName !== 'string') {
        return null;
      }
      const isGuest = Boolean(parsed.isGuest) || parsed.provider === 'guest';
      if (isGuest) {
        return {
          id: 'guest',
          displayName: parsed.displayName,
          provider: 'guest',
          isGuest: true,
        };
      }

      if (parsed.cloudSynced) {
        return {
          id: parsed.id,
          displayName: parsed.displayName,
          provider: 'google',
          contact: typeof parsed.contact === 'string' ? parsed.contact : undefined,
          isGuest: false,
          cloudSynced: true,
          referralCode:
            typeof parsed.referralCode === 'string' && parsed.referralCode.trim().length >= 4
              ? sanitizeReferralCode(parsed.referralCode)
              : generateReferralCode(parsed.id, parsed.displayName, new Set()),
          referredBy: typeof parsed.referredBy === 'string' ? parsed.referredBy : null,
          referredByName: typeof parsed.referredByName === 'string' ? parsed.referredByName : null,
        };
      }

      // Hidratar código de referido e invitador desde el directorio si faltaban en sesiones antiguas
      const users = this.getRegisteredUsers();
      const stored = users.find((u) => u.id === parsed.id);
      if (stored) {
        const hydrated = this.toAuthUser(stored);
        if (parsed.referralCode !== hydrated.referralCode) {
          this.saveSession(hydrated);
        }
        return hydrated;
      }

      return {
        id: parsed.id,
        displayName: parsed.displayName,
        provider: parsed.provider ?? 'email',
        contact: typeof parsed.contact === 'string' ? parsed.contact : undefined,
        isGuest: false,
        cloudSynced: false,
        referralCode:
          typeof parsed.referralCode === 'string' ? sanitizeReferralCode(parsed.referralCode) : undefined,
        referredBy: typeof parsed.referredBy === 'string' ? parsed.referredBy : null,
        referredByName: typeof parsed.referredByName === 'string' ? parsed.referredByName : null,
      };
    } catch {
      return null;
    }
  }

  public getLastProfileHint(): LastProfileHint | null {
    try {
      const raw = localStorage.getItem(LAST_PROFILE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LastProfileHint>;
      if (!parsed || typeof parsed.displayName !== 'string' || !parsed.displayName.trim()) {
        return null;
      }
      return {
        displayName: parsed.displayName.trim(),
        contact: typeof parsed.contact === 'string' ? parsed.contact : undefined,
        isGuest: Boolean(parsed.isGuest),
        provider: (parsed.provider ?? (parsed.isGuest ? 'guest' : 'email')) as AuthProviderId,
      };
    } catch {
      return null;
    }
  }

  private saveSession(user: AuthUser): AuthUser {
    try {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
      const hint: LastProfileHint = {
        displayName: user.displayName,
        contact: user.contact,
        isGuest: user.isGuest,
        provider: user.provider,
      };
      localStorage.setItem(LAST_PROFILE_KEY, JSON.stringify(hint));
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
    return user;
  }

  public registerAccount(creds: RegisterCredentials): AuthUser {
    const cleanName = creds.displayName.trim();
    if (cleanName.length < 2) {
      throw new AuthServiceError('empty_name');
    }

    const parsedContact = parseEmailOrPhone(creds.contact);
    if (!parsedContact) {
      throw new AuthServiceError('invalid_contact');
    }

    const cleanPassword = creds.password.trim();
    if (cleanPassword.length < 4) {
      throw new AuthServiceError('short_password');
    }

    const users = this.getRegisteredUsers();
    const duplicate = users.find((u) => u.contactKey === parsedContact.normalizedKey);
    if (duplicate) {
      throw new AuthServiceError('duplicate_account');
    }

    const { referredBy, referredByName } = this.resolveReferralOnSignup(
      users,
      creds.referralCode,
      parsedContact.idSegment,
      parsedContact.normalizedKey,
      creds.referralSource ?? 'manual',
    );

    const existingCodes = new Set(users.map((u) => sanitizeReferralCode(u.referralCode)));
    const referralCode = generateReferralCode(parsedContact.idSegment, cleanName, existingCodes);

    const newRecord: StoredBakeryUser = {
      id: parsedContact.idSegment,
      displayName: cleanName,
      contact: parsedContact.displayContact,
      contactKey: parsedContact.normalizedKey,
      passwordHash: hashPassword(cleanPassword, parsedContact.normalizedKey),
      provider: parsedContact.provider,
      createdAt: Date.now(),
      referralCode,
      referredBy,
      referredByName,
    };

    this.saveRegisteredUsers([...users, newRecord]);

    if (referredBy) {
      referralService.recordInviteeSignup(referredBy, {
        id: newRecord.id,
        displayName: newRecord.displayName,
        joinedAt: newRecord.createdAt,
      });
    }
    referralService.clearPendingReferralCode();

    return this.saveSession(this.toAuthUser(newRecord));
  }

  public loginAccount(creds: LoginCredentials): AuthUser {
    const parsedContact = parseEmailOrPhone(creds.contact);
    if (!parsedContact) {
      throw new AuthServiceError('invalid_contact');
    }

    const cleanPassword = creds.password.trim();
    if (cleanPassword.length < 4) {
      throw new AuthServiceError('short_password');
    }

    const users = this.getRegisteredUsers();
    const found = users.find((u) => u.contactKey === parsedContact.normalizedKey);
    if (!found) {
      // En un dispositivo nuevo (ej. celular), verificar si ya existe progreso en nube/local para este ID
      const candidateSaveKey = `bakery_save_${parsedContact.idSegment}`;
      let hasRemoteOrLocalSave = false;
      try {
        if (localStorage.getItem(candidateSaveKey)) {
          hasRemoteOrLocalSave = true;
        } else {
          const w = window as unknown as {
            CrazyGames?: {
              SDK?: {
                environment?: string;
                data?: { getItem?: (key: string) => unknown };
              };
            };
          };
          const sdk = w.CrazyGames?.SDK;
          const cgStore =
            sdk && (sdk.environment === 'crazygames' || sdk.environment === 'local')
              ? sdk.data
              : null;
          const directRaw = cgStore?.getItem?.(candidateSaveKey);
          if (typeof directRaw === 'string' && directRaw.length > 0) {
            hasRemoteOrLocalSave = true;
          } else {
            const canonicalRaw = cgStore?.getItem?.('migamia_cloud_save_v1');
            if (typeof canonicalRaw === 'string' && canonicalRaw.length > 0) {
              const parsed = JSON.parse(canonicalRaw) as { __accountId?: string };
              if (!parsed.__accountId || parsed.__accountId === parsedContact.idSegment) {
                hasRemoteOrLocalSave = true;
              }
            }
          }
        }
      } catch {
        // Ignorar errores de lectura
      }

      if (!hasRemoteOrLocalSave) {
        throw new AuthServiceError('account_not_found');
      }

      const friendlyName = parsedContact.displayContact.includes('@')
        ? parsedContact.displayContact.split('@')[0].trim() || parsedContact.displayContact
        : parsedContact.displayContact;
      const existingCodes = new Set(users.map((u) => sanitizeReferralCode(u.referralCode)));
      const hydratedRecord: StoredBakeryUser = {
        id: parsedContact.idSegment,
        displayName: friendlyName,
        contact: parsedContact.displayContact,
        contactKey: parsedContact.normalizedKey,
        passwordHash: hashPassword(cleanPassword, parsedContact.normalizedKey),
        provider: parsedContact.provider,
        createdAt: Date.now(),
        referralCode: generateReferralCode(parsedContact.idSegment, friendlyName, existingCodes),
        referredBy: null,
        referredByName: null,
      };
      this.saveRegisteredUsers([...users, hydratedRecord]);
      return this.saveSession(this.toAuthUser(hydratedRecord));
    }

    const expectedHash = hashPassword(cleanPassword, found.contactKey);
    const passwordMatches =
      found.passwordHash === expectedHash || found.passwordHash === cleanPassword;

    if (!passwordMatches) {
      throw new AuthServiceError('wrong_password');
    }

    return this.saveSession(this.toAuthUser(found));
  }

  public signInWithSocial(
    provider: SocialProviderId,
    identifier: string,
    referralCode?: string,
  ): { user: AuthUser; isNewAccount: boolean } {
    const cleanInput = identifier.trim();
    const sanitized = sanitizeIdPart(cleanInput);
    if (cleanInput.length < 2 || sanitized.length < 2) {
      throw new AuthServiceError('invalid_social_id');
    }

    const contactKey = `${provider}:${sanitized}`;
    const users = this.getRegisteredUsers();
    const existing = users.find((u) => u.contactKey === contactKey);

    if (existing) {
      const activeUser = this.saveSession(this.toAuthUser(existing));
      return { user: activeUser, isNewAccount: false };
    }

    const friendlyName = cleanInput.includes('@')
      ? cleanInput.split('@')[0].trim() || cleanInput
      : cleanInput;

    const newId = `${provider}_${sanitized}`;
    const { referredBy, referredByName } = this.resolveReferralOnSignup(
      users,
      referralCode,
      newId,
      contactKey,
      'url',
    );

    const existingCodes = new Set(users.map((u) => sanitizeReferralCode(u.referralCode)));
    const ownReferralCode = generateReferralCode(newId, friendlyName, existingCodes);

    const newRecord: StoredBakeryUser = {
      id: newId,
      displayName: friendlyName,
      contact: cleanInput,
      contactKey,
      passwordHash: '',
      provider,
      createdAt: Date.now(),
      referralCode: ownReferralCode,
      referredBy,
      referredByName,
    };

    this.saveRegisteredUsers([...users, newRecord]);

    if (referredBy) {
      referralService.recordInviteeSignup(referredBy, {
        id: newRecord.id,
        displayName: newRecord.displayName,
        joinedAt: newRecord.createdAt,
      });
    }
    referralService.clearPendingReferralCode();

    const activeUser = this.saveSession(this.toAuthUser(newRecord));
    return { user: activeUser, isNewAccount: true };
  }

  public applyCloudIdentity(identity: CloudUserIdentity): AuthUser {
    const ownReferralCode = generateReferralCode(
      identity.uid,
      identity.displayName,
      new Set(),
    );
    return this.saveSession({
      id: identity.uid,
      displayName: identity.displayName,
      provider: 'google',
      contact: identity.email || undefined,
      isGuest: false,
      cloudSynced: true,
      referralCode: ownReferralCode,
      referredBy: null,
      referredByName: null,
    });
  }

  public async signInWithFirebaseGoogle(): Promise<{
    user: AuthUser;
    isNewAccount: boolean;
  }> {
    if (cloudSyncService.isExternalLoginDisabled()) {
      throw new AuthServiceError('cloud_unavailable');
    }
    if (!cloudSyncService.isOnline()) {
      throw new AuthServiceError('offline');
    }
    try {
      const identity = await cloudSyncService.signInWithGoogle();
      const prevSession = this.getSession();
      const isNewAccount = !prevSession || prevSession.id !== identity.uid;
      const user = this.applyCloudIdentity(identity);
      referralService.clearPendingReferralCode();
      return { user, isNewAccount };
    } catch (err) {
      if (err instanceof AuthServiceError) throw err;
      const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
      const msg = String((err as { message?: unknown })?.message ?? '').toLowerCase();
      if (msg === 'offline' || code.includes('network-request-failed')) {
        throw new AuthServiceError('offline');
      }
      if (
        code.includes('popup-closed-by-user') ||
        code.includes('cancelled-popup-request')
      ) {
        throw new AuthServiceError('popup_closed');
      }
      if (msg === 'crazygames_external_login_disabled') {
        throw new AuthServiceError('cloud_unavailable');
      }
      throw new AuthServiceError('generic', msg || 'google_sign_in_failed');
    }
  }

  public signInAsGuest(): AuthUser {
    return this.saveSession({
      id: 'guest',
      displayName: 'Panadero Invitado',
      provider: 'guest',
      isGuest: true,
    });
  }

  public signOut(): void {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // Ignorar
    }
    if (!cloudSyncService.isExternalLoginDisabled()) {
      void cloudSyncService.signOutCloud();
    }
  }

  public hasSeenIntro(accountId?: string | null): boolean {
    if (!accountId) return false;
    try {
      return localStorage.getItem(getIntroKey(accountId)) === 'true';
    } catch {
      return false;
    }
  }

  public markIntroSeen(accountId?: string | null): void {
    if (!accountId) return;
    try {
      localStorage.setItem(getIntroKey(accountId), 'true');
    } catch {
      // Ignorar
    }
  }

  public resetIntroSeen(accountId?: string | null): void {
    if (!accountId) return;
    try {
      localStorage.removeItem(getIntroKey(accountId));
    } catch {
      // Ignorar
    }
  }
}

export const authService: IAuthAdapter = new LocalDirectoryAuthAdapter();

/**
 * @file TitleScreen.tsx
 * @description Portada viva sobre la panadería 3D en movimiento con flujo claro de
 * autenticación y cambio de usuario:
 * - Si hay sesión activa (`bakery_active_user`): muestra "Conectado como: [Nombre/Correo]",
 *   resumen de progreso guardado, botón principal "Jugar / Continuar" y botón
 *   "Cambiar cuenta / Cerrar sesión".
 * - Si no hay sesión activa: muestra un panel compacto (`max-h-[85vh]` en flex-column, sin
 *   recortes verticales) con pestañas claras "Iniciar sesión" | "Crear cuenta" | "Jugar como invitado",
 *   registro e inicio de sesión reales contra `localStorage` (`bakery_users`) y acceso rápido
 *   social simulado con identificador único de prueba.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Gift,
  LogIn,
  LogOut,
  Play,
  UserPlus,
  UserRound,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react';
import { getWorldCityByCode, TOTAL_WORLD_COUNTRIES } from '../data/worldCities';
import { LanguageToggle, useLanguage } from '../i18n/LanguageContext';
import {
  AuthErrorCode,
  AuthMode,
  AuthServiceError,
  AuthUser,
  SocialProviderId,
  authService,
} from '../services/authService';
import { buildPersonalReferralLink, referralService } from '../services/referralService';
import { saveService } from '../services/saveService';

export interface SavedProgressSummary {
  hasSave: boolean;
  level: number;
  countryCode: string;
  conqueredCount: number;
}

interface TitleScreenProps {
  user: AuthUser | null;
  muted: boolean;
  savedProgress: SavedProgressSummary;
  onToggleMute: () => void;
  onUserChange: (user: AuthUser | null) => void;
  onPlay: () => void;
}

const SOCIAL_PROVIDER_LABELS: Record<SocialProviderId, string> = {
  google: 'Google',
  facebook: 'Facebook',
  apple: 'Apple',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  user,
  muted,
  savedProgress,
  onToggleMute,
  onUserChange,
  onPlay,
}) => {
  const { lang, text } = useLanguage();
  const t = text.title;
  const c = text.common;

  const [activeTab, setActiveTab] = useState<AuthMode>('login');
  const [socialProvider, setSocialProvider] = useState<SocialProviderId | null>(null);
  const [socialIdentifier, setSocialIdentifier] = useState('');

  // Campos de Iniciar sesión
  const [loginContact, setLoginContact] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Campos de Crear cuenta
  const [regName, setRegName] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regReferralCode, setRegReferralCode] = useState('');
  const [referralFromUrl, setReferralFromUrl] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  // Captura inicial de ?ref=<codigo> desde la URL para facilitar el registro invitado
  useEffect(() => {
    const captured = referralService.captureReferralFromUrl();
    if (captured) {
      setRegReferralCode(captured);
      setReferralFromUrl(true);
      if (!user) {
        setActiveTab('register');
      }
    }
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [user]);

  const matchedInviter = useMemo(() => {
    if (regReferralCode.trim().length < 4) return null;
    return authService.findUserByReferralCode(regReferralCode);
  }, [regReferralCode]);

  const activeReferralLedger = useMemo(() => {
    if (!user || user.isGuest) return null;
    return referralService.getLedger(user.id);
  }, [user]);

  const handleCopyPersonalLink = () => {
    if (!user || user.isGuest || !user.referralCode) return;
    const link = buildPersonalReferralLink(user.referralCode);
    if (!link) return;

    const markCopied = () => {
      setLinkCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setLinkCopied(false);
        copyTimerRef.current = null;
      }, 2200);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(link).then(markCopied).catch(() => {
        const area = document.createElement('textarea');
        area.value = link;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          markCopied();
        } finally {
          document.body.removeChild(area);
        }
      });
    } else {
      const area = document.createElement('textarea');
      area.value = link;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        markCopied();
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  // Resumen de partida local de invitado (solo lectura cuando no hay sesión activa)
  const guestSaveSummary = useMemo<SavedProgressSummary | null>(() => {
    if (user) return null;
    const saved = saveService.loadGame('guest');
    if (!saved) return null;
    return {
      hasSave: true,
      level: saved.level ?? 1,
      countryCode: saved.currentCountryCode ?? 'mx',
      conqueredCount: Array.isArray(saved.conqueredCountries)
        ? saved.conqueredCountries.length
        : 0,
    };
  }, [user, activeTab]);

  const errorMessage = useMemo(() => {
    switch (errorCode) {
      case 'empty_name':
        return t.errEmptyName;
      case 'invalid_contact':
        return t.errInvalidContact;
      case 'short_password':
        return t.errShortPassword;
      case 'duplicate_account':
        return t.errDuplicate;
      case 'account_not_found':
        return t.errNotFound;
      case 'wrong_password':
        return t.errWrongPassword;
      case 'invalid_social_id':
        return t.errSocialId;
      case 'invalid_referral_code':
        return t.errInvalidReferral;
      case 'self_referral':
        return t.errSelfReferral;
      case 'generic':
        return t.errGeneric;
      default:
        return null;
    }
  }, [errorCode, t]);

  const switchTab = (next: AuthMode) => {
    setActiveTab(next);
    setSocialProvider(null);
    setErrorCode(null);
    setShowPassword(false);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    try {
      const loggedUser = authService.loginAccount({
        contact: loginContact,
        password: loginPassword,
      });
      setLoginPassword('');
      onUserChange(loggedUser);
      onPlay();
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setErrorCode(err.code);
      } else {
        setErrorCode('generic');
      }
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    try {
      const createdUser = authService.registerAccount({
        displayName: regName,
        contact: regContact,
        password: regPassword,
        referralCode: regReferralCode,
        referralSource: referralFromUrl ? 'url' : 'manual',
      });
      // Garantiza una partida completamente limpia desde Nivel 1 para la cuenta nueva
      saveService.clearSave(createdUser.id);
      authService.resetIntroSeen(createdUser.id);

      setRegName('');
      setRegContact('');
      setRegPassword('');
      setRegReferralCode('');
      setReferralFromUrl(false);
      onUserChange(createdUser);
      onPlay();
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setErrorCode(err.code);
      } else {
        setErrorCode('generic');
      }
    }
  };

  const handleSocialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialProvider) return;
    setErrorCode(null);
    try {
      const pendingCode = regReferralCode || referralService.getPendingReferralCode() || undefined;
      const { user: socialUser, isNewAccount } = authService.signInWithSocial(
        socialProvider,
        socialIdentifier,
        pendingCode,
      );
      if (isNewAccount) {
        saveService.clearSave(socialUser.id);
        authService.resetIntroSeen(socialUser.id);
      }
      setSocialIdentifier('');
      setSocialProvider(null);
      setRegReferralCode('');
      setReferralFromUrl(false);
      onUserChange(socialUser);
      onPlay();
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setErrorCode(err.code);
      } else {
        setErrorCode('generic');
      }
    }
  };

  const handleGuestPlay = () => {
    setErrorCode(null);
    const guestUser = authService.signInAsGuest();
    onUserChange(guestUser);
    onPlay();
  };

  const handleSignOutAndSwitch = () => {
    authService.signOut();
    setLoginContact('');
    setLoginPassword('');
    setRegName('');
    setRegContact('');
    setRegPassword('');
    setSocialIdentifier('');
    setSocialProvider(null);
    setShowPassword(false);
    setErrorCode(null);
    setActiveTab('login');
    onUserChange(null);
  };

  const savedCity = getWorldCityByCode(savedProgress.countryCode);
  const savedCityName = lang === 'en' ? savedCity.cityEn : savedCity.cityEs;
  const savedCountryName = lang === 'en' ? savedCity.countryEn : savedCity.countryEs;

  const guestCity = guestSaveSummary ? getWorldCityByCode(guestSaveSummary.countryCode) : null;
  const guestCityName = guestCity ? (lang === 'en' ? guestCity.cityEn : guestCity.cityEs) : '';
  const guestCountryName = guestCity
    ? lang === 'en'
      ? guestCity.countryEn
      : guestCity.countryEs
    : '';

  const activeUserName = user
    ? user.isGuest || user.provider === 'guest'
      ? t.guestName
      : user.displayName
    : '';

  const activeUserMeta = user
    ? user.isGuest || user.provider === 'guest'
      ? t.providerGuest
      : user.contact ||
        (user.provider === 'google' || user.provider === 'facebook' || user.provider === 'apple'
          ? SOCIAL_PROVIDER_LABELS[user.provider]
          : '')
    : '';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden px-3 pb-2.5 pt-3 sm:px-6 sm:pb-4 sm:pt-4">
      {/* Viñeteado perimetral cálido y scrims equilibrados sin backdrop-filter sobre WebGL */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(36,18,9,0) 36%, rgba(30,15,8,0.5) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-[#2b1409]/56 via-[#2b1409]/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-52 bg-gradient-to-t from-[#241108]/82 via-[#241108]/36 to-transparent"
      />

      {/* Barra superior derecha compacta: Idioma (ES | EN) y Audio */}
      <div className="pointer-events-auto fixed top-2.5 right-2.5 z-30 flex items-center gap-1.5 rounded-2xl border-2 border-[#f4b956]/75 bg-[#fffaf1]/96 p-1 shadow-[0_10px_24px_rgba(38,16,6,0.28)] sm:top-4 sm:right-4 sm:gap-2">
        <LanguageToggle compact className="border-[#e8a84b]/40 bg-[#fff3db]" />

        <button
          type="button"
          onClick={onToggleMute}
          className="flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e8a84b]/45 bg-[#fff1d4] px-2.5 text-xs font-semibold text-[#6a3514] transition-colors hover:bg-[#ffe3b0] hover:text-[#441f0a] whitespace-nowrap shrink-0"
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="hidden md:inline">{muted ? c.soundMuted : c.soundOn}</span>
        </button>
      </div>

      {/* Zona superior central: Emblema cálido y vibrante de panadería */}
      <div
        className={`flex w-full shrink-0 justify-center ${
          user ? 'mt-12 sm:mt-4' : 'mt-11 sm:mt-2'
        }`}
      >
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={`relative flex max-w-[min(500px,92vw)] flex-col items-center rounded-[24px] border-2 border-[#e0822b] bg-gradient-to-b from-[#fffdf7] via-[#fff2d6] to-[#fde1b6] text-center shadow-[0_18px_40px_rgba(44,18,6,0.36),0_0_26px_rgba(255,193,71,0.24)] ring-2 ring-inset ring-[#fff4cf]/85 ${
            user
              ? 'px-6 pb-3.5 pt-5 sm:px-10 sm:pb-4 sm:pt-6'
              : 'px-5 pb-2.5 pt-4 sm:px-9 sm:pb-3 sm:pt-5'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1 h-6 rounded-t-[18px] bg-gradient-to-b from-white/80 to-transparent"
          />

          <div
            aria-hidden="true"
            className="absolute -top-4 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#fff8e8] bg-gradient-to-b from-[#ffe259] via-[#f7a828] to-[#df6844] text-[#451c08] shadow-[0_6px_16px_rgba(165,64,22,0.42)] sm:-top-4.5 sm:h-9 sm:w-9"
          >
            <Wheat className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </div>

          <h1
            className={`relative font-display font-bold tracking-tight text-[#4a1e0b] ${
              user ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl'
            }`}
            style={{
              textWrap: 'balance',
              textShadow: '0 1px 0 rgba(255,250,235,0.9)',
            }}
          >
            {t.gameName}
          </h1>

          <div className="my-1 flex items-center gap-2 sm:my-1.5" aria-hidden="true">
            <span className="h-[2px] w-9 rounded-full bg-gradient-to-r from-transparent via-[#f39c38] to-[#ef6c64] sm:w-12" />
            <span className="h-1.5 w-1.5 rotate-45 rounded-[2px] bg-[#14b8a6] shadow-[0_0_8px_rgba(20,184,166,0.45)]" />
            <span className="h-[2px] w-9 rounded-full bg-gradient-to-l from-transparent via-[#f39c38] to-[#ef6c64] sm:w-12" />
          </div>

          <p className="relative text-xs font-semibold text-[#8c3d22] sm:text-sm">
            {t.subtitle}
          </p>
        </motion.div>
      </div>

      {/* ESTADO 1: SESIÓN ACTIVA — muestra usuario conectado, botón Jugar/Continuar y Cambiar cuenta / Cerrar sesión */}
      {user ? (
        <motion.div
          key="active-session"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto mx-auto flex max-h-[85vh] w-full max-w-md flex-col items-center gap-2.5"
        >
          {/* Tarjeta compacta de sesión activa */}
          <div className="flex w-full flex-col items-center gap-2.5 rounded-[22px] border-2 border-[#f2b857]/85 bg-[#fffaf2]/96 px-4 py-3.5 text-center text-[#3a1f12] shadow-[0_18px_40px_rgba(32,14,6,0.4)]">
            <div className="flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs">
              <UserRound className="h-3.5 w-3.5 shrink-0 text-[#0f9a88]" />
              <span className="font-semibold text-[#7a4b2a]">{t.connectedAs}</span>
              <span className="max-w-[190px] truncate font-bold text-[#3a1f12]">
                {activeUserName}
              </span>
              {activeUserMeta && activeUserMeta !== activeUserName && (
                <>
                  <span aria-hidden="true" className="text-[#d49a57]">
                    ·
                  </span>
                  <span className="max-w-[180px] truncate font-medium text-[#7a4b2a]">
                    {activeUserMeta}
                  </span>
                </>
              )}
            </div>

            {savedProgress.hasSave && (
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#5b3319]">
                <span className="font-mono-tabular">
                  {c.level} {savedProgress.level}
                </span>
                <span aria-hidden="true" className="text-[#14b8a6]">
                  ·
                </span>
                <span>
                  {savedCityName}, {savedCountryName}
                </span>
                <span aria-hidden="true" className="text-[#14b8a6]">
                  ·
                </span>
                <span className="font-mono-tabular">
                  {t.countriesProgress
                    .replace('{count}', String(savedProgress.conqueredCount))
                    .replace('{total}', String(TOTAL_WORLD_COUNTRIES))}
                </span>
              </div>
            )}

            {!user.isGuest && user.referralCode && (
              <div className="flex w-full flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#e6be86]/75 bg-[#fff5e2] px-2.5 py-1.5 text-[11px]">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Gift className="h-3.5 w-3.5 shrink-0 text-[#0f9a88]" />
                  <span className="font-mono-tabular truncate font-bold text-[#4a1e0b]">
                    {user.referralCode}
                  </span>
                  <span aria-hidden="true" className="text-[#d49a57]">
                    ·
                  </span>
                  <span className="font-mono-tabular shrink-0 font-semibold text-[#7a4b2a]">
                    {t.inviteesCountShort.replace(
                      '{count}',
                      String(activeReferralLedger?.invitees.length ?? 0),
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPersonalLink}
                  className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#14b8a6]/45 bg-[#e6fcf8] px-2 py-0.5 text-[11px] font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1]"
                >
                  {linkCopied ? (
                    <Check className="h-3 w-3 shrink-0" />
                  ) : (
                    <Copy className="h-3 w-3 shrink-0" />
                  )}
                  <span>{linkCopied ? t.linkCopied : t.copyInviteLink}</span>
                </button>
              </div>
            )}

            <div className="flex w-full flex-col items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={onPlay}
                className="group relative flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-[18px] border-2 border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-7 py-2.5 text-base font-bold text-white shadow-[0_12px_26px_rgba(54,16,6,0.34),0_4px_0_rgba(166,53,39,0.9),0_0_18px_rgba(255,168,66,0.28)] transition-all duration-150 hover:from-[#ffc95c] hover:via-[#f78a47] hover:to-[#ec675f] active:translate-y-[1px] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14b8a6] whitespace-nowrap"
                style={{ textShadow: '0 1px 3px rgba(102,24,12,0.55)' }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-1 h-3.5 rounded-t-2xl bg-gradient-to-b from-white/45 to-transparent"
                />
                <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14b8a6] text-white shadow-[0_2px_6px_rgba(9,92,82,0.45)] ring-1 ring-white/60 transition-transform duration-150 group-hover:scale-105">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
                <span className="relative">
                  {savedProgress.hasSave ? t.continuePlay : t.play}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSignOutAndSwitch}
                className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e6b97a]/75 bg-[#fff2dc] px-4 py-1.5 text-xs font-bold text-[#8c3224] transition-colors hover:border-[#e05b4f]/65 hover:bg-[#ffe4de] hover:text-[#b42c22] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>{t.switchAccountBtn}</span>
              </button>
            </div>
          </div>

          <p
            className="text-center text-[11px] font-medium text-[#fff7eb]/90"
            style={{ textShadow: '0 1px 4px rgba(20,10,4,0.9)' }}
          >
            <span className="hidden md:inline">{t.controlsHint}</span>
            <span className="md:hidden">{t.controlsShort}</span>
          </p>
        </motion.div>
      ) : (
        /* ESTADO 2: SIN SESIÓN ACTIVA — Panel compacto de acceso (max-h-[85vh], flex-column sin recortes) */
        <div className="my-auto flex min-h-0 w-full flex-col items-center justify-center py-2">
          <motion.div
            key="auth-panel"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-h-[min(85vh,calc(100vh-140px))] w-full max-w-[424px] flex-col overflow-hidden rounded-[22px] border-2 border-[#f2b857]/85 bg-[#fffaf2]/97 text-[#3a1f12] shadow-[0_20px_44px_rgba(32,14,6,0.44),0_0_24px_rgba(255,193,71,0.2)]"
          >
            {/* Cabecera fija con pestañas claras: Iniciar sesión | Crear cuenta | Jugar como invitado */}
            <div className="shrink-0 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] p-1.5">
              <div
                role="tablist"
                aria-label={t.tabLogin}
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#3d1a0b]/55 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'login'}
                  onClick={() => switchTab('login')}
                  className={`flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all sm:text-xs whitespace-nowrap ${
                    activeTab === 'login'
                      ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-sm'
                      : 'text-[#ffe6c2] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <LogIn className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
                  <span className="truncate">{t.tabLogin}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'register'}
                  onClick={() => switchTab('register')}
                  className={`flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all sm:text-xs whitespace-nowrap ${
                    activeTab === 'register'
                      ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-sm'
                      : 'text-[#ffe6c2] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <UserPlus className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
                  <span className="truncate">{t.tabRegister}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'guest'}
                  onClick={() => switchTab('guest')}
                  className={`flex min-h-[34px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all sm:text-xs whitespace-nowrap ${
                    activeTab === 'guest'
                      ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-sm'
                      : 'text-[#ffe6c2] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <UserRound className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
                  <span className="sm:hidden">{t.tabGuestShort}</span>
                  <span className="hidden sm:inline">{t.tabGuest}</span>
                </button>
              </div>
            </div>

            {/* Cuerpo central con scroll interno solo si la pantalla es muy baja */}
            <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {/* PESTAÑA 1: INICIAR SESIÓN */}
              {activeTab === 'login' && !socialProvider && (
                <form onSubmit={handleLoginSubmit} className="space-y-2.5" noValidate>
                  <div>
                    <label
                      htmlFor="bakery-login-contact"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.contactLabel}
                    </label>
                    <input
                      id="bakery-login-contact"
                      type="text"
                      autoComplete="username"
                      value={loginContact}
                      onChange={(e) => {
                        setLoginContact(e.target.value);
                        if (errorCode) setErrorCode(null);
                      }}
                      placeholder={t.contactPlaceholder}
                      className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white px-3 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bakery-login-password"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.passwordLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="bakery-login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          if (errorCode) setErrorCode(null);
                        }}
                        placeholder={t.passwordPlaceholder}
                        className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white pl-3 pr-9 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.hidePassword : t.showPassword}
                        className="absolute inset-y-0 right-1.5 flex cursor-pointer items-center px-1.5 text-[#8a5837] hover:text-[#3a1f12]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-1.5 rounded-xl border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-2 text-[11px] font-semibold text-[#b42c22]"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="relative flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-4 py-2 text-sm font-bold text-white shadow-[0_8px_18px_rgba(166,53,39,0.34),0_3px_0_rgba(155,48,36,0.9)] transition-all hover:from-[#ffc95c] hover:via-[#f78a47] hover:to-[#ec675f] active:translate-y-[1px]"
                    style={{ textShadow: '0 1px 2px rgba(102,24,12,0.5)' }}
                  >
                    <LogIn className="h-4 w-4 shrink-0" />
                    <span>{t.submitLogin}</span>
                  </button>

                  {/* Acceso rápido social simulado con identificador único */}
                  <div className="pt-1">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="h-px flex-1 bg-[#e5bf8a]/70" />
                      <span className="text-[11px] font-semibold text-[#855434]">
                        {t.orQuickAccess}
                      </span>
                      <span className="h-px flex-1 bg-[#e5bf8a]/70" />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorCode(null);
                          setSocialIdentifier('');
                          setSocialProvider('google');
                        }}
                        className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e4b36f]/65 bg-white px-2 text-xs font-bold text-[#3a1f12] transition-colors hover:bg-[#fff4e2] whitespace-nowrap"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#EA4335"
                            d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12S6.6 21.7 12 21.7c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.2H12z"
                          />
                        </svg>
                        <span>Google</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setErrorCode(null);
                          setSocialIdentifier('');
                          setSocialProvider('facebook');
                        }}
                        className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#1877F2]/30 bg-[#1877F2] px-2 text-xs font-bold text-white transition-colors hover:bg-[#1466d2] whitespace-nowrap"
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.7v3h2.6v8h3.2z" />
                        </svg>
                        <span>Facebook</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setErrorCode(null);
                          setSocialIdentifier('');
                          setSocialProvider('apple');
                        }}
                        className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#1d1815] bg-[#1d1815] px-2 text-xs font-bold text-white transition-colors hover:bg-[#332b26] whitespace-nowrap"
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M16.7 12.7c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.8-2.7-.7-1.4 0-2.6.8-3.3 2-.1.1-1.6 2.8.4 6.7.6 1.2 1.4 2.5 2.5 2.4 1-.1 1.4-.7 2.6-.7 1.2 0 1.5.7 2.6.7 1.1 0 1.8-1.1 2.5-2.3.8-1.2 1.1-2.3 1.1-2.4-.1-.1-1.4-.6-1.4-1.7zM14.5 6.4c.5-.7.9-1.6.8-2.5-.8 0-1.7.5-2.3 1.2-.5.6-.9 1.5-.8 2.4.9.1 1.8-.4 2.3-1.1z" />
                        </svg>
                        <span>Apple</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* SUB-FLUJO DE ACCESO SOCIAL SIMULADO */}
              {activeTab === 'login' && socialProvider && (
                <form onSubmit={handleSocialSubmit} className="space-y-3" noValidate>
                  <div className="flex items-center justify-between gap-2 border-b border-[#e5bf8a]/65 pb-2">
                    <span className="text-xs font-bold text-[#4a1e0b]">
                      {t.socialStepTitle.replace(
                        '{provider}',
                        SOCIAL_PROVIDER_LABELS[socialProvider],
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSocialProvider(null);
                        setErrorCode(null);
                      }}
                      className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#0f8c7c] hover:bg-[#e6fcf8]"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      <span>{t.socialBack}</span>
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="bakery-social-id"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.socialInputLabel}
                    </label>
                    <input
                      id="bakery-social-id"
                      type="text"
                      autoFocus
                      value={socialIdentifier}
                      onChange={(e) => {
                        setSocialIdentifier(e.target.value);
                        if (errorCode) setErrorCode(null);
                      }}
                      placeholder={t.socialInputPlaceholder}
                      className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white px-3 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                    />
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-1.5 rounded-xl border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-2 text-[11px] font-semibold text-[#b42c22]"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0f9a88]/40 bg-gradient-to-b from-[#24c2ac] to-[#109684] px-4 py-2 text-sm font-bold text-white shadow-[0_8px_18px_rgba(16,150,132,0.3)] transition-all hover:from-[#2cd0b9] hover:to-[#13a693] active:translate-y-[1px]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {t.socialSubmit.replace(
                        '{provider}',
                        SOCIAL_PROVIDER_LABELS[socialProvider],
                      )}
                    </span>
                  </button>
                </form>
              )}

              {/* PESTAÑA 2: CREAR CUENTA */}
              {activeTab === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-2.5" noValidate>
                  <div>
                    <label
                      htmlFor="bakery-reg-name"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.nameLabel}
                    </label>
                    <input
                      id="bakery-reg-name"
                      type="text"
                      autoComplete="name"
                      value={regName}
                      onChange={(e) => {
                        setRegName(e.target.value);
                        if (errorCode) setErrorCode(null);
                      }}
                      placeholder={t.namePlaceholder}
                      className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white px-3 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bakery-reg-contact"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.contactLabel}
                    </label>
                    <input
                      id="bakery-reg-contact"
                      type="text"
                      autoComplete="username"
                      value={regContact}
                      onChange={(e) => {
                        setRegContact(e.target.value);
                        if (errorCode) setErrorCode(null);
                      }}
                      placeholder={t.contactPlaceholder}
                      className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white px-3 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bakery-reg-password"
                      className="mb-1 block text-[11px] font-bold text-[#6c3a1d]"
                    >
                      {t.passwordLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="bakery-reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          if (errorCode) setErrorCode(null);
                        }}
                        placeholder={t.passwordPlaceholder}
                        className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white pl-3 pr-9 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.hidePassword : t.showPassword}
                        className="absolute inset-y-0 right-1.5 flex cursor-pointer items-center px-1.5 text-[#8a5837] hover:text-[#3a1f12]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="bakery-reg-referral"
                        className="block text-[11px] font-bold text-[#6c3a1d]"
                      >
                        {t.referralCodeLabel}
                      </label>
                      {matchedInviter && (
                        <span className="truncate text-[10px] font-bold text-[#0f766e]">
                          ✓{' '}
                          {t.referralDetectedBadge.replace('{name}', matchedInviter.displayName)}
                        </span>
                      )}
                    </div>
                    <input
                      id="bakery-reg-referral"
                      type="text"
                      value={regReferralCode}
                      onChange={(e) => {
                        setRegReferralCode(e.target.value.toUpperCase());
                        setReferralFromUrl(false);
                        if (errorCode) setErrorCode(null);
                      }}
                      placeholder={t.referralCodePlaceholder}
                      maxLength={32}
                      className="h-8.5 w-full rounded-xl border border-[#e4b36f] bg-white px-3 font-mono-tabular text-xs font-medium text-[#3a1f12] placeholder:font-sans placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                    />
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="flex items-start gap-1.5 rounded-xl border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-2 text-[11px] font-semibold text-[#b42c22]"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="relative flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#fff0c2]/90 bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-4 py-2 text-sm font-bold text-white shadow-[0_8px_18px_rgba(11,132,92,0.34),0_3px_0_rgba(9,94,65,0.9)] transition-all hover:from-[#22d695] hover:via-[#15b77f] hover:to-[#0d9468] active:translate-y-[1px]"
                    style={{ textShadow: '0 1px 2px rgba(7,68,47,0.45)' }}
                  >
                    <UserPlus className="h-4 w-4 shrink-0" />
                    <span>{t.submitRegister}</span>
                  </button>

                  <p className="text-center text-[11px] font-medium text-[#7b4d2e]">
                    {t.registerNote}
                  </p>
                </form>
              )}

              {/* PESTAÑA 3: JUGAR COMO INVITADO */}
              {activeTab === 'guest' && (
                <div className="space-y-3 py-1 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#f2b857]/75 bg-[#fff1d4] text-[#d97706]">
                    <UserRound className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-[#4a1e0b]">
                      {t.guestHeading}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#724426]">
                      {t.guestDescription}
                    </p>
                  </div>

                  {guestSaveSummary && (
                    <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 border-y border-[#e6be86]/55 py-2 text-xs font-semibold text-[#5b3319]">
                      <span className="text-[#855434]">{t.guestSavedLabel}</span>
                      <span className="font-mono-tabular">
                        {c.level} {guestSaveSummary.level}
                      </span>
                      <span aria-hidden="true" className="text-[#14b8a6]">
                        ·
                      </span>
                      <span>
                        {guestCityName}, {guestCountryName}
                      </span>
                      <span aria-hidden="true" className="text-[#14b8a6]">
                        ·
                      </span>
                      <span className="font-mono-tabular">
                        {t.countriesProgress
                          .replace('{count}', String(guestSaveSummary.conqueredCount))
                          .replace('{total}', String(TOTAL_WORLD_COUNTRIES))}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGuestPlay}
                    className="group relative flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-5 py-2 text-sm font-bold text-white shadow-[0_10px_22px_rgba(166,53,39,0.34),0_3px_0_rgba(155,48,36,0.9)] transition-all hover:from-[#ffc95c] hover:via-[#f78a47] hover:to-[#ec675f] active:translate-y-[1px]"
                    style={{ textShadow: '0 1px 2px rgba(102,24,12,0.5)' }}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{guestSaveSummary ? t.guestContinueBtn : t.guestPlayBtn}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Pie discreto cuando no hay sesión activa */}
      {!user && (
        <p
          className="shrink-0 text-center text-[11px] font-medium text-[#fff7eb]/85"
          style={{ textShadow: '0 1px 4px rgba(20,10,4,0.9)' }}
        >
          <span className="hidden md:inline">{t.controlsHint}</span>
          <span className="md:hidden">{t.controlsShort}</span>
        </p>
      )}
    </div>
  );
};

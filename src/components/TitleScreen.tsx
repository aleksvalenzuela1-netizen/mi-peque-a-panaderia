/**
 * @file TitleScreen.tsx
 * @description Portada visual a pantalla completa (100dvh, cero scroll vertical) usando
 * el arte oficial de "Miga Mía", con botones interactivos alineados exactamente sobre
 * "CONTINUAR" y "★ JUGAR ★", transición suave de desvanecimiento, selector compacto ES/EN,
 * ajustes de audio/rendimiento y modal compacto de cuenta (iniciar sesión, registro,
 * acceso social, invitado y enlaces de referidos).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  AudioWaveform,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Crown,
  Eye,
  EyeOff,
  Gift,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  Music,
  Play,
  Settings,
  Share2,
  ShieldCheck,
  UserPlus,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getWorldCityByCode, TOTAL_WORLD_COUNTRIES } from '../data/worldCities';
import { LanguageToggle, useLanguage } from '../i18n/LanguageContext';
import { AdManager } from '../services/AdManager';
import {
  AuthErrorCode,
  AuthMode,
  AuthServiceError,
  AuthUser,
  LastProfileHint,
  SocialProviderId,
  authService,
} from '../services/authService';
import { cloudSyncService } from '../services/cloudSyncService';
import { buildPersonalReferralLink, referralService } from '../services/referralService';
import { saveService } from '../services/saveService';
import { AccessibilitySettings, GraphicsSettings } from '../types/bakery';
import { HudBackupSettingsBlock } from './HudBackupSettingsBlock';
import { PerformanceSettingsPanel } from './PerformanceSettingsPanel';
import { PrivacyAboutModal } from './PrivacyAboutModal';
import { PWAInstallButton } from './PWAInstallButton';

export interface SavedProgressSummary {
  hasSave: boolean;
  level: number;
  countryCode: string;
  conqueredCount: number;
}

interface TitleScreenProps {
  user: AuthUser | null;
  muted: boolean;
  musicMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  graphicsSettings: GraphicsSettings;
  accessibilitySettings?: AccessibilitySettings;
  hudScale: number;
  isCustomHudScale: boolean;
  savedProgress: SavedProgressSummary;
  dailyRewardReady?: boolean;
  onToggleMute: () => void;
  onToggleMusicMute: () => void;
  onToggleSfxMute?: () => void;
  onMusicVolumeChange: (val: number) => void;
  onSfxVolumeChange: (val: number) => void;
  onGraphicsSettingsChange: (next: GraphicsSettings) => void;
  onAccessibilitySettingsChange?: (next: AccessibilitySettings) => void;
  onHudScaleChange: (scale: number) => void;
  onResetHudScale: () => void;
  onExportBackupCode: () => string | null;
  onImportBackupCode: (code: string) => {
    ok: boolean;
    level?: number;
    errorCode?: 'empty' | 'invalid_format' | 'corrupted' | 'invalid_save';
  };
  onManualCloudSync?: () => Promise<boolean>;
  onUserChange: (user: AuthUser | null) => void;
  onPlay: () => void;
  onNewGame?: () => void;
  onOpenVipBoutique?: () => void;
  onOpenFullPrivacyPage?: () => void;
}

const TITLE_COVER_IMAGE_URL =
  './assets/aistudio/Gemini_Generated_Image_lnvg39lnvg39lnvg_ba0a5a37.jpg';

const SOCIAL_PROVIDER_LABELS: Record<SocialProviderId, string> = {
  google: 'Google',
  facebook: 'Facebook',
  apple: 'Apple',
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  user,
  muted,
  musicMuted,
  musicVolume,
  sfxVolume,
  graphicsSettings,
  accessibilitySettings,
  hudScale,
  isCustomHudScale,
  savedProgress,
  dailyRewardReady = false,
  onToggleMute,
  onToggleMusicMute,
  onToggleSfxMute,
  onMusicVolumeChange,
  onSfxVolumeChange,
  onGraphicsSettingsChange,
  onAccessibilitySettingsChange,
  onHudScaleChange,
  onResetHudScale,
  onExportBackupCode,
  onImportBackupCode,
  onManualCloudSync,
  onUserChange,
  onPlay,
  onNewGame,
  onOpenVipBoutique,
  onOpenFullPrivacyPage,
}) => {
  const isCrazyGamesPortal = AdManager.isCrazyGamesPortal();
  const [titleSettingsOpen, setTitleSettingsOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [confirmNewGameOpen, setConfirmNewGameOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [noSaveHint, setNoSaveHint] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { lang, setLang, text } = useLanguage();
  const t = text.title;
  const c = text.common;

  const isLowSpec =
    graphicsSettings.quality === 'low' || !graphicsSettings.particlesEnabled;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const [imgAspect, setImgAspect] = useState(16 / 9);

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
  const exitTimerRef = useRef<number | null>(null);
  const noSaveTimerRef = useRef<number | null>(null);

  const lastProfileHint = useMemo<LastProfileHint | null>(() => {
    if (user) return null;
    return authService.getLastProfileHint();
  }, [user]);

  // Medición responsiva exacta para alinear las áreas interactivas con los botones del arte
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Limpieza de temporizadores al desmontar
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (noSaveTimerRef.current !== null) {
        window.clearTimeout(noSaveTimerRef.current);
      }
    };
  }, []);

  // Activar música ambiental cálida de portada al primer gesto táctil/tecla
  useEffect(() => {
    soundEngine.setSceneMode('title');
    if (muted || musicVolume <= 0) return;

    const wakeTitleAudio = () => {
      if (!soundEngine.isMuted() && soundEngine.getMusicVolume() > 0.001) {
        soundEngine.startMusic();
      }
    };

    window.addEventListener('pointerdown', wakeTitleAudio, { passive: true, once: true });
    window.addEventListener('keydown', wakeTitleAudio, { once: true });

    return () => {
      window.removeEventListener('pointerdown', wakeTitleAudio);
      window.removeEventListener('keydown', wakeTitleAudio);
    };
  }, [muted, musicVolume]);

  // Captura inicial de ?ref=<codigo> desde la URL para facilitar el registro invitado
  useEffect(() => {
    if (isCrazyGamesPortal) return;
    const captured = referralService.captureReferralFromUrl();
    if (captured) {
      setRegReferralCode(captured);
      setReferralFromUrl(true);
      if (!user) {
        setActiveTab('register');
        setAccountModalOpen(true);
      }
    }
  }, [user, isCrazyGamesPortal]);

  const matchedInviter = useMemo(() => {
    if (regReferralCode.trim().length < 4) return null;
    return authService.findUserByReferralCode(regReferralCode);
  }, [regReferralCode]);

  const activeReferralLedger = useMemo(() => {
    if (!user || user.isGuest) return null;
    return referralService.getLedger(user.id);
  }, [user]);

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
  }, [user, accountModalOpen]);

  // Cálculo preciso del rectángulo cover y coordenadas de los 2 botones del arte
  const buttonLayout = useMemo(() => {
    const vw = Math.max(240, viewportSize.w);
    const vh = Math.max(240, viewportSize.h);
    const containerAspect = vw / vh;
    const stageW = containerAspect > imgAspect ? vw : vh * imgAspect;
    const stageH = stageW / imgAspect;
    const stageLeft = (vw - stageW) / 2;
    const stageTop = (vh - stageH) / 2;

    const rawTop = stageTop + stageH * 0.342;
    const rawHeight = Math.max(44, stageH * 0.062);
    const rawLeftContinue = stageLeft + stageW * 0.373;
    const rawLeftPlay = stageLeft + stageW * 0.506;
    const rawBtnWidth = stageW * 0.121;
    const rawPairSpan = stageW * 0.254;

    // En pantallas verticales muy estrechas se ajusta ligeramente el ancho del par para evitar recortes laterales
    if (rawPairSpan > vw - 16) {
      const gap = 8;
      const clampedBtnW = Math.max(96, (vw - 16 - gap) / 2);
      const pairLeft = (vw - (clampedBtnW * 2 + gap)) / 2;
      return {
        stageW,
        stageH,
        continueRect: {
          left: pairLeft,
          top: rawTop,
          width: clampedBtnW,
          height: Math.max(44, rawHeight),
        },
        playRect: {
          left: pairLeft + clampedBtnW + gap,
          top: rawTop,
          width: clampedBtnW,
          height: Math.max(44, rawHeight),
        },
      };
    }

    return {
      stageW,
      stageH,
      continueRect: {
        left: rawLeftContinue,
        top: rawTop,
        width: rawBtnWidth,
        height: rawHeight,
      },
      playRect: {
        left: rawLeftPlay,
        top: rawTop,
        width: rawBtnWidth,
        height: rawHeight,
      },
    };
  }, [viewportSize, imgAspect]);

  const triggerCoverFadeAndRun = (callback: () => void) => {
    if (exiting) return;
    setExiting(true);
    setAccountModalOpen(false);
    setTitleSettingsOpen(false);
    const fadeDelay = isLowSpec ? 100 : 180;
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      callback();
    }, fadeDelay);
  };

  const handleContinueAction = () => {
    if (exiting) return;
    soundEngine.playUiStart();

    if (user) {
      triggerCoverFadeAndRun(onPlay);
      return;
    }

    if (isCrazyGamesPortal) {
      const portalGuest = authService.signInAsGuest();
      onUserChange(portalGuest);
      triggerCoverFadeAndRun(onPlay);
      return;
    }

    if (guestSaveSummary) {
      const guestUser = authService.signInAsGuest();
      onUserChange(guestUser);
      triggerCoverFadeAndRun(onPlay);
      return;
    }

    if (lastProfileHint) {
      if (lastProfileHint.isGuest || lastProfileHint.provider === 'guest') {
        const guestUser = authService.signInAsGuest();
        onUserChange(guestUser);
        triggerCoverFadeAndRun(onPlay);
        return;
      }
      handleApplyLastProfile();
      setAccountModalOpen(true);
      return;
    }

    // Sin partida guardada todavía: abre el acceso de cuenta / invitado o avisa suavemente
    setNoSaveHint(true);
    if (noSaveTimerRef.current !== null) {
      window.clearTimeout(noSaveTimerRef.current);
    }
    noSaveTimerRef.current = window.setTimeout(() => {
      setNoSaveHint(false);
      noSaveTimerRef.current = null;
    }, 3200);
    setActiveTab('login');
    setAccountModalOpen(true);
  };

  const hasExistingSave = savedProgress.hasSave || Boolean(guestSaveSummary);
  const existingSaveLevel = user ? savedProgress.level : guestSaveSummary?.level ?? 1;

  const startFreshNewGame = () => {
    if (exiting) return;
    soundEngine.playUiStart();
    setConfirmNewGameOpen(false);

    if (!user) {
      const guestUser = authService.signInAsGuest();
      onUserChange(guestUser);
    }

    triggerCoverFadeAndRun(() => {
      if (onNewGame) {
        onNewGame();
      } else {
        onPlay();
      }
    });
  };

  const handlePlayNewGameAction = () => {
    if (exiting) return;
    if (hasExistingSave) {
      soundEngine.playUiTap();
      setConfirmNewGameOpen(true);
      return;
    }
    startFreshNewGame();
  };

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
      case 'offline':
        return lang === 'en'
          ? 'Internet connection required to sign in and sync your cloud progress.'
          : 'Se requiere conexión a internet para iniciar sesión y sincronizar tu progreso en la nube.';
      case 'popup_closed':
        return lang === 'en'
          ? 'Google sign-in window was closed before completing.'
          : 'Se cerró la ventana de inicio de sesión de Google antes de terminar.';
      case 'cloud_unavailable':
        return lang === 'en'
          ? 'External cloud sign-in is disabled inside this portal.'
          : 'El inicio de sesión externo está desactivado dentro de este portal.';
      case 'generic':
        return t.errGeneric;
      default:
        return null;
    }
  }, [errorCode, t, lang]);

  const handleGoogleCloudSignIn = async () => {
    if (isCrazyGamesPortal || googleLoading || exiting) return;
    setErrorCode(null);
    if (!cloudSyncService.isOnline()) {
      setErrorCode('offline');
      return;
    }
    setGoogleLoading(true);
    try {
      const { user: googleUser } = await authService.signInWithFirebaseGoogle();
      const synced = await saveService.syncFromCloud(googleUser.id);
      if (synced?.bakeryName?.trim() || saveService.hasAnySaveForAccount(googleUser.id)) {
        authService.markIntroSeen(googleUser.id);
      }
      setSocialIdentifier('');
      setSocialProvider(null);
      setRegReferralCode('');
      setReferralFromUrl(false);
      soundEngine.playUiStart();
      onUserChange(googleUser);
      triggerCoverFadeAndRun(onPlay);
    } catch (err) {
      if (err instanceof AuthServiceError) {
        if (err.code !== 'popup_closed') {
          setErrorCode(err.code);
        }
      } else {
        setErrorCode('generic');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const switchTab = (next: AuthMode) => {
    if (next !== activeTab) {
      soundEngine.playUiTap();
    }
    setActiveTab(next);
    setSocialProvider(null);
    setErrorCode(null);
    setShowPassword(false);
  };

  const handleApplyLastProfile = () => {
    if (!lastProfileHint) return;
    soundEngine.playUiTap();
    if (lastProfileHint.isGuest || lastProfileHint.provider === 'guest') {
      setActiveTab('guest');
      setSocialProvider(null);
      return;
    }
    if (lastProfileHint.provider === 'google' && !isCrazyGamesPortal) {
      setActiveTab('login');
      setSocialProvider(null);
      void handleGoogleCloudSignIn();
      return;
    }
    if (
      lastProfileHint.provider === 'facebook' ||
      lastProfileHint.provider === 'apple'
    ) {
      setActiveTab('login');
      setSocialProvider(lastProfileHint.provider);
      setSocialIdentifier(lastProfileHint.contact || lastProfileHint.displayName);
      return;
    }
    setActiveTab('login');
    setSocialProvider(null);
    setLoginContact(lastProfileHint.contact || lastProfileHint.displayName);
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
      soundEngine.playUiStart();
      onUserChange(loggedUser);
      triggerCoverFadeAndRun(onPlay);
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
      // Nunca borrar progreso existente o en nube al registrar o iniciar en un dispositivo nuevo (ej. celular)
      const existingProgress = saveService.hasAnySaveForAccount(createdUser.id);
      if (existingProgress) {
        authService.markIntroSeen(createdUser.id);
      } else {
        authService.resetIntroSeen(createdUser.id);
      }

      setRegName('');
      setRegContact('');
      setRegPassword('');
      setRegReferralCode('');
      setReferralFromUrl(false);
      soundEngine.playUiStart();
      onUserChange(createdUser);
      triggerCoverFadeAndRun(onPlay);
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
      // Proteger progreso real en otro dispositivo: jamás limpiar el guardado si existe progreso en local o nube
      const hasSaved = saveService.hasAnySaveForAccount(socialUser.id);
      if (hasSaved) {
        authService.markIntroSeen(socialUser.id);
      } else if (isNewAccount) {
        authService.resetIntroSeen(socialUser.id);
      }
      setSocialIdentifier('');
      setSocialProvider(null);
      setRegReferralCode('');
      setReferralFromUrl(false);
      soundEngine.playUiStart();
      onUserChange(socialUser);
      triggerCoverFadeAndRun(onPlay);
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
    soundEngine.playUiStart();
    const guestUser = authService.signInAsGuest();
    onUserChange(guestUser);
    triggerCoverFadeAndRun(onPlay);
  };

  const handleSignOutAndSwitch = () => {
    soundEngine.playUiTap();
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
    <div
      ref={containerRef}
      className={`fixed inset-0 z-20 h-[100dvh] w-full overflow-hidden bg-[#1e120a] transition-opacity duration-300 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Escenario visual centrado exacto en modo cover manteniendo proporción 16:9 */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: `${buttonLayout.stageW}px`,
          height: `${buttonLayout.stageH}px`,
        }}
      >
        <img
          src={TITLE_COVER_IMAGE_URL}
          alt={t.gameName}
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setImgAspect(img.naturalWidth / img.naturalHeight);
            }
          }}
          className="h-full w-full select-none object-cover"
        />
      </div>

      {/* Áreas interactivas alineadas sobre los botones "CONTINUAR" y "★ JUGAR ★" del arte */}
      <button
        type="button"
        onClick={handleContinueAction}
        disabled={exiting}
        aria-label={
          lang === 'en' ? 'Continue saved game' : 'Continuar partida guardada'
        }
        title={
          lang === 'en'
            ? savedProgress.hasSave || guestSaveSummary
              ? `Continue (${c.level} ${savedProgress.level})`
              : 'Continue saved game'
            : savedProgress.hasSave || guestSaveSummary
              ? `Continuar (${c.level} ${savedProgress.level})`
              : 'Continuar partida guardada'
        }
        style={{
          left: `${buttonLayout.continueRect.left}px`,
          top: `${buttonLayout.continueRect.top}px`,
          width: `${buttonLayout.continueRect.width}px`,
          height: `${buttonLayout.continueRect.height}px`,
        }}
        className="fixed z-20 cursor-pointer rounded-full border border-transparent bg-transparent transition-all duration-150 hover:scale-[1.04] hover:border-[#fde047]/85 hover:bg-[#fff7d6]/16 hover:shadow-[0_0_22px_rgba(255,213,79,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd54f] active:scale-[0.96] active:bg-[#fff7d6]/28"
      />

      <button
        type="button"
        onClick={handlePlayNewGameAction}
        disabled={exiting}
        aria-label={lang === 'en' ? 'Play fresh new game' : 'Jugar nueva partida'}
        title={
          lang === 'en'
            ? 'Start a fresh game with opening story'
            : 'Iniciar nueva partida con historia de bienvenida'
        }
        style={{
          left: `${buttonLayout.playRect.left}px`,
          top: `${buttonLayout.playRect.top}px`,
          width: `${buttonLayout.playRect.width}px`,
          height: `${buttonLayout.playRect.height}px`,
        }}
        className="fixed z-20 cursor-pointer rounded-full border border-transparent bg-transparent transition-all duration-150 hover:scale-[1.04] hover:border-[#fde047]/90 hover:bg-[#fff7d6]/18 hover:shadow-[0_0_24px_rgba(255,213,79,0.52)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd54f] active:scale-[0.96] active:bg-[#fff7d6]/30"
      />

      {/* Píldora discreta superior izquierda: Cuenta y progreso guardado (oculta dentro de CrazyGames) */}
      {!isCrazyGamesPortal && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            setAccountModalOpen(true);
          }}
          className="fixed top-2 left-2 z-30 inline-flex max-w-[54vw] cursor-pointer items-center gap-1.5 rounded-full border border-[#e3b267]/75 bg-[#fffaf2]/94 px-2 py-0.5 text-[10.5px] font-bold text-[#3a1f12] shadow-[0_6px_16px_rgba(38,16,6,0.28)] transition-colors hover:bg-[#fff2dc] sm:top-2.5 sm:left-3"
          title={user ? activeUserName : t.tabLogin}
        >
          {user?.cloudSynced ? (
            cloudSyncService.isOnline() ? (
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
            )
          ) : (
            <UserRound className="h-3.5 w-3.5 shrink-0 text-[#0f9a88]" />
          )}
          <span className="truncate">
            {user ? activeUserName : t.tabLogin}
          </span>
          {(savedProgress.hasSave || guestSaveSummary) && (
            <span className="font-mono-tabular shrink-0 rounded-full bg-[#e6fcf8] px-1.5 py-0.2 text-[9.5px] font-extrabold text-[#0f766e]">
              {c.level} {user ? savedProgress.level : guestSaveSummary?.level ?? 1}
            </span>
          )}
          {dailyRewardReady && (
            <Gift className="h-3 w-3 shrink-0 text-[#d97706]" />
          )}
        </button>
      )}

      {/* Barra flotante minimalista superior derecha: Descargar App (PWA) + Idioma (ES/EN), Sonido y Ajustes */}
      <div className="fixed top-2 right-2 z-30 flex items-center gap-1.5 sm:top-2.5 sm:right-3">
        <PWAInstallButton variant="pill" />

        <div className="inline-flex items-center gap-1 rounded-full border border-[#e3b267]/75 bg-[#fffaf2]/94 px-1.5 py-0.5 shadow-[0_6px_16px_rgba(38,16,6,0.28)]">
        <div
          role="group"
          aria-label={text.langLabel}
          className="inline-flex items-center rounded-full bg-[#f4e2c2]/85 p-0.5 text-[10px] font-bold leading-none"
        >
          <button
            type="button"
            onClick={() => {
              if (lang !== 'es') {
                soundEngine.playUiTap();
                setLang('es');
              }
            }}
            aria-pressed={lang === 'es'}
            className={`cursor-pointer rounded-full px-1.5 py-1 transition-colors whitespace-nowrap ${
              lang === 'es'
                ? 'bg-[#4a1e0b] text-[#fff9ef] shadow-2xs'
                : 'text-[#6c3c1e] hover:text-[#3a1a0a]'
            }`}
          >
            ES
          </button>
          <button
            type="button"
            onClick={() => {
              if (lang !== 'en') {
                soundEngine.playUiTap();
                setLang('en');
              }
            }}
            aria-pressed={lang === 'en'}
            className={`cursor-pointer rounded-full px-1.5 py-1 transition-colors whitespace-nowrap ${
              lang === 'en'
                ? 'bg-[#4a1e0b] text-[#fff9ef] shadow-2xs'
                : 'text-[#6c3c1e] hover:text-[#3a1a0a]'
            }`}
          >
            EN
          </button>
        </div>

        <span aria-hidden="true" className="h-3.5 w-px bg-[#dfaf68]/45" />

        <button
          type="button"
          onClick={() => {
            onToggleMute();
            if (muted && musicVolume > 0) {
              soundEngine.setSceneMode('title');
              soundEngine.startMusic();
            }
          }}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6a3514] transition-colors hover:bg-[#fae6c3] hover:text-[#3a1a0a]"
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>

        <span aria-hidden="true" className="h-3.5 w-px bg-[#dfaf68]/45" />

        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            setTitleSettingsOpen(true);
          }}
          className="flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[10px] font-bold text-[#0f766e] transition-colors hover:bg-[#d8faf3] lg:px-2 whitespace-nowrap"
          title={text.performance.titleSettingsBtn}
          aria-label={text.performance.titleSettingsBtn}
        >
          <Settings className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden lg:inline">{text.performance.titleSettingsBtn}</span>
        </button>

        {onOpenVipBoutique && (
          <>
            <span aria-hidden="true" className="h-3.5 w-px bg-[#dfaf68]/45" />
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiStart();
                onOpenVipBoutique();
              }}
              className="flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#fde047] bg-gradient-to-b from-[#331909] to-[#1f0f06] px-2 text-[10px] font-black text-[#fef08a] shadow-sm transition-transform hover:scale-105 whitespace-nowrap"
              title={lang === 'en' ? 'Open VIP Boutique' : 'Abrir Boutique VIP'}
            >
              <Crown className="h-3 w-3 shrink-0 text-[#fde047]" />
              <span>{lang === 'en' ? 'VIP Boutique' : 'Boutique VIP'}</span>
            </button>
          </>
        )}
        </div>
      </div>

      {/* Pie discreto inferior sobre el borde */}
      <div className="pointer-events-none fixed inset-x-0 bottom-1.5 z-20 flex flex-col items-center gap-1 px-3">
        {noSaveHint && (
          <div className="rounded-full border border-[#ffd54f]/70 bg-[#3d1a0b]/92 px-3 py-0.5 text-[10.5px] font-bold text-[#fef08a] shadow-md">
            {lang === 'en'
              ? 'Sign in to load a saved bakery, or press JUGAR to start fresh!'
              : 'Inicia sesión para cargar tu panadería o pulsa JUGAR para empezar.'}
          </div>
        )}
        <p
          className="flex flex-wrap items-center justify-center gap-x-2 text-center text-[10px] font-semibold text-[#fff7eb]/90"
          style={{ textShadow: '0 1px 4px rgba(20,10,4,0.95)' }}
        >
          <span>{t.subtitle}</span>
          <span aria-hidden="true">·</span>
          <span>{t.creatorCredit}</span>
          {graphicsSettings.quality === 'low' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#ffd875]">{t.lowPowerActive}</span>
            </>
          )}
        </p>
      </div>

      {/* Enlace discreto de Privacidad / Info en la esquina inferior derecha (requisito AdSense) */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playUiTap();
          setPrivacyOpen(true);
        }}
        className="fixed right-2 bottom-2 z-30 inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e3b267]/70 bg-[#3a1d0e]/88 px-2.5 py-1 text-[10px] font-bold text-[#fff5e4] shadow-md transition-colors hover:bg-[#522914] sm:right-3 sm:bottom-2.5"
        aria-label={lang === 'en' ? 'Privacy Policy and About' : 'Política de Privacidad e Información'}
      >
        <ShieldCheck className="h-3 w-3 shrink-0 text-[#ffd54f]" />
        <span>{lang === 'en' ? 'Privacy / Info' : 'Privacidad / Info'}</span>
      </button>

      {/* Confirmación de seguridad antes de reiniciar una partida existente */}
      {confirmNewGameOpen && (
        <div
          className="fixed inset-0 z-45 flex items-center justify-center bg-[#241108]/72 p-2.5 sm:p-4"
          onClick={() => setConfirmNewGameOpen(false)}
        >
          <div
            className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#fffaf2] text-[#3a1f12] shadow-2xl sm:max-w-[400px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
              <span className="text-xs font-extrabold sm:text-sm">
                {lang === 'en' ? 'Saved Bakery Detected' : 'Partida Guardada Detectada'}
              </span>
              <button
                type="button"
                onClick={() => setConfirmNewGameOpen(false)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
                aria-label={c.close}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-3 p-4 text-center">
              <p className="text-xs leading-relaxed font-semibold text-[#5b3319]">
                {lang === 'en'
                  ? `You already have saved progress at Level ${existingSaveLevel}. Would you like to continue your bakery or start over from Level 1?`
                  : `Ya tienes progreso guardado en Nivel ${existingSaveLevel}. ¿Quieres continuar tu panadería o empezar una nueva desde Nivel 1?`}
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmNewGameOpen(false);
                    handleContinueAction();
                  }}
                  className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65] sm:text-sm"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {lang === 'en'
                      ? `Continue Level ${existingSaveLevel}`
                      : `Continuar Nivel ${existingSaveLevel}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={startFreshNewGame}
                  className="flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e05b4f]/50 bg-[#fff0ee] px-4 py-1 text-xs font-bold text-[#b42c22] hover:bg-[#ffe2de]"
                >
                  <span>
                    {lang === 'en'
                      ? 'Start Fresh (Reset to Level 1)'
                      : 'Nueva Partida (Reiniciar a Nivel 1)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal compacto de Cuenta / Iniciar sesión / Referidos (deshabilitado en CrazyGames) */}
      {!isCrazyGamesPortal && accountModalOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/68 p-2.5 sm:p-4"
          onClick={() => setAccountModalOpen(false)}
        >
          <div
            className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-[20px] border-2 border-[#f2b857]/90 bg-[#fffaf2] text-[#3a1f12] shadow-2xl sm:max-w-[420px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <UserRound className="h-3.5 w-3.5 text-[#ffd54f]" />
                <span>{user ? t.connectedAs : t.tabLogin}</span>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
                aria-label={c.close}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {user ? (
              <div className="flex flex-col items-center gap-2.5 p-4 text-center">
                <div className="flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs">
                  <UserRound className="h-4 w-4 shrink-0 text-[#0f9a88]" />
                  <span className="max-w-[200px] truncate font-bold text-[#3a1f12]">
                    {activeUserName}
                  </span>
                  {activeUserMeta && activeUserMeta !== activeUserName && (
                    <>
                      <span aria-hidden="true" className="text-[#d49a57]">
                        ·
                      </span>
                      <span className="max-w-[160px] truncate font-medium text-[#7a4b2a]">
                        {activeUserMeta}
                      </span>
                    </>
                  )}
                </div>

                {savedProgress.hasSave && (
                  <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold text-[#5b3319]">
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

                {dailyRewardReady && (
                  <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-[#0f766e]">
                    <Gift className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                    <span>{t.dailyRewardReady}</span>
                  </div>
                )}

                {!user.isGuest && user.referralCode && (
                  <div className="flex w-full items-center justify-between gap-1.5 rounded-xl border border-[#e6be86]/75 bg-[#fff5e2] px-2.5 py-1.5 text-[11px]">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Share2 className="h-3.5 w-3.5 shrink-0 text-[#0f9a88]" />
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
                      className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#14b8a6]/45 bg-[#e6fcf8] px-2 py-0.5 text-[10px] font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1]"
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

                <div
                  className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10.5px] font-bold ${
                    user.cloudSynced
                      ? 'border-[#7dd3fc] bg-[#e0f2fe] text-[#0369a1]'
                      : 'border-[#e6be86]/75 bg-[#fff5e2] text-[#7a4b2a]'
                  }`}
                >
                  {user.cloudSynced ? (
                    <Cloud className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
                  ) : (
                    <CloudOff className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                  )}
                  <span>
                    {user.cloudSynced
                      ? lang === 'en'
                        ? 'Cloud sync active across mobile & desktop'
                        : 'Sincronización en la nube activa entre celular y PC'
                      : lang === 'en'
                        ? 'Local profile only · Sign in with Google for cloud sync'
                        : 'Perfil local · Inicia con Google para sincronizar en la nube'}
                  </span>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex w-full items-start gap-1.5 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#b42c22]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="flex w-full flex-col gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiStart();
                      triggerCoverFadeAndRun(onPlay);
                    }}
                    className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-5 py-1.5 text-sm font-bold text-white shadow-md hover:from-[#ffc95c] hover:to-[#ec675f]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{savedProgress.hasSave ? t.continuePlay : t.play}</span>
                  </button>

                  {!user.cloudSynced && (
                    <button
                      type="button"
                      disabled={googleLoading}
                      onClick={() => void handleGoogleCloudSignIn()}
                      className="flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#0284c7]/45 bg-[#e0f2fe] px-4 py-1 text-xs font-bold text-[#0369a1] transition-colors hover:bg-[#bae6fd] disabled:opacity-60"
                    >
                      {googleLoading ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                      ) : (
                        <Cloud className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>
                        {lang === 'en'
                          ? 'Sync with Google (Cloud)'
                          : 'Sincronizar con Google (Nube)'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSignOutAndSwitch}
                    className="flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#e6b97a]/75 bg-[#fff2dc] px-4 py-1 text-xs font-bold text-[#8c3224] transition-colors hover:bg-[#ffe4de] hover:text-[#b42c22]"
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.switchAccountBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="shrink-0 border-b border-[#f4ba54]/35 bg-[#f7e7cb] p-1">
                  <div
                    role="tablist"
                    aria-label={t.tabLogin}
                    className="grid grid-cols-3 gap-1 rounded-xl bg-[#4d210f]/15 p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'login'}
                      onClick={() => switchTab('login')}
                      className={`flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        activeTab === 'login'
                          ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-xs'
                          : 'text-[#6c3c1e] hover:bg-white/45'
                      }`}
                    >
                      <LogIn className="hidden h-3 w-3 shrink-0 sm:inline" />
                      <span className="truncate">{t.tabLogin}</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'register'}
                      onClick={() => switchTab('register')}
                      className={`flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        activeTab === 'register'
                          ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-xs'
                          : 'text-[#6c3c1e] hover:bg-white/45'
                      }`}
                    >
                      <UserPlus className="hidden h-3 w-3 shrink-0 sm:inline" />
                      <span className="truncate">{t.tabRegister}</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'guest'}
                      onClick={() => switchTab('guest')}
                      className={`flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        activeTab === 'guest'
                          ? 'bg-gradient-to-b from-[#24c2ac] to-[#119a87] text-white shadow-xs'
                          : 'text-[#6c3c1e] hover:bg-white/45'
                      }`}
                    >
                      <UserRound className="hidden h-3 w-3 shrink-0 sm:inline" />
                      <span className="sm:hidden">{t.tabGuestShort}</span>
                      <span className="hidden sm:inline">{t.tabGuest}</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-y-auto px-3.5 py-2.5">
                  {activeTab === 'login' && !socialProvider && (
                    <form onSubmit={handleLoginSubmit} className="space-y-2" noValidate>
                      <button
                        type="button"
                        disabled={googleLoading}
                        onClick={() => void handleGoogleCloudSignIn()}
                        className="flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0284c7]/45 bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] px-3 py-1.5 text-xs font-extrabold text-[#0369a1] shadow-2xs transition-colors hover:from-[#bae6fd] hover:to-[#7dd3fc] disabled:cursor-wait disabled:opacity-65"
                      >
                        {googleLoading ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                        ) : (
                          <Cloud className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {googleLoading
                            ? lang === 'en'
                              ? 'Connecting Google Cloud...'
                              : 'Conectando con Google...'
                            : lang === 'en'
                              ? 'Continue with Google · Cloud Sync'
                              : 'Continuar con Google · Nube'}
                        </span>
                      </button>

                      {lastProfileHint && (
                        <div className="flex items-center justify-between gap-2 border-b border-[#e8c694]/65 pb-1.5 text-[11px]">
                          <div className="flex min-w-0 items-center gap-1 text-[#6c3a1d]">
                            <UserRound className="h-3 w-3 shrink-0 text-[#0f9a88]" />
                            <span className="shrink-0 font-semibold">{t.lastProfilePrefix}</span>
                            <span className="truncate font-bold text-[#3a1f12]">
                              {lastProfileHint.isGuest ? t.guestName : lastProfileHint.displayName}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyLastProfile}
                            className="shrink-0 cursor-pointer rounded-md border border-[#14b8a6]/45 bg-[#e6fcf8] px-2 py-0.5 text-[10px] font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1] whitespace-nowrap"
                          >
                            {t.useLastProfile}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <label
                            htmlFor="bakery-login-contact"
                            className="mb-0.5 block text-[10px] font-bold text-[#6c3a1d]"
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
                            className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white px-2.5 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="bakery-login-password"
                            className="mb-0.5 block text-[10px] font-bold text-[#6c3a1d]"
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
                              className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white pl-2.5 pr-8 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? t.hidePassword : t.showPassword}
                              className="absolute inset-y-0 right-1 flex cursor-pointer items-center px-1.5 text-[#8a5837] hover:text-[#3a1f12]"
                            >
                              {showPassword ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-start gap-1.5 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-[11px] font-semibold text-[#b42c22]"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="relative flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all hover:from-[#ffc95c] hover:to-[#ec675f] active:translate-y-[1px] sm:text-sm"
                      >
                        <LogIn className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.submitLogin}</span>
                      </button>

                      <div>
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="h-px flex-1 bg-[#e5bf8a]/70" />
                          <span className="text-[10px] font-semibold text-[#855434]">
                            {t.orQuickAccess}
                          </span>
                          <span className="h-px flex-1 bg-[#e5bf8a]/70" />
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={googleLoading}
                            onClick={() => void handleGoogleCloudSignIn()}
                            className="flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#0284c7]/50 bg-[#e0f2fe] px-2 text-[11px] font-bold text-[#0369a1] transition-colors hover:bg-[#bae6fd] whitespace-nowrap disabled:opacity-60"
                          >
                            <span>Google</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setErrorCode(null);
                              setSocialIdentifier('');
                              setSocialProvider('facebook');
                            }}
                            className="flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#1877F2]/30 bg-[#1877F2] px-2 text-[11px] font-bold text-white transition-colors hover:bg-[#1466d2] whitespace-nowrap"
                          >
                            <span>Facebook</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setErrorCode(null);
                              setSocialIdentifier('');
                              setSocialProvider('apple');
                            }}
                            className="flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#1d1815] bg-[#1d1815] px-2 text-[11px] font-bold text-white transition-colors hover:bg-[#332b26] whitespace-nowrap"
                          >
                            <span>Apple</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  {activeTab === 'login' && socialProvider && (
                    <form onSubmit={handleSocialSubmit} className="space-y-2.5" noValidate>
                      <div className="flex items-center justify-between gap-2 border-b border-[#e5bf8a]/65 pb-1.5">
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
                          className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold text-[#0f8c7c] hover:bg-[#e6fcf8]"
                        >
                          <ArrowLeft className="h-3 w-3" />
                          <span>{t.socialBack}</span>
                        </button>
                      </div>

                      <div>
                        <label
                          htmlFor="bakery-social-id"
                          className="mb-0.5 block text-[10px] font-bold text-[#6c3a1d]"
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
                          className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white px-2.5 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                        />
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-start gap-1.5 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-[11px] font-semibold text-[#b42c22]"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0f9a88]/40 bg-gradient-to-b from-[#24c2ac] to-[#109684] px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all hover:from-[#2cd0b9] hover:to-[#13a693] active:translate-y-[1px] sm:text-sm"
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

                  {activeTab === 'register' && (
                    <form onSubmit={handleRegisterSubmit} className="space-y-2" noValidate>
                      <button
                        type="button"
                        disabled={googleLoading}
                        onClick={() => void handleGoogleCloudSignIn()}
                        className="flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0284c7]/45 bg-gradient-to-b from-[#e0f2fe] to-[#bae6fd] px-3 py-1 text-xs font-extrabold text-[#0369a1] shadow-2xs transition-colors hover:from-[#bae6fd] hover:to-[#7dd3fc] disabled:cursor-wait disabled:opacity-65"
                      >
                        {googleLoading ? (
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                        ) : (
                          <Cloud className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          {lang === 'en'
                            ? 'Sign up with Google · Cross-Device Cloud'
                            : 'Entrar con Google · Progreso en la Nube'}
                        </span>
                      </button>

                      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                        <div>
                          <label
                            htmlFor="bakery-reg-name"
                            className="mb-0.5 block truncate text-[10px] font-bold text-[#6c3a1d]"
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
                            className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white px-2.5 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="bakery-reg-contact"
                            className="mb-0.5 block truncate text-[10px] font-bold text-[#6c3a1d]"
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
                            className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white px-2.5 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="bakery-reg-password"
                            className="mb-0.5 block truncate text-[10px] font-bold text-[#6c3a1d]"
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
                              className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white pl-2.5 pr-8 text-xs font-medium text-[#3a1f12] placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? t.hidePassword : t.showPassword}
                              className="absolute inset-y-0 right-1 flex cursor-pointer items-center px-1 text-[#8a5837] hover:text-[#3a1f12]"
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
                          <div className="mb-0.5 flex items-center justify-between gap-1">
                            <label
                              htmlFor="bakery-reg-referral"
                              className="block truncate text-[10px] font-bold text-[#6c3a1d]"
                            >
                              {t.referralCodeLabel}
                            </label>
                            {matchedInviter && (
                              <span className="shrink-0 truncate text-[9px] font-bold text-[#0f766e]">
                                ✓ {matchedInviter.displayName}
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
                            className="h-8 w-full rounded-lg border border-[#e4b36f] bg-white px-2.5 font-mono-tabular text-xs font-medium text-[#3a1f12] placeholder:font-sans placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#14a995] focus:ring-2 focus:ring-[#14a995]/20"
                          />
                        </div>
                      </div>

                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-start gap-1.5 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-[11px] font-semibold text-[#b42c22]"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="relative flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-[#fff0c2]/90 bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all hover:from-[#22d695] hover:to-[#0d9468] active:translate-y-[1px] sm:text-sm"
                      >
                        <UserPlus className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.submitRegister}</span>
                      </button>

                      <p className="text-center text-[10px] font-medium leading-tight text-[#7b4d2e]">
                        {t.registerNote}
                      </p>
                    </form>
                  )}

                  {activeTab === 'guest' && (
                    <div className="space-y-2 py-0.5 text-center">
                      <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-[#f2b857]/75 bg-[#fff1d4] text-[#d97706]">
                        <UserRound className="h-4 w-4" />
                      </div>

                      <div>
                        <h2 className="font-display text-sm font-bold text-[#4a1e0b] sm:text-base">
                          {t.guestHeading}
                        </h2>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#724426]">
                          {t.guestDescription}
                        </p>
                      </div>

                      {guestSaveSummary && (
                        <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 border-y border-[#e6be86]/55 py-1.5 text-[11px] font-semibold text-[#5b3319]">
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
                        className="group relative flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-[#fff0c2]/90 bg-gradient-to-b from-[#ffbe42] via-[#f47c37] to-[#e45952] px-5 py-1.5 text-sm font-bold text-white shadow-md transition-all hover:from-[#ffc95c] hover:to-[#ec675f] active:translate-y-[1px]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>{guestSaveSummary ? t.guestContinueBtn : t.guestPlayBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Ajustes y Rendimiento sincronizado */}
      {titleSettingsOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/68 p-2 sm:p-3"
          onClick={() => setTitleSettingsOpen(false)}
        >
          <div
            className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[640px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2 text-[#fff9ef]">
              <div className="min-w-0">
                <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef]">
                  {text.performance.titleSettingsModalTitle}
                </h2>
                <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                  {text.performance.titleSettingsSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTitleSettingsOpen(false)}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] shadow-xs transition-colors hover:bg-[#fffaf0]/25"
                aria-label={c.close}
              >
                <X className="h-3.5 w-3.5" />
                <span>{c.close}</span>
              </button>
            </div>

            <div className="bakery-scroll grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto p-2.5 sm:grid-cols-2">
              <PerformanceSettingsPanel
                settings={graphicsSettings}
                onChange={onGraphicsSettingsChange}
              />

              <div className="flex flex-col justify-between space-y-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#e5c290] pb-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#361c10]">
                    <Globe className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span>{text.langLabel}</span>
                  </span>
                  <LanguageToggle compact />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#361c10]">
                    {text.settings.generalAudio}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                      muted
                        ? 'border-[#ee5a4f]/45 bg-[#fff1f0] text-[#dc2626] hover:bg-[#ffe4e2]'
                        : 'border-[#16be7e]/45 bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]'
                    }`}
                  >
                    {muted ? (
                      <VolumeX className="h-3 w-3" />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                    <span>{muted ? text.settings.muted : text.settings.activated}</span>
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-[#e5c290] pt-1.5">
                  <div className="block">
                    <div className="mb-0.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex items-center gap-1 font-bold text-[#361c10]">
                        <Music className="h-3 w-3 text-[#7c3aed]" />
                        <span>{text.settings.musicVolume}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onToggleMusicMute}
                          className={`cursor-pointer rounded-md border px-1.5 py-0.25 text-[10px] font-bold transition-colors ${
                            musicMuted
                              ? 'border-[#ee5a4f]/45 bg-[#fff1f0] text-[#dc2626] hover:bg-[#ffe4e2]'
                              : 'border-[#7c3aed]/35 bg-[#f5f3ff] text-[#6d28d9] hover:bg-[#ede9fe]'
                          }`}
                          aria-label={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
                        >
                          {musicMuted ? c.musicOff : c.musicOn}
                        </button>
                        <span className="font-mono-tabular font-bold text-[#6d28d9]">
                          {musicVolume}%
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={musicVolume}
                      onChange={(e) => onMusicVolumeChange(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-[#0d9488]"
                      aria-label={text.settings.musicVolume}
                    />
                  </div>

                  <div className="block">
                    <div className="mb-0.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex items-center gap-1 font-bold text-[#361c10]">
                        <AudioWaveform className="h-3 w-3 text-[#ee5a4f]" />
                        <span>{text.settings.sfxVolume}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (onToggleSfxMute) {
                              onToggleSfxMute();
                            } else {
                              onSfxVolumeChange(sfxVolume > 0 ? 0 : 80);
                            }
                          }}
                          className={`cursor-pointer rounded-md border px-1.5 py-0.25 text-[10px] font-bold transition-colors ${
                            sfxVolume === 0
                              ? 'border-[#ee5a4f]/45 bg-[#fff1f0] text-[#dc2626] hover:bg-[#ffe4e2]'
                              : 'border-[#ee5a4f]/35 bg-[#fff5f2] text-[#c2410c] hover:bg-[#ffebe4]'
                          }`}
                          aria-label={
                            sfxVolume === 0
                              ? lang === 'en'
                                ? 'Unmute sound effects'
                                : 'Activar efectos de sonido'
                              : lang === 'en'
                                ? 'Mute sound effects'
                                : 'Silenciar efectos de sonido'
                          }
                        >
                          {sfxVolume === 0 ? c.musicOff : c.musicOn}
                        </button>
                        <span className="font-mono-tabular font-bold text-[#e04c42]">
                          {sfxVolume}%
                        </span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sfxVolume}
                      onChange={(e) => onSfxVolumeChange(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-[#ee5a4f]"
                      aria-label={text.settings.sfxVolume}
                    />
                  </div>
                </div>

                <div className="border-t border-[#e5c290] pt-1.5">
                  <PWAInstallButton variant="card" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <HudBackupSettingsBlock
                  hudScale={hudScale}
                  isCustomHudScale={isCustomHudScale}
                  onHudScaleChange={onHudScaleChange}
                  onResetHudScale={onResetHudScale}
                  accessibilitySettings={accessibilitySettings}
                  onAccessibilitySettingsChange={onAccessibilitySettingsChange}
                  onExportBackupCode={onExportBackupCode}
                  onImportBackupCode={onImportBackupCode}
                  onManualCloudSync={onManualCloudSync}
                  compact
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setTitleSettingsOpen(false);
                  setPrivacyOpen(true);
                }}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfb580] bg-[#fffcf5] px-2.5 py-1.5 text-[11px] font-bold text-[#6b4228] hover:bg-[#ffeed2]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
                <span>{lang === 'en' ? 'Privacy / Info' : 'Privacidad / Info'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTitleSettingsOpen(false)}
                className="cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65]"
              >
                {c.continue}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Política de Privacidad e Información (Firestore, AdSense y Play Store) */}
      <PrivacyAboutModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onOpenFullPage={onOpenFullPrivacyPage}
      />
    </div>
  );
};

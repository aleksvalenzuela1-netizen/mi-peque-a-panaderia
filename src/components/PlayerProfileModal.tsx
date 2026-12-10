/**
 * @file PlayerProfileModal.tsx
 * @description Ventana modal de perfil de jugador al tocar cualquier foto/avatar:
 * muestra avatar ampliado (con subida de foto y selector de avatar artesanal si es tu propio perfil),
 * nombre de panadería y #0000, rango actual, LP, ELO, récord V/D y logros desbloqueados y en progreso.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Clock,
  Crown,
  Flame,
  Frame,
  Globe,
  History,
  Loader2,
  Lock,
  ShieldCheck,
  Shirt,
  Sparkles,
  Swords,
  Target,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import { loadLocalPremiumInventory } from '../services/paymentService';
import {
  DuelHistoryEntry,
  duelHistoryService,
  loadLocalDuelHistory,
} from '../services/duelHistoryService';
import {
  BakeryTitleId,
  DEFAULT_EQUIPPED_TITLE,
  evaluatePlayerTitles,
  formatBakeryTitleLabel,
  getBakeryTitleMeta,
  isValidBakeryTitleId,
} from '../services/duelMissionsAndTitlesService';
import {
  AVATAR_PRESETS_META,
  BakeryAvatarPreset,
  compressAvatarFileToDataUrl,
  computePlayerAchievements,
  deriveDefaultAvatarPreset,
  PlayerAchievementItem,
  PlayerAvatarConfig,
  PlayerProfileViewData,
  VALID_AVATAR_PRESETS,
} from '../services/playerProfileService';
import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  evaluatePlayerFrames,
  isValidAvatarFrameId,
} from '../services/seasonRewardsService';
import { hasUnlockedWeekendCupFrameLocal } from '../services/weekendCupEventService';
import {
  ChefOutfitId,
  DEFAULT_CHEF_OUTFIT,
  getChefOutfitConfig,
} from '../services/chefStyleService';
import { BakeryAvatar, BakeryAvatarArtwork } from './BakeryAvatar';
import { RankProgressStrip } from './RankBadge';

interface PlayerProfileModalProps {
  profile: PlayerProfileViewData;
  isSelf: boolean;
  accountId?: string | null;
  isAlreadyFriend?: boolean;
  ownEquippedOutfit?: ChefOutfitId;
  onOpenAppearanceStyle?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onSaveOwnAvatar?: (next: PlayerAvatarConfig) => Promise<boolean>;
  onSaveOwnTitle?: (titleId: BakeryTitleId) => Promise<boolean>;
  onSaveOwnFrame?: (frameId: BakeryAvatarFrameId) => Promise<boolean>;
  onInviteToDuel?: () => void;
  onRematchRival?: (entry: DuelHistoryEntry) => void;
  onAddFriend?: () => Promise<void>;
  onClose: () => void;
}

const AchievementIcon: React.FC<{ icon: PlayerAchievementItem['icon']; unlocked: boolean }> = ({
  icon,
  unlocked,
}) => {
  const cls = `h-4 w-4 ${unlocked ? 'text-[#b45309]' : 'text-[#9a7b60]'}`;
  switch (icon) {
    case 'swords':
      return <Swords className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'trending':
      return <TrendingUp className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    default:
      return <Award className={cls} />;
  }
};

function formatMatchDateLabel(ms: number, isEn: boolean): string {
  if (!Number.isFinite(ms) || ms <= 0) return isEn ? 'Recent' : 'Reciente';
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return isEn ? 'Recent' : 'Reciente';
  }
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  profile,
  isSelf,
  accountId,
  isAlreadyFriend = false,
  ownEquippedOutfit = DEFAULT_CHEF_OUTFIT,
  onOpenAppearanceStyle,
  onOpenPrivacyPolicy,
  onSaveOwnAvatar,
  onSaveOwnTitle,
  onSaveOwnFrame,
  onInviteToDuel,
  onRematchRival,
  onAddFriend,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'overview' | 'history'>('overview');
  const [avatarUrl, setAvatarUrl] = useState<string>(profile.avatarUrl ?? '');
  const [avatarPreset, setAvatarPreset] = useState<BakeryAvatarPreset>(
    profile.avatarPreset ?? deriveDefaultAvatarPreset(profile.bakeryName),
  );
  const [equippedTitle, setEquippedTitle] = useState<BakeryTitleId>(() =>
    isValidBakeryTitleId(profile.equippedTitle)
      ? profile.equippedTitle
      : DEFAULT_EQUIPPED_TITLE,
  );
  const [equippedFrame, setEquippedFrame] = useState<BakeryAvatarFrameId>(() =>
    isValidAvatarFrameId(profile.equippedFrame)
      ? profile.equippedFrame
      : DEFAULT_EQUIPPED_FRAME,
  );
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [titleFeedback, setTitleFeedback] = useState<string | null>(null);
  const [isSavingFrame, setIsSavingFrame] = useState(false);
  const [frameFeedback, setFrameFeedback] = useState<string | null>(null);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{
    tone: 'ok' | 'err';
    msg: string;
  } | null>(null);
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [addedFriendNow, setAddedFriendNow] = useState(false);

  const [historyEntries, setHistoryEntries] = useState<DuelHistoryEntry[]>(() =>
    isSelf ? loadLocalDuelHistory(accountId ?? profile.uid) : [],
  );
  const [loadingHistory, setLoadingHistory] = useState<boolean>(true);

  useEffect(() => {
    if (isValidAvatarFrameId(profile.equippedFrame)) {
      setEquippedFrame(profile.equippedFrame);
    }
  }, [profile.equippedFrame]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    void duelHistoryService
      .loadPlayerMatchHistory(profile.uid, {
        isSelf,
        accountId: accountId ?? null,
      })
      .then((entries) => {
        if (!active) return;
        setHistoryEntries(entries);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [profile.uid, isSelf, accountId]);

  const achievements = useMemo(() => computePlayerAchievements(profile), [profile]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const evaluatedTitles = useMemo(() => evaluatePlayerTitles(profile), [profile]);
  const evaluatedFrames = useMemo(() => {
    const unlockedEventFrames: string[] = [];
    if (isSelf && hasUnlockedWeekendCupFrameLocal(accountId ?? null)) {
      unlockedEventFrames.push('event_copa_horno_dorado');
    } else if (profile.equippedFrame === 'event_copa_horno_dorado') {
      unlockedEventFrames.push('event_copa_horno_dorado');
    }
    if (isSelf) {
      const prem = loadLocalPremiumInventory(accountId ?? null);
      if (prem.ownedItemIds.includes('vip_frame_solar_gold')) {
        unlockedEventFrames.push('vip_solar_gold');
      }
      if (prem.ownedItemIds.includes('vip_frame_imperial_aurora')) {
        unlockedEventFrames.push('vip_imperial_aurora');
      }
    }
    if (
      profile.equippedFrame === 'vip_solar_gold' ||
      profile.equippedFrame === 'vip_imperial_aurora'
    ) {
      unlockedEventFrames.push(profile.equippedFrame);
    }
    return evaluatePlayerFrames(profile.rankTier, profile.peakRankTier, unlockedEventFrames);
  }, [profile.rankTier, profile.peakRankTier, profile.equippedFrame, isSelf, accountId]);
  const activeTitleMeta = getBakeryTitleMeta(equippedTitle);

  const totalMatches = profile.wins + profile.losses;
  const winRate =
    totalMatches > 0 ? Math.round((profile.wins / totalMatches) * 100) : 0;

  const cityCfg = getWorldCityByCode(profile.cityCode);
  const cityLabel = cityCfg
    ? isEn
      ? cityCfg.cityEn
      : cityCfg.cityEs
    : profile.cityCode.toUpperCase();

  const persistAvatar = async (next: PlayerAvatarConfig) => {
    setAvatarUrl(next.avatarUrl);
    setAvatarPreset(next.avatarPreset);
    if (!onSaveOwnAvatar) return;
    setIsSavingAvatar(true);
    setAvatarFeedback(null);
    try {
      const ok = await onSaveOwnAvatar(next);
      setAvatarFeedback(
        ok
          ? {
              tone: 'ok',
              msg: isEn ? 'Profile photo saved ✓' : 'Foto de perfil guardada ✓',
            }
          : {
              tone: 'err',
              msg: isEn ? 'Saved locally (offline)' : 'Guardada localmente',
            },
      );
    } catch {
      setAvatarFeedback({
        tone: 'err',
        msg: isEn ? 'Could not save photo right now' : 'No se pudo guardar la foto ahora',
      });
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    soundEngine.playUiTap();
    setIsSavingAvatar(true);
    setAvatarFeedback(null);
    try {
      const compressed = await compressAvatarFileToDataUrl(file);
      await persistAvatar({ avatarUrl: compressed, avatarPreset });
      soundEngine.playUiStart();
    } catch {
      setAvatarFeedback({
        tone: 'err',
        msg: isEn
          ? 'Please select a valid JPG, PNG or WebP image.'
          : 'Elige una imagen JPG, PNG o WebP válida.',
      });
      setIsSavingAvatar(false);
    }
  };

  const handleSelectPreset = async (preset: BakeryAvatarPreset) => {
    soundEngine.playUiTap();
    await persistAvatar({ avatarUrl: '', avatarPreset: preset });
  };

  const handleRemovePhoto = async () => {
    soundEngine.playUiTap();
    await persistAvatar({ avatarUrl: '', avatarPreset });
  };

  const handleEquipTitle = async (titleId: BakeryTitleId) => {
    if (!isSelf || isSavingTitle || titleId === equippedTitle) return;
    soundEngine.playUiStart();
    setEquippedTitle(titleId);
    setTitleFeedback(null);
    if (!onSaveOwnTitle) {
      setTitleFeedback(isEn ? 'Title equipped ✓' : 'Título equipado ✓');
      return;
    }
    setIsSavingTitle(true);
    try {
      const ok = await onSaveOwnTitle(titleId);
      setTitleFeedback(
        ok
          ? isEn
            ? 'Title equipped & synced ✓'
            : 'Título equipado y guardado ✓'
          : isEn
            ? 'Title equipped locally'
            : 'Título equipado localmente',
      );
    } finally {
      setIsSavingTitle(false);
    }
  };

  const handleEquipFrame = async (frameId: BakeryAvatarFrameId) => {
    if (!isSelf || isSavingFrame || frameId === equippedFrame) return;
    soundEngine.playUiStart();
    setEquippedFrame(frameId);
    setFrameFeedback(null);
    if (!onSaveOwnFrame) {
      setFrameFeedback(isEn ? 'Frame equipped ✓' : 'Marco equipado ✓');
      return;
    }
    setIsSavingFrame(true);
    try {
      const ok = await onSaveOwnFrame(frameId);
      setFrameFeedback(
        ok
          ? isEn
            ? 'Frame equipped & synced ✓'
            : 'Marco equipado y guardado ✓'
          : isEn
            ? 'Frame equipped locally'
            : 'Marco equipado localmente',
      );
    } finally {
      setIsSavingFrame(false);
    }
  };

  const handleAddFriendClick = async () => {
    if (!onAddFriend || isAddingFriend || isAlreadyFriend || addedFriendNow) return;
    setIsAddingFriend(true);
    soundEngine.playUiTap();
    try {
      await onAddFriend();
      setAddedFriendNow(true);
    } finally {
      setIsAddingFriend(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-[#1a0903]/80 px-3 py-4 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-profile-modal-title"
          onClick={(e) => e.stopPropagation()}
          className="my-auto flex max-h-[min(90dvh,760px)] w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#fffcf5] text-[#361c10] shadow-[0_24px_60px_rgba(0,0,0,0.62)]"
        >
          {/* Cabecera compacta */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#4b1e0c] via-[#6b2e13] to-[#4b1e0c] px-4 py-3 text-[#fff8ea]">
            <div className="min-w-0">
              <h2
                id="player-profile-modal-title"
                className="font-display truncate text-base font-bold leading-snug"
              >
                {isSelf
                  ? isEn
                    ? 'Your Baker Profile'
                    : 'Tu Perfil de Panadero'
                  : isEn
                    ? 'Competitor Profile'
                    : 'Perfil del Competidor'}
              </h2>
              <p className="truncate text-[11px] font-semibold text-[#ffd54f]">
                {profile.fullTag}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fff8ea]/15 px-2.5 py-1 text-xs font-bold text-[#fff8ea] transition-colors hover:bg-[#fff8ea]/25"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isEn ? 'Close' : 'Cerrar'}</span>
            </button>
          </div>

          {/* Pestañas: Resumen y Logros / Historial de Duelos */}
          <div className="flex shrink-0 border-b border-[#ead0a8] bg-[#fdf5e6] px-3 pt-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setActiveTab('overview');
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-t-xl border-b-2 px-3 py-2 text-xs font-extrabold transition-colors ${
                activeTab === 'overview'
                  ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                  : 'border-transparent text-[#855434] hover:text-[#4a200d]'
              }`}
            >
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Overview & Badges' : 'Resumen y Logros'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setActiveTab('history');
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-t-xl border-b-2 px-3 py-2 text-xs font-extrabold transition-colors ${
                activeTab === 'history'
                  ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                  : 'border-transparent text-[#855434] hover:text-[#4a200d]'
              }`}
            >
              <History className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Match History' : 'Historial de Duelos'}</span>
              {historyEntries.length > 0 && (
                <span className="font-mono-tabular inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#f3dec0] px-1.5 py-0.2 text-[10px] font-black text-[#5a2e16]">
                  {historyEntries.length}
                </span>
              )}
            </button>
          </div>

          {/* Cuerpo con scroll interno seguro */}
          <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
            {activeTab === 'overview' ? (
              <>
                {/* Identidad y avatar ampliado */}
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                  <div className="relative flex flex-col items-center gap-1.5">
                    <BakeryAvatar
                      bakeryName={profile.bakeryName}
                      avatarUrl={avatarUrl}
                      avatarPreset={avatarPreset}
                      frameId={equippedFrame}
                      size="xl"
                      showPresenceDot={profile.presenceStatus}
                    />
                    {isSelf && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleFileSelected(e)}
                          className="hidden"
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isSavingAvatar}
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#d97706] to-[#b45309] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-2xs transition-all hover:brightness-105 disabled:opacity-60"
                          >
                            {isSavingAvatar ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Camera className="h-3 w-3" />
                            )}
                            <span>{isEn ? 'Upload Photo' : 'Cambiar foto'}</span>
                          </button>
                          {avatarUrl && (
                            <button
                              type="button"
                              disabled={isSavingAvatar}
                              onClick={() => void handleRemovePhoto()}
                              className="inline-flex min-h-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#e05b4f]/45 bg-[#fff5f5] px-2 py-1 text-[#b42c22] hover:bg-[#ffe4e1]"
                              title={isEn ? 'Remove photo' : 'Quitar foto'}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <div className="flex flex-wrap items-baseline justify-center gap-1.5 sm:justify-start">
                      <h3 className="font-display text-xl font-bold leading-tight text-[#361c10]">
                        {profile.bakeryName}
                      </h3>
                      <span className="font-mono-tabular text-sm font-black text-[#b45309]">
                        #{profile.tagCode}
                      </span>
                    </div>

                    {/* Título competitivo equipado debajo del nombre */}
                    <p
                      className={`mt-0.5 text-xs font-extrabold ${activeTitleMeta.accentLight}`}
                    >
                      «{formatBakeryTitleLabel(equippedTitle, lang)}»
                    </p>

                    <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#7a4b2a] sm:justify-start">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-[#b45309]" />
                        {cityLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {isEn ? `Level ${profile.level}` : `Nivel ${profile.level}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular font-bold text-[#047857]">
                        {winRate}% {isEn ? 'Win Rate' : 'Victorias'}
                      </span>
                    </div>

                    {/* Selector rápido de avatares artesanales si es tu propio perfil */}
                    {isSelf && (
                      <div className="mt-2.5">
                        <span className="block text-[10.5px] font-bold text-[#7a4b2a]">
                          {isEn ? 'Or choose a bakery avatar:' : 'O elige un avatar artesanal:'}
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                          {VALID_AVATAR_PRESETS.map((presetId) => {
                            const selected = !avatarUrl && avatarPreset === presetId;
                            const meta = AVATAR_PRESETS_META[presetId];
                            return (
                              <button
                                key={presetId}
                                type="button"
                                disabled={isSavingAvatar}
                                onClick={() => void handleSelectPreset(presetId)}
                                title={isEn ? meta.labelEn : meta.labelEs}
                                className={`h-8 w-8 cursor-pointer overflow-hidden rounded-lg border-2 transition-transform hover:scale-105 ${
                                  selected
                                    ? 'border-[#0d9488] ring-2 ring-[#0d9488]/30'
                                    : 'border-[#e5c290] opacity-85 hover:opacity-100'
                                }`}
                              >
                                <BakeryAvatarArtwork preset={presetId} />
                              </button>
                            );
                          })}
                        </div>
                        {avatarFeedback && (
                          <p
                            className={`mt-1 text-[11px] font-extrabold ${
                              avatarFeedback.tone === 'ok'
                                ? 'text-[#047857]'
                                : 'text-[#b45309]'
                            }`}
                          >
                            {avatarFeedback.msg}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tarjeta de Rango, División, LP, ELO y Récord V/D */}
                <div className="rounded-xl border border-[#f2b857]/75 bg-gradient-to-r from-[#361508] via-[#4a1e0c] to-[#361508] p-3 text-[#fff8ea] shadow-xs">
                  <RankProgressStrip
                    tier={profile.rankTier}
                    division={profile.rankDivision}
                    lp={profile.lp}
                    eloRating={profile.eloRating}
                    wins={profile.wins}
                    losses={profile.losses}
                    lang={lang}
                    darkSurface
                  />
                  <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#f4ba54]/25 pt-2 text-center">
                    <div>
                      <span className="block text-[10px] font-semibold text-[#e6c8a0]">
                        {isEn ? 'Exact ELO' : 'ELO Exacto'}
                      </span>
                      <span className="font-mono-tabular text-sm font-black text-[#ffd54f]">
                        {profile.eloRating}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold text-[#e6c8a0]">
                        {isEn ? 'Record' : 'Récord'}
                      </span>
                      <span className="font-mono-tabular text-sm font-black text-[#fff8ea]">
                        {profile.wins}
                        {isEn ? 'W' : 'V'} / {profile.losses}
                        {isEn ? 'L' : 'D'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold text-[#e6c8a0]">
                        {isEn ? 'Achievements' : 'Logros'}
                      </span>
                      <span className="font-mono-tabular text-sm font-black text-[#6ee7b7]">
                        {unlockedCount}/{achievements.length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Acceso directo a Apariencia y Estilo del Chef 3D y Fachada (solo en tu propio perfil) */}
                {isSelf && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#e6be86] bg-gradient-to-r from-[#fff8ea] to-[#fef1d8] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg border border-black/15 bg-[#2d1308] p-1">
                        <span
                          className="h-2.5 w-4 rounded-t-full"
                          style={{
                            backgroundColor: getChefOutfitConfig(ownEquippedOutfit).swatchHat,
                          }}
                        />
                        <span
                          className="mt-0.5 h-3.5 w-5 rounded-t-sm"
                          style={{
                            backgroundColor: getChefOutfitConfig(ownEquippedOutfit).swatchApron,
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#92400e]">
                          {isEn ? '3D Chef Outfit & Facade' : 'Atuendo 3D del Chef y Fachada'}
                        </span>
                        <span className="block truncate text-xs font-extrabold text-[#361c10]">
                          {isEn
                            ? getChefOutfitConfig(ownEquippedOutfit).nameEn
                            : getChefOutfitConfig(ownEquippedOutfit).nameEs}
                        </span>
                      </div>
                    </div>
                    {onOpenAppearanceStyle && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAppearanceStyle();
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-colors hover:brightness-105"
                      >
                        <Shirt className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Appearance & Style' : 'Apariencia y Estilo'}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Marcos de Foto de Temporada 1 (solo en tu propio perfil) */}
                {isSelf && (
                  <div>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
                      <h4 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#361c10]">
                        <Frame className="h-3.5 w-3.5 text-[#d97706]" />
                        <span>
                          {isEn ? 'Season 1 Photo Frames' : 'Marcos de Foto · Temporada 1'}
                        </span>
                      </h4>
                      {frameFeedback ? (
                        <span className="text-[11px] font-extrabold text-[#047857]">
                          {frameFeedback}
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-semibold text-[#7a4b2a]">
                          {isEn ? 'Shown in Lobby & Ranking' : 'Visible en Sala y Ranking'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {evaluatedFrames.map((item) => {
                        const isEquipped = equippedFrame === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!item.unlocked || isSavingFrame}
                            onClick={() => void handleEquipFrame(item.id)}
                            className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                              isEquipped
                                ? 'border-[#0d9488] bg-[#f0fdfa] ring-1 ring-[#0d9488]/35'
                                : item.unlocked
                                  ? 'cursor-pointer border-[#e5c290] bg-white hover:border-[#d97706] hover:bg-[#fffaf0]'
                                  : 'cursor-not-allowed border-[#ead8bd] bg-[#faf4ea]/70 opacity-70'
                            }`}
                          >
                            <BakeryAvatar
                              bakeryName={profile.bakeryName}
                              avatarUrl={avatarUrl}
                              avatarPreset={avatarPreset}
                              frameId={item.id}
                              size="xs"
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-[11px] font-extrabold text-[#361c10]">
                                {isEn ? item.nameEn : item.nameEs}
                              </span>
                              <span className="block truncate text-[9.5px] font-semibold text-[#7a4b2a]">
                                {isEquipped
                                  ? isEn
                                    ? 'Active ✓'
                                    : 'Activo ✓'
                                  : item.unlocked
                                    ? isEn
                                      ? 'Equip'
                                      : 'Equipar'
                                    : isEn
                                      ? item.unlockHintEn
                                      : item.unlockHintEs}
                              </span>
                            </div>
                            {!item.unlocked && (
                              <Lock className="h-3 w-3 shrink-0 text-[#9a7b60]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selector de Títulos Competitivos Equipables (solo en tu propio perfil) */}
                {isSelf && (
                  <div>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
                      <h4 className="font-display flex items-center gap-1.5 text-sm font-bold text-[#361c10]">
                        <Sparkles className="h-3.5 w-3.5 text-[#d97706]" />
                        <span>{isEn ? 'Equippable Titles' : 'Títulos Equipables'}</span>
                      </h4>
                      {titleFeedback ? (
                        <span className="text-[11px] font-extrabold text-[#047857]">
                          {titleFeedback}
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-semibold text-[#7a4b2a]">
                          {isEn
                            ? 'Shown in Lobby & Leaderboard'
                            : 'Visible en Sala y Ranking'}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {evaluatedTitles.map((item) => {
                        const isEquipped = equippedTitle === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={!item.unlocked || isSavingTitle}
                            onClick={() => void handleEquipTitle(item.id)}
                            className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-all ${
                              isEquipped
                                ? 'border-[#0d9488] bg-[#f0fdfa] ring-1 ring-[#0d9488]/35'
                                : item.unlocked
                                  ? 'cursor-pointer border-[#e5c290] bg-white hover:border-[#d97706] hover:bg-[#fffaf0]'
                                  : 'cursor-not-allowed border-[#ead8bd] bg-[#faf4ea]/70 opacity-70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <span
                                className={`block truncate text-xs font-extrabold ${
                                  item.unlocked ? item.accentLight : 'text-[#8c6b50]'
                                }`}
                              >
                                «{isEn ? item.labelEn : item.labelEs}»
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-snug text-[#7a4b2a]">
                                {isEn ? item.unlockHintEn : item.unlockHintEs}
                              </span>
                            </div>
                            <span className="mt-0.5 shrink-0">
                              {isEquipped ? (
                                <span className="inline-flex items-center gap-0.5 rounded bg-[#0d9488] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                                  <Check className="h-2.5 w-2.5" />
                                  {isEn ? 'Equipped' : 'Activo'}
                                </span>
                              ) : item.unlocked ? (
                                <span className="text-[10px] font-extrabold text-[#b45309]">
                                  {isEn ? 'Equip' : 'Equipar'}
                                </span>
                              ) : (
                                <Lock className="h-3.5 w-3.5 text-[#9a7b60]" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sección de Logros desbloqueados y en progreso */}
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <h4 className="font-display text-sm font-bold text-[#361c10]">
                      {isEn ? 'Competitive Achievements' : 'Logros Competitivos'}
                    </h4>
                    <span className="font-mono-tabular text-xs font-bold text-[#7a4b2a]">
                      {unlockedCount} / {achievements.length}{' '}
                      {isEn ? 'unlocked' : 'desbloqueados'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {achievements.map((ach) => {
                      const pct = Math.min(
                        100,
                        Math.round((ach.current / Math.max(1, ach.target)) * 100),
                      );
                      return (
                        <div
                          key={ach.id}
                          className={`flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 ${
                            ach.unlocked
                              ? 'border-[#d99b43]/80 bg-[#fff9eb]'
                              : 'border-[#ead8bd] bg-[#faf4ea]/70 opacity-85'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                                ach.unlocked
                                  ? 'border-[#f59e0b]/60 bg-[#fef3c7]'
                                  : 'border-[#dfd0ba] bg-[#f3eadc]'
                              }`}
                            >
                              <AchievementIcon icon={ach.icon} unlocked={ach.unlocked} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-xs font-extrabold text-[#361c10]">
                                  {isEn ? ach.titleEn : ach.titleEs}
                                </span>
                                {ach.unlocked ? (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                                ) : (
                                  <Lock className="h-3 w-3 shrink-0 text-[#9a7b60]" />
                                )}
                              </div>
                              <p className="mt-0.5 text-[10.5px] leading-snug text-[#6e462a]">
                                {isEn ? ach.descEn : ach.descEs}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ead8bd]">
                              <div
                                className={`h-full rounded-full ${
                                  ach.unlocked ? 'bg-[#10b981]' : 'bg-[#d97706]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono-tabular shrink-0 text-[10px] font-bold text-[#7a4b2a]">
                              {ach.current}/{ach.target}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* Pestaña Historial de Duelos (Match History estilo LoL) */
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#e5c290] bg-[#fff7e7] px-3 py-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#361c10]">
                      {isEn ? 'Recent Ranked Duels' : 'Últimos Duelos Competitivos'}
                    </h4>
                    <p className="text-[10.5px] font-semibold text-[#7a4b2a]">
                      {isEn
                        ? '10-minigame score, accuracy, LP delta & 1-click rematch'
                        : 'Marcador de 10 minijuegos, precisión promedio, LP y revancha directa'}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs font-black text-[#6b3410]">
                    {profile.wins}
                    {isEn ? 'W' : 'V'} · {profile.losses}
                    {isEn ? 'L' : 'D'} ({winRate}%)
                  </span>
                </div>

                {loadingHistory && historyEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#ead0a8] bg-[#fffaf0] py-8 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-[#d97706]" />
                    <p className="text-xs font-bold text-[#5c2c10]">
                      {isEn ? 'Loading match history...' : 'Cargando historial de duelos...'}
                    </p>
                  </div>
                ) : historyEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#dfb580] bg-[#fffaf0] px-4 py-8 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
                      <History className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-extrabold text-[#4a200d]">
                      {isEn ? 'No duels recorded yet' : 'Aún no hay duelos registrados'}
                    </p>
                    <p className="max-w-[340px] text-xs text-[#7a4b2a]">
                      {isEn
                        ? 'Finish a 10-minigame Ranked Duel to see your full victory & defeat log here.'
                        : 'Completa una partida de duelo de 10 minijuegos para ver aquí tu registro de victorias, precisión y LP.'}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {historyEntries.map((entry) => {
                      const isWin = entry.outcome === 'win';
                      const lpLabel =
                        entry.lpDelta > 0
                          ? `+${entry.lpDelta} LP`
                          : entry.lpDelta < 0
                            ? `${entry.lpDelta} LP`
                            : '0 LP';

                      return (
                        <div
                          key={entry.matchId}
                          className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 shadow-2xs sm:flex-nowrap ${
                            isWin
                              ? 'border-[#10b981]/55 bg-[#ecfdf5]/90'
                              : 'border-[#ef4444]/50 bg-[#fef2f2]/90'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <BakeryAvatar
                              bakeryName={entry.rivalBakeryName}
                              avatarUrl={entry.rivalAvatarUrl}
                              avatarPreset={entry.rivalAvatarPreset}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-black tracking-wider uppercase ${
                                    isWin
                                      ? 'bg-[#059669] text-white'
                                      : 'bg-[#dc2626] text-white'
                                  }`}
                                >
                                  {isWin
                                    ? isEn
                                      ? 'VICTORY'
                                      : 'VICTORIA'
                                    : isEn
                                      ? 'DEFEAT'
                                      : 'DERROTA'}
                                </span>
                                <span className="truncate text-xs font-extrabold text-[#361c10]">
                                  vs {entry.rivalBakeryName}
                                </span>
                                <span className="font-mono-tabular text-[11px] font-black text-[#b45309]">
                                  #{entry.rivalTagCode}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#5c361c]">
                                <span className="font-mono-tabular font-black text-[#361c10]">
                                  {entry.playerScore.toLocaleString()}–
                                  {entry.rivalScore.toLocaleString()} pts
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {entry.minigamesWon}/{entry.minigamesTotal}{' '}
                                  {isEn ? 'rounds' : 'rondas'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {entry.accuracyPct}% {isEn ? 'acc.' : 'prec.'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={`font-mono-tabular font-black ${
                                    entry.lpDelta >= 0 ? 'text-[#047857]' : 'text-[#b91c1c]'
                                  }`}
                                >
                                  {lpLabel}
                                </span>
                              </div>

                              <div className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-[#7a4b2a]">
                                <Clock className="h-3 w-3 shrink-0 opacity-75" />
                                <span>{formatMatchDateLabel(entry.playedAtMs, isEn)}</span>
                              </div>
                            </div>
                          </div>

                          {entry.rivalIsRealPlayer && onRematchRival && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playUiStart();
                                onClose();
                                onRematchRival(entry);
                              }}
                              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-1.5 text-[11px] font-black text-[#2a1106] shadow-2xs transition-all hover:brightness-105"
                            >
                              <Swords className="h-3.5 w-3.5" />
                              <span>
                                {isSelf
                                  ? isEn
                                    ? 'Rematch'
                                    : 'Revancha'
                                  : isEn
                                    ? 'Challenge'
                                    : 'Retar'}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Acciones rápidas al ver el perfil de otro jugador */}
          {!isSelf && (onInviteToDuel || onAddFriend) && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#ead0a8] bg-[#fdf5e6] px-4 py-2.5">
              {onAddFriend &&
                (isAlreadyFriend || addedFriendNow ? (
                  <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#10b981]/50 bg-[#ecfdf5] px-3 py-1.5 text-xs font-extrabold text-[#047857]">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Friends ✓' : 'Amigos ✓'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isAddingFriend}
                    onClick={() => void handleAddFriendClick()}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#10b981]/60 bg-[#ecfdf5] px-3 py-1.5 text-xs font-extrabold text-[#047857] transition-colors hover:bg-[#d1fae5] disabled:opacity-60"
                  >
                    {isAddingFriend ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <span>{isEn ? 'Add Friend' : 'Agregar amigo'}</span>
                  </button>
                ))}
              {onInviteToDuel && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiStart();
                    onClose();
                    onInviteToDuel();
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-1.5 text-xs font-black text-[#2a1106] shadow-2xs transition-all hover:brightness-105"
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Challenge to Duel' : 'Retar a duelo'}</span>
                </button>
              )}
            </div>
          )}
          {/* Enlace discreto de Política de Privacidad en el propio perfil */}
          {isSelf && onOpenPrivacyPolicy && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#ead0a8] bg-[#fdf5e6] px-4 py-2">
              <span className="text-[10.5px] font-semibold text-[#7a4b2a]">
                {isEn ? 'Profile synced with Firestore' : 'Perfil sincronizado en Firestore'}
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  onClose();
                  onOpenPrivacyPolicy();
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d6b384] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5a3219] transition-colors hover:bg-[#ffeed2]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
                <span>{isEn ? 'Privacy Policy' : 'Política de Privacidad'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

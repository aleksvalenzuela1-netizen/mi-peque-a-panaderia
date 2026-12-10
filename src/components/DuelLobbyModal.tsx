/**
 * @file DuelLobbyModal.tsx
 * @description Sala de espera competitiva estilo League of Legends con temática de horno artesanal
 * para duelos Chef-vs-Chef: layout blindado sin recortes en móvil/escritorio, avatares clicables
 * con modal de perfil (foto, ELO y logros), tira de ligas, selector de modo/reglas, confirmación
 * "Listo ✓", botón de 1 clic para agregar al rival y cuenta regresiva épica de 5 segundos.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Globe,
  Loader2,
  Shield,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import {
  bakeryDirectoryService,
  BakeryIdentityProfile,
} from '../services/bakeryDirectoryService';
import {
  BakeryTitleId,
  DEFAULT_EQUIPPED_TITLE,
  formatBakeryTitleLabel,
  getBakeryTitleMeta,
  isValidBakeryTitleId,
} from '../services/duelMissionsAndTitlesService';
import {
  clearActiveDuelRoomPointer,
  DUEL_HEARTBEAT_INTERVAL_MS,
  DUEL_MODES_CATALOG,
  DuelLobbyModeId,
  DuelRoomState,
  evaluateRoomDisconnectState,
  multiplayerDuelService,
  saveActiveDuelRoomPointer,
} from '../services/multiplayerDuelService';
import {
  PlayerAvatarConfig,
  PlayerProfileViewData,
} from '../services/playerProfileService';
import {
  BakeryRankTier,
  previewMatchLpStake,
  RANK_TIER_ORDER,
  RANK_TIERS_META,
} from '../services/rankedEloService';
import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  isValidAvatarFrameId,
} from '../services/seasonRewardsService';
import { ChefOutfitId, DEFAULT_CHEF_OUTFIT } from '../services/chefStyleService';
import { GraphicsQuality } from '../types/bakery';
import { ColiseumLobbyScene } from '../three/ColiseumLobbyScene';
import { runWithTapGuard } from '../utils/tapGuard';
import { BakeryAvatar } from './BakeryAvatar';
import { PlayerProfileModal } from './PlayerProfileModal';
import { RankCrestSvg, RankProgressStrip } from './RankBadge';

interface DuelLobbyModalProps {
  initialRoom: DuelRoomState;
  currentUid: string;
  accountId: string | null;
  ownAvatar?: PlayerAvatarConfig;
  ownEquippedTitle?: BakeryTitleId;
  ownEquippedFrame?: BakeryAvatarFrameId;
  ownEquippedOutfit?: ChefOutfitId;
  graphicsQuality?: GraphicsQuality;
  onOwnAvatarUpdated?: (next: PlayerAvatarConfig) => Promise<boolean>;
  onOwnTitleUpdated?: (titleId: BakeryTitleId) => Promise<boolean>;
  onOwnFrameUpdated?: (frameId: BakeryAvatarFrameId) => Promise<boolean>;
  existingFriendUids: Set<string>;
  onFriendAdded?: (friendUid: string) => void;
  onLaunchDuel: (room: DuelRoomState) => void;
  onCancel: () => void;
}

const COUNTDOWN_SECONDS = 5;

export const DuelLobbyModal: React.FC<DuelLobbyModalProps> = ({
  initialRoom,
  currentUid,
  accountId,
  ownAvatar,
  ownEquippedTitle,
  ownEquippedFrame,
  ownEquippedOutfit = DEFAULT_CHEF_OUTFIT,
  graphicsQuality = 'high',
  onOwnAvatarUpdated,
  onOwnTitleUpdated,
  onOwnFrameUpdated,
  existingFriendUids,
  onFriendAdded,
  onLaunchDuel,
  onCancel,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [room, setRoom] = useState<DuelRoomState>(initialRoom);
  const [localOwnTitle, setLocalOwnTitle] = useState<BakeryTitleId | undefined>(ownEquippedTitle);
  const [localOwnFrame, setLocalOwnFrame] = useState<BakeryAvatarFrameId | undefined>(
    ownEquippedFrame,
  );
  const [liveProfilesMap, setLiveProfilesMap] = useState<
    Record<string, BakeryIdentityProfile>
  >({});
  const [selectedProfileModal, setSelectedProfileModal] = useState<{
    profile: PlayerProfileViewData;
    isSelf: boolean;
  } | null>(null);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [isUpdatingReady, setIsUpdatingReady] = useState(false);
  const [isAddingRival, setIsAddingRival] = useState(false);
  const [rivalAddedNow, setRivalAddedNow] = useState(false);
  const [inlineToast, setInlineToast] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const [isOfflineSelf, setIsOfflineSelf] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const [rivalDisconnectNotice, setRivalDisconnectNotice] = useState<{
    disconnected: boolean;
    graceRemainingSec: number;
  }>({ disconnected: false, graceRemainingSec: 20 });

  const launchedRef = useRef(false);
  const lobbyTimeoutClosedRef = useRef(false);
  const lastBeepSecRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const isHost = room.hostUid === currentUid || !room.isLiveCloud;
  const selfRole: 'host' | 'guest' = isHost ? 'host' : 'guest';
  const selfReady = isHost ? room.hostReady : room.guestReady;
  const rivalReady = isHost ? room.guestReady : room.hostReady;
  const bothReady = room.hostReady && room.guestReady;

  const rivalUid = isHost ? room.guestUid : room.hostUid;
  const rivalBakeryName = isHost ? room.guestBakeryName : room.hostBakeryName;
  const rivalTagCode = isHost ? room.guestTagCode : room.hostTagCode;
  const rivalFullTag = isHost ? room.guestFullTag : room.hostFullTag;
  const rivalCityCode = isHost ? room.guestCityCode : room.hostCityCode;
  const rivalLevel = isHost ? room.guestLevel : room.hostLevel;
  const rivalRankTier = isHost ? room.guestRankTier : room.hostRankTier;
  const rivalRankDivision = isHost ? room.guestRankDivision : room.hostRankDivision;
  const rivalLp = isHost ? room.guestLp : room.hostLp;
  const rivalElo = isHost ? room.guestElo : room.hostElo;
  const rivalWins = isHost ? room.guestWins : room.hostWins;
  const rivalLosses = isHost ? room.guestLosses : room.hostLosses;

  const selfTier = isHost ? room.hostRankTier : room.guestRankTier;
  const selfElo = isHost ? room.hostElo : room.guestElo;
  const lpStake = useMemo(
    () => previewMatchLpStake(selfElo, rivalElo),
    [selfElo, rivalElo],
  );
  const activeMode = DUEL_MODES_CATALOG[room.modeId] ?? DUEL_MODES_CATALOG.artisan_combo;

  const isRivalFriend =
    rivalAddedNow ||
    existingFriendUids.has(rivalUid) ||
    existingFriendUids.has(rivalFullTag.toLowerCase());

  const showNotice = useCallback(
    (tone: 'success' | 'info' | 'error', text: string) => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      setInlineToast({ tone, text });
      toastTimerRef.current = window.setTimeout(() => {
        setInlineToast(null);
        toastTimerRef.current = null;
      }, 3200);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sincronización en vivo de avatares/perfiles públicos para mostrar fotos actualizadas en la sala
  useEffect(() => {
    const unsub = bakeryDirectoryService.subscribeToDirectoryProfiles((map) => {
      setLiveProfilesMap(map);
    });
    return () => unsub();
  }, []);

  // Suscripción en tiempo real (`onSnapshot`) a la sala en Firestore cuando es duelo en vivo
  useEffect(() => {
    if (!room.isLiveCloud) return;
    let cancelTimer: number | null = null;
    const unsub = multiplayerDuelService.subscribeToDuelRoom(room.roomId, (nextRoom) => {
      if (!nextRoom) return;
      setRoom(nextRoom);
      if (nextRoom.status === 'cancelled') {
        clearActiveDuelRoomPointer(accountId);
        void multiplayerDuelService.setPresenceStatus('online');
        showNotice(
          'info',
          isEn
            ? 'The duel lobby was closed by the other chef.'
            : 'El otro chef cerró la sala de duelo.',
        );
        if (cancelTimer !== null) window.clearTimeout(cancelTimer);
        cancelTimer = window.setTimeout(() => {
          cancelTimer = null;
          onCancel();
        }, 900);
      }
    });
    return () => {
      if (cancelTimer !== null) window.clearTimeout(cancelTimer);
      unsub();
    };
  }, [room.isLiveCloud, room.roomId, accountId, isEn, onCancel, showNotice]);

  // Persistencia del puntero de sala activa, latidos de presencia y detección de desconexión (20s de gracia)
  useEffect(() => {
    if (!room.isLiveCloud) return;
    const roomId = room.roomId;
    saveActiveDuelRoomPointer(accountId, roomId, selfRole);
    void multiplayerDuelService.sendRoomHeartbeat(roomId, selfRole);

    const heartbeatTimer = window.setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        void multiplayerDuelService.sendRoomHeartbeat(roomId, selfRole);
      }
    }, DUEL_HEARTBEAT_INTERVAL_MS);

    const handleOffline = () => {
      setIsOfflineSelf(true);
      void multiplayerDuelService.markParticipantDisconnected(roomId, selfRole);
    };
    const handleOnline = () => {
      setIsOfflineSelf(false);
      void multiplayerDuelService.sendRoomHeartbeat(roomId, selfRole);
      showNotice(
        'success',
        isEn ? 'Connection restored! Back in the duel lobby.' : '¡Conexión restaurada en la sala!',
      );
    };
    const handlePageHide = () => {
      if (!launchedRef.current) {
        void multiplayerDuelService.markParticipantDisconnected(roomId, selfRole);
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (!launchedRef.current) {
          void multiplayerDuelService.markParticipantDisconnected(roomId, selfRole);
        }
      } else if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        setIsOfflineSelf(false);
        void multiplayerDuelService.sendRoomHeartbeat(roomId, selfRole);
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(heartbeatTimer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [room.isLiveCloud, room.roomId, selfRole, accountId, isEn, showNotice]);

  // Monitor del margen de reconexión de 20s del rival mientras la sala está activa
  useEffect(() => {
    if (!room.isLiveCloud || room.status === 'invited' || room.status === 'cancelled') {
      setRivalDisconnectNotice({ disconnected: false, graceRemainingSec: 20 });
      return;
    }

    let timeoutCloseTimer: number | null = null;
    const checkGrace = () => {
      const evalState = evaluateRoomDisconnectState(room, currentUid, Date.now());
      setRivalDisconnectNotice({
        disconnected: evalState.rivalDisconnected,
        graceRemainingSec: evalState.rivalGraceRemainingSec,
      });

      if (evalState.rivalForfeitedByTimeout && !lobbyTimeoutClosedRef.current && !launchedRef.current) {
        lobbyTimeoutClosedRef.current = true;
        clearActiveDuelRoomPointer(accountId);
        void multiplayerDuelService.updateRoomStatus(room.roomId, 'cancelled');
        void multiplayerDuelService.setPresenceStatus('online');
        showNotice(
          'info',
          isEn
            ? 'Rival disconnected for over 20s. Lobby closed cleanly.'
            : 'El rival se desconectó más de 20s. Sala cerrada sin bloqueo.',
        );
        if (timeoutCloseTimer !== null) window.clearTimeout(timeoutCloseTimer);
        timeoutCloseTimer = window.setTimeout(() => {
          timeoutCloseTimer = null;
          onCancel();
        }, 1400);
      }
    };

    checkGrace();
    const timer = window.setInterval(checkGrace, 1000);
    return () => {
      window.clearInterval(timer);
      if (timeoutCloseTimer !== null) window.clearTimeout(timeoutCloseTimer);
    };
  }, [room, currentUid, accountId, isEn, onCancel, showNotice]);

  // Para duelos contra panaderías de la comunidad o en modo local, el rival confirma "Listo ✓" automáticamente
  useEffect(() => {
    if (room.isLiveCloud || room.guestReady) return;
    const delayMs = room.hostReady ? 850 : 2100;
    const timer = window.setTimeout(() => {
      setRoom((prev) => {
        if (prev.guestReady) return prev;
        const nextBothReady = prev.hostReady && true;
        return {
          ...prev,
          guestReady: true,
          status: nextBothReady ? 'countdown' : 'lobby',
          countdownStartedAt: nextBothReady ? Date.now() : 0,
        };
      });
      soundEngine.playUiTap();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [room.isLiveCloud, room.hostReady, room.guestReady]);

  // Cuenta regresiva épica de 5 segundos cuando ambos jugadores están en "Listo ✓"
  useEffect(() => {
    if (!bothReady) {
      setCountdownSec(null);
      lastBeepSecRef.current = null;
      return;
    }

    const startMs = room.countdownStartedAt > 0 ? room.countdownStartedAt : Date.now();
    const tick = () => {
      const elapsedSec = (Date.now() - startMs) / 1000;
      const remaining = Math.max(0, Math.ceil(COUNTDOWN_SECONDS - elapsedSec));
      setCountdownSec(remaining);

      if (remaining > 0 && lastBeepSecRef.current !== remaining) {
        lastBeepSecRef.current = remaining;
        soundEngine.playTimeWarningTick(remaining <= 2);
      }

      if (remaining <= 0 && !launchedRef.current) {
        launchedRef.current = true;
        soundEngine.playUiStart();
        if (room.isLiveCloud) {
          void multiplayerDuelService.updateRoomStatus(room.roomId, 'active');
        }
        onLaunchDuel({ ...room, status: 'active' });
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 120);
    return () => window.clearInterval(intervalId);
  }, [bothReady, room, onLaunchDuel]);

  const handleToggleReady = async () => {
    if (isUpdatingReady || launchedRef.current) return;
    const nextReady = !selfReady;
    soundEngine.playUiStart();
    setIsUpdatingReady(true);

    try {
      if (room.isLiveCloud) {
        await multiplayerDuelService.setParticipantReady(room, selfRole, nextReady);
      } else {
        setRoom((prev) => {
          const nextHostReady = isHost ? nextReady : prev.hostReady;
          const nextGuestReady = isHost ? prev.guestReady : nextReady;
          const nextBoth = nextHostReady && nextGuestReady;
          return {
            ...prev,
            hostReady: nextHostReady,
            guestReady: nextGuestReady,
            status: nextBoth ? 'countdown' : 'lobby',
            countdownStartedAt: nextBoth ? Date.now() : 0,
          };
        });
      }
    } finally {
      setIsUpdatingReady(false);
    }
  };

  const handleSelectMode = async (modeId: DuelLobbyModeId) => {
    if (!isHost || bothReady) return;
    const cfg = DUEL_MODES_CATALOG[modeId];
    soundEngine.playUiTap();
    setRoom((prev) => ({
      ...prev,
      modeId,
      durationSec: cfg.durationSec,
      hostReady: false,
      guestReady: prev.isLiveCloud ? false : prev.guestReady,
      status: 'lobby',
      countdownStartedAt: 0,
    }));
    if (room.isLiveCloud) {
      await multiplayerDuelService.updateRoomMode(room.roomId, modeId);
    }
  };

  const handleCancelLobby = () => {
    soundEngine.playUiTap();
    clearActiveDuelRoomPointer(accountId);
    if (room.isLiveCloud) {
      void multiplayerDuelService.updateRoomStatus(room.roomId, 'cancelled');
    }
    void multiplayerDuelService.setPresenceStatus('online', { force: true });
    onCancel();
  };

  const handleAddRivalAsFriend = async () => {
    if (isAddingRival || isRivalFriend) return;
    setIsAddingRival(true);
    soundEngine.playUiTap();

    const lowerName = rivalBakeryName.toLowerCase();
    const liveRival = liveProfilesMap[rivalUid];
    const profilePayload: BakeryIdentityProfile = {
      uid: rivalUid,
      bakeryName: rivalBakeryName,
      tagCode: rivalTagCode,
      fullTag: rivalFullTag,
      bakeryNameLower: lowerName,
      fullTagLower: `${lowerName}#${rivalTagCode}`,
      normalizedName: lowerName,
      normalizedFullTag: `${lowerName}#${rivalTagCode}`,
      cityCode: rivalCityCode,
      level: rivalLevel,
      visibility: 'public',
      rankTier: rivalRankTier,
      rankDivision: rivalRankDivision,
      lp: rivalLp,
      eloRating: rivalElo,
      wins: rivalWins,
      losses: rivalLosses,
      presenceStatus: liveRival?.presenceStatus ?? 'in_lobby',
      lastActiveAt: Date.now(),
      avatarUrl: liveRival?.avatarUrl || (isHost ? room.guestAvatarUrl : room.hostAvatarUrl),
      avatarPreset:
        liveRival?.avatarPreset || (isHost ? room.guestAvatarPreset : room.hostAvatarPreset),
      updatedAt: Date.now(),
    };

    try {
      const res = await bakeryDirectoryService.addFriend(accountId, profilePayload);
      if (res.status === 'added' || res.status === 'already_added') {
        soundEngine.playUiStart();
        setRivalAddedNow(true);
        onFriendAdded?.(rivalUid);
        showNotice(
          'success',
          res.status === 'added'
            ? isEn
              ? `${rivalFullTag} added to your friends!`
              : `¡${rivalFullTag} agregada a tus amigos!`
            : isEn
              ? 'Already in your friends list'
              : 'Ya está en tu lista de amigos',
        );
      } else {
        showNotice(
          'error',
          isEn ? 'Could not add friend right now.' : 'No se pudo agregar al amigo ahora.',
        );
      }
    } finally {
      setIsAddingRival(false);
    }
  };

  const formatCity = (code: string) => {
    const city = getWorldCityByCode(code);
    if (!city) return code.toUpperCase();
    return isEn ? city.cityEn : city.cityEs;
  };

  const buildProfileDataForSide = (side: 'host' | 'guest'): {
    data: PlayerProfileViewData;
    isSelf: boolean;
  } => {
    const isCardHost = side === 'host';
    const isSelfCard = (isHost && isCardHost) || (!isHost && !isCardHost);
    const uid = isCardHost ? room.hostUid : room.guestUid;
    const live = liveProfilesMap[uid];

    const resolvedAvatarUrl = isSelfCard
      ? ownAvatar?.avatarUrl ?? live?.avatarUrl ?? (isCardHost ? room.hostAvatarUrl : room.guestAvatarUrl)
      : live?.avatarUrl || (isCardHost ? room.hostAvatarUrl : room.guestAvatarUrl);
    const resolvedAvatarPreset = isSelfCard
      ? ownAvatar?.avatarPreset ??
        live?.avatarPreset ??
        (isCardHost ? room.hostAvatarPreset : room.guestAvatarPreset)
      : live?.avatarPreset || (isCardHost ? room.hostAvatarPreset : room.guestAvatarPreset);
    const roomTitleCandidate = isCardHost ? room.hostEquippedTitle : room.guestEquippedTitle;
    const resolvedEquippedTitle: BakeryTitleId = isSelfCard
      ? localOwnTitle ??
        ownEquippedTitle ??
        live?.equippedTitle ??
        (isValidBakeryTitleId(roomTitleCandidate) ? roomTitleCandidate : DEFAULT_EQUIPPED_TITLE)
      : live?.equippedTitle ??
        (isValidBakeryTitleId(roomTitleCandidate) ? roomTitleCandidate : DEFAULT_EQUIPPED_TITLE);

    const resolvedEquippedFrame: BakeryAvatarFrameId = isSelfCard
      ? localOwnFrame ??
        ownEquippedFrame ??
        (isValidAvatarFrameId(live?.equippedFrame) ? live.equippedFrame : DEFAULT_EQUIPPED_FRAME)
      : isValidAvatarFrameId(live?.equippedFrame)
        ? live.equippedFrame
        : DEFAULT_EQUIPPED_FRAME;

    return {
      isSelf: isSelfCard,
      data: {
        uid,
        bakeryName: isCardHost ? room.hostBakeryName : room.guestBakeryName,
        tagCode: isCardHost ? room.hostTagCode : room.guestTagCode,
        fullTag: isCardHost ? room.hostFullTag : room.guestFullTag,
        cityCode: isCardHost ? room.hostCityCode : room.guestCityCode,
        level: isCardHost ? room.hostLevel : room.guestLevel,
        rankTier: isCardHost ? room.hostRankTier : room.guestRankTier,
        rankDivision: isCardHost ? room.hostRankDivision : room.guestRankDivision,
        lp: isCardHost ? room.hostLp : room.guestLp,
        eloRating: isCardHost ? room.hostElo : room.guestElo,
        wins: isCardHost ? room.hostWins : room.guestWins,
        losses: isCardHost ? room.hostLosses : room.guestLosses,
        avatarUrl: resolvedAvatarUrl,
        avatarPreset: resolvedAvatarPreset,
        equippedTitle: resolvedEquippedTitle,
        equippedFrame: resolvedEquippedFrame,
        presenceStatus: 'in_lobby',
      },
    };
  };

  const handleSaveOwnTitleInLobby = async (titleId: BakeryTitleId): Promise<boolean> => {
    setLocalOwnTitle(titleId);
    setSelectedProfileModal((curr) =>
      curr && curr.isSelf
        ? { ...curr, profile: { ...curr.profile, equippedTitle: titleId } }
        : curr,
    );
    if (onOwnTitleUpdated) {
      return await onOwnTitleUpdated(titleId);
    }
    const res = await bakeryDirectoryService.updateEquippedTitle(accountId, titleId);
    return res.ok;
  };

  const handleSaveOwnFrameInLobby = async (frameId: BakeryAvatarFrameId): Promise<boolean> => {
    setLocalOwnFrame(frameId);
    setSelectedProfileModal((curr) =>
      curr && curr.isSelf
        ? { ...curr, profile: { ...curr.profile, equippedFrame: frameId } }
        : curr,
    );
    if (onOwnFrameUpdated) {
      return await onOwnFrameUpdated(frameId);
    }
    const res = await bakeryDirectoryService.updateEquippedFrame(accountId, frameId);
    return res.ok;
  };

  const openProfileForSide = (side: 'host' | 'guest') => {
    soundEngine.playUiTap();
    const { data, isSelf: selfFlag } = buildProfileDataForSide(side);
    setSelectedProfileModal({ profile: data, isSelf: selfFlag });
  };

  const getTierMetallicCardStyle = (tier: BakeryRankTier, ready: boolean): string => {
    if (ready) {
      return 'border-[#34d399]/90 bg-[#0d1f18]/84 shadow-[0_0_28px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(167,243,208,0.28)]';
    }
    switch (tier) {
      case 'gran_maestro':
        return 'border-[#38bdf8]/90 bg-[#101324]/82 shadow-[0_0_30px_rgba(56,189,248,0.28),inset_0_1px_0_rgba(255,224,102,0.4)]';
      case 'maestro_pastelero':
        return 'border-[#34d399]/90 bg-[#0f221b]/82 shadow-[0_0_24px_rgba(16,185,129,0.26),inset_0_1px_0_rgba(167,243,208,0.38)]';
      case 'panadero_artesanal':
        return 'border-[#fbbf24]/90 bg-[#231508]/82 shadow-[0_0_24px_rgba(251,191,36,0.24),inset_0_1px_0_rgba(254,240,138,0.38)]';
      case 'hornero':
        return 'border-[#cbd5e1]/80 bg-[#1a181e]/82 shadow-[0_0_20px_rgba(148,163,184,0.22),inset_0_1px_0_rgba(226,232,240,0.3)]';
      default:
        return 'border-[#d98a4e]/75 bg-[#24130a]/82 shadow-[0_12px_28px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(244,186,84,0.24)]';
    }
  };

  const renderPlayerCard = (side: 'host' | 'guest') => {
    const isCardHost = side === 'host';
    const { data, isSelf: isSelfCard } = buildProfileDataForSide(side);
    const ready = isCardHost ? room.hostReady : room.guestReady;
    const tierMeta = RANK_TIERS_META[data.rankTier];

    return (
      <div
        className={`relative flex min-w-0 flex-col justify-between gap-2.5 rounded-2xl border-2 p-3.5 transition-all ${getTierMetallicCardStyle(
          data.rankTier,
          ready,
        )}`}
      >
        {/* Fila superior: Jugador 1 / Jugador 2 + Gema de rango + estado Listo/Esperando */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rotate-45 border border-white/60 shadow-xs"
              style={{
                backgroundColor: tierMeta.secondaryColor,
                boxShadow: `0 0 8px ${tierMeta.primaryColor}`,
              }}
              aria-hidden="true"
            />
            <span className="text-[10.5px] font-black uppercase tracking-wider text-[#f4ba54]">
              {isCardHost
                ? isEn
                  ? 'Player 1 · Host'
                  : 'Jugador 1 · Anfitrión'
                : isEn
                  ? 'Player 2 · Challenger'
                  : 'Jugador 2 · Retador'}
              {isSelfCard ? (isEn ? ' (You)' : ' (Tú)') : ''}
            </span>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold ${
              ready
                ? 'bg-[#10b981]/25 text-[#6ee7b7] ring-1 ring-[#34d399]/70'
                : 'bg-[#f59e0b]/20 text-[#fde68a] ring-1 ring-[#f59e0b]/50'
            }`}
          >
            {ready ? (
              <>
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span>{isEn ? 'Ready ✓' : 'Listo ✓'}</span>
              </>
            ) : (
              <>
                <Clock className="h-3 w-3 shrink-0" />
                <span>
                  {room.status === 'invited' && !isCardHost
                    ? isEn
                      ? 'Invited...'
                      : 'Invitado...'
                    : isEn
                      ? 'Waiting...'
                      : 'Esperando...'}
                </span>
              </>
            )}
          </span>
        </div>

        {/* Avatar clicable + Nombre de panadería + #0000 + Ciudad y Nivel sin recortes */}
        <div className="flex min-w-0 items-center gap-3">
          <BakeryAvatar
            bakeryName={data.bakeryName}
            avatarUrl={data.avatarUrl}
            avatarPreset={data.avatarPreset}
            frameId={data.equippedFrame}
            size="md"
            darkRing
            showPresenceDot="in_lobby"
            onClick={() => openProfileForSide(side)}
            title={
              isEn
                ? 'View profile, ELO & achievements'
                : 'Ver perfil, foto, ELO y logros'
            }
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <h3 className="font-display break-words text-base font-bold leading-snug text-[#fff8ea]">
                {data.bakeryName}
              </h3>
              <span className="font-mono-tabular shrink-0 text-xs font-black text-[#ffd54f] sm:text-sm">
                #{data.tagCode}
              </span>
            </div>
            <p
              className={`mt-0.5 truncate text-[11px] font-extrabold leading-snug ${getBakeryTitleMeta(data.equippedTitle).accentDark}`}
            >
              «{formatBakeryTitleLabel(data.equippedTitle, lang)}»
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold leading-snug text-[#e6c8a0]">
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3 w-3 shrink-0 text-[#f4ba54]" />
                <span>{formatCity(data.cityCode)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {isEn ? `Lv. ${data.level}` : `Nv. ${data.level}`}
              </span>
            </div>
          </div>
        </div>

        {/* Emblema competitivo, barra 0-100 LP, ELO y récord V/D */}
        <div className="rounded-xl border border-[#f4ba54]/30 bg-[#120804]/78 p-2.5">
          <RankProgressStrip
            tier={data.rankTier}
            division={data.rankDivision}
            lp={data.lp}
            eloRating={data.eloRating}
            wins={data.wins}
            losses={data.losses}
            lang={lang}
            darkSurface
          />
        </div>

        {/* Fila inferior de la tarjeta: Ver perfil / logros + Agregar amigo (en tarjeta del rival) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => openProfileForSide(side)}
            className="cursor-pointer text-[11px] font-bold text-[#ffd54f] underline-offset-2 transition-colors hover:text-[#fff3c4] hover:underline"
          >
            {isSelfCard
              ? isEn
                ? 'Photo & achievements'
                : 'Foto y logros'
              : isEn
                ? 'View profile & badges'
                : 'Ver perfil y logros'}
          </button>

          {!isSelfCard &&
            (isRivalFriend ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6ee7b7]">
                <UserCheck className="h-3.5 w-3.5" />
                <span>{isEn ? 'Friends ✓' : 'Amigos ✓'}</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={isAddingRival}
                onClick={() =>
                  runWithTapGuard('lobby_add_rival', () => void handleAddRivalAsFriend(), 350)
                }
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-[#34d399]/60 bg-[#059669]/25 px-2.5 py-1 text-[11px] font-extrabold text-[#a7f3d0] transition-colors hover:bg-[#059669]/45 disabled:opacity-60"
              >
                {isAddingRival ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>{isEn ? 'Adding...' : 'Agregando...'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3 w-3" />
                    <span>{isEn ? 'Add Friend' : 'Agregar amigo'}</span>
                  </>
                )}
              </button>
            ))}
        </div>
      </div>
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#0e0502]/88 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5"
        onClick={handleCancelLobby}
      >
        <div className="flex min-h-full items-center justify-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="duel-lobby-title"
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto flex max-h-[min(94dvh,860px)] w-full max-w-[900px] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#120703] text-[#fff8ea] shadow-[0_28px_72px_rgba(0,0,0,0.78)]"
          >
            {/* Escenario 3D WebGL 2 en vivo: "El Coliseo de Hornos" con Chefs 3D animados y fuego volumétrico */}
            <ColiseumLobbyScene
              hostTier={room.hostRankTier}
              guestTier={room.guestRankTier}
              hostOutfitId={
                isHost
                  ? ownEquippedOutfit
                  : liveProfilesMap[room.hostUid]?.equippedOutfit ?? DEFAULT_CHEF_OUTFIT
              }
              guestOutfitId={
                !isHost
                  ? ownEquippedOutfit
                  : liveProfilesMap[room.guestUid]?.equippedOutfit ??
                    (room.guestRankTier === 'gran_maestro' ||
                    room.guestRankTier === 'maestro_pastelero'
                      ? 'champion_gold'
                      : room.guestRankTier === 'panadero_artesanal'
                        ? 'master_noir'
                        : room.guestRankTier === 'hornero'
                          ? 'artisan_leather'
                          : DEFAULT_CHEF_OUTFIT)
              }
              hostReady={room.hostReady}
              guestReady={room.guestReady}
              countdownActive={countdownSec !== null}
              graphicsQuality={graphicsQuality}
            />

            {/* Viñeta sutil para legibilidad perfecta sin tapar los Chefs 3D */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120703]/72 via-transparent to-[#120703]/88"
            />

            {/* Cabecera fija con estética Campeonato Obsidiana & Oro */}
            <div className="relative z-10 flex shrink-0 items-center justify-between gap-2.5 border-b border-[#f4ba54]/45 bg-[#1b0b05]/86 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffd54f]/80 bg-gradient-to-b from-[#f59e0b]/35 to-[#78350f]/55 text-[#ffd54f] shadow-[0_0_16px_rgba(245,158,11,0.3)]">
                  <Swords className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="duel-lobby-title"
                    className="font-display truncate text-sm font-bold leading-snug text-[#fff8ea] sm:text-base"
                  >
                    {isEn
                      ? 'Coliseum of Hearths · 3D Championship Lobby'
                      : 'Coliseo de Hornos · Sala Competitiva 3D'}
                  </h2>
                  <p className="truncate text-[11px] font-semibold leading-snug text-[#ffd54f]">
                    {room.isLiveCloud
                      ? isEn
                        ? 'Live Firestore Sync · Next-Gen Ranked Arena'
                        : 'Sincronización en vivo · Arena Clasificatoria Next-Gen'
                      : isEn
                        ? 'Ranked Hearth Challenge · Ready Check'
                        : 'Desafío Clasificatorio · Confirmación de Sala'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCancelLobby}
                className="flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/50 bg-[#2d1308]/85 px-3 py-1.5 text-xs font-bold text-[#fff8ea] transition-colors hover:bg-[#491f0d]"
              >
                <X className="h-3.5 w-3.5" />
                <span>{isEn ? 'Exit' : 'Salir'}</span>
              </button>
            </div>

            {/* Avisos de conexión / reconexión en tiempo real (margen de 20s) */}
            {room.isLiveCloud && (isOfflineSelf || rivalDisconnectNotice.disconnected) && (
              <div
                className={`relative z-10 flex shrink-0 items-center justify-center gap-2 border-b px-4 py-2 text-center text-xs font-extrabold ${
                  isOfflineSelf
                    ? 'border-[#f87171]/60 bg-[#7f1d1d]/95 text-[#fee2e2]'
                    : 'border-[#f59e0b]/60 bg-[#78350f]/95 text-[#fef3c7]'
                }`}
              >
                {isOfflineSelf ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isEn
                        ? 'Connection lost — attempting to reconnect within 20s...'
                        : 'Conexión perdida — intentando reconectar en menos de 20s...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-3.5 w-3.5 shrink-0 text-[#fde68a]" />
                    <span>
                      {isEn
                        ? `Rival disconnected — waiting for reconnection (${rivalDisconnectNotice.graceRemainingSec}s)...`
                        : `Rival desconectado — esperando reconexión (${rivalDisconnectNotice.graceRemainingSec}s)...`}
                    </span>
                  </>
                )}
              </div>
            )}

            {/* Aviso interno */}
            <AnimatePresence>
              {inlineToast && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className={`relative z-10 shrink-0 border-b px-4 py-2 text-center text-xs font-extrabold ${
                    inlineToast.tone === 'success'
                      ? 'border-[#34d399]/50 bg-[#065f46]/92 text-[#d1fae5]'
                      : inlineToast.tone === 'info'
                        ? 'border-[#f59e0b]/50 bg-[#78350f]/92 text-[#fef3c7]'
                        : 'border-[#f87171]/50 bg-[#7f1d1d]/92 text-[#fee2e2]'
                  }`}
                >
                  {inlineToast.text}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Cuerpo principal con scroll fluido (ningún elemento se recorta arriba ni abajo) */}
            <div className="bakery-scroll relative z-10 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3.5 sm:p-4">
              {/* Tira superior de Ligas y Rangos sin recortes */}
              <div className="shrink-0 rounded-xl border border-[#f4ba54]/35 bg-[#190a04]/78 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {RANK_TIER_ORDER.map((tierId) => {
                    const meta = RANK_TIERS_META[tierId];
                    const isCurrent = tierId === selfTier;
                    return (
                      <div
                        key={tierId}
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors ${
                          isCurrent
                            ? 'bg-[#f59e0b]/25 ring-1 ring-[#ffd54f]/80'
                            : 'opacity-75'
                        }`}
                      >
                        <RankCrestSvg
                          tier={tierId}
                          division={tierId === 'gran_maestro' ? 'APEX' : 'I'}
                          size="xs"
                        />
                        <span
                          className={`text-[10.5px] leading-tight ${
                            isCurrent
                              ? 'font-black text-[#ffd54f]'
                              : 'font-semibold text-[#e6c8a0]'
                          }`}
                        >
                          {tierId === 'gran_maestro'
                            ? isEn
                              ? 'Grandmaster'
                              : 'Gran Maestro'
                            : isEn
                              ? meta.nameEn
                              : meta.nameEs}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ventana panorámica despejada para admirar los dos Chefs 3D y el Coliseo de Hornos */}
              <div className="pointer-events-none flex min-h-[120px] shrink-0 items-end justify-center pb-1 sm:min-h-[168px]">
                <AnimatePresence mode="wait">
                  {countdownSec !== null ? (
                    <motion.div
                      key={`cd_${countdownSec}`}
                      initial={{ scale: 0.65, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 1.3, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="flex flex-col items-center"
                    >
                      <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-[#ffd54f] bg-gradient-to-b from-[#d97706] via-[#b45309] to-[#451a03] shadow-[0_0_36px_rgba(251,191,36,0.75)]">
                        <span className="font-mono-tabular text-3xl font-black leading-none text-[#fff9ef]">
                          {countdownSec}
                        </span>
                        <span className="text-[9px] font-black uppercase tracking-widest text-[#fde68a]">
                          {isEn ? 'BAKE!' : 'HORNO'}
                        </span>
                      </div>
                      <span className="mt-1.5 rounded-md bg-[#120703]/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#fde68a]">
                        {isEn ? 'Launching kitchen...' : 'Abriendo cocina...'}
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="vs_badge"
                      initial={{ scale: 0.9, opacity: 0.85 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#ffd54f] bg-gradient-to-b from-[#7c3512] to-[#260d04] shadow-[0_0_24px_rgba(244,186,84,0.45)]"
                    >
                      <span className="font-display text-base font-black tracking-wider text-[#ffd54f]">
                        VS
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Tarjetas flotantes de Jugador 1 vs Jugador 2 con bordes metálicos de rango */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-stretch">
                {renderPlayerCard('host')}
                {renderPlayerCard('guest')}
              </div>

              {/* Selector de modo, reglas y LP en juego */}
              <div className="shrink-0 rounded-xl border border-[#f4ba54]/35 bg-[#1b0b05]/82 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(Object.keys(DUEL_MODES_CATALOG) as DuelLobbyModeId[]).map((mId) => {
                      const cfg = DUEL_MODES_CATALOG[mId];
                      const selected = room.modeId === mId;
                      const mins = Math.floor(cfg.durationSec / 60);
                      const secs = cfg.durationSec % 60;
                      const clockLabel = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
                      return (
                        <button
                          key={mId}
                          type="button"
                          disabled={!isHost || bothReady}
                          onClick={() => void handleSelectMode(mId)}
                          className={`min-h-[32px] cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all ${
                            selected
                              ? 'bg-gradient-to-b from-[#ffd54f] to-[#d97706] text-[#2a1106] shadow-xs'
                              : 'border border-[#f4ba54]/35 bg-[#261006]/80 text-[#e8cfa8] hover:border-[#f4ba54]/75 disabled:cursor-default disabled:opacity-65'
                          }`}
                        >
                          {isEn ? cfg.titleEn : cfg.titleEs} ({clockLabel})
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-xs font-extrabold">
                    <span className="font-mono-tabular text-[#6ee7b7]">
                      +{lpStake.winLp} LP {isEn ? 'Win' : 'Vic'}
                    </span>
                    <span className="text-[#a87e58]">/</span>
                    <span className="font-mono-tabular text-[#fca5a5]">
                      -{lpStake.lossLp} LP {isEn ? 'Loss' : 'Der'}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#f4ba54]/20 pt-2 text-[11px] font-semibold leading-snug text-[#e6c8a0]">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                    <span>{isEn ? activeMode.recipeRuleEn : activeMode.recipeRuleEs}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                    <span className="font-mono-tabular">
                      {Math.floor(activeMode.durationSec / 60)}:
                      {activeMode.durationSec % 60 < 10 ? '0' : ''}
                      {activeMode.durationSec % 60}
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 shrink-0 text-[#6ee7b7]" />
                    <span>
                      {isEn
                        ? '10 3D Physics Minigames · 100 LP Promotion'
                        : '10 Minijuegos 3D PBR · Ascenso a 100 LP'}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Barra inferior fija con padding amplio y botones táctiles sin recorte */}
            <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#f4ba54]/40 bg-[#180904]/92 px-4 py-3">
              <button
                type="button"
                onClick={handleCancelLobby}
                className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#f4ba54]/45 bg-[#331407] px-4 py-2 text-xs font-extrabold text-[#f7dec0] transition-colors hover:bg-[#4b1e0c]"
              >
                <X className="h-4 w-4" />
                <span>{isEn ? 'Cancel / Leave' : 'Cancelar / Salir'}</span>
              </button>

              <button
                type="button"
                disabled={isUpdatingReady || countdownSec !== null}
                onClick={() =>
                  runWithTapGuard('lobby_ready_cta', () => void handleToggleReady(), 300)
                }
                className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-black tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-all active:scale-[0.98] disabled:cursor-not-allowed sm:flex-none sm:min-w-[260px] ${
                  countdownSec !== null
                    ? 'bg-gradient-to-b from-[#34d399] to-[#059669] text-[#052e16]'
                    : selfReady
                      ? 'border-2 border-[#34d399] bg-[#064e3b] text-[#d1fae5] hover:bg-[#065f46]'
                      : 'bg-gradient-to-b from-[#ffe066] via-[#f59e0b] to-[#c2410c] text-[#280f05] hover:brightness-105'
                }`}
              >
                {countdownSec !== null ? (
                  <>
                    <Sparkles className="h-4 w-4 animate-spin" />
                    <span>
                      {isEn
                        ? `STARTING IN ${countdownSec}s...`
                        : `INICIANDO EN ${countdownSec}s...`}
                    </span>
                  </>
                ) : selfReady ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>
                      {rivalReady
                        ? isEn
                          ? 'BOTH READY!'
                          : '¡AMBOS LISTOS!'
                        : isEn
                          ? 'READY ✓ (Waiting for rival)'
                          : 'LISTO ✓ (Esperando rival)'}
                    </span>
                  </>
                ) : (
                  <>
                    <Flame className="h-4 w-4" />
                    <span>{isEn ? 'LET’S BAKE! / READY' : '¡A HORNEAR! / LISTO'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de perfil clicable (foto, ELO y logros) para Jugador 1 o Jugador 2 */}
      {selectedProfileModal && (
        <PlayerProfileModal
          profile={selectedProfileModal.profile}
          isSelf={selectedProfileModal.isSelf}
          accountId={accountId}
          isAlreadyFriend={!selectedProfileModal.isSelf && isRivalFriend}
          onSaveOwnAvatar={selectedProfileModal.isSelf ? onOwnAvatarUpdated : undefined}
          onSaveOwnTitle={selectedProfileModal.isSelf ? handleSaveOwnTitleInLobby : undefined}
          onSaveOwnFrame={selectedProfileModal.isSelf ? handleSaveOwnFrameInLobby : undefined}
          onAddFriend={
            !selectedProfileModal.isSelf ? handleAddRivalAsFriend : undefined
          }
          onClose={() => setSelectedProfileModal(null)}
        />
      )}
    </>
  );
};

/**
 * @file BakeryFriendsModal.tsx
 * @description Hub "Liga / Clasificatoria" y Amigos en tiempo real con Firestore:
 * - Escalafón competitivo de 5 ligas (Masa Madre → Hornero → Panadero Artesanal → Maestro Pastelero → Gran Maestro).
 * - Clasificación en vivo con posición exacta (#1, #2, #3...), ELO, LP, récord V/D y botón directo de "Retar" / "Agregar".
 * - Fotos/avatares clicables en todos los jugadores (incluyendo el propio) que abren la ventana modal de Perfil, ELO y Logros.
 * - Filtro opcional rápido por nombre o #0000 y pestaña sincronizada "Mis Amigos" (`onSnapshot`).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Coins,
  Copy,
  Crown,
  Filter,
  Gift,
  Globe,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Swords,
  Target,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { FirestoreConnectionState } from '../firebase';
import { getWorldCityByCode } from '../data/worldCities';
import { useLanguage } from '../i18n/LanguageContext';
import {
  bakeryDirectoryService,
  BakeryFriendContact,
  BakeryIdentityProfile,
  buildFullBakeryTag,
  cleanBakeryName,
  IncomingFriendRequest,
  normalizeLowerText,
  normalizeSearchText,
} from '../services/bakeryDirectoryService';
import { loadLocalDuelReputation } from '../services/chefDuelScoringService';
import { DuelHistoryEntry, loadLocalDuelHistory } from '../services/duelHistoryService';
import { buildQuickGhostChefRival } from '../services/matchmakingService';
import {
  BakeryTitleId,
  DailyDuelMissionId,
  DailyDuelMissionsRecord,
  DEFAULT_EQUIPPED_TITLE,
  duelMissionsService,
  evaluateDailyMissions,
  formatBakeryTitleLabel,
  getBakeryTitleMeta,
  loadLocalDailyDuelMissions,
  loadLocalEquippedTitle,
} from '../services/duelMissionsAndTitlesService';
import { BakeryPresenceStatus } from '../services/multiplayerDuelService';
import {
  deriveDefaultAvatarPreset,
  PlayerAvatarConfig,
  PlayerProfileViewData,
} from '../services/playerProfileService';
import {
  BakeryRankTier,
  DEFAULT_RANKED_STATS,
  deriveRivalRankedStats,
  getLadderStepIndex,
  getShortRankLabel,
  PlayerRankedStats,
  RANK_TIER_ORDER,
  RANK_TIERS_META,
} from '../services/rankedEloService';
import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  isValidAvatarFrameId,
  loadLocalEquippedFrame,
  loadLocalSeasonProgress,
  SeasonProgressRecord,
  seasonRewardsService,
} from '../services/seasonRewardsService';
import {
  loadLocalWeekendCupProgress,
  WeekendCupEventProgress,
  weekendCupEventService,
  WeekendCupMilestoneId,
} from '../services/weekendCupEventService';
import { DailyFriendGift, friendGiftsService } from '../services/friendGiftsService';
import { ChefOutfitId, DEFAULT_CHEF_OUTFIT } from '../services/chefStyleService';
import { ShopItemId } from '../types/bakery';
import {
  buildWhatsappInviteMessage,
  copyTextToClipboardSafe,
} from '../utils/inviteShare';
import { runWithTapGuard } from '../utils/tapGuard';
import { BakeryAvatar } from './BakeryAvatar';
import { CustomDuelRivalProfile } from './CulinaryDuelModal';
import { PlayerProfileModal } from './PlayerProfileModal';
import { RankCrestSvg, RankProgressStrip } from './RankBadge';
import { MatchmakingUiState, RankedMatchmakingCard } from './RankedMatchmakingCard';
import { SeasonBannerCard } from './SeasonBannerCard';
import { WeekendCupBanner } from './WeekendCupBanner';

interface BakeryFriendsModalProps {
  accountId: string | null;
  bakeryName: string;
  bakeryTagCode: string;
  cityCode: string;
  level: number;
  playerRankedStats?: PlayerRankedStats;
  ownAvatar?: PlayerAvatarConfig;
  ownEquippedTitle?: BakeryTitleId;
  ownEquippedFrame?: BakeryAvatarFrameId;
  ownEquippedOutfit?: ChefOutfitId;
  onOpenAppearanceStyle?: () => void;
  onOwnAvatarUpdated?: (next: PlayerAvatarConfig) => Promise<boolean>;
  onOwnTitleUpdated?: (titleId: BakeryTitleId) => Promise<boolean>;
  onOwnFrameUpdated?: (frameId: BakeryAvatarFrameId) => Promise<boolean>;
  onClaimDailyDuelMissionReward?: (rewardMoney: number, rewardReputation: number) => void;
  onClaimSeasonLeagueReward?: (rewardCoins: number) => void;
  onClaimWeekendCupReward?: (
    rewardCoins: number,
    blueprintItems: ShopItemId[],
    unlockedFrameId?: BakeryAvatarFrameId,
  ) => void;
  pendingFriendGifts?: DailyFriendGift[];
  onClaimFriendGift?: (gift: DailyFriendGift) => Promise<void> | void;
  onClose: () => void;
  onOpenEditIdentity?: () => void;
  onStartChefDuel?: (rival: CustomDuelRivalProfile) => void;
  onInviteToDuel?: (rival: BakeryIdentityProfile) => void;
  matchmakingState?: MatchmakingUiState;
  onStartRankedMatchmaking?: () => void;
  onCancelRankedMatchmaking?: () => void;
  incomingFriendRequests?: IncomingFriendRequest[];
  onAcceptFriendRequest?: (req: IncomingFriendRequest) => Promise<void> | void;
  onDeclineFriendRequest?: (req: IncomingFriendRequest) => Promise<void> | void;
  firestoreStatus?: FirestoreConnectionState;
  isCloudAccount?: boolean;
  onResetMultiplayerState?: () => Promise<{ clearedRoomsCount: number; syncedToCloud: boolean }>;
  vipSeasonPassActive?: boolean;
  claimedVipPassTiers?: BakeryRankTier[];
  onClaimVipPassTier?: (tier: BakeryRankTier) => Promise<void> | void;
  onOpenVipBoutique?: () => void;
}

interface LadderEntry {
  profile: BakeryIdentityProfile;
  isSelf: boolean;
  globalRank: number;
}

export const BakeryFriendsModal: React.FC<BakeryFriendsModalProps> = ({
  accountId,
  bakeryName,
  bakeryTagCode,
  cityCode,
  level,
  playerRankedStats,
  ownAvatar,
  ownEquippedTitle,
  ownEquippedFrame,
  ownEquippedOutfit = DEFAULT_CHEF_OUTFIT,
  onOpenAppearanceStyle,
  onOwnAvatarUpdated,
  onOwnTitleUpdated,
  onOwnFrameUpdated,
  onClaimDailyDuelMissionReward,
  onClaimSeasonLeagueReward,
  onClaimWeekendCupReward,
  pendingFriendGifts = [],
  onClaimFriendGift,
  onClose,
  onOpenEditIdentity,
  onStartChefDuel,
  onInviteToDuel,
  matchmakingState,
  onStartRankedMatchmaking,
  onCancelRankedMatchmaking,
  incomingFriendRequests = [],
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  firestoreStatus = 'connected',
  isCloudAccount = false,
  onResetMultiplayerState,
  vipSeasonPassActive = false,
  claimedVipPassTiers = [],
  onClaimVipPassTier,
  onOpenVipBoutique,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const ownRanked = playerRankedStats ?? DEFAULT_RANKED_STATS;
  const selfUid = accountId || 'guest';

  const [activeTab, setActiveTab] = useState<'league' | 'missions' | 'friends'>('league');
  const [rankingScope, setRankingScope] = useState<'global' | 'my_division'>('global');
  const [selectedTierFilter, setSelectedTierFilter] = useState<'all' | BakeryRankTier>('all');
  const [searchInput, setSearchInput] = useState('');
  const [results, setResults] = useState<BakeryIdentityProfile[]>([]);
  const [friends, setFriends] = useState<BakeryFriendContact[]>([]);
  const [liveProfilesMap, setLiveProfilesMap] = useState<Record<string, BakeryIdentityProfile>>({});
  const [duelReputation, setDuelReputation] = useState<number>(() =>
    loadLocalDuelReputation(accountId),
  );
  const [localEquippedTitle, setLocalEquippedTitle] = useState<BakeryTitleId>(
    () => ownEquippedTitle ?? loadLocalEquippedTitle(accountId),
  );
  const [localEquippedFrame, setLocalEquippedFrame] = useState<BakeryAvatarFrameId>(
    () => ownEquippedFrame ?? loadLocalEquippedFrame(accountId),
  );
  const [seasonProgress, setSeasonProgress] = useState<SeasonProgressRecord>(() =>
    loadLocalSeasonProgress(accountId, ownRanked),
  );
  const [weekendCupProgress, setWeekendCupProgress] = useState<WeekendCupEventProgress>(() =>
    loadLocalWeekendCupProgress(accountId),
  );
  const [dailyMissionsRecord, setDailyMissionsRecord] = useState<DailyDuelMissionsRecord>(() =>
    loadLocalDailyDuelMissions(accountId),
  );
  const [claimingMissionId, setClaimingMissionId] = useState<DailyDuelMissionId | null>(null);
  const [selectedProfileModal, setSelectedProfileModal] = useState<PlayerProfileViewData | null>(
    null,
  );

  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [addingUids, setAddingUids] = useState<Set<string>>(() => new Set());
  const [recentlyAddedUids, setRecentlyAddedUids] = useState<Set<string>>(() => new Set());
  const [removingUid, setRemovingUid] = useState<string | null>(null);

  const [networkError, setNetworkError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    tone: 'success' | 'info' | 'error';
    message: string;
    subtitle?: string;
    showFriendsShortcut?: boolean;
  } | null>(null);
  const [copiedSelfTag, setCopiedSelfTag] = useState(false);
  const [copiedInviteMsg, setCopiedInviteMsg] = useState(false);
  const [isResettingMultiplayer, setIsResettingMultiplayer] = useState(false);
  const [resetSuccessPulse, setResetSuccessPulse] = useState(false);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);
  const [quickFriendTagInput, setQuickFriendTagInput] = useState('');
  const [isAddingByQuickTag, setIsAddingByQuickTag] = useState(false);
  const [quickAddFeedback, setQuickAddFeedback] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const [sentGiftUidsToday, setSentGiftUidsToday] = useState<Set<string>>(() =>
    friendGiftsService.getSentRecipientUidsLocalToday(accountId),
  );
  const [sendingGiftUid, setSendingGiftUid] = useState<string | null>(null);
  const [claimingGiftId, setClaimingGiftId] = useState<string | null>(null);

  const pendingAddUidsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);
  const quickTagInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void friendGiftsService.loadSentRecipientUidsToday(accountId).then((set) => {
      if (active) setSentGiftUidsToday(set);
    });
    return () => {
      active = false;
    };
  }, [accountId]);

  const showToast = useCallback(
    (
      tone: 'success' | 'info' | 'error',
      message: string,
      options?: { subtitle?: string; showFriendsShortcut?: boolean; durationMs?: number },
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const nextId = Date.now() + Math.floor(Math.random() * 1000);
      setToast({
        id: nextId,
        tone,
        message,
        subtitle: options?.subtitle,
        showFriendsShortcut: options?.showFriendsShortcut,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === nextId ? null : current));
        toastTimerRef.current = null;
      }, options?.durationMs ?? 3800);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const ownDisplayName = bakeryName.trim() || 'Miga Mía';
  const ownTagDigits = bakeryTagCode || '0000';
  const ownFullTag = useMemo(
    () => buildFullBakeryTag(ownDisplayName, ownTagDigits),
    [ownDisplayName, ownTagDigits],
  );

  const effectiveOwnAvatarUrl = ownAvatar?.avatarUrl || liveProfilesMap[selfUid]?.avatarUrl || '';
  const effectiveOwnAvatarPreset =
    ownAvatar?.avatarPreset ||
    liveProfilesMap[selfUid]?.avatarPreset ||
    deriveDefaultAvatarPreset(ownFullTag);
  const effectiveOwnEquippedTitle: BakeryTitleId =
    ownEquippedTitle ||
    localEquippedTitle ||
    liveProfilesMap[selfUid]?.equippedTitle ||
    DEFAULT_EQUIPPED_TITLE;
  const effectiveOwnEquippedFrame: BakeryAvatarFrameId =
    ownEquippedFrame ||
    localEquippedFrame ||
    (isValidAvatarFrameId(liveProfilesMap[selfUid]?.equippedFrame)
      ? liveProfilesMap[selfUid].equippedFrame
      : DEFAULT_EQUIPPED_FRAME);

  useEffect(() => {
    if (ownEquippedTitle) {
      setLocalEquippedTitle(ownEquippedTitle);
    }
  }, [ownEquippedTitle]);

  useEffect(() => {
    if (ownEquippedFrame) {
      setLocalEquippedFrame(ownEquippedFrame);
    }
  }, [ownEquippedFrame]);

  // Cargar progreso diario de las 3 misiones competitivas y Temporada 1 desde Firestore / respaldo local
  useEffect(() => {
    let active = true;
    void duelMissionsService.loadTodayMissions(accountId).then((rec) => {
      if (active) setDailyMissionsRecord(rec);
    });
    void seasonRewardsService.loadSeasonProgress(accountId, ownRanked).then((prog) => {
      if (active) setSeasonProgress(prog);
    });
    void weekendCupEventService.loadProgress(accountId).then((cupProg) => {
      if (active) setWeekendCupProgress(cupProg);
    });
    return () => {
      active = false;
    };
  }, [accountId, ownRanked.rankTier, ownRanked.rankDivision]);

  const evaluatedDailyMissions = useMemo(
    () => evaluateDailyMissions(dailyMissionsRecord),
    [dailyMissionsRecord],
  );
  const claimableMissionsCount = useMemo(
    () => evaluatedDailyMissions.filter((m) => m.canClaim).length,
    [evaluatedDailyMissions],
  );

  const friendUidSet = useMemo(() => {
    const set = new Set<string>();
    for (const f of friends) {
      set.add(f.friendUid);
      set.add(f.fullTag.toLowerCase());
    }
    return set;
  }, [friends]);

  const upsertFriendInState = useCallback((contact: BakeryFriendContact) => {
    setFriends((prev) => {
      const targetTagLower = contact.fullTag.toLowerCase();
      const withoutDup = prev.filter(
        (item) =>
          item.friendUid !== contact.friendUid &&
          item.fullTag.toLowerCase() !== targetTagLower,
      );
      return [contact, ...withoutDup];
    });
  }, []);

  const loadFriendsList = useCallback(async () => {
    setIsLoadingFriends(true);
    try {
      const res = await bakeryDirectoryService.listFriends(accountId);
      setFriends(res.friends);
      if (!res.ok && res.errorCode === 'network_error') {
        setNetworkError(
          isEn
            ? 'Could not sync live contacts from Firestore. Showing locally saved contacts.'
            : 'No se pudo sincronizar con Firestore en este momento. Mostrando amigos guardados localmente.',
        );
      }
    } catch {
      setNetworkError(
        isEn
          ? 'Network error while loading friends.'
          : 'Error de red al cargar tu lista de amigos.',
      );
    } finally {
      setIsLoadingFriends(false);
    }
  }, [accountId, isEn]);

  const runSearch = useCallback(
    async (queryText: string) => {
      setIsSearching(true);
      setNetworkError(null);
      try {
        const res = await bakeryDirectoryService.searchBakeries(queryText, accountId);
        const filtered = res.results.filter(
          (item) =>
            item.uid !== selfUid && item.fullTag.toLowerCase() !== ownFullTag.toLowerCase(),
        );
        setResults(filtered);
        if (!res.ok && res.errorCode === 'network_error') {
          setNetworkError(
            isEn
              ? 'Connection error reaching Firestore league ladder. Showing cached players — tap Retry when back online.'
              : 'Error de red al consultar la clasificatoria en Firestore. Mostrando jugadores en caché local — pulsa Reintentar al recuperar conexión.',
          );
        }
      } catch {
        setNetworkError(
          isEn
            ? 'Unexpected network error while loading league ladder.'
            : 'Ocurrió un error de red al cargar la clasificatoria.',
        );
      } finally {
        setIsSearching(false);
      }
    },
    [accountId, isEn, ownFullTag, selfUid],
  );

  // Sincronización de perfil público en Firestore sin reiniciar suscripciones `onSnapshot`
  useEffect(() => {
    if (bakeryName && /^\d{4}$/.test(bakeryTagCode)) {
      void bakeryDirectoryService.registerOrUpdateBakeryProfile({
        accountId: selfUid,
        bakeryName,
        tagCode: bakeryTagCode,
        cityCode,
        level,
      });
    }
  }, [selfUid, bakeryName, bakeryTagCode, cityCode, level]);

  // Suscripción estable en tiempo real (`onSnapshot`) a amigos bidireccionales y perfiles públicos de la Liga
  useEffect(() => {
    const unsubFriends = bakeryDirectoryService.subscribeToFriendsRealtime(
      accountId,
      (nextFriends) => {
        setFriends(nextFriends);
        setIsLoadingFriends(false);
      },
    );
    const unsubProfiles = bakeryDirectoryService.subscribeToDirectoryProfiles((profilesByUid) => {
      setLiveProfilesMap(profilesByUid);
    });
    return () => {
      unsubFriends();
      unsubProfiles();
    };
  }, [accountId]);

  // Carga inicial única de la tabla clasificatoria al abrir el modal
  useEffect(() => {
    void runSearch('');
  }, [runSearch]);

  // Filtro reactivo opcional con debounce sin depender de buscar por tag
  useEffect(() => {
    if (activeTab !== 'league') return;
    const timer = window.setTimeout(() => {
      void runSearch(searchInput);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [searchInput, activeTab, runSearch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedProfileModal) {
          e.preventDefault();
          setSelectedProfileModal(null);
          return;
        }
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, selectedProfileModal]);

  const ownProfileRecord = useMemo<BakeryIdentityProfile>(
    () => ({
      uid: selfUid,
      bakeryName: ownDisplayName,
      tagCode: ownTagDigits,
      fullTag: ownFullTag,
      bakeryNameLower: ownDisplayName.toLowerCase(),
      fullTagLower: ownFullTag.toLowerCase(),
      normalizedName: ownDisplayName.toLowerCase(),
      normalizedFullTag: ownFullTag.toLowerCase(),
      cityCode,
      level,
      visibility: 'public',
      rankTier: ownRanked.rankTier,
      rankDivision: ownRanked.rankDivision,
      lp: ownRanked.lp,
      eloRating: ownRanked.eloRating,
      wins: ownRanked.wins,
      losses: ownRanked.losses,
      presenceStatus: 'online',
      lastActiveAt: Date.now(),
      avatarUrl: effectiveOwnAvatarUrl || undefined,
      avatarPreset: effectiveOwnAvatarPreset,
      equippedTitle: effectiveOwnEquippedTitle,
      equippedFrame: effectiveOwnEquippedFrame,
      updatedAt: Date.now(),
    }),
    [
      selfUid,
      ownDisplayName,
      ownTagDigits,
      ownFullTag,
      cityCode,
      level,
      ownRanked,
      effectiveOwnAvatarUrl,
      effectiveOwnAvatarPreset,
      effectiveOwnEquippedTitle,
      effectiveOwnEquippedFrame,
    ],
  );

  // Escalafón competitivo ordenado estrictamente por Rango → División → LP → ELO → Victorias
  const fullRankedLadder = useMemo<LadderEntry[]>(() => {
    const byKey = new Map<string, { profile: BakeryIdentityProfile; isSelf: boolean }>();
    const trimmedFilter = searchInput.trim();

    if (!trimmedFilter) {
      for (const liveProfile of Object.values(liveProfilesMap)) {
        if (
          liveProfile.uid === selfUid ||
          liveProfile.fullTag.toLowerCase() === ownFullTag.toLowerCase()
        ) {
          continue;
        }
        byKey.set(liveProfile.uid, { profile: liveProfile, isSelf: false });
      }
    }

    for (const item of results) {
      const merged = liveProfilesMap[item.uid] ?? item;
      if (merged.uid === selfUid || merged.fullTag.toLowerCase() === ownFullTag.toLowerCase()) {
        continue;
      }
      byKey.set(merged.uid, { profile: merged, isSelf: false });
    }

    const lowerFilter = trimmedFilter.toLowerCase().replace(/^#/, '');
    const selfMatchesFilter =
      !lowerFilter ||
      ownDisplayName.toLowerCase().includes(lowerFilter) ||
      ownTagDigits.includes(lowerFilter) ||
      ownFullTag.toLowerCase().includes(lowerFilter);
    if (selfMatchesFilter) {
      byKey.set(selfUid, { profile: ownProfileRecord, isSelf: true });
    }

    const sorted = Array.from(byKey.values()).sort((a, b) => {
      const stepDiff =
        getLadderStepIndex(b.profile.rankTier, b.profile.rankDivision) -
        getLadderStepIndex(a.profile.rankTier, a.profile.rankDivision);
      if (stepDiff !== 0) return stepDiff;
      if (b.profile.lp !== a.profile.lp) {
        return b.profile.lp - a.profile.lp;
      }
      if (b.profile.eloRating !== a.profile.eloRating) {
        return b.profile.eloRating - a.profile.eloRating;
      }
      if (b.profile.wins !== a.profile.wins) {
        return b.profile.wins - a.profile.wins;
      }
      return b.profile.level - a.profile.level;
    });

    return sorted.map((entry, index) => ({
      ...entry,
      globalRank: index + 1,
    }));
  }, [
    liveProfilesMap,
    results,
    searchInput,
    selfUid,
    ownFullTag,
    ownDisplayName,
    ownTagDigits,
    ownProfileRecord,
  ]);

  const ownLadderPosition = useMemo(() => {
    const found = fullRankedLadder.find((e) => e.isSelf);
    return found?.globalRank ?? null;
  }, [fullRankedLadder]);

  const myDivisionLadder = useMemo(
    () =>
      fullRankedLadder.filter(
        (entry) =>
          entry.profile.rankTier === ownRanked.rankTier &&
          (ownRanked.rankTier === 'gran_maestro' ||
            entry.profile.rankDivision === ownRanked.rankDivision),
      ),
    [fullRankedLadder, ownRanked.rankTier, ownRanked.rankDivision],
  );

  const ownDivisionPosition = useMemo(() => {
    const idx = myDivisionLadder.findIndex((e) => e.isSelf);
    return idx >= 0 ? idx + 1 : null;
  }, [myDivisionLadder]);

  const tierCounts = useMemo(() => {
    const counts: Record<BakeryRankTier, number> = {
      masa_madre: 0,
      hornero: 0,
      panadero_artesanal: 0,
      maestro_pastelero: 0,
      gran_maestro: 0,
    };
    for (const entry of fullRankedLadder) {
      counts[entry.profile.rankTier] = (counts[entry.profile.rankTier] || 0) + 1;
    }
    return counts;
  }, [fullRankedLadder]);

  const visibleLadder = useMemo(() => {
    if (rankingScope === 'my_division') {
      return myDivisionLadder;
    }
    if (selectedTierFilter === 'all') return fullRankedLadder;
    return fullRankedLadder.filter((entry) => entry.profile.rankTier === selectedTierFilter);
  }, [rankingScope, myDivisionLadder, fullRankedLadder, selectedTierFilter]);

  const handleCopyOwnTag = async () => {
    soundEngine.playUiTap();
    await copyTextToClipboardSafe(ownFullTag);
    setCopiedSelfTag(true);
    window.setTimeout(() => setCopiedSelfTag(false), 2200);
  };

  const handleCopyInviteMessage = async () => {
    soundEngine.playUiTap();
    const message = buildWhatsappInviteMessage({
      bakeryName: ownDisplayName,
      tagCode: ownTagDigits,
      lang,
    });
    const ok = await copyTextToClipboardSafe(message);
    setCopiedInviteMsg(true);
    window.setTimeout(() => setCopiedInviteMsg(false), 2600);
    showToast(
      ok ? 'success' : 'info',
      ok
        ? isEn
          ? 'Invitation copied for WhatsApp / Chat!'
          : '¡Invitación lista para WhatsApp o chat!'
        : isEn
          ? `Share your tag: ${ownFullTag}`
          : `Comparte tu tag: ${ownFullTag}`,
      {
        subtitle: `${ownFullTag} · ${isEn ? 'Includes direct game link' : 'Incluye tu código y enlace del juego'}`,
        durationMs: 3200,
      },
    );
  };

  const handleResetStateClick = async () => {
    if (!onResetMultiplayerState || isResettingMultiplayer) return;
    soundEngine.playUiTap();
    setIsResettingMultiplayer(true);
    try {
      const res = await onResetMultiplayerState();
      setResetSuccessPulse(true);
      window.setTimeout(() => setResetSuccessPulse(false), 2800);
      showToast(
        'success',
        isEn ? 'Multiplayer state & rooms released ✓' : 'Estado reiniciado y sala liberada ✓',
        {
          subtitle:
            res.clearedRoomsCount > 0
              ? isEn
                ? `Cleared ${res.clearedRoomsCount} open room(s) and set status to Online.`
                : `Se liberaron ${res.clearedRoomsCount} sala(s) abierta(s) y tu estado volvió a En línea.`
              : isEn
                ? 'Queue cleared and status set to Online.'
                : 'Cola limpia y presencia restablecida a En línea.',
          durationMs: 3200,
        },
      );
    } finally {
      setIsResettingMultiplayer(false);
    }
  };

  const handlePlayQuickGhostChef = () => {
    soundEngine.playUiStart();
    if (onCancelRankedMatchmaking) {
      onCancelRankedMatchmaking();
    }
    if (onStartChefDuel) {
      const ghostRival = buildQuickGhostChefRival({
        cityCode,
        level,
        rankedStats: ownRanked,
        lang,
      });
      onStartChefDuel(ghostRival);
    }
  };

  // Jugadores recientes (del historial de duelos) + jugadores en la liga para agregar con 1 clic en la pestaña "Amigos"
  const recentAndLeaguePlayers = useMemo(() => {
    const byUid = new Map<string, BakeryIdentityProfile>();
    const recentHistory = loadLocalDuelHistory(accountId);
    for (const h of recentHistory) {
      if (
        !h.rivalUid ||
        h.rivalUid === selfUid ||
        h.rivalUid.startsWith('ghost_') ||
        h.rivalFullTag.toLowerCase() === ownFullTag.toLowerCase()
      ) {
        continue;
      }
      const live = liveProfilesMap[h.rivalUid];
      if (live) {
        byUid.set(live.uid, live);
      } else {
        const fallbackRanked = deriveRivalRankedStats(level, h.rivalTagCode.charCodeAt(0) || 2);
        const cleanName = cleanBakeryName(h.rivalBakeryName) || 'Panadería';
        const lowerName = normalizeLowerText(cleanName);
        const normName = normalizeSearchText(cleanName);
        byUid.set(h.rivalUid, {
          uid: h.rivalUid,
          bakeryName: cleanName,
          tagCode: h.rivalTagCode,
          fullTag: h.rivalFullTag,
          bakeryNameLower: lowerName,
          fullTagLower: `${lowerName}#${h.rivalTagCode}`,
          normalizedName: normName,
          normalizedFullTag: `${normName}#${h.rivalTagCode}`,
          cityCode: h.cityCode || cityCode,
          level,
          visibility: 'public',
          rankTier: fallbackRanked.rankTier,
          rankDivision: fallbackRanked.rankDivision,
          lp: fallbackRanked.lp,
          eloRating: fallbackRanked.eloRating,
          wins: fallbackRanked.wins,
          losses: fallbackRanked.losses,
          presenceStatus: 'online',
          lastActiveAt: h.playedAtMs || Date.now(),
          avatarUrl: h.rivalAvatarUrl || undefined,
          avatarPreset: h.rivalAvatarPreset,
          updatedAt: h.playedAtMs || Date.now(),
        });
      }
    }

    for (const entry of fullRankedLadder) {
      if (entry.isSelf || entry.profile.uid === selfUid) continue;
      if (!byUid.has(entry.profile.uid)) {
        byUid.set(entry.profile.uid, entry.profile);
      }
    }

    return Array.from(byUid.values());
  }, [accountId, selfUid, ownFullTag, liveProfilesMap, level, cityCode, fullRankedLadder]);

  const handlePasteFriendTag = async () => {
    soundEngine.playUiTap();
    setQuickAddFeedback(null);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const clipText = (await navigator.clipboard.readText()).trim();
        if (clipText) {
          setQuickFriendTagInput(clipText.slice(0, 42));
          quickTagInputRef.current?.focus();
          setQuickAddFeedback({
            tone: 'info',
            text: isEn
              ? `Pasted "${clipText.slice(0, 32)}". Tap Add to save!`
              : `Tag pegado: "${clipText.slice(0, 32)}". ¡Pulsa Agregar!`,
          });
          return;
        }
      }
      quickTagInputRef.current?.focus();
      quickTagInputRef.current?.select();
      setQuickAddFeedback({
        tone: 'info',
        text: isEn
          ? 'Paste your copied tag in the box (Ctrl+V or long-press).'
          : 'Pega el tag en el campo (Ctrl+V o mantén pulsado).',
      });
    } catch {
      quickTagInputRef.current?.focus();
      quickTagInputRef.current?.select();
      setQuickAddFeedback({
        tone: 'info',
        text: isEn
          ? 'Browser blocked auto-paste: press Ctrl+V or long-press inside the field.'
          : 'El navegador bloqueó el pegado automático: pulsa Ctrl+V o mantén presionado en el campo.',
      });
    }
  };

  const handleQuickAddByTag = async () => {
    const trimmed = quickFriendTagInput.trim().replace(/\s+/g, ' ');
    if (!trimmed) {
      soundEngine.playUiTap();
      quickTagInputRef.current?.focus();
      setQuickAddFeedback({
        tone: 'error',
        text: isEn
          ? 'Enter a bakery tag first (e.g. PanaderíaSol#1234 or #1234).'
          : 'Escribe o pega un tag primero (Ej: PanaderíaSol#1234 o #1234).',
      });
      return;
    }

    const normInput = normalizeSearchText(trimmed);
    const digitsOnly = trimmed.replace(/\D+/g, '');
    if (
      normInput === normalizeSearchText(ownFullTag) ||
      (trimmed.startsWith('#') && digitsOnly === ownTagDigits)
    ) {
      soundEngine.playUiTap();
      setQuickAddFeedback({
        tone: 'error',
        text: isEn
          ? 'That is your own bakery tag! Enter another chef’s tag.'
          : '¡Ese es tu propio tag! Ingresa el tag de otro panadero.',
      });
      return;
    }

    setIsAddingByQuickTag(true);
    setQuickAddFeedback(null);
    try {
      const tagOnlyMatch = trimmed.match(/^#?\s*(\d{4})$/);
      const fullTagMatch = trimmed.match(/^(.+?)\s*#\s*(\d{4})$/);

      // 1) Buscar primero en la lista cargada de la liga y jugadores recientes
      let matchedProfile: BakeryIdentityProfile | undefined = recentAndLeaguePlayers.find((p) => {
        if (tagOnlyMatch) {
          return p.tagCode === tagOnlyMatch[1];
        }
        if (fullTagMatch) {
          const tName = normalizeSearchText(fullTagMatch[1]);
          const tCode = fullTagMatch[2];
          return (
            p.tagCode === tCode &&
            (p.normalizedName === tName ||
              p.normalizedName.includes(tName) ||
              tName.includes(p.normalizedName))
          );
        }
        return (
          p.normalizedFullTag === normInput ||
          p.normalizedName === normInput ||
          p.normalizedName.includes(normInput)
        );
      });

      // 2) Si no está en memoria, consultar el directorio de Firestore / caché local
      if (!matchedProfile) {
        const searchRes = await bakeryDirectoryService.searchBakeries(trimmed, selfUid);
        if (searchRes.results.length > 0) {
          matchedProfile = searchRes.results[0];
        }
      }

      // 3) Si el jugador escribió un tag válido (Nombre#1234 o #1234) aún no indexado en caché, crear el perfil directo
      if (!matchedProfile && (fullTagMatch || tagOnlyMatch)) {
        const resolvedCode = fullTagMatch ? fullTagMatch[2] : tagOnlyMatch![1];
        const rawName = fullTagMatch ? cleanBakeryName(fullTagMatch[1]) : `Panadería ${resolvedCode}`;
        const resolvedName = rawName.length >= 2 ? rawName : `Panadería ${resolvedCode}`;
        const lowerName = normalizeLowerText(resolvedName);
        const normName = normalizeSearchText(resolvedName);
        const derivedRanked = deriveRivalRankedStats(level, resolvedCode.charCodeAt(0) || 3);
        matchedProfile = {
          uid: `tag_${normName.replace(/[^a-z0-9]/g, '').slice(0, 18) || 'chef'}_${resolvedCode}`,
          bakeryName: resolvedName,
          tagCode: resolvedCode,
          fullTag: `${resolvedName}#${resolvedCode}`,
          bakeryNameLower: lowerName,
          fullTagLower: `${lowerName}#${resolvedCode}`,
          normalizedName: normName,
          normalizedFullTag: `${normName}#${resolvedCode}`,
          cityCode,
          level,
          visibility: 'public',
          rankTier: derivedRanked.rankTier,
          rankDivision: derivedRanked.rankDivision,
          lp: derivedRanked.lp,
          eloRating: derivedRanked.eloRating,
          wins: derivedRanked.wins,
          losses: derivedRanked.losses,
          presenceStatus: 'online',
          lastActiveAt: Date.now(),
          avatarPreset: deriveDefaultAvatarPreset(`${resolvedName}#${resolvedCode}`),
          updatedAt: Date.now(),
        };
      }

      if (!matchedProfile) {
        soundEngine.playUiTap();
        setQuickAddFeedback({
          tone: 'error',
          text: isEn
            ? 'No bakery found with that name. Try format Name#1234 or #1234, or pick from the list below.'
            : 'No se encontró esa panadería. Usa el formato Nombre#1234 o #1234, o elige de la lista inferior.',
        });
        return;
      }

      await handleAddFriend(matchedProfile);
      setQuickFriendTagInput('');
      setQuickAddFeedback({
        tone: 'success',
        text: isEn
          ? `Added ✓! ${matchedProfile.fullTag} is now in your Friends.`
          : `¡Agregado ✓! ${matchedProfile.fullTag} ya está en tus Amigos.`,
      });
    } finally {
      setIsAddingByQuickTag(false);
    }
  };

  const toProfileViewData = useCallback(
    (profile: BakeryIdentityProfile, isSelfEntry: boolean): PlayerProfileViewData => ({
      uid: profile.uid,
      bakeryName: profile.bakeryName,
      tagCode: profile.tagCode,
      fullTag: profile.fullTag,
      cityCode: profile.cityCode,
      level: profile.level,
      rankTier: profile.rankTier,
      rankDivision: profile.rankDivision,
      lp: profile.lp,
      eloRating: profile.eloRating,
      wins: profile.wins,
      losses: profile.losses,
      avatarUrl: isSelfEntry ? effectiveOwnAvatarUrl || undefined : profile.avatarUrl,
      avatarPreset: isSelfEntry
        ? effectiveOwnAvatarPreset
        : profile.avatarPreset ?? deriveDefaultAvatarPreset(profile.fullTag),
      equippedTitle: isSelfEntry
        ? effectiveOwnEquippedTitle
        : profile.equippedTitle ?? DEFAULT_EQUIPPED_TITLE,
      equippedFrame: isSelfEntry
        ? effectiveOwnEquippedFrame
        : isValidAvatarFrameId(profile.equippedFrame)
          ? profile.equippedFrame
          : DEFAULT_EQUIPPED_FRAME,
      peakRankTier: isSelfEntry ? seasonProgress.peakRankTier : undefined,
      presenceStatus: profile.presenceStatus,
      reputation: isSelfEntry ? duelReputation : undefined,
    }),
    [
      effectiveOwnAvatarUrl,
      effectiveOwnAvatarPreset,
      effectiveOwnEquippedTitle,
      effectiveOwnEquippedFrame,
      seasonProgress.peakRankTier,
      duelReputation,
    ],
  );

  const openOwnProfileModal = () => {
    soundEngine.playUiTap();
    setSelectedProfileModal(toProfileViewData(ownProfileRecord, true));
  };

  const openOtherProfileModal = (profile: BakeryIdentityProfile) => {
    soundEngine.playUiTap();
    const isSelfEntry =
      profile.uid === selfUid || profile.fullTag.toLowerCase() === ownFullTag.toLowerCase();
    setSelectedProfileModal(toProfileViewData(profile, isSelfEntry));
  };

  const handleAlreadyAddedNotice = (profile: BakeryIdentityProfile) => {
    soundEngine.playUiTap();
    showToast(
      'info',
      isEn ? 'Already in your friends list' : 'Ya está en tu lista de amigos',
      {
        subtitle: profile.fullTag,
        showFriendsShortcut: activeTab === 'league',
      },
    );
  };

  const handleAddFriend = async (profile: BakeryIdentityProfile) => {
    if (pendingAddUidsRef.current.has(profile.uid)) return;

    if (
      friendUidSet.has(profile.uid) ||
      friendUidSet.has(profile.fullTag.toLowerCase())
    ) {
      handleAlreadyAddedNotice(profile);
      return;
    }

    pendingAddUidsRef.current.add(profile.uid);
    setAddingUids((prev) => {
      const next = new Set(prev);
      next.add(profile.uid);
      return next;
    });
    soundEngine.playUiTap();
    setNetworkError(null);

    try {
      const res = await bakeryDirectoryService.addFriend(accountId, profile);
      if (res.status === 'added') {
        soundEngine.playUiStart();
        const savedContact: BakeryFriendContact = res.contact ?? {
          ownerId: selfUid,
          friendUid: profile.uid,
          bakeryName: profile.bakeryName,
          tagCode: profile.tagCode,
          fullTag: profile.fullTag,
          cityCode: profile.cityCode,
          level: profile.level,
          addedAt: Date.now(),
        };
        upsertFriendInState(savedContact);
        setRecentlyAddedUids((prev) => {
          const next = new Set(prev);
          next.add(profile.uid);
          return next;
        });
        showToast(
          'success',
          isEn
            ? `${profile.fullTag} added to your friends!`
            : `¡${profile.fullTag} agregada a tus amigos!`,
          {
            subtitle: res.syncedToCloud
              ? isEn
                ? 'Saved to Cloud Firestore and visible in My Friends.'
                : 'Guardada en Firestore y visible en Mis Amigos.'
              : isEn
                ? 'Added to your bakery friends list.'
                : 'Ya aparece en tu lista de amigos.',
            showFriendsShortcut: true,
          },
        );
      } else if (res.status === 'already_added') {
        if (res.contact) {
          upsertFriendInState(res.contact);
        }
        showToast(
          'info',
          isEn ? 'Already in your friends list' : 'Ya está en tu lista de amigos',
          {
            subtitle: profile.fullTag,
            showFriendsShortcut: activeTab === 'league',
          },
        );
      } else if (res.status === 'network_error') {
        const msg = isEn
          ? 'Network error: Could not save friend to Firestore. Check your connection and try again.'
          : 'Error de red: No se pudo guardar el amigo en Firestore. Revisa tu conexión e inténtalo de nuevo.';
        setNetworkError(msg);
        showToast('error', isEn ? 'Connection error saving friend' : 'Error de conexión al agregar', {
          subtitle: isEn ? 'Please retry once online.' : 'Inténtalo de nuevo al recuperar conexión.',
        });
      } else {
        showToast(
          'error',
          isEn
            ? 'Could not add this bakery profile.'
            : 'No se pudo agregar este perfil de panadería.',
        );
      }
    } catch {
      const msg = isEn
        ? 'Network error while saving friend to Firestore.'
        : 'Error de red al guardar el amigo en Firestore.';
      setNetworkError(msg);
      showToast('error', msg);
    } finally {
      pendingAddUidsRef.current.delete(profile.uid);
      setAddingUids((prev) => {
        if (!prev.has(profile.uid)) return prev;
        const next = new Set(prev);
        next.delete(profile.uid);
        return next;
      });
    }
  };

  const handleRemoveFriend = async (friend: BakeryFriendContact) => {
    if (removingUid) return;
    soundEngine.playUiTap();
    setRemovingUid(friend.friendUid);
    try {
      const res = await bakeryDirectoryService.removeFriend(accountId, friend.friendUid);
      if (res.ok) {
        setFriends((prev) => prev.filter((item) => item.friendUid !== friend.friendUid));
        setRecentlyAddedUids((prev) => {
          if (!prev.has(friend.friendUid)) return prev;
          const next = new Set(prev);
          next.delete(friend.friendUid);
          return next;
        });
        showToast(
          'info',
          isEn
            ? `Removed ${friend.fullTag} from your friends`
            : `Se quitó a ${friend.fullTag} de tus amigos`,
          { durationMs: 3000 },
        );
      } else {
        setNetworkError(
          isEn
            ? 'Network error while removing friend from Firestore.'
            : 'Error de red al eliminar el amigo en Firestore.',
        );
      }
    } finally {
      setRemovingUid(null);
    }
  };

  const formatCityBadge = (code: string) => {
    const cfg = getWorldCityByCode(code);
    if (!cfg) return code.toUpperCase();
    return isEn ? cfg.cityEn : cfg.cityEs;
  };

  const resolvePresenceMeta = (
    status?: BakeryPresenceStatus,
    lastActiveAt?: number,
    uid?: string,
  ): { label: string; dotClass: string; textClass: string; effective: BakeryPresenceStatus } => {
    const isCommunity = Boolean(uid && uid.startsWith('community_'));
    const isStale =
      !isCommunity && typeof lastActiveAt === 'number' && lastActiveAt > 0
        ? Date.now() - lastActiveAt > 15 * 60 * 1000
        : false;
    const effectiveStatus: BakeryPresenceStatus = isStale ? 'offline' : status ?? 'online';

    if (effectiveStatus === 'in_duel') {
      return {
        label: isEn ? 'In Duel' : 'En duelo',
        dotClass: 'bg-[#ef4444]',
        textClass: 'text-[#b91c1c]',
        effective: 'in_duel',
      };
    }
    if (effectiveStatus === 'in_lobby') {
      return {
        label: isEn ? 'In Lobby' : 'En sala',
        dotClass: 'bg-[#f59e0b]',
        textClass: 'text-[#b45309]',
        effective: 'in_lobby',
      };
    }
    if (effectiveStatus === 'offline') {
      return {
        label: isEn ? 'Offline' : 'Desconectado',
        dotClass: 'bg-[#94a3b8]',
        textClass: 'text-[#64748b]',
        effective: 'offline',
      };
    }
    return {
      label: isEn ? 'Online · Ready' : 'Conectado · Listo',
      dotClass: 'bg-[#10b981]',
      textClass: 'text-[#047857]',
      effective: 'online',
    };
  };

  // Ordenar amigos mostrando primero a quienes están conectados y listos para retar
  const sortedFriendsWithMeta = useMemo(() => {
    const rankOrder: Record<BakeryPresenceStatus, number> = {
      online: 0,
      in_lobby: 1,
      in_duel: 2,
      offline: 3,
    };
    return friends
      .map((friend) => {
        const liveProfile = liveProfilesMap[friend.friendUid];
        const fallbackRanked = deriveRivalRankedStats(
          friend.level,
          friend.tagCode.charCodeAt(0) || 2,
        );
        const friendProfile: BakeryIdentityProfile = liveProfile ?? {
          uid: friend.friendUid,
          bakeryName: friend.bakeryName,
          tagCode: friend.tagCode,
          fullTag: friend.fullTag,
          bakeryNameLower: friend.bakeryName.toLowerCase(),
          fullTagLower: friend.fullTag.toLowerCase(),
          normalizedName: friend.bakeryName.toLowerCase(),
          normalizedFullTag: friend.fullTag.toLowerCase(),
          cityCode: friend.cityCode,
          level: friend.level,
          visibility: 'public',
          rankTier: fallbackRanked.rankTier,
          rankDivision: fallbackRanked.rankDivision,
          lp: fallbackRanked.lp,
          eloRating: fallbackRanked.eloRating,
          wins: fallbackRanked.wins,
          losses: fallbackRanked.losses,
          presenceStatus: 'online',
          lastActiveAt: Date.now(),
          avatarPreset: deriveDefaultAvatarPreset(friend.fullTag),
          updatedAt: friend.addedAt,
        };
        const presence = resolvePresenceMeta(
          friendProfile.presenceStatus,
          friendProfile.lastActiveAt,
          friend.friendUid,
        );
        return { friend, friendProfile, presence };
      })
      .sort((a, b) => {
        const diff = rankOrder[a.presence.effective] - rankOrder[b.presence.effective];
        if (diff !== 0) return diff;
        return b.friend.addedAt - a.friend.addedAt;
      });
  }, [friends, liveProfilesMap, isEn]);

  const onlineFriendsCount = useMemo(
    () => sortedFriendsWithMeta.filter((f) => f.presence.effective === 'online').length,
    [sortedFriendsWithMeta],
  );

  const triggerDuelInvite = (profile: BakeryIdentityProfile) => {
    soundEngine.playUiStart();
    if (onInviteToDuel) {
      onInviteToDuel(profile);
      return;
    }
    if (onStartChefDuel) {
      onStartChefDuel({
        uid: profile.uid,
        bakeryName: profile.bakeryName,
        tagCode: profile.tagCode,
        fullTag: profile.fullTag,
        cityCode: profile.cityCode,
        level: profile.level,
        rankTier: profile.rankTier,
        rankDivision: profile.rankDivision,
        lp: profile.lp,
        eloRating: profile.eloRating,
        wins: profile.wins,
        losses: profile.losses,
      });
    }
  };

  const handleSaveOwnAvatarFromModal = async (next: PlayerAvatarConfig): Promise<boolean> => {
    if (onOwnAvatarUpdated) {
      const ok = await onOwnAvatarUpdated(next);
      if (ok) {
        setSelectedProfileModal((curr) =>
          curr && curr.uid === selfUid
            ? { ...curr, avatarUrl: next.avatarUrl || undefined, avatarPreset: next.avatarPreset }
            : curr,
        );
      }
      return ok;
    }
    const res = await bakeryDirectoryService.updatePlayerAvatar(accountId, next);
    if (res.ok) {
      setSelectedProfileModal((curr) =>
        curr && curr.uid === selfUid
          ? { ...curr, avatarUrl: next.avatarUrl || undefined, avatarPreset: next.avatarPreset }
          : curr,
      );
    }
    return res.ok;
  };

  const handleSaveOwnTitleFromModal = async (titleId: BakeryTitleId): Promise<boolean> => {
    setLocalEquippedTitle(titleId);
    setSelectedProfileModal((curr) =>
      curr && curr.uid === selfUid ? { ...curr, equippedTitle: titleId } : curr,
    );
    if (onOwnTitleUpdated) {
      return await onOwnTitleUpdated(titleId);
    }
    const res = await bakeryDirectoryService.updateEquippedTitle(accountId, titleId);
    return res.ok;
  };

  const handleSaveOwnFrameFromModal = async (frameId: BakeryAvatarFrameId): Promise<boolean> => {
    setLocalEquippedFrame(frameId);
    setSelectedProfileModal((curr) =>
      curr && curr.uid === selfUid ? { ...curr, equippedFrame: frameId } : curr,
    );
    if (onOwnFrameUpdated) {
      return await onOwnFrameUpdated(frameId);
    }
    const res = await bakeryDirectoryService.updateEquippedFrame(accountId, frameId);
    return res.ok;
  };

  const handleClaimSeasonTierReward = async (tier: BakeryRankTier) => {
    const res = await seasonRewardsService.claimLeagueReward(accountId, tier, {
      rankTier: ownRanked.rankTier,
      rankDivision: ownRanked.rankDivision,
    });
    setSeasonProgress(res.record);
    if (res.claimed) {
      if (res.rewardCoins > 0) {
        onClaimSeasonLeagueReward?.(res.rewardCoins);
      }
      showToast(
        'success',
        isEn
          ? `Season 1 reward claimed! +${res.rewardCoins.toLocaleString()} coins & exclusive frame`
          : `¡Recompensa de Temporada 1 cobrada! +${res.rewardCoins.toLocaleString()} monedas y marco exclusivo`,
        {
          subtitle: res.syncedToCloud
            ? isEn
              ? 'Saved in Firestore. Equip your new frame anytime!'
              : 'Guardado en Firestore. ¡Equipa tu nuevo marco cuando quieras!'
            : isEn
              ? 'Saved locally to your bakery.'
              : 'Guardado en tu panadería.',
        },
      );
    }
  };

  const handleClaimWeekendCupMilestone = async (milestoneId: WeekendCupMilestoneId) => {
    const res = await weekendCupEventService.claimMilestone(accountId, milestoneId);
    setWeekendCupProgress(res.record);
    if (res.claimed) {
      onClaimWeekendCupReward?.(res.rewardCoins, res.blueprintItems, res.unlockedFrameId);
      showToast(
        'success',
        isEn
          ? `Golden Hearth Cup reward claimed! +$${res.rewardCoins.toLocaleString()} & premium blueprints`
          : `¡Recompensa de Copa Horno Dorado cobrada! +$${res.rewardCoins.toLocaleString()} y planos premium`,
        {
          subtitle: res.unlockedFrameId
            ? isEn
              ? 'Golden Cup Frame unlocked! Saved in your Bakery Warehouse & Firestore.'
              : '¡Marco Copa Horno Dorado desbloqueado! Planos listos en tu Almacén.'
            : isEn
              ? 'Blueprints delivered straight to your Bakery Warehouse.'
              : 'Planos entregados directo en el Almacén de tu panadería.',
        },
      );
    }
  };

  const handleRematchFromHistory = (entry: DuelHistoryEntry) => {
    const live = liveProfilesMap[entry.rivalUid];
    if (live) {
      triggerDuelInvite(live);
      return;
    }
    const fallbackStats = deriveRivalRankedStats(level, entry.rivalTagCode.charCodeAt(0) || 2);
    const lowerName = entry.rivalBakeryName.toLowerCase();
    const target: BakeryIdentityProfile = {
      uid: entry.rivalUid,
      bakeryName: entry.rivalBakeryName,
      tagCode: entry.rivalTagCode,
      fullTag: entry.rivalFullTag,
      bakeryNameLower: lowerName,
      fullTagLower: entry.rivalFullTag.toLowerCase(),
      normalizedName: lowerName,
      normalizedFullTag: entry.rivalFullTag.toLowerCase(),
      cityCode: entry.cityCode || cityCode,
      level,
      visibility: 'public',
      rankTier: fallbackStats.rankTier,
      rankDivision: fallbackStats.rankDivision,
      lp: fallbackStats.lp,
      eloRating: fallbackStats.eloRating,
      wins: fallbackStats.wins,
      losses: fallbackStats.losses,
      presenceStatus: 'online',
      lastActiveAt: Date.now(),
      avatarUrl: entry.rivalAvatarUrl || undefined,
      avatarPreset: entry.rivalAvatarPreset,
      updatedAt: Date.now(),
    };
    triggerDuelInvite(target);
  };

  const handleClaimDailyMission = async (missionId: DailyDuelMissionId) => {
    if (claimingMissionId) return;
    setClaimingMissionId(missionId);
    soundEngine.playUiTap();
    try {
      const res = await duelMissionsService.claimMissionReward(accountId, missionId);
      setDailyMissionsRecord(res.record);
      if (res.claimed) {
        soundEngine.playUiStart();
        setDuelReputation((prev) => prev + res.rewardReputation);
        onClaimDailyDuelMissionReward?.(res.rewardMoney, res.rewardReputation);
        showToast(
          'success',
          isEn
            ? `Mission reward claimed! +$${res.rewardMoney} & +${res.rewardReputation} Rep`
            : `¡Recompensa cobrada! +$${res.rewardMoney} y +${res.rewardReputation} Rep`,
          {
            subtitle: res.syncedToCloud
              ? isEn
                ? 'Synced to Cloud Firestore.'
                : 'Sincronizado en Cloud Firestore.'
              : isEn
                ? 'Saved to your bakery ledger.'
                : 'Guardado en tu panadería.',
          },
        );
      }
    } finally {
      setClaimingMissionId(null);
    }
  };

  const selectedModalTargetProfile = useMemo<BakeryIdentityProfile | null>(() => {
    if (!selectedProfileModal) return null;
    const live = liveProfilesMap[selectedProfileModal.uid];
    if (live) return live;
    const fromLadder = fullRankedLadder.find((e) => e.profile.uid === selectedProfileModal.uid);
    if (fromLadder) return fromLadder.profile;
    return {
      uid: selectedProfileModal.uid,
      bakeryName: selectedProfileModal.bakeryName,
      tagCode: selectedProfileModal.tagCode,
      fullTag: selectedProfileModal.fullTag,
      bakeryNameLower: selectedProfileModal.bakeryName.toLowerCase(),
      fullTagLower: selectedProfileModal.fullTag.toLowerCase(),
      normalizedName: selectedProfileModal.bakeryName.toLowerCase(),
      normalizedFullTag: selectedProfileModal.fullTag.toLowerCase(),
      cityCode: selectedProfileModal.cityCode,
      level: selectedProfileModal.level,
      visibility: 'public',
      rankTier: selectedProfileModal.rankTier,
      rankDivision: selectedProfileModal.rankDivision,
      lp: selectedProfileModal.lp,
      eloRating: selectedProfileModal.eloRating,
      wins: selectedProfileModal.wins,
      losses: selectedProfileModal.losses,
      presenceStatus: selectedProfileModal.presenceStatus ?? 'online',
      lastActiveAt: Date.now(),
      avatarUrl: selectedProfileModal.avatarUrl,
      avatarPreset: selectedProfileModal.avatarPreset,
      updatedAt: Date.now(),
    };
  }, [selectedProfileModal, liveProfilesMap, fullRankedLadder]);

  const ownTierIdx = RANK_TIER_ORDER.indexOf(ownRanked.rankTier);

  return (
    <div
      className="fixed inset-0 z-40 flex h-[100dvh] w-full items-center justify-center overflow-y-auto overscroll-contain bg-[#241108]/75 px-2.5 py-[max(0.75rem,env(safe-area-inset-top))] sm:p-4"
      onClick={onClose}
    >
      {/* Toast flotante visible por encima del modal */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="status"
            aria-live="polite"
            onClick={(e) => e.stopPropagation()}
            className={`fixed top-3 left-1/2 z-50 flex w-[calc(100vw-1.5rem)] max-w-[430px] -translate-x-1/2 items-start gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 shadow-[0_14px_32px_rgba(24,10,4,0.42)] backdrop-blur-xs ${
              toast.tone === 'success'
                ? 'border-[#10b981] bg-[#ecfdf5]/98 text-[#064e3b]'
                : toast.tone === 'info'
                  ? 'border-[#f59e0b] bg-[#fffbeb]/98 text-[#78350f]'
                  : 'border-[#ef4444] bg-[#fef2f2]/98 text-[#7f1d1d]'
            }`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                toast.tone === 'success'
                  ? 'bg-[#10b981] text-white'
                  : toast.tone === 'info'
                    ? 'bg-[#f59e0b] text-white'
                    : 'bg-[#ef4444] text-white'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : toast.tone === 'info' ? (
                <UserCheck className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold leading-snug sm:text-[13px]">
                {toast.message}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 truncate text-[11px] font-semibold opacity-85">
                  {toast.subtitle}
                </p>
              )}
              {toast.showFriendsShortcut && activeTab !== 'friends' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setActiveTab('friends');
                    dismissToast();
                  }}
                  className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#059669] px-2 py-0.5 text-[10.5px] font-extrabold text-white shadow-2xs transition-colors hover:bg-[#047857]"
                >
                  <Users className="h-3 w-3" />
                  <span>{isEn ? 'View Friends' : 'Ver Mis Amigos'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={dismissToast}
              className="shrink-0 cursor-pointer rounded-lg p-1 opacity-70 transition-opacity hover:bg-black/5 hover:opacity-100"
              aria-label={isEn ? 'Dismiss notification' : 'Cerrar aviso'}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bakery-league-modal-title"
        className="my-auto flex max-h-[min(92dvh,820px)] w-full max-w-[96vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/85 bg-[#fffcf5] text-[#361c10] shadow-[0_20px_48px_rgba(24,10,4,0.52)] sm:max-w-[640px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado compacto Liga / Clasificatoria con botón Copiar tag propio siempre accesible */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2.5 text-[#fff9ef] sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ffe9b3]/80 bg-[#f59e0b]/25 text-[#ffd54f]">
              <Trophy className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="bakery-league-modal-title"
                className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-base"
              >
                {isEn ? 'Ranked League' : 'Liga / Clasificatoria'}
              </h2>
              <p className="hidden truncate text-[10.5px] font-medium text-[#ffd54f] sm:block">
                {isEn
                  ? 'Competitive Ladder, Direct Duels & Real-Time Friends'
                  : 'Escalafón competitivo, duelos directos y amigos en tiempo real'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyOwnTag()}
              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#ffd54f]/55 bg-[#3f1909]/85 px-2.5 py-1 text-[11px] font-extrabold text-[#fde68a] transition-colors hover:bg-[#52210d]"
              title={
                isEn
                  ? `Copy your full tag (${ownFullTag})`
                  : `Copiar tu tag (${ownFullTag}) para invitar`
              }
            >
              {copiedSelfTag ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34d399]" />
                  <span className="text-[#a7f3d0]">{isEn ? 'Copied ✓' : 'Copiado ✓'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#ffd54f]" />
                  <span className="font-mono-tabular">
                    {isEn ? 'Copy' : 'Copiar'} #{ownTagDigits}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={isEn ? 'Close' : 'Cerrar'}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Close' : 'Cerrar'}</span>
            </button>
          </div>
        </div>

        {/* Pestañas fijas: Ranking (Liga), Misiones Diarias y Amigos */}
        <div className="flex shrink-0 border-b border-[#ead0a8] bg-[#fdf5e6] px-2 pt-1.5 sm:px-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setActiveTab('league');
            }}
            className={`flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-2 py-2 text-xs font-extrabold transition-colors ${
              activeTab === 'league'
                ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                : 'border-transparent text-[#855434] hover:text-[#4a200d]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{isEn ? 'Ranking' : 'Tabla / Liga'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setActiveTab('missions');
            }}
            className={`flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-2 py-2 text-xs font-extrabold transition-colors ${
              activeTab === 'missions'
                ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                : 'border-transparent text-[#855434] hover:text-[#4a200d]'
            }`}
          >
            <Target className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{isEn ? 'Daily Quests' : 'Misiones'}</span>
            {claimableMissionsCount > 0 && (
              <span className="font-mono-tabular inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#10b981] px-1.5 py-0.2 text-[10px] font-black text-white">
                {claimableMissionsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setActiveTab('friends');
            }}
            className={`flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-t-xl border-b-2 px-2 py-2 text-xs font-extrabold transition-colors ${
              activeTab === 'friends'
                ? 'border-[#b45309] bg-[#fffcf5] text-[#4a200d]'
                : 'border-transparent text-[#855434] hover:text-[#4a200d]'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{isEn ? 'Friends' : 'Amigos'}</span>
            {pendingFriendGifts.length > 0 && (
              <span
                className="font-mono-tabular inline-flex items-center gap-0.5 rounded-full bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-1.5 py-0.2 text-[10px] font-black text-white shadow-2xs"
                title={
                  isEn
                    ? `${pendingFriendGifts.length} pending friend gift(s)`
                    : `${pendingFriendGifts.length} regalo(s) de amigos por reclamar`
                }
              >
                <Gift className="h-2.5 w-2.5" />
                {pendingFriendGifts.length}
              </span>
            )}
            <span
              className={`font-mono-tabular inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-black transition-colors ${
                incomingFriendRequests.length > 0
                  ? 'bg-[#ef4444] text-white'
                  : recentlyAddedUids.size > 0
                    ? 'bg-[#10b981] text-white'
                    : 'bg-[#f3dec0] text-[#5a2e16]'
              }`}
            >
              {friends.length}
            </span>
          </button>
        </div>

        {/* Estado activo de Matchmaking fijado arriba mientras busca rival (siempre visible sin recortes) */}
        {matchmakingState &&
          matchmakingState.status !== 'idle' &&
          onStartRankedMatchmaking &&
          onCancelRankedMatchmaking && (
            <div className="shrink-0 border-b border-[#ead0a8] bg-[#fff5e1] px-3 py-2 sm:px-4">
              <RankedMatchmakingCard
                state={matchmakingState}
                rankTier={ownRanked.rankTier}
                rankDivision={ownRanked.rankDivision}
                eloRating={ownRanked.eloRating}
                lang={lang}
                onStartSearch={() => {
                  soundEngine.playUiStart();
                  onStartRankedMatchmaking();
                }}
                onCancelSearch={() => {
                  soundEngine.playUiTap();
                  onCancelRankedMatchmaking();
                }}
                onPlayGhostChef={onStartChefDuel ? handlePlayQuickGhostChef : undefined}
                ownFullTag={ownFullTag}
                ownTagCode={ownTagDigits}
                copiedOwnTag={copiedSelfTag}
                onCopyOwnTag={() => void handleCopyOwnTag()}
              />
            </div>
          )}

        {/* Barra compacta siempre visible en la parte superior de la pestaña "Amigos" */}
        {activeTab === 'friends' && (
          <div className="shrink-0 border-b border-[#ead0a8] bg-gradient-to-r from-[#fff6e3] via-[#fffaf0] to-[#fff6e3] px-3 py-2.5 sm:px-4">
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                void handleQuickAddByTag();
              }}
              className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap"
            >
              <div className="relative min-w-[170px] flex-1">
                <input
                  ref={quickTagInputRef}
                  type="text"
                  value={quickFriendTagInput}
                  onChange={(e) => {
                    setQuickFriendTagInput(e.target.value);
                    if (quickAddFeedback) setQuickAddFeedback(null);
                  }}
                  placeholder={
                    isEn ? 'Ex: PanaderíaSol#1234 or #1234' : 'Ej: PanaderíaSol#1234 o #1234'
                  }
                  aria-label={
                    isEn ? 'Enter friend bakery tag' : 'Ingresar tag de panadería amiga'
                  }
                  className="min-h-[40px] w-full rounded-xl border border-[#d4a359] bg-white px-3 py-1.5 pr-8 text-xs font-bold text-[#361c10] placeholder-[#9c704c] focus:border-[#b45309] focus:outline-none"
                />
                {quickFriendTagInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickFriendTagInput('');
                      setQuickAddFeedback(null);
                      quickTagInputRef.current?.focus();
                    }}
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-[#8c5a32] hover:bg-[#f5e3c8]"
                    aria-label={isEn ? 'Clear input' : 'Limpiar campo'}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handlePasteFriendTag()}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-[#d4a359] bg-[#fff4de] px-3 py-1.5 text-xs font-extrabold text-[#5c2c10] transition-colors hover:bg-[#fde6be]"
                title={
                  isEn
                    ? 'Paste copied tag from clipboard'
                    : 'Pegar tag copiado del portapapeles'
                }
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-[#b45309]" />
                <span>{isEn ? 'Paste' : 'Pegar'}</span>
              </button>

              <button
                type="submit"
                disabled={isAddingByQuickTag}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {isAddingByQuickTag ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" />
                )}
                <span>{isEn ? 'Add' : 'Agregar'}</span>
              </button>
            </form>

            {/* Fila compacta para copiar mensaje de invitación listo para WhatsApp o chat */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#ead0a8]/70 pt-2">
              <span className="min-w-0 truncate text-[11px] font-semibold text-[#6b3410]">
                {isEn ? 'Invite by WhatsApp / Chat:' : 'Invita por WhatsApp o chat:'}{' '}
                <strong className="font-mono-tabular text-[#361c10]">{ownFullTag}</strong>
              </span>
              <button
                type="button"
                onClick={() => void handleCopyInviteMessage()}
                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1 text-[11.5px] font-extrabold transition-colors ${
                  copiedInviteMsg
                    ? 'border-[#10b981] bg-[#ecfdf5] text-[#047857]'
                    : 'border-[#d4a359] bg-white text-[#5c2c10] hover:bg-[#fff0d4]'
                }`}
              >
                {copiedInviteMsg ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    <span>{isEn ? 'Invite copied ✓' : '¡Invitación copiada ✓!'}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-[#b45309]" />
                    <span>{isEn ? 'Copy invitation' : 'Copiar invitación'}</span>
                  </>
                )}
              </button>
            </div>

            {quickAddFeedback && (
              <div
                className={`mt-1.5 flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                  quickAddFeedback.tone === 'success'
                    ? 'border-[#10b981]/60 bg-[#ecfdf5] text-[#047857]'
                    : quickAddFeedback.tone === 'error'
                      ? 'border-[#f87171]/60 bg-[#fef2f2] text-[#b91c1c]'
                      : 'border-[#f59e0b]/55 bg-[#fffbeb] text-[#92400e]'
                }`}
              >
                {quickAddFeedback.tone === 'success' && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                )}
                <span>{quickAddFeedback.text}</span>
              </div>
            )}
          </div>
        )}

        {/* Contenido principal con scroll limpio */}
        <div className="bakery-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
          {/* Banner de error de red amigable */}
          {networkError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/60 bg-[#fffbeb] px-3 py-2 text-xs font-semibold text-[#92400e]"
            >
              <div className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0 text-[#d97706]" />
                <span>{networkError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  void loadFriendsList();
                  void runSearch(searchInput);
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#d97706]/40 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#92400e] hover:bg-[#fef3c7]"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{isEn ? 'Retry' : 'Reintentar'}</span>
              </button>
            </div>
          )}

          {activeTab === 'league' ? (
            <>
              {/* Tarjeta del jugador + Matchmaking Rápido dentro de Tabla / Liga para máximo espacio vertical */}
              <div className="flex flex-col gap-2 rounded-xl border border-[#ead0a8] bg-gradient-to-r from-[#fff5e1] via-[#fffaf0] to-[#fff2d6] p-2.5 sm:p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BakeryAvatar
                      bakeryName={ownDisplayName}
                      avatarUrl={effectiveOwnAvatarUrl}
                      avatarPreset={effectiveOwnAvatarPreset}
                      frameId={effectiveOwnEquippedFrame}
                      size="md"
                      showPresenceDot="online"
                      onClick={openOwnProfileModal}
                      title={
                        isEn
                          ? 'View your profile, change photo & see achievements'
                          : 'Ver tu perfil, cambiar foto y consultar logros'
                      }
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openOwnProfileModal}
                          className="cursor-pointer truncate text-left text-xs font-extrabold text-[#361c10] hover:underline sm:text-sm"
                        >
                          {ownDisplayName}
                        </button>
                        <span className="font-mono-tabular text-xs font-black text-[#b45309] sm:text-sm">
                          #{ownTagDigits}
                        </span>
                        {ownLadderPosition !== null && (
                          <span className="font-mono-tabular inline-flex items-center gap-0.5 text-[11px] font-black text-[#92400e]">
                            · #{ownLadderPosition}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={openOwnProfileModal}
                        className="mt-0.5 flex cursor-pointer flex-wrap items-center gap-1.5 text-left text-[10.5px] font-extrabold hover:underline"
                      >
                        <span className={getBakeryTitleMeta(effectiveOwnEquippedTitle).accentLight}>
                          «{formatBakeryTitleLabel(effectiveOwnEquippedTitle, lang)}»
                        </span>
                        <span className="font-semibold text-[#9a6b48]">
                          · {isEn ? 'Profile & photo' : 'Perfil y foto'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="font-mono-tabular inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#10b981]/45 bg-[#ecfdf5] px-2 py-1 text-[11px] font-extrabold text-[#047857]"
                      title={isEn ? 'Your Chef Duel Reputation' : 'Tu Reputación en Duelos Chef'}
                    >
                      <Award className="h-3.5 w-3.5 text-[#059669]" />
                      <span>{duelReputation} Rep</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleCopyInviteMessage()}
                      className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                        copiedInviteMsg
                          ? 'border-[#10b981] bg-[#ecfdf5] text-[#047857]'
                          : 'border-[#d99d4e]/70 bg-white text-[#5c2c10] hover:bg-[#fff0d4]'
                      }`}
                      title={
                        isEn
                          ? 'Copy ready-to-send WhatsApp/chat invitation with your tag and game link'
                          : 'Copiar mensaje de invitación para WhatsApp o chat con tu tag y enlace'
                      }
                    >
                      {copiedInviteMsg ? (
                        <>
                          <Check className="h-3 w-3 text-[#059669]" />
                          <span>{isEn ? 'Copied ✓' : 'Copiada ✓'}</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3 w-3 text-[#b45309]" />
                          <span>{isEn ? 'Copy invite' : 'Copiar invitación'}</span>
                        </>
                      )}
                    </button>

                    {onOpenEditIdentity && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          onOpenEditIdentity();
                        }}
                        className="flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#d99d4e]/60 bg-[#fff5e3] px-2 py-1 text-[11px] font-bold text-[#6b3410] transition-colors hover:bg-[#ffe8c2]"
                        title={
                          isEn
                            ? 'Edit name or 4-digit code'
                            : 'Editar nombre o código de 4 dígitos'
                        }
                      >
                        <Pencil className="h-3 w-3 text-[#b45309]" />
                        <span>{isEn ? 'Edit' : 'Editar'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#e5c290]/85 bg-white/90 px-2.5 py-1.5">
                  <RankProgressStrip
                    tier={ownRanked.rankTier}
                    division={ownRanked.rankDivision}
                    lp={ownRanked.lp}
                    eloRating={ownRanked.eloRating}
                    wins={ownRanked.wins}
                    losses={ownRanked.losses}
                    lang={lang}
                    compact
                  />
                </div>

                {matchmakingState &&
                  matchmakingState.status === 'idle' &&
                  onStartRankedMatchmaking &&
                  onCancelRankedMatchmaking && (
                    <RankedMatchmakingCard
                      state={matchmakingState}
                      rankTier={ownRanked.rankTier}
                      rankDivision={ownRanked.rankDivision}
                      eloRating={ownRanked.eloRating}
                      lang={lang}
                      onStartSearch={() => {
                        soundEngine.playUiStart();
                        onStartRankedMatchmaking();
                      }}
                      onCancelSearch={() => {
                        soundEngine.playUiTap();
                        onCancelRankedMatchmaking();
                      }}
                      onPlayGhostChef={onStartChefDuel ? handlePlayQuickGhostChef : undefined}
                      ownFullTag={ownFullTag}
                      ownTagCode={ownTagDigits}
                      copiedOwnTag={copiedSelfTag}
                      onCopyOwnTag={() => void handleCopyOwnTag()}
                    />
                  )}
              </div>

              {/* Evento Especial de Fin de Semana: Copa del Horno Dorado */}
              <WeekendCupBanner
                progress={weekendCupProgress}
                bakeryName={ownDisplayName}
                avatarUrl={effectiveOwnAvatarUrl}
                avatarPreset={effectiveOwnAvatarPreset}
                equippedFrame={effectiveOwnEquippedFrame}
                lang={lang}
                onClaimMilestone={handleClaimWeekendCupMilestone}
                onEquipFrame={async (frameId) => {
                  const ok = await handleSaveOwnFrameFromModal(frameId);
                  if (ok) {
                    showToast(
                      'success',
                      isEn ? 'Golden Hearth Cup frame equipped!' : '¡Marco Copa Horno Dorado equipado!',
                    );
                  }
                }}
              />

              {/* Banner compacto de Temporada 1: Horno Dorado con recompensas y recetas exclusivas */}
              <SeasonBannerCard
                seasonProgress={seasonProgress}
                currentTier={ownRanked.rankTier}
                bakeryName={ownDisplayName}
                avatarUrl={effectiveOwnAvatarUrl}
                avatarPreset={effectiveOwnAvatarPreset}
                equippedFrame={effectiveOwnEquippedFrame}
                lang={lang}
                vipSeasonPassActive={vipSeasonPassActive}
                claimedVipPassTiers={claimedVipPassTiers}
                onClaimTierReward={handleClaimSeasonTierReward}
                onClaimVipPassTier={onClaimVipPassTier}
                onOpenVipBoutique={onOpenVipBoutique}
                onEquipFrame={async (frameId) => {
                  const ok = await handleSaveOwnFrameFromModal(frameId);
                  if (ok) {
                    showToast(
                      'success',
                      isEn ? 'Season 1 photo frame equipped!' : '¡Marco de Temporada 1 equipado!',
                    );
                  }
                }}
              />

              {/* Selector de vista de Tabla de Posiciones: Mi División vs Top Global */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5c290] bg-[#fff5e2] p-1.5">
                <div className="flex flex-1 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setRankingScope('my_division');
                    }}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all ${
                      rankingScope === 'my_division'
                        ? 'bg-[#5a2813] text-[#fff8e7] shadow-2xs'
                        : 'text-[#6b3410] hover:bg-[#ffe8bf]/60'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                    <span className="truncate">
                      {isEn
                        ? `My Division (${getShortRankLabel(ownRanked.rankTier, ownRanked.rankDivision, lang)})`
                        : `Mi División (${getShortRankLabel(ownRanked.rankTier, ownRanked.rankDivision, lang)})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setRankingScope('global');
                    }}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-all ${
                      rankingScope === 'global'
                        ? 'bg-[#5a2813] text-[#fff8e7] shadow-2xs'
                        : 'text-[#6b3410] hover:bg-[#ffe8bf]/60'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                    <span className="truncate">{isEn ? 'Top Global' : 'Top Global'}</span>
                  </button>
                </div>
              </div>

              {/* Escalafón interactivo de las 5 ligas (en vista Top Global) o resumen de Mi División */}
              {rankingScope === 'global' ? (
                <div className="rounded-xl border border-[#e5c290] bg-[#fff9ee] p-2.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#6e3512]">
                      <Crown className="h-3.5 w-3.5 text-[#d97706]" />
                      <span>
                        {isEn ? 'Competitive League Tiers' : 'Escalafón de Ligas Competitivas'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setSelectedTierFilter('all');
                      }}
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[10.5px] font-extrabold transition-colors ${
                        selectedTierFilter === 'all'
                          ? 'bg-[#7c3512] text-[#fff8e7]'
                          : 'border border-[#e4b36f] bg-white text-[#6b3410] hover:bg-[#fff0d4]'
                      }`}
                    >
                      {isEn
                        ? `All (${fullRankedLadder.length})`
                        : `Todas (${fullRankedLadder.length})`}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                    {RANK_TIER_ORDER.map((tierId, idx) => {
                      const meta = RANK_TIERS_META[tierId];
                      const isCurrentOwn = tierId === ownRanked.rankTier;
                      const isSelected = selectedTierFilter === tierId;
                      const reached = idx <= ownTierIdx;
                      const count = tierCounts[tierId] || 0;

                      return (
                        <button
                          key={tierId}
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelectedTierFilter((prev) => (prev === tierId ? 'all' : tierId));
                          }}
                          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center transition-all ${
                            isSelected
                              ? 'border-[#b45309] bg-[#fef3c7] ring-2 ring-[#f59e0b]/45'
                              : isCurrentOwn
                                ? 'border-[#d97706] bg-white shadow-2xs'
                                : reached
                                  ? 'border-[#e5c290] bg-white/80 hover:border-[#d99b43]'
                                  : 'border-[#e8d5b9] bg-[#faf4e8]/80 opacity-85 hover:opacity-100'
                          }`}
                        >
                          <RankCrestSvg
                            tier={tierId}
                            division={tierId === 'gran_maestro' ? 'APEX' : 'I'}
                            size="xs"
                          />
                          <span className="line-clamp-1 text-[10px] font-extrabold text-[#361c10]">
                            {isEn ? meta.nameEn : meta.nameEs}
                          </span>
                          <span className="font-mono-tabular text-[9.5px] font-bold text-[#8a5632]">
                            {meta.baseElo}+ ELO · {count}
                          </span>
                          {isCurrentOwn && (
                            <span className="rounded bg-[#b45309] px-1.5 py-0.2 text-[8.5px] font-black uppercase text-white">
                              {isEn ? 'Your Tier' : 'Tu liga'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d99b43] bg-gradient-to-r from-[#fff5dc] to-[#fffaf0] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <RankCrestSvg
                      tier={ownRanked.rankTier}
                      division={ownRanked.rankDivision}
                      size="sm"
                    />
                    <div>
                      <p className="text-xs font-extrabold text-[#4a200d]">
                        {isEn
                          ? `Division ${getShortRankLabel(ownRanked.rankTier, ownRanked.rankDivision, lang)}`
                          : `División ${getShortRankLabel(ownRanked.rankTier, ownRanked.rankDivision, lang)}`}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#7a4b2a]">
                        {ownDivisionPosition !== null
                          ? isEn
                            ? `You are #${ownDivisionPosition} of ${myDivisionLadder.length} bakers in your division · Ordered by LP & ELO`
                            : `Eres #${ownDivisionPosition} de ${myDivisionLadder.length} en tu división · Ordenado por LP y ELO`
                          : isEn
                            ? 'Ordered by Rank, Division, LP & ELO'
                            : 'Ordenado por Rango, División, LP y ELO'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setRankingScope('global');
                    }}
                    className="cursor-pointer rounded-lg border border-[#d99b43] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#6b3410] hover:bg-[#fff2d6]"
                  >
                    {isEn ? 'View Global Top' : 'Ver Top Global'}
                  </button>
                </div>
              )}

              {/* Filtro rápido opcional (no obligatorio para navegar ni retar) */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Filter className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9a6b48]" />
                  <input
                    id="bakery-league-quick-filter"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Optional filter by bakery name or #0000...'
                        : 'Filtro opcional por panadería o #0000...'
                    }
                    className="h-9 w-full rounded-xl border border-[#e4b36f] bg-white pr-8 pl-8 text-xs font-semibold text-[#361c10] placeholder:font-normal placeholder:text-[#a67c5b]/80 outline-none transition-colors focus:border-[#0d9488] focus:ring-2 focus:ring-[#0d9488]/20"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        void runSearch('');
                      }}
                      className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[#8c5835] hover:bg-[#fff0d4]"
                      aria-label={isEn ? 'Clear filter' : 'Limpiar filtro'}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSearching}
                  onClick={() => {
                    soundEngine.playUiTap();
                    void runSearch(searchInput);
                  }}
                  className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#d99b43] bg-[#fff5e2] px-3 text-xs font-extrabold text-[#5c2c10] transition-colors hover:bg-[#ffe8bf] disabled:opacity-60"
                  title={isEn ? 'Refresh live ladder' : 'Actualizar clasificatoria'}
                >
                  {isSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#b45309]" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 text-[#b45309]" />
                  )}
                  <span className="hidden sm:inline">{isEn ? 'Refresh' : 'Actualizar'}</span>
                </button>
              </div>

              {/* Tabla clasificatoria en vivo */}
              {isSearching && visibleLadder.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#ead0a8] bg-[#fffaf0] py-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#d97706]" />
                  <p className="text-xs font-bold text-[#5c2c10]">
                    {isEn
                      ? 'Loading live ranked ladder...'
                      : 'Cargando clasificatoria en vivo...'}
                  </p>
                </div>
              ) : visibleLadder.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#dfb580] bg-[#fffaf0] px-4 py-7 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
                    <Search className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-extrabold text-[#4a200d]">
                    {isEn ? 'No chefs in this filter yet' : 'No hay panaderos en este filtro'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTierFilter('all');
                      setSearchInput('');
                      void runSearch('');
                    }}
                    className="mt-1 cursor-pointer rounded-xl bg-gradient-to-b from-[#d97706] to-[#b45309] px-3.5 py-1.5 text-xs font-extrabold text-white"
                  >
                    {isEn ? 'Show All Ranked Bakers' : 'Ver toda la clasificatoria'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#7a4b2a]">
                    <span>
                      {rankingScope === 'my_division'
                        ? isEn
                          ? `My Division Standings (${visibleLadder.length})`
                          : `Ranking de Mi División (${visibleLadder.length})`
                        : selectedTierFilter === 'all'
                          ? isEn
                            ? `Top Global Standings (${visibleLadder.length})`
                            : `Top Global de Obradores (${visibleLadder.length})`
                          : isEn
                            ? `${RANK_TIERS_META[selectedTierFilter].nameEn} League (${visibleLadder.length})`
                            : `Liga ${RANK_TIERS_META[selectedTierFilter].nameEs} (${visibleLadder.length})`}
                    </span>
                    <span className="text-[10px] font-semibold text-[#9a6b48]">
                      {isEn ? 'Tap any photo for ELO & badges' : 'Toca una foto para ver perfil y logros'}
                    </span>
                  </div>

                  {visibleLadder.map(({ profile: item, isSelf: isSelfRow, globalRank }, visibleIdx) => {
                    const displayRank =
                      rankingScope === 'my_division' ? visibleIdx + 1 : globalRank;
                    const isAlreadyFriend =
                      !isSelfRow &&
                      (friendUidSet.has(item.uid) ||
                        friendUidSet.has(item.fullTag.toLowerCase()));
                    const isAddingThis = addingUids.has(item.uid);
                    const isJustAdded = recentlyAddedUids.has(item.uid);
                    const presence = resolvePresenceMeta(
                      item.presenceStatus,
                      item.lastActiveAt,
                      item.uid,
                    );
                    const itemTitleId = isSelfRow
                      ? effectiveOwnEquippedTitle
                      : item.equippedTitle ?? DEFAULT_EQUIPPED_TITLE;
                    const itemTitleMeta = getBakeryTitleMeta(itemTitleId);

                    const rankMedalClass =
                      displayRank === 1
                        ? 'border-[#f59e0b] bg-gradient-to-b from-[#fef08a] to-[#f59e0b] text-[#451a03]'
                        : displayRank === 2
                          ? 'border-[#94a3b8] bg-gradient-to-b from-[#f1f5f9] to-[#cbd5e1] text-[#1e293b]'
                          : displayRank === 3
                            ? 'border-[#c26d35] bg-gradient-to-b from-[#fed7aa] to-[#d97706] text-[#431407]'
                            : 'border-[#e5c290] bg-[#fff5e2] text-[#6b3410]';

                    return (
                      <div
                        key={item.uid}
                        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 shadow-2xs transition-colors sm:flex-nowrap ${
                          isSelfRow
                            ? 'border-[#d97706] bg-gradient-to-r from-[#fff8e6] via-[#fffdf7] to-[#fff5dc]'
                            : isJustAdded
                              ? 'border-[#10b981]/70 bg-[#f0fdf7]'
                              : 'border-[#e5c290] bg-white hover:border-[#d99b43]'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          {/* Posición #1, #2, #3... */}
                          <span
                            className={`font-mono-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-black shadow-2xs ${rankMedalClass}`}
                          >
                            #{displayRank}
                          </span>

                          {/* Avatar clicable */}
                          <BakeryAvatar
                            bakeryName={item.bakeryName}
                            avatarUrl={isSelfRow ? effectiveOwnAvatarUrl : item.avatarUrl}
                            avatarPreset={
                              isSelfRow ? effectiveOwnAvatarPreset : item.avatarPreset
                            }
                            frameId={
                              isSelfRow ? effectiveOwnEquippedFrame : item.equippedFrame
                            }
                            size="sm"
                            showPresenceDot={presence.effective}
                            onClick={() => openOtherProfileModal(item)}
                            title={
                              isEn
                                ? `Inspect ${item.bakeryName}'s profile, ELO & achievements`
                                : `Ver perfil, ELO y logros de ${item.bakeryName}`
                            }
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openOtherProfileModal(item)}
                                className="truncate text-left text-xs font-extrabold text-[#361c10] hover:underline sm:text-sm cursor-pointer"
                              >
                                {item.bakeryName}
                              </button>
                              <span className="font-mono-tabular text-[11px] font-black text-[#b45309]">
                                #{item.tagCode}
                              </span>
                              {isSelfRow && (
                                <span className="rounded bg-[#b45309] px-1.5 py-0.2 text-[9.5px] font-black uppercase text-white">
                                  {isEn ? 'You' : 'Tú'}
                                </span>
                              )}
                            </div>

                            {/* Título equipado visible debajo del nombre */}
                            <p
                              className={`truncate text-[10px] font-extrabold leading-tight ${itemTitleMeta.accentLight}`}
                            >
                              «{formatBakeryTitleLabel(itemTitleId, lang)}»
                            </p>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-semibold text-[#7a4b2a]">
                              <span className="inline-flex items-center gap-1 font-bold text-[#92400e]">
                                <RankCrestSvg
                                  tier={item.rankTier}
                                  division={item.rankDivision}
                                  size="xs"
                                />
                                <span>
                                  {getShortRankLabel(item.rankTier, item.rankDivision, lang)}
                                </span>
                                <span className="font-mono-tabular text-[#6b3410]">
                                  · {item.lp} LP · {item.eloRating} ELO
                                </span>
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular text-[#5a2e16]">
                                {item.wins}V-{item.losses}D
                              </span>
                              <span className="hidden sm:inline">·</span>
                              <span className="hidden items-center gap-1 sm:inline-flex">
                                <Globe className="h-3 w-3 text-[#b45309]" />
                                {formatCityBadge(item.cityCode)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isSelfRow ? (
                            <button
                              type="button"
                              onClick={openOwnProfileModal}
                              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#d97706] bg-[#fff5e2] px-2.5 py-1.5 text-xs font-extrabold text-[#6b3410] transition-colors hover:bg-[#ffe8bf]"
                            >
                              <Award className="h-3.5 w-3.5 text-[#b45309]" />
                              <span>{isEn ? 'Profile & Badges' : 'Perfil y logros'}</span>
                            </button>
                          ) : (
                            <>
                              {(onInviteToDuel || onStartChefDuel) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    runWithTapGuard(
                                      `invite_league_${item.uid}`,
                                      () => triggerDuelInvite(item),
                                      350,
                                    )
                                  }
                                  className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2.5 py-1.5 text-xs font-extrabold text-[#361c10] shadow-2xs transition-colors hover:brightness-105"
                                  title={
                                    isEn
                                      ? 'Challenge to Ranked Duel'
                                      : 'Retar a Duelo Competitivo'
                                  }
                                >
                                  <Swords className="h-3.5 w-3.5" />
                                  <span>{isEn ? 'Duel' : 'Retar'}</span>
                                </button>
                              )}

                              {isAlreadyFriend || recentlyAddedUids.has(item.uid) ? (
                                <button
                                  type="button"
                                  onClick={() => handleAlreadyAddedNotice(item)}
                                  className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#10b981]/65 bg-[#ecfdf5] px-2.5 py-1.5 text-xs font-extrabold text-[#047857] transition-colors hover:bg-[#d1fae5]"
                                  title={
                                    isEn
                                      ? 'Already in your friends list'
                                      : 'Ya está en tu lista de amigos'
                                  }
                                >
                                  <UserCheck className="h-3.5 w-3.5" />
                                  <span>
                                    {recentlyAddedUids.has(item.uid)
                                      ? isEn
                                        ? 'Added ✓!'
                                        : '¡Agregado ✓!'
                                      : isEn
                                        ? 'Added ✓'
                                        : 'Amigo ✓'}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isAddingThis}
                                  aria-busy={isAddingThis}
                                  onClick={() =>
                                    runWithTapGuard(
                                      `add_friend_${item.uid}`,
                                      () => void handleAddFriend(item),
                                      350,
                                    )
                                  }
                                  className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-all hover:from-[#22d695] hover:to-[#0d9468] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
                                >
                                  {isAddingThis ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <UserPlus className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {isAddingThis
                                      ? isEn
                                        ? 'Adding...'
                                        : 'Agregando...'
                                      : isEn
                                        ? '+ Add'
                                        : '+ Agregar'}
                                  </span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : activeTab === 'missions' ? (
            /* Pestaña Misiones Diarias Competitivas (3 misiones sincronizadas en Firestore) */
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5c290] bg-gradient-to-r from-[#fff5de] to-[#fffaf0] px-3.5 py-2.5">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#4a200d]">
                    {isEn ? 'Daily Duel Missions' : 'Misiones Diarias de Duelo'}
                  </h3>
                  <p className="text-[11px] font-semibold text-[#7a4b2a]">
                    {isEn
                      ? 'Complete ranked duels to earn coins & Reputation. Resets daily.'
                      : 'Completa duelos clasificatorios para ganar monedas y Reputación. Se renuevan cada día.'}
                  </p>
                </div>
                <span className="font-mono-tabular rounded-lg border border-[#d99b43]/60 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#6b3410]">
                  {dailyMissionsRecord.dateKey}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {evaluatedDailyMissions.map((mission) => {
                  const pct = Math.min(
                    100,
                    Math.round((mission.current / Math.max(1, mission.target)) * 100),
                  );
                  const isClaimingThis = claimingMissionId === mission.id;

                  return (
                    <div
                      key={mission.id}
                      className={`flex flex-col gap-2.5 rounded-xl border p-3 shadow-2xs transition-colors ${
                        mission.canClaim
                          ? 'border-[#10b981] bg-gradient-to-r from-[#ecfdf5] via-[#ffffff] to-[#f0fdf4]'
                          : mission.isClaimed
                            ? 'border-[#d6c2a5] bg-[#faf5ec]/80 opacity-85'
                            : 'border-[#e5c290] bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                              mission.isCompleted
                                ? 'border-[#10b981]/60 bg-[#d1fae5] text-[#047857]'
                                : 'border-[#f59e0b]/45 bg-[#fef3c7] text-[#b45309]'
                            }`}
                          >
                            {mission.isClaimed ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : mission.canClaim ? (
                              <Gift className="h-4 w-4" />
                            ) : (
                              <Target className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-[#361c10] sm:text-sm">
                              {isEn ? mission.titleEn : mission.titleEs}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-[#7a4b2a]">
                              {isEn ? mission.descEn : mission.descEs}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
                              <span className="font-mono-tabular inline-flex items-center gap-1 text-[#b45309]">
                                <Coins className="h-3.5 w-3.5 text-[#d97706]" />
                                +${mission.rewardMoney}
                              </span>
                              <span className="text-[#d6b68c]">·</span>
                              <span className="font-mono-tabular inline-flex items-center gap-1 text-[#047857]">
                                <Award className="h-3.5 w-3.5 text-[#059669]" />
                                +{mission.rewardReputation} Rep
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {mission.isClaimed ? (
                            <span className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#10b981]/45 bg-[#ecfdf5] px-3 py-1.5 text-xs font-extrabold text-[#047857]">
                              <Check className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Claimed ✓' : 'Cobrada ✓'}</span>
                            </span>
                          ) : mission.canClaim ? (
                            <button
                              type="button"
                              disabled={isClaimingThis}
                              onClick={() =>
                                runWithTapGuard(
                                  `claim_mission_${mission.id}`,
                                  () => void handleClaimDailyMission(mission.id),
                                  350,
                                )
                              }
                              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-3.5 py-1.5 text-xs font-black text-white shadow-2xs transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
                            >
                              {isClaimingThis ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Gift className="h-3.5 w-3.5" />
                              )}
                              <span>{isEn ? 'Claim' : 'Reclamar'}</span>
                            </button>
                          ) : (
                            <span className="font-mono-tabular inline-flex min-h-[34px] items-center rounded-xl border border-[#e5c290] bg-[#fff9ee] px-3 py-1.5 text-xs font-extrabold text-[#7a4b2a]">
                              {mission.current}/{mission.target}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f0dec0]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              mission.isCompleted ? 'bg-[#10b981]' : 'bg-[#d97706]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular shrink-0 text-[10.5px] font-extrabold text-[#6b3410]">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Acceso directo a títulos equipables en el perfil */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d99b43]/70 bg-[#fff9ee] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#d97706]" />
                  <div>
                    <p className="text-xs font-extrabold text-[#4a200d]">
                      {isEn
                        ? `Equipped Title: «${formatBakeryTitleLabel(effectiveOwnEquippedTitle, lang)}»`
                        : `Título equipado: «${formatBakeryTitleLabel(effectiveOwnEquippedTitle, lang)}»`}
                    </p>
                    <p className="text-[10.5px] font-medium text-[#7a4b2a]">
                      {isEn
                        ? 'Unlock & equip new competitive titles from your Baker Profile.'
                        : 'Desbloquea y equipa nuevos títulos competitivos desde tu Perfil de Panadero.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openOwnProfileModal}
                  className="cursor-pointer rounded-xl border border-[#d97706] bg-white px-3 py-1.5 text-xs font-extrabold text-[#6b3410] transition-colors hover:bg-[#fff0d4]"
                >
                  {isEn ? 'Choose Title' : 'Cambiar título'}
                </button>
              </div>
            </div>
          ) : (
            /* Pestaña Mis Amigos guardados en Firestore + Solicitudes pendientes + Jugadores recientes */
            <div className="flex flex-col gap-3">
              {/* Solicitudes de amistad entrantes en tiempo real (Firestore onSnapshot) */}
              {incomingFriendRequests.length > 0 && (
                <div className="flex flex-col gap-2 rounded-xl border border-[#10b981]/55 bg-[#ecfdf5]/85 p-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-xs font-extrabold text-[#065f46]">
                      {isEn
                        ? `Incoming Friend Requests (${incomingFriendRequests.length})`
                        : `Solicitudes de amistad (${incomingFriendRequests.length})`}
                    </span>
                  </div>
                  {incomingFriendRequests.map((req) => {
                    const isBusy = processingRequestId === req.friendshipId;
                    return (
                      <div
                        key={req.friendshipId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#10b981]/40 bg-white px-3 py-2 sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-extrabold text-[#1f2937] sm:text-sm">
                            {req.fromBakeryName}{' '}
                            <span className="font-mono-tabular text-[#047857]">
                              #{req.fromTagCode}
                            </span>
                          </p>
                          <p className="text-[10.5px] font-semibold text-[#4b5563]">
                            {isEn ? `Level ${req.fromLevel}` : `Nivel ${req.fromLevel}`}
                            {' · '}
                            {formatCityBadge(req.fromCityCode)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingRequestId(req.friendshipId);
                              try {
                                if (onDeclineFriendRequest) {
                                  await onDeclineFriendRequest(req);
                                } else {
                                  await bakeryDirectoryService.declineIncomingFriendRequest(
                                    req.fromUid,
                                  );
                                }
                              } finally {
                                setProcessingRequestId(null);
                              }
                            }}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-[#e05b4f]/40 bg-[#fff5f5] px-2.5 py-1 text-xs font-bold text-[#b42c22] hover:bg-[#ffe4e1] disabled:opacity-55"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Decline' : 'Rechazar'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setProcessingRequestId(req.friendshipId);
                              try {
                                if (onAcceptFriendRequest) {
                                  await onAcceptFriendRequest(req);
                                } else {
                                  await bakeryDirectoryService.acceptIncomingFriendRequest(
                                    accountId,
                                    req,
                                  );
                                }
                              } finally {
                                setProcessingRequestId(null);
                              }
                            }}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-3 py-1 text-xs font-extrabold text-white shadow-2xs hover:brightness-105 disabled:opacity-55"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            <span>{isEn ? 'Accept' : 'Aceptar'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Regalos diarios pendientes de amigos (sincronizados en vivo con Firestore) */}
              {pendingFriendGifts.length > 0 && (
                <div className="flex flex-col gap-2 rounded-2xl border-2 border-[#f59e0b]/75 bg-gradient-to-br from-[#fffbeb] via-[#fef3c7] to-[#fde68a]/65 p-3 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Gift className="h-4 w-4 shrink-0 text-[#b45309]" />
                      <span className="text-xs font-black uppercase tracking-wide text-[#78350f]">
                        {isEn
                          ? `Pending Friend Gifts (${pendingFriendGifts.length})`
                          : `Regalos de amigos pendientes (${pendingFriendGifts.length})`}
                      </span>
                    </div>
                    {pendingFriendGifts.length > 1 && onClaimFriendGift && (
                      <button
                        type="button"
                        disabled={claimingGiftId !== null}
                        onClick={async () => {
                          setClaimingGiftId('__all__');
                          try {
                            for (const g of pendingFriendGifts) {
                              await onClaimFriendGift(g);
                            }
                            soundEngine.playCash();
                            showToast(
                              'success',
                              isEn ? 'All friend gifts claimed!' : '¡Todos los regalos reclamados!',
                            );
                          } finally {
                            setClaimingGiftId(null);
                          }
                        }}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#1cc88a] to-[#0b845c] px-3 py-1 text-[11px] font-extrabold text-white shadow-2xs hover:brightness-105 disabled:opacity-60"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Claim all' : 'Reclamar todos'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {pendingFriendGifts.map((gift) => {
                      const isClaimingThis =
                        claimingGiftId === gift.giftId || claimingGiftId === '__all__';
                      const rewardSummary =
                        gift.rewardFlour > 0
                          ? `+$${gift.rewardCoins} · +${gift.rewardFlour} kg ${isEn ? 'Special Flour' : 'Harina Especial'}`
                          : `+$${gift.rewardCoins} ${isEn ? 'Coins Box' : 'Caja de Monedas'}`;

                      return (
                        <div
                          key={gift.giftId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5b567] bg-white/95 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-extrabold text-[#361c10]">
                                {gift.senderBakeryName}
                              </span>
                              <span className="font-mono-tabular text-[11px] font-black text-[#b45309]">
                                #{gift.senderTagCode}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-extrabold text-[#047857]">
                              <Coins className="h-3 w-3 shrink-0 text-[#d97706]" />
                              <span className="font-mono-tabular">{rewardSummary}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isClaimingThis || !onClaimFriendGift}
                            onClick={async () => {
                              if (!onClaimFriendGift) return;
                              setClaimingGiftId(gift.giftId);
                              try {
                                await onClaimFriendGift(gift);
                                soundEngine.playCash();
                                showToast(
                                  'success',
                                  isEn
                                    ? `Claimed gift from ${gift.senderBakeryName}!`
                                    : `¡Regalo de ${gift.senderBakeryName} reclamado!`,
                                  { subtitle: rewardSummary },
                                );
                              } finally {
                                setClaimingGiftId(null);
                              }
                            }}
                            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-3 py-1 text-xs font-extrabold text-white shadow-2xs transition-all hover:brightness-105 disabled:opacity-55"
                          >
                            {isClaimingThis ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Gift className="h-3.5 w-3.5" />
                            )}
                            <span>{isEn ? 'Claim' : 'Reclamar'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Lista de Mis Amigos guardados (conectados primero) */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                  <span className="text-xs font-black tracking-wide text-[#5c2c10]">
                    {isEn
                      ? `My Bakery Friends (${friends.length})`
                      : `Mis Panaderías Amigas (${friends.length})`}
                  </span>
                  {friends.length > 0 && (
                    <span className="font-mono-tabular text-[11px] font-bold text-[#047857]">
                      {onlineFriendsCount}{' '}
                      {isEn
                        ? onlineFriendsCount === 1
                          ? 'online & ready'
                          : 'online & ready'
                        : onlineFriendsCount === 1
                          ? 'conectado · listo'
                          : 'conectados · listos'}
                    </span>
                  )}
                </div>

                {isLoadingFriends ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#ead0a8] bg-[#fffaf0] py-6 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-[#d97706]" />
                    <p className="text-xs font-bold text-[#5c2c10]">
                      {isEn ? 'Loading your bakery friends...' : 'Cargando tus panaderías amigas...'}
                    </p>
                  </div>
                ) : sortedFriendsWithMeta.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#dfb580] bg-[#fffaf0] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-[#4a200d]">
                          {isEn
                            ? 'No friends added yet'
                            : 'Aún no has agregado amigos'}
                        </p>
                        <p className="text-[11px] font-medium text-[#7a4b2a]">
                          {isEn
                            ? 'Paste a tag above, copy your invitation, or tap "+ Add" below.'
                            : 'Pega un tag arriba, copia tu invitación o pulsa "+ Agregar" abajo.'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  sortedFriendsWithMeta.map(({ friend, friendProfile, presence }) => {
                    const isRemovingThis = removingUid === friend.friendUid;
                    const isNewlyAdded = recentlyAddedUids.has(friend.friendUid);
                    const isReadyOnline = presence.effective === 'online';

                    return (
                      <div
                        key={friend.friendUid}
                        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 shadow-2xs transition-colors sm:flex-nowrap ${
                          isNewlyAdded
                            ? 'border-[#10b981]/65 bg-[#f0fdf7]'
                            : isReadyOnline
                              ? 'border-[#10b981]/40 bg-white'
                              : 'border-[#e5c290] bg-white/90'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <BakeryAvatar
                            bakeryName={friend.bakeryName}
                            avatarUrl={friendProfile.avatarUrl}
                            avatarPreset={friendProfile.avatarPreset}
                            frameId={friendProfile.equippedFrame}
                            size="sm"
                            showPresenceDot={presence.effective}
                            onClick={() => openOtherProfileModal(friendProfile)}
                            title={
                              isEn
                                ? `View ${friend.bakeryName}'s profile & achievements`
                                : `Ver perfil y logros de ${friend.bakeryName}`
                            }
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openOtherProfileModal(friendProfile)}
                                className="truncate text-left text-sm font-extrabold text-[#361c10] hover:underline cursor-pointer"
                              >
                                {friend.bakeryName}
                              </button>
                              <span className="font-mono-tabular text-xs font-black text-[#b45309]">
                                #{friend.tagCode}
                              </span>
                              {isNewlyAdded && (
                                <span className="text-[10.5px] font-extrabold text-[#047857]">
                                  · {isEn ? 'Added ✓' : '¡Agregado ✓!'}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#7a4b2a]">
                              <span
                                className={`inline-flex items-center gap-1 font-extrabold ${presence.textClass}`}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${presence.dotClass}`}
                                />
                                {presence.label}
                              </span>
                              <span>·</span>
                              <span className="font-bold text-[#92400e]">
                                {getShortRankLabel(
                                  friendProfile.rankTier,
                                  friendProfile.rankDivision,
                                  lang,
                                )}{' '}
                                <span className="font-mono-tabular">
                                  · {friendProfile.lp} LP
                                </span>
                              </span>
                              <span className="hidden sm:inline">·</span>
                              <span className="hidden items-center gap-1 sm:inline-flex">
                                <Globe className="h-3 w-3 text-[#b45309]" />
                                {formatCityBadge(friend.cityCode)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap shrink-0 items-center gap-1.5">
                          {/* Botón Enviar regalo diario (1x/día por amigo, sin costo para quien envía) */}
                          {(() => {
                            const alreadySentGift = sentGiftUidsToday.has(friend.friendUid);
                            const isSendingGift = sendingGiftUid === friend.friendUid;
                            return (
                              <button
                                type="button"
                                disabled={alreadySentGift || isSendingGift}
                                onClick={async () => {
                                  setSendingGiftUid(friend.friendUid);
                                  try {
                                    const res = await friendGiftsService.sendDailyGiftToFriend({
                                      accountId,
                                      senderBakeryName: ownDisplayName,
                                      senderTagCode: ownTagDigits,
                                      recipientUid: friend.friendUid,
                                    });
                                    setSentGiftUidsToday((prev) => {
                                      const next = new Set(prev);
                                      next.add(friend.friendUid);
                                      return next;
                                    });
                                    if (res.alreadySentToday) {
                                      showToast(
                                        'info',
                                        isEn
                                          ? `You already sent a gift to ${friend.bakeryName} today.`
                                          : `Ya enviaste regalo a ${friend.bakeryName} hoy.`,
                                      );
                                    } else {
                                      soundEngine.playCash();
                                      const giftDesc =
                                        res.rewardFlour > 0
                                          ? `+$${res.rewardCoins} y +${res.rewardFlour} kg harina`
                                          : `+$${res.rewardCoins} monedas`;
                                      showToast(
                                        'success',
                                        isEn
                                          ? `Daily gift sent to ${friend.bakeryName}!`
                                          : `¡Regalo enviado a ${friend.bakeryName}!`,
                                        {
                                          subtitle: isEn
                                            ? `Free to send · Includes ${giftDesc}`
                                            : `Sin costo para ti · Incluye ${giftDesc}`,
                                        },
                                      );
                                    }
                                  } finally {
                                    setSendingGiftUid(null);
                                  }
                                }}
                                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all ${
                                  alreadySentGift
                                    ? 'cursor-default border-[#10b981]/50 bg-[#ecfdf5] text-[#047857]'
                                    : 'cursor-pointer border-[#e5a84b] bg-[#fff5db] text-[#7c2d12] hover:bg-[#fde6b0] active:scale-[0.98]'
                                }`}
                                title={
                                  alreadySentGift
                                    ? isEn
                                      ? 'Daily gift already sent today'
                                      : 'Regalo diario ya enviado hoy'
                                    : isEn
                                      ? 'Send a free daily gift (coins or special flour) — costs you nothing'
                                      : 'Enviar regalo diario gratis (monedas o ingredientes) sin restar tu saldo'
                                }
                              >
                                {isSendingGift ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : alreadySentGift ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Gift className="h-3.5 w-3.5 text-[#d97706]" />
                                )}
                                <span>
                                  {alreadySentGift
                                    ? isEn
                                      ? 'Sent ✓'
                                      : 'Enviado ✓'
                                    : isEn
                                      ? 'Send Gift'
                                      : 'Enviar regalo'}
                                </span>
                              </button>
                            );
                          })()}

                          {(onInviteToDuel || onStartChefDuel) && (
                            <button
                              type="button"
                              onClick={() =>
                                runWithTapGuard(
                                  `invite_friend_${friend.friendUid}`,
                                  () => triggerDuelInvite(friendProfile),
                                  350,
                                )
                              }
                              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3.5 py-1.5 text-xs font-extrabold text-[#361c10] shadow-2xs transition-all hover:brightness-105 active:scale-[0.98]"
                              title={
                                isEn
                                  ? `Challenge ${friend.bakeryName} to a Duel Room`
                                  : `Retar a ${friend.bakeryName} a la Sala de Duelo`
                              }
                            >
                              <Swords className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Duel' : 'Retar'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isRemovingThis}
                            onClick={() => void handleRemoveFriend(friend)}
                            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#e05b4f]/40 bg-[#fff5f5] px-2 py-1 text-[11px] font-bold text-[#b42c22] transition-colors hover:bg-[#ffe4e1] disabled:opacity-50"
                            title={isEn ? 'Remove from friends' : 'Quitar de mis amigos'}
                            aria-label={isEn ? 'Remove friend' : 'Quitar amigo'}
                          >
                            {isRemovingThis ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Sección de Jugadores recientes / en la liga con botón "+ Agregar" de 1 clic */}
              <div className="mt-1 flex flex-col gap-2 border-t border-[#ead0a8] pt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1 px-1">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wide text-[#4a200d]">
                      {isEn
                        ? 'Recent & League Players (1-Click Add)'
                        : 'Jugadores recientes / en la liga (Agregar en 1 clic)'}
                    </h4>
                    <p className="text-[10.5px] font-semibold text-[#7a4b2a]">
                      {isEn
                        ? 'Tap "+ Add" to add any chef immediately without typing their tag.'
                        : 'Pulsa "+ Agregar" para añadir a cualquier panadero al instante sin escribir su tag.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {recentAndLeaguePlayers.map((player) => {
                    const isAlreadyFriend =
                      friendUidSet.has(player.uid) ||
                      friendUidSet.has(player.fullTag.toLowerCase()) ||
                      recentlyAddedUids.has(player.uid);
                    const isAddingThis = addingUids.has(player.uid);
                    const presence = resolvePresenceMeta(
                      player.presenceStatus,
                      player.lastActiveAt,
                      player.uid,
                    );

                    return (
                      <div
                        key={`quick_league_${player.uid}`}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 shadow-2xs transition-colors sm:flex-nowrap ${
                          isAlreadyFriend
                            ? 'border-[#10b981]/60 bg-[#f0fdf7]'
                            : 'border-[#e5c290] bg-[#fffcf7]'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <BakeryAvatar
                            bakeryName={player.bakeryName}
                            avatarUrl={player.avatarUrl}
                            avatarPreset={player.avatarPreset}
                            frameId={player.equippedFrame}
                            size="sm"
                            showPresenceDot={presence.effective}
                            onClick={() => openOtherProfileModal(player)}
                            title={
                              isEn
                                ? `View ${player.bakeryName}'s profile`
                                : `Ver perfil de ${player.bakeryName}`
                            }
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openOtherProfileModal(player)}
                                className="truncate text-left text-xs font-extrabold text-[#361c10] hover:underline cursor-pointer sm:text-sm"
                              >
                                {player.bakeryName}
                              </button>
                              <span className="font-mono-tabular inline-flex items-center rounded-md border border-[#f59e0b]/45 bg-[#fef3c7] px-1.5 py-0.2 text-[11px] font-black text-[#b45309]">
                                #{player.tagCode}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-semibold text-[#7a4b2a]">
                              <span className="inline-flex items-center gap-1 font-bold text-[#92400e]">
                                <RankCrestSvg
                                  tier={player.rankTier}
                                  division={player.rankDivision}
                                  size="xs"
                                />
                                <span>
                                  {getShortRankLabel(player.rankTier, player.rankDivision, lang)}
                                </span>
                                <span className="font-mono-tabular">
                                  · {player.lp} LP · {player.eloRating} ELO
                                </span>
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Globe className="h-3 w-3 text-[#b45309]" />
                                {formatCityBadge(player.cityCode)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {(onInviteToDuel || onStartChefDuel) && (
                            <button
                              type="button"
                              onClick={() =>
                                runWithTapGuard(
                                  `invite_quick_${player.uid}`,
                                  () => triggerDuelInvite(player),
                                  350,
                                )
                              }
                              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-2.5 py-1 text-xs font-extrabold text-[#361c10] shadow-2xs transition-colors hover:brightness-105"
                            >
                              <Swords className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Duel' : 'Retar'}</span>
                            </button>
                          )}

                          {isAlreadyFriend ? (
                            <button
                              type="button"
                              onClick={() => handleAlreadyAddedNotice(player)}
                              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#10b981]/65 bg-[#ecfdf5] px-2.5 py-1.5 text-xs font-extrabold text-[#047857] transition-colors hover:bg-[#d1fae5]"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>{isEn ? 'Added ✓!' : '¡Agregado ✓!'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isAddingThis}
                              aria-busy={isAddingThis}
                              onClick={() =>
                                runWithTapGuard(
                                  `add_suggested_${player.uid}`,
                                  () => void handleAddFriend(player),
                                  350,
                                )
                              }
                              className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-2xs transition-all hover:from-[#22d695] hover:to-[#0d9468] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
                            >
                              {isAddingThis ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <UserPlus className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isAddingThis
                                  ? isEn
                                    ? 'Adding...'
                                    : 'Agregando...'
                                  : isEn
                                    ? '+ Add'
                                    : '+ Agregar'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Barra discreta de diagnóstico rápido: estado de Firestore y botón Reiniciar estado / Liberar sala */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#ead0a8] bg-[#fdf5e6] px-3 py-2 text-[11px] sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5 font-semibold text-[#6b3410]">
            {firestoreStatus === 'offline' ? (
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#dc2626]" />
            ) : (
              <Wifi
                className={`h-3.5 w-3.5 shrink-0 ${
                  isCloudAccount && firestoreStatus === 'connected'
                    ? 'text-[#059669]'
                    : 'text-[#d97706]'
                }`}
              />
            )}
            <span className="truncate">
              {firestoreStatus === 'offline'
                ? isEn
                  ? 'Firestore: Offline'
                  : 'Firestore: Sin conexión'
                : !isCloudAccount
                  ? isEn
                    ? 'Firestore: Local mode (guest)'
                    : 'Firestore: Modo local (invitado)'
                  : firestoreStatus === 'checking'
                    ? isEn
                      ? 'Firestore: Checking...'
                      : 'Firestore: Verificando...'
                    : isEn
                      ? 'Firestore: Connected'
                      : 'Firestore: Conectado'}
            </span>
            <span aria-hidden="true" className="text-[#c49a6c]">
              ·
            </span>
            <span className="shrink-0 font-bold text-[#7a4b2a]">
              {matchmakingState?.status === 'searching'
                ? isEn
                  ? 'In queue'
                  : 'En cola'
                : isEn
                  ? 'Online'
                  : 'En línea'}
            </span>
          </div>

          {onResetMultiplayerState && (
            <button
              type="button"
              disabled={isResettingMultiplayer}
              onClick={() => void handleResetStateClick()}
              className={`inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors disabled:opacity-60 ${
                resetSuccessPulse
                  ? 'border-[#10b981] bg-[#ecfdf5] text-[#047857]'
                  : 'border-[#d4a359] bg-white text-[#5c2c10] hover:bg-[#fff0d4]'
              }`}
              title={
                isEn
                  ? 'Clear any stuck queue ticket, open duel room, and reset status to Online'
                  : 'Limpia cualquier cola o sala colgada tras recargar y vuelve tu estado a En línea'
              }
            >
              {isResettingMultiplayer ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#b45309]" />
              ) : resetSuccessPulse ? (
                <Check className="h-3.5 w-3.5 text-[#059669]" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5 text-[#b45309]" />
              )}
              <span>
                {resetSuccessPulse
                  ? isEn
                    ? 'State released ✓'
                    : 'Estado liberado ✓'
                  : isEn
                    ? 'Reset state / Release room'
                    : 'Reiniciar estado / Liberar sala'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Ventana modal de perfil al hacer clic en cualquier foto/avatar */}
      {selectedProfileModal && (
        <PlayerProfileModal
          profile={selectedProfileModal}
          isSelf={
            selectedProfileModal.uid === selfUid ||
            selectedProfileModal.fullTag.toLowerCase() === ownFullTag.toLowerCase()
          }
          accountId={accountId}
          isAlreadyFriend={
            friendUidSet.has(selectedProfileModal.uid) ||
            friendUidSet.has(selectedProfileModal.fullTag.toLowerCase())
          }
          ownEquippedOutfit={ownEquippedOutfit}
          onOpenAppearanceStyle={
            onOpenAppearanceStyle
              ? () => {
                  setSelectedProfileModal(null);
                  onClose();
                  onOpenAppearanceStyle();
                }
              : undefined
          }
          onSaveOwnAvatar={handleSaveOwnAvatarFromModal}
          onSaveOwnTitle={handleSaveOwnTitleFromModal}
          onSaveOwnFrame={handleSaveOwnFrameFromModal}
          onInviteToDuel={
            selectedModalTargetProfile &&
            selectedModalTargetProfile.uid !== selfUid &&
            (onInviteToDuel || onStartChefDuel)
              ? () => {
                  const target = selectedModalTargetProfile;
                  setSelectedProfileModal(null);
                  triggerDuelInvite(target);
                }
              : undefined
          }
          onRematchRival={
            onInviteToDuel || onStartChefDuel ? handleRematchFromHistory : undefined
          }
          onAddFriend={
            selectedModalTargetProfile && selectedModalTargetProfile.uid !== selfUid
              ? () => handleAddFriend(selectedModalTargetProfile)
              : undefined
          }
          onClose={() => setSelectedProfileModal(null)}
        />
      )}
    </div>
  );
};

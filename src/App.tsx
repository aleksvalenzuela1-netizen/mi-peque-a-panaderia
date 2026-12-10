/**
 * @file App.tsx
 * @description Orquestador principal de "Miga Mía".
 * Gestiona portada 3D con autenticación/invitado, guardado automático en localStorage,
 * ganancias fuera de línea (hasta 8h), simulación en useRef y HUD táctico.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowUpCircle,
  AudioWaveform,
  Bookmark,
  Camera,
  Check,
  ChefHat,
  ChevronUp,
  Clapperboard,
  Coffee,
  Coins,
  Copy,
  Droplets,
  Eye,
  Flame,
  Gift,
  Globe,
  GraduationCap,
  Link2,
  MessageSquare,
  Minus,
  Move,
  Music,
  Package,
  Pencil,
  RotateCcw,
  RotateCw,
  Share2,
  SlidersHorizontal,
  Star,
  Store,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  WifiOff,
  X,
  Zap,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  Clock,
} from 'lucide-react';
import { getCityAmbienceProfile } from './audio/cityMusicThemes';
import { soundEngine } from './audio/soundEngine';
import { voiceEngine } from './audio/voiceEngine';
import { AdRewardModal } from './components/AdRewardModal';
import { ArtisanStarIcon, CashierBellIcon } from './components/BakeryIcons';
import { BakeryAvatar } from './components/BakeryAvatar';
import { BakeryDesignModal, BakeryDesignTab } from './components/BakeryDesignModal';
import { BakeryFriendsModal } from './components/BakeryFriendsModal';
import { BakeryNamingModal } from './components/BakeryNamingModal';
import { BottomBarHUD } from './components/BottomBarHUD';
import { CityRelocationModal } from './components/CityRelocationModal';
import { CulinaryDuelModal, CustomDuelRivalProfile } from './components/CulinaryDuelModal';
import { DailySpecialBoardModal } from './components/DailySpecialBoardModal';
import { DailyStreakModal } from './components/DailyStreakModal';
import { DuelLobbyModal } from './components/DuelLobbyModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { RankProgressStrip } from './components/RankBadge';
import { FloatingMatchmakingBar, MatchmakingUiState } from './components/RankedMatchmakingCard';
import { RealtimeNotificationsOverlay } from './components/RealtimeNotificationsOverlay';
import {
  FirestoreConnectionState,
  subscribeFirestoreConnectionState,
  testConnection,
} from './firebase';
import {
  EditModePanel,
  EditPanelPosition,
  EditPanelTab,
} from './components/EditModePanel';
import { EmployeeInspectorPopup } from './components/EmployeeInspectorPopup';
import { DialogueLine, DialogueOverlay } from './components/DialogueOverlay';
import {
  buildStoredObjectGroups,
  GoldenShopModal,
  ShopCategoryTab,
} from './components/GoldenShopModal';
import { GuideAvatar } from './components/GuideAvatar';
import {
  GuidedFirst60Overlay,
  GuidedFirst60Step,
} from './components/GuidedFirst60Overlay';
import { HudBackupSettingsBlock } from './components/HudBackupSettingsBlock';
import { JuiceEffectsHandle, JuiceEffectsLayer } from './components/JuiceEffectsLayer';
import { LevelChallengeOverlay } from './components/LevelChallengeOverlay';
import { LoadingScreen, LoadingScreenMode } from './components/LoadingScreen';
import { ManagementDock } from './components/ManagementDock';
import { MissionsModal } from './components/MissionsModal';
import { ObjectInspectorPopup } from './components/ObjectInspectorPopup';
import { OfflineEarningsModal } from './components/OfflineEarningsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PerformanceSettingsPanel } from './components/PerformanceSettingsPanel';
import { PrivacyAboutModal } from './components/PrivacyAboutModal';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  isQuickOnboardingCompleted,
  markQuickOnboardingCompleted,
  QuickOnboardingModal,
} from './components/QuickOnboardingModal';
import { RewardsModal } from './components/RewardsModal';
import { SessionMissionsPanel } from './components/SessionMissionsPanel';
import { ShiftMiniGoalsBar } from './components/ShiftMiniGoalsBar';
import { StatsModal } from './components/StatsModal';
import { StoryIntroOverlay } from './components/StoryIntroOverlay';
import { StoryLogModal } from './components/StoryLogModal';
import { StorySceneModal } from './components/StorySceneModal';
import { StudioV11Modal } from './components/StudioV11Modal';
import { TitleScreen } from './components/TitleScreen';
import { TopBarHUD } from './components/TopBarHUD';
import { VipBoutiqueModal } from './components/VipBoutiqueModal';
import { FirstPersonOverlay, FirstPersonPerspective } from './components/FirstPersonOverlay';
import { WhatsNewModal } from './components/WhatsNewModal';
import { WorldCitiesMapModal } from './components/WorldCitiesMapModal';
import { WorldTravelOverlay, WorldTravelSummary } from './components/WorldTravelOverlay';
import { CURRENT_GAME_VERSION, LATEST_GAME_CHANGELOG } from './data/changelog';
import {
  VIP_CATALOG,
  VipCategoryId,
  VipDuelEffectId,
} from './data/vipCatalog';
import {
  BakerySkinId,
  BakerUniformStyleId,
  DynamicWeatherId,
  PrincipalBakerId,
} from './data/expansionV11';
import { getWorldCityByCode } from './data/worldCities';
import { BakerySimulation } from './game/BakerySimulation';
import { LanguageProvider, LanguageToggle, useLanguage } from './i18n/LanguageContext';
import {
  formatNoticeSpec,
  getCityDuelText,
  getMovableObjectName,
  getProductText,
  getShopItemText,
  getUpgradeText,
} from './i18n/translations';
import { AdManager } from './services/AdManager';
import { AdService, AdServiceStateSnapshot } from './services/AdService';
import { platformBridge } from './services/platformBridge';
import { AuthUser, authService, getAccountProfileId } from './services/authService';
import {
  bakeryDirectoryService,
  BakeryIdentityProfile,
  IncomingFriendRequest,
  loadLocalIdentityProfile,
} from './services/bakeryDirectoryService';
import {
  loadLocalDuelReputation,
  saveLocalDuelReputation,
} from './services/chefDuelScoringService';
import {
  ChefOutfitId,
  FacadePlanterStyleId,
  FacadeSignStyleId,
  saveLocalEquippedChefOutfit,
} from './services/chefStyleService';
import { DailyFriendGift, friendGiftsService } from './services/friendGiftsService';
import { cloudSyncService } from './services/cloudSyncService';
import { DuelHistoryEntry } from './services/duelHistoryService';
import {
  BakeryTitleId,
  DEFAULT_EQUIPPED_TITLE,
  isValidBakeryTitleId,
  loadLocalEquippedTitle,
  saveLocalEquippedTitle,
} from './services/duelMissionsAndTitlesService';
import {
  clearActiveDuelRoomPointer,
  DUEL_MODES_CATALOG,
  DUEL_RECONNECT_GRACE_MS,
  DuelRoomState,
  multiplayerDuelService,
} from './services/multiplayerDuelService';
import {
  buildQuickGhostChefRival,
  matchmakingService,
  MatchmakingSearchHandle,
} from './services/matchmakingService';
import {
  deriveDefaultAvatarPreset,
  loadLocalPlayerAvatar,
  PlayerAvatarConfig,
} from './services/playerProfileService';
import {
  BakeryRankTier,
  deriveRivalRankedStats,
  loadLocalRankedStats,
  PlayerRankedStats,
  rankedEloService,
} from './services/rankedEloService';
import {
  createEmptyPremiumInventory,
  loadLocalPremiumInventory,
  PremiumInventoryState,
  vipPaymentService,
  VipPurchaseResult,
} from './services/paymentService';
import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  isValidAvatarFrameId,
  loadLocalEquippedFrame,
  loadLocalSeasonProgress,
  saveLocalEquippedFrame,
} from './services/seasonRewardsService';
import { storyService } from './services/storyService';
import { getStorySceneById, StorySceneChoice, StorySceneConfig, StorySceneId } from './types/story';
import {
  PayPalPayoutRequest,
  payoutService,
  PayoutSubmitResult,
} from './services/payoutService';
import { buildPersonalReferralLink, referralService } from './services/referralService';
import { isSaveStrictlyHigher, saveService } from './services/saveService';
import {
  BakeryCameraHandle,
  BakeryViewport,
  PlacementCameraView,
  PlacementDraft,
  ViewportMoneyEvent,
} from './three/BakeryViewport';
import { prewarmSharedWorldTextures } from './three/proceduralTextures';
import {
  AccessibilitySettings,
  AdRewardType,
  AwningStyleId,
  BakeryFloorZoneId,
  BakerySnapshot,
  CityDuelConfig,
  CustomerReviewPayload,
  DailySpecialPromoMode,
  DailyStreakStatus,
  DockTab,
  EndOfDaySummary,
  EquipmentStationKey,
  FLOOR_ZONES_CATALOG,
  FloorStyleId,
  GamePhase,
  getBaseMovableId,
  getMovableItemBonusPct,
  getMovableItemStatPoints,
  getMovableItemUpgradeCost,
  getMovableItemUpgradeStatInfo,
  getOvenBatchStage,
  GoldenRewardId,
  GraphicsSettings,
  LAYOUT_PRESET_SLOTS,
  LayoutPresetSlotId,
  MAX_MOVABLE_ITEM_LEVEL,
  MovableObjectId,
  OfflineEarningsReport,
  PatioSide,
  PricingTier,
  ProductId,
  PRODUCTS_CATALOG,
  PromoterSkinId,
  ShopItemId,
  SimSpeed,
  StaffRole,
  StationId,
  STORE_ITEM_FEE_USD,
  UpgradeId,
  VipReviewPayload,
  WallColorId,
} from './types/bakery';
import { runWithTapGuard } from './utils/tapGuard';

const STATION_TABS: Record<StationId, DockTab> = {
  oven: 'bake',
  display: 'bake',
  flour: 'bake',
  register: 'upgrades',
  seating: 'upgrades',
};

function isPrivacyPolicyRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/privacy-policy' ||
    path === '/privacy' ||
    path === '/privacidad' ||
    params.get('page') === 'privacy' ||
    params.get('privacy') === '1' ||
    hash === '#/privacy' ||
    hash === '#privacy'
  );
}

function AppContent({ onOpenFullPrivacyPage }: { onOpenFullPrivacyPage: () => void }) {
  const { lang, text } = useLanguage();
  const initialBootRef = useRef<{
    user: AuthUser | null;
    accountId: string | null;
    sim: BakerySimulation;
    offline: OfflineEarningsReport | null;
    hasSave: boolean;
  } | null>(null);

  if (!initialBootRef.current) {
    referralService.captureReferralFromUrl();
    const initialUser =
      authService.getSession() ??
      (AdManager.isCrazyGamesPortal() ? authService.signInAsGuest() : null);
    const accountId = getAccountProfileId(initialUser);
    const sim = new BakerySimulation();
    const saved = saveService.loadGame(accountId);
    let offline: OfflineEarningsReport | null = null;
    if (saved) {
      sim.importSaveState(saved);
      if (typeof saved.hudScale === 'number' && !saveService.hasCustomHudScale()) {
        saveService.saveHudScale(saved.hudScale);
      }
      offline = saveService.calculateOfflineEarnings(saved);
    }
    let hasSave = Boolean(saved);
    if (initialUser && !initialUser.isGuest && accountId) {
      const unclaimed = referralService.consumeUnclaimedTickets(accountId);
      if (unclaimed > 0) {
        sim.creditReferralTickets(unclaimed);
        saveService.saveGame(accountId, sim.exportSaveState());
        hasSave = true;
      }
    }
    initialBootRef.current = {
      user: initialUser,
      accountId,
      sim,
      offline,
      hasSave,
    };
  }

  const simRef = useRef<BakerySimulation>(initialBootRef.current.sim);
  const userRef = useRef<AuthUser | null>(initialBootRef.current.user);
  const cameraRef = useRef<BakeryCameraHandle | null>(null);
  const juiceRef = useRef<JuiceEffectsHandle | null>(null);
  const cashCounterRef = useRef<HTMLDivElement | null>(null);
  const cashHighlightTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hasSavedProgress, setHasSavedProgress] = useState<boolean>(
    () => initialBootRef.current?.hasSave ?? false,
  );
  const [user, setUser] = useState<AuthUser | null>(() => initialBootRef.current?.user ?? null);
  const [cloudAuthReadyUid, setCloudAuthReadyUid] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<BakerySnapshot>(() =>
    simRef.current.getSnapshot(),
  );
  const [offlineReport, setOfflineReport] = useState<OfflineEarningsReport | null>(
    () => initialBootRef.current?.offline ?? null,
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [vipBoutiqueOpen, setVipBoutiqueOpen] = useState(false);
  const [vipBoutiqueInitialTab, setVipBoutiqueInitialTab] = useState<VipCategoryId>('skins');
  const [premiumInventory, setPremiumInventory] = useState<PremiumInventoryState>(() =>
    loadLocalPremiumInventory(initialBootRef.current?.accountId ?? null),
  );
  const [designOpen, setDesignOpen] = useState(false);
  const [designInitialTab, setDesignInitialTab] = useState<BakeryDesignTab>('structure');
  const [shopInitialTab, setShopInitialTab] = useState<ShopCategoryTab>('seating');
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [shareBonusTick, setShareBonusTick] = useState(0);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [relocateModalOpen, setRelocateModalOpen] = useState(false);
  const [dailyStreakOpen, setDailyStreakOpen] = useState(false);
  const [dailySpecialBoardOpen, setDailySpecialBoardOpen] = useState(false);
  const [cateringModalOpen, setCateringModalOpen] = useState(false);
  const [storyLogOpen, setStoryLogOpen] = useState(false);
  const [activeStoryScene, setActiveStoryScene] = useState<StorySceneConfig | null>(null);
  const preStorySpeedRef = useRef<SimSpeed>(1);
  const lastStoryVipNonceRef = useRef<number>(snapshot.vipReviewNonce);
  const lastStoryMidnightNonceRef = useRef<number>(snapshot.lastDaySummaryNonce);
  const [dailyStreakStatus, setDailyStreakStatus] = useState<DailyStreakStatus>(() =>
    saveService.getDailyStreakStatus(initialBootRef.current?.accountId ?? null),
  );
  const [cashHighlight, setCashHighlight] = useState(false);
  const [importantToast, setImportantToast] = useState<string | null>(null);
  const lastToastSignatureRef = useRef<string>('');
  useEffect(() => {
    if (phase !== 'playing') {
      setImportantToast(null);
      return;
    }
    const spec = snapshot.lastNoticeSpec;
    if (!spec) return;
    const importantKeys = new Set([
      'floor_zone_unlocked',
      'floor_zone_no_money',
      'staff_skill_upgraded',
      'staff_skill_no_money',
      'staff_trained',
      'thief_caught',
      'thief_caught_guard',
      'thief_escaped_cash',
      'thief_alert_expert',
      'security_upgraded',
      'new_day',
      'level_up',
      'rush_hour_start',
      'bakery_open',
      'bakery_closed',
    ]);
    if (!importantKeys.has(spec.key)) return;
    const formatted = formatNoticeSpec(spec, lang) ?? snapshot.lastNotice;
    if (!formatted) return;
    const sig = `${spec.key}:${JSON.stringify(spec.params ?? {})}:${formatted}`;
    if (sig === lastToastSignatureRef.current) return;
    lastToastSignatureRef.current = sig;
    setImportantToast(formatted);
    const timer = window.setTimeout(() => {
      setImportantToast((cur) => (cur === formatted ? null : cur));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [phase, snapshot.lastNoticeSpec, snapshot.lastNotice, lang]);
  const [duelStage, setDuelStage] = useState<
    'none' | 'pre_dialogue' | 'intro' | 'duel' | 'post_win_dialogue' | 'post_lose_dialogue'
  >('none');
  const [postDuelContext, setPostDuelContext] = useState<{
    challenge: CityDuelConfig;
    score: number;
  } | null>(null);
  const [travelSummary, setTravelSummary] = useState<WorldTravelSummary | null>(null);
  const [arrivalTravel, setArrivalTravel] = useState<WorldTravelSummary | null>(null);
  const lastDuelNonceRef = useRef<number>(snapshot.duelTriggerNonce);
  const [guideOpen, setGuideOpen] = useState<boolean>(
    () => !saveService.loadTutorialSeen(initialBootRef.current?.accountId ?? null),
  );
  const [guideStep, setGuideStep] = useState(0);
  const GUIDED60_WINDOW_SECONDS = 70;
  const [guided60Done, setGuided60Done] = useState<boolean>(
    () => saveService.loadGuided60Done(initialBootRef.current?.accountId ?? null),
  );
  const [guided60ElapsedSec, setGuided60ElapsedSec] = useState(0);
  const [guided60Celebrate, setGuided60Celebrate] = useState(false);
  const guided60CelebrateTimerRef = useRef<number | null>(null);
  const [guidedActions, setGuidedActions] = useState<{
    baked: boolean;
    stocked: boolean;
    collected: boolean;
    cleaned: boolean;
  }>({ baked: false, stocked: false, collected: false, cleaned: false });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof winWithIdle.requestIdleCallback === 'function') {
      const idleId = winWithIdle.requestIdleCallback(() => prewarmSharedWorldTextures(), {
        timeout: 600,
      });
      return () => winWithIdle.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(() => prewarmSharedWorldTextures(), 90);
    return () => window.clearTimeout(timer);
  }, []);
  const [adState, setAdState] = useState<AdServiceStateSnapshot>(() => AdService.getState());
  const [adClockPaused, setAdClockPaused] = useState(false);
  const [isAppInactive, setIsAppInactive] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [eodDoubledDay, setEodDoubledDay] = useState<number | null>(null);
  const [adFeedbackMsg, setAdFeedbackMsg] = useState<string | null>(null);
  const adFeedbackTimerRef = useRef<number | null>(null);
  const [actionConfirmBadge, setActionConfirmBadge] = useState<{
    id: number;
    tone: 'upgrade' | 'staff' | 'zone' | 'day';
    title: string;
    detail?: string;
  } | null>(null);
  const actionConfirmTimerRef = useRef<number | null>(null);
  const actionConfirmSeqRef = useRef(0);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const isAdActive = adState.isBusy || adClockPaused;
  const activeWebAd = adState.webAdRequest;
  useEffect(() => {
    soundEngine.setExternalMediaActive(isAdActive);
  }, [isAdActive]);
  const [activeTab, setActiveTab] = useState<DockTab>('bake');
  const [pauseTab, setPauseTab] = useState<'settings' | 'guide' | 'referrals'>('settings');
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    const initialMuted = saveService.loadMuted();
    soundEngine.setMuted(initialMuted);
    return initialMuted;
  });
  const [musicMuted, setMusicMuted] = useState<boolean>(() => {
    const initialMusicMuted = saveService.loadMusicMuted();
    soundEngine.setMusicMuted(initialMusicMuted);
    return initialMusicMuted;
  });
  const [musicVolume, setMusicVolume] = useState<number>(() => {
    const vol = saveService.loadMusicVolume();
    soundEngine.setMusicVolume(vol / 100);
    return vol;
  });
  const [sfxVolume, setSfxVolume] = useState<number>(() => {
    const vol = saveService.loadSfxVolume();
    soundEngine.setSfxVolume(vol / 100);
    return vol;
  });
  const [hudScale, setHudScale] = useState<number>(() => saveService.loadHudScale());
  const [isCustomHudScale, setIsCustomHudScale] = useState<boolean>(() =>
    saveService.hasCustomHudScale(),
  );
  const lastRushHourNonceRef = useRef<number>(snapshot.rushHourNonce);
  const lastFestiveStreakNonceRef = useRef<number>(snapshot.festiveStreakNonce);
  const rushHourCueTimerRef = useRef<number | null>(null);
  const [rushHourCueVisible, setRushHourCueVisible] = useState(false);
  const lastVipReviewNonceRef = useRef<number>(snapshot.vipReviewNonce);
  const vipReviewTimerRef = useRef<number | null>(null);
  const [vipReviewVisible, setVipReviewVisible] = useState(false);
  const [activeVipReview, setActiveVipReview] = useState<VipReviewPayload | null>(null);
  const lastCustomerReviewNonceRef = useRef<number>(snapshot.customerReviewNonce);
  const customerReviewTimerRef = useRef<number | null>(null);
  const [customerReviewVisible, setCustomerReviewVisible] = useState(false);
  const [activeCustomerReview, setActiveCustomerReview] = useState<CustomerReviewPayload | null>(
    null,
  );
  const [vipCardMode, setVipCardMode] = useState<'expanded' | 'minimized' | 'dismissed'>('expanded');
  const lastVipCriticIdRef = useRef<string | null>(snapshot.activeVipCritic?.id ?? null);
  const [highlightedStation, setHighlightedStation] = useState<StationId | null>(null);

  useEffect(() => {
    const nextId = snapshot.activeVipCritic?.id ?? null;
    if (nextId !== lastVipCriticIdRef.current) {
      lastVipCriticIdRef.current = nextId;
      setVipCardMode('expanded');
    }
  }, [snapshot.activeVipCritic?.id]);

  const [referralTick, setReferralTick] = useState(0);
  const [referralLinkCopied, setReferralLinkCopied] = useState(false);
  const referralCopyTimerRef = useRef<number | null>(null);
  const sfxPreviewTsRef = useRef(0);
  const [payoutHistory, setPayoutHistory] = useState<PayPalPayoutRequest[]>(() =>
    payoutService.getHistory(initialBootRef.current?.accountId ?? null),
  );
  const lastNonZeroSfxRef = useRef<number>(sfxVolume > 0 ? sfxVolume : 80);
  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(() =>
    saveService.loadGraphicsSettings(),
  );
  const [accessibilitySettings, setAccessibilitySettings] = useState<AccessibilitySettings>(() =>
    saveService.loadAccessibilitySettings(),
  );
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = accessibilitySettings.reducedCameraMotion
      ? 'true'
      : 'false';
  }, [accessibilitySettings.reducedCameraMotion]);
  const [editMode, setEditMode] = useState(false);
  const editModeRef = useRef(editMode);
  editModeRef.current = editMode;
  const [editPanelPos, setEditPanelPos] = useState<EditPanelPosition | null>(() => {
    try {
      const raw = localStorage.getItem('migamia_edit_panel_ui_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { pos?: { x?: unknown; y?: unknown } | null };
      if (
        parsed?.pos &&
        typeof parsed.pos.x === 'number' &&
        Number.isFinite(parsed.pos.x) &&
        typeof parsed.pos.y === 'number' &&
        Number.isFinite(parsed.pos.y)
      ) {
        return { x: parsed.pos.x, y: parsed.pos.y };
      }
    } catch {
      // Ignorar errores de lectura de preferencia visual
    }
    return null;
  });
  const [editPanelMinimized, setEditPanelMinimized] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('migamia_edit_panel_ui_v1');
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { minimized?: unknown };
      return parsed?.minimized === true;
    } catch {
      return false;
    }
  });
  const [editPanelTab, setEditPanelTab] = useState<EditPanelTab>(() => {
    try {
      const raw = localStorage.getItem('migamia_edit_panel_ui_v1');
      if (!raw) return 'tools';
      const parsed = JSON.parse(raw) as { tab?: unknown };
      if (parsed?.tab === 'presets' || parsed?.tab === 'warehouse' || parsed?.tab === 'tools') {
        return parsed.tab;
      }
    } catch {
      // Ignorar
    }
    return 'tools';
  });
  useEffect(() => {
    try {
      localStorage.setItem(
        'migamia_edit_panel_ui_v1',
        JSON.stringify({
          pos: editPanelPos,
          minimized: editPanelMinimized,
          tab: editPanelTab,
        }),
      );
    } catch {
      // Ignorar errores de cuota
    }
  }, [editPanelPos, editPanelMinimized, editPanelTab]);
  const [firstPersonMode, setFirstPersonMode] = useState(false);
  const [fpPanelMinimized, setFpPanelMinimized] = useState(false);
  const [fpPerspective, setFpPerspective] = useState<FirstPersonPerspective>('eye');
  const [cleanView, setCleanView] = useState(false);
  const [wallCutaway, setWallCutaway] = useState(true);
  const [placementDraft, setPlacementDraft] = useState<PlacementDraft | null>(null);
  const [placementView, setPlacementView] = useState<PlacementCameraView>('top');
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<MovableObjectId | null>(null);
  const [selectedPlacedAnchor, setSelectedPlacedAnchor] = useState<{ x: number; y: number } | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<PrincipalBakerId | null>(null);
  const [selectedEmployeeAnchor, setSelectedEmployeeAnchor] = useState<{ x: number; y: number } | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [customDuelRival, setCustomDuelRival] = useState<CustomDuelRivalProfile | null>(null);
  const [duelAutoStartFromLobby, setDuelAutoStartFromLobby] = useState(false);
  const [activeDuelRoom, setActiveDuelRoom] = useState<DuelRoomState | null>(null);
  const [incomingDuelInvites, setIncomingDuelInvites] = useState<DuelRoomState[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<IncomingFriendRequest[]>([]);
  const [pendingFriendGifts, setPendingFriendGifts] = useState<DailyFriendGift[]>([]);
  const [firestoreStatus, setFirestoreStatus] = useState<FirestoreConnectionState>('checking');
  const [isResettingMultiplayerState, setIsResettingMultiplayerState] = useState(false);
  const [resetMultiplayerNotice, setResetMultiplayerNotice] = useState<string | null>(null);
  const seenDuelInviteIdsRef = useRef<Set<string>>(new Set());
  const seenFriendRequestIdsRef = useRef<Set<string>>(new Set());
  const seenFriendGiftIdsRef = useRef<Set<string>>(new Set());
  const hasHydratedInvitesRef = useRef(false);
  const hasHydratedFriendReqsRef = useRef(false);
  const hasHydratedFriendGiftsRef = useRef(false);
  const [recoverableDuelRoom, setRecoverableDuelRoom] = useState<{
    room: DuelRoomState;
    role: 'host' | 'guest';
    expiresAtMs: number;
    graceRemainingSec: number;
  } | null>(null);
  const [playerRankedStats, setPlayerRankedStats] = useState<PlayerRankedStats>(() =>
    loadLocalRankedStats(null),
  );
  const [knownFriendUids, setKnownFriendUids] = useState<Set<string>>(() => new Set());
  const [ownAvatar, setOwnAvatar] = useState<PlayerAvatarConfig>(() =>
    loadLocalPlayerAvatar(null),
  );
  const [ownEquippedTitle, setOwnEquippedTitle] = useState<BakeryTitleId>(() =>
    loadLocalEquippedTitle(null),
  );
  const [ownEquippedFrame, setOwnEquippedFrame] = useState<BakeryAvatarFrameId>(() =>
    loadLocalEquippedFrame(null),
  );
  const [selfProfileModalOpen, setSelfProfileModalOpen] = useState(false);
  const [quickOnboardingOpen, setQuickOnboardingOpen] = useState(false);
  const [matchmakingState, setMatchmakingState] = useState<MatchmakingUiState>({
    status: 'idle',
    elapsedSec: 0,
    activeQueueCount: 0,
    errorMessage: null,
  });
  const matchmakingHandleRef = useRef<MatchmakingSearchHandle | null>(null);
  const matchmakingTimerRef = useRef<number | null>(null);
  const matchmakingStartMsRef = useRef<number>(0);
  const matchmakingResetTimerRef = useRef<number | null>(null);
  const matchmakingSessionSeqRef = useRef<number>(0);
  const matchmakingActiveRef = useRef<boolean>(false);

  const stopMatchmakingTimer = useCallback(() => {
    if (matchmakingTimerRef.current !== null) {
      window.clearInterval(matchmakingTimerRef.current);
      matchmakingTimerRef.current = null;
    }
    if (matchmakingResetTimerRef.current !== null) {
      window.clearTimeout(matchmakingResetTimerRef.current);
      matchmakingResetTimerRef.current = null;
    }
  }, []);

  const handleCancelRankedMatchmaking = useCallback(() => {
    matchmakingSessionSeqRef.current += 1;
    matchmakingActiveRef.current = false;
    stopMatchmakingTimer();
    const activeHandle = matchmakingHandleRef.current;
    matchmakingHandleRef.current = null;
    if (activeHandle) {
      void activeHandle.cancel();
    } else {
      void matchmakingService.leaveQueue();
    }
    setMatchmakingState({
      status: 'idle',
      elapsedSec: 0,
      activeQueueCount: 0,
      errorMessage: null,
    });
  }, [stopMatchmakingTimer]);

  const handleStartRankedMatchmaking = useCallback(() => {
    if (
      matchmakingActiveRef.current ||
      matchmakingHandleRef.current ||
      activeDuelRoom ||
      duelStage !== 'none'
    ) {
      return;
    }
    stopMatchmakingTimer();
    const sessionSeq = ++matchmakingSessionSeqRef.current;
    matchmakingActiveRef.current = true;
    const selfTag = snapshot.bakeryTagCode || '0000';
    const selfName = snapshot.bakeryName.trim() || 'Miga Mía';
    matchmakingStartMsRef.current = Date.now();
    setMatchmakingState({
      status: 'searching',
      elapsedSec: 0,
      activeQueueCount: 1,
      errorMessage: null,
    });

    matchmakingTimerRef.current = window.setInterval(() => {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - matchmakingStartMsRef.current) / 1000));
      setMatchmakingState((prev) =>
        prev.status === 'searching' ? { ...prev, elapsedSec } : prev,
      );
    }, 1000);

    void matchmakingService
      .startRankedSearch(
        {
          bakeryName: selfName,
          tagCode: selfTag,
          fullTag: snapshot.bakeryFullTag || `${selfName}#${selfTag}`,
          cityCode: snapshot.currentCountryCode,
          level: snapshot.level,
          rankedStats: playerRankedStats,
        },
        {
          onQueueCountChange: (activeCount) => {
            if (matchmakingSessionSeqRef.current !== sessionSeq) return;
            setMatchmakingState((prev) =>
              prev.status === 'searching' ? { ...prev, activeQueueCount: activeCount } : prev,
            );
          },
          onMatchFound: (room) => {
            if (matchmakingSessionSeqRef.current !== sessionSeq) return;
            matchmakingActiveRef.current = false;
            stopMatchmakingTimer();
            matchmakingHandleRef.current = null;
            soundEngine.playLevelUp();
            setMatchmakingState({
              status: 'matched',
              elapsedSec: 0,
              activeQueueCount: 0,
              errorMessage: null,
            });
            setFriendsModalOpen(false);
            setActiveDuelRoom(room);
            matchmakingResetTimerRef.current = window.setTimeout(() => {
              matchmakingResetTimerRef.current = null;
              setMatchmakingState({
                status: 'idle',
                elapsedSec: 0,
                activeQueueCount: 0,
                errorMessage: null,
              });
            }, 350);
          },
          onError: (code) => {
            if (matchmakingSessionSeqRef.current !== sessionSeq) return;
            matchmakingActiveRef.current = false;
            stopMatchmakingTimer();
            matchmakingHandleRef.current = null;
            const message =
              code === 'auth_required'
                ? lang === 'en'
                  ? 'Sign in with a verified account to use live Ranked Matchmaking.'
                  : 'Inicia sesión con tu cuenta verificada para usar el Matchmaking Clasificatorio en vivo.'
                : code === 'offline'
                  ? lang === 'en'
                    ? 'You need an internet connection to search for live rivals.'
                    : 'Necesitas conexión a internet para buscar rivales en vivo.'
                  : lang === 'en'
                    ? 'Could not connect to the matchmaking queue. Please try again.'
                    : 'No se pudo conectar con la cola de emparejamiento. Inténtalo de nuevo.';
            setMatchmakingState({
              status: 'idle',
              elapsedSec: 0,
              activeQueueCount: 0,
              errorMessage: message,
            });
          },
        },
      )
      .then((handle) => {
        if (!handle) {
          if (matchmakingSessionSeqRef.current === sessionSeq) {
            matchmakingActiveRef.current = false;
          }
          return;
        }
        if (matchmakingSessionSeqRef.current !== sessionSeq || !matchmakingActiveRef.current) {
          void handle.cancel();
          return;
        }
        matchmakingHandleRef.current = handle;
      });
  }, [
    activeDuelRoom,
    duelStage,
    lang,
    playerRankedStats,
    snapshot.bakeryFullTag,
    snapshot.bakeryName,
    snapshot.bakeryTagCode,
    snapshot.currentCountryCode,
    snapshot.level,
    stopMatchmakingTimer,
  ]);

  const handleSaveOwnAvatar = useCallback(
    async (next: PlayerAvatarConfig): Promise<boolean> => {
      const accountId = getAccountProfileId(user);
      setOwnAvatar(next);
      const res = await bakeryDirectoryService.updatePlayerAvatar(accountId, next);
      return res.ok;
    },
    [user],
  );

  const handleSaveOwnTitle = useCallback(
    async (titleId: BakeryTitleId): Promise<boolean> => {
      const accountId = getAccountProfileId(user);
      setOwnEquippedTitle(titleId);
      saveLocalEquippedTitle(accountId, titleId);
      const res = await bakeryDirectoryService.updateEquippedTitle(accountId, titleId);
      return res.ok;
    },
    [user],
  );

  const handleSaveOwnFrame = useCallback(
    async (frameId: BakeryAvatarFrameId): Promise<boolean> => {
      const accountId = getAccountProfileId(user);
      setOwnEquippedFrame(frameId);
      saveLocalEquippedFrame(accountId, frameId);
      const res = await bakeryDirectoryService.updateEquippedFrame(accountId, frameId);
      return res.ok;
    },
    [user],
  );

  // Suscripción en tiempo real a premiumInventory (Boutique VIP) en Firestore + caché local
  useEffect(() => {
    const accountId = getAccountProfileId(user);
    const localPrem = loadLocalPremiumInventory(accountId);
    setPremiumInventory(localPrem);

    const syncOwnedVipOutfitsToSim = (inv: PremiumInventoryState) => {
      const unlockedVipOutfits: ChefOutfitId[] = [];
      for (const sku of inv.ownedItemIds) {
        const item = VIP_CATALOG.find((c) => c.skuId === sku);
        if (item?.chefOutfitId) {
          unlockedVipOutfits.push(item.chefOutfitId);
        }
      }
      if (unlockedVipOutfits.length > 0) {
        simRef.current.syncVipUnlockedChefOutfits(unlockedVipOutfits);
      }
    };
    syncOwnedVipOutfitsToSim(localPrem);

    const unsubPremium = vipPaymentService.subscribeToPremiumInventory(accountId, (inv) => {
      setPremiumInventory(inv ?? createEmptyPremiumInventory());
      syncOwnedVipOutfitsToSim(inv);
    });

    return () => {
      unsubPremium();
    };
  }, [user, cloudAuthReadyUid]);

  // Sincronización en tiempo real de rango/LP, avatar, título, marco, lista de amigos (bidireccional) e invitaciones de duelo
  useEffect(() => {
    const accountId = getAccountProfileId(user);
    setPlayerRankedStats(loadLocalRankedStats(accountId));
    const localAvatar = loadLocalPlayerAvatar(accountId);
    const localIdentity = loadLocalIdentityProfile(accountId);
    setOwnAvatar({
      avatarUrl: localAvatar.avatarUrl || localIdentity?.avatarUrl || '',
      avatarPreset:
        localAvatar.avatarPreset ||
        localIdentity?.avatarPreset ||
        deriveDefaultAvatarPreset(localIdentity?.fullTag || accountId || 'miga'),
    });
    const resolvedTitle = isValidBakeryTitleId(localIdentity?.equippedTitle)
      ? localIdentity.equippedTitle
      : loadLocalEquippedTitle(accountId);
    setOwnEquippedTitle(resolvedTitle || DEFAULT_EQUIPPED_TITLE);
    const resolvedFrame = isValidAvatarFrameId(localIdentity?.equippedFrame)
      ? localIdentity.equippedFrame
      : loadLocalEquippedFrame(accountId);
    setOwnEquippedFrame(resolvedFrame || DEFAULT_EQUIPPED_FRAME);
    void rankedEloService.loadPlayerRankedStats(accountId).then((stats) => {
      setPlayerRankedStats(stats);
    });

    hasHydratedInvitesRef.current = false;
    hasHydratedFriendReqsRef.current = false;
    seenDuelInviteIdsRef.current.clear();
    seenFriendRequestIdsRef.current.clear();

    const unsubFriends = bakeryDirectoryService.subscribeToFriendsRealtime(
      accountId,
      (list) => {
        const nextSet = new Set<string>();
        for (const f of list) {
          nextSet.add(f.friendUid);
          nextSet.add(f.fullTag.toLowerCase());
        }
        setKnownFriendUids(nextSet);
      },
      (requests) => {
        if (hasHydratedFriendReqsRef.current) {
          const hasBrandNew = requests.some(
            (r) => !seenFriendRequestIdsRef.current.has(r.friendshipId),
          );
          if (hasBrandNew) {
            soundEngine.playUiStart();
          }
        } else {
          hasHydratedFriendReqsRef.current = true;
        }
        seenFriendRequestIdsRef.current = new Set(requests.map((r) => r.friendshipId));
        setIncomingFriendRequests(requests);
      },
    );

    const unsubInvites = multiplayerDuelService.subscribeToIncomingInvites((invites) => {
      if (hasHydratedInvitesRef.current) {
        const hasBrandNew = invites.some((inv) => !seenDuelInviteIdsRef.current.has(inv.roomId));
        if (hasBrandNew) {
          soundEngine.playUiStart();
        }
      } else {
        hasHydratedInvitesRef.current = true;
      }
      seenDuelInviteIdsRef.current = new Set(invites.map((inv) => inv.roomId));
      setIncomingDuelInvites(invites);
    });

    return () => {
      unsubFriends();
      unsubInvites();
      handleCancelRankedMatchmaking();
    };
  }, [user, cloudAuthReadyUid, handleCancelRankedMatchmaking]);

  // Estado real de conectividad con Firestore para el diagnóstico discreto en Liga y Ajustes
  useEffect(() => {
    return subscribeFirestoreConnectionState(setFirestoreStatus);
  }, []);

  // Regalos diarios entrantes de amigos (sincronizados en tiempo real con Firestore)
  useEffect(() => {
    const accountId = getAccountProfileId(user);
    hasHydratedFriendGiftsRef.current = false;
    seenFriendGiftIdsRef.current.clear();

    const unsubGifts = friendGiftsService.subscribeToIncomingPendingGifts(accountId, (gifts) => {
      if (hasHydratedFriendGiftsRef.current) {
        const hasBrandNew = gifts.some((g) => !seenFriendGiftIdsRef.current.has(g.giftId));
        if (hasBrandNew) {
          soundEngine.playUiStart();
        }
      } else {
        hasHydratedFriendGiftsRef.current = true;
      }
      seenFriendGiftIdsRef.current = new Set(gifts.map((g) => g.giftId));
      setPendingFriendGifts(gifts);
    });

    return () => {
      unsubGifts();
    };
  }, [user, cloudAuthReadyUid]);

  // Actualización de presencia en Firestore únicamente al cambiar de estado (`online`, `in_lobby`, `in_duel`)
  useEffect(() => {
    if (!user || user.isGuest || !cloudAuthReadyUid) return;
    const nextPresence =
      duelStage === 'duel'
        ? 'in_duel'
        : activeDuelRoom
          ? 'in_lobby'
          : 'online';
    void multiplayerDuelService.setPresenceStatus(nextPresence);
  }, [user, cloudAuthReadyUid, duelStage, activeDuelRoom]);

  // Limpieza y recuperación de presencia al ocultar/cerrar o volver a la pestaña (nunca atrapado en `in_duel` o `in_lobby`)
  useEffect(() => {
    if (!user || user.isGuest || !cloudAuthReadyUid) return;
    const handleUnload = () => {
      void multiplayerDuelService.setPresenceStatus('offline', { force: true });
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && duelStage === 'none' && !activeDuelRoom) {
        void multiplayerDuelService.setPresenceStatus('online', { force: true });
      }
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, cloudAuthReadyUid, duelStage, activeDuelRoom]);

  // Detección automática de sala de duelo activa recuperable dentro del margen de reconexión de 20s
  useEffect(() => {
    if (!user || user.isGuest || !cloudAuthReadyUid) {
      setRecoverableDuelRoom(null);
      return;
    }
    if (activeDuelRoom || duelStage !== 'none') {
      setRecoverableDuelRoom(null);
      return;
    }

    const accountId = getAccountProfileId(user);
    let cancelled = false;

    const checkRecoverable = async () => {
      const found = await multiplayerDuelService.findRecoverableActiveRoom(accountId);
      if (cancelled || !found) return;
      const now = Date.now();
      const selfDisconnectedAt =
        found.role === 'host'
          ? found.room.hostDisconnectedAt ?? 0
          : found.room.guestDisconnectedAt ?? 0;
      const expiresAtMs =
        selfDisconnectedAt > 0
          ? selfDisconnectedAt + DUEL_RECONNECT_GRACE_MS
          : now + DUEL_RECONNECT_GRACE_MS;
      const remainingSec = Math.max(0, Math.ceil((expiresAtMs - now) / 1000));
      if (remainingSec <= 0) {
        clearActiveDuelRoomPointer(accountId);
        return;
      }
      setRecoverableDuelRoom({
        room: found.room,
        role: found.role,
        expiresAtMs,
        graceRemainingSec: remainingSec,
      });
    };

    void checkRecoverable();
    const handleOnline = () => {
      void checkRecoverable();
    };
    window.addEventListener('online', handleOnline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
    };
  }, [user, cloudAuthReadyUid, activeDuelRoom, duelStage]);

  // Cuenta regresiva del banner flotante de reconexión a sala activa (20s)
  useEffect(() => {
    if (!recoverableDuelRoom) return;
    const accountId = getAccountProfileId(user);
    const timer = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((recoverableDuelRoom.expiresAtMs - Date.now()) / 1000),
      );
      if (remaining <= 0) {
        clearActiveDuelRoomPointer(accountId);
        setRecoverableDuelRoom(null);
      } else {
        setRecoverableDuelRoom((prev) =>
          prev ? { ...prev, graceRemainingSec: remaining } : null,
        );
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [recoverableDuelRoom?.room.roomId, recoverableDuelRoom?.expiresAtMs, user]);

  const handleInviteProfileToDuel = useCallback(
    async (target: BakeryIdentityProfile) => {
      handleCancelRankedMatchmaking();
      const accountId = getAccountProfileId(user) || 'guest';
      const selfTag = snapshot.bakeryTagCode || '0000';
      const selfName = snapshot.bakeryName.trim() || 'Miga Mía';
      const room = await multiplayerDuelService.createDuelInviteRoom({
        host: {
          uid: accountId,
          bakeryName: selfName,
          tagCode: selfTag,
          fullTag: snapshot.bakeryFullTag || `${selfName}#${selfTag}`,
          cityCode: snapshot.currentCountryCode,
          level: snapshot.level,
          rankTier: playerRankedStats.rankTier,
          rankDivision: playerRankedStats.rankDivision,
          lp: playerRankedStats.lp,
          eloRating: playerRankedStats.eloRating,
          wins: playerRankedStats.wins,
          losses: playerRankedStats.losses,
          avatarUrl: ownAvatar.avatarUrl || undefined,
          avatarPreset: ownAvatar.avatarPreset,
          equippedTitle: ownEquippedTitle,
        },
        guest: {
          uid: target.uid,
          bakeryName: target.bakeryName,
          tagCode: target.tagCode,
          fullTag: target.fullTag,
          cityCode: target.cityCode,
          level: target.level,
          rankTier: target.rankTier,
          rankDivision: target.rankDivision,
          lp: target.lp,
          eloRating: target.eloRating,
          wins: target.wins,
          losses: target.losses,
          avatarUrl: target.avatarUrl,
          avatarPreset: target.avatarPreset,
          equippedTitle: target.equippedTitle,
        },
      });
      setFriendsModalOpen(false);
      setActiveDuelRoom(room);
    },
    [
      user,
      snapshot.bakeryName,
      snapshot.bakeryTagCode,
      snapshot.bakeryFullTag,
      snapshot.currentCountryCode,
      snapshot.level,
      playerRankedStats,
      ownAvatar,
      ownEquippedTitle,
      handleCancelRankedMatchmaking,
    ],
  );

  const handleAcceptIncomingInvite = useCallback(
    async (inviteRoom: DuelRoomState) => {
      handleCancelRankedMatchmaking();
      soundEngine.playUiStart();
      setIncomingDuelInvites((prev) => prev.filter((r) => r.roomId !== inviteRoom.roomId));
      await multiplayerDuelService.acceptDuelInvite(inviteRoom.roomId, playerRankedStats);
      setFriendsModalOpen(false);
      setActiveDuelRoom({
        ...inviteRoom,
        status: 'lobby',
        guestRankTier: playerRankedStats.rankTier,
        guestRankDivision: playerRankedStats.rankDivision,
        guestLp: playerRankedStats.lp,
        guestElo: playerRankedStats.eloRating,
        guestWins: playerRankedStats.wins,
        guestLosses: playerRankedStats.losses,
      });
    },
    [playerRankedStats, handleCancelRankedMatchmaking],
  );

  const handleDeclineIncomingInvite = useCallback((inviteRoom: DuelRoomState) => {
    soundEngine.playUiTap();
    setIncomingDuelInvites((prev) => prev.filter((r) => r.roomId !== inviteRoom.roomId));
    void multiplayerDuelService.updateRoomStatus(inviteRoom.roomId, 'cancelled');
  }, []);

  const handleRematchFromHistory = useCallback(
    (entry: DuelHistoryEntry) => {
      const fallbackStats = deriveRivalRankedStats(
        snapshot.level,
        entry.rivalTagCode.charCodeAt(0) || 2,
      );
      const lowerName = entry.rivalBakeryName.toLowerCase();
      const targetProfile: BakeryIdentityProfile = {
        uid: entry.rivalUid,
        bakeryName: entry.rivalBakeryName,
        tagCode: entry.rivalTagCode,
        fullTag: entry.rivalFullTag,
        bakeryNameLower: lowerName,
        fullTagLower: entry.rivalFullTag.toLowerCase(),
        normalizedName: lowerName,
        normalizedFullTag: entry.rivalFullTag.toLowerCase(),
        cityCode: entry.cityCode || snapshot.currentCountryCode,
        level: snapshot.level,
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
      setSelfProfileModalOpen(false);
      void handleInviteProfileToDuel(targetProfile);
    },
    [snapshot.level, snapshot.currentCountryCode, handleInviteProfileToDuel],
  );

  const handleLaunchDuelFromLobby = useCallback(
    (room: DuelRoomState) => {
      const selfUid = getAccountProfileId(user) || 'guest';
      const isHost = room.hostUid === selfUid || !room.isLiveCloud;
      const modeCfg = DUEL_MODES_CATALOG[room.modeId] ?? DUEL_MODES_CATALOG.artisan_combo;
      const rivalProfile: CustomDuelRivalProfile = isHost
        ? {
            uid: room.guestUid,
            bakeryName: room.guestBakeryName,
            tagCode: room.guestTagCode,
            fullTag: room.guestFullTag,
            cityCode: room.guestCityCode,
            level: room.guestLevel,
            rankTier: room.guestRankTier,
            rankDivision: room.guestRankDivision,
            lp: room.guestLp,
            eloRating: room.guestElo,
            wins: room.guestWins,
            losses: room.guestLosses,
            avatarUrl: room.guestAvatarUrl,
            avatarPreset: room.guestAvatarPreset,
            isGhostChef: room.guestUid.startsWith('ghost_'),
            isLiveCloudRoom: room.isLiveCloud,
            liveRoomRole: 'host',
            durationSecOverride: room.durationSec,
            modeTitle: lang === 'en' ? modeCfg.titleEn : modeCfg.titleEs,
            roomId: room.isLiveCloud ? room.roomId : undefined,
          }
        : {
            uid: room.hostUid,
            bakeryName: room.hostBakeryName,
            tagCode: room.hostTagCode,
            fullTag: room.hostFullTag,
            cityCode: room.hostCityCode,
            level: room.hostLevel,
            rankTier: room.hostRankTier,
            rankDivision: room.hostRankDivision,
            lp: room.hostLp,
            eloRating: room.hostElo,
            wins: room.hostWins,
            losses: room.hostLosses,
            avatarUrl: room.hostAvatarUrl,
            avatarPreset: room.hostAvatarPreset,
            isGhostChef: room.hostUid.startsWith('ghost_'),
            isLiveCloudRoom: room.isLiveCloud,
            liveRoomRole: 'guest',
            durationSecOverride: room.durationSec,
            modeTitle: lang === 'en' ? modeCfg.titleEn : modeCfg.titleEs,
            roomId: room.isLiveCloud ? room.roomId : undefined,
          };

      setRecoverableDuelRoom(null);
      setActiveDuelRoom(null);
      setCustomDuelRival(rivalProfile);
      setDuelAutoStartFromLobby(true);
      setDuelStage('duel');
    },
    [user, lang],
  );

  const handleReconnectActiveDuelRoom = useCallback(async () => {
    if (!recoverableDuelRoom) return;
    const { room, role } = recoverableDuelRoom;
    soundEngine.playUiStart();
    await multiplayerDuelService.sendRoomHeartbeat(room.roomId, role);
    setRecoverableDuelRoom(null);
    if (room.status === 'active') {
      handleLaunchDuelFromLobby(room);
    } else {
      setActiveDuelRoom(room);
    }
  }, [recoverableDuelRoom, handleLaunchDuelFromLobby]);

  const handleAbandonRecoverableDuelRoom = useCallback(() => {
    if (!recoverableDuelRoom) return;
    soundEngine.playUiTap();
    const accountId = getAccountProfileId(user);
    const { room, role } = recoverableDuelRoom;
    const rivalUid = role === 'host' ? room.guestUid : room.hostUid;
    clearActiveDuelRoomPointer(accountId);
    if (room.status === 'active' && rivalUid) {
      void multiplayerDuelService.closeRoomWithForfeit(room.roomId, rivalUid);
    } else {
      void multiplayerDuelService.updateRoomStatus(room.roomId, 'cancelled');
    }
    void multiplayerDuelService.setPresenceStatus('online');
    setRecoverableDuelRoom(null);
  }, [recoverableDuelRoom, user]);
  const [activeLoader, setActiveLoader] = useState<{
    mode: LoadingScreenMode;
    key: number;
    accountLabel?: string;
  } | null>(() => ({
    mode: 'initial',
    key: 1,
  }));
  const activeLoaderRef = useRef(activeLoader);
  activeLoaderRef.current = activeLoader;
  const loaderKeyRef = useRef(1);
  const pendingRevealRef = useRef<(() => void) | null>(null);

  const lastDaySummaryNonceRef = useRef<number>(snapshot.lastDaySummaryNonce);
  const [activeEndOfDaySummary, setActiveEndOfDaySummary] = useState<EndOfDaySummary | null>(null);
  const [eodClosingPending, setEodClosingPending] = useState(false);
  const [dailyStreakAutoOpened, setDailyStreakAutoOpened] = useState(false);

  const triggerActionConfirm = useCallback(
    (tone: 'upgrade' | 'staff' | 'zone' | 'day', title: string, detail?: string) => {
      actionConfirmSeqRef.current += 1;
      setActionConfirmBadge({
        id: actionConfirmSeqRef.current,
        tone,
        title,
        detail,
      });
      if (actionConfirmTimerRef.current !== null) {
        window.clearTimeout(actionConfirmTimerRef.current);
      }
      actionConfirmTimerRef.current = window.setTimeout(() => {
        setActionConfirmBadge(null);
        actionConfirmTimerRef.current = null;
      }, 2400);
    },
    [],
  );

  const handleAcceptIncomingFriendRequest = useCallback(
    async (req: IncomingFriendRequest) => {
      const accountId = getAccountProfileId(userRef.current);
      soundEngine.playUiStart();
      setIncomingFriendRequests((prev) =>
        prev.filter((item) => item.friendshipId !== req.friendshipId),
      );
      await bakeryDirectoryService.acceptIncomingFriendRequest(accountId, req);
      setKnownFriendUids((prev) => {
        const next = new Set(prev);
        next.add(req.fromUid);
        next.add(req.fromFullTag.toLowerCase());
        return next;
      });
      triggerActionConfirm(
        'staff',
        lang === 'en' ? 'Friend added!' : '¡Amigo agregado!',
        req.fromFullTag,
      );
    },
    [lang, triggerActionConfirm],
  );

  const handleDeclineIncomingFriendRequest = useCallback(async (req: IncomingFriendRequest) => {
    soundEngine.playUiTap();
    setIncomingFriendRequests((prev) =>
      prev.filter((item) => item.friendshipId !== req.friendshipId),
    );
    await bakeryDirectoryService.declineIncomingFriendRequest(req.fromUid);
  }, []);

  const handleResetMultiplayerState = useCallback(async () => {
    const accountId = getAccountProfileId(userRef.current);
    handleCancelRankedMatchmaking();
    await matchmakingService.leaveQueue();
    const result = await multiplayerDuelService.releaseStuckRoomsAndPresence(accountId);
    setActiveDuelRoom(null);
    setRecoverableDuelRoom(null);
    setIncomingDuelInvites([]);
    setCustomDuelRival(null);
    setDuelAutoStartFromLobby(false);
    setDuelStage('none');
    void testConnection();
    soundEngine.playUiStart();
    return result;
  }, [handleCancelRankedMatchmaking]);

  const closeAllOverlays = useCallback(
    (opts?: { preserveEditMode?: boolean; preserveDock?: boolean }) => {
      setShopOpen(false);
      setVipBoutiqueOpen(false);
      setDesignOpen(false);
      setStudioOpen(false);
      setRewardsOpen(false);
      setMissionsOpen(false);
      setStatsOpen(false);
      setWorldMapOpen(false);
      setRelocateModalOpen(false);
      setDailyStreakOpen(false);
      setDailySpecialBoardOpen(false);
      setCateringModalOpen(false);
      setRenameOpen(false);
      setFriendsModalOpen(false);
      setPrivacyOpen(false);
      setStoryLogOpen(false);
      setGuideOpen(false);
      setQuickOnboardingOpen(false);
      setSelectedPlacedItemId(null);
      setSelectedPlacedAnchor(null);
      setSelectedEmployeeId(null);
      setSelectedEmployeeAnchor(null);
      setStorageToast(null);
      setCleanView(false);
      setFirstPersonMode(false);
      cameraRef.current?.setFpMoveInput(0, 0, 0);
      if (!opts?.preserveDock) {
        setDockCollapsed(true);
      }
      if (!opts?.preserveEditMode) {
        setEditMode(false);
        setPlacementDraft(null);
      }
    },
    [],
  );

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.lastDaySummaryNonce > lastDaySummaryNonceRef.current &&
      snapshot.lastDaySummary
    ) {
      lastDaySummaryNonceRef.current = snapshot.lastDaySummaryNonce;
      closeAllOverlays();
      setEodClosingPending(false);
      setActiveEndOfDaySummary(snapshot.lastDaySummary);
    }
  }, [phase, activeLoader, snapshot.lastDaySummaryNonce, snapshot.lastDaySummary, closeAllOverlays]);

  useEffect(() => {
    const isFreshDayOneFirstAction =
      snapshot.level === 1 &&
      snapshot.dayNumber === 1 &&
      snapshot.economy.customersServed === 0;
    if (
      phase === 'playing' &&
      !activeLoader &&
      !guideOpen &&
      !offlineReport &&
      !changelogOpen &&
      !activeStoryScene &&
      !activeEndOfDaySummary &&
      !isFreshDayOneFirstAction &&
      dailyStreakStatus.canClaimToday &&
      !dailyStreakAutoOpened
    ) {
      setDailyStreakAutoOpened(true);
      setDailyStreakOpen(true);
    }
  }, [
    phase,
    activeLoader,
    guideOpen,
    offlineReport,
    changelogOpen,
    activeStoryScene,
    activeEndOfDaySummary,
    snapshot.level,
    snapshot.dayNumber,
    snapshot.economy.customersServed,
    dailyStreakStatus.canClaimToday,
    dailyStreakAutoOpened,
  ]);

  const handleViewportReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const startLoader = useCallback(
    (mode: LoadingScreenMode, onReveal: () => void, accountLabel?: string) => {
      loaderKeyRef.current += 1;
      pendingRevealRef.current = onReveal;
      setActiveLoader({
        mode,
        key: loaderKeyRef.current,
        accountLabel,
      });
    },
    [],
  );

  const handleLoaderReveal = useCallback(() => {
    const reveal = pendingRevealRef.current;
    pendingRevealRef.current = null;
    reveal?.();
  }, []);

  const handleLoaderFinished = useCallback(() => {
    pendingRevealRef.current = null;
    setActiveLoader(null);
  }, []);

  useEffect(() => {
    platformBridge.initialize({
      onBeforeAd: () => setAdClockPaused(true),
      onAfterAd: () => setAdClockPaused(false),
    });
    return () => {
      platformBridge.clearAdLifecycleHooks();
      pendingRevealRef.current = null;
      if (adFeedbackTimerRef.current !== null) {
        window.clearTimeout(adFeedbackTimerRef.current);
        adFeedbackTimerRef.current = null;
      }
      if (actionConfirmTimerRef.current !== null) {
        window.clearTimeout(actionConfirmTimerRef.current);
        actionConfirmTimerRef.current = null;
      }
    };
  }, []);

  // Notificación idempotente de carga de escena/transición a portales web (CrazyGames SDK v3)
  useEffect(() => {
    if (!sceneReady || Boolean(activeLoader)) {
      platformBridge.notifyLoadingStart();
    } else {
      platformBridge.notifyLoadingStop();
    }
  }, [sceneReady, activeLoader]);

  // Refs estables para guardar sin duplicar listeners globales de ciclo de vida
  const lifecycleSaveCtxRef = useRef<{
    phase: GamePhase;
    hasOfflineReport: boolean;
    persist: (opts?: { flushCloud?: boolean; forceWrite?: boolean }) => void;
  }>({
    phase: 'title',
    hasOfflineReport: false,
    persist: () => {},
  });

  // Ciclo de vida unificado (pausa inteligente, audio, guardado al salir y cambio de orientación/viewport)
  useEffect(() => {
    const flushStateOnBackground = () => {
      const ctx = lifecycleSaveCtxRef.current;
      if ((ctx.phase === 'playing' || ctx.phase === 'paused') && !ctx.hasOfflineReport) {
        ctx.persist({ flushCloud: true, forceWrite: true });
        void cloudSyncService.flushPendingSave();
      }
    };

    return platformBridge.subscribeAppLifecycle({
      onSuspend: () => {
        setIsAppInactive(true);
        soundEngine.setAppSuspended(true);
        voiceEngine.stopSpeech();
        cameraRef.current?.setFpMoveInput(0, 0, 0);
        flushStateOnBackground();
      },
      onResume: () => {
        setIsAppInactive(false);
        soundEngine.setAppSuspended(false);
      },
      onBeforeUnload: () => {
        flushStateOnBackground();
      },
      onViewportChange: () => {
        if (!saveService.hasCustomHudScale()) {
          setHudScale(saveService.getDefaultHudScale());
        }
      },
    });
  }, []);

  useEffect(() => {
    soundEngine.setCountryMusic(snapshot.currentCountryCode);
  }, [snapshot.currentCountryCode]);

  useEffect(() => {
    soundEngine.setWeatherAmbience(snapshot.weatherId);
  }, [snapshot.weatherId]);

  useEffect(() => {
    soundEngine.setFirstPersonMode(firstPersonMode);
  }, [firstPersonMode]);

  useEffect(() => {
    const hasMenuOpen =
      shopOpen ||
      designOpen ||
      missionsOpen ||
      statsOpen ||
      worldMapOpen ||
      relocateModalOpen ||
      dailyStreakOpen ||
      cateringModalOpen ||
      rewardsOpen ||
      renameOpen ||
      privacyOpen ||
      studioOpen ||
      changelogOpen ||
      Boolean(activeEndOfDaySummary);

    soundEngine.setSceneMode(phase === 'title' || phase === 'naming' ? 'title' : 'gameplay');
    soundEngine.setGameplayTempo(
      snapshot.speed,
      phase !== 'playing' ||
        isAppInactive ||
        Boolean(activeLoader) ||
        hasMenuOpen ||
        isAdActive ||
        Boolean(offlineReport) ||
        Boolean(travelSummary) ||
        Boolean(arrivalTravel) ||
        Boolean(activeStoryScene) ||
        storyLogOpen ||
        duelStage !== 'none',
    );
  }, [
    snapshot.speed,
    phase,
    isAppInactive,
    activeLoader,
    shopOpen,
    designOpen,
    missionsOpen,
    statsOpen,
    worldMapOpen,
    relocateModalOpen,
    dailyStreakOpen,
    cateringModalOpen,
    rewardsOpen,
    renameOpen,
    privacyOpen,
    studioOpen,
    changelogOpen,
    activeEndOfDaySummary,
    isAdActive,
    offlineReport,
    travelSummary,
    arrivalTravel,
    activeStoryScene,
    storyLogOpen,
    duelStage,
  ]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.rushHourNonce > lastRushHourNonceRef.current
    ) {
      lastRushHourNonceRef.current = snapshot.rushHourNonce;
      setRushHourCueVisible(true);
      if (rushHourCueTimerRef.current !== null) {
        window.clearTimeout(rushHourCueTimerRef.current);
      }
      rushHourCueTimerRef.current = window.setTimeout(() => {
        setRushHourCueVisible(false);
        rushHourCueTimerRef.current = null;
      }, 3200);
    }
  }, [phase, activeLoader, snapshot.rushHourNonce]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.festiveStreakNonce > lastFestiveStreakNonceRef.current
    ) {
      lastFestiveStreakNonceRef.current = snapshot.festiveStreakNonce;
      soundEngine.playAchievementClaim();
      juiceRef.current?.triggerCelebration('daily');
      triggerActionConfirm(
        'zone',
        lang === 'en'
          ? `Happy Rhythm! ${snapshot.serviceStreak} happy guests in a row`
          : `¡Buen ritmo! ${snapshot.serviceStreak} clientes felices seguidos`,
        lang === 'en'
          ? '+25% tips & snappy ovens for 30s'
          : '+25% en propinas y hornos más ágiles por 30s',
      );
    }
  }, [
    phase,
    activeLoader,
    snapshot.festiveStreakNonce,
    snapshot.serviceStreak,
    lang,
    triggerActionConfirm,
  ]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.vipReviewNonce > lastVipReviewNonceRef.current &&
      snapshot.lastVipReview
    ) {
      lastVipReviewNonceRef.current = snapshot.vipReviewNonce;
      setActiveVipReview(snapshot.lastVipReview);
      setVipReviewVisible(true);
      if (vipReviewTimerRef.current !== null) {
        window.clearTimeout(vipReviewTimerRef.current);
      }
      vipReviewTimerRef.current = window.setTimeout(() => {
        setVipReviewVisible(false);
        vipReviewTimerRef.current = null;
      }, 3600);
    }
  }, [phase, activeLoader, snapshot.vipReviewNonce, snapshot.lastVipReview]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.customerReviewNonce > lastCustomerReviewNonceRef.current &&
      snapshot.lastCustomerReview
    ) {
      lastCustomerReviewNonceRef.current = snapshot.customerReviewNonce;
      setActiveCustomerReview(snapshot.lastCustomerReview);
      setCustomerReviewVisible(true);
      if (customerReviewTimerRef.current !== null) {
        window.clearTimeout(customerReviewTimerRef.current);
      }
      customerReviewTimerRef.current = window.setTimeout(() => {
        setCustomerReviewVisible(false);
        customerReviewTimerRef.current = null;
      }, 4200);
    }
  }, [phase, activeLoader, snapshot.customerReviewNonce, snapshot.lastCustomerReview]);

  useEffect(() => {
    return () => {
      if (rushHourCueTimerRef.current !== null) {
        window.clearTimeout(rushHourCueTimerRef.current);
        rushHourCueTimerRef.current = null;
      }
      if (vipReviewTimerRef.current !== null) {
        window.clearTimeout(vipReviewTimerRef.current);
        vipReviewTimerRef.current = null;
      }
      if (customerReviewTimerRef.current !== null) {
        window.clearTimeout(customerReviewTimerRef.current);
        customerReviewTimerRef.current = null;
      }
      if (storageToastTimerRef.current !== null) {
        window.clearTimeout(storageToastTimerRef.current);
        storageToastTimerRef.current = null;
      }
    };
  }, []);

  const [storageToast, setStorageToast] = useState<{
    baseId: MovableObjectId;
    level: number;
    groupCount: number;
    totalStored: number;
  } | null>(null);
  const storageToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = AdService.subscribe(setAdState);
    void AdService.initialize().then(() => {
      AdService.preloadRewardedAd('double_revenue');
      AdService.preloadRewardedAd('free_tickets');
      AdService.preloadRewardedAd('offline_double');
    });
    return unsubscribe;
  }, []);

  // Al llenar la barra de XP al 100%, desbloquea el botón compacto "DUELO DE NIVEL" en la barra superior sin interrumpir el horneado
  useEffect(() => {
    if (
      phase === 'playing' &&
      !offlineReport &&
      !isAdActive &&
      snapshot.duelReady &&
      snapshot.duelTriggerNonce > lastDuelNonceRef.current
    ) {
      lastDuelNonceRef.current = snapshot.duelTriggerNonce;
      soundEngine.playOvenDing();
    }
  }, [
    phase,
    offlineReport,
    isAdActive,
    snapshot.duelReady,
    snapshot.duelTriggerNonce,
  ]);

  const persistDebounceTimerRef = useRef<number | null>(null);

  const cancelScheduledPersist = useCallback(() => {
    if (persistDebounceTimerRef.current !== null) {
      window.clearTimeout(persistDebounceTimerRef.current);
      persistDebounceTimerRef.current = null;
    }
  }, []);

  const persistNow = useCallback(
    (opts?: { flushCloud?: boolean; forceWrite?: boolean }) => {
      cancelScheduledPersist();
      const accountId = getAccountProfileId(userRef.current);
      if (!accountId) return;
      saveService.saveGame(accountId, simRef.current.exportSaveState(), opts);
      setHasSavedProgress(true);
    },
    [cancelScheduledPersist],
  );

  const schedulePersist = useCallback(
    (delayMs = 550) => {
      if (persistDebounceTimerRef.current !== null) {
        window.clearTimeout(persistDebounceTimerRef.current);
      }
      persistDebounceTimerRef.current = window.setTimeout(() => {
        persistDebounceTimerRef.current = null;
        const accountId = getAccountProfileId(userRef.current);
        if (!accountId) return;
        saveService.saveGame(accountId, simRef.current.exportSaveState());
        setHasSavedProgress(true);
      }, delayMs);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (persistDebounceTimerRef.current !== null) {
        window.clearTimeout(persistDebounceTimerRef.current);
        persistDebounceTimerRef.current = null;
      }
    };
  }, []);

  const syncHud = useCallback(() => {
    setSnapshot(simRef.current.getSnapshot());
  }, []);

  // Sincronizar desbloqueo automático de Recetas Exclusivas de Liga en la panadería principal
  useEffect(() => {
    if (phase !== 'playing') return;
    const accountId = getAccountProfileId(user);
    const localSeason = loadLocalSeasonProgress(accountId, playerRankedStats);
    const newlyUnlocked = simRef.current.syncLeagueRecipeUnlocks(
      playerRankedStats.rankTier,
      localSeason.peakRankTier,
    );
    if (newlyUnlocked.length > 0) {
      const firstRecipeName = getProductText(newlyUnlocked[0], lang).name;
      triggerActionConfirm(
        'upgrade',
        lang === 'en' ? 'League Recipe Unlocked!' : '¡Receta Exclusiva de Liga!',
        newlyUnlocked.length === 1
          ? firstRecipeName
          : `${firstRecipeName} (+${newlyUnlocked.length - 1})`,
      );
      persistNow();
      syncHud();
    }
  }, [phase, user, playerRankedStats, lang, triggerActionConfirm, persistNow, syncHud]);

  const handleUserChange = useCallback(
    (nextUser: AuthUser | null) => {
      userRef.current = nextUser;
      setUser(nextUser);

      // Limpiar cualquier modal/estado transitorio de la sesión anterior
      voiceEngine.stopSpeech();
      setConfirmReset(false);
      setShopOpen(false);
      setDesignOpen(false);
      setMissionsOpen(false);
      setStatsOpen(false);
      setWorldMapOpen(false);
      setRelocateModalOpen(false);
      setDailyStreakOpen(false);
      setRewardsOpen(false);
      setRenameOpen(false);
      setChangelogOpen(false);
      setDuelStage('none');
      setPostDuelContext(null);
      setTravelSummary(null);
      setArrivalTravel(null);
      setHighlightedStation(null);
      setEditMode(false);
      setPlacementDraft(null);
      setSelectedPlacedItemId(null);
      setActiveTab('bake');
      AdService.cancelActiveWebAd();

      // Crear siempre una simulación fresca en memoria para evitar fugas de progreso
      const nextSim = new BakerySimulation();
      const nextAccountId = getAccountProfileId(nextUser);

      if (nextAccountId) {
        const saved = saveService.loadGame(nextAccountId);
        let nextHasSave = Boolean(saved);
        if (saved) {
          nextSim.importSaveState(saved);
          if (typeof saved.hudScale === 'number') {
            setHudScale(saveService.saveHudScale(saved.hudScale));
            setIsCustomHudScale(true);
          }
          setOfflineReport(saveService.calculateOfflineEarnings(saved));
        } else {
          setOfflineReport(null);
        }
        if (nextUser && !nextUser.isGuest) {
          const unclaimed = referralService.consumeUnclaimedTickets(nextAccountId);
          if (unclaimed > 0) {
            nextSim.creditReferralTickets(unclaimed);
            saveService.saveGame(nextAccountId, nextSim.exportSaveState());
            nextHasSave = true;
          }
        }
        setHasSavedProgress(nextHasSave);
        setDailyStreakStatus(saveService.getDailyStreakStatus(nextAccountId));
        setPayoutHistory(payoutService.getHistory(nextAccountId));
        setGuideOpen(!saveService.loadTutorialSeen(nextAccountId));
        setGuideStep(0);
        setGuided60Done(saveService.loadGuided60Done(nextAccountId));
        setGuided60ElapsedSec(0);
        setGuided60Celebrate(false);
        setGuidedActions({ baked: false, stocked: false, collected: false, cleaned: false });
        setReferralTick((v) => v + 1);
      } else {
        // Al cerrar sesión: memoria limpia en nivel 1 y portada limpia sin progreso previo
        setHasSavedProgress(false);
        setOfflineReport(null);
        setDailyStreakStatus(saveService.getDailyStreakStatus(null));
        setPayoutHistory([]);
        setGuideOpen(true);
        setGuideStep(0);
        setGuided60Done(false);
        setGuided60ElapsedSec(0);
        setGuided60Celebrate(false);
        setGuidedActions({ baked: false, stocked: false, collected: false, cleaned: false });
        setPhase('title');
      }

      simRef.current = nextSim;
      lastDuelNonceRef.current = nextSim.duelTriggerNonce;
      lastRushHourNonceRef.current = nextSim.rushHourNonce;
      lastFestiveStreakNonceRef.current = nextSim.festiveStreakNonce;
      setRushHourCueVisible(false);
      lastVipReviewNonceRef.current = nextSim.vipReviewNonce;
      lastStoryVipNonceRef.current = nextSim.vipReviewNonce;
      lastStoryMidnightNonceRef.current = nextSim.lastDaySummaryNonce;
      setActiveStoryScene(null);
      setStoryLogOpen(false);
      if (vipReviewTimerRef.current !== null) {
        window.clearTimeout(vipReviewTimerRef.current);
        vipReviewTimerRef.current = null;
      }
      setVipReviewVisible(false);
      setActiveVipReview(null);
      lastCustomerReviewNonceRef.current = nextSim.customerReviewNonce;
      if (customerReviewTimerRef.current !== null) {
        window.clearTimeout(customerReviewTimerRef.current);
        customerReviewTimerRef.current = null;
      }
      setCustomerReviewVisible(false);
      setActiveCustomerReview(null);
      setSnapshot(nextSim.getSnapshot());
    },
    [],
  );

  // (El reajuste automático de hudScale ante resize/orientationchange vive en platformBridge.subscribeAppLifecycle)

  const handleHudScaleChange = useCallback((nextScale: number) => {
    const saved = saveService.saveHudScale(nextScale);
    setHudScale(saved);
    setIsCustomHudScale(true);
    const accountId = getAccountProfileId(userRef.current);
    if (accountId) {
      saveService.saveGame(accountId, simRef.current.exportSaveState());
    }
  }, []);

  const handleResetHudScale = useCallback(() => {
    const def = saveService.resetHudScale();
    setHudScale(def);
    setIsCustomHudScale(false);
    const accountId = getAccountProfileId(userRef.current);
    if (accountId) {
      saveService.saveGame(accountId, simRef.current.exportSaveState());
    }
  }, []);

  const handleExportBackupCode = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    return saveService.exportBackupCode(accountId, simRef.current.exportSaveState());
  }, []);

  const handleImportBackupCode = useCallback(
    (rawCode: string) => {
      const accountId = getAccountProfileId(userRef.current) || 'guest';
      const result = saveService.importBackupCode(accountId, rawCode);
      if (!result.ok || !result.data) {
        return { ok: false, errorCode: result.errorCode };
      }
      simRef.current.importSaveState(result.data);
      if (typeof result.data.hudScale === 'number') {
        setHudScale(result.data.hudScale);
        setIsCustomHudScale(true);
      }
      if (result.data.bakeryName?.trim()) {
        authService.markIntroSeen(accountId);
      }
      if (result.data.lastSeenChangelogVersion === CURRENT_GAME_VERSION) {
        setChangelogOpen(false);
      }
      setHasSavedProgress(true);
      setOfflineReport(null);
      syncHud();
      return { ok: true, level: result.data.level };
    },
    [syncHud],
  );

  const handleCloseChangelog = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    saveService.saveLastSeenChangelogVersion(accountId, CURRENT_GAME_VERSION);
    setChangelogOpen(false);
  }, []);

  const handleManualCloudSync = useCallback(async (): Promise<boolean> => {
    const accountId = getAccountProfileId(userRef.current);
    if (!accountId || !cloudSyncService.isActiveFirebaseAccount(accountId)) return false;
    if (!cloudSyncService.isOnline()) return false;
    const currentState = simRef.current.exportSaveState();
    const syncedSave = await saveService.syncFromCloud(accountId, currentState);
    if (syncedSave) {
      simRef.current.importSaveState(syncedSave);
      if (typeof syncedSave.hudScale === 'number') {
        setHudScale(syncedSave.hudScale);
        setIsCustomHudScale(true);
      }
      if (syncedSave.bakeryName?.trim()) {
        authService.markIntroSeen(accountId);
      }
      if (syncedSave.lastSeenChangelogVersion === CURRENT_GAME_VERSION) {
        setChangelogOpen(false);
      }
      setHasSavedProgress(true);
      syncHud();
    }
    return saveService.flushCloudSave(accountId, simRef.current.exportSaveState());
  }, [syncHud]);

  // Suscripción al estado de Firebase Auth en web/móvil (desactivado automáticamente dentro de CrazyGames)
  useEffect(() => {
    if (cloudSyncService.isExternalLoginDisabled()) return;
    return cloudSyncService.subscribeAuth((identity) => {
      setCloudAuthReadyUid(identity?.uid ?? null);
      if (identity && userRef.current?.id !== identity.uid) {
        handleUserChange(authService.applyCloudIdentity(identity));
      }
    });
  }, [handleUserChange]);

  // Sincronización no destructiva con la nube (Firebase Cloud Firestore o CrazyGames Cloud Data)
  useEffect(() => {
    const accountId = getAccountProfileId(user);
    if (!accountId) return;
    let cancelled = false;
    void saveService.syncFromCloud(accountId, simRef.current.exportSaveState()).then((cloudSave) => {
      if (cancelled || !cloudSave) return;
      if (cloudSave.lastSeenChangelogVersion === CURRENT_GAME_VERSION) {
        setChangelogOpen(false);
      }
      const currentState = simRef.current.exportSaveState();
      const isFirebaseAccount = cloudSyncService.isActiveFirebaseAccount(accountId);
      if (isFirebaseAccount || isSaveStrictlyHigher(cloudSave, currentState)) {
        simRef.current.importSaveState(cloudSave);
        if (typeof cloudSave.hudScale === 'number') {
          setHudScale(cloudSave.hudScale);
          setIsCustomHudScale(true);
        }
        if (cloudSave.bakeryName?.trim()) {
          authService.markIntroSeen(accountId);
        }
        setHasSavedProgress(true);
        setOfflineReport((prev) => prev ?? saveService.calculateOfflineEarnings(cloudSave));
        syncHud();
      }
    }).catch(() => {
      // Ignorar errores de sincronización en segundo plano
    });
    return () => {
      cancelled = true;
    };
  }, [user, cloudAuthReadyUid, syncHud]);

  useEffect(() => {
    return () => {
      if (cashHighlightTimerRef.current !== null) {
        window.clearTimeout(cashHighlightTimerRef.current);
      }
      if (referralCopyTimerRef.current !== null) {
        window.clearTimeout(referralCopyTimerRef.current);
      }
    };
  }, []);

  const handleCashArrived = useCallback(() => {
    setCashHighlight(true);
    if (cashHighlightTimerRef.current !== null) {
      window.clearTimeout(cashHighlightTimerRef.current);
    }
    cashHighlightTimerRef.current = window.setTimeout(() => {
      setCashHighlight(false);
      cashHighlightTimerRef.current = null;
    }, 170);
  }, []);

  const handleMoneyEvent = useCallback((evt: ViewportMoneyEvent) => {
    if (evt.kind === 'sale') {
      setGuidedActions((prev) => (prev.collected ? prev : { ...prev, collected: true }));
    }
    juiceRef.current?.spawnMoneyFlight({
      amount: evt.amount,
      startX: evt.screenX,
      startY: evt.screenY,
      kind: evt.kind,
    });
  }, []);

  const spawnCenterBonusCoins = useCallback((amount: number) => {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;
    juiceRef.current?.spawnMoneyFlight({
      amount,
      startX: cx,
      startY: cy,
      kind: 'bonus',
    });
  }, []);

  // Mantener sincronizado el contexto del listener unificado de cierre/segundo plano
  lifecycleSaveCtxRef.current = {
    phase,
    hasOfflineReport: Boolean(offlineReport),
    persist: persistNow,
  };

  // Guardado automático periódico (omitido en caché si no hubo cambios reales)
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'paused') return;

    const intervalId = window.setInterval(() => {
      if (!offlineReport && persistDebounceTimerRef.current === null) {
        persistNow();
      }
    }, 8000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [phase, offlineReport, persistNow]);

  const handlePlayFromTitle = useCallback(() => {
    if (!userRef.current) return;
    if (activeLoaderRef.current) return;
    soundEngine.startMusic();
    const currentUser = userRef.current;
    const accountId = getAccountProfileId(currentUser);
    const accountLabel =
      currentUser.isGuest || currentUser.provider === 'guest'
        ? text.title.guestName
        : currentUser.displayName;

    startLoader(
      'account',
      () => {
        const localIdentity = loadLocalIdentityProfile(accountId);
        if (
          !simRef.current.bakeryTagCode &&
          localIdentity &&
          /^\d{4}$/.test(localIdentity.tagCode)
        ) {
          simRef.current.setBakeryName(localIdentity.bakeryName, localIdentity.tagCode);
        }
        if (
          !simRef.current.bakeryName.trim() ||
          !/^\d{4}$/.test(simRef.current.bakeryTagCode)
        ) {
          setPhase('naming');
        } else if (!authService.hasSeenIntro(accountId)) {
          setPhase('intro');
        } else {
          setPhase('playing');
        }
        syncHud();
      },
      accountLabel,
    );
  }, [startLoader, syncHud, text.title.guestName]);

  const handleNewGameFromTitle = useCallback(() => {
    if (activeLoaderRef.current) return;
    let currentUser = userRef.current;
    if (!currentUser) {
      currentUser = authService.signInAsGuest();
      userRef.current = currentUser;
      setUser(currentUser);
    }
    const accountId = getAccountProfileId(currentUser);
    saveService.clearSave(accountId);
    authService.resetIntroSeen(accountId);
    setHasSavedProgress(false);

    const freshSim = new BakerySimulation();
    simRef.current = freshSim;
    lastDuelNonceRef.current = freshSim.duelTriggerNonce;
    lastRushHourNonceRef.current = freshSim.rushHourNonce;
    lastFestiveStreakNonceRef.current = freshSim.festiveStreakNonce;
    lastVipReviewNonceRef.current = freshSim.vipReviewNonce;
    lastCustomerReviewNonceRef.current = freshSim.customerReviewNonce;
    setCustomerReviewVisible(false);
    setActiveCustomerReview(null);
    lastStoryVipNonceRef.current = freshSim.vipReviewNonce;
    lastStoryMidnightNonceRef.current = freshSim.lastDaySummaryNonce;
    lastDaySummaryNonceRef.current = freshSim.lastDaySummaryNonce;

    setActiveTab('bake');
    setHighlightedStation(null);
    setConfirmReset(false);
    setOfflineReport(null);
    setShopOpen(false);
    setDesignOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setWorldMapOpen(false);
    setDailyStreakOpen(false);
    setRewardsOpen(false);
    setRenameOpen(false);
    setFriendsModalOpen(false);
    setEditMode(false);
    setFirstPersonMode(false);
    setFpPanelMinimized(false);
    cameraRef.current?.setFpMoveInput(0, 0, 0);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
    setActiveStoryScene(null);
    setStoryLogOpen(false);
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(null);
    setArrivalTravel(null);
    setRushHourCueVisible(false);
    setVipReviewVisible(false);
    setActiveVipReview(null);
    lastVipCriticIdRef.current = null;
    setVipCardMode('expanded');
    setActiveEndOfDaySummary(null);
    setDailyStreakStatus(saveService.getDailyStreakStatus(accountId));
    voiceEngine.stopSpeech();
    setGuideStep(0);
    setGuideOpen(!saveService.loadTutorialSeen(accountId));
    setGuided60Done(false);
    setGuided60ElapsedSec(0);
    setGuided60Celebrate(false);
    setGuidedActions({ baked: false, stocked: false, collected: false, cleaned: false });
    soundEngine.startMusic();

    const accountLabel =
      currentUser.isGuest || currentUser.provider === 'guest'
        ? text.title.guestName
        : currentUser.displayName;

    startLoader(
      'account',
      () => {
        setPhase('naming');
        syncHud();
      },
      accountLabel,
    );
  }, [startLoader, syncHud, text.title.guestName]);

  const handleConfirmOnboardingName = useCallback(
    (name: string, tagCode: string) => {
      simRef.current.setBakeryName(name, tagCode);
      persistNow();
      syncHud();
      const accountId = getAccountProfileId(userRef.current);
      if (!authService.hasSeenIntro(accountId)) {
        setPhase('intro');
      } else {
        setPhase('playing');
      }
    },
    [persistNow, syncHud],
  );

  const handleConfirmRenameBakery = useCallback(
    (name: string, tagCode: string) => {
      simRef.current.setBakeryName(name, tagCode);
      persistNow();
      syncHud();
      setRenameOpen(false);
    },
    [persistNow, syncHud],
  );

  const handleFinishIntro = useCallback(() => {
    if (activeLoaderRef.current) return;
    voiceEngine.stopSpeech();
    soundEngine.setExternalMediaActive(false);
    const accountId = getAccountProfileId(userRef.current);
    authService.markIntroSeen(accountId);
    if (!saveService.loadTutorialSeen(accountId)) {
      setGuideStep(0);
      setGuideOpen(true);
    }
    setPhase('playing');
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleToggleOpen = useCallback(() => {
    simRef.current.toggleOpen();
    soundEngine.playDoorChime(simRef.current.isOpen);
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleSetSpeed = useCallback(
    (spd: SimSpeed) => {
      const changed = simRef.current.speed !== spd;
      if (spd !== 1) {
        setFirstPersonMode(false);
        cameraRef.current?.setFpMoveInput(0, 0, 0);
      }
      if (!changed) return;
      simRef.current.setSpeed(spd);
      soundEngine.playUiTap();
      syncHud();
    },
    [syncHud],
  );

  const handleToggleFirstPerson = useCallback(() => {
    if (firstPersonMode) {
      setFirstPersonMode(false);
      cameraRef.current?.setFpMoveInput(0, 0, 0);
      soundEngine.playUiTap();
      return;
    }
    if (simRef.current.speed !== 1 || phase !== 'playing') {
      return;
    }
    closeAllOverlays();
    setFpPanelMinimized(false);
    setFirstPersonMode(true);
    soundEngine.playUiTap();
  }, [closeAllOverlays, firstPersonMode, phase]);

  const handleBuyFlour = useCallback(() => {
    runWithTapGuard(
      'app_buy_flour',
      () => {
        if (simRef.current.buyFlour()) {
          soundEngine.playBreadPickup();
        }
        schedulePersist();
        syncHud();
      },
      380,
    );
  }, [schedulePersist, syncHud]);

  const handleStartBake = useCallback(
    (pid: ProductId) => {
      simRef.current.startBake(pid);
      setGuidedActions((prev) => (prev.baked ? prev : { ...prev, baked: true }));
      schedulePersist();
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleFulfillFlashOrder = useCallback(() => {
    if (simRef.current.fulfillFlashOrder()) {
      soundEngine.playCash();
      setGuidedActions((prev) => (prev.collected ? prev : { ...prev, collected: true }));
      schedulePersist();
      syncHud();
    } else {
      soundEngine.playUiTap();
    }
  }, [schedulePersist, syncHud]);

  const handleStartBatchBake = useCallback(
    (pid: ProductId, batchCount = 2) => {
      const started = simRef.current.startBatchBake(pid, batchCount);
      if (started > 0) {
        soundEngine.playUiTap();
        setGuidedActions((prev) => (prev.baked ? prev : { ...prev, baked: true }));
      }
      schedulePersist();
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleAdjustPrice = useCallback(
    (pid: ProductId, delta: number) => {
      simRef.current.adjustPrice(pid, delta);
      schedulePersist();
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleSetPricingTier = useCallback(
    (pid: ProductId, tier: PricingTier) => {
      simRef.current.setProductPricingTier(pid, tier);
      soundEngine.playUiTap();
      schedulePersist();
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleServeCounterCustomer = useCallback(
    (customerId?: string) => {
      runWithTapGuard(
        `serve_counter_${customerId ?? 'next'}`,
        () => {
          if (simRef.current.serveCounterCustomer(customerId)) {
            soundEngine.playCash();
            setGuidedActions((prev) => (prev.collected ? prev : { ...prev, collected: true }));
            schedulePersist();
            syncHud();
          }
        },
        240,
      );
    },
    [schedulePersist, syncHud],
  );

  const handleServeTableCustomer = useCallback(
    (customerId?: string) => {
      runWithTapGuard(
        `serve_table_${customerId ?? 'next'}`,
        () => {
          if (simRef.current.serveTableCustomer(customerId, false)) {
            soundEngine.playCash();
            setGuidedActions((prev) => (prev.collected ? prev : { ...prev, collected: true }));
            schedulePersist();
            syncHud();
          }
        },
        240,
      );
    },
    [schedulePersist, syncHud],
  );

  const handleSelectOrBuyPromoterSkin = useCallback(
    (skinId: PromoterSkinId) => {
      if (simRef.current.selectOrBuyPromoterSkin(skinId)) {
        soundEngine.playUpgrade();
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleSelectPromoter = useCallback(() => {
    setSelectedPlacedItemId(null);
    setSelectedPlacedAnchor(null);
    setSelectedEmployeeId(null);
    setSelectedEmployeeAnchor(null);
    setDockCollapsed(false);
    setActiveTab('staff');
  }, []);

  const handleCatchThief = useCallback(() => {
    simRef.current.catchThief();
    soundEngine.playSecurityReward();
    schedulePersist();
    syncHud();
  }, [schedulePersist, syncHud]);

  const handleOpenStudio = useCallback(() => {
    closeAllOverlays();
    setStudioOpen(true);
  }, [closeAllOverlays]);

  const handleSelectOrBuySkin = useCallback(
    (skinId: BakerySkinId) => {
      if (simRef.current.selectOrBuySkin(skinId)) {
        soundEngine.playCash();
        persistNow();
        syncHud();
      }
    },
    [persistNow, syncHud],
  );

  const handleChangeWeather = useCallback(
    (weatherId: DynamicWeatherId) => {
      simRef.current.setDynamicWeather(weatherId, true);
      schedulePersist();
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleClaimPerfectBake = useCallback(() => {
    const res = simRef.current.claimPerfectBakeQte();
    if (res.claimed) {
      soundEngine.playPerfectBake();
      juiceRef.current?.triggerCelebration('victory');
      schedulePersist();
      syncHud();
    }
  }, [schedulePersist, syncHud]);

  const handlePerformPrestige = useCallback(() => {
    const res = simRef.current.performGoldenCrumbPrestige();
    if (res.ok) {
      soundEngine.playCash();
      juiceRef.current?.triggerCelebration('victory');
      persistNow({ flushCloud: true, forceWrite: true });
      syncHud();
      setStudioOpen(false);
    }
  }, [persistNow, syncHud]);

  const handleSyncLeaderboard = useCallback(() => {
    simRef.current.syncLeaderboard(true);
    syncHud();
  }, [syncHud]);

  const handleUpgradePrincipalBaker = useCallback(
    (bakerId: PrincipalBakerId, skill: 'speedLevel' | 'carryLevel' | 'charismaLevel') => {
      if (simRef.current.upgradePrincipalBakerSkill(bakerId, skill)) {
        soundEngine.playStaffLevelUp();
        const skillDetail =
          skill === 'speedLevel'
            ? lang === 'en'
              ? 'Faster movement'
              : 'Más velocidad'
            : skill === 'carryLevel'
              ? lang === 'en'
                ? 'Higher carry capacity'
                : 'Mayor capacidad de carga'
              : lang === 'en'
                ? 'Better charisma & tips'
                : 'Mejor trato y propinas';
        triggerActionConfirm(
          'staff',
          lang === 'en' ? 'Master upgraded' : 'Maestro mejorado',
          skillDetail,
        );
        persistNow();
        syncHud();
      }
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleSetPrincipalBakerUniform = useCallback(
    (bakerId: PrincipalBakerId, style: BakerUniformStyleId) => {
      simRef.current.setPrincipalBakerUniform(bakerId, style);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleFulfillVipCritic = useCallback(() => {
    if (simRef.current.fulfillVipCriticOrder()) {
      soundEngine.playCash();
      persistNow();
      syncHud();
    }
  }, [persistNow, syncHud]);

  const handleClaimVipChest = useCallback(() => {
    const res = simRef.current.claimVipRewardChest();
    if (res.claimed) {
      soundEngine.playCash();
      juiceRef.current?.triggerCelebration('victory');
      persistNow();
      syncHud();
    }
  }, [persistNow, syncHud]);

  const handleFulfillExportOrder = useCallback(() => {
    const res = simRef.current.fulfillGlobalExportOrder();
    if (res.completed) {
      soundEngine.playCash();
      juiceRef.current?.triggerCelebration('victory');
      persistNow();
      syncHud();
    }
  }, [persistNow, syncHud]);

  const handleBuyUpgrade = useCallback(
    (uid: UpgradeId) => {
      runWithTapGuard(
        `buy_upgrade_${uid}`,
        () => {
          if (simRef.current.buyUpgrade(uid)) {
            soundEngine.playUpgrade();
            triggerActionConfirm(
              'upgrade',
              lang === 'en' ? 'Upgrade applied' : 'Mejora aplicada',
              getUpgradeText(uid, lang).name,
            );
            persistNow();
          }
          syncHud();
        },
        420,
      );
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleUnlockFloorZone = useCallback(
    (zoneId: BakeryFloorZoneId) => {
      runWithTapGuard(
        `unlock_zone_${zoneId}`,
        () => {
          if (simRef.current.unlockFloorZone(zoneId)) {
            soundEngine.playZoneUnlock();
            const cfg = FLOOR_ZONES_CATALOG.find((z) => z.id === zoneId);
            const zoneLabel = cfg
              ? lang === 'en'
                ? cfg.shortNameEn
                : cfg.shortNameEs
              : undefined;
            triggerActionConfirm(
              'zone',
              lang === 'en' ? 'Zone unlocked!' : '¡Zona desbloqueada!',
              zoneLabel,
            );
            persistNow();
          }
          syncHud();
        },
        520,
      );
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleSetDailySpecialBoard = useCallback(
    (productIds: ProductId[], promoMode: DailySpecialPromoMode) => {
      runWithTapGuard(
        'set_daily_special_board',
        () => {
          if (simRef.current.setDailySpecialBoard(productIds, promoMode)) {
            soundEngine.playUpgrade();
            triggerActionConfirm(
              'upgrade',
              lang === 'en' ? 'Daily Special Updated!' : '¡Pizarra del Día actualizada!',
              productIds.map((pid) => getProductText(pid, lang).shortName).join(' + '),
            );
            persistNow();
            syncHud();
          }
        },
        420,
      );
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleDismissEndOfDaySummary = useCallback(() => {
    if (eodClosingPending) return;
    runWithTapGuard(
      'dismiss_eod_summary',
      () => {
        setEodClosingPending(true);
        const closingSummary = activeEndOfDaySummary;
        setActiveEndOfDaySummary(null);
        setAdFeedbackMsg(null);
        setStorageToast(null);
        cameraRef.current?.setFpMoveInput(0, 0, 0);
        const nextSnap = simRef.current.getSnapshot();
        const speedLabel =
          nextSnap.speed === 0
            ? lang === 'en'
              ? 'Paused — pick 1x, 2x or 3x'
              : 'En pausa — elige 1x, 2x o 3x'
            : lang === 'en'
              ? `Running at ${nextSnap.speed}x speed`
              : `Continuando a velocidad ${nextSnap.speed}x`;
        triggerActionConfirm(
          'day',
          lang === 'en'
            ? `Day #${nextSnap.dayNumber} started!`
            : `¡Día #${nextSnap.dayNumber} iniciado!`,
          speedLabel,
        );
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();

        if (closingSummary) {
          const watchedRewardedOnSummary = eodDoubledDay === closingSummary.dayNumber;
          platformBridge.notifyDayClosed({
            dayNumber: closingSummary.dayNumber,
            cityCode: nextSnap.currentCountryCode,
            netProfit: closingSummary.netProfit,
            level: nextSnap.level,
            justWatchedRewardedAd: watchedRewardedOnSummary,
          });
          // Anuncio intersticial opcional y no bloqueante al cerrar ciclo (solo si hay SDK activo y cumple cooldown)
          void platformBridge.showInterstitial('day_close', {
            dayNumber: closingSummary.dayNumber,
            justWatchedRewardedAd: watchedRewardedOnSummary,
          });
        }
      },
      750,
    );
  }, [activeEndOfDaySummary, eodClosingPending, eodDoubledDay, lang, persistNow, syncHud, triggerActionConfirm]);

  const handleRedeemReward = useCallback(
    (rewardId: GoldenRewardId) => {
      simRef.current.redeemGoldenReward(rewardId);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleStartMoveObject = useCallback(
    (objectId: MovableObjectId, opts?: { isNewPlacement?: boolean }) => {
      const startPlacement = simRef.current.getMovablePlacement(objectId);
      closeAllOverlays({ preserveEditMode: editModeRef.current });
      if (!editModeRef.current) {
        setEditMode(true);
      }
      setPlacementDraft({
        itemId: objectId,
        gx: startPlacement.gx,
        gz: startPlacement.gz,
        rotSteps: startPlacement.rotSteps,
        origGx: startPlacement.gx,
        origGz: startPlacement.gz,
        origRotSteps: startPlacement.rotSteps,
        isNewPlacement: Boolean(opts?.isNewPlacement),
      });
    },
    [closeAllOverlays],
  );

  const handleToggleEditMode = useCallback(() => {
    if (editModeRef.current) {
      setEditMode(false);
      setPlacementDraft(null);
      setPlacementView('top');
      return;
    }
    closeAllOverlays();
    setEditMode(true);
  }, [closeAllOverlays]);

  const handleSelectMovableObject = useCallback((objectId: MovableObjectId) => {
    const tf = simRef.current.getMovablePlacement(objectId);
    setPlacementDraft({
      itemId: objectId,
      gx: tf.gx,
      gz: tf.gz,
      rotSteps: tf.rotSteps,
      origGx: tf.gx,
      origGz: tf.gz,
      origRotSteps: tf.rotSteps,
      isNewPlacement: false,
    });
  }, []);

  const handleBuyShopItem = useCallback(
    (itemId: ShopItemId) => {
      runWithTapGuard(
        `buy_shop_item_${itemId}`,
        () => {
          const res = simRef.current.buyShopItem(itemId);
          if (res) {
            soundEngine.playUpgrade();
            persistNow();
            syncHud();
            // Si ya estábamos en Modo Edición, actualizar escena e inventario sin cerrar la tienda,
            // sin re-montar el panel de edición ni mover la cámara bruscamente.
            if (res.outcome === 'placed' && !editModeRef.current) {
              handleStartMoveObject(res.instanceId, { isNewPlacement: true });
            }
          } else {
            syncHud();
          }
        },
        450,
      );
    },
    [handleStartMoveObject, persistNow, syncHud],
  );

  const handleReplaceWallItem = useCallback(
    (existingWallId: MovableObjectId, newWallBaseId: ShopItemId) => {
      runWithTapGuard(
        `replace_wall_${existingWallId}_${newWallBaseId}`,
        () => {
          const res = simRef.current.replacePlacedWallItem(
            existingWallId,
            newWallBaseId,
          );
          if (res.ok) {
            soundEngine.playUpgrade();
            persistNow();
            syncHud();
          } else {
            syncHud();
          }
        },
        420,
      );
    },
    [persistNow, syncHud],
  );

  const handleStoreMovableObject = useCallback(
    (objectId: MovableObjectId) => {
      const currentSnap = simRef.current.getSnapshot();
      const city = currentSnap.currentCountryCode;
      const itemLv = Math.max(
        1,
        Math.min(
          MAX_MOVABLE_ITEM_LEVEL,
          currentSnap.cityItemLevels?.[city]?.[objectId] ?? 1,
        ),
      );
      const baseId = getBaseMovableId(objectId);

      if (simRef.current.storeMovableObject(objectId)) {
        soundEngine.playUpgrade();
        setSelectedPlacedItemId((prev) => (prev === objectId ? null : prev));
        setPlacementDraft((prev) => (prev?.itemId === objectId ? null : prev));
        persistNow();
        syncHud();

        const updatedSnap = simRef.current.getSnapshot();
        const groups = buildStoredObjectGroups(updatedSnap);
        const matchingGroup = groups.find(
          (g) => g.baseId === baseId && g.level === itemLv,
        );
        const totalStored = groups.reduce(
          (acc, g) => acc + g.instanceIds.length,
          0,
        );

        setStorageToast({
          baseId,
          level: itemLv,
          groupCount: matchingGroup?.instanceIds.length ?? 1,
          totalStored,
        });
        if (storageToastTimerRef.current !== null) {
          window.clearTimeout(storageToastTimerRef.current);
        }
        storageToastTimerRef.current = window.setTimeout(() => {
          setStorageToast(null);
          storageToastTimerRef.current = null;
        }, 4200);
      } else {
        syncHud();
      }
    },
    [persistNow, syncHud],
  );

  const handlePlaceStoredMovableObject = useCallback(
    (objectId: MovableObjectId) => {
      if (simRef.current.placeStoredMovableObject(objectId)) {
        soundEngine.playUpgrade();
        setStorageToast(null);
        persistNow();
        syncHud();
        handleStartMoveObject(objectId, { isNewPlacement: true });
      } else {
        syncHud();
      }
    },
    [handleStartMoveObject, persistNow, syncHud],
  );

  const handleUpgradeMovableObject = useCallback(
    (objectId: MovableObjectId) => {
      if (simRef.current.upgradeMovableObject(objectId)) {
        persistNow();
        syncHud();
      } else {
        syncHud();
      }
    },
    [persistNow, syncHud],
  );

  const handleSelectPlacedItem = useCallback(
    (itemId: MovableObjectId, anchor?: { x: number; y: number }) => {
      setSelectedEmployeeId(null);
      setSelectedEmployeeAnchor(null);
      setSelectedPlacedItemId((prev) => {
        if (prev === itemId) {
          setSelectedPlacedAnchor(null);
          return null;
        }
        setSelectedPlacedAnchor(anchor ?? null);
        return itemId;
      });
    },
    [],
  );

  const handleSelectEmployee = useCallback(
    (employeeId: PrincipalBakerId, anchor?: { x: number; y: number }) => {
      setSelectedPlacedItemId(null);
      setSelectedPlacedAnchor(null);
      setSelectedEmployeeId((prev) => {
        if (prev === employeeId) {
          setSelectedEmployeeAnchor(null);
          return null;
        }
        setSelectedEmployeeAnchor(anchor ?? null);
        return employeeId;
      });
    },
    [],
  );

  const handlePlacementCellPick = useCallback((gx: number, gz: number) => {
    setPlacementDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, gx, gz };
    });
  }, []);

  const handlePlacementDragCommit = useCallback(
    (objectId: MovableObjectId, gx: number, gz: number, rotSteps: number) => {
      setPlacementDraft((prev) => {
        if (prev && prev.itemId === objectId) {
          return { ...prev, gx, gz, rotSteps };
        }
        const orig = simRef.current.getMovablePlacement(objectId);
        return {
          itemId: objectId,
          gx,
          gz,
          rotSteps,
          origGx: orig.gx,
          origGz: orig.gz,
          origRotSteps: orig.rotSteps,
          isNewPlacement: false,
        };
      });
    },
    [],
  );

  const handleRotatePlacement = useCallback(() => {
    setPlacementDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, rotSteps: (prev.rotSteps + 1) % 4 };
    });
  }, []);

  const handleConfirmPlacement = useCallback(() => {
    if (!placementDraft) return;
    runWithTapGuard(
      `confirm_placement_${placementDraft.itemId}`,
      () => {
        const hasChanged =
          placementDraft.gx !== (placementDraft.origGx ?? placementDraft.gx) ||
          placementDraft.gz !== (placementDraft.origGz ?? placementDraft.gz) ||
          placementDraft.rotSteps !== (placementDraft.origRotSteps ?? placementDraft.rotSteps);
        const chargeFee = !placementDraft.isNewPlacement && hasChanged;
        const res = simRef.current.relocateMovableObject(
          placementDraft.itemId,
          {
            gx: placementDraft.gx,
            gz: placementDraft.gz,
            rotSteps: placementDraft.rotSteps,
          },
          chargeFee,
        );
        if (res.ok) {
          soundEngine.playUpgrade();
          setPlacementDraft(null);
          persistNow();
          syncHud();
        } else {
          syncHud();
        }
      },
      450,
    );
  }, [placementDraft, persistNow, syncHud]);

  const handleCancelPlacement = useCallback(() => {
    setPlacementDraft(null);
  }, []);

  const handleCyclePlacementView = useCallback(() => {
    setPlacementView((prev) =>
      prev === 'top' ? 'iso' : prev === 'iso' ? 'side' : 'top',
    );
  }, []);

  const handleExitEditMode = useCallback(() => {
    setPlacementDraft(null);
    setEditMode(false);
    setPlacementView('top');
  }, []);

  useEffect(() => {
    if (!editMode && !placementDraft) {
      setPlacementView('top');
    }
  }, [editMode, placementDraft]);

  const handleRequestPayPalPayout = useCallback(
    (paypalEmail: string, ticketsAmount: number): PayoutSubmitResult => {
      const activeUser = userRef.current;
      const accountId = getAccountProfileId(activeUser);
      const res = payoutService.validateAndCreateRequest({
        accountId,
        isGuest: Boolean(!activeUser || activeUser.isGuest),
        paypalEmail,
        ticketsAmount,
        currentTicketBalance: simRef.current.goldenTickets,
      });
      if (!res.ok || !res.request) {
        return res;
      }
      const deducted = simRef.current.deductTicketsForPayout(res.request.ticketsAmount);
      if (!deducted) {
        return { ok: false, error: 'insufficient_tickets' };
      }
      setPayoutHistory(payoutService.getHistory(accountId));
      persistNow();
      syncHud();
      return res;
    },
    [persistNow, syncHud],
  );

  const handleCreditCoinPack = useCallback(
    (cashReward: number, bonusTickets: number, referenceCode: string) => {
      simRef.current.creditCoinPack(cashReward, bonusTickets, referenceCode);
      spawnCenterBonusCoins(cashReward);
      juiceRef.current?.triggerCelebration('daily');
      persistNow();
      syncHud();
    },
    [persistNow, spawnCenterBonusCoins, syncHud],
  );

  const openShopOnTab = useCallback(
    (tab: ShopCategoryTab = 'seating') => {
      closeAllOverlays({ preserveEditMode: editModeRef.current });
      const activeUser = userRef.current;
      const accountId = getAccountProfileId(activeUser);
      if (tab === 'paypal') {
        if (activeUser && !activeUser.isGuest && accountId) {
          const unclaimed = referralService.consumeUnclaimedTickets(accountId);
          if (unclaimed > 0) {
            simRef.current.creditReferralTickets(unclaimed);
            saveService.saveGame(accountId, simRef.current.exportSaveState());
            setSnapshot(simRef.current.getSnapshot());
          }
        }
        setPayoutHistory(payoutService.getHistory(accountId));
        setReferralTick((v) => v + 1);
      }
      setShopInitialTab(tab);
      setShopOpen(true);
    },
    [closeAllOverlays],
  );

  const handleOpenDesign = useCallback(() => {
    closeAllOverlays();
    setDesignInitialTab('structure');
    setDesignOpen(true);
  }, [closeAllOverlays]);

  const handleOpenAppearanceStyle = useCallback(() => {
    closeAllOverlays();
    setSelfProfileModalOpen(false);
    setFriendsModalOpen(false);
    setDesignInitialTab('appearance');
    setDesignOpen(true);
  }, [closeAllOverlays]);

  const handleOpenWorldMap = useCallback(() => {
    closeAllOverlays();
    simRef.current.markUnlockedCitiesSeen();
    persistNow();
    syncHud();
    setWorldMapOpen(true);
  }, [closeAllOverlays, persistNow, syncHud]);

  const triggerStoryScene = useCallback(
    (sceneId: StorySceneId, force = false) => {
      const activeUser = userRef.current;
      const accountId = getAccountProfileId(activeUser);
      const currentCity = simRef.current.getSnapshot().currentCountryCode;
      if (!force && storyService.isSceneSeen(accountId, currentCity, sceneId)) {
        return;
      }
      const sceneCfg = getStorySceneById(sceneId);
      if (!sceneCfg) return;

      const currentSpd = simRef.current.getSnapshot().speed;
      if (currentSpd > 0) {
        preStorySpeedRef.current = currentSpd;
        simRef.current.setSpeed(0);
      }

      setActiveStoryScene(sceneCfg);
      syncHud();
    },
    [syncHud],
  );

  const handleSelectStoryChoice = useCallback(
    (choice: StorySceneChoice) => {
      if (!activeStoryScene) return;
      const activeUser = userRef.current;
      const accountId = getAccountProfileId(activeUser);
      const currentCity = simRef.current.getSnapshot().currentCountryCode;

      storyService.markSceneSeen(accountId, currentCity, activeStoryScene.id);
      simRef.current.applyStoryEffect(choice.effect);

      if (choice.effect.bonusMoney && choice.effect.bonusMoney > 0) {
        spawnCenterBonusCoins(choice.effect.bonusMoney);
      }
      juiceRef.current?.triggerCelebration('daily');
      soundEngine.playCash();

      const restoreSpd = preStorySpeedRef.current > 0 ? preStorySpeedRef.current : 1;
      simRef.current.setSpeed(restoreSpd);

      setActiveStoryScene(null);
      persistNow();
      syncHud();
    },
    [activeStoryScene, persistNow, spawnCenterBonusCoins, syncHud],
  );

  const handleSkipStoryScene = useCallback(() => {
    if (!activeStoryScene) return;
    const activeUser = userRef.current;
    const accountId = getAccountProfileId(activeUser);
    const currentCity = simRef.current.getSnapshot().currentCountryCode;

    storyService.markSceneSeen(accountId, currentCity, activeStoryScene.id);
    if (activeStoryScene.choices[0]) {
      simRef.current.applyStoryEffect(activeStoryScene.choices[0].effect);
    }

    const restoreSpd = preStorySpeedRef.current > 0 ? preStorySpeedRef.current : 1;
    simRef.current.setSpeed(restoreSpd);

    setActiveStoryScene(null);
    persistNow();
    syncHud();
  }, [activeStoryScene, persistNow, syncHud]);

  // Disparadores automáticos de eventos narrativos conectados a los sistemas
  useEffect(() => {
    if (
      phase !== 'playing' ||
      Boolean(activeLoader) ||
      guideOpen ||
      Boolean(activeStoryScene) ||
      Boolean(offlineReport) ||
      changelogOpen ||
      dailyStreakOpen ||
      Boolean(activeEndOfDaySummary)
    ) {
      return;
    }
    // En la primera ciudad a nivel 1, deja que el jugador hornee y atienda primero sin interrupciones
    if (
      snapshot.currentCountryCode === 'mx' &&
      snapshot.level === 1 &&
      snapshot.economy.customersServed < 2
    ) {
      return;
    }
    const accountId = getAccountProfileId(userRef.current);
    if (!storyService.isSceneSeen(accountId, snapshot.currentCountryCode, 'city_arrival')) {
      const timer = window.setTimeout(() => {
        triggerStoryScene('city_arrival');
      }, 1200);
      return () => window.clearTimeout(timer);
    }
  }, [
    phase,
    activeLoader,
    guideOpen,
    activeStoryScene,
    offlineReport,
    changelogOpen,
    dailyStreakOpen,
    activeEndOfDaySummary,
    snapshot.currentCountryCode,
    snapshot.level,
    snapshot.economy.customersServed,
    triggerStoryScene,
  ]);

  useEffect(() => {
    if (phase !== 'playing' || Boolean(activeLoader) || Boolean(activeStoryScene)) return;
    if (snapshot.timeOfDay === 'night') {
      const accountId = getAccountProfileId(userRef.current);
      if (!storyService.isSceneSeen(accountId, snapshot.currentCountryCode, 'nightfall_vigilance')) {
        triggerStoryScene('nightfall_vigilance');
      }
    }
  }, [phase, activeLoader, activeStoryScene, snapshot.timeOfDay, snapshot.currentCountryCode, triggerStoryScene]);

  useEffect(() => {
    if (phase !== 'playing' || Boolean(activeLoader) || Boolean(activeStoryScene)) return;
    if (snapshot.activeThief && snapshot.activeThief.state === 'stealing') {
      const accountId = getAccountProfileId(userRef.current);
      if (!storyService.isSceneSeen(accountId, snapshot.currentCountryCode, 'theft_incident')) {
        triggerStoryScene('theft_incident');
      }
    }
  }, [phase, activeLoader, activeStoryScene, snapshot.activeThief, snapshot.currentCountryCode, triggerStoryScene]);

  useEffect(() => {
    if (phase !== 'playing' || Boolean(activeLoader) || Boolean(activeStoryScene)) return;
    if (snapshot.cateringOrder) {
      const accountId = getAccountProfileId(userRef.current);
      if (!storyService.isSceneSeen(accountId, snapshot.currentCountryCode, 'catering_event_order')) {
        triggerStoryScene('catering_event_order');
      }
    }
  }, [phase, activeLoader, activeStoryScene, snapshot.cateringOrder, snapshot.currentCountryCode, triggerStoryScene]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.vipReviewNonce > lastStoryVipNonceRef.current &&
      snapshot.lastVipReview
    ) {
      lastStoryVipNonceRef.current = snapshot.vipReviewNonce;
      if (snapshot.lastVipReview.tier === 'critic') {
        triggerStoryScene('first_critic_visit');
      }
    }
  }, [phase, activeLoader, snapshot.vipReviewNonce, snapshot.lastVipReview, triggerStoryScene]);

  useEffect(() => {
    if (
      phase === 'playing' &&
      !activeLoader &&
      snapshot.lastDaySummaryNonce > lastStoryMidnightNonceRef.current
    ) {
      lastStoryMidnightNonceRef.current = snapshot.lastDaySummaryNonce;
      triggerStoryScene('midnight_rollover');
    }
  }, [phase, activeLoader, snapshot.lastDaySummaryNonce, triggerStoryScene]);

  const handleTravelToCity = useCallback(
    (countryCode: string) => {
      const fromCityCode = simRef.current.currentCountryCode;
      if (simRef.current.travelToCity(countryCode)) {
        setFirstPersonMode(false);
        setFpPanelMinimized(false);
        setCleanView(false);
        cameraRef.current?.setFpMoveInput(0, 0, 0);
        setEditMode(false);
        setPlacementDraft(null);
        setPlacementView('top');
        setSelectedPlacedItemId(null);
        setSelectedEmployeeId(null);
        setSelectedEmployeeAnchor(null);
        soundEngine.playCityTravelChime(countryCode);
        juiceRef.current?.triggerCelebration('daily');
        const arrivedCity = getWorldCityByCode(countryCode);
        const arrivedCityName = lang === 'en' ? arrivedCity.cityEn : arrivedCity.cityEs;
        const arrivedCountryName = lang === 'en' ? arrivedCity.countryEn : arrivedCity.countryEs;
        triggerActionConfirm(
          'zone',
          lang === 'en'
            ? `Arrived in ${arrivedCityName}`
            : `Llegaste a ${arrivedCityName}`,
          lang === 'en'
            ? `${arrivedCountryName} · Branch Lv.${simRef.current.level}`
            : `${arrivedCountryName} · Sucursal Nv.${simRef.current.level}`,
        );
        platformBridge.notifyCityChanged({
          fromCityCode,
          toCityCode: countryCode,
          branchLevel: simRef.current.level,
          isRelocation: false,
        });
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();
        triggerStoryScene('city_arrival');
      } else {
        syncHud();
      }
      setWorldMapOpen(false);
    },
    [lang, persistNow, syncHud, triggerActionConfirm, triggerStoryScene],
  );

  const handleRelocateToCity = useCallback(
    (countryCode: string) => {
      const fromCityCode = simRef.current.currentCountryCode;
      const summary = simRef.current.relocateToNewCity(countryCode);
      setRelocateModalOpen(false);
      if (summary) {
        setFirstPersonMode(false);
        setFpPanelMinimized(false);
        setCleanView(false);
        cameraRef.current?.setFpMoveInput(0, 0, 0);
        setEditMode(false);
        setPlacementDraft(null);
        setPlacementView('top');
        setSelectedPlacedItemId(null);
        setSelectedEmployeeId(null);
        setSelectedEmployeeAnchor(null);
        setTravelSummary(summary);
        soundEngine.playCityTravelChime(countryCode);
        juiceRef.current?.triggerCelebration('victory');
        const arrivedCity = getWorldCityByCode(countryCode);
        const arrivedCityName = lang === 'en' ? arrivedCity.cityEn : arrivedCity.cityEs;
        triggerActionConfirm(
          'zone',
          lang === 'en'
            ? `Branch opened in ${arrivedCityName}`
            : `Sucursal lista en ${arrivedCityName}`,
          lang === 'en'
            ? `Lv.${simRef.current.level} · Previous city safely saved`
            : `Nv.${simRef.current.level} · Tu ciudad anterior quedó guardada`,
        );
        platformBridge.notifyCityChanged({
          fromCityCode,
          toCityCode: countryCode,
          branchLevel: simRef.current.level,
          isRelocation: true,
        });
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();
      } else {
        syncHud();
      }
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleBuyExpansion = useCallback(() => {
    const ok = simRef.current.buyExpansion();
    if (ok) {
      soundEngine.playZoneUnlock();
      triggerActionConfirm(
        'zone',
        lang === 'en' ? 'Bakery expanded!' : '¡Salón ampliado!',
        lang === 'en' ? 'More space ready for tables & ovens' : 'Más espacio listo para mesas y hornos',
      );
      persistNow();
    }
    syncHud();
  }, [lang, persistNow, syncHud, triggerActionConfirm]);

  const handleBuyPatio = useCallback(
    (side: PatioSide) => {
      const ok = simRef.current.buyPatio(side);
      if (ok) {
        soundEngine.playZoneUnlock();
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleBuyParking = useCallback(() => {
    const ok = simRef.current.buyParking();
    if (ok) {
      soundEngine.playZoneUnlock();
      persistNow();
    }
    syncHud();
  }, [persistNow, syncHud]);

  const handleSelectWallColor = useCallback(
    (colorId: WallColorId) => {
      const ok = simRef.current.selectOrBuyWallColor(colorId);
      if (ok) {
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleSelectFloorStyle = useCallback(
    (styleId: FloorStyleId) => {
      const ok = simRef.current.selectOrBuyFloorStyle(styleId);
      if (ok) {
        soundEngine.playUpgrade();
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleSelectAwningStyle = useCallback(
    (styleId: AwningStyleId) => {
      const ok = simRef.current.selectOrBuyAwningStyle(styleId);
      if (ok) {
        soundEngine.playUpgrade();
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleSelectChefOutfit = useCallback(
    (outfitId: ChefOutfitId) => {
      const accountId = getAccountProfileId(userRef.current);
      const seasonPeak = loadLocalSeasonProgress(accountId, playerRankedStats).peakRankTier;
      const ok = simRef.current.selectOrBuyChefOutfit(
        outfitId,
        playerRankedStats.rankTier,
        seasonPeak,
      );
      if (ok) {
        soundEngine.playUpgrade();
        saveLocalEquippedChefOutfit(accountId, outfitId);
        void bakeryDirectoryService.updateEquippedOutfit(accountId, outfitId);
        persistNow();
      }
      syncHud();
    },
    [persistNow, playerRankedStats, syncHud],
  );

  const handleSelectFacadeSignStyle = useCallback(
    (styleId: FacadeSignStyleId) => {
      const accountId = getAccountProfileId(userRef.current);
      const seasonPeak = loadLocalSeasonProgress(accountId, playerRankedStats).peakRankTier;
      const ok = simRef.current.selectOrBuyFacadeSignStyle(
        styleId,
        playerRankedStats.rankTier,
        seasonPeak,
      );
      if (ok) {
        soundEngine.playUpgrade();
        persistNow();
      }
      syncHud();
    },
    [persistNow, playerRankedStats, syncHud],
  );

  const handleSelectFacadePlanterStyle = useCallback(
    (styleId: FacadePlanterStyleId) => {
      const accountId = getAccountProfileId(userRef.current);
      const seasonPeak = loadLocalSeasonProgress(accountId, playerRankedStats).peakRankTier;
      const ok = simRef.current.selectOrBuyFacadePlanterStyle(
        styleId,
        playerRankedStats.rankTier,
        seasonPeak,
      );
      if (ok) {
        soundEngine.playUpgrade();
        persistNow();
      }
      syncHud();
    },
    [persistNow, playerRankedStats, syncHud],
  );

  const handleClaimFriendGift = useCallback(
    async (gift: DailyFriendGift) => {
      const accountId = getAccountProfileId(userRef.current);
      await friendGiftsService.claimFriendGift(accountId, gift);
      simRef.current.claimFriendGiftReward(
        gift.rewardCoins,
        gift.rewardFlour,
        gift.senderBakeryName,
      );
      setPendingFriendGifts((prev) => prev.filter((g) => g.giftId !== gift.giftId));
      soundEngine.playCash();
      triggerActionConfirm(
        'upgrade',
        lang === 'en' ? 'Friend Gift Claimed!' : '¡Regalo de amigo reclamado!',
        gift.rewardFlour > 0
          ? `+$${gift.rewardCoins} · +${gift.rewardFlour} kg · ${gift.senderBakeryName}`
          : `+$${gift.rewardCoins} · ${gift.senderBakeryName}`,
      );
      persistNow();
      syncHud();
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleCleanBakery = useCallback(
    (targetTableId?: MovableObjectId) => {
      const res = simRef.current.cleanBakery(targetTableId);
      setGuidedActions((prev) => (prev.cleaned ? prev : { ...prev, cleaned: true }));
      if (res.cleanedAmount > 0) {
        soundEngine.playPerfectBake();
        schedulePersist();
        syncHud();
      }
    },
    [schedulePersist, syncHud],
  );

  const handlePullOvenBatch = useCallback(
    (target?: number | string) => {
      const res = simRef.current.pullOvenBatch(target);
      if (res.pulled) {
        setGuidedActions((prev) =>
          prev.baked && prev.stocked ? prev : { ...prev, baked: true, stocked: true },
        );
        if (res.stage === 'golden') {
          soundEngine.playPerfectBake();
        } else {
          soundEngine.playUiTap();
        }
        schedulePersist();
        syncHud();
      }
    },
    [schedulePersist, syncHud],
  );

  const handleBoostStaffMorale = useCallback(() => {
    if (simRef.current.giveStaffCoffeeBreak()) {
      soundEngine.playPerfectBake();
      schedulePersist();
    }
    syncHud();
  }, [schedulePersist, syncHud]);

  const handleToggleExtendedShift = useCallback(() => {
    if (simRef.current.toggleExtendedShift()) {
      soundEngine.playUpgrade();
      schedulePersist();
    }
    syncHud();
  }, [schedulePersist, syncHud]);

  const handleAcceptLocalContract = useCallback(
    (offerId: string) => {
      if (simRef.current.acceptLocalContract(offerId)) {
        soundEngine.playUiTap();
        schedulePersist();
      }
      syncHud();
    },
    [schedulePersist, syncHud],
  );

  const handleDeliverLocalContract = useCallback(() => {
    const res = simRef.current.deliverToLocalContract();
    if (res.ok) {
      if (res.completed) {
        soundEngine.playCash();
        juiceRef.current?.triggerCelebration('daily');
        if (res.rewardMoney > 0) {
          spawnCenterBonusCoins(res.rewardMoney);
        }
        persistNow();
      } else {
        soundEngine.playBreadPickup();
        schedulePersist();
      }
      syncHud();
    }
  }, [persistNow, schedulePersist, spawnCenterBonusCoins, syncHud]);

  const handleCancelLocalContract = useCallback(() => {
    if (simRef.current.cancelLocalContract()) {
      soundEngine.playUiTap();
      schedulePersist();
      syncHud();
    }
  }, [schedulePersist, syncHud]);

  const handleMaintainEquipment = useCallback(
    (station: EquipmentStationKey) => {
      runWithTapGuard(
        `maintain_eq_${station}`,
        () => {
          const res = simRef.current.maintainEquipment(station);
          if (res.ok) {
            soundEngine.playUpgrade();
            schedulePersist();
          }
          syncHud();
        },
        420,
      );
    },
    [schedulePersist, syncHud],
  );

  const handleMaintainAllEquipment = useCallback(() => {
    runWithTapGuard(
      'maintain_all_eq',
      () => {
        const res = simRef.current.maintainAllEquipment();
        if (res.ok) {
          soundEngine.playUpgrade();
          schedulePersist();
        }
        syncHud();
      },
      500,
    );
  }, [schedulePersist, syncHud]);

  const handleSaveLayoutPreset = useCallback(
    (slotId: LayoutPresetSlotId) => {
      const ok = simRef.current.saveFurnitureLayoutPreset(slotId);
      if (ok) {
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleApplyLayoutPreset = useCallback(
    (slotId: LayoutPresetSlotId) => {
      setPlacementDraft(null);
      setSelectedPlacedItemId(null);
      const ok = simRef.current.applyFurnitureLayoutPreset(slotId);
      if (ok) {
        persistNow();
      }
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleApplyTakeawaySpecialTouch = useCallback(() => {
    if (simRef.current.addTakeawaySpecialTouch()) {
      soundEngine.playPerfectBake();
      persistNow();
      syncHud();
    }
  }, [persistNow, syncHud]);

  const handleFulfillTakeawayOrder = useCallback(() => {
    const res = simRef.current.fulfillTakeawayOrder();
    if (res.completed) {
      if (res.earnedMoney > 0) {
        spawnCenterBonusCoins(res.earnedMoney);
      }
      persistNow();
      syncHud();
    }
  }, [persistNow, spawnCenterBonusCoins, syncHud]);

  const handleFulfillCateringOrder = useCallback(() => {
    const res = simRef.current.fulfillCateringOrder();
    if (res.completed) {
      if (res.earnedMoney > 0) {
        spawnCenterBonusCoins(res.earnedMoney);
      }
      juiceRef.current?.triggerCelebration('daily');
      persistNow();
      syncHud();
      setCateringModalOpen(false);
      triggerStoryScene('catering_event_order');
    }
  }, [persistNow, spawnCenterBonusCoins, syncHud, triggerStoryScene]);

  const handleOpenRewards = useCallback(() => {
    closeAllOverlays();
    const activeUser = userRef.current;
    const accountId = getAccountProfileId(activeUser);
    if (activeUser && !activeUser.isGuest && accountId) {
      const unclaimed = referralService.consumeUnclaimedTickets(accountId);
      if (unclaimed > 0) {
        simRef.current.creditReferralTickets(unclaimed);
        persistNow();
        syncHud();
      }
    }
    setReferralTick((v) => v + 1);
    setRewardsOpen(true);
  }, [closeAllOverlays, persistNow, syncHud]);

  const todayShareKey = useMemo(() => {
    const accountId = getAccountProfileId(user) ?? 'guest';
    const d = new Date();
    const dayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return `bakery_share_bonus_${accountId}_${dayStr}`;
  }, [user]);

  const shareBonusClaimed = useMemo(() => {
    void shareBonusTick;
    try {
      return localStorage.getItem(todayShareKey) === '1';
    } catch {
      return false;
    }
  }, [todayShareKey, shareBonusTick]);

  const handleClaimShareBonus = useCallback(() => {
    try {
      if (localStorage.getItem(todayShareKey) === '1') return;
      localStorage.setItem(todayShareKey, '1');
    } catch {
      // Continuar incluso si storage está restringido
    }
    simRef.current.grantReferralShareBonus(35);
    spawnCenterBonusCoins(35);
    setShareBonusTick((v) => v + 1);
    persistNow();
    syncHud();
  }, [todayShareKey, persistNow, spawnCenterBonusCoins, syncHud]);

  const handleClaimMission = useCallback(
    (missionId: string) => {
      simRef.current.claimMission(missionId);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      simRef.current.claimAchievement(achievementId);
      soundEngine.playAchievementClaim();
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleStartPostWinDialogue = useCallback(
    (finalScore: number) => {
      if (customDuelRival) {
        simRef.current.popularity = Math.min(100, simRef.current.popularity + 2);
        juiceRef.current?.triggerCelebration('victory');
        setCustomDuelRival(null);
        setDuelStage('none');
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();
        return;
      }
      setPostDuelContext({
        challenge: snapshot.cityChallenge,
        score: finalScore,
      });
      setDuelStage('post_win_dialogue');
    },
    [customDuelRival, persistNow, snapshot.cityChallenge, syncHud],
  );

  const handleCompleteWinDuel = useCallback(() => {
    const result = simRef.current.completeLevelDuelWin();
    setDuelStage('none');
    setPostDuelContext(null);
    setCustomDuelRival(null);
    setTravelSummary(null); // El duelo jamás desencadena mudanza ni reinicio de partida
    juiceRef.current?.triggerCelebration('victory');
    spawnCenterBonusCoins(result.rewardMoney);
    persistNow({ flushCloud: true, forceWrite: true });
    syncHud();
  }, [persistNow, spawnCenterBonusCoins, syncHud]);

  const handleLoseLevelDuel = useCallback(() => {
    if (!customDuelRival) {
      simRef.current.completeLevelDuelLoss();
    }
    persistNow();
    syncHud();
  }, [customDuelRival, persistNow, syncHud]);

  const handleStartPostLoseDialogue = useCallback(() => {
    if (!customDuelRival) {
      simRef.current.completeLevelDuelLoss();
    }
    setCustomDuelRival(null);
    setPostDuelContext(null);
    setDuelStage('none');
    persistNow();
    syncHud();
  }, [customDuelRival, persistNow, syncHud]);

  const handleOpenDailyStreak = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    setDailyStreakStatus(saveService.getDailyStreakStatus(accountId));
    closeAllOverlays();
    setDailyStreakOpen(true);
  }, [closeAllOverlays]);

  const handleClaimDailyStreak = useCallback(() => {
    runWithTapGuard(
      'claim_daily_streak',
      () => {
        const accountId = getAccountProfileId(userRef.current);
        const current = saveService.getDailyStreakStatus(accountId);
        if (!current.canClaimToday) {
          setDailyStreakStatus(current);
          return;
        }
        const reward = current.todayReward;
        const updated = saveService.recordDailyStreakClaim(accountId);
        setDailyStreakStatus(updated);
        simRef.current.claimDailyStreakReward(reward.day, reward.money, reward.tickets);
        spawnCenterBonusCoins(reward.money);
        juiceRef.current?.triggerCelebration('daily');
        persistNow();
        syncHud();
      },
      700,
    );
  }, [persistNow, spawnCenterBonusCoins, syncHud]);

  const showAdFeedbackNotice = useCallback((message: string) => {
    setAdFeedbackMsg(message);
    if (adFeedbackTimerRef.current !== null) {
      window.clearTimeout(adFeedbackTimerRef.current);
    }
    adFeedbackTimerRef.current = window.setTimeout(() => {
      setAdFeedbackMsg(null);
      adFeedbackTimerRef.current = null;
    }, 3400);
  }, []);

  const handleOpenAd = useCallback(
    (adType: AdRewardType) => {
      const pendingOfflineAmount =
        adType === 'offline_double' && offlineReport ? offlineReport.amount : null;
      const pendingEodDay =
        adType === 'end_of_day_double' && activeEndOfDaySummary
          ? activeEndOfDaySummary.dayNumber
          : null;
      const pendingEodTotalIncome = activeEndOfDaySummary
        ? (() => {
            const tipsVal = activeEndOfDaySummary.tipsEarned ?? 0;
            const cafeVal = activeEndOfDaySummary.cafeSales ?? 0;
            const bakeryVal =
              activeEndOfDaySummary.bakerySales ??
              Math.max(0, activeEndOfDaySummary.grossSales - cafeVal - tipsVal);
            const vendingVal = activeEndOfDaySummary.vendingSales ?? 0;
            const secBonusVal = activeEndOfDaySummary.securityBonus ?? 0;
            return Number((bakeryVal + cafeVal + tipsVal + secBonusVal + vendingVal).toFixed(2));
          })()
        : 0;
      const pendingEodBonus =
        adType === 'end_of_day_double' && activeEndOfDaySummary
          ? activeEndOfDaySummary.netProfit > 0
            ? Math.round(activeEndOfDaySummary.netProfit * 100) / 100
            : Math.round(Math.max(0, pendingEodTotalIncome * 0.5) * 100) / 100
          : 0;

      if (
        adType === 'end_of_day_double' &&
        (pendingEodDay === null || pendingEodBonus <= 0 || eodDoubledDay === pendingEodDay)
      ) {
        return;
      }

      platformBridge.showRewardedAd(
        adType,
        (result) => {
          let ticketsGranted = 0;
          if (adType === 'offline_double' && pendingOfflineAmount !== null) {
            const total = simRef.current.claimOfflineEarnings(pendingOfflineAmount, true);
            const adRes = simRef.current.grantAdReward('offline_double', result.ticketsGranted);
            ticketsGranted = adRes.ticketsGranted;
            setOfflineReport(null);
            spawnCenterBonusCoins(total);
          } else if (
            adType === 'end_of_day_double' &&
            pendingEodDay !== null &&
            pendingEodBonus > 0
          ) {
            const bonusGranted = simRef.current.claimEndOfDayAdBonus(pendingEodBonus);
            const adRes = simRef.current.grantAdReward('end_of_day_double', result.ticketsGranted);
            ticketsGranted = adRes.ticketsGranted;
            setEodDoubledDay(pendingEodDay);
            setActiveEndOfDaySummary((prev) =>
              prev && prev.dayNumber === pendingEodDay
                ? {
                    ...prev,
                    netProfit: Number((prev.netProfit + bonusGranted).toFixed(2)),
                    totalCashInBox: Number(((prev.totalCashInBox ?? 0) + bonusGranted).toFixed(2)),
                  }
                : prev,
            );
            soundEngine.playCash();
            spawnCenterBonusCoins(bonusGranted);
            showAdFeedbackNotice(
              lang === 'en'
                ? `Daily profit doubled! +$${bonusGranted.toFixed(2)}`
                : `¡Ganancia del día duplicada! +$${bonusGranted.toFixed(2)}`,
            );
          } else {
            const adRes = simRef.current.grantAdReward(adType, result.ticketsGranted);
            ticketsGranted = adRes.ticketsGranted;
            if (adType === 'rush_speed_boost') {
              soundEngine.playUpgrade();
              showAdFeedbackNotice(
                lang === 'en'
                  ? '2× Oven Speed & Customer Rush active for 90s!'
                  : '¡Impulso 2× de hornos y oleada de clientes activo por 90s!',
              );
            }
          }

          const activeUser = userRef.current;
          if (
            ticketsGranted > 0 &&
            activeUser &&
            !activeUser.isGuest &&
            activeUser.referredBy
          ) {
            referralService.recordInviteeAdTickets({
              inviterId: activeUser.referredBy,
              inviteeId: activeUser.id,
              inviteeName: activeUser.displayName,
              ticketsEarned: ticketsGranted,
              eventId: result.eventId,
            });
            setReferralTick((v) => v + 1);
          }
          persistNow();
          syncHud();
        },
        {
          onFailed: () => {
            showAdFeedbackNotice(
              lang === 'en'
                ? 'Ad unavailable right now — keep playing!'
                : 'Anuncio no disponible por ahora; puedes seguir jugando.',
            );
          },
        },
      );
    },
    [
      activeEndOfDaySummary,
      eodDoubledDay,
      lang,
      offlineReport,
      persistNow,
      showAdFeedbackNotice,
      spawnCenterBonusCoins,
      syncHud,
    ],
  );

  const handleDuelAdRetry = useCallback(
    (restartDuel: () => void) => {
      platformBridge.showRewardedAd(
        'duel_retry',
        (result) => {
          const adRes = simRef.current.grantAdReward('duel_retry', result.ticketsGranted);
          const ticketsGranted = adRes.ticketsGranted;
          const activeUser = userRef.current;
          if (
            ticketsGranted > 0 &&
            activeUser &&
            !activeUser.isGuest &&
            activeUser.referredBy
          ) {
            referralService.recordInviteeAdTickets({
              inviterId: activeUser.referredBy,
              inviteeId: activeUser.id,
              inviteeName: activeUser.displayName,
              ticketsEarned: ticketsGranted,
              eventId: result.eventId,
            });
            setReferralTick((v) => v + 1);
          }
          persistNow();
          syncHud();
          restartDuel();
        },
        {
          onFailed: () => {
            showAdFeedbackNotice(
              lang === 'en'
                ? 'Ad unavailable right now — keep playing!'
                : 'Anuncio no disponible por ahora; puedes seguir jugando.',
            );
          },
        },
      );
    },
    [lang, persistNow, showAdFeedbackNotice, syncHud],
  );

  const handleClaimSessionMission = useCallback(
    (missionId: string, doubleWithAd: boolean) => {
      if (!doubleWithAd) {
        const res = simRef.current.claimSessionMission(missionId, false);
        if (res.claimed) {
          if (res.moneyGranted > 0) {
            spawnCenterBonusCoins(res.moneyGranted);
          }
          persistNow();
          syncHud();
        }
        return;
      }

      platformBridge.showRewardedAd(
        'session_mission_double',
        (result) => {
          const res = simRef.current.claimSessionMission(missionId, true);
          const adRes = simRef.current.grantAdReward(
            'session_mission_double',
            result.ticketsGranted,
          );
          const ticketsGranted = adRes.ticketsGranted;

          if (res.claimed && res.moneyGranted > 0) {
            spawnCenterBonusCoins(res.moneyGranted);
          }

          const activeUser = userRef.current;
          if (
            ticketsGranted > 0 &&
            activeUser &&
            !activeUser.isGuest &&
            activeUser.referredBy
          ) {
            referralService.recordInviteeAdTickets({
              inviterId: activeUser.referredBy,
              inviteeId: activeUser.id,
              inviteeName: activeUser.displayName,
              ticketsEarned: ticketsGranted,
              eventId: result.eventId,
            });
            setReferralTick((v) => v + 1);
          }

          persistNow();
          syncHud();
        },
        {
          onFailed: () => {
            showAdFeedbackNotice(
              lang === 'en'
                ? 'Ad unavailable right now — claim normal reward instead.'
                : 'Anuncio no disponible por ahora; reclama la recompensa normal.',
            );
          },
        },
      );
    },
    [lang, persistNow, showAdFeedbackNotice, spawnCenterBonusCoins, syncHud],
  );

  const handleClaimOffline = useCallback(() => {
    if (!offlineReport) return;
    const amt = offlineReport.amount;
    simRef.current.claimOfflineEarnings(amt, false);
    setOfflineReport(null);
    spawnCenterBonusCoins(amt);
    persistNow({ flushCloud: true, forceWrite: true });
    syncHud();
  }, [offlineReport, persistNow, spawnCenterBonusCoins, syncHud]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (next) {
        voiceEngine.stopSpeech();
      } else {
        soundEngine.playUiTap();
      }
      saveService.saveMuted(next);
      return next;
    });
  }, []);

  const handleToggleMusicMute = useCallback(() => {
    setMusicMuted((prev) => {
      const next = !prev;
      soundEngine.setMusicMuted(next);
      saveService.saveMusicMuted(next);
      return next;
    });
  }, []);

  const handleMusicVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    setMusicVolume(clamped);
    soundEngine.setMusicVolume(clamped / 100);
    saveService.saveMusicVolume(clamped);
  }, []);

  const handleSfxVolumeChange = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      if (clamped > 0) {
        lastNonZeroSfxRef.current = clamped;
      }
      setSfxVolume(clamped);
      soundEngine.setSfxVolume(clamped / 100);
      saveService.saveSfxVolume(clamped);
      const now = performance.now();
      if (clamped > 0 && !muted && now - sfxPreviewTsRef.current >= 180) {
        sfxPreviewTsRef.current = now;
        soundEngine.playUiTap();
      }
    },
    [muted],
  );

  const handleToggleSfxMute = useCallback(() => {
    const target = sfxVolume > 0 ? 0 : Math.max(20, lastNonZeroSfxRef.current || 80);
    handleSfxVolumeChange(target);
  }, [sfxVolume, handleSfxVolumeChange]);

  const handleGraphicsSettingsChange = useCallback((next: GraphicsSettings) => {
    setGraphicsSettings(next);
    saveService.saveGraphicsSettings(next);
  }, []);

  const handleAccessibilitySettingsChange = useCallback((next: AccessibilitySettings) => {
    setAccessibilitySettings(next);
    saveService.saveAccessibilitySettings(next);
  }, []);

  const handleSelectStation = useCallback((station: StationId) => {
    setDockCollapsed(false);
    setActiveTab(STATION_TABS[station]);
    setHighlightedStation(station);
  }, []);

  const handleResetGame = useCallback(() => {
    if (activeLoaderRef.current) return;
    const accountId = getAccountProfileId(userRef.current);
    saveService.clearSave(accountId);
    authService.resetIntroSeen(accountId);
    simRef.current = new BakerySimulation();
    setActiveTab('bake');
    setHighlightedStation(null);
    setConfirmReset(false);
    setOfflineReport(null);
    setShopOpen(false);
    setDesignOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setWorldMapOpen(false);
    setDailyStreakOpen(false);
    setRewardsOpen(false);
    setRenameOpen(false);
    setEditMode(false);
    setFirstPersonMode(false);
    setFpPanelMinimized(false);
    cameraRef.current?.setFpMoveInput(0, 0, 0);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
    setDailyStreakStatus(saveService.getDailyStreakStatus(accountId));
    voiceEngine.stopSpeech();
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(null);
    setArrivalTravel(null);
    lastDuelNonceRef.current = simRef.current.duelTriggerNonce;
    lastRushHourNonceRef.current = simRef.current.rushHourNonce;
    lastFestiveStreakNonceRef.current = simRef.current.festiveStreakNonce;
    setRushHourCueVisible(false);
    AdService.cancelActiveWebAd();
    setGuideStep(0);
    setGuideOpen(true);
    setGuided60Done(false);
    setGuided60ElapsedSec(0);
    setGuided60Celebrate(false);
    setGuidedActions({ baked: false, stocked: false, collected: false, cleaned: false });
    startLoader('transition', () => {
      setPhase('naming');
      persistNow();
      syncHud();
    });
  }, [persistNow, startLoader, syncHud]);

  const handleReturnToTitle = useCallback(() => {
    if (activeLoaderRef.current) return;
    if (!offlineReport) {
      persistNow();
    }
    voiceEngine.stopSpeech();
    setConfirmReset(false);
    setShopOpen(false);
    setDesignOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setWorldMapOpen(false);
    setDailyStreakOpen(false);
    setRewardsOpen(false);
    setRenameOpen(false);
    setEditMode(false);
    setFirstPersonMode(false);
    setFpPanelMinimized(false);
    cameraRef.current?.setFpMoveInput(0, 0, 0);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(null);
    setArrivalTravel(null);
    AdService.cancelActiveWebAd();
    startLoader('transition', () => {
      setPhase('title');
    });
  }, [offlineReport, persistNow, startLoader]);

  // Atajos de teclado (protegidos al escribir, con teclas modificadoras o con menús abiertos)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeLoaderRef.current) {
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl instanceof HTMLInputElement ||
        targetEl instanceof HTMLTextAreaElement ||
        targetEl instanceof HTMLSelectElement ||
        targetEl?.isContentEditable
      ) {
        return;
      }

      if (phase === 'title') {
        if (e.key === 'Enter' && userRef.current && e.target === document.body) {
          e.preventDefault();
          handlePlayFromTitle();
        }
        return;
      }

      if (phase === 'naming' || phase === 'intro') {
        // BakeryNamingModal y DialogueOverlay gestionan sus propios atajos de teclado
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeWebAd) {
          AdService.dismissWebAd(activeWebAd.sessionId);
        } else if (isAdActive) {
          return;
        } else if (renameOpen) {
          setRenameOpen(false);
        } else if (friendsModalOpen) {
          setFriendsModalOpen(false);
        } else if (offlineReport) {
          handleClaimOffline();
        } else if (arrivalTravel) {
          setArrivalTravel(null);
        } else if (travelSummary) {
          const arriving = travelSummary;
          setTravelSummary(null);
          setArrivalTravel(arriving);
        } else if (duelStage !== 'none') {
          if (duelStage === 'post_win_dialogue') {
            handleCompleteWinDuel();
          } else {
            if (duelStage === 'duel') {
              simRef.current.completeLevelDuelLoss();
            }
            setDuelStage('none');
            setPostDuelContext(null);
            persistNow();
            syncHud();
          }
        } else if (shopOpen) {
          setShopOpen(false);
        } else if (designOpen) {
          setDesignOpen(false);
        } else if (studioOpen) {
          setStudioOpen(false);
        } else if (missionsOpen) {
          setMissionsOpen(false);
        } else if (statsOpen) {
          setStatsOpen(false);
        } else if (worldMapOpen) {
          setWorldMapOpen(false);
        } else if (relocateModalOpen) {
          setRelocateModalOpen(false);
        } else if (dailyStreakOpen) {
          setDailyStreakOpen(false);
        } else if (cateringModalOpen) {
          setCateringModalOpen(false);
        } else if (storyLogOpen) {
          setStoryLogOpen(false);
        } else if (privacyOpen) {
          setPrivacyOpen(false);
        } else if (guideOpen) {
          setGuideOpen(false);
        } else if (changelogOpen) {
          handleCloseChangelog();
        } else if (rewardsOpen) {
          setRewardsOpen(false);
        } else if (placementDraft) {
          setPlacementDraft(null);
        } else if (editMode) {
          setEditMode(false);
          setPlacementView('top');
        } else if (firstPersonMode) {
          setFirstPersonMode(false);
          cameraRef.current?.setFpMoveInput(0, 0, 0);
        } else if (activeEndOfDaySummary) {
          // El Resumen del día requiere confirmación explícita pulsando "Entendido" / "Got it"
          return;
        } else if (cleanView) {
          setCleanView(false);
        } else if (selectedPlacedItemId) {
          setSelectedPlacedItemId(null);
        } else if (selectedEmployeeId) {
          setSelectedEmployeeId(null);
          setSelectedEmployeeAnchor(null);
        } else {
          setConfirmReset(false);
          setPhase((p) => (p === 'playing' ? 'paused' : 'playing'));
        }
        return;
      }

      const anyOverlayBlockingShortcuts =
        shopOpen ||
        designOpen ||
        studioOpen ||
        missionsOpen ||
        statsOpen ||
        worldMapOpen ||
        relocateModalOpen ||
        dailyStreakOpen ||
        cateringModalOpen ||
        Boolean(activeStoryScene) ||
        storyLogOpen ||
        rewardsOpen ||
        renameOpen ||
        friendsModalOpen ||
        privacyOpen ||
        guideOpen ||
        changelogOpen ||
        offlineReport !== null ||
        isAdActive ||
        duelStage !== 'none' ||
        travelSummary !== null ||
        arrivalTravel !== null ||
        activeEndOfDaySummary !== null;

      const lowerKey = e.key.toLowerCase();

      if (
        lowerKey === 'p' &&
        (phase === 'playing' || phase === 'paused') &&
        !anyOverlayBlockingShortcuts &&
        !placementDraft
      ) {
        e.preventDefault();
        setConfirmReset(false);
        setPhase((p) => (p === 'playing' ? 'paused' : 'playing'));
        return;
      }

      if (phase !== 'playing' || anyOverlayBlockingShortcuts) {
        return;
      }

      if (placementDraft) {
        if (lowerKey === 'r') {
          e.preventDefault();
          handleRotatePlacement();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleConfirmPlacement();
        }
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        const nextSpd: SimSpeed = simRef.current.speed === 0 ? 1 : 0;
        handleSetSpeed(nextSpd);
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        handleSetSpeed(Number(e.key) as SimSpeed);
      } else if (lowerKey === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (lowerKey === 'f' && !editMode) {
        // Primera persona estrictamente disponible solo en velocidad 1x
        if (firstPersonMode || simRef.current.speed === 1) {
          handleToggleFirstPerson();
        }
      } else if (lowerKey === 'h') {
        setDockCollapsed((c) => !c);
      } else if (lowerKey === 'v' && !editMode) {
        setCleanView((v) => !v);
      } else if (!firstPersonMode && lowerKey === 'q') {
        cameraRef.current?.rotateBy(-Math.PI / 4);
      } else if (!firstPersonMode && lowerKey === 'e') {
        cameraRef.current?.rotateBy(Math.PI / 4);
      } else if (!firstPersonMode && lowerKey === 'r') {
        cameraRef.current?.resetView();
      } else if (firstPersonMode && lowerKey === 'r') {
        cameraRef.current?.recenterFpView();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    user,
    duelStage,
    travelSummary,
    arrivalTravel,
    shopOpen,
    designOpen,
    studioOpen,
    missionsOpen,
    statsOpen,
    worldMapOpen,
    relocateModalOpen,
    dailyStreakOpen,
    cateringModalOpen,
    activeStoryScene,
    storyLogOpen,
    privacyOpen,
    guideOpen,
    rewardsOpen,
    changelogOpen,
    renameOpen,
    friendsModalOpen,
    editMode,
    firstPersonMode,
    placementDraft,
    selectedPlacedItemId,
    selectedEmployeeId,
    activeEndOfDaySummary,
    cleanView,
    activeWebAd,
    isAdActive,
    offlineReport,
    handlePlayFromTitle,
    handleFinishIntro,
    handleClaimOffline,
    handleCloseChangelog,
    handleCompleteWinDuel,
    handleSetSpeed,
    handleToggleMute,
    handleToggleFirstPerson,
    handleUserChange,
    handleRotatePlacement,
    handleConfirmPlacement,
    persistNow,
    syncHud,
  ]);

  // Líneas de diálogo animadas para los momentos clave (antes/después de duelo y llegada a país)
  const preDuelLines = useMemo<DialogueLine[]>(() => {
    const ch = snapshot.cityChallenge;
    const duelText = getCityDuelText(ch, lang);
    const d = text.dialogue;
    return [
      {
        id: `pre_duel_rival_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: duelText.rivalName,
        speakerRole: `${duelText.rivalTitle} · ${duelText.countryName}`,
        character: 'rival',
        expression: 'challenging',
        text: duelText.rivalQuote,
        countryCode: ch.countryCode,
        rivalPalette: ch.avatarPalette,
        voiceSeed: `rival_${ch.countryCode}`,
      },
      {
        id: `pre_duel_mentor_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'happy',
        text: d.preDuelMentorLine.replace('{rival}', duelText.rivalName),
        voiceSeed: 'mentor_clara',
      },
      {
        id: `pre_duel_vip_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: d.vipName,
        speakerRole: d.vipRole,
        character: 'vip',
        expression: 'surprised',
        text: d.preDuelVipLine.replace('{city}', duelText.cityName),
        voiceSeed: 'vip_aurelio',
      },
    ];
  }, [snapshot.cityChallenge, lang, text.dialogue]);

  const postWinLines = useMemo<DialogueLine[]>(() => {
    const ch = postDuelContext?.challenge ?? snapshot.cityChallenge;
    const score = postDuelContext?.score ?? ch.rivalTargetScore;
    const duelText = getCityDuelText(ch, lang);
    const d = text.dialogue;
    return [
      {
        id: `post_win_rival_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: duelText.rivalName,
        speakerRole: `${duelText.cityName}, ${duelText.countryName}`,
        character: 'rival',
        expression: 'surprised',
        text: d.postWinRivalLine.replace('{city}', duelText.cityName),
        countryCode: ch.countryCode,
        rivalPalette: ch.avatarPalette,
        voiceSeed: `rival_${ch.countryCode}`,
      },
      {
        id: `post_win_vip_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: d.vipName,
        speakerRole: d.vipRole,
        character: 'vip',
        expression: 'celebrating',
        text: d.postWinVipLine
          .replace('{score}', String(score))
          .replace('{country}', duelText.countryName),
        voiceSeed: 'vip_aurelio',
      },
    ];
  }, [postDuelContext, snapshot.cityChallenge, lang, text.dialogue]);

  const postLoseLines = useMemo<DialogueLine[]>(() => {
    const ch = postDuelContext?.challenge ?? snapshot.cityChallenge;
    const duelText = getCityDuelText(ch, lang);
    const d = text.dialogue;
    return [
      {
        id: `post_lose_rival_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: duelText.rivalName,
        speakerRole: `${duelText.cityName}, ${duelText.countryName}`,
        character: 'rival',
        expression: 'challenging',
        text: d.postLoseRivalLine.replace('{city}', duelText.cityName),
        countryCode: ch.countryCode,
        rivalPalette: ch.avatarPalette,
        voiceSeed: `rival_${ch.countryCode}`,
      },
      {
        id: `post_lose_mentor_${ch.countryCode}_${ch.fromLevel}`,
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'happy',
        text: d.postLoseMentorLine,
        voiceSeed: 'mentor_clara',
      },
    ];
  }, [postDuelContext, snapshot.cityChallenge, lang, text.dialogue]);

  const arrivalLines = useMemo<DialogueLine[]>(() => {
    if (!arrivalTravel) return [];
    const city = getWorldCityByCode(arrivalTravel.toCountryCode);
    const cityName = lang === 'en' ? city.cityEn : city.cityEs;
    const countryName = lang === 'en' ? city.countryEn : city.countryEs;
    const climate = lang === 'en' ? city.climateEn : city.climateEs;
    const specialty = lang === 'en' ? city.specialtyEn : city.specialtyEs;
    const rivalTitle = lang === 'en' ? city.rivalTitleEn : city.rivalTitleEs;
    const d = text.dialogue;
    const recipeName = arrivalTravel.unlockedRecipeId
      ? getProductText(arrivalTravel.unlockedRecipeId, lang).name
      : null;

    const mentorText = recipeName
      ? d.arrivalMentorLine
          .replace('{city}', cityName)
          .replace('{country}', countryName)
          .replace('{climate}', climate)
          .replace('{recipe}', recipeName)
      : d.arrivalMentorLineNoRecipe
          .replace('{city}', cityName)
          .replace('{country}', countryName)
          .replace('{climate}', climate);

    return [
      {
        id: `arrival_mentor_${city.code}_${arrivalTravel.newLevel}`,
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'celebrating',
        text: mentorText,
        voiceSeed: 'mentor_clara',
      },
      {
        id: `arrival_rival_${city.code}_${arrivalTravel.newLevel}`,
        speakerName: city.rivalName,
        speakerRole: `${rivalTitle} · ${countryName}`,
        character: 'rival',
        expression: 'challenging',
        text: d.arrivalRivalLine
          .replace('{city}', cityName)
          .replace('{specialty}', specialty),
        countryCode: city.code,
        rivalPalette: city.avatarPalette,
        voiceSeed: `rival_${city.code}`,
      },
    ];
  }, [arrivalTravel, lang, text.dialogue]);

  const sessionDisplayName = user
    ? user.isGuest || user.provider === 'guest'
      ? text.title.guestName
      : user.displayName
    : null;

  const activeReferralLedger = useMemo(() => {
    void referralTick;
    if (!user || user.isGuest) return null;
    return referralService.getLedger(user.id);
  }, [user, referralTick]);

  const personalReferralLink = useMemo(() => {
    if (!user || user.isGuest || !user.referralCode) return '';
    return buildPersonalReferralLink(user.referralCode);
  }, [user]);

  const handleCopySettingsReferralLink = useCallback(() => {
    if (!personalReferralLink) return;
    const markCopied = () => {
      setReferralLinkCopied(true);
      if (referralCopyTimerRef.current !== null) {
        window.clearTimeout(referralCopyTimerRef.current);
      }
      referralCopyTimerRef.current = window.setTimeout(() => {
        setReferralLinkCopied(false);
        referralCopyTimerRef.current = null;
      }, 2200);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(personalReferralLink).then(markCopied).catch(() => {
        const area = document.createElement('textarea');
        area.value = personalReferralLink;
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
      area.value = personalReferralLink;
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
  }, [personalReferralLink]);

  const placementValidation = placementDraft
    ? simRef.current.validatePlacementCell(
        placementDraft.gx,
        placementDraft.gz,
        placementDraft.itemId,
        placementDraft.rotSteps,
      )
    : 'ok';
  const isPlacementInvalid = placementDraft !== null && placementValidation !== 'ok';
  const hasModalOpen =
    phase !== 'playing' ||
    Boolean(activeLoader) ||
    shopOpen ||
    vipBoutiqueOpen ||
    designOpen ||
    missionsOpen ||
    statsOpen ||
    worldMapOpen ||
    relocateModalOpen ||
    dailyStreakOpen ||
    dailySpecialBoardOpen ||
    cateringModalOpen ||
    Boolean(activeStoryScene) ||
    storyLogOpen ||
    rewardsOpen ||
    renameOpen ||
    friendsModalOpen ||
    privacyOpen ||
    studioOpen ||
    changelogOpen ||
    isAdActive ||
    Boolean(offlineReport) ||
    Boolean(travelSummary) ||
    Boolean(arrivalTravel) ||
    Boolean(activeEndOfDaySummary) ||
    Boolean(activeDuelRoom) ||
    quickOnboardingOpen ||
    duelStage !== 'none';

  const openVipBoutique = useCallback(
    (tab: VipCategoryId = 'skins') => {
      closeAllOverlays();
      setVipBoutiqueInitialTab(tab);
      setVipBoutiqueOpen(true);
    },
    [closeAllOverlays],
  );

  const handleEquipVipOutfit = useCallback(
    (outfitId: ChefOutfitId) => {
      const ok = simRef.current.unlockAndEquipVipChefOutfit(outfitId);
      if (ok) {
        soundEngine.playLevelUp();
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();
      }
    },
    [persistNow, syncHud],
  );

  const handleToggleVipDuelEffect = useCallback(
    async (effectId: VipDuelEffectId) => {
      const accountId = getAccountProfileId(userRef.current);
      const nextInv = await vipPaymentService.setEquippedDuelEffect(accountId, effectId);
      setPremiumInventory(nextInv);
      soundEngine.playUiTap();
    },
    [],
  );

  const handlePlaceVipDecor = useCallback(
    (shopItemId: ShopItemId) => {
      const snap = simRef.current.getSnapshot();
      const hasAnyOwned =
        snap.ownedShopItems.some((id) => getBaseMovableId(id) === shopItemId) ||
        Object.keys(snap.placedObjects).some((id) => getBaseMovableId(id as MovableObjectId) === shopItemId) ||
        (snap.storedShopItems ?? []).some((id) => getBaseMovableId(id) === shopItemId);

      if (!hasAnyOwned) {
        const vipCfg = VIP_CATALOG.find((c) => c.shopItemId === shopItemId);
        simRef.current.grantVipShopItem(shopItemId, vipCfg?.shopGrantCount ?? 1);
        persistNow({ flushCloud: true, forceWrite: true });
        syncHud();
      }

      setVipBoutiqueOpen(false);
      if (phase === 'title') {
        handlePlayFromTitle();
        return;
      }
      openShopOnTab('storage');
    },
    [phase, handlePlayFromTitle, openShopOnTab, persistNow, syncHud],
  );

  const handleVipPurchaseSuccess = useCallback(
    (result: VipPurchaseResult) => {
      if (result.inventory) {
        setPremiumInventory(result.inventory);
      }
      const item = result.item;
      if (!item) return;

      soundEngine.playLevelUp();
      juiceRef.current?.triggerCelebration('victory');

      if (item.chefOutfitId) {
        simRef.current.unlockAndEquipVipChefOutfit(item.chefOutfitId);
      }
      if (item.shopItemId) {
        simRef.current.grantVipShopItem(item.shopItemId, item.shopGrantCount ?? 1);
      }
      if (item.avatarFrameId) {
        void handleSaveOwnFrame(item.avatarFrameId);
      }
      if (item.duelEffectId) {
        const accountId = getAccountProfileId(userRef.current);
        void vipPaymentService
          .setEquippedDuelEffect(accountId, item.duelEffectId)
          .then((nextInv) => setPremiumInventory(nextInv));
      }

      persistNow({ flushCloud: true, forceWrite: true });
      syncHud();
    },
    [handleSaveOwnFrame, persistNow, syncHud],
  );

  const handleClaimVipPassTier = useCallback(
    async (tier: BakeryRankTier) => {
      const accountId = getAccountProfileId(userRef.current);
      const res = await vipPaymentService.claimVipSeasonPassTier(accountId, tier);
      if (res.inventory) {
        setPremiumInventory(res.inventory);
      }
      if (!res.claimed) return;

      if (res.rewardCoins > 0) {
        simRef.current.claimEndOfDayAdBonus(res.rewardCoins);
      }
      if (res.bonusTicketCount > 0) {
        simRef.current.creditReferralTickets(res.bonusTicketCount);
      }
      soundEngine.playLevelUp();
      triggerActionConfirm(
        'upgrade',
        lang === 'en' ? 'Golden Pass VIP Reward!' : '¡Recompensa Pase Dorado VIP!',
        `+$${res.rewardCoins.toLocaleString()} · 🎟️ +${res.bonusTicketCount}`,
      );
      persistNow({ flushCloud: true, forceWrite: true });
      syncHud();
    },
    [lang, persistNow, syncHud, triggerActionConfirm],
  );

  const handleCloseQuickOnboarding = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    markQuickOnboardingCompleted(accountId);
    setQuickOnboardingOpen(false);
  }, []);

  // Guía interactiva rápida de 3 pasos para jugadores nuevos (detectada por perfil / localStorage)
  useEffect(() => {
    if (phase !== 'playing' || Boolean(activeLoader)) return;
    if (
      quickOnboardingOpen ||
      Boolean(activeDuelRoom) ||
      duelStage !== 'none' ||
      friendsModalOpen ||
      shopOpen ||
      designOpen ||
      Boolean(activeStoryScene) ||
      Boolean(offlineReport) ||
      Boolean(activeEndOfDaySummary) ||
      privacyOpen
    ) {
      return;
    }

    const accountId = getAccountProfileId(user);
    if (isQuickOnboardingCompleted(accountId)) return;

    const isReturningVeteran =
      snapshot.level >= 3 ||
      snapshot.dayNumber >= 3 ||
      playerRankedStats.wins + playerRankedStats.losses > 0;
    if (isReturningVeteran) {
      markQuickOnboardingCompleted(accountId);
      return;
    }

    const timer = window.setTimeout(() => {
      setQuickOnboardingOpen(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [
    phase,
    activeLoader,
    quickOnboardingOpen,
    activeDuelRoom,
    duelStage,
    friendsModalOpen,
    shopOpen,
    designOpen,
    activeStoryScene,
    offlineReport,
    activeEndOfDaySummary,
    privacyOpen,
    user,
    snapshot.level,
    snapshot.dayNumber,
    playerRankedStats.wins,
    playerRankedStats.losses,
  ]);

  // Micro-guía automática de los primeros ~60s en partida nueva (Día 1)
  const guidedFirst60Eligible =
    !guided60Done && snapshot.dayNumber === 1 && snapshot.level <= 2;
  const guidedStepBakeDone =
    guidedActions.baked ||
    snapshot.activeBatches.length > 0 ||
    snapshot.economy.batchesBaked > 0;
  const guidedStepDisplayDone =
    guidedActions.stocked ||
    (snapshot.economy.batchesBaked > 0 && snapshot.activeBatches.length === 0);
  const guidedStepCollectDone =
    guidedActions.collected ||
    (snapshot.economy.customersServed > 0 && snapshot.economy.totalRevenue > 0);
  const guidedStepCleanDone = guidedActions.cleaned;
  const guidedCompletedCount =
    Number(guidedStepBakeDone) +
    Number(guidedStepDisplayDone) +
    Number(guidedStepCollectDone) +
    Number(guidedStepCleanDone);
  const guidedCurrentStep: GuidedFirst60Step | null = !guidedFirst60Eligible
    ? null
    : !guidedStepBakeDone
      ? 'bake'
      : !guidedStepDisplayDone
        ? 'display'
        : !guidedStepCollectDone
          ? 'collect'
          : !guidedStepCleanDone
            ? 'clean'
            : null;
  const guidedBatchReadyToPull = snapshot.activeBatches.some((b) => b.elapsed >= b.duration);
  const guided3dTarget: 'oven' | 'display' | 'counter' | 'clean' | null =
    phase === 'playing' &&
    !hasModalOpen &&
    !editMode &&
    !placementDraft &&
    guidedFirst60Eligible &&
    !guided60Celebrate &&
    guidedCurrentStep !== null
      ? guidedCurrentStep === 'bake'
        ? 'oven'
        : guidedCurrentStep === 'display'
          ? guidedBatchReadyToPull
            ? 'oven'
            : 'display'
          : guidedCurrentStep === 'collect'
            ? 'counter'
            : 'clean'
      : null;

  useEffect(() => {
    if (!guided60Done && (snapshot.dayNumber > 1 || snapshot.level > 2)) {
      const accountId = getAccountProfileId(userRef.current);
      setGuided60Done(true);
      saveService.saveGuided60Done(accountId, true);
    }
  }, [guided60Done, snapshot.dayNumber, snapshot.level]);

  useEffect(() => {
    if (!guided60Done && guidedFirst60Eligible && guidedCompletedCount >= 4) {
      const accountId = getAccountProfileId(userRef.current);
      setGuided60Done(true);
      saveService.saveGuided60Done(accountId, true);
      setGuided60Celebrate(true);
      if (guided60CelebrateTimerRef.current !== null) {
        window.clearTimeout(guided60CelebrateTimerRef.current);
      }
      guided60CelebrateTimerRef.current = window.setTimeout(() => {
        setGuided60Celebrate(false);
        guided60CelebrateTimerRef.current = null;
      }, 2400);
    }
  }, [guided60Done, guidedFirst60Eligible, guidedCompletedCount]);

  useEffect(() => {
    return () => {
      if (guided60CelebrateTimerRef.current !== null) {
        window.clearTimeout(guided60CelebrateTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      phase !== 'playing' ||
      hasModalOpen ||
      guideOpen ||
      editMode ||
      guided60Done ||
      !guidedFirst60Eligible ||
      guided60Celebrate ||
      snapshot.speed === 0
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setGuided60ElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= GUIDED60_WINDOW_SECONDS) {
          const accountId = getAccountProfileId(userRef.current);
          setGuided60Done(true);
          saveService.saveGuided60Done(accountId, true);
          return GUIDED60_WINDOW_SECONDS;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    phase,
    hasModalOpen,
    guideOpen,
    editMode,
    guided60Done,
    guidedFirst60Eligible,
    guided60Celebrate,
    snapshot.speed,
  ]);

  const handleDismissGuided60 = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    setGuided60Done(true);
    setGuided60Celebrate(false);
    saveService.saveGuided60Done(accountId, true);
  }, []);

  const handleActionGuided60Step = useCallback(
    (step: GuidedFirst60Step) => {
      soundEngine.playUiTap();
      if (step === 'bake') {
        setDockCollapsed(false);
        setActiveTab('bake');
        setHighlightedStation('oven');
        return;
      }
      if (step === 'display') {
        const ready = simRef.current.activeBatches.find((b) => b.elapsed >= b.duration);
        if (ready) {
          handlePullOvenBatch(ready.id);
        } else {
          setDockCollapsed(false);
          setActiveTab('bake');
          setHighlightedStation('display');
          setGuidedActions((prev) => (prev.baked && !prev.stocked ? { ...prev, stocked: true } : prev));
        }
        return;
      }
      if (step === 'collect') {
        if (!simRef.current.isOpen) {
          handleToggleOpen();
        }
        setHighlightedStation('register');
        return;
      }
      if (step === 'clean') {
        handleCleanBakery();
        soundEngine.playPerfectBake();
        setHighlightedStation(null);
      }
    },
    [handleCleanBakery, handlePullOvenBatch, handleToggleOpen],
  );

  // Disparo automático de Novedades al iniciar sesión y entrar al juego tras una actualización nueva
  useEffect(() => {
    if (
      phase !== 'playing' ||
      Boolean(activeLoader) ||
      Boolean(offlineReport) ||
      renameOpen ||
      isAdActive ||
      duelStage !== 'none' ||
      Boolean(travelSummary) ||
      Boolean(arrivalTravel) ||
      Boolean(activeStoryScene) ||
      Boolean(activeEndOfDaySummary)
    ) {
      return;
    }
    const accountId = getAccountProfileId(user);
    if (!accountId) return;
    if (!saveService.hasSeenChangelogVersion(accountId, CURRENT_GAME_VERSION)) {
      setChangelogOpen(true);
    }
  }, [
    phase,
    user,
    activeLoader,
    offlineReport,
    renameOpen,
    isAdActive,
    duelStage,
    travelSummary,
    arrivalTravel,
    activeStoryScene,
    activeEndOfDaySummary,
  ]);

  // Sincronización unificada de ciclo de juego (CrazyGames SDK v3 / Poki / Google Play)
  const isActiveGameplay = !hasModalOpen && !guideOpen && !isAppInactive;
  useEffect(() => {
    platformBridge.notifyGameplayState(isActiveGameplay);
  }, [isActiveGameplay]);

  // Notificar inicio de sesión al entrar en juego activo
  useEffect(() => {
    if (phase !== 'playing') return;
    platformBridge.notifySessionStart({
      accountId: getAccountProfileId(user) ?? undefined,
      cityCode: snapshot.currentCountryCode,
      level: snapshot.level,
      dayNumber: snapshot.dayNumber,
    });
  }, [phase, user, snapshot.currentCountryCode, snapshot.dayNumber, snapshot.level]);

  // Notificar subida de nivel independiente por ciudad (sin falsos positivos al viajar entre ciudades)
  useEffect(() => {
    if (phase !== 'playing') return;
    platformBridge.notifyLevelProgress(snapshot.currentCountryCode, snapshot.level);
  }, [phase, snapshot.currentCountryCode, snapshot.level]);

  useEffect(() => {
    return () => {
      platformBridge.notifyGameplayState(false);
    };
  }, []);

  useEffect(() => {
    if (hasModalOpen || editMode || placementDraft) {
      setSelectedEmployeeId(null);
      setSelectedEmployeeAnchor(null);
      setCleanView(false);
    }
  }, [hasModalOpen, editMode, placementDraft]);

  // Salir automáticamente de Primera Persona si cambia la velocidad (distinta de 1x), se abre un modal o modo edición
  useEffect(() => {
    if (
      firstPersonMode &&
      (snapshot.speed !== 1 ||
        phase !== 'playing' ||
        editMode ||
        Boolean(placementDraft) ||
        hasModalOpen)
    ) {
      setFirstPersonMode(false);
      cameraRef.current?.setFpMoveInput(0, 0, 0);
    }
  }, [firstPersonMode, snapshot.speed, phase, editMode, placementDraft, hasModalOpen]);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#e8d9c5]">
      {/* Viewport 3D a pantalla completa */}
      <BakeryViewport
        simRef={simRef}
        phase={
          isAppInactive ||
          activeLoader ||
          isAdActive ||
          renameOpen ||
          friendsModalOpen ||
          offlineReport ||
          changelogOpen ||
          Boolean(activeEndOfDaySummary) ||
          duelStage !== 'none' ||
          travelSummary ||
          arrivalTravel ||
          Boolean(activeStoryScene) ||
          storyLogOpen
            ? 'paused'
            : phase
        }
        lang={lang}
        graphicsSettings={graphicsSettings}
        reducedCameraMotion={accessibilitySettings.reducedCameraMotion}
        floatingLabelScale={accessibilitySettings.floatingLabelScale}
        editMode={editMode}
        wallCutaway={wallCutaway}
        firstPersonMode={firstPersonMode}
        firstPersonPerspective={fpPerspective}
        placementDraft={placementDraft}
        placementView={placementView}
        hasModalOpen={hasModalOpen}
        onSyncHud={syncHud}
        onSelectStation={handleSelectStation}
        onSelectPlacedItem={handleSelectPlacedItem}
        onSelectEmployee={handleSelectEmployee}
        onServeCounterCustomer={handleServeCounterCustomer}
        onServeTableCustomer={handleServeTableCustomer}
        onCleanBakery={handleCleanBakery}
        onSelectPromoter={handleSelectPromoter}
        onCatchThief={handleCatchThief}
        onClaimPerfectBake={handleClaimPerfectBake}
        onPullOvenBatch={handlePullOvenBatch}
        onSelectMovableObject={handleSelectMovableObject}
        onPlacementCellPick={handlePlacementCellPick}
        onPlacementDragCommit={handlePlacementDragCommit}
        onMoneyEvent={handleMoneyEvent}
        onUnlockFloorZone={handleUnlockFloorZone}
        onOpenDailySpecialBoard={() =>
          runWithTapGuard(
            'open_daily_special_board',
            () => {
              closeAllOverlays({ preserveDock: true });
              setDailySpecialBoardOpen(true);
            },
            300,
          )
        }
        onCollectCashPile={(pileId) => {
          runWithTapGuard(
            `collect_cash_pile_${pileId}`,
            () => {
              const collected = simRef.current.collectCashPile(pileId);
              if (collected > 0) {
                setGuidedActions((prev) => (prev.collected ? prev : { ...prev, collected: true }));
                soundEngine.playCash();
                persistNow();
                syncHud();
              }
            },
            180,
          );
        }}
        guidedTarget={guided3dTarget}
        onReady={handleViewportReady}
        cameraRef={cameraRef}
      />

      {/* Capa ligera de monedas flotantes y confeti de victoria */}
      <JuiceEffectsLayer
        ref={juiceRef}
        cashTargetRef={cashCounterRef}
        particlesEnabled={graphicsSettings.particlesEnabled}
        reducedMotion={accessibilitySettings.reducedCameraMotion}
        floatingLabelScale={accessibilitySettings.floatingLabelScale}
        onCashArrived={handleCashArrived}
      />

      {/* Pantalla de Portada */}
      {phase === 'title' && (
        <TitleScreen
          user={user}
          muted={muted}
          musicMuted={musicMuted}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          graphicsSettings={graphicsSettings}
          accessibilitySettings={accessibilitySettings}
          savedProgress={{
            hasSave: hasSavedProgress,
            level: snapshot.level,
            countryCode: snapshot.currentCountryCode,
            conqueredCount: snapshot.conqueredCountries.length,
          }}
          dailyRewardReady={dailyStreakStatus.canClaimToday}
          onToggleMute={handleToggleMute}
          onToggleMusicMute={handleToggleMusicMute}
          onToggleSfxMute={handleToggleSfxMute}
          onMusicVolumeChange={handleMusicVolumeChange}
          onSfxVolumeChange={handleSfxVolumeChange}
          onGraphicsSettingsChange={handleGraphicsSettingsChange}
          onAccessibilitySettingsChange={handleAccessibilitySettingsChange}
          hudScale={hudScale}
          isCustomHudScale={isCustomHudScale}
          onHudScaleChange={handleHudScaleChange}
          onResetHudScale={handleResetHudScale}
          onExportBackupCode={handleExportBackupCode}
          onImportBackupCode={handleImportBackupCode}
          onManualCloudSync={handleManualCloudSync}
          onUserChange={handleUserChange}
          onPlay={handlePlayFromTitle}
          onNewGame={handleNewGameFromTitle}
          onOpenVipBoutique={() => openVipBoutique('skins')}
          onOpenFullPrivacyPage={onOpenFullPrivacyPage}
        />
      )}

      {/* Pantallas de carga ligeras (inicial ~5s, cuenta ~2.5s, transición ~3s) desmontadas al finalizar */}
      {activeLoader && (
        <LoadingScreen
          key={activeLoader.key}
          mode={activeLoader.mode}
          sceneReady={sceneReady}
          graphicsSettings={graphicsSettings}
          accountLabel={activeLoader.accountLabel}
          onReveal={handleLoaderReveal}
          onFinished={handleLoaderFinished}
        />
      )}

      {/* Pantalla obligatoria de registro de identidad (NombrePanadería#1234) al entrar al juego */}
      {phase === 'naming' && (
        <BakeryNamingModal
          mode="onboarding"
          initialValue={snapshot.bakeryName}
          initialTagCode={snapshot.bakeryTagCode}
          accountId={getAccountProfileId(user)}
          cityCode={snapshot.currentCountryCode}
          level={snapshot.level}
          onConfirm={handleConfirmOnboardingName}
        />
      )}

      {/* Introducción de historia al entrar por primera vez */}
      {phase === 'intro' && (
        <StoryIntroOverlay
          playerName={user && !user.isGuest ? user.displayName : undefined}
          onContinue={handleFinishIntro}
          onSkip={handleFinishIntro}
        />
      )}

      {/* HUD de Gestión (solo durante juego o pausa) */}
      {(phase === 'playing' || phase === 'paused') && (
        <>
          {/* Botón discreto para salir de Vista Limpia (Sin HUD) */}
          {phase === 'playing' && cleanView && !hasModalOpen && (
            <button
              type="button"
              onClick={() => setCleanView(false)}
              className="fixed z-30 flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#f4ba54]/70 bg-[#2b1409]/78 px-3 py-1.5 text-xs font-extrabold text-[#fff7e6] shadow-lg transition-colors hover:bg-[#3e1d0d]/95"
              style={{
                bottom: 'max(0.75rem, var(--sab))',
                right: 'max(0.75rem, var(--sar))',
              }}
              title={lang === 'en' ? 'Show HUD (Esc or V)' : 'Mostrar HUD (Esc o V)'}
            >
              <Eye className="h-3.5 w-3.5 text-[#ffd54f]" />
              <span>{lang === 'en' ? 'Show HUD' : 'Mostrar HUD'}</span>
            </button>
          )}

          {!cleanView && (
            <>
          <TopBarHUD
            hudScale={hudScale}
            snapshot={snapshot}
            muted={muted}
            onToggleMute={handleToggleMute}
            cashCounterRef={cashCounterRef}
            cashHighlight={cashHighlight}
            dailyStreakCanClaim={dailyStreakStatus.canClaimToday}
            onOpenShop={() => openShopOnTab('vip')}
            onOpenDuelChallenge={() => {
              closeAllOverlays();
              setDuelStage('intro');
            }}
            onOpenRelocateCity={() => {
              closeAllOverlays();
              setRelocateModalOpen(true);
            }}
            onOpenDailyStreak={handleOpenDailyStreak}
            onOpenRenameBakery={() => {
              closeAllOverlays();
              setRenameOpen(true);
            }}
            onOpenBakeryFriends={() => {
              closeAllOverlays();
              setFriendsModalOpen(true);
            }}
            onOpenVipBoutique={() => openVipBoutique('skins')}
            pendingFriendGiftsCount={pendingFriendGifts.length}
            onOpenWorldMap={handleOpenWorldMap}
            onTravelToCity={handleTravelToCity}
            onOpenGuide={() => {
              closeAllOverlays();
              setGuideStep(0);
              setGuideOpen(true);
            }}
            onOpenStoryLog={() => {
              closeAllOverlays();
              setStoryLogOpen(true);
            }}
            onCleanBakery={() => handleCleanBakery()}
            onInspectHygiene={() => {
              setGuidedActions((prev) => (prev.cleaned ? prev : { ...prev, cleaned: true }));
            }}
            onPullOvenBatch={handlePullOvenBatch}
            onOpenDockTab={(tab) => {
              closeAllOverlays({ preserveDock: true });
              setDockCollapsed(false);
              setActiveTab(tab);
            }}
          />

          <BottomBarHUD
            hudScale={hudScale}
            snapshot={snapshot}
            muted={muted}
            musicMuted={musicMuted}
            dockCollapsed={dockCollapsed}
            editMode={editMode}
            wallCutaway={wallCutaway}
            firstPersonMode={firstPersonMode}
            onToggleDock={() => {
              if (dockCollapsed) {
                closeAllOverlays({ preserveDock: true });
                setDockCollapsed(false);
              } else {
                setDockCollapsed(true);
              }
            }}
            onToggleEditMode={handleToggleEditMode}
            onToggleWallCutaway={() => {
              soundEngine.playUiTap();
              setWallCutaway((v) => !v);
            }}
            onToggleFirstPerson={handleToggleFirstPerson}
            onToggleOpen={handleToggleOpen}
            onSetSpeed={handleSetSpeed}
            onToggleMute={handleToggleMute}
            onToggleMusicMute={handleToggleMusicMute}
            onRotateCamera={(rad) => cameraRef.current?.rotateBy(rad)}
            onZoomCamera={(factor) => cameraRef.current?.zoomBy(factor)}
            onResetCamera={() => cameraRef.current?.resetView()}
            onToggleCleanView={() => setCleanView((v) => !v)}
            onOpenMissions={() => {
              closeAllOverlays();
              setMissionsOpen(true);
            }}
            onOpenStats={() => {
              closeAllOverlays();
              setStatsOpen(true);
            }}
            onOpenShop={() => openShopOnTab('seating')}
            onOpenWallsShop={() => openShopOnTab('walls')}
            onOpenStorage={() => openShopOnTab('storage')}
            onOpenDesign={handleOpenDesign}
            onOpenStudio={handleOpenStudio}
            onOpenRewards={handleOpenRewards}
            onOpenPauseModal={() => {
              const activeUser = userRef.current;
              const accountId = getAccountProfileId(activeUser);
              if (activeUser && !activeUser.isGuest && accountId) {
                const unclaimed = referralService.consumeUnclaimedTickets(accountId);
                if (unclaimed > 0) {
                  simRef.current.creditReferralTickets(unclaimed);
                  persistNow();
                  syncHud();
                }
              }
              closeAllOverlays();
              setReferralTick((v) => v + 1);
              setConfirmReset(false);
              setPhase('paused');
            }}
          />

          {/* Ventana automática y discreta de recorrido en Primera Persona dentro del local (solo 1x) */}
          {phase === 'playing' && firstPersonMode && !hasModalOpen && (
            <FirstPersonOverlay
              perspective={fpPerspective}
              minimized={fpPanelMinimized}
              onChangePerspective={setFpPerspective}
              onRecenterView={() => cameraRef.current?.recenterFpView()}
              onSetMoveInput={(fwd, right, turn) =>
                cameraRef.current?.setFpMoveInput(fwd, right, turn)
              }
              onToggleMinimize={() => setFpPanelMinimized((m) => !m)}
              onExit={() => {
                setFirstPersonMode(false);
                cameraRef.current?.setFpMoveInput(0, 0, 0);
              }}
            />
          )}

          <ManagementDock
            hudScale={hudScale}
            snapshot={snapshot}
            collapsed={dockCollapsed}
            activeTab={activeTab}
            highlightedStation={highlightedStation}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            onChangeTab={setActiveTab}
            onBuyFlour={handleBuyFlour}
            onStartBake={handleStartBake}
            onStartBatchBake={handleStartBatchBake}
            onAdjustPrice={handleAdjustPrice}
            onSetPricingTier={handleSetPricingTier}
            onBuyUpgrade={handleBuyUpgrade}
            onClaimAchievement={handleClaimAchievement}
            onWatchAd={handleOpenAd}
            onOpenCoinShop={() => openShopOnTab('machines')}
            onOpenDesign={handleOpenDesign}
            onOpenLeague={() => setFriendsModalOpen(true)}
            onBuyExpansion={handleBuyExpansion}
            onCleanBakery={() => handleCleanBakery()}
            onPullOvenBatch={handlePullOvenBatch}
            onSelectOrBuyPromoterSkin={handleSelectOrBuyPromoterSkin}
            getNextUpgradeCost={(uid) => simRef.current.getNextUpgradeCost(uid)}
            operatingCostPerCycle={simRef.current.getOperatingCostPerCycle()}
            onHireStaff={(role) => {
              runWithTapGuard(
                `hire_staff_${role}`,
                () => {
                  if (simRef.current.hireStaff(role)) {
                    soundEngine.playStaffLevelUp();
                    const roleNames: Record<StaffRole, { es: string; en: string }> = {
                      waiter: { es: 'Cajero', en: 'Cashier' },
                      baker: { es: 'Panadero', en: 'Baker' },
                      barista: { es: 'Barista', en: 'Barista' },
                      server: { es: 'Mesero', en: 'Server' },
                      cleaner: { es: 'Limpieza', en: 'Cleaner' },
                      promoter: { es: 'Promotor', en: 'Promoter' },
                      guard: { es: 'Guardia', en: 'Guard' },
                      operator: { es: 'Operador', en: 'Operator' },
                    };
                    const roleLabel = lang === 'en' ? roleNames[role].en : roleNames[role].es;
                    triggerActionConfirm(
                      'staff',
                      lang === 'en' ? 'Staff hired!' : '¡Empleado contratado!',
                      roleLabel,
                    );
                    persistNow();
                    syncHud();
                    triggerStoryScene('staff_team_briefing');
                  } else {
                    syncHud();
                  }
                },
                420,
              );
            }}
            onTrainStaff={(staffId) => {
              runWithTapGuard(
                `train_staff_${staffId}`,
                () => {
                  if (simRef.current.trainStaff(staffId)) {
                    soundEngine.playStaffLevelUp();
                    triggerActionConfirm(
                      'staff',
                      lang === 'en' ? 'Staff leveled up!' : '¡Empleado subió de nivel!',
                    );
                    persistNow();
                  }
                  syncHud();
                },
                380,
              );
            }}
            onUpgradeStaffSkill={(staffId, skill) => {
              if (simRef.current.upgradeStaffSkill(staffId, skill)) {
                soundEngine.playStaffLevelUp();
                triggerActionConfirm(
                  'staff',
                  lang === 'en' ? 'Staff upgraded!' : '¡Ayudante mejorado!',
                  skill === 'speed'
                    ? lang === 'en'
                      ? 'Movement speed boosted'
                      : 'Velocidad mejorada'
                    : lang === 'en'
                      ? 'Carry capacity boosted'
                      : 'Capacidad de carga mejorada',
                );
                persistNow();
              }
              syncHud();
            }}
            onUnlockFloorZone={handleUnlockFloorZone}
            onCollectAllCashPiles={() => {
              const collected = simRef.current.collectAllCashPiles();
              if (collected > 0) {
                soundEngine.playCashPilePickup(
                  Math.min(6, Math.max(2, Math.round(collected / 15) + 1)),
                );
                schedulePersist();
                syncHud();
              }
            }}
            onFireStaff={(staffId) => {
              if (simRef.current.fireStaff(staffId)) {
                persistNow();
              }
              syncHud();
            }}
            onBuySecurityUpgrade={(upgradeId) => {
              if (simRef.current.buySecurityUpgrade(upgradeId)) {
                soundEngine.playUpgrade();
                triggerActionConfirm(
                  'upgrade',
                  lang === 'en' ? 'Security upgraded!' : '¡Seguridad mejorada!',
                );
                persistNow();
              }
              syncHud();
            }}
            onResearchRecipe={(pid) => {
              if (simRef.current.researchRecipe(pid)) {
                soundEngine.playRecipeUnlock();
                triggerActionConfirm(
                  'zone',
                  lang === 'en' ? 'Recipe unlocked!' : '¡Receta desbloqueada!',
                  getProductText(pid, lang).name,
                );
                persistNow();
                triggerStoryScene('first_recipe_research');
              }
              syncHud();
            }}
            onUpgradePrincipalBaker={handleUpgradePrincipalBaker}
            onSetPrincipalBakerUniform={handleSetPrincipalBakerUniform}
            onPlaceStoredItem={handlePlaceStoredMovableObject}
            onOpenStorageShop={() => openShopOnTab('storage')}
            onBoostStaffMorale={handleBoostStaffMorale}
            onToggleExtendedShift={handleToggleExtendedShift}
            onAcceptLocalContract={handleAcceptLocalContract}
            onDeliverLocalContract={handleDeliverLocalContract}
            onCancelLocalContract={handleCancelLocalContract}
            onMaintainEquipment={handleMaintainEquipment}
            onMaintainAllEquipment={handleMaintainAllEquipment}
            onOpenDailySpecialBoard={() =>
              runWithTapGuard(
                'open_daily_special_board',
                () => {
                  closeAllOverlays({ preserveDock: true });
                  setDailySpecialBoardOpen(true);
                },
                300,
              )
            }
            onInspectEmployee={(empId) => {
              setSelectedPlacedItemId(null);
              setSelectedPlacedAnchor(null);
              setSelectedEmployeeId(empId);
              setSelectedEmployeeAnchor(null);
            }}
          />

          {/* Confirmación visual breve y clara al aplicar mejora, subir personal, desbloquear zona o iniciar día */}
          {actionConfirmBadge && (
            <div
              key={actionConfirmBadge.id}
              className="pointer-events-none fixed left-1/2 z-[55] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 justify-center px-2"
              style={{ top: 'calc(68px + var(--sat))' }}
              role="status"
              aria-live="polite"
            >
              <div
                className={`bakery-confirm-pop flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 shadow-[0_8px_22px_rgba(32,12,4,0.34)] ${
                  actionConfirmBadge.tone === 'zone'
                    ? 'border-[#fde047] bg-gradient-to-r from-[#5c250c] via-[#7c3412] to-[#5c250c] text-[#fffbeb]'
                    : actionConfirmBadge.tone === 'staff'
                      ? 'border-[#93c5fd] bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#1e3a8a] text-white'
                      : actionConfirmBadge.tone === 'day'
                        ? 'border-[#6ee7b7] bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#064e3b] text-[#ecfdf5]'
                        : 'border-[#fbbf24] bg-gradient-to-r from-[#065f46] via-[#047857] to-[#065f46] text-[#fffbeb]'
                }`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/18 text-[#fde047]">
                  {actionConfirmBadge.tone === 'zone' ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : actionConfirmBadge.tone === 'staff' ? (
                    <Users className="h-3.5 w-3.5" />
                  ) : actionConfirmBadge.tone === 'day' ? (
                    <Clock className="h-3.5 w-3.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="truncate text-[11px] font-extrabold tracking-tight">
                    {actionConfirmBadge.title}
                  </div>
                  {actionConfirmBadge.detail && (
                    <div className="truncate text-[9.5px] font-semibold opacity-90">
                      {actionConfirmBadge.detail}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Confirmación breve y clara cuando un objeto 3D se envía al Almacén */}
          {phase === 'playing' && storageToast && (
            <div
              className="pointer-events-none fixed left-1/2 z-30 flex -translate-x-1/2 justify-center px-2"
              style={{ top: 'calc(70px + var(--sat))' }}
            >
              <div className="pointer-events-auto flex items-center gap-2 rounded-xl border-2 border-[#f4ba54] bg-[#3b190b]/96 px-3 py-1.5 text-[#fff9ef] shadow-xl">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Archive className="h-3.5 w-3.5" />
                </span>
                <div className="text-xs leading-tight">
                  <div className="font-extrabold text-[#fde047]">
                    {lang === 'es'
                      ? `¡${getMovableObjectName(storageToast.baseId, lang)} (Nv.${storageToast.level}) enviado al Almacén!`
                      : `${getMovableObjectName(storageToast.baseId, lang)} (Lv.${storageToast.level}) sent to Warehouse!`}
                  </div>
                  <div className="text-[10px] font-semibold text-[#a7f3d0]">
                    {lang === 'es'
                      ? `Cantidad de este tipo y nivel: x${storageToast.groupCount} · Total en Almacén: ${storageToast.totalStored}`
                      : `Count of this type & level: x${storageToast.groupCount} · Total in Warehouse: ${storageToast.totalStored}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStorageToast(null);
                    openShopOnTab('storage');
                  }}
                  className="cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[10px] font-extrabold text-white shadow-2xs hover:from-[#1ad18c] hover:to-[#058c65] whitespace-nowrap"
                >
                  {lang === 'es' ? 'Ver Almacén' : 'Open Warehouse'}
                </button>
                <button
                  type="button"
                  onClick={() => setStorageToast(null)}
                  className="cursor-pointer rounded p-0.5 text-[#f6d9b3] hover:bg-white/15"
                  aria-label={text.common.close}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Tarjeta flotante compacta, minimizable y cerrable de Crítico Gastronómico VIP + Cofre */}
          {phase === 'playing' &&
            !hasModalOpen &&
            !editMode &&
            !placementDraft &&
            (snapshot.activeVipCritic || snapshot.pendingVipChest) && (() => {
              const vip = snapshot.activeVipCritic;
              const vipPct = vip
                ? Math.max(
                    0,
                    Math.min(100, (vip.remainingSeconds / Math.max(1, vip.totalSeconds)) * 100),
                  )
                : 0;
              const vipCanServe = vip
                ? vip.items.every(
                    (it) => (snapshot.products[it.productId as ProductId]?.stock ?? 0) >= it.required,
                  )
                : false;

              return (
                <div
                  className="pointer-events-none fixed z-20 flex flex-col items-start gap-1.5"
                  style={
                    hudScale !== 1
                      ? {
                          bottom: `calc(${Math.round(48 * hudScale)}px + var(--sab))`,
                          left: 'max(0.5rem, var(--sal))',
                          transform: `scale(${hudScale})`,
                          transformOrigin: 'bottom left',
                        }
                      : {
                          bottom: 'calc(48px + var(--sab))',
                          left: 'max(0.5rem, var(--sal))',
                        }
                  }
                >
                  {snapshot.pendingVipChest && (
                    <button
                      type="button"
                      onClick={handleClaimVipChest}
                      className="pointer-events-auto flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#fde047] bg-gradient-to-r from-[#b45309] via-[#d97706] to-[#b45309] px-2 py-1 text-white shadow-md transition-transform hover:scale-102"
                    >
                      <Gift className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                      <div className="text-left leading-tight">
                        <div className="text-[10px] font-extrabold text-[#fffbeb]">
                          {lang === 'en' ? 'Open VIP Chest!' : '¡Abrir Cofre VIP!'}
                        </div>
                        <div className="font-mono-tabular text-[9px] font-bold text-[#fef08a]">
                          +${snapshot.pendingVipChest.money.toFixed(0)} · +
                          {snapshot.pendingVipChest.xp} XP · +
                          {snapshot.pendingVipChest.reputationBoost.toFixed(2)}★
                        </div>
                      </div>
                    </button>
                  )}

                  {vip && vipCardMode === 'expanded' && (
                    <div className="pointer-events-auto w-[192px] max-w-[78vw] overflow-hidden rounded-lg border border-[#f59e0b] bg-[#fffcf2]/96 p-1.5 text-[#361c10] shadow-[0_6px_16px_rgba(62,28,12,0.24)]">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex min-w-0 items-center gap-1">
                          <ArtisanStarIcon filled className="h-3 w-3 shrink-0 text-[#d97706]" />
                          <span className="truncate text-[10px] font-extrabold text-[#78350f]">
                            {lang === 'en' ? vip.criticNameEn : vip.criticNameEs}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <span className="font-mono-tabular rounded bg-[#fef3c7] px-1 py-[1px] text-[9px] font-extrabold text-[#b45309]">
                            {Math.ceil(vip.remainingSeconds)}s
                          </span>
                          <button
                            type="button"
                            onClick={() => setVipCardMode('minimized')}
                            className="flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-[#fef3c7]/80 text-[#78350f] transition-colors hover:bg-[#fde68a]"
                            title={lang === 'en' ? 'Minimize VIP card' : 'Minimizar tarjeta VIP'}
                            aria-label={lang === 'en' ? 'Minimize VIP card' : 'Minimizar tarjeta VIP'}
                          >
                            <Minus strokeWidth={2.5} className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setVipCardMode('dismissed')}
                            className="flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-[#fee2e2]/80 text-[#991b1b] transition-colors hover:bg-[#fecaca]"
                            title={lang === 'en' ? 'Close VIP card' : 'Cerrar tarjeta VIP'}
                            aria-label={lang === 'en' ? 'Close VIP card' : 'Cerrar tarjeta VIP'}
                          >
                            <X strokeWidth={2.5} className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-0.5">
                        {vip.items.map((it) => {
                          const pid = it.productId as ProductId;
                          const stock = snapshot.products[pid]?.stock ?? 0;
                          const ok = stock >= it.required;
                          const label = getProductText(pid, lang).shortName;
                          return (
                            <span
                              key={pid}
                              className={`font-mono-tabular rounded px-1 py-[1px] text-[9px] font-extrabold ${
                                ok ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-[#fee2e2] text-[#b91c1c]'
                              }`}
                            >
                              {label}: {stock}/{it.required}
                            </span>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={!vipCanServe}
                        onClick={handleFulfillVipCritic}
                        className="mt-1 flex min-h-[26px] w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs hover:from-[#fbbf24] hover:to-[#e0850f] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Gift className="h-3 w-3 shrink-0" />
                        <span>
                          {vipCanServe
                            ? lang === 'en'
                              ? `Serve VIP (+$${vip.rewardMoney})`
                              : `Entregar VIP (+$${vip.rewardMoney})`
                            : lang === 'en'
                              ? 'Bake combo items'
                              : 'Hornea el combo VIP'}
                        </span>
                      </button>
                      <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[#f3d9a4]">
                        <div
                          className="h-full bg-gradient-to-r from-[#ea580c] to-[#f59e0b] transition-[width] duration-150"
                          style={{ width: `${vipPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {vip && vipCardMode === 'minimized' && (
                    <button
                      type="button"
                      onClick={() => setVipCardMode('expanded')}
                      className={`pointer-events-auto flex min-h-[24px] cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[9.5px] font-extrabold shadow-sm transition-transform hover:scale-102 ${
                        vipCanServe
                          ? 'border-[#10b981] bg-[#ecfdf5]/95 text-[#065f46]'
                          : 'border-[#f59e0b] bg-[#fffbeb]/95 text-[#92400e]'
                      }`}
                      title={lang === 'en' ? 'Open VIP order' : 'Ver pedido VIP'}
                    >
                      <ArtisanStarIcon
                        filled
                        className={`h-3 w-3 shrink-0 ${
                          vipCanServe ? 'text-[#059669]' : 'text-[#d97706]'
                        }`}
                      />
                      <span className="font-mono-tabular">
                        {vipCanServe
                          ? `VIP ✓ · +$${vip.rewardMoney}`
                          : `VIP · ${Math.ceil(vip.remainingSeconds)}s`}
                      </span>
                      <ChevronUp strokeWidth={2.5} className="h-3 w-3 shrink-0" />
                    </button>
                  )}
                </div>
              );
            })()}

          {/* Botones discretos manuales (cobro en caja sin Cajero / servicio en mesa sin Mesero) cuando el panel está oculto */}
          {phase === 'playing' &&
            !hasModalOpen &&
            !editMode &&
            !placementDraft &&
            dockCollapsed &&
            ((!snapshot.hasCashierStaff && snapshot.waitingCounterCount > 0) ||
              (!snapshot.hasServerStaff && snapshot.waitingTableServiceCount > 0)) && (
              <div
                className="pointer-events-auto fixed z-20 flex flex-col items-end gap-1.5"
                style={
                  hudScale !== 1
                    ? {
                        bottom: `calc(${Math.round(48 * hudScale)}px + var(--sab))`,
                        right: 'max(0.5rem, var(--sar))',
                        transform: `scale(${hudScale})`,
                        transformOrigin: 'bottom right',
                      }
                    : {
                        bottom: 'calc(48px + var(--sab))',
                        right: 'max(0.5rem, var(--sar))',
                      }
                }
              >
                {!snapshot.hasServerStaff && snapshot.waitingTableServiceCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleServeTableCustomer()}
                    className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#fef08a]/85 bg-gradient-to-b from-[#1fc4b0] to-[#0f766e] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-[0_4px_12px_rgba(13,148,136,0.32)] transition-transform hover:scale-102 active:scale-95 sm:min-h-[30px]"
                  >
                    <Coffee strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                    <span>
                      {lang === 'en'
                        ? `Serve table (${snapshot.waitingTableServiceCount})`
                        : `Servir mesa (${snapshot.waitingTableServiceCount})`}
                    </span>
                  </button>
                )}
                {!snapshot.hasCashierStaff && snapshot.waitingCounterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleServeCounterCustomer()}
                    className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#fde047]/85 bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-[0_4px_12px_rgba(4,120,87,0.32)] transition-transform hover:scale-102 active:scale-95 sm:min-h-[30px]"
                  >
                    <CashierBellIcon strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                    <span>
                      {lang === 'en'
                        ? `Serve counter (${snapshot.waitingCounterCount})`
                        : `Cobrar en caja (${snapshot.waitingCounterCount})`}
                    </span>
                  </button>
                )}
              </div>
            )}

          {phase === 'playing' &&
            !hasModalOpen &&
            ((snapshot.activeThief && snapshot.activeThief.state === 'stealing') ||
              Boolean(snapshot.perfectBakeOpportunity) ||
              snapshot.hygieneState.inspectionStatus !== 'none' ||
              snapshot.activeBatches.some((b) => b.elapsed >= b.duration) ||
              Boolean(adFeedbackMsg) ||
              (Boolean(importantToast) && dockCollapsed && !editMode && !firstPersonMode)) && (
              <div
                className="pointer-events-none fixed left-1/2 z-20 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-col items-center gap-1.5 px-2"
                style={
                  hudScale !== 1
                    ? {
                        top: `calc(${Math.round(68 * hudScale)}px + var(--sat))`,
                        transform: `translateX(-50%) scale(${hudScale})`,
                        transformOrigin: 'top center',
                      }
                    : {
                        top: 'calc(68px + var(--sat))',
                      }
                }
              >
                {adFeedbackMsg && (
                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#f4ba54]/85 bg-[#361709]/96 px-3 py-1 text-[11px] font-bold text-[#fff8ec] shadow-md">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-[#fde047]" />
                    <span>{adFeedbackMsg}</span>
                  </div>
                )}
                {snapshot.activeThief && snapshot.activeThief.state === 'stealing' && (() => {
                  const thiefPct = Math.max(
                    0,
                    Math.min(
                      100,
                      (snapshot.activeThief.remainingTime /
                        Math.max(1, snapshot.activeThief.duration)) *
                        100,
                    ),
                  );
                  const isCritical = snapshot.activeThief.remainingTime <= 8;
                  return (
                    <button
                      type="button"
                      onClick={handleCatchThief}
                      className={`pointer-events-auto relative flex min-h-[38px] cursor-pointer items-center gap-2 overflow-hidden rounded-xl border-2 px-3 py-1.5 text-white shadow-[0_8px_22px_rgba(153,27,27,0.45)] transition-transform hover:scale-102 active:scale-95 ${
                        isCritical
                          ? 'border-[#fef08a] bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#7f1d1d] animate-bounce'
                          : 'border-[#fde047]/90 bg-gradient-to-r from-[#991b1b] via-[#dc2626] to-[#991b1b]'
                      }`}
                      title={lang === 'en' ? 'Tap to stop the intruder!' : '¡Toca para atrapar al ladrón!'}
                      role="alert"
                    >
                      <ShieldAlert className="h-4 w-4 shrink-0 text-[#fef08a]" />
                      <div className="text-left leading-tight">
                        <div className="text-[11px] font-black tracking-tight text-[#fef9c3]">
                          {lang === 'en'
                            ? 'Intruder alert! Tap to stop'
                            : '¡Alerta de robo! Toca para atraparlo'}
                        </div>
                        <div className="font-mono-tabular text-[9.5px] font-bold text-white/95">
                          {lang === 'en' ? 'Margin left:' : 'Margen restante:'}{' '}
                          {Math.ceil(snapshot.activeThief.remainingTime)}s
                        </div>
                      </div>
                      <span className="ml-0.5 rounded-md bg-[#fef08a] px-1.5 py-0.5 text-[9.5px] font-black uppercase text-[#7f1d1d]">
                        {lang === 'en' ? 'Catch' : 'Atrapar'}
                      </span>
                      <div
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-[3px] bg-[#fef08a] transition-[width] duration-150"
                        style={{ width: `${thiefPct}%` }}
                      />
                    </button>
                  );
                })()}

                {snapshot.perfectBakeOpportunity && (
                  <button
                    type="button"
                    onClick={handleClaimPerfectBake}
                    className="pointer-events-auto relative flex min-h-[34px] cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl border-2 border-[#fde047] bg-gradient-to-r from-[#c2410c] via-[#ea580c] to-[#d97706] px-3 py-1 text-white shadow-md transition-transform hover:scale-102 active:scale-95"
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                    <div className="text-left leading-tight">
                      <div className="text-[10.5px] font-extrabold text-[#fffbeb]">
                        {lang === 'en' ? 'Perfect Bake ×3! Tap to claim' : '¡Horneo perfecto ×3! Toca para cobrar'}
                      </div>
                      <div className="font-mono-tabular text-[9.5px] font-bold text-[#fef08a]">
                        {snapshot.perfectBakeOpportunity.remainingSeconds.toFixed(1)}s · ×3 $ · +XP
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 h-[3px] bg-[#fef08a] transition-[width] duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            (snapshot.perfectBakeOpportunity.remainingSeconds /
                              Math.max(0.1, snapshot.perfectBakeOpportunity.totalSeconds)) *
                              100,
                          ),
                        )}%`,
                      }}
                    />
                  </button>
                )}

                {snapshot.hygieneState.inspectionStatus === 'warning' && (
                  <button
                    type="button"
                    onClick={() => handleCleanBakery()}
                    className="pointer-events-auto relative flex min-h-[36px] cursor-pointer items-center gap-2 overflow-hidden rounded-xl border-2 border-[#fde047] bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#0f766e] px-3 py-1 text-white shadow-md transition-transform hover:scale-102 active:scale-95"
                    role="alert"
                  >
                    <Droplets className="h-4 w-4 shrink-0 text-[#99f6e4]" />
                    <div className="text-left leading-tight">
                      <div className="text-[10.5px] font-black text-[#f0fdfa]">
                        {lang === 'en'
                          ? `Health Inspection in ${snapshot.hygieneState.inspectionRemainingSec}s`
                          : `Inspección sanitaria en ${snapshot.hygieneState.inspectionRemainingSec}s`}
                      </div>
                      <div className="font-mono-tabular text-[9px] font-bold text-[#ccfbf1]">
                        {snapshot.hygieneState.effectiveCleanliness >= 78 &&
                        snapshot.hygieneState.dirtyTablesCount <= 1
                          ? lang === 'en'
                            ? 'Salon clean — ready to pass!'
                            : 'Salón limpio · ¡Listo para aprobar!'
                          : lang === 'en'
                            ? `Clean floor & tables (fine $${snapshot.hygieneState.inspectionFine})`
                            : `Limpia piso y mesas (multa $${snapshot.hygieneState.inspectionFine})`}
                      </div>
                    </div>
                    {snapshot.hygieneState.effectiveCleanliness < 98 && (
                      <span className="rounded-md bg-[#fef08a] px-1.5 py-0.5 text-[9.5px] font-black uppercase text-[#134e4a]">
                        {lang === 'en' ? 'Clean' : 'Limpiar'}
                      </span>
                    )}
                  </button>
                )}

                {snapshot.hygieneState.inspectionStatus === 'passed' && (
                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#34d399]/75 bg-[#065f46]/95 px-3 py-1 text-[10.5px] font-extrabold text-[#ecfdf5] shadow-md">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#6ee7b7]" />
                    <span>
                      {lang === 'en'
                        ? 'Health inspection passed! Reputation protected.'
                        : '¡Inspección sanitaria aprobada! Reputación protegida.'}
                    </span>
                  </div>
                )}

                {snapshot.hygieneState.inspectionStatus === 'failed' && (
                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#f87171]/80 bg-[#7f1d1d]/95 px-3 py-1 text-[10.5px] font-extrabold text-[#fef2f2] shadow-md">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#fca5a5]" />
                    <span>
                      {lang === 'en'
                        ? `Inspection fine (-$${snapshot.hygieneState.inspectionFine}) — Keep tables clean.`
                        : `Multa sanitaria (-$${snapshot.hygieneState.inspectionFine}) — Cuida limpieza y mesas.`}
                    </span>
                  </div>
                )}

                {(() => {
                  const readyBatch = snapshot.activeBatches.find((b) => b.elapsed >= b.duration);
                  if (!readyBatch || snapshot.perfectBakeOpportunity) return null;
                  const stg = getOvenBatchStage(readyBatch);
                  const bName = getProductText(readyBatch.productId, lang).shortName;
                  return (
                    <button
                      type="button"
                      onClick={() => handlePullOvenBatch(readyBatch.id)}
                      className={`pointer-events-auto flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-[10.5px] font-black text-white shadow-md transition-transform hover:scale-102 active:scale-95 ${
                        stg === 'overbaking'
                          ? 'animate-pulse border-[#fef08a] bg-gradient-to-r from-[#b91c1c] to-[#ef4444]'
                          : 'border-[#fde047] bg-gradient-to-r from-[#b45309] to-[#f59e0b]'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0 text-[#fef08a]" />
                      <span>
                        {stg === 'overbaking'
                          ? lang === 'en'
                            ? `${bName} overbaking! Tap to pull`
                            : `¡${bName} pasándose! Toca para sacar`
                          : lang === 'en'
                            ? `${bName} Golden Point! Pull tray`
                            : `¡${bName} en Punto Dorado! Sacar charola`}
                      </span>
                    </button>
                  );
                })()}

                {importantToast && dockCollapsed && !editMode && !firstPersonMode && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="max-w-[92vw] truncate rounded-lg border border-[#e4a656]/80 bg-[#2b150c]/95 px-3 py-1 text-[11.5px] font-bold text-[#fffbeb] shadow-md sm:max-w-[440px]"
                  >
                    {importantToast}
                  </div>
                )}
              </div>
            )}

          {phase === 'playing' &&
            !offlineReport &&
            !changelogOpen &&
            !activeEndOfDaySummary && (
            <GuideAvatar
              isOpen={guideOpen}
              step={guideStep}
              onStepChange={setGuideStep}
              onMinimize={() => {
                saveService.saveTutorialSeen(getAccountProfileId(userRef.current), true);
                setGuideOpen(false);
              }}
              onOpen={() => {
                setGuideStep(0);
                setGuideOpen(true);
              }}
              onOpenDockTab={(tab) => {
                setDockCollapsed(false);
                setActiveTab(tab);
              }}
              onOpenMissions={() => {
                setShopOpen(false);
                setStatsOpen(false);
                setMissionsOpen(true);
              }}
            />
          )}

          {phase === 'playing' &&
            !cleanView &&
            !hasModalOpen &&
            !guideOpen &&
            !editMode &&
            !firstPersonMode &&
            !placementDraft &&
            (guided60Celebrate || (guidedFirst60Eligible && guidedCurrentStep !== null)) && (
              <GuidedFirst60Overlay
                currentStep={guidedCurrentStep}
                completedCount={guidedCompletedCount}
                remainingSeconds={Math.max(0, GUIDED60_WINDOW_SECONDS - guided60ElapsedSec)}
                totalWindowSeconds={GUIDED60_WINDOW_SECONDS}
                completedBanner={guided60Celebrate}
                batchReadyToPull={guidedBatchReadyToPull}
                bakeryIsOpen={snapshot.isOpen}
                onActionStep={handleActionGuided60Step}
                onDismiss={handleDismissGuided60}
              />
            )}

          {phase === 'playing' &&
            dockCollapsed &&
            !editMode &&
            !placementDraft &&
            !shopOpen &&
            !designOpen &&
            !missionsOpen &&
            !statsOpen &&
            !worldMapOpen &&
            !dailyStreakOpen &&
            !rewardsOpen &&
            !renameOpen &&
            !offlineReport &&
            !isAdActive &&
            !activeLoader &&
            !travelSummary &&
            !arrivalTravel &&
            duelStage === 'none' && (
              <SessionMissionsPanel
                missions={snapshot.sessionMissions}
                achievements={snapshot.achievements}
                adBusy={isAdActive}
                onClaim={handleClaimSessionMission}
                onClaimAchievement={handleClaimAchievement}
              />
            )}

          {phase === 'playing' &&
            dockCollapsed &&
            !firstPersonMode &&
            !hasModalOpen &&
            !editMode &&
            !placementDraft &&
            !offlineReport &&
            !isAdActive &&
            !activeLoader &&
            !travelSummary &&
            !arrivalTravel &&
            duelStage === 'none' && (
              <ShiftMiniGoalsBar
                goals={snapshot.shiftMiniGoals}
                expressCount={snapshot.expressCustomerCount}
                dineInCount={snapshot.dineInCustomerCount}
                hasSalonTables={snapshot.level >= 2}
                hudScale={hudScale}
              />
            )}

          {/* Caja de Pedido "Para Llevar" (combos de 2 a 3 panes con bono antes de agotarse el tiempo; z-10 y oculta al abrir modales) */}
          {phase === 'playing' &&
            !hasModalOpen &&
            !editMode &&
            !placementDraft &&
            snapshot.activeTakeawayOrder && (() => {
              const order = snapshot.activeTakeawayOrder;
              const tb = text.takeawayBox;
              const pct = Math.max(
                0,
                Math.min(100, Math.round((order.remaining / Math.max(1, order.duration)) * 100)),
              );
              const allReady = order.items.every(
                (it) => (snapshot.products[it.productId]?.stock ?? 0) >= it.required,
              );
              const isUrgent = order.remaining <= 10;

              return (
                <div
                  className="pointer-events-auto fixed z-10 w-[152px] rounded-lg border border-[#c87d2e]/80 bg-[#36180b]/95 p-1.5 text-[#fff9ef] shadow-md sm:w-[168px]"
                  style={
                    hudScale !== 1
                      ? {
                          top: `calc(${Math.round(70 * hudScale)}px + var(--sat))`,
                          left: 'max(0.5rem, var(--sal))',
                          transform: `scale(${hudScale})`,
                          transformOrigin: 'top left',
                        }
                      : {
                          top: 'calc(70px + var(--sat))',
                          left: 'max(0.5rem, var(--sal))',
                        }
                  }
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-[#f59e0b]/25 text-[#ffd24c]">
                        <Package className="h-2.5 w-2.5" />
                      </span>
                      <div className="flex flex-col min-w-0 leading-none">
                        <span className="truncate text-[9px] font-extrabold tracking-wide text-[#ffe0a3]">
                          {tb.title}
                        </span>
                        {!snapshot.isOpen && (
                          <span className="text-[7px] font-bold text-[#fca5a5]">
                            {lang === 'en' ? 'Closing order' : 'En curso (cierre)'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <span className="font-mono-tabular rounded bg-[#16be7e]/25 px-1 py-0.2 text-[8px] font-extrabold text-[#6ee7b7]">
                        +${order.rewardMoney}
                      </span>
                      <span
                        className={`font-mono-tabular rounded px-1 py-0.2 text-[8px] font-extrabold ${
                          isUrgent
                            ? 'bg-[#ef4444]/30 text-[#fca5a5]'
                            : 'bg-black/30 text-[#f5d096]'
                        }`}
                      >
                        {Math.ceil(order.remaining)}s
                      </span>
                    </div>
                  </div>

                  {/* Barra de tiempo restante */}
                  <div className="mt-0.5 h-[3px] w-full overflow-hidden rounded-full bg-black/35">
                    <div
                      className={`h-full rounded-full transition-all ${
                        allReady
                          ? 'bg-[#16be7e]'
                          : isUrgent
                            ? 'bg-[#ef4444]'
                            : 'bg-[#f59e0b]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Lista de 2-3 panes solicitados */}
                  <div className="mt-0.5 flex flex-wrap items-center gap-0.5">
                    {order.items.map((it) => {
                      const have = snapshot.products[it.productId]?.stock ?? 0;
                      const itemReady = have >= it.required;
                      const prodText = getProductText(it.productId, lang);
                      return (
                        <button
                          key={it.productId}
                          type="button"
                          onClick={() => {
                            if (!itemReady) {
                              handleStartBake(it.productId);
                            }
                          }}
                          title={itemReady ? prodText.name : `${prodText.name} · ${tb.bakeHint}`}
                          className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-0.5 rounded border px-1 py-0.25 text-[8px] font-bold transition-colors ${
                            itemReady
                              ? 'border-[#16be7e]/60 bg-[#064e3b]/65 text-[#a7f3d0]'
                              : 'border-[#f4ba54]/40 bg-[#4e2410]/85 text-[#fde68a] hover:border-[#ffd24c]'
                          }`}
                        >
                          <span className="truncate">{prodText.shortName}</span>
                          <span className="font-mono-tabular shrink-0 text-[8px] font-extrabold">
                            {Math.min(have, it.required)}/{it.required}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Paso extra rápido opcional de Toque Especial (glaseado/bebida) */}
                  {order.specialTouch && (
                    <div className="mt-0.5">
                      {order.specialTouch.completed ? (
                        <div className="flex items-center justify-between rounded border border-[#10b981]/50 bg-[#064e3b]/65 px-1.5 py-0.5 text-[7.5px] font-extrabold text-[#a7f3d0]">
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <Sparkles className="h-2.5 w-2.5 shrink-0" />
                            <span>{tb.touchDone}</span>
                          </span>
                          <span className="font-mono-tabular shrink-0 text-[#fde68a]">
                            +${order.specialTouch.bonusMoney}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyTakeawaySpecialTouch}
                          className="flex w-full cursor-pointer items-center justify-between gap-1 rounded border border-[#fde047]/70 bg-gradient-to-r from-[#d97706] to-[#b45309] px-1.5 py-0.5 text-[7.5px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#f59e0b] hover:to-[#d97706]"
                        >
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#fef08a]" />
                            <span className="truncate">
                              {tb.touchKinds[order.specialTouch.kind]}
                            </span>
                          </span>
                          <span className="font-mono-tabular shrink-0 rounded bg-black/25 px-1 text-[#fef08a]">
                            +${order.specialTouch.bonusMoney}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Botón de entrega con bono o aviso de horneado rápido */}
                  <div className="mt-0.5 flex items-center justify-between gap-1">
                    <span className="min-w-0 truncate text-[7.5px] font-semibold text-[#e5c193]">
                      {allReady ? tb.readyHint : tb.bakeHint}
                    </span>
                    <button
                      type="button"
                      disabled={!allReady}
                      onClick={handleFulfillTakeawayOrder}
                      className={`shrink-0 rounded px-1.5 py-0.25 text-[8px] font-extrabold shadow-2xs transition-colors ${
                        allReady
                          ? 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ed08c] hover:to-[#058c65]'
                          : 'cursor-not-allowed bg-white/10 text-white/45'
                      }`}
                    >
                      {tb.packBtn}
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* Columna derecha compacta sin solapamientos (Catering, Hora Pico, Reseña VIP y Cobro manual si el panel está abierto) */}
          {phase === 'playing' && !hasModalOpen && (
            <div
              className="pointer-events-none fixed z-20 flex flex-col items-end gap-1.5"
              style={
                hudScale !== 1
                  ? {
                      top: `calc(${Math.round(
                        (dockCollapsed && snapshot.sessionMissions?.length > 0 ? 94 : 70) *
                          hudScale,
                      )}px + var(--sat))`,
                      right: 'max(0.5rem, var(--sar))',
                      transform: `scale(${hudScale})`,
                      transformOrigin: 'top right',
                    }
                  : {
                      top: `calc(${
                        dockCollapsed && snapshot.sessionMissions?.length > 0 ? 94 : 70
                      }px + var(--sat))`,
                      right: 'max(0.5rem, var(--sar))',
                    }
              }
            >
              {/* Gancho modular discreto: Impulso 2× de hornos y clientes al colapsar el panel */}
              {!editMode && !placementDraft && !firstPersonMode && dockCollapsed && (
                <button
                  type="button"
                  onClick={() => handleOpenAd('rush_speed_boost')}
                  disabled={isAdActive}
                  className="pointer-events-auto flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[#fde047]/85 bg-gradient-to-b from-[#ea580c] to-[#b45309] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm transition-transform hover:scale-102 active:scale-95 disabled:opacity-60 sm:min-h-[28px]"
                  title={
                    lang === 'en'
                      ? 'Optional rewarded ad: 2× Oven Speed & Customer Rush (90s)'
                      : 'Anuncio opcional: Hornos 2× y oleada de clientes (90s)'
                  }
                >
                  <Zap strokeWidth={2.2} className="h-3 w-3 shrink-0 text-[#fef08a]" />
                  <span>
                    {snapshot.activeBoosts.turboOven > 0 && snapshot.rushHourRemaining > 0
                      ? `${lang === 'en' ? '2× Rush' : 'Impulso ×2'} · ${Math.ceil(snapshot.activeBoosts.turboOven)}s`
                      : lang === 'en'
                        ? '2× Rush (Ad)'
                        : 'Impulso ×2'}
                  </span>
                </button>
              )}
              {!editMode &&
                !placementDraft &&
                !dockCollapsed &&
                !snapshot.hasServerStaff &&
                snapshot.waitingTableServiceCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleServeTableCustomer()}
                    className="pointer-events-auto flex min-h-[26px] cursor-pointer items-center gap-1 rounded-lg border border-[#fef08a]/80 bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm transition-transform hover:scale-102 active:scale-95"
                  >
                    <Coffee strokeWidth={2} className="h-3 w-3 shrink-0 text-[#fef08a]" />
                    <span>
                      {lang === 'en'
                        ? `Serve table (${snapshot.waitingTableServiceCount})`
                        : `Servir mesa (${snapshot.waitingTableServiceCount})`}
                    </span>
                  </button>
                )}

              {!editMode &&
                !placementDraft &&
                !dockCollapsed &&
                !snapshot.hasCashierStaff &&
                snapshot.waitingCounterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleServeCounterCustomer()}
                    className="pointer-events-auto flex min-h-[26px] cursor-pointer items-center gap-1 rounded-lg border border-[#fde047]/80 bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm transition-transform hover:scale-102 active:scale-95"
                  >
                    <CashierBellIcon strokeWidth={2} className="h-3 w-3 shrink-0 text-[#fef08a]" />
                    <span>
                      {lang === 'en'
                        ? `Serve counter (${snapshot.waitingCounterCount})`
                        : `Cobrar en caja (${snapshot.waitingCounterCount})`}
                    </span>
                  </button>
                )}

              {!editMode &&
                !placementDraft &&
                snapshot.cateringOrder && (() => {
                  const catering = snapshot.cateringOrder;
                  const allReady = catering.items.every(
                    (it) => (snapshot.products[it.productId]?.stock ?? 0) >= it.count,
                  );
                  const isUrgent = catering.timeRemaining <= 20;

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        closeAllOverlays();
                        setCateringModalOpen(true);
                      }}
                      className={`pointer-events-auto flex cursor-pointer items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[9.5px] font-bold text-white shadow-sm transition-transform hover:scale-102 ${
                        allReady
                          ? 'border-[#10b981] bg-gradient-to-r from-[#059669] to-[#047857]'
                          : isUrgent
                            ? 'border-[#ef4444] bg-gradient-to-r from-[#dc2626] to-[#b91c1c] animate-pulse'
                            : 'border-[#f59e0b] bg-gradient-to-r from-[#b45309] to-[#78350f]'
                      }`}
                      title="Ver Encargo Especial de la Ciudad"
                    >
                      <Truck className="h-2.5 w-2.5 text-[#fef08a]" />
                      <span>Encargo ({Math.ceil(catering.timeRemaining)}s)</span>
                      <span className="font-mono-tabular rounded bg-black/30 px-1 py-0.2 text-[8.5px] font-extrabold text-[#fef9c3]">
                        +${catering.rewardMoney}
                      </span>
                    </button>
                  );
                })()}

              {(() => {
                const hh = snapshot.happyHourCombo;
                const showBanner = hh.active || hh.comboCount >= 2;
                const flashOrder = hh.flashOrder;
                if (!showBanner && !flashOrder) return null;
                const timerRatio =
                  hh.comboCount > 0 && hh.comboMaxTimer > 0
                    ? Math.max(0, Math.min(100, Math.round((hh.comboTimer / hh.comboMaxTimer) * 100)))
                    : hh.durationSeconds > 0
                      ? Math.max(0, Math.min(100, Math.round((hh.remainingSeconds / hh.durationSeconds) * 100)))
                      : 0;

                return (
                  <div className="flex max-w-[228px] flex-col gap-1">
                    {showBanner && (
                      <div
                        aria-live="polite"
                        className="bakery-duel-modal-in overflow-hidden rounded-lg border border-[#fde047]/80 bg-gradient-to-r from-[#9a3412] via-[#c2410c] to-[#b45309] px-2 py-1 text-white shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1">
                            <Zap className="h-3 w-3 shrink-0 fill-[#fef08a] text-[#fef08a]" />
                            <span className="truncate text-[9.5px] font-extrabold tracking-wide text-[#fef9c3]">
                              {hh.active
                                ? lang === 'en'
                                  ? `Happy Hour · ${hh.remainingSeconds}s`
                                  : `Hora Feliz · ${hh.remainingSeconds}s`
                                : lang === 'en'
                                  ? `Flash Combo ×${hh.comboCount}`
                                  : `Combo ×${hh.comboCount}`}
                            </span>
                          </span>
                          <span className="font-mono-tabular shrink-0 rounded bg-black/25 px-1.5 py-0.2 text-[9px] font-black text-[#fef08a]">
                            {hh.tipMultiplier > 1
                              ? `×${hh.tipMultiplier.toFixed(2)} XP/$`
                              : hh.comboCount > 0
                                ? `${hh.comboCount} 🔥`
                                : '+25%'}
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-black/25">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#fef08a] to-[#fbbf24] transition-all duration-300"
                            style={{ width: `${timerRatio}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {flashOrder && (() => {
                      const prodStock = snapshot.products[flashOrder.productId]?.stock ?? 0;
                      const isReady = prodStock >= flashOrder.required;
                      const prodName = getProductText(flashOrder.productId, lang).shortName;
                      const previewMoney =
                        Math.round(flashOrder.rewardMoney * hh.tipMultiplier * 100) / 100;
                      const previewXp = Math.max(
                        2,
                        Math.round(flashOrder.rewardXp * hh.xpMultiplier),
                      );
                      const timeLeft = Math.max(1, Math.ceil(flashOrder.remainingSeconds));
                      return (
                        <div className="pointer-events-auto flex items-center justify-between gap-1.5 rounded-lg border border-[#f59e0b]/85 bg-[#fffcf5]/96 px-2 py-1 text-[#361c10] shadow-md">
                          <div className="min-w-0 flex-1 leading-tight">
                            <div className="flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wide text-[#b45309]">
                              <Flame className="h-2.5 w-2.5 shrink-0 text-[#ea580c]" />
                              <span className="truncate">
                                {lang === 'en' ? 'Flash Order' : 'Relámpago'} · {timeLeft}s
                              </span>
                            </div>
                            <div className="truncate text-[10px] font-bold text-[#361c10]">
                              {flashOrder.required}× {prodName}{' '}
                              <span className="font-mono-tabular text-[9px] font-extrabold text-[#047857]">
                                +${previewMoney.toFixed(2)} · +{previewXp}XP
                              </span>
                            </div>
                          </div>
                          {isReady ? (
                            <button
                              type="button"
                              onClick={handleFulfillFlashOrder}
                              className="min-h-[28px] shrink-0 cursor-pointer rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[9.5px] font-extrabold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                            >
                              {lang === 'en' ? 'Serve' : 'Entregar'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartBake(flashOrder.productId)}
                              className="min-h-[28px] shrink-0 cursor-pointer rounded-md border border-[#d97706]/60 bg-[#fef3c7] px-2 py-1 text-[9.5px] font-extrabold text-[#92400e] transition-colors hover:bg-[#fde68a]"
                            >
                              {lang === 'en' ? 'Bake' : 'Hornear'}
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {snapshot.wasteSummary.highestRiskPct >= 75 &&
                snapshot.wasteSummary.highestRiskProductId && (() => {
                  const riskProd = getProductText(
                    snapshot.wasteSummary.highestRiskProductId,
                    lang,
                  ).shortName;
                  return (
                    <div
                      aria-live="polite"
                      className="flex max-w-[224px] items-center gap-1.5 rounded-lg border border-[#d97706]/70 bg-[#fffbeb]/95 px-2 py-1 text-[9.5px] font-bold text-[#78350f] shadow-sm"
                    >
                      <Clock className="h-3 w-3 shrink-0 text-[#d97706]" />
                      <span className="truncate">
                        {lang === 'en'
                          ? `Stale risk: ${riskProd} · Bake less`
                          : `Merma pronto: ${riskProd} · Mide tandas`}
                      </span>
                    </div>
                  );
                })()}

              {vipReviewVisible &&
                activeVipReview &&
                !rushHourCueVisible && (() => {
                  const isCritic = activeVipReview.tier === 'critic';
                  const reviewerName =
                    lang === 'en' ? activeVipReview.reviewerNameEn : activeVipReview.reviewerNameEs;
                  const breadName = getProductText(activeVipReview.productId, lang).shortName;
                  const quotePool = text.vipReview.quotes;
                  const quoteTpl = quotePool[activeVipReview.reviewVariant % quotePool.length];
                  const quoteText = quoteTpl.replace('{bread}', breadName);

                  return (
                    <div
                      aria-live="polite"
                      className="bakery-duel-modal-in flex max-w-[218px] items-center gap-1 rounded-lg border border-[#f59e0b]/75 bg-[#fffcf5]/95 px-1.5 py-0.5 text-[#361c10] shadow-sm sm:max-w-[240px]"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-white shadow-2xs ${
                          isCritic
                            ? 'bg-gradient-to-b from-[#be123c] to-[#881337]'
                            : 'bg-gradient-to-b from-[#f59e0b] to-[#d97706]'
                        }`}
                      >
                        {isCritic ? (
                          <ChefHat className="h-2.5 w-2.5 text-[#fef08a]" />
                        ) : (
                          <ArtisanStarIcon filled className="h-2.5 w-2.5 text-[#fffbeb]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[9.5px] font-extrabold text-[#4a1e07]">
                            {reviewerName} ·{' '}
                            <span className={isCritic ? 'text-[#be123c]' : 'text-[#b45309]'}>
                              {isCritic ? text.vipReview.criticRole : text.vipReview.vipRole}
                            </span>
                          </span>
                          <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1 py-0.2 text-[8.5px] font-extrabold text-[#92400e]">
                            +${activeVipReview.tipAmount} · +{activeVipReview.reputationGain}%
                          </span>
                        </div>
                        <p className="mt-0.25 truncate text-[8.5px] font-semibold text-[#6b391a]">
                          {quoteText}
                        </p>
                      </div>
                    </div>
                  );
                })()}

              {customerReviewVisible &&
                activeCustomerReview &&
                !vipReviewVisible &&
                !rushHourCueVisible && (() => {
                  const reviewerName =
                    lang === 'en'
                      ? activeCustomerReview.customerNameEn
                      : activeCustomerReview.customerNameEs;
                  const breadName = getProductText(activeCustomerReview.productId, lang).shortName;
                  const quoteText = text.customerReview.reasons[
                    activeCustomerReview.reason
                  ].replace('{bread}', breadName);
                  const isPositive =
                    activeCustomerReview.sentiment === 'great' ||
                    activeCustomerReview.sentiment === 'good';
                  const deltaSign = activeCustomerReview.ratingDelta >= 0 ? '+' : '';

                  return (
                    <div
                      aria-live="polite"
                      className={`pointer-events-auto flex max-w-[228px] items-start gap-1 rounded-lg border px-1.5 py-1 shadow-sm sm:max-w-[250px] ${
                        isPositive
                          ? 'border-[#10b981]/65 bg-[#fffcf5]/95 text-[#361c10]'
                          : 'border-[#ef4444]/65 bg-[#fff5f5]/95 text-[#7f1d1d]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-white ${
                          isPositive ? 'bg-[#0d9488]' : 'bg-[#dc2626]'
                        }`}
                      >
                        <Star className="h-2.5 w-2.5 fill-current" />
                      </span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[9px] font-extrabold">
                            {reviewerName} · {text.customerReview.title}
                          </span>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <span
                              className={`font-mono-tabular rounded px-1 text-[8px] font-extrabold ${
                                isPositive
                                  ? 'bg-[#d1fae5] text-[#065f46]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {deltaSign}
                              {activeCustomerReview.ratingDelta.toFixed(2)}★
                            </span>
                            <button
                              type="button"
                              onClick={() => setCustomerReviewVisible(false)}
                              className="cursor-pointer rounded p-0.5 text-current/70 hover:bg-black/10"
                              aria-label={text.common.close}
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-0.5 text-[8.5px] font-semibold leading-snug opacity-90">
                          {quoteText}
                        </p>
                      </div>
                    </div>
                  );
                })()}
            </div>
          )}
            </>
          )}

          {offlineReport && !isAdActive && (
            <OfflineEarningsModal
              report={offlineReport}
              onClaim={handleClaimOffline}
              onDoubleWithAd={() => handleOpenAd('offline_double')}
            />
          )}

          {changelogOpen && !offlineReport && !isAdActive && (
            <WhatsNewModal
              release={LATEST_GAME_CHANGELOG}
              hudScale={hudScale}
              onClose={handleCloseChangelog}
            />
          )}

          {missionsOpen && (
            <MissionsModal
              snapshot={snapshot}
              onClose={() => setMissionsOpen(false)}
              onClaimMission={handleClaimMission}
              onClaimAchievement={handleClaimAchievement}
            />
          )}

          {statsOpen && (
            <StatsModal
              snapshot={snapshot}
              onClose={() => setStatsOpen(false)}
            />
          )}

          {/* Ventana persistente y arrastrable de Modo Edición: conserva posición, estado y pestaña al abrir tienda o comprar */}
          {phase === 'playing' && (editMode || placementDraft !== null) && (
            <EditModePanel
              snapshot={snapshot}
              hudScale={hudScale}
              editMode={editMode}
              placementDraft={placementDraft}
              placementValidation={placementValidation}
              placementView={placementView}
              position={editPanelPos}
              minimized={editPanelMinimized}
              activeTab={editPanelTab}
              onChangePosition={setEditPanelPos}
              onToggleMinimized={() => setEditPanelMinimized((m) => !m)}
              onChangeTab={setEditPanelTab}
              onUpgradeObject={handleUpgradeMovableObject}
              onStoreObject={handleStoreMovableObject}
              onStoreAllObjects={() => {
                const sim = simRef.current;
                if (sim) {
                  sim.storeAllPlacedObjectsToWarehouse();
                  persistNow();
                  setSnapshot(sim.getSnapshot());
                }
              }}
              onPlaceStoredObject={handlePlaceStoredMovableObject}
              onCycleView={handleCyclePlacementView}
              onRotatePlacement={handleRotatePlacement}
              onConfirmPlacement={handleConfirmPlacement}
              onCancelPlacement={handleCancelPlacement}
              onExitEditMode={handleExitEditMode}
              onApplyPreset={handleApplyLayoutPreset}
              onSavePreset={handleSaveLayoutPreset}
              shopOpen={shopOpen}
              onOpenShop={() => {
                if (shopOpen) {
                  setShopOpen(false);
                } else {
                  openShopOnTab('seating');
                }
              }}
            />
          )}

          {/* Popup flotante individual al tocar cualquier objeto 3D colocado (fuera de Modo Edición) */}
          {phase === 'playing' && !editMode && !placementDraft && selectedPlacedItemId && (
            <ObjectInspectorPopup
              objectId={selectedPlacedItemId}
              anchor={selectedPlacedAnchor}
              snapshot={snapshot}
              onUpgrade={handleUpgradeMovableObject}
              onMove={handleStartMoveObject}
              onStore={handleStoreMovableObject}
              onClose={() => {
                setSelectedPlacedItemId(null);
                setSelectedPlacedAnchor(null);
              }}
            />
          )}

          {/* Popup flotante individual de empleado 3D (Cajero / Panadero de Hornos) */}
          {phase === 'playing' &&
            !hasModalOpen &&
            !editMode &&
            !placementDraft &&
            selectedEmployeeId &&
            (selectedEmployeeId === 'master_baker'
              ? snapshot.hasBakerStaff
              : snapshot.hasCashierStaff) && (
              <EmployeeInspectorPopup
                employeeId={selectedEmployeeId}
                anchor={selectedEmployeeAnchor}
                snapshot={snapshot}
                onUpgradeSkill={handleUpgradePrincipalBaker}
                onSetUniform={handleSetPrincipalBakerUniform}
                onClose={() => {
                  setSelectedEmployeeId(null);
                  setSelectedEmployeeAnchor(null);
                }}
              />
            )}

          {shopOpen && (
            <GoldenShopModal
              snapshot={snapshot}
              initialTab={shopInitialTab}
              keepEditPanelVisible={editMode || placementDraft !== null}
              onClose={() => setShopOpen(false)}
              onRedeem={handleRedeemReward}
              onBuyShopItem={handleBuyShopItem}
              onReplaceWallItem={handleReplaceWallItem}
              onStartMoveItem={handleStartMoveObject}
              onStoreItem={handleStoreMovableObject}
              onPlaceStoredItem={handlePlaceStoredMovableObject}
              onUpgradeItem={handleUpgradeMovableObject}
              onSelectFloorStyle={handleSelectFloorStyle}
              onWatchAd={handleOpenAd}
            />
          )}

          {designOpen && (
            <BakeryDesignModal
              snapshot={snapshot}
              initialTab={designInitialTab}
              rankTier={playerRankedStats.rankTier}
              peakRankTier={
                loadLocalSeasonProgress(getAccountProfileId(user), playerRankedStats).peakRankTier
              }
              onBuyExpansion={handleBuyExpansion}
              onBuyPatio={handleBuyPatio}
              onBuyParking={handleBuyParking}
              onSelectWallColor={handleSelectWallColor}
              onSelectFloorStyle={handleSelectFloorStyle}
              onSelectAwningStyle={handleSelectAwningStyle}
              onSelectChefOutfit={handleSelectChefOutfit}
              onSelectFacadeSignStyle={handleSelectFacadeSignStyle}
              onSelectFacadePlanterStyle={handleSelectFacadePlanterStyle}
              onEditBakeryName={() => {
                setDesignOpen(false);
                setRenameOpen(true);
              }}
              onSaveLayoutPreset={handleSaveLayoutPreset}
              onApplyLayoutPreset={handleApplyLayoutPreset}
              onOpenMoveMode={() => {
                setDesignOpen(false);
                if (!editModeRef.current) {
                  handleToggleEditMode();
                }
              }}
              onOpenVipBoutique={() => openVipBoutique('skins')}
              onClose={() => setDesignOpen(false)}
            />
          )}

          {rewardsOpen && (
            <RewardsModal
              snapshot={snapshot}
              user={user}
              referralLedger={activeReferralLedger}
              personalReferralLink={personalReferralLink}
              shareBonusClaimed={shareBonusClaimed}
              onClaimShareBonus={handleClaimShareBonus}
              onWatchAd={handleOpenAd}
              onOpenPayPalExchange={() => openShopOnTab('vip')}
              onClose={() => setRewardsOpen(false)}
            />
          )}

          {worldMapOpen && (
            <WorldCitiesMapModal
              snapshot={snapshot}
              onTravelToCity={handleTravelToCity}
              onClose={() => setWorldMapOpen(false)}
            />
          )}

          {relocateModalOpen && snapshot.canRelocateCity && (
            <CityRelocationModal
              snapshot={snapshot}
              onConfirmRelocate={handleRelocateToCity}
              onClose={() => setRelocateModalOpen(false)}
            />
          )}

          {dailyStreakOpen && (
            <DailyStreakModal
              status={dailyStreakStatus}
              onClaim={handleClaimDailyStreak}
              onClose={() => setDailyStreakOpen(false)}
            />
          )}

          {snapshot.dailySpecialBoard && (
            <DailySpecialBoardModal
              open={dailySpecialBoardOpen}
              board={snapshot.dailySpecialBoard}
              products={snapshot.products}
              orderableProductIds={simRef.current.getOrderableProductIds()}
              onApply={handleSetDailySpecialBoard}
              onClose={() => setDailySpecialBoardOpen(false)}
            />
          )}

          {cateringModalOpen && snapshot.cateringOrder && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-3"
              style={{
                paddingTop: 'max(0.75rem, var(--sat))',
                paddingBottom: 'max(0.75rem, var(--sab))',
                paddingLeft: 'max(0.75rem, var(--sal))',
                paddingRight: 'max(0.75rem, var(--sar))',
                touchAction: 'none',
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
            >
              <div
                className="relative flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b] bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[420px]"
                style={{ touchAction: 'pan-y' }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
              >
                <div className="flex shrink-0 items-center justify-between border-b-2 border-[#dfb580]/50 bg-gradient-to-r from-[#5a2813] to-[#78350f] px-3.5 py-2 text-white">
                  <div className="flex min-w-0 items-center gap-2">
                    <Truck className="h-4 w-4 shrink-0 text-[#ffd24c]" />
                    <h3 className="text-sm leading-tight font-extrabold break-words">
                      {snapshot.cateringOrder.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCateringModalOpen(false)}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="bakery-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
                  <p className="text-xs text-[#5c3116] leading-relaxed">
                    {snapshot.cateringOrder.description}
                  </p>

                  <div className="flex items-center justify-between rounded-xl bg-[#fef3c7] px-3 py-1.5 text-xs font-bold text-[#92400e]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#b45309]" />
                      Tiempo restante:
                    </span>
                    <span className="font-mono-tabular text-sm font-extrabold text-[#78350f]">
                      {Math.ceil(snapshot.cateringOrder.timeRemaining)}s
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-extrabold text-[#361c10] mb-1.5">Productos requeridos:</div>
                    <div className="space-y-1.5">
                      {snapshot.cateringOrder.items.map((it) => {
                        const currentStock = snapshot.products[it.productId]?.stock ?? 0;
                        const ready = currentStock >= it.count;
                        const cfg = PRODUCTS_CATALOG[it.productId];
                        return (
                          <div
                            key={it.productId}
                            className="flex items-center justify-between rounded-lg border border-[#dfb580]/40 bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                          >
                            <span className="font-bold text-[#361c10]">{cfg?.name ?? it.productId}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono-tabular font-extrabold ${
                                  ready ? 'text-[#047857]' : 'text-[#dc2626]'
                                }`}
                              >
                                {currentStock}/{it.count} u
                              </span>
                              {ready ? (
                                <Check className="h-3.5 w-3.5 text-[#10b981]" />
                              ) : (
                                <span className="text-[10px] text-[#dc2626] font-semibold">Falta</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#10b981]/40 bg-[#ecfdf5] p-2.5 text-xs">
                    <div>
                      <div className="text-[10px] font-semibold text-[#065f46]">Recompensas al entregar:</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono-tabular text-sm font-extrabold text-[#047857]">
                          +${snapshot.cateringOrder.rewardMoney}
                        </span>
                        <span className="rounded bg-[#a7f3d0] px-1.5 py-0.2 text-[10px] font-extrabold text-[#065f46]">
                          +{snapshot.cateringOrder.rewardXp} XP
                        </span>
                        <span className="rounded bg-[#fef08a] px-1.5 py-0.2 text-[10px] font-extrabold text-[#78350f]">
                          +⭐ Prestigio
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-[#dfb580]/40 bg-[#fff8eb] p-3">
                  <button
                    type="button"
                    onClick={() => setCateringModalOpen(false)}
                    className="flex-1 cursor-pointer rounded-xl border border-[#dfb580] bg-white py-2 text-xs font-bold text-[#5c3116] hover:bg-[#fff4de]"
                  >
                    Cerrar
                  </button>
                  {(() => {
                    const allReady = snapshot.cateringOrder.items.every(
                      (it) => (snapshot.products[it.productId]?.stock ?? 0) >= it.count,
                    );
                    return (
                      <button
                        type="button"
                        disabled={!allReady}
                        onClick={handleFulfillCateringOrder}
                        className="flex-1 cursor-pointer rounded-xl bg-gradient-to-b from-[#10b981] to-[#047857] py-2 text-xs font-bold text-white shadow-md hover:from-[#059669] hover:to-[#065f46] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {allReady ? 'Entregar Pedido' : 'Stock Incompleto'}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {activeEndOfDaySummary && (() => {
            const tipsVal = activeEndOfDaySummary.tipsEarned ?? 0;
            const cafeVal = activeEndOfDaySummary.cafeSales ?? 0;
            const bakeryVal =
              activeEndOfDaySummary.bakerySales ??
              Math.max(0, activeEndOfDaySummary.grossSales - cafeVal - tipsVal);
            const vendingVal = activeEndOfDaySummary.vendingSales ?? 0;
            const secBonusVal = activeEndOfDaySummary.securityBonus ?? 0;
            const totalBakeryBeverage = bakeryVal + cafeVal + tipsVal + secBonusVal;
            const totalIncome = Number((totalBakeryBeverage + vendingVal).toFixed(2));

            const ingVal = activeEndOfDaySummary.ingredientCosts ?? 0;
            const wageVal = activeEndOfDaySummary.staffWages ?? 0;
            const staffCount = activeEndOfDaySummary.staffActiveCount ?? activeEndOfDaySummary.staffWageBreakdown?.reduce((acc, w) => acc + w.count, 0) ?? 0;
            const rentVal = activeEndOfDaySummary.dailyRent ?? 0;
            const electricVal = activeEndOfDaySummary.electricCost ?? 0;
            const waterVal = activeEndOfDaySummary.waterCost ?? 0;
            const permitsVal = activeEndOfDaySummary.permitsCost ?? 0;
            const extShiftVal = activeEndOfDaySummary.extendedShiftCost ?? 0;
            const theftVal = activeEndOfDaySummary.theftLosses ?? 0;
            const wageBreakdown = activeEndOfDaySummary.staffWageBreakdown ?? [];
            const expansionStage = activeEndOfDaySummary.expansionLevel ?? 0;
            const expansionLabelEs =
              expansionStage === 0
                ? 'Salón Compacto'
                : expansionStage === 1
                  ? 'Salón Estándar'
                  : `Salón Ampliado Nv.${expansionStage}`;
            const expansionLabelEn =
              expansionStage === 0
                ? 'Compact Salon'
                : expansionStage === 1
                  ? 'Standard Salon'
                  : `Expanded Salon Lv.${expansionStage}`;
            const localizedComments =
              lang === 'en' && activeEndOfDaySummary.customerCommentsEn?.length
                ? activeEndOfDaySummary.customerCommentsEn
                : activeEndOfDaySummary.customerComments ?? [];

            const totalExpenses = Number(
              (ingVal + wageVal + rentVal + electricVal + waterVal + permitsVal + extShiftVal + theftVal).toFixed(2),
            );
            const netProfit = activeEndOfDaySummary.netProfit;
            const totalCashInBox = activeEndOfDaySummary.totalCashInBox ?? 0;

            return (
              <div
                className="fixed inset-0 z-45 flex items-center justify-center bg-[#241108]/68 p-2 backdrop-blur-[1.5px] sm:p-3"
                style={{
                  paddingTop: 'calc(2.75rem + var(--sat))',
                  paddingBottom: 'max(0.75rem, var(--sab))',
                  paddingLeft: 'max(0.75rem, var(--sal))',
                  paddingRight: 'max(0.75rem, var(--sar))',
                  touchAction: 'none',
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="end-of-day-summary-title"
              >
                <div
                  className="bakery-scroll flex max-h-[85dvh] w-full max-w-[92vw] flex-col overflow-y-auto rounded-2xl border-2 border-[#c87d2e]/65 bg-[#fffcf5] p-3 text-[#361c10] shadow-2xl animate-fade-in sm:max-w-[440px] sm:p-4"
                  style={{ touchAction: 'pan-y' }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onWheel={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-[#f4ba54]/45 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#471e07] shadow-sm">
                        <Coins className="h-4 w-4" />
                      </div>
                      <div>
                        <h3
                          id="end-of-day-summary-title"
                          className="font-display text-sm font-bold leading-tight text-[#5a2813]"
                        >
                          {lang === 'es'
                            ? `Resumen del día · Día #${activeEndOfDaySummary.dayNumber}`
                            : `End-of-Day Summary · Day #${activeEndOfDaySummary.dayNumber}`}
                        </h3>
                        <p className="text-[10px] font-semibold text-[#8c542c]">
                          {lang === 'es'
                            ? 'Así nos fue hoy en tu panadería: corte de caja, ingresos y gastos (00:00)'
                            : "Here's how your bakery did today — register close, income & expenses (00:00)"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Sección 1 — Ingresos del Día */}
                  <div className="mt-2.5 rounded-xl border border-[#10b981]/35 bg-[#ecfdf5]/75 p-2.5 text-[11px]">
                    <div className="mb-1.5 flex items-center justify-between border-b border-[#10b981]/25 pb-1 font-extrabold text-[#065f46]">
                      <span>{lang === 'es' ? 'INGRESOS DEL DÍA' : "TODAY'S INCOME"}</span>
                      <span className="font-mono-tabular">+${totalIncome.toFixed(2)}</span>
                    </div>
                    <div className="space-y-1.5 font-medium">
                      <div className="flex items-center justify-between text-[#1f2937]">
                        <span>{lang === 'es' ? 'Ventas de pan, bebidas y propinas:' : 'Bakery, drinks & tips:'}</span>
                        <span className="font-mono-tabular font-bold text-[#047857]">
                          +${totalBakeryBeverage.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#1f2937]">
                        <span>{lang === 'es' ? 'Máquina expendedora (botanas y refrescos):' : 'Vending machine (snacks & drinks):'}</span>
                        <span className="font-mono-tabular font-bold text-[#047857]">
                          +${vendingVal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sección 2 — Gastos Operativos e Insumos */}
                  <div className="mt-2.5 rounded-xl border border-[#f87171]/40 bg-[#fef2f2]/80 p-2.5 text-[11px]">
                    <div className="mb-1.5 flex items-center justify-between border-b border-[#f87171]/25 pb-1 font-extrabold text-[#991b1b]">
                      <span>{lang === 'es' ? 'GASTOS DEL DÍA' : "TODAY'S EXPENSES"}</span>
                      <span className="font-mono-tabular">-${totalExpenses.toFixed(2)}</span>
                    </div>
                    <div className="space-y-1.5 font-medium">
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>{lang === 'es' ? 'Insumos y surtido (harina e ingredientes):' : 'Ingredients & restocking:'}</span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${ingVal.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>
                          {lang === 'es'
                            ? `Renta del local (${expansionLabelEs}):`
                            : `Shop rent (${expansionLabelEn}):`}
                        </span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${rentVal.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>{lang === 'es' ? 'Luz (consumo de hornos y equipos):' : 'Electricity (ovens & equipment):'}</span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${electricVal.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>{lang === 'es' ? 'Agua (horneado y limpieza):' : 'Water (baking & cleaning):'}</span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${waterVal.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>
                          {lang === 'es'
                            ? `Nómina (${staffCount} ${staffCount === 1 ? 'empleado activo' : 'empleados activos'}):`
                            : `Payroll (${staffCount} active ${staffCount === 1 ? 'employee' : 'employees'}):`}
                        </span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${wageVal.toFixed(2)}
                        </span>
                      </div>
                      {wageBreakdown.length > 0 && (
                        <div className="ml-2 space-y-0.5 border-l-2 border-[#fca5a5] pl-2 text-[10px] text-[#6b4228]">
                          {wageBreakdown.map((w) => (
                            <div key={w.role} className="flex justify-between">
                              <span>
                                • {lang === 'en' ? w.labelEn : w.labelEs}
                                {w.count > 1 ? ` (x${w.count})` : ''}
                              </span>
                              <span className="font-mono-tabular font-semibold text-[#991b1b]">
                                -${w.wage.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[#374151]">
                        <span>{lang === 'es' ? 'Permisos y sanidad:' : 'Operating & health permits:'}</span>
                        <span className="font-mono-tabular font-bold text-[#b91c1c]">
                          -${permitsVal.toFixed(2)}
                        </span>
                      </div>
                      {extShiftVal > 0 && (
                        <div className="flex items-center justify-between text-[#374151]">
                          <span>{lang === 'es' ? 'Turno nocturno (20:00–02:00):' : 'Late shift (20:00–02:00):'}</span>
                          <span className="font-mono-tabular font-bold text-[#b91c1c]">
                            -${extShiftVal.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {theftVal > 0 && (
                        <div className="flex items-center justify-between text-[#374151]">
                          <span>{lang === 'es' ? 'Pérdidas por robos:' : 'Theft losses:'}</span>
                          <span className="font-mono-tabular font-bold text-[#b91c1c]">
                            -${theftVal.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {(activeEndOfDaySummary.wasteUnits ?? 0) > 0 && (
                        <div className="flex items-center justify-between rounded-md border border-[#f59e0b]/45 bg-[#fffbeb]/90 px-2 py-1 text-[#78350f]">
                          <span>
                            {lang === 'es'
                              ? `Merma natural y sobrantes (${activeEndOfDaySummary.wasteUnits} pzas):`
                              : `Natural spoilage & leftovers (${activeEndOfDaySummary.wasteUnits} pcs):`}
                          </span>
                          <span className="font-mono-tabular font-bold text-[#b45309]">
                            ~${(activeEndOfDaySummary.wasteCost ?? 0).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sección 3 — Resultado Final Destacado */}
                  <div className="mt-2.5 rounded-xl border-2 border-[#d99b43]/65 bg-[#fff9eb] p-3 shadow-sm">
                    <div className="mb-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[#78350f]">
                      {lang === 'es' ? 'Balance del día' : 'Daily Balance'}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between rounded-lg bg-white/85 px-2.5 py-1.5 border border-[#e5c290]">
                        <span className="text-xs font-extrabold text-[#5a2813]">
                          {lang === 'es' ? 'Ganancia neta de hoy:' : "Today's net profit:"}
                        </span>
                        <span
                          className={`font-mono-tabular text-sm font-extrabold ${
                            netProfit >= 0 ? 'text-[#047857]' : 'text-[#b91c1c]'
                          }`}
                        >
                          {netProfit >= 0 ? '+' : '-'}${Math.abs(netProfit).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-white/85 px-2.5 py-1.5 border border-[#e5c290]">
                        <span className="text-xs font-extrabold text-[#5a2813]">
                          {lang === 'es' ? 'Dinero total en caja:' : 'Total cash in register:'}
                        </span>
                        <span className="font-mono-tabular text-sm font-extrabold text-[#1e3a8a]">
                          ${totalCashInBox.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Racha Diaria y Mejor Combo Relámpago */}
                  {(activeEndOfDaySummary.dailyStreakCount ?? 0) > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f59e0b]/55 bg-gradient-to-r from-[#fff7ed] to-[#fef3c7] px-3 py-2 text-[11px]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-[#fb923c] to-[#ea580c] text-white shadow-xs">
                          <Flame className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 leading-tight">
                          <div className="font-extrabold text-[#7c2d12]">
                            {lang === 'es'
                              ? `Racha diaria · Día ${activeEndOfDaySummary.dailyStreakCount}`
                              : `Daily Streak · Day ${activeEndOfDaySummary.dailyStreakCount}`}
                          </div>
                          <div className="text-[10px] font-semibold text-[#9a3412]">
                            {lang === 'es'
                              ? `Bono activo +${activeEndOfDaySummary.dailyStreakBonusPct ?? 0}%`
                              : `Active bonus +${activeEndOfDaySummary.dailyStreakBonusPct ?? 0}%`}
                            {(activeEndOfDaySummary.bestFlashCombo ?? 0) >= 2 &&
                              (lang === 'es'
                                ? ` · Combo máx ×${activeEndOfDaySummary.bestFlashCombo}`
                                : ` · Best combo ×${activeEndOfDaySummary.bestFlashCombo}`)}
                          </div>
                        </div>
                      </div>
                      {(activeEndOfDaySummary.dailyStreakBonusAmount ?? 0) > 0 && (
                        <span className="font-mono-tabular shrink-0 rounded-lg bg-[#047857]/12 px-2 py-0.5 text-xs font-black text-[#047857]">
                          +${(activeEndOfDaySummary.dailyStreakBonusAmount ?? 0).toFixed(2)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Gancho "Casi lo logras" para motivar el siguiente día */}
                  {activeEndOfDaySummary.almostThereGoal && (
                    <div className="mt-2.5 rounded-xl border border-[#6366f1]/35 bg-[#eef2ff]/80 px-3 py-2 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-[#3730a3]">
                          <ArrowUpCircle className="h-3.5 w-3.5 shrink-0 text-[#4f46e5]" />
                          <span className="truncate">
                            {lang === 'es' ? '¡Casi lo logras!' : 'Almost there!'} ·{' '}
                            {lang === 'en'
                              ? activeEndOfDaySummary.almostThereGoal.titleEn
                              : activeEndOfDaySummary.almostThereGoal.titleEs}
                          </span>
                        </div>
                        <span className="font-mono-tabular shrink-0 rounded bg-[#4f46e5]/15 px-1.5 py-0.5 text-[10px] font-black text-[#3730a3]">
                          {activeEndOfDaySummary.almostThereGoal.progressPct}%
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] font-semibold text-[#312e81]">
                        {lang === 'en'
                          ? activeEndOfDaySummary.almostThereGoal.remainingTextEn
                          : activeEndOfDaySummary.almostThereGoal.remainingTextEs}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#c7d2fe]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] to-[#0ea5e9]"
                          style={{ width: `${activeEndOfDaySummary.almostThereGoal.progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {localizedComments.length > 0 && (
                    <div className="mt-2.5 rounded-xl border border-[#d97706]/40 bg-[#fffbeb] p-2.5 text-[11px]">
                      <div className="mb-1.5 flex items-center gap-1 font-extrabold text-[#92400e]">
                        <MessageSquare className="h-3.5 w-3.5 text-[#d97706]" />
                        <span>{lang === 'es' ? 'Lo que comentaron tus clientes' : 'What your customers said'}</span>
                      </div>
                      <div className="space-y-1 text-[#6b4228] italic">
                        {localizedComments.map((comment, idx) => (
                          <div key={idx} className="rounded-lg bg-white/75 px-2 py-1 text-[10.5px] border border-[#fde047]/40">
                            "{comment}"
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex shrink-0 flex-col gap-2 pt-1">
                    {adFeedbackMsg && (
                      <div className="flex items-center justify-center gap-1.5 rounded-lg border border-[#d97706]/45 bg-[#fef3c7] px-2.5 py-1.5 text-center text-[11px] font-bold text-[#78350f]">
                        <Zap className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                        <span>{adFeedbackMsg}</span>
                      </div>
                    )}
                    {(() => {
                      const eodBonusAmount =
                        netProfit > 0
                          ? Math.round(netProfit * 100) / 100
                          : Math.round(Math.max(0, totalIncome * 0.5) * 100) / 100;
                      const alreadyDoubled = eodDoubledDay === activeEndOfDaySummary.dayNumber;
                      if (eodBonusAmount <= 0) return null;
                      return alreadyDoubled ? (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#10b981]/50 bg-[#ecfdf5] px-3 py-2 text-xs font-extrabold text-[#047857]">
                          <Check className="h-4 w-4 shrink-0" />
                          <span>
                            {lang === 'es'
                              ? '¡Ganancia del día duplicada!'
                              : "Today's profit doubled!"}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isAdActive}
                          onClick={() => handleOpenAd('end_of_day_double')}
                          className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#f59e0b]/70 bg-gradient-to-b from-[#fbbf24] to-[#d97706] px-3 py-2 text-center text-xs font-extrabold text-[#3d1704] shadow-sm transition-colors hover:from-[#fcd34d] hover:to-[#e58a08] disabled:opacity-60 sm:text-sm"
                        >
                          <Clapperboard className="h-4 w-4 shrink-0" />
                          <span>
                            {lang === 'es'
                              ? `Duplicar ganancia ×2 (+$${eodBonusAmount.toFixed(2)}) · Anuncio`
                              : `Double Today's Profit 2× (+$${eodBonusAmount.toFixed(2)}) · Ad`}
                          </span>
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      autoFocus
                      disabled={eodClosingPending}
                      onClick={handleDismissEndOfDaySummary}
                      className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] py-2.5 text-center text-sm font-extrabold text-white shadow-md transition-colors hover:from-[#1ad18c] hover:to-[#058c65] disabled:cursor-wait disabled:opacity-60"
                    >
                      <Check className="h-4 w-4 shrink-0" />
                      <span>{lang === 'es' ? 'Entendido' : 'Got it'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {duelStage === 'pre_dialogue' && (
            <DialogueOverlay
              lines={preDuelLines}
              sceneTag={text.dialogue.preDuelTag}
              finalActionLabel={text.dialogue.preDuelBtn}
              onComplete={() => setDuelStage('intro')}
              onSkip={() => setDuelStage('intro')}
            />
          )}

          {duelStage === 'intro' && (
            <LevelChallengeOverlay
              challenge={snapshot.cityChallenge}
              onStartDuel={() => setDuelStage('duel')}
              onPostpone={() => {
                setDuelStage('none');
                setPostDuelContext(null);
                persistNow();
                syncHud();
              }}
            />
          )}

          {duelStage === 'duel' && (
            <CulinaryDuelModal
              challenge={snapshot.cityChallenge}
              accountId={getAccountProfileId(user)}
              playerBakeryName={snapshot.bakeryName}
              playerFullTag={snapshot.bakeryFullTag}
              customRival={customDuelRival}
              playerRankedStats={playerRankedStats}
              onRankedStatsUpdated={setPlayerRankedStats}
              existingFriendUids={knownFriendUids}
              onFriendAdded={(friendUid) =>
                setKnownFriendUids((prev) => {
                  const next = new Set(prev);
                  next.add(friendUid);
                  return next;
                })
              }
              autoStartFromLobby={duelAutoStartFromLobby}
              vipEmotesUnlocked={premiumInventory.ownedItemIds.includes('vip_emotes_royal_pack')}
              vipDuelEffectId={premiumInventory.equippedDuelEffectId}
              onWin={(score) => {
                setDuelAutoStartFromLobby(false);
                handleStartPostWinDialogue(score);
              }}
              onLose={handleLoseLevelDuel}
              onDefeatContinue={() => {
                setDuelAutoStartFromLobby(false);
                handleStartPostLoseDialogue();
              }}
              onNewChallenge={() => {
                if (!customDuelRival) {
                  simRef.current.completeLevelDuelLoss();
                }
                setDuelAutoStartFromLobby(false);
                setCustomDuelRival(null);
                setDuelStage('none');
                setPostDuelContext(null);
                setFriendsModalOpen(true);
                persistNow();
                syncHud();
              }}
              onFindNewRival={() => {
                if (!customDuelRival) {
                  simRef.current.completeLevelDuelLoss();
                }
                setDuelAutoStartFromLobby(false);
                setCustomDuelRival(null);
                setDuelStage('none');
                setPostDuelContext(null);
                setFriendsModalOpen(true);
                persistNow();
                syncHud();
                window.setTimeout(() => {
                  handleStartRankedMatchmaking();
                }, 120);
              }}
              onReturnToLobby={() => {
                setDuelAutoStartFromLobby(false);
                if (customDuelRival) {
                  setCustomDuelRival(null);
                  setDuelStage('none');
                  setPostDuelContext(null);
                  persistNow({ flushCloud: true, forceWrite: true });
                  syncHud();
                } else {
                  handleStartPostWinDialogue(0);
                }
              }}
              onAdRetry={handleDuelAdRetry}
              onVictoryCelebration={() => juiceRef.current?.triggerCelebration('victory')}
              onClose={() => {
                if (!customDuelRival) {
                  simRef.current.completeLevelDuelLoss();
                }
                setDuelAutoStartFromLobby(false);
                setCustomDuelRival(null);
                setDuelStage('none');
                setPostDuelContext(null);
                persistNow();
                syncHud();
              }}
            />
          )}

          {duelStage === 'post_win_dialogue' && (
            <DialogueOverlay
              lines={postWinLines}
              sceneTag={text.dialogue.postWinTag.replace(
                '{city}',
                getCityDuelText(
                  postDuelContext?.challenge ?? snapshot.cityChallenge,
                  lang,
                ).cityName,
              )}
              finalActionLabel={text.dialogue.postWinBtn}
              onComplete={handleCompleteWinDuel}
              onSkip={handleCompleteWinDuel}
            />
          )}

          {duelStage === 'post_lose_dialogue' && (
            <DialogueOverlay
              lines={postLoseLines}
              sceneTag={text.dialogue.postLoseTag}
              finalActionLabel={text.dialogue.postLoseBtn}
              onComplete={() => {
                setDuelStage('none');
                setPostDuelContext(null);
                persistNow();
                syncHud();
              }}
              onSkip={() => {
                setDuelStage('none');
                setPostDuelContext(null);
                persistNow();
                syncHud();
              }}
            />
          )}

          {travelSummary && (
            <WorldTravelOverlay
              travel={travelSummary}
              onContinue={() => {
                const arriving = travelSummary;
                startLoader('transition', () => {
                  setTravelSummary(null);
                  setArrivalTravel(arriving);
                });
              }}
            />
          )}

          {arrivalTravel && (
            <DialogueOverlay
              lines={arrivalLines}
              sceneTag={text.dialogue.arrivalTag.replace(
                '{country}',
                lang === 'en'
                  ? getWorldCityByCode(arrivalTravel.toCountryCode).countryEn
                  : getWorldCityByCode(arrivalTravel.toCountryCode).countryEs,
              )}
              finalActionLabel={text.dialogue.arrivalBtn}
              onComplete={() => setArrivalTravel(null)}
              onSkip={() => setArrivalTravel(null)}
            />
          )}

          {activeWebAd && (
            <AdRewardModal
              key={activeWebAd.sessionId}
              sessionId={activeWebAd.sessionId}
              adType={activeWebAd.rewardType}
            />
          )}

          {renameOpen && (
            <BakeryNamingModal
              mode="rename"
              initialValue={snapshot.bakeryName}
              initialTagCode={snapshot.bakeryTagCode}
              accountId={getAccountProfileId(user)}
              cityCode={snapshot.currentCountryCode}
              level={snapshot.level}
              onConfirm={handleConfirmRenameBakery}
              onCancel={() => setRenameOpen(false)}
            />
          )}

          {friendsModalOpen && (
            <BakeryFriendsModal
              accountId={getAccountProfileId(user)}
              bakeryName={snapshot.bakeryName}
              bakeryTagCode={snapshot.bakeryTagCode}
              cityCode={snapshot.currentCountryCode}
              level={snapshot.level}
              playerRankedStats={playerRankedStats}
              ownAvatar={ownAvatar}
              ownEquippedTitle={ownEquippedTitle}
              ownEquippedFrame={ownEquippedFrame}
              ownEquippedOutfit={snapshot.chefOutfitId}
              onOpenAppearanceStyle={handleOpenAppearanceStyle}
              pendingFriendGifts={pendingFriendGifts}
              onClaimFriendGift={handleClaimFriendGift}
              onOwnAvatarUpdated={handleSaveOwnAvatar}
              onOwnTitleUpdated={handleSaveOwnTitle}
              onOwnFrameUpdated={handleSaveOwnFrame}
              onClaimDailyDuelMissionReward={(rewardMoney, rewardReputation) => {
                if (rewardMoney > 0) {
                  simRef.current.claimEndOfDayAdBonus(rewardMoney);
                }
                if (rewardReputation > 0) {
                  const accountId = getAccountProfileId(userRef.current);
                  const currentRep = loadLocalDuelReputation(accountId);
                  saveLocalDuelReputation(accountId, currentRep + rewardReputation);
                }
                persistNow();
                syncHud();
              }}
              onClaimSeasonLeagueReward={(rewardCoins) => {
                if (rewardCoins > 0) {
                  simRef.current.claimEndOfDayAdBonus(rewardCoins);
                  persistNow();
                  syncHud();
                }
              }}
              onClaimWeekendCupReward={(rewardCoins, blueprintItems, unlockedFrameId) => {
                if (rewardCoins > 0) {
                  simRef.current.claimEndOfDayAdBonus(rewardCoins);
                }
                let grantedBlueprints = 0;
                for (const itemId of blueprintItems) {
                  const res = simRef.current.grantEventBlueprintItem(itemId);
                  if (res.granted) grantedBlueprints += 1;
                }
                const detailParts: string[] = [];
                if (rewardCoins > 0) detailParts.push(`+$${rewardCoins.toLocaleString()}`);
                if (grantedBlueprints > 0) {
                  detailParts.push(
                    lang === 'en'
                      ? `${grantedBlueprints} blueprint${grantedBlueprints > 1 ? 's' : ''} in warehouse`
                      : `${grantedBlueprints} plano${grantedBlueprints > 1 ? 's' : ''} en Almacén`,
                  );
                }
                if (unlockedFrameId) {
                  detailParts.push(
                    lang === 'en' ? 'Golden Cup Emblem' : 'Marco Copa Dorada',
                  );
                }
                triggerActionConfirm(
                  'upgrade',
                  lang === 'en' ? 'Golden Oven Cup Reward!' : '¡Recompensa Copa Dorada!',
                  detailParts.join(' · '),
                );
                persistNow();
                syncHud();
              }}
              onClose={() => setFriendsModalOpen(false)}
              onOpenEditIdentity={() => {
                setFriendsModalOpen(false);
                setRenameOpen(true);
              }}
              onInviteToDuel={(targetProfile) => {
                void handleInviteProfileToDuel(targetProfile);
              }}
              onStartChefDuel={(rival) => {
                handleCancelRankedMatchmaking();
                setFriendsModalOpen(false);
                setDuelAutoStartFromLobby(Boolean(rival.isGhostChef));
                setCustomDuelRival(rival);
                setDuelStage('duel');
              }}
              matchmakingState={matchmakingState}
              onStartRankedMatchmaking={handleStartRankedMatchmaking}
              onCancelRankedMatchmaking={handleCancelRankedMatchmaking}
              incomingFriendRequests={incomingFriendRequests}
              onAcceptFriendRequest={handleAcceptIncomingFriendRequest}
              onDeclineFriendRequest={handleDeclineIncomingFriendRequest}
              firestoreStatus={firestoreStatus}
              isCloudAccount={Boolean(user && !user.isGuest && cloudAuthReadyUid)}
              onResetMultiplayerState={handleResetMultiplayerState}
              vipSeasonPassActive={premiumInventory.seasonPassActive}
              claimedVipPassTiers={premiumInventory.claimedVipPassTiers}
              onClaimVipPassTier={handleClaimVipPassTier}
              onOpenVipBoutique={() => openVipBoutique('season_pass')}
            />
          )}

          {activeDuelRoom && (
            <DuelLobbyModal
              initialRoom={activeDuelRoom}
              currentUid={getAccountProfileId(user) || 'guest'}
              accountId={getAccountProfileId(user)}
              existingFriendUids={knownFriendUids}
              ownAvatar={ownAvatar}
              ownEquippedTitle={ownEquippedTitle}
              ownEquippedFrame={ownEquippedFrame}
              ownEquippedOutfit={snapshot.chefOutfitId}
              graphicsQuality={graphicsSettings.quality}
              onOwnAvatarUpdated={handleSaveOwnAvatar}
              onOwnTitleUpdated={handleSaveOwnTitle}
              onOwnFrameUpdated={handleSaveOwnFrame}
              onFriendAdded={(friendUid) =>
                setKnownFriendUids((prev) => {
                  const next = new Set(prev);
                  next.add(friendUid);
                  return next;
                })
              }
              onLaunchDuel={handleLaunchDuelFromLobby}
              onCancel={() => {
                setActiveDuelRoom(null);
                void multiplayerDuelService.setPresenceStatus('online');
              }}
            />
          )}

          {/* Barra compacta de Matchmaking Clasificatorio en vivo si el jugador cierra Liga mientras busca */}
          {!friendsModalOpen && !activeDuelRoom && duelStage === 'none' && (
            <FloatingMatchmakingBar
              state={matchmakingState}
              lang={lang}
              onOpenLeague={() => {
                soundEngine.playUiTap();
                setFriendsModalOpen(true);
              }}
              onCancelSearch={() => {
                soundEngine.playUiTap();
                handleCancelRankedMatchmaking();
              }}
              onPlayGhostChef={() => {
                soundEngine.playUiStart();
                handleCancelRankedMatchmaking();
                const ghostRival = buildQuickGhostChefRival({
                  cityCode: snapshot.currentCountryCode,
                  level: snapshot.level,
                  rankedStats: playerRankedStats,
                  lang,
                });
                setDuelAutoStartFromLobby(true);
                setCustomDuelRival(ghostRival);
                setDuelStage('duel');
              }}
            />
          )}

          {/* Banner flotante de reconexión a duelo activo dentro del margen de 20s */}
          {recoverableDuelRoom && !activeDuelRoom && duelStage === 'none' && (
            <div className="pointer-events-auto fixed left-1/2 top-16 z-40 w-[calc(100vw-1.5rem)] max-w-[440px] -translate-x-1/2 rounded-2xl border-2 border-[#34d399] bg-gradient-to-r from-[#064e3b]/96 via-[#065f46]/96 to-[#064e3b]/96 px-3.5 py-2.5 text-[#ecfdf5] shadow-[0_14px_34px_rgba(0,0,0,0.55)] backdrop-blur-xs">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#6ee7b7]/70 bg-[#10b981]/25 text-[#a7f3d0]">
                    <Wifi className="h-4 w-4 animate-pulse" />
                  </span>
                  <div className="min-w-0">
                    <span className="block text-[9.5px] font-black uppercase tracking-wider text-[#6ee7b7]">
                      {lang === 'en'
                        ? `Active Duel Reconnect (${recoverableDuelRoom.graceRemainingSec}s)`
                        : `Duelo activo recuperable (${recoverableDuelRoom.graceRemainingSec}s)`}
                    </span>
                    <span className="block truncate text-xs font-extrabold text-white">
                      {recoverableDuelRoom.role === 'host'
                        ? recoverableDuelRoom.room.guestFullTag
                        : recoverableDuelRoom.room.hostFullTag}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAbandonRecoverableDuelRoom}
                    className="cursor-pointer rounded-lg border border-[#a7f3d0]/40 bg-white/10 px-2 py-1 text-[11px] font-bold text-[#d1fae5] hover:bg-white/20"
                  >
                    {lang === 'en' ? 'Leave' : 'Abandonar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReconnectActiveDuelRoom()}
                    className="cursor-pointer rounded-lg bg-gradient-to-b from-[#6ee7b7] via-[#34d399] to-[#10b981] px-2.5 py-1 text-[11px] font-black text-[#052e16] shadow-2xs hover:brightness-105"
                  >
                    {lang === 'en' ? 'Reconnect' : 'Reconectar'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notificaciones flotantes en tiempo real: invitaciones a duelo y solicitudes de amistad */}
          {!activeDuelRoom && duelStage === 'none' && (
            <RealtimeNotificationsOverlay
              lang={lang}
              incomingDuelInvites={incomingDuelInvites}
              incomingFriendRequests={incomingFriendRequests}
              offsetForTopBar={
                (!friendsModalOpen && matchmakingState.status === 'searching') ||
                Boolean(recoverableDuelRoom)
              }
              onAcceptDuelInvite={handleAcceptIncomingInvite}
              onDeclineDuelInvite={handleDeclineIncomingInvite}
              onAcceptFriendRequest={handleAcceptIncomingFriendRequest}
              onDeclineFriendRequest={handleDeclineIncomingFriendRequest}
            />
          )}

          {activeStoryScene && (
            <StorySceneModal
              scene={activeStoryScene}
              countryCode={snapshot.currentCountryCode}
              onSelectChoice={handleSelectStoryChoice}
              onSkip={handleSkipStoryScene}
            />
          )}

          {storyLogOpen && (
            <StoryLogModal
              unlockedSceneIds={storyService.getAllUnlockedScenes(getAccountProfileId(userRef.current))}
              currentCountryCode={snapshot.currentCountryCode}
              onReplayScene={(scene) => {
                setStoryLogOpen(false);
                triggerStoryScene(scene.id, true);
              }}
              onClose={() => setStoryLogOpen(false)}
            />
          )}
        </>
      )}

      {selfProfileModalOpen && (
        <PlayerProfileModal
          profile={{
            uid: getAccountProfileId(user) || 'guest',
            bakeryName: snapshot.bakeryName.trim() || text.title.gameName,
            tagCode: snapshot.bakeryTagCode || '0000',
            fullTag:
              snapshot.bakeryFullTag ||
              `${snapshot.bakeryName.trim() || text.title.gameName}#${snapshot.bakeryTagCode || '0000'}`,
            cityCode: snapshot.currentCountryCode,
            level: snapshot.level,
            rankTier: playerRankedStats.rankTier,
            rankDivision: playerRankedStats.rankDivision,
            lp: playerRankedStats.lp,
            eloRating: playerRankedStats.eloRating,
            wins: playerRankedStats.wins,
            losses: playerRankedStats.losses,
            avatarUrl: ownAvatar.avatarUrl || undefined,
            avatarPreset: ownAvatar.avatarPreset,
            equippedTitle: ownEquippedTitle,
            equippedFrame: ownEquippedFrame,
            peakRankTier: loadLocalSeasonProgress(
              getAccountProfileId(user),
              playerRankedStats,
            ).peakRankTier,
            presenceStatus: 'online',
          }}
          isSelf
          accountId={getAccountProfileId(user)}
          ownEquippedOutfit={snapshot.chefOutfitId}
          onOpenAppearanceStyle={handleOpenAppearanceStyle}
          onOpenPrivacyPolicy={() => setPrivacyOpen(true)}
          onSaveOwnAvatar={handleSaveOwnAvatar}
          onSaveOwnTitle={handleSaveOwnTitle}
          onSaveOwnFrame={handleSaveOwnFrame}
          onRematchRival={handleRematchFromHistory}
          onClose={() => setSelfProfileModalOpen(false)}
        />
      )}

      {vipBoutiqueOpen && (
        <VipBoutiqueModal
          accountId={getAccountProfileId(user)}
          bakeryName={snapshot.bakeryName.trim() || text.title.gameName}
          avatarUrl={ownAvatar.avatarUrl || undefined}
          avatarPreset={ownAvatar.avatarPreset}
          equippedChefOutfitId={snapshot.chefOutfitId}
          equippedAvatarFrameId={ownEquippedFrame}
          rankTier={playerRankedStats.rankTier}
          peakRankTier={
            loadLocalSeasonProgress(getAccountProfileId(user), playerRankedStats).peakRankTier
          }
          premiumInventory={premiumInventory}
          initialTab={vipBoutiqueInitialTab}
          onPurchaseSuccess={handleVipPurchaseSuccess}
          onEquipChefOutfit={handleEquipVipOutfit}
          onEquipAvatarFrame={(frameId) => {
            void handleSaveOwnFrame(frameId);
          }}
          onToggleDuelEffect={(fxId) => {
            void handleToggleVipDuelEffect(fxId);
          }}
          onPlaceVipDecor={handlePlaceVipDecor}
          onClaimVipPassTier={handleClaimVipPassTier}
          onClose={() => setVipBoutiqueOpen(false)}
        />
      )}

      {/* Modal de Ajustes, Pausa y Guía */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-2 sm:p-3"
          style={{
            paddingTop: 'max(2.75rem, var(--sat))',
            paddingBottom: 'max(0.75rem, var(--sab))',
            paddingLeft: 'max(0.75rem, var(--sal))',
            paddingRight: 'max(0.75rem, var(--sar))',
            touchAction: 'none',
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          onClick={() => {
            setConfirmReset(false);
            setPhase('playing');
          }}
        >
          <div
            className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[640px]"
            style={{ touchAction: 'pan-y' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
          >
            {/* Encabezado fijo compacto */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2 text-[#fff9ef]">
              <div className="min-w-0">
                <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef] sm:text-lg">
                  {text.settings.title}
                </h2>
                {sessionDisplayName && (
                  <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                    {text.settings.session} {sessionDisplayName}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setPhase('playing');
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] shadow-xs transition-colors hover:bg-[#fffaf0]/25"
                aria-label={text.common.close}
              >
                <X className="h-3.5 w-3.5" />
                <span>{text.common.close}</span>
              </button>
            </div>

            {/* Pestañas compactas desplazables sin recorte */}
            <div className="bakery-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#e5c290] bg-[#fff7e7] px-3 py-1.5">
              <button
                type="button"
                onClick={() => setPauseTab('settings')}
                className={`inline-flex shrink-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                  pauseTab === 'settings'
                    ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                    : 'text-[#6b4228] hover:bg-[#f6e3c2]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span>{text.settings.title}</span>
              </button>
              <button
                type="button"
                onClick={() => setPauseTab('guide')}
                className={`inline-flex shrink-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                  pauseTab === 'guide'
                    ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#3b1806] shadow-xs'
                    : 'text-[#6b4228] hover:bg-[#f6e3c2]'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span>{text.settings.quickGuide}</span>
              </button>
              <button
                type="button"
                onClick={() => setPauseTab('referrals')}
                className={`inline-flex shrink-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                  pauseTab === 'referrals'
                    ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs'
                    : 'text-[#6b4228] hover:bg-[#f6e3c2]'
                }`}
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                <span>{text.referrals.sectionTitle}</span>
              </button>
            </div>

            {/* Cuerpo compacto con scroll interno limpio */}
            <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
              {pauseTab === 'settings' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <PerformanceSettingsPanel
                    settings={graphicsSettings}
                    onChange={handleGraphicsSettingsChange}
                  />

                  {/* Ajustes de nombre del local, idioma, audio y reinicio discreto de progreso */}
                  <div className="flex flex-col justify-between space-y-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5c290] pb-1.5">
                      <div className="flex min-w-0 items-center gap-2 text-[11px] font-bold text-[#361c10]">
                        <BakeryAvatar
                          bakeryName={snapshot.bakeryName.trim() || text.title.gameName}
                          avatarUrl={ownAvatar.avatarUrl}
                          avatarPreset={ownAvatar.avatarPreset}
                          frameId={ownEquippedFrame}
                          size="xs"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelfProfileModalOpen(true);
                          }}
                          title={
                            lang === 'en'
                              ? 'View profile, change photo & see achievements'
                              : 'Ver perfil, cambiar foto y consultar logros'
                          }
                        />
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playUiTap();
                            setSelfProfileModalOpen(true);
                          }}
                          className="flex min-w-0 cursor-pointer items-center gap-1 hover:underline"
                        >
                          <span className="truncate">
                            {snapshot.bakeryName.trim() || text.title.gameName}
                          </span>
                          {snapshot.bakeryTagCode && (
                            <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1 text-[10px] font-black text-[#b45309]">
                              #{snapshot.bakeryTagCode}
                            </span>
                          )}
                        </button>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmReset(false);
                            setPhase('playing');
                            setFriendsModalOpen(true);
                          }}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#d99b43] bg-[#fff5e2] px-2 py-0.5 text-[11px] font-bold text-[#6e3500] transition-colors hover:bg-[#ffe8bf]"
                        >
                          <Trophy className="h-3 w-3 shrink-0 text-[#b45309]" />
                          <span>{lang === 'en' ? 'Ranked League' : 'Liga / Clasificatoria'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmReset(false);
                            setPhase('playing');
                            setRenameOpen(true);
                          }}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#e4b36f] bg-[#fff5e2] px-2 py-0.5 text-[11px] font-bold text-[#6e3500] transition-colors hover:bg-[#ffe8bf]"
                          title={text.bakeryNaming.settingsLabel}
                        >
                          <Pencil className="h-3 w-3 shrink-0" />
                          <span>{text.bakeryNaming.editBtn}</span>
                        </button>
                      </div>
                    </div>

                    {/* Rango competitivo actual y barra de Puntos de Liga (0-100 LP) en el perfil principal */}
                    <div className="border-b border-[#e5c290] pb-1.5">
                      <RankProgressStrip
                        tier={playerRankedStats.rankTier}
                        division={playerRankedStats.rankDivision}
                        lp={playerRankedStats.lp}
                        eloRating={playerRankedStats.eloRating}
                        wins={playerRankedStats.wins}
                        losses={playerRankedStats.losses}
                        lang={lang}
                        compact
                      />
                    </div>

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
                        onClick={handleToggleMute}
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
                              onClick={handleToggleMusicMute}
                              className={`cursor-pointer rounded-md border px-1.5 py-0.25 text-[10px] font-bold transition-colors ${
                                musicMuted
                                  ? 'border-[#ee5a4f]/45 bg-[#fff1f0] text-[#dc2626] hover:bg-[#ffe4e2]'
                                  : 'border-[#7c3aed]/35 bg-[#f5f3ff] text-[#6d28d9] hover:bg-[#ede9fe]'
                              }`}
                              aria-label={
                                musicMuted ? text.common.musicUnmuteAria : text.common.musicMuteAria
                              }
                            >
                              {musicMuted ? text.common.musicOff : text.common.musicOn}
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
                          onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-[#0d9488]"
                          aria-label={text.settings.musicVolume}
                        />
                        {(() => {
                          const activeCity = getWorldCityByCode(snapshot.currentCountryCode);
                          const ambience = getCityAmbienceProfile(snapshot.currentCountryCode);
                          return (
                            <p className="mt-0.5 truncate text-[10px] font-medium text-[#7a4b2a]">
                              {lang === 'en' ? activeCity.cityEn : activeCity.cityEs}
                              {' · '}
                              {lang === 'en' ? ambience.labelEn : ambience.labelEs}
                            </p>
                          );
                        })()}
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
                              onClick={handleToggleSfxMute}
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
                              {sfxVolume === 0 ? text.common.musicOff : text.common.musicOn}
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
                          onChange={(e) => handleSfxVolumeChange(Number(e.target.value))}
                          className="h-1.5 w-full cursor-pointer accent-[#ee5a4f]"
                          aria-label={text.settings.sfxVolume}
                        />
                      </div>
                    </div>

                    <div className="border-t border-[#e5c290] pt-1.5">
                      <PWAInstallButton variant="card" />
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#e5c290] pt-1.5">
                      <span className="truncate text-[10px] text-[#7a4b2a]">
                        {text.settings.autoSaveNote}
                      </span>
                      {!confirmReset ? (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="shrink-0 cursor-pointer text-[10px] font-bold text-[#dc2626] hover:underline"
                        >
                          {text.settings.resetProgress}
                        </button>
                      ) : (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="cursor-pointer rounded border border-[#dfb580] bg-[#fffcf5] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228]"
                          >
                            {text.common.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={handleResetGame}
                            className="cursor-pointer rounded bg-[#dc2626] px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#b91c1c]"
                          >
                            {text.common.confirm}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Diagnóstico discreto de conexión Firestore y recuperación rápida de sala */}
                  <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {(() => {
                          const isCloudSignedIn = Boolean(user && !user.isGuest && cloudAuthReadyUid);
                          const isOnlineCloud = isCloudSignedIn && firestoreStatus === 'connected';
                          const isOffline = firestoreStatus === 'offline';
                          const statusLabel = isOnlineCloud
                            ? lang === 'en'
                              ? 'Firestore Connected'
                              : 'Firestore conectado'
                            : isOffline
                              ? lang === 'en'
                                ? 'Offline'
                                : 'Sin conexión'
                              : !isCloudSignedIn
                                ? lang === 'en'
                                  ? 'Local mode'
                                  : 'Modo local'
                                : lang === 'en'
                                  ? 'Checking…'
                                  : 'Verificando…';
                          const presenceText =
                            duelStage === 'duel'
                              ? lang === 'en'
                                ? 'In duel'
                                : 'En duelo'
                              : activeDuelRoom
                                ? lang === 'en'
                                  ? 'In lobby'
                                  : 'En sala'
                                : matchmakingState.status === 'searching'
                                  ? lang === 'en'
                                    ? 'In queue'
                                    : 'En cola'
                                  : lang === 'en'
                                    ? 'Online'
                                    : 'En línea';
                          return (
                            <>
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                  isOnlineCloud
                                    ? 'border-[#16a34a]/40 bg-[#dcfce7] text-[#15803d]'
                                    : isOffline
                                      ? 'border-[#dc2626]/35 bg-[#fee2e2] text-[#b91c1c]'
                                      : 'border-[#d97706]/35 bg-[#fef3c7] text-[#b45309]'
                                }`}
                              >
                                {isOffline ? (
                                  <WifiOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Wifi className="h-3.5 w-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <span className="block truncate text-[11px] font-black text-[#361c10]">
                                  {statusLabel} ·{' '}
                                  <span className="font-bold text-[#7a4b2a]">{presenceText}</span>
                                </span>
                                <span className="block truncate text-[10px] text-[#7a4b2a]">
                                  {resetMultiplayerNotice ||
                                    (lang === 'en'
                                      ? 'Release stuck rooms or queue after reloading.'
                                      : 'Libera salas o colas atascadas tras recargar.')}
                                </span>
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      <button
                        type="button"
                        disabled={isResettingMultiplayerState}
                        onClick={async () => {
                          if (isResettingMultiplayerState) return;
                          setIsResettingMultiplayerState(true);
                          setResetMultiplayerNotice(null);
                          try {
                            const res = await handleResetMultiplayerState();
                            setResetMultiplayerNotice(
                              lang === 'en'
                                ? res.clearedRoomsCount > 0
                                  ? `Reset done (${res.clearedRoomsCount} room(s) released).`
                                  : 'State & presence reset.'
                                : res.clearedRoomsCount > 0
                                  ? `Estado reiniciado (${res.clearedRoomsCount} sala(s) liberada(s)).`
                                  : 'Estado y presencia reiniciados.',
                            );
                          } finally {
                            setIsResettingMultiplayerState(false);
                          }
                        }}
                        className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d69a49] bg-gradient-to-b from-[#fff4dd] to-[#fae1b6] px-2.5 py-1 text-[11px] font-black text-[#4d2712] shadow-2xs transition hover:brightness-105 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                      >
                        <RotateCcw
                          className={`h-3.5 w-3.5 shrink-0 ${isResettingMultiplayerState ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {lang === 'en'
                            ? 'Reset state / Release room'
                            : 'Reiniciar estado / Liberar sala'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <HudBackupSettingsBlock
                      hudScale={hudScale}
                      isCustomHudScale={isCustomHudScale}
                      onHudScaleChange={handleHudScaleChange}
                      onResetHudScale={handleResetHudScale}
                      accessibilitySettings={accessibilitySettings}
                      onAccessibilitySettingsChange={handleAccessibilitySettingsChange}
                      onExportBackupCode={handleExportBackupCode}
                      onImportBackupCode={handleImportBackupCode}
                      onManualCloudSync={handleManualCloudSync}
                    />
                  </div>
                </div>
              )}

              {pauseTab === 'guide' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#0d9488]">
                      {text.settings.quickGuide}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhase('intro')}
                      className="cursor-pointer rounded-md border border-[#14b8a6]/45 bg-[#e6fcf8] px-2.5 py-1 text-[11px] font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1]"
                    >
                      {text.settings.viewStory}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-[11px] leading-snug text-[#6b4228] sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                    <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                      <strong className="block text-[#361c10]">{text.settings.guide1Title}</strong>
                      <p className="mt-0.5">{text.settings.guide1Body}</p>
                    </div>
                    <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                      <strong className="block text-[#361c10]">{text.settings.guide2Title}</strong>
                      <p className="mt-0.5">{text.settings.guide2Body}</p>
                    </div>
                    <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                      <strong className="block text-[#361c10]">{text.settings.guide3Title}</strong>
                      <p className="mt-0.5">{text.settings.guide3Body}</p>
                    </div>
                    <div className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
                      <strong className="block text-[#361c10]">{text.settings.guide4Title}</strong>
                      <p className="mt-0.5">
                        {text.settings.guide4Body}{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">
                          {lang === 'en' ? 'Space' : 'Espacio'}
                        </kbd>{' '}
                        {lang === 'en' ? 'pause' : 'pausa'} ·{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">1/2/3</kbd>{' '}
                        {lang === 'en' ? 'speed' : 'ritmo'} ·{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">F</kbd>{' '}
                        {lang === 'en' ? '1st person (1x)' : '1ª persona (1x)'} ·{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">M</kbd>{' '}
                        {lang === 'en' ? 'audio' : 'audio'} ·{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">Q</kbd>/
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">E</kbd>{' '}
                        {text.settings.guide4Rotate}{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">R</kbd>{' '}
                        {text.settings.guide4Center}{' '}
                        <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">H</kbd>{' '}
                        {text.settings.guide4Hide}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {pauseTab === 'referrals' && (
                <div className="space-y-2 rounded-xl border border-[#14b8a6]/45 bg-[#f2fdfb] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0f766e]">
                      <Share2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                      <span>{text.referrals.sectionTitle}</span>
                    </span>
                    {user && !user.isGuest && user.referralCode && (
                      <span className="font-mono-tabular rounded-md border border-[#14b8a6]/35 bg-white px-2 py-0.5 text-[11px] font-bold text-[#0f766e]">
                        {user.referralCode}
                      </span>
                    )}
                  </div>

                  {!user || user.isGuest || !user.referralCode ? (
                    <p className="text-xs leading-snug text-[#4f6d69]">
                      {text.referrals.guestPrompt}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-[#b5e4dc] bg-white px-2 py-1 text-[11px] text-[#361c10]">
                            <Link2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                            <span className="truncate font-mono-tabular">{personalReferralLink}</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopySettingsReferralLink}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                          >
                            {referralLinkCopied ? (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>
                              {referralLinkCopied ? text.referrals.copied : text.referrals.copyLink}
                            </span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="rounded-lg border border-[#ccece6] bg-white p-2">
                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">
                              <Users className="h-3 w-3 shrink-0" />
                              <span className="truncate">{text.referrals.inviteesLabel}</span>
                            </div>
                            <div className="font-mono-tabular text-base font-bold text-[#361c10]">
                              {activeReferralLedger?.invitees.length ?? 0}
                            </div>
                            <div className="truncate text-[10px] text-[#6b4228]">
                              {user.referredByName || text.referrals.noInviter}
                            </div>
                          </div>

                          <div className="rounded-lg border border-[#f4ba54]/55 bg-[#fffaf0] p-2">
                            <div className="truncate text-[10px] font-bold uppercase tracking-wide text-[#b45309]">
                              {text.referrals.bonusTicketsLabel}
                            </div>
                            <div className="font-mono-tabular text-base font-bold text-[#92400e]">
                              +{activeReferralLedger?.totalBonusTicketsEarned ?? 0}
                            </div>
                            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#f4e0bc]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#d97706] transition-all"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round((activeReferralLedger?.pendingTicketFraction ?? 0) * 100),
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between gap-1.5 rounded-lg border border-[#ccece6] bg-white/80 p-2">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">
                            {text.referrals.recentHistory}
                          </span>
                          {activeReferralLedger && activeReferralLedger.history.length > 0 ? (
                            <ul className="mt-1 space-y-1 text-[10px] text-[#4f6d69]">
                              {activeReferralLedger.history.slice(0, 2).map((entry) => (
                                <li
                                  key={entry.id}
                                  className="flex items-center justify-between gap-1.5 rounded bg-[#f2fdfb] px-1.5 py-0.5"
                                >
                                  <span className="truncate">
                                    {text.referrals.historyEntry
                                      .replace('{name}', entry.inviteeName)
                                      .replace('{earned}', String(entry.inviteeTicketsEarned))
                                      .replace('{bonus}', entry.bonusFractionAdded.toFixed(1))}
                                  </span>
                                  {entry.wholeTicketsAwarded > 0 && (
                                    <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1 text-[10px] font-bold text-[#b45309]">
                                      +{entry.wholeTicketsAwarded}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-[11px] text-[#4f6d69]">
                              {text.referrals.noHistoryYet}
                            </p>
                          )}
                        </div>
                        <p className="text-[10px] leading-tight text-[#4f6d69]">
                          {text.referrals.shareInfo}
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      setPhase('playing');
                      openShopOnTab('vip');
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:from-[#3b82f6] hover:to-[#1e40af]"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>{text.paypal.openFromSettingsBtn}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Pie fijo compacto */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-1.5 text-xs font-bold text-[#6b4228] hover:bg-[#ffeed2]"
                >
                  {text.settings.goToTitle}
                </button>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(true)}
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfb580] bg-[#fffcf5] px-2.5 py-1.5 text-[11px] font-bold text-[#6b4228] hover:bg-[#ffeed2]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0d9488]" />
                  <span>{lang === 'en' ? 'Privacy / Info' : 'Privacidad / Info'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setPhase('playing');
                }}
                className="cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65]"
              >
                {text.common.continue}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Expansión v1.1 (Skins 3D, Clima, Recetas Secretas, Prestigio Migas de Oro, Ranking) */}
      <StudioV11Modal
        open={studioOpen}
        snapshot={snapshot}
        onClose={() => setStudioOpen(false)}
        onSelectOrBuySkin={handleSelectOrBuySkin}
        onChangeWeather={handleChangeWeather}
        onPerformPrestige={handlePerformPrestige}
        onSyncLeaderboard={handleSyncLeaderboard}
        onFulfillExportOrder={handleFulfillExportOrder}
      />

      {/* Modal de Política de Privacidad e Información accesible desde Ajustes y Perfil */}
      <PrivacyAboutModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        onOpenFullPage={onOpenFullPrivacyPage}
      />

      {/* Guía interactiva rápida de 3 pasos para jugadores nuevos */}
      <QuickOnboardingModal
        open={quickOnboardingOpen}
        bakeryFullTag={snapshot.bakeryFullTag}
        onClose={handleCloseQuickOnboarding}
        onOpenLeague={() => {
          handleCloseQuickOnboarding();
          closeAllOverlays();
          setFriendsModalOpen(true);
        }}
      />

      {/* Indicador discreto de modo offline (PWA) */}
      <OfflineIndicator />
    </main>
  );
}

export default function App() {
  const [showPrivacyPage, setShowPrivacyPage] = useState<boolean>(() => isPrivacyPolicyRoute());

  useEffect(() => {
    const onPopState = () => setShowPrivacyPage(isPrivacyPolicyRoute());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const handleOpenFullPrivacyPage = useCallback(() => {
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('page', 'privacy');
      window.history.pushState({}, '', nextUrl.toString());
    } catch {
      // Fallback silencioso en entornos con historial restringido
    }
    setShowPrivacyPage(true);
  }, []);

  const handleCloseFullPrivacyPage = useCallback(() => {
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('page');
      nextUrl.searchParams.delete('privacy');
      if (
        nextUrl.pathname === '/privacy-policy' ||
        nextUrl.pathname === '/privacy' ||
        nextUrl.pathname === '/privacidad'
      ) {
        nextUrl.pathname = '/';
      }
      if (nextUrl.hash === '#/privacy' || nextUrl.hash === '#privacy') {
        nextUrl.hash = '';
      }
      window.history.pushState({}, '', nextUrl.toString());
    } catch {
      // Fallback silencioso
    }
    setShowPrivacyPage(false);
  }, []);

  return (
    <LanguageProvider>
      {showPrivacyPage ? (
        <PrivacyPolicyPage onBackToGame={handleCloseFullPrivacyPage} />
      ) : (
        <AppContent onOpenFullPrivacyPage={handleOpenFullPrivacyPage} />
      )}
    </LanguageProvider>
  );
}

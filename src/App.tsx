/**
 * @file App.tsx
 * @description Orquestador principal de "Boulangerie Sol".
 * Gestiona portada 3D con autenticación/invitado, guardado automático en localStorage,
 * ganancias fuera de línea (hasta 8h), simulación en useRef y HUD táctico.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Globe,
  Link2,
  Move,
  Music,
  RotateCw,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { voiceEngine } from './audio/voiceEngine';
import { AdRewardModal } from './components/AdRewardModal';
import { BottomBarHUD } from './components/BottomBarHUD';
import { CulinaryDuelModal } from './components/CulinaryDuelModal';
import { DailyStreakModal } from './components/DailyStreakModal';
import { DialogueLine, DialogueOverlay } from './components/DialogueOverlay';
import { GoldenShopModal, ShopCategoryTab } from './components/GoldenShopModal';
import { GuideAvatar } from './components/GuideAvatar';
import { JuiceEffectsHandle, JuiceEffectsLayer } from './components/JuiceEffectsLayer';
import { LevelChallengeOverlay } from './components/LevelChallengeOverlay';
import { ManagementDock } from './components/ManagementDock';
import { MissionsModal } from './components/MissionsModal';
import { OfflineEarningsModal } from './components/OfflineEarningsModal';
import { StatsModal } from './components/StatsModal';
import { StoryIntroOverlay } from './components/StoryIntroOverlay';
import { TitleScreen } from './components/TitleScreen';
import { TopBarHUD } from './components/TopBarHUD';
import { WorldTravelOverlay, WorldTravelSummary } from './components/WorldTravelOverlay';
import { getWorldCityByCode } from './data/worldCities';
import { BakerySimulation } from './game/BakerySimulation';
import { LanguageProvider, LanguageToggle, useLanguage } from './i18n/LanguageContext';
import { getCityDuelText, getProductText, getShopItemText } from './i18n/translations';
import { AdService, AdServiceStateSnapshot } from './services/AdService';
import { AuthUser, authService, getAccountProfileId } from './services/authService';
import {
  PayPalPayoutRequest,
  payoutService,
  PayoutSubmitResult,
} from './services/payoutService';
import { buildPersonalReferralLink, referralService } from './services/referralService';
import { saveService } from './services/saveService';
import {
  BakeryCameraHandle,
  BakeryViewport,
  PlacementDraft,
  ViewportMoneyEvent,
} from './three/BakeryViewport';
import {
  AdRewardType,
  BakerySnapshot,
  CityDuelConfig,
  DailyStreakStatus,
  DEFAULT_SHOP_ITEM_PLACEMENTS,
  DockTab,
  GamePhase,
  GoldenRewardId,
  OfflineEarningsReport,
  ProductId,
  ShopItemId,
  SimSpeed,
  StationId,
  UpgradeId,
} from './types/bakery';

const STATION_TABS: Record<StationId, DockTab> = {
  oven: 'bake',
  display: 'bake',
  flour: 'bake',
  register: 'upgrades',
  seating: 'upgrades',
};

function AppContent() {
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
    const initialUser = authService.getSession();
    const accountId = getAccountProfileId(initialUser);
    const sim = new BakerySimulation();
    const saved = saveService.loadGame(accountId);
    let offline: OfflineEarningsReport | null = null;
    if (saved) {
      sim.importSaveState(saved);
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
  const [snapshot, setSnapshot] = useState<BakerySnapshot>(() =>
    simRef.current.getSnapshot(),
  );
  const [offlineReport, setOfflineReport] = useState<OfflineEarningsReport | null>(
    () => initialBootRef.current?.offline ?? null,
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopCategoryTab>('tools');
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [dailyStreakOpen, setDailyStreakOpen] = useState(false);
  const [dailyStreakStatus, setDailyStreakStatus] = useState<DailyStreakStatus>(() =>
    saveService.getDailyStreakStatus(initialBootRef.current?.accountId ?? null),
  );
  const [cashHighlight, setCashHighlight] = useState(false);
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
  const [adState, setAdState] = useState<AdServiceStateSnapshot>(() => AdService.getState());
  const isAdActive = adState.isBusy;
  const activeWebAd = adState.webAdRequest;
  const [activeTab, setActiveTab] = useState<DockTab>('bake');
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    const initialMuted = saveService.loadMuted();
    soundEngine.setMuted(initialMuted);
    return initialMuted;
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
  const [highlightedStation, setHighlightedStation] = useState<StationId | null>(null);
  const [referralTick, setReferralTick] = useState(0);
  const [referralLinkCopied, setReferralLinkCopied] = useState(false);
  const referralCopyTimerRef = useRef<number | null>(null);
  const [payoutHistory, setPayoutHistory] = useState<PayPalPayoutRequest[]>(() =>
    payoutService.getHistory(initialBootRef.current?.accountId ?? null),
  );
  const [placementDraft, setPlacementDraft] = useState<PlacementDraft | null>(null);
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<ShopItemId | null>(null);

  useEffect(() => {
    soundEngine.setGameplayTempo(
      snapshot.speed,
      phase !== 'playing' ||
        isAdActive ||
        Boolean(offlineReport) ||
        Boolean(travelSummary) ||
        Boolean(arrivalTravel) ||
        duelStage !== 'none',
    );
  }, [snapshot.speed, phase, isAdActive, offlineReport, travelSummary, arrivalTravel, duelStage]);

  useEffect(() => {
    const unsubscribe = AdService.subscribe(setAdState);
    void AdService.initialize().then(() => {
      AdService.preloadRewardedAd('double_revenue');
      AdService.preloadRewardedAd('free_tickets');
      AdService.preloadRewardedAd('offline_double');
    });
    return unsubscribe;
  }, []);

  // Dispara la escena previa al "¡Desafío del Maestro Panadero!" al llegar la barra de XP al 100%
  useEffect(() => {
    if (
      phase === 'playing' &&
      !offlineReport &&
      !isAdActive &&
      snapshot.duelReady &&
      snapshot.duelTriggerNonce > lastDuelNonceRef.current
    ) {
      lastDuelNonceRef.current = snapshot.duelTriggerNonce;
      setShopOpen(false);
      setMissionsOpen(false);
      setStatsOpen(false);
      setDailyStreakOpen(false);
      setPlacementDraft(null);
      setSelectedPlacedItemId(null);
      setDuelStage('pre_dialogue');
    }
  }, [
    phase,
    offlineReport,
    isAdActive,
    snapshot.duelReady,
    snapshot.duelTriggerNonce,
  ]);

  const persistNow = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    if (!accountId) return;
    saveService.saveGame(accountId, simRef.current.exportSaveState());
    setHasSavedProgress(true);
  }, []);

  const syncHud = useCallback(() => {
    setSnapshot(simRef.current.getSnapshot());
  }, []);

  const handleUserChange = useCallback(
    (nextUser: AuthUser | null) => {
      userRef.current = nextUser;
      setUser(nextUser);

      // Limpiar cualquier modal/estado transitorio de la sesión anterior
      voiceEngine.stopSpeech();
      setConfirmReset(false);
      setShopOpen(false);
      setMissionsOpen(false);
      setStatsOpen(false);
      setDailyStreakOpen(false);
      setDuelStage('none');
      setPostDuelContext(null);
      setTravelSummary(null);
      setArrivalTravel(null);
      setHighlightedStation(null);
      setPlacementDraft(null);
      setSelectedPlacedItemId(null);
      setActiveTab('bake');
      if (activeWebAd) {
        AdService.dismissWebAd(activeWebAd.sessionId);
      }

      // Crear siempre una simulación fresca en memoria para evitar fugas de progreso
      const nextSim = new BakerySimulation();
      const nextAccountId = getAccountProfileId(nextUser);

      if (nextAccountId) {
        const saved = saveService.loadGame(nextAccountId);
        let nextHasSave = Boolean(saved);
        if (saved) {
          nextSim.importSaveState(saved);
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
        setReferralTick((v) => v + 1);
      } else {
        // Al cerrar sesión: memoria limpia en nivel 1 y portada limpia sin progreso previo
        setHasSavedProgress(false);
        setOfflineReport(null);
        setDailyStreakStatus(saveService.getDailyStreakStatus(null));
        setPayoutHistory([]);
        setGuideOpen(true);
        setGuideStep(0);
        setPhase('title');
      }

      simRef.current = nextSim;
      lastDuelNonceRef.current = nextSim.duelTriggerNonce;
      setSnapshot(nextSim.getSnapshot());
    },
    [activeWebAd],
  );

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

  // Guardado automático cada 4 segundos y al salir/ocultar pestaña durante la partida
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'paused') return;

    const intervalId = window.setInterval(() => {
      if (!offlineReport) {
        persistNow();
      }
    }, 4000);

    const handleBeforeUnload = () => {
      if (!offlineReport) {
        persistNow();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !offlineReport) {
        persistNow();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [phase, offlineReport, persistNow]);

  const handlePlayFromTitle = useCallback(() => {
    if (!userRef.current) return;
    soundEngine.startMusic();
    const accountId = getAccountProfileId(userRef.current);
    if (!authService.hasSeenIntro(accountId)) {
      setPhase('intro');
    } else {
      setPhase('playing');
    }
    syncHud();
  }, [syncHud]);

  const handleFinishIntro = useCallback(() => {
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
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleSetSpeed = useCallback(
    (spd: SimSpeed) => {
      simRef.current.setSpeed(spd);
      syncHud();
    },
    [syncHud],
  );

  const handleBuyFlour = useCallback(() => {
    simRef.current.buyFlour();
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleStartBake = useCallback(
    (pid: ProductId) => {
      simRef.current.startBake(pid);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleAdjustPrice = useCallback(
    (pid: ProductId, delta: number) => {
      simRef.current.adjustPrice(pid, delta);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleToggleAutoBake = useCallback(
    (pid: ProductId) => {
      simRef.current.toggleAutoBake(pid);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleBuyUpgrade = useCallback(
    (uid: UpgradeId) => {
      simRef.current.buyUpgrade(uid);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleRedeemReward = useCallback(
    (rewardId: GoldenRewardId) => {
      simRef.current.redeemGoldenReward(rewardId);
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleStartMoveItem = useCallback((itemId: ShopItemId) => {
    const existing = simRef.current.placedItems[itemId];
    const startPlacement =
      existing ??
      simRef.current.findFreeGridCell(DEFAULT_SHOP_ITEM_PLACEMENTS[itemId], itemId);
    setShopOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setDailyStreakOpen(false);
    setSelectedPlacedItemId(null);
    setDockCollapsed(true);
    setPlacementDraft({
      itemId,
      gx: startPlacement.gx,
      gz: startPlacement.gz,
      rotSteps: startPlacement.rotSteps,
    });
  }, []);

  const handleBuyShopItem = useCallback(
    (itemId: ShopItemId) => {
      const bought = simRef.current.buyShopItem(itemId);
      if (bought) {
        persistNow();
        syncHud();
        handleStartMoveItem(itemId);
      } else {
        syncHud();
      }
    },
    [handleStartMoveItem, persistNow, syncHud],
  );

  const handleSelectPlacedItem = useCallback((itemId: ShopItemId) => {
    setSelectedPlacedItemId((prev) => (prev === itemId ? null : itemId));
  }, []);

  const handlePlacementCellPick = useCallback((gx: number, gz: number) => {
    setPlacementDraft((prev) => (prev ? { ...prev, gx, gz } : prev));
  }, []);

  const handleRotatePlacement = useCallback(() => {
    setPlacementDraft((prev) =>
      prev ? { ...prev, rotSteps: (prev.rotSteps + 1) % 4 } : prev,
    );
  }, []);

  const handleConfirmPlacement = useCallback(() => {
    if (!placementDraft) return;
    const ok = simRef.current.setShopItemPlacement(placementDraft.itemId, {
      gx: placementDraft.gx,
      gz: placementDraft.gz,
      rotSteps: placementDraft.rotSteps,
    });
    if (ok) {
      setPlacementDraft(null);
      persistNow();
      syncHud();
    } else {
      syncHud();
    }
  }, [placementDraft, persistNow, syncHud]);

  const handleCancelPlacement = useCallback(() => {
    setPlacementDraft(null);
  }, []);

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

  const openShopOnTab = useCallback((tab: ShopCategoryTab = 'tools') => {
    setMissionsOpen(false);
    setStatsOpen(false);
    setDailyStreakOpen(false);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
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
  }, []);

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
      persistNow();
      syncHud();
    },
    [persistNow, syncHud],
  );

  const handleStartPostWinDialogue = useCallback(
    (finalScore: number) => {
      setPostDuelContext({
        challenge: snapshot.cityChallenge,
        score: finalScore,
      });
      setDuelStage('post_win_dialogue');
    },
    [snapshot.cityChallenge],
  );

  const handleCompleteWinDuel = useCallback(() => {
    const result = simRef.current.completeLevelDuelWin();
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(result);
    juiceRef.current?.triggerCelebration('victory');
    spawnCenterBonusCoins(result.rewardMoney);
    persistNow();
    syncHud();
  }, [persistNow, spawnCenterBonusCoins, syncHud]);

  const handleLoseLevelDuel = useCallback(() => {
    simRef.current.completeLevelDuelLoss();
    persistNow();
    syncHud();
  }, [persistNow, syncHud]);

  const handleStartPostLoseDialogue = useCallback(() => {
    setPostDuelContext({
      challenge: snapshot.cityChallenge,
      score: 0,
    });
    setDuelStage('post_lose_dialogue');
  }, [snapshot.cityChallenge]);

  const handleOpenDailyStreak = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    setDailyStreakStatus(saveService.getDailyStreakStatus(accountId));
    setShopOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setDailyStreakOpen(true);
  }, []);

  const handleClaimDailyStreak = useCallback(() => {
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
  }, [persistNow, spawnCenterBonusCoins, syncHud]);

  const handleOpenAd = useCallback(
    (adType: AdRewardType) => {
      const pendingOfflineAmount =
        adType === 'offline_double' && offlineReport ? offlineReport.amount : null;

      AdService.showRewardedAd(adType, (result) => {
        let ticketsGranted = 0;
        if (adType === 'offline_double' && pendingOfflineAmount !== null) {
          const total = simRef.current.claimOfflineEarnings(pendingOfflineAmount, true);
          const adRes = simRef.current.grantAdReward('offline_double', result.ticketsGranted);
          ticketsGranted = adRes.ticketsGranted;
          setOfflineReport(null);
          spawnCenterBonusCoins(total);
        } else {
          const adRes = simRef.current.grantAdReward(adType, result.ticketsGranted);
          ticketsGranted = adRes.ticketsGranted;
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
      });
    },
    [offlineReport, persistNow, spawnCenterBonusCoins, syncHud],
  );

  const handleClaimOffline = useCallback(() => {
    if (!offlineReport) return;
    const amt = offlineReport.amount;
    simRef.current.claimOfflineEarnings(amt, false);
    setOfflineReport(null);
    spawnCenterBonusCoins(amt);
    persistNow();
    syncHud();
  }, [offlineReport, persistNow, spawnCenterBonusCoins, syncHud]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (next) {
        voiceEngine.stopSpeech();
      }
      saveService.saveMuted(next);
      return next;
    });
  }, []);

  const handleMusicVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    setMusicVolume(clamped);
    soundEngine.setMusicVolume(clamped / 100);
    saveService.saveMusicVolume(clamped);
  }, []);

  const handleSfxVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    setSfxVolume(clamped);
    soundEngine.setSfxVolume(clamped / 100);
    saveService.saveSfxVolume(clamped);
  }, []);

  const handleSelectStation = useCallback((station: StationId) => {
    setDockCollapsed(false);
    setActiveTab(STATION_TABS[station]);
    setHighlightedStation(station);
  }, []);

  const handleResetGame = useCallback(() => {
    const accountId = getAccountProfileId(userRef.current);
    saveService.clearSave(accountId);
    authService.resetIntroSeen(accountId);
    simRef.current = new BakerySimulation();
    setActiveTab('bake');
    setHighlightedStation(null);
    setConfirmReset(false);
    setOfflineReport(null);
    setShopOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setDailyStreakOpen(false);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
    setDailyStreakStatus(saveService.getDailyStreakStatus(accountId));
    voiceEngine.stopSpeech();
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(null);
    setArrivalTravel(null);
    lastDuelNonceRef.current = simRef.current.duelTriggerNonce;
    if (activeWebAd) {
      AdService.dismissWebAd(activeWebAd.sessionId);
    }
    setGuideStep(0);
    setGuideOpen(true);
    setPhase('intro');
    persistNow();
    syncHud();
  }, [activeWebAd, persistNow, syncHud]);

  const handleReturnToTitle = useCallback(() => {
    if (!offlineReport) {
      persistNow();
    }
    voiceEngine.stopSpeech();
    setConfirmReset(false);
    setShopOpen(false);
    setMissionsOpen(false);
    setStatsOpen(false);
    setDailyStreakOpen(false);
    setPlacementDraft(null);
    setSelectedPlacedItemId(null);
    setDuelStage('none');
    setPostDuelContext(null);
    setTravelSummary(null);
    setArrivalTravel(null);
    if (activeWebAd) {
      AdService.dismissWebAd(activeWebAd.sessionId);
    }
    setPhase('title');
  }, [activeWebAd, offlineReport, persistNow]);

  // Atajos de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (phase === 'title') {
        if (e.key === 'Enter' && userRef.current) {
          e.preventDefault();
          handlePlayFromTitle();
        }
        return;
      }

      if (phase === 'intro') {
        // DialogueOverlay gestiona Enter, Espacio y Escape para avanzar o saltar la bienvenida
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeWebAd) {
          AdService.dismissWebAd(activeWebAd.sessionId);
        } else if (isAdActive) {
          return;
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
            setDuelStage('none');
          }
        } else if (shopOpen) {
          setShopOpen(false);
        } else if (missionsOpen) {
          setMissionsOpen(false);
        } else if (statsOpen) {
          setStatsOpen(false);
        } else if (dailyStreakOpen) {
          setDailyStreakOpen(false);
        } else if (placementDraft) {
          setPlacementDraft(null);
        } else if (selectedPlacedItemId) {
          setSelectedPlacedItemId(null);
        } else {
          setConfirmReset(false);
          setPhase((p) => (p === 'playing' ? 'paused' : 'playing'));
        }
        return;
      }

      if (
        phase !== 'playing' ||
        offlineReport ||
        isAdActive ||
        duelStage !== 'none' ||
        travelSummary ||
        arrivalTravel
      ) {
        return;
      }

      if (placementDraft) {
        if (e.key.toLowerCase() === 'r') {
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
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((c) => !c);
      } else if (e.key.toLowerCase() === 'q') {
        cameraRef.current?.rotateBy(-Math.PI / 4);
      } else if (e.key.toLowerCase() === 'e') {
        cameraRef.current?.rotateBy(Math.PI / 4);
      } else if (e.key.toLowerCase() === 'r') {
        cameraRef.current?.resetView();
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
    missionsOpen,
    statsOpen,
    dailyStreakOpen,
    placementDraft,
    selectedPlacedItemId,
    activeWebAd,
    isAdActive,
    offlineReport,
    handlePlayFromTitle,
    handleFinishIntro,
    handleClaimOffline,
    handleCompleteWinDuel,
    handleSetSpeed,
    handleUserChange,
    handleRotatePlacement,
    handleConfirmPlacement,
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
      )
    : 'ok';
  const isPlacementInvalid = placementDraft !== null && placementValidation !== 'ok';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#e8d9c5]">
      {/* Viewport 3D a pantalla completa */}
      <BakeryViewport
        simRef={simRef}
        phase={
          isAdActive ||
          offlineReport ||
          duelStage !== 'none' ||
          travelSummary ||
          arrivalTravel
            ? 'paused'
            : phase
        }
        lang={lang}
        placementDraft={placementDraft}
        onSyncHud={syncHud}
        onSelectStation={handleSelectStation}
        onSelectPlacedItem={handleSelectPlacedItem}
        onPlacementCellPick={handlePlacementCellPick}
        onMoneyEvent={handleMoneyEvent}
        cameraRef={cameraRef}
      />

      {/* Capa ligera de monedas flotantes y confeti de victoria */}
      <JuiceEffectsLayer
        ref={juiceRef}
        cashTargetRef={cashCounterRef}
        onCashArrived={handleCashArrived}
      />

      {/* Pantalla de Portada */}
      {phase === 'title' && (
        <TitleScreen
          user={user}
          muted={muted}
          savedProgress={{
            hasSave: hasSavedProgress,
            level: snapshot.level,
            countryCode: snapshot.currentCountryCode,
            conqueredCount: snapshot.conqueredCountries.length,
          }}
          onToggleMute={handleToggleMute}
          onUserChange={handleUserChange}
          onPlay={handlePlayFromTitle}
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
          <TopBarHUD
            snapshot={snapshot}
            cashCounterRef={cashCounterRef}
            cashHighlight={cashHighlight}
            dailyStreakCanClaim={dailyStreakStatus.canClaimToday}
            onOpenShop={() => openShopOnTab('paypal')}
            onOpenDuelChallenge={() => {
              setShopOpen(false);
              setMissionsOpen(false);
              setStatsOpen(false);
              setDailyStreakOpen(false);
              setPlacementDraft(null);
              setSelectedPlacedItemId(null);
              setDuelStage('pre_dialogue');
            }}
            onOpenDailyStreak={handleOpenDailyStreak}
          />

          <BottomBarHUD
            snapshot={snapshot}
            muted={muted}
            dockCollapsed={dockCollapsed}
            onToggleDock={() => setDockCollapsed((c) => !c)}
            onToggleOpen={handleToggleOpen}
            onSetSpeed={handleSetSpeed}
            onToggleMute={handleToggleMute}
            onRotateCamera={(rad) => cameraRef.current?.rotateBy(rad)}
            onZoomCamera={(factor) => cameraRef.current?.zoomBy(factor)}
            onResetCamera={() => cameraRef.current?.resetView()}
            onOpenMissions={() => {
              setShopOpen(false);
              setStatsOpen(false);
              setDailyStreakOpen(false);
              setMissionsOpen(true);
            }}
            onOpenStats={() => {
              setShopOpen(false);
              setMissionsOpen(false);
              setDailyStreakOpen(false);
              setStatsOpen(true);
            }}
            onOpenShop={() => openShopOnTab('tools')}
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
              setReferralTick((v) => v + 1);
              setConfirmReset(false);
              setDailyStreakOpen(false);
              setPhase('paused');
            }}
          />

          <ManagementDock
            snapshot={snapshot}
            collapsed={dockCollapsed}
            activeTab={activeTab}
            highlightedStation={highlightedStation}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            onChangeTab={setActiveTab}
            onBuyFlour={handleBuyFlour}
            onStartBake={handleStartBake}
            onAdjustPrice={handleAdjustPrice}
            onToggleAutoBake={handleToggleAutoBake}
            onBuyUpgrade={handleBuyUpgrade}
            onClaimAchievement={handleClaimAchievement}
            onWatchAd={handleOpenAd}
            onOpenCoinShop={() => openShopOnTab('coins')}
            getNextUpgradeCost={(uid) => simRef.current.getNextUpgradeCost(uid)}
            operatingCostPerCycle={simRef.current.getOperatingCostPerCycle()}
          />

          {phase === 'playing' && !offlineReport && (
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

          {offlineReport && !isAdActive && (
            <OfflineEarningsModal
              report={offlineReport}
              onClaim={handleClaimOffline}
              onDoubleWithAd={() => handleOpenAd('offline_double')}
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

          {/* Barra flotante compacta para Modo Colocación Cenital */}
          {phase === 'playing' && placementDraft && (
            <div className="pointer-events-none fixed inset-x-0 bottom-16 z-20 flex justify-center px-3">
              <div
                className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-3.5 py-2 text-[#fff9ef] shadow-2xl ${
                  isPlacementInvalid
                    ? 'border-[#ef4444] bg-[#4e1814]'
                    : 'border-[#f4ba54] bg-[#4e210e]'
                }`}
              >
                <div className="flex flex-col pr-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#ffd54f]">
                    <Move className="h-3.5 w-3.5 shrink-0" />
                    <span>{text.placement.title}:</span>
                    <span className="text-[#fff9ef]">
                      {getShopItemText(placementDraft.itemId, lang).name}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#f6d9b3]">
                    {isPlacementInvalid ? (
                      <span className="font-bold text-[#fca5a5]">
                        {text.placement.blocksPathWarning}
                      </span>
                    ) : (
                      <span>{text.placement.hint}</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#22c55e]" />
                      {text.placement.freeLegend}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#ef4444]" />
                      {text.placement.occupiedLegend}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRotatePlacement}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/55 bg-[#703318] px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#843d1d]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>{text.placement.rotateBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmPlacement}
                    disabled={isPlacementInvalid}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-extrabold shadow-xs transition-colors ${
                      isPlacementInvalid
                        ? 'cursor-not-allowed border border-[#ef4444]/60 bg-[#7f1d1d]/80 text-[#fecaca]'
                        : 'cursor-pointer bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ad18c] hover:to-[#058c65]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{text.placement.confirmBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelPlacement}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffcf5]/15 px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffcf5]/25"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{text.placement.cancelBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Barra rápida al tocar un objeto 3D ya colocado en la panadería */}
          {phase === 'playing' && !placementDraft && selectedPlacedItemId && (
            <div className="pointer-events-none fixed inset-x-0 bottom-16 z-20 flex justify-center px-3">
              <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#f4ba54] bg-[#5a2813] px-3 py-1.5 text-xs text-[#fff9ef] shadow-xl">
                <span className="font-bold text-[#ffd54f]">
                  {getShopItemText(selectedPlacedItemId, lang).name}
                </span>
                <button
                  type="button"
                  onClick={() => handleStartMoveItem(selectedPlacedItemId)}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2.5 py-1 text-xs font-bold text-white shadow-xs hover:from-[#26d6bf] hover:to-[#0f766e]"
                >
                  <Move className="h-3.5 w-3.5" />
                  <span>{text.placement.moveActionBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlacedItemId(null)}
                  className="cursor-pointer rounded-md p-1 text-[#f6d9b3] hover:bg-[#fff9ef]/15"
                  aria-label={text.common.close}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {shopOpen && (
            <GoldenShopModal
              snapshot={snapshot}
              user={user}
              referralBonusTickets={activeReferralLedger?.totalBonusTicketsEarned ?? 0}
              referralPendingFraction={activeReferralLedger?.pendingTicketFraction ?? 0}
              payoutHistory={payoutHistory}
              initialTab={shopInitialTab}
              onClose={() => setShopOpen(false)}
              onRedeem={handleRedeemReward}
              onBuyShopItem={handleBuyShopItem}
              onStartMoveItem={handleStartMoveItem}
              onCreditCoinPack={handleCreditCoinPack}
              onRequestPayPalPayout={handleRequestPayPalPayout}
              onWatchAd={handleOpenAd}
            />
          )}

          {dailyStreakOpen && (
            <DailyStreakModal
              status={dailyStreakStatus}
              onClaim={handleClaimDailyStreak}
              onClose={() => setDailyStreakOpen(false)}
            />
          )}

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
              onPostpone={() => setDuelStage('none')}
            />
          )}

          {duelStage === 'duel' && (
            <CulinaryDuelModal
              challenge={snapshot.cityChallenge}
              onWin={handleStartPostWinDialogue}
              onLose={handleLoseLevelDuel}
              onDefeatContinue={handleStartPostLoseDialogue}
              onVictoryCelebration={() => juiceRef.current?.triggerCelebration('victory')}
              onClose={() => setDuelStage('none')}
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
              }}
              onSkip={() => {
                setDuelStage('none');
                setPostDuelContext(null);
              }}
            />
          )}

          {travelSummary && (
            <WorldTravelOverlay
              travel={travelSummary}
              onContinue={() => {
                const arriving = travelSummary;
                setTravelSummary(null);
                setArrivalTravel(arriving);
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
        </>
      )}

      {/* Modal de Ajustes, Pausa y Guía */}
      {phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-4"
          onClick={() => {
            setConfirmReset(false);
            setPhase('playing');
          }}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Encabezado fijo */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3.5 text-[#fff9ef]">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold leading-tight text-[#fff9ef]">
                  {text.settings.title}
                </h2>
                {sessionDisplayName && (
                  <p className="mt-0.5 truncate text-xs font-medium text-[#ffd54f]">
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
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-3 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs transition-colors hover:bg-[#fffaf0]/25"
                aria-label={text.common.close}
              >
                <X className="h-4 w-4" />
                <span>{text.common.close}</span>
              </button>
            </div>

            {/* Contenido desplazable */}
            <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#0d9488]">
                  {text.settings.quickGuide}
                </span>
                <button
                  type="button"
                  onClick={() => setPhase('intro')}
                  className="cursor-pointer rounded-md border border-[#14b8a6]/45 bg-[#e6fcf8] px-2.5 py-1 text-xs font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1]"
                >
                  {text.settings.viewStory}
                </button>
              </div>

              <ul className="mt-3 space-y-2 text-xs text-[#6b4228]">
                <li>
                  <strong className="text-[#361c10]">{text.settings.guide1Title}</strong> {text.settings.guide1Body}
                </li>
                <li>
                  <strong className="text-[#361c10]">{text.settings.guide2Title}</strong> {text.settings.guide2Body}
                </li>
                <li>
                  <strong className="text-[#361c10]">{text.settings.guide3Title}</strong> {text.settings.guide3Body}
                </li>
                <li>
                  <strong className="text-[#361c10]">{text.settings.guide4Title}</strong> {text.settings.guide4Body}{' '}
                  <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">Q</kbd>/
                  <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">E</kbd> {text.settings.guide4Rotate}{' '}
                  <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">R</kbd> {text.settings.guide4Center}{' '}
                  <kbd className="rounded border border-[#dfb580] bg-[#fff4de] px-1 font-bold text-[#6e3500]">H</kbd> {text.settings.guide4Hide}
                </li>
              </ul>

              {/* Ajustes de idioma, audio y reinicio discreto de progreso */}
              <div className="mt-4 space-y-3 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#e5c290] pb-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#361c10]">
                    <Globe className="h-3.5 w-3.5 text-[#0d9488]" />
                    <span>{text.langLabel}</span>
                  </span>
                  <LanguageToggle compact />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#361c10]">
                    {text.settings.generalAudio}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      muted
                        ? 'border-[#ee5a4f]/45 bg-[#fff1f0] text-[#dc2626] hover:bg-[#ffe4e2]'
                        : 'border-[#16be7e]/45 bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]'
                    }`}
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{muted ? text.settings.muted : text.settings.activated}</span>
                  </button>
                </div>

                <div className="space-y-2 border-t border-[#e5c290] pt-2">
                  <label className="block">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-[#361c10]">
                        <Music className="h-3.5 w-3.5 text-[#7c3aed]" />
                        <span>{text.settings.musicVolume}</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#6d28d9]">
                        {musicVolume}%
                      </span>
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
                  </label>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-[#361c10]">
                        <Volume2 className="h-3.5 w-3.5 text-[#ee5a4f]" />
                        <span>{text.settings.sfxVolume}</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#e04c42]">
                        {sfxVolume}%
                      </span>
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
                  </label>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#e5c290] pt-2">
                  <span className="text-[11px] text-[#7a4b2a]">
                    {text.settings.autoSaveNote}
                  </span>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="cursor-pointer text-[11px] font-bold text-[#dc2626] hover:underline"
                    >
                      {text.settings.resetProgress}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="cursor-pointer rounded border border-[#dfb580] bg-[#fffcf5] px-2 py-0.5 text-[11px] font-bold text-[#6b4228]"
                      >
                        {text.common.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetGame}
                        className="cursor-pointer rounded bg-[#dc2626] px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#b91c1c]"
                      >
                        {text.common.confirm}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Programa de Referidos (enlace único por cuenta y bono +10% en billetes) */}
              <div className="mt-4 space-y-2.5 rounded-xl border border-[#14b8a6]/45 bg-[#f2fdfb] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0f766e]">
                    <Gift className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                    <span>{text.referrals.sectionTitle}</span>
                  </span>
                  {user && !user.isGuest && user.referralCode && (
                    <span className="font-mono-tabular rounded-md border border-[#14b8a6]/35 bg-white px-2 py-0.5 text-[11px] font-bold text-[#0f766e]">
                      {user.referralCode}
                    </span>
                  )}
                </div>

                {!user || user.isGuest || !user.referralCode ? (
                  <p className="text-[11px] leading-relaxed text-[#4f6d69]">
                    {text.referrals.guestPrompt}
                  </p>
                ) : (
                  <>
                    <div className="space-y-1">
                      <span className="block text-[11px] font-bold text-[#361c10]">
                        {text.referrals.yourLink}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-[#b5e4dc] bg-white px-2 py-1.5 text-[11px] text-[#361c10]">
                          <Link2 className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
                          <span className="truncate font-mono-tabular">{personalReferralLink}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopySettingsReferralLink}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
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
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-[#ccece6] bg-white p-2">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">
                          <Users className="h-3 w-3 shrink-0" />
                          <span>{text.referrals.inviteesLabel}</span>
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#361c10]">
                          {activeReferralLedger?.invitees.length ?? 0}
                        </div>
                        <div className="truncate text-[10px] text-[#6b4228]">
                          {text.referrals.invitedBy}{' '}
                          <strong className="text-[#361c10]">
                            {user.referredByName || text.referrals.noInviter}
                          </strong>
                        </div>
                      </div>

                      <div className="rounded-lg border border-[#f4ba54]/55 bg-[#fffaf0] p-2">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#b45309]">
                          {text.referrals.bonusTicketsLabel}
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#92400e]">
                          +{activeReferralLedger?.totalBonusTicketsEarned ?? 0}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-[#7a4b2a]">
                          <span className="truncate">{text.referrals.progressToNext}</span>
                          <span className="font-mono-tabular shrink-0 font-bold text-[#b45309]">
                            {(activeReferralLedger?.pendingTicketFraction ?? 0).toFixed(1)}/1.0
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#f4e0bc]">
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

                    <div className="space-y-1 border-t border-[#ccece6] pt-2">
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-[#0f766e]">
                        {text.referrals.recentHistory}
                      </span>
                      {activeReferralLedger && activeReferralLedger.history.length > 0 ? (
                        <ul className="space-y-1 text-[11px] text-[#4f6d69]">
                          {activeReferralLedger.history.slice(0, 4).map((entry) => (
                            <li
                              key={entry.id}
                              className="flex items-center justify-between gap-2 rounded-md bg-white/85 px-2 py-1"
                            >
                              <span className="truncate">
                                {text.referrals.historyEntry
                                  .replace('{name}', entry.inviteeName)
                                  .replace('{earned}', String(entry.inviteeTicketsEarned))
                                  .replace('{bonus}', entry.bonusFractionAdded.toFixed(1))}
                              </span>
                              {entry.wholeTicketsAwarded > 0 && (
                                <span className="font-mono-tabular shrink-0 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-bold text-[#b45309]">
                                  +{entry.wholeTicketsAwarded}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#4f6d69]">{text.referrals.noHistoryYet}</p>
                      )}
                    </div>

                    <p className="text-[10px] leading-snug text-[#4f6d69]">
                      {text.referrals.shareInfo}
                    </p>
                  </>
                )}

                <div className="border-t border-[#ccece6] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      setPhase('playing');
                      openShopOnTab('paypal');
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] px-3 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:from-[#3b82f6] hover:to-[#1e40af]"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>{text.paypal.openFromSettingsBtn}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Pie fijo */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-5 py-3">
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-2 text-xs font-bold text-[#6b4228] hover:bg-[#ffeed2]"
              >
                {text.settings.goToTitle}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setPhase('playing');
                }}
                className="cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-2 text-xs font-bold text-white shadow-sm hover:from-[#1ad18c] hover:to-[#058c65]"
              >
                {text.common.continue}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

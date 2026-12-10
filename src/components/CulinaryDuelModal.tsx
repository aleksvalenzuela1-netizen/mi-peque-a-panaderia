/**
 * @file CulinaryDuelModal.tsx
 * @description Minijuego interactivo de duelo culinario (35-45s) contra el Maestro Panadero
 * de la ciudad actual. Alterna retos rápidos de horneado exacto sin quemar y armado de
 * pedidos combinados mientras compara tu puntaje en tiempo real contra el rival.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Coins,
  Flame,
  Gauge,
  Loader2,
  Minus,
  Plane,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Ticket,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { getCityDuelText } from '../i18n/translations';
import {
  bakeryDirectoryService,
  BakeryIdentityProfile,
} from '../services/bakeryDirectoryService';
import {
  ChefDuelFinalSummary,
  chefDuelScoringService,
  DUEL_SCORING_WEIGHTS,
  DuelOrderDeliverySample,
} from '../services/chefDuelScoringService';
import { duelHistoryService } from '../services/duelHistoryService';
import { duelMissionsService } from '../services/duelMissionsAndTitlesService';
import {
  clearActiveDuelRoomPointer,
  DUEL_HEARTBEAT_INTERVAL_MS,
  DuelEmoteId,
  DuelRoomState,
  evaluateRoomDisconnectState,
  multiplayerDuelService,
  saveActiveDuelRoomPointer,
  VALID_DUEL_EMOTE_IDS,
} from '../services/multiplayerDuelService';
import {
  BakeryAvatarPreset,
  deriveDefaultAvatarPreset,
} from '../services/playerProfileService';
import {
  BakeryRankDivision,
  BakeryRankTier,
  DEFAULT_RANKED_STATS,
  deriveRivalRankedStats,
  formatRankLabel,
  PlayerRankedStats,
  RANKED_LOSS_LP_BASE,
  RANKED_WIN_LP_GAIN,
  RankedDuelDeltaResult,
  rankedEloService,
} from '../services/rankedEloService';
import {
  BakeryAvatarFrameId,
  seasonRewardsService,
} from '../services/seasonRewardsService';
import {
  MAX_WEEKEND_CUP_POINTS,
  weekendCupEventService,
} from '../services/weekendCupEventService';
import { CityDuelConfig } from '../types/bakery';
import {
  ActiveEmoteBubble,
  DuelEmoteBubble,
  DuelEmotesBar,
} from './DuelEmotesBar';
import {
  DUEL_TEN_MINIGAMES_CATALOG,
  DuelMinigameId,
  DuelMinigameRoundResult,
  DuelTenMinigameStage,
} from './DuelTenMinigames';
import { RankProgressStrip } from './RankBadge';
import { RivalChefPortrait } from './RivalChefPortrait';

function formatDuelClock(totalSec: number): string {
  const safe = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export interface CustomDuelRivalProfile {
  uid: string;
  bakeryName: string;
  tagCode: string;
  fullTag: string;
  cityCode: string;
  level: number;
  rankTier?: BakeryRankTier;
  rankDivision?: BakeryRankDivision;
  lp?: number;
  eloRating?: number;
  wins?: number;
  losses?: number;
  durationSecOverride?: number;
  modeTitle?: string;
  roomId?: string;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedFrame?: BakeryAvatarFrameId;
  isGhostChef?: boolean;
  isLiveCloudRoom?: boolean;
  liveRoomRole?: 'host' | 'guest';
}

interface CulinaryDuelModalProps {
  challenge: CityDuelConfig;
  accountId?: string | null;
  playerBakeryName?: string;
  playerFullTag?: string;
  customRival?: CustomDuelRivalProfile | null;
  playerRankedStats?: PlayerRankedStats;
  onRankedStatsUpdated?: (nextStats: PlayerRankedStats) => void;
  existingFriendUids?: Set<string>;
  onFriendAdded?: (friendUid: string) => void;
  autoStartFromLobby?: boolean;
  vipEmotesUnlocked?: boolean;
  vipDuelEffectId?: string | null;
  onWin: (finalScore: number, reputationEarned?: number) => void;
  onLose: () => void;
  onDefeatContinue?: () => void;
  onAdRetry?: (restartDuel: () => void) => void;
  onVictoryCelebration?: () => void;
  onNewChallenge?: () => void;
  onFindNewRival?: () => void;
  onReturnToLobby?: () => void;
  onClose: () => void;
}

type DuelStage = 'briefing' | 'active' | 'finished';
type RoundKind = 'precision_bake' | 'combo_order' | 'thief_defense';
type FinishReason = 'goal_reached' | 'beat_rival' | 'defeat' | 'opponent_forfeit';

interface DuelStageBreakdownItem {
  stageNumber: number;
  minigameId: DuelMinigameId;
  playerPoints: number;
  rivalPoints: number;
  winner: 'player' | 'rival' | 'tie';
  reactionSec: number;
  accuracyPct: number;
  tone: 'great' | 'ok' | 'bad';
}

interface DishOption {
  id: 'baguette' | 'croissant' | 'hogaza' | 'brioche' | 'tarta' | 'cafe';
  label: string;
  accent: string;
}

const DISH_OPTIONS: DishOption[] = [
  { id: 'baguette', label: 'Baguette', accent: '#d9913b' },
  { id: 'croissant', label: 'Croissant', accent: '#e5a93c' },
  { id: 'hogaza', label: 'Hogaza', accent: '#a8602c' },
  { id: 'brioche', label: 'Brioche', accent: '#eab354' },
  { id: 'tarta', label: 'Tarta', accent: '#c94c4c' },
  { id: 'cafe', label: 'Café', accent: '#6d4428' },
];

const DishIcon: React.FC<{ id: DishOption['id']; className?: string }> = ({
  id,
  className = 'h-7 w-7',
}) => {
  switch (id) {
    case 'baguette':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect
            x="4"
            y="12"
            width="24"
            height="8"
            rx="4"
            transform="rotate(-22 16 16)"
            fill="#df9842"
            stroke="#784419"
            strokeWidth="1.8"
          />
          <path
            d="M11 16L13 13M16 14L18 11M21 12L23 9"
            stroke="#fff3da"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'croissant':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 19C6 12 11 9 16 9C21 9 26 12 27 19C24 21 21 19 19 17C17 18.5 15 18.5 13 17C11 19 8 21 5 19Z"
            fill="#eab044"
            stroke="#7c4b16"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 11L13 17M20 11L19 17" stroke="#9b5f1e" strokeWidth="1.4" />
        </svg>
      );
    case 'hogaza':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 21C5 13 10 9 16 9C22 9 27 13 27 21C27 23 24 24 16 24C8 24 5 23 5 21Z"
            fill="#b56b32"
            stroke="#633616"
            strokeWidth="1.8"
          />
          <path d="M11 14L21 14M14 11L18 17" stroke="#f7dfc0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'brioche':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M7 22H25L23 14C23 11 19 10 16 10C13 10 9 11 9 14L7 22Z"
            fill="#efb856"
            stroke="#7c4b16"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="9" r="3.2" fill="#f5c96e" stroke="#7c4b16" strokeWidth="1.6" />
        </svg>
      );
    case 'tarta':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M6 17H26L24 24H8L6 17Z"
            fill="#dfaa5e"
            stroke="#784419"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M7 17C7 13 25 13 25 17Z"
            fill="#d44d4d"
            stroke="#7c2121"
            strokeWidth="1.6"
          />
          <circle cx="13" cy="14" r="1.6" fill="#fff5f5" />
          <circle cx="19" cy="14" r="1.6" fill="#fff5f5" />
        </svg>
      );
    case 'cafe':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M8 13H21V20C21 23 18.5 25 14.5 25C10.5 25 8 23 8 20V13Z"
            fill="#fffdf9"
            stroke="#5f3b21"
            strokeWidth="1.8"
          />
          <path
            d="M21 15H23.5C25 15 26 16 26 17.5C26 19 25 20 23.5 20H21"
            fill="none"
            stroke="#5f3b21"
            strokeWidth="1.8"
          />
          <rect x="9.5" y="13.5" width="10" height="3" rx="1" fill="#7c4925" />
          <path
            d="M12 9C12 7.5 13.5 7 13.5 5.5M16.5 9C16.5 7.5 18 7 18 5.5"
            stroke="#b58d67"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );
  }
};

function getDishPoolForLevel(level: number): DishOption[] {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv <= 1) {
    // Nivel 1: Hora pico matutina solo con panes básicos
    return DISH_OPTIONS.filter(
      (d) => d.id === 'baguette' || d.id === 'croissant' || d.id === 'hogaza',
    );
  }
  if (safeLv <= 4) {
    // Niveles 2–4: incluye Brioche y Café (salón, turno nocturno y catering)
    return DISH_OPTIONS.filter((d) => d.id !== 'tarta');
  }
  // Niveles 5–6: menú completo gourmet incluyendo Tarta / Chocolatería
  return DISH_OPTIONS;
}

function getBakeDishesForLevel(level: number): DishOption[] {
  return getDishPoolForLevel(level).filter((d) => d.id !== 'cafe');
}

function generateComboOrder(level: number): DishOption['id'][] {
  const safeLv = Math.max(1, Math.floor(level));
  const pool = getDishPoolForLevel(safeLv);
  const length = safeLv >= 6 ? 6 : safeLv >= 4 ? 5 : safeLv >= 2 ? 4 : 3;
  const order: DishOption['id'][] = [];
  for (let i = 0; i < length; i++) {
    let pick = pool[Math.floor(Math.random() * pool.length)].id;
    if (i >= 2 && order[i - 1] === pick && order[i - 2] === pick) {
      const alternatives = pool.filter((d) => d.id !== pick);
      pick = alternatives[Math.floor(Math.random() * alternatives.length)].id;
    }
    order.push(pick);
  }
  // Garantizar café en Nivel 2 (Salón de Café y Pan) y tarta en Nivel 5-6 (Maestro Chocolatero/Final)
  if (safeLv === 2 && !order.includes('cafe')) {
    order[order.length - 1] = 'cafe';
  }
  if (safeLv >= 5 && !order.includes('tarta')) {
    order[order.length - 1] = 'tarta';
  }
  return order;
}

function pickRoundKindForLevel(roundIdx: number, level: number): RoundKind {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv === 3 || safeLv >= 6) {
    // Niveles 3 (Defensa Nocturna) y 6 (Gran Final): alterna horneado, combo y alerta de ladrón nocturno
    const mod = roundIdx % 3;
    if (mod === 0) return 'precision_bake';
    if (mod === 1) return 'combo_order';
    return 'thief_defense';
  }
  return roundIdx % 2 === 0 ? 'precision_bake' : 'combo_order';
}

interface PrecisionWindow {
  goldenMin: number;
  goldenMax: number;
  perfectMin: number;
  perfectMax: number;
}

function createPrecisionWindow(level: number): PrecisionWindow {
  const safeLv = Math.max(1, Math.floor(level));
  const halfGolden = Math.max(4.5, 10 - (safeLv - 1) * 1.1);
  const perfectRadius = Math.max(2.2, 4.5 - (safeLv - 1) * 0.45);
  const minCenter = Math.round(54 + halfGolden);
  const maxCenter = Math.round(91 - halfGolden);
  const center =
    safeLv <= 1
      ? 72
      : Math.round(
          minCenter + Math.random() * Math.max(4, maxCenter - minCenter),
        );
  const goldenMin = Math.max(44, Math.round(center - halfGolden));
  const goldenMax = Math.min(93, Math.round(center + halfGolden));
  const exactCenter = Math.round((goldenMin + goldenMax) / 2);
  const perfectMin = Math.max(goldenMin, Math.round(exactCenter - perfectRadius));
  const perfectMax = Math.min(goldenMax, Math.round(exactCenter + perfectRadius));
  return { goldenMin, goldenMax, perfectMin, perfectMax };
}

export const CulinaryDuelModal: React.FC<CulinaryDuelModalProps> = ({
  challenge,
  accountId = 'guest',
  playerBakeryName = 'Miga Mía',
  playerFullTag = 'Miga Mía#0000',
  customRival = null,
  playerRankedStats,
  onRankedStatsUpdated,
  existingFriendUids,
  onFriendAdded,
  autoStartFromLobby = false,
  vipEmotesUnlocked = false,
  vipDuelEffectId = null,
  onWin,
  onLose,
  onDefeatContinue,
  onAdRetry,
  onVictoryCelebration,
  onNewChallenge,
  onFindNewRival,
  onReturnToLobby,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const baseDuelText = getCityDuelText(challenge, lang);
  const duelText = customRival
    ? {
        ...baseDuelText,
        rivalName: customRival.bakeryName,
        challengeTitle: customRival.modeTitle
          ? `${customRival.modeTitle} vs ${customRival.fullTag}`
          : lang === 'en'
            ? `Chef-vs-Chef Duel vs ${customRival.fullTag}`
            : `Duelo Chef-vs-Chef vs ${customRival.fullTag}`,
      }
    : baseDuelText;
  const rivalFullTagLabel = customRival ? customRival.fullTag : duelText.rivalName;
  const locale = lang === 'en' ? 'en-US' : 'es-ES';
  const duelCopyRef = useRef(text.duel);
  duelCopyRef.current = text.duel;
  const onLoseRef = useRef(onLose);
  onLoseRef.current = onLose;
  const onVictoryCelebrationRef = useRef(onVictoryCelebration);
  onVictoryCelebrationRef.current = onVictoryCelebration;
  const onRankedStatsUpdatedRef = useRef(onRankedStatsUpdated);
  onRankedStatsUpdatedRef.current = onRankedStatsUpdated;
  const lossReportedRef = useRef(false);
  const winCelebratedRef = useRef(false);

  const totalDuration = Math.max(150, customRival?.durationSecOverride ?? 180);
  const effectiveRivalTargetScore = Math.max(
    1350,
    Math.round(1350 + (Math.max(1, challenge.fromLevel) - 1) * 145),
  );
  const comboRoundLimit =
    challenge.fromLevel >= 2
      ? Math.max(4.4, 8.0 - (challenge.fromLevel - 2) * 0.72)
      : 0;
  const [duelStage, setDuelStage] = useState<DuelStage>(
    autoStartFromLobby ? 'active' : 'briefing',
  );
  const [duelAttempt, setDuelAttempt] = useState<number>(1);
  const [timeLeft, setTimeLeft] = useState<number>(totalDuration);
  const [timeRatio, setTimeRatio] = useState<number>(1);
  const [finishReason, setFinishReason] = useState<FinishReason>('defeat');
  const [timeRemainingAtFinish, setTimeRemainingAtFinish] = useState<number>(0);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [rivalScore, setRivalScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [challengesWon, setChallengesWon] = useState<number>(0);
  const [minigameStageIdx, setMinigameStageIdx] = useState<number>(0);
  const [completedMinigameResults, setCompletedMinigameResults] = useState<
    DuelMinigameRoundResult[]
  >([]);
  const [minigameBreakdown, setMinigameBreakdown] = useState<DuelStageBreakdownItem[]>([]);
  const [cupPointsAwarded, setCupPointsAwarded] = useState<{
    pointsEarned: number;
    totalCupPoints: number;
    duelsPlayed: number;
  } | null>(null);
  const [finalSummary, setFinalSummary] = useState<ChefDuelFinalSummary | null>(null);
  const [rankedDelta, setRankedDelta] = useState<RankedDuelDeltaResult | null>(null);
  const [isAddingRivalFriend, setIsAddingRivalFriend] = useState(false);
  const [rivalAddedAsFriend, setRivalAddedAsFriend] = useState(false);
  const [firestoreSaveState, setFirestoreSaveState] = useState<
    'idle' | 'saving' | 'saved_cloud' | 'saved_local' | 'error'
  >('idle');

  const activeDishPool = getDishPoolForLevel(challenge.fromLevel);
  const activeBakeDishes = getBakeDishesForLevel(challenge.fromLevel);
  const thiefRoundLimit = challenge.fromLevel >= 6 ? 2.6 : 3.2;

  // Estado legado mantenido por compatibilidad de hooks internos
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [roundKind, setRoundKind] = useState<RoundKind>('precision_bake');
  const [bakeTargetDish, setBakeTargetDish] = useState<DishOption>(
    () => activeBakeDishes[0] ?? DISH_OPTIONS[0],
  );
  const [precisionWindow, setPrecisionWindow] = useState<PrecisionWindow>(() =>
    createPrecisionWindow(challenge.fromLevel),
  );
  const [heatPct, setHeatPct] = useState<number>(0);
  const [comboOrder, setComboOrder] = useState<DishOption['id'][]>(() =>
    generateComboOrder(challenge.fromLevel),
  );
  const [comboCursor, setComboCursor] = useState<number>(0);
  const [comboTimeRatio, setComboTimeRatio] = useState<number>(1);
  const [comboTimeLeftSec, setComboTimeLeftSec] = useState<number>(comboRoundLimit);
  const [thiefSpotIdx, setThiefSpotIdx] = useState<number>(1);
  const [thiefTimeRatio, setThiefTimeRatio] = useState<number>(1);
  const [thiefTimeLeftSec, setThiefTimeLeftSec] = useState<number>(thiefRoundLimit);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'great' | 'ok' | 'bad';
    seq: number;
  } | null>(null);
  const [roundLocked, setRoundLocked] = useState<boolean>(false);
  const [playerEmoteBubble, setPlayerEmoteBubble] = useState<ActiveEmoteBubble | null>(null);
  const [rivalEmoteBubble, setRivalEmoteBubble] = useState<ActiveEmoteBubble | null>(null);
  const [emoteCooldownUntilMs, setEmoteCooldownUntilMs] = useState<number>(0);

  const [liveRoomSnapshot, setLiveRoomSnapshot] = useState<DuelRoomState | null>(null);
  const [isSelfOffline, setIsSelfOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const [rivalDisconnectState, setRivalDisconnectState] = useState<{
    disconnected: boolean;
    graceRemainingSec: number;
    justReconnected: boolean;
  }>({ disconnected: false, graceRemainingSec: 20, justReconnected: false });

  const [goldenFxBurstId, setGoldenFxBurstId] = useState<number>(0);
  const goldenFxTimerRef = useRef<number | null>(null);
  const heatRef = useRef<number>(0);
  const roundLockedRef = useRef<boolean>(false);
  const nextRoundTimerRef = useRef<number | null>(null);
  const playerBubbleTimerRef = useRef<number | null>(null);
  const rivalBubbleTimerRef = useRef<number | null>(null);
  const rivalAutoEmoteTimerRef = useRef<number | null>(null);
  const seenEmoteIdsRef = useRef<Set<string>>(new Set());
  const emoteMountTsRef = useRef<number>(Date.now());
  const timeLeftRef = useRef<number>(totalDuration);
  const lastWarningTickSecRef = useRef<number | null>(null);
  const forfeitHandledRef = useRef<boolean>(false);
  const prevRivalDisconnectedRef = useRef<boolean>(false);
  const reconnectedBannerTimerRef = useRef<number | null>(null);
  const playerScoreRef = useRef<number>(0);
  const rivalScoreRef = useRef<number>(0);
  const feedbackSeqRef = useRef<number>(0);
  const roundStartTsRef = useRef<number>(performance.now());
  const roundWrongIngredientsRef = useRef<number>(0);
  const deliverySamplesRef = useRef<DuelOrderDeliverySample[]>([]);
  const summaryComputedRef = useRef<boolean>(false);

  const triggerEmoteBubble = useCallback(
    (side: 'player' | 'rival', emoteId: DuelEmoteId, customId?: string) => {
      const bubble: ActiveEmoteBubble = {
        id: customId ?? `${side}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        emoteId,
        receivedAt: Date.now(),
      };
      if (side === 'player') {
        if (playerBubbleTimerRef.current !== null) {
          window.clearTimeout(playerBubbleTimerRef.current);
        }
        setPlayerEmoteBubble(bubble);
        playerBubbleTimerRef.current = window.setTimeout(() => {
          setPlayerEmoteBubble((curr) => (curr?.id === bubble.id ? null : curr));
          playerBubbleTimerRef.current = null;
        }, 2800);
      } else {
        if (rivalBubbleTimerRef.current !== null) {
          window.clearTimeout(rivalBubbleTimerRef.current);
        }
        setRivalEmoteBubble(bubble);
        rivalBubbleTimerRef.current = window.setTimeout(() => {
          setRivalEmoteBubble((curr) => (curr?.id === bubble.id ? null : curr));
          rivalBubbleTimerRef.current = null;
        }, 2800);
      }
    },
    [],
  );

  // Suscripción en tiempo real a reacciones/emotes de Firestore en salas PvP en vivo
  useEffect(() => {
    const roomId = customRival?.roomId;
    if (duelStage !== 'active' || !roomId) return;
    emoteMountTsRef.current = Date.now();
    const selfUid = accountId || 'guest';

    const unsub = multiplayerDuelService.subscribeToDuelEmotes(roomId, (events) => {
      for (const ev of events) {
        if (seenEmoteIdsRef.current.has(ev.emoteEventId)) continue;
        seenEmoteIdsRef.current.add(ev.emoteEventId);
        if (ev.sentAtMs < emoteMountTsRef.current - 4000) continue;
        if (ev.senderUid === selfUid) continue;
        soundEngine.playUiTap();
        triggerEmoteBubble('rival', ev.emoteId, ev.emoteEventId);
      }
    });
    return () => unsub();
  }, [duelStage, customRival?.roomId, accountId, triggerEmoteBubble]);

  // Manejo de desconexión/reconexión en tiempo real (latidos cada 6s + margen de 20s) para duelos PvP en la nube
  const isLiveCloudDuel = Boolean(
    customRival?.roomId && !customRival.isGhostChef && customRival.isLiveCloudRoom !== false,
  );
  const resolvedSelfRole: 'host' | 'guest' = customRival?.liveRoomRole ?? 'host';

  useEffect(() => {
    const roomId = customRival?.roomId;
    if (!isLiveCloudDuel || !roomId || duelStage !== 'active') return;

    forfeitHandledRef.current = false;
    prevRivalDisconnectedRef.current = false;

    saveActiveDuelRoomPointer(accountId ?? null, roomId, resolvedSelfRole);
    void multiplayerDuelService.sendRoomHeartbeat(roomId, resolvedSelfRole);

    const unsubRoom = multiplayerDuelService.subscribeToDuelRoom(roomId, (nextRoom) => {
      if (nextRoom) {
        setLiveRoomSnapshot(nextRoom);
      }
    });

    const heartbeatTimer = window.setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        void multiplayerDuelService.sendRoomHeartbeat(roomId, resolvedSelfRole);
      }
    }, DUEL_HEARTBEAT_INTERVAL_MS);

    const handleOffline = () => {
      setIsSelfOffline(true);
      void multiplayerDuelService.markParticipantDisconnected(roomId, resolvedSelfRole);
    };
    const handleOnline = () => {
      setIsSelfOffline(false);
      void multiplayerDuelService.sendRoomHeartbeat(roomId, resolvedSelfRole);
    };
    const handlePageHide = () => {
      void multiplayerDuelService.markParticipantDisconnected(roomId, resolvedSelfRole);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void multiplayerDuelService.markParticipantDisconnected(roomId, resolvedSelfRole);
      } else if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        setIsSelfOffline(false);
        void multiplayerDuelService.sendRoomHeartbeat(roomId, resolvedSelfRole);
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubRoom();
      window.clearInterval(heartbeatTimer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isLiveCloudDuel, customRival?.roomId, duelStage, accountId, resolvedSelfRole]);

  // Evaluación cada 1s del margen de reconexión de 20s en duelos en vivo
  useEffect(() => {
    const roomId = customRival?.roomId;
    if (!isLiveCloudDuel || !roomId || duelStage !== 'active' || !liveRoomSnapshot) return;
    const selfUid = accountId || 'guest';

    const evaluate = () => {
      if (forfeitHandledRef.current) return;

      if (liveRoomSnapshot.forfeitWinnerUid) {
        forfeitHandledRef.current = true;
        clearActiveDuelRoomPointer(accountId ?? null);
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        setTimeRemainingAtFinish(Math.max(0, timeLeftRef.current));
        setFinishReason(
          liveRoomSnapshot.forfeitWinnerUid === selfUid ? 'opponent_forfeit' : 'defeat',
        );
        setDuelStage('finished');
        return;
      }

      if (liveRoomSnapshot.status === 'cancelled') {
        forfeitHandledRef.current = true;
        clearActiveDuelRoomPointer(accountId ?? null);
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        setTimeRemainingAtFinish(Math.max(0, timeLeftRef.current));
        setFinishReason('opponent_forfeit');
        setDuelStage('finished');
        return;
      }

      const evalState = evaluateRoomDisconnectState(liveRoomSnapshot, selfUid, Date.now());
      if (prevRivalDisconnectedRef.current && !evalState.rivalDisconnected) {
        if (reconnectedBannerTimerRef.current !== null) {
          window.clearTimeout(reconnectedBannerTimerRef.current);
        }
        setRivalDisconnectState({
          disconnected: false,
          graceRemainingSec: 20,
          justReconnected: true,
        });
        soundEngine.playUiTap();
        reconnectedBannerTimerRef.current = window.setTimeout(() => {
          setRivalDisconnectState((prev) => ({ ...prev, justReconnected: false }));
          reconnectedBannerTimerRef.current = null;
        }, 3200);
      } else {
        setRivalDisconnectState((prev) => ({
          disconnected: evalState.rivalDisconnected,
          graceRemainingSec: evalState.rivalGraceRemainingSec,
          justReconnected: evalState.rivalDisconnected ? false : prev.justReconnected,
        }));
      }
      prevRivalDisconnectedRef.current = evalState.rivalDisconnected;

      if (evalState.rivalForfeitedByTimeout && !forfeitHandledRef.current) {
        forfeitHandledRef.current = true;
        clearActiveDuelRoomPointer(accountId ?? null);
        void multiplayerDuelService.closeRoomWithForfeit(roomId, selfUid);
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        setTimeRemainingAtFinish(Math.max(0, timeLeftRef.current));
        setFinishReason('opponent_forfeit');
        setDuelStage('finished');
      }
    };

    evaluate();
    const timer = window.setInterval(evaluate, 1000);
    return () => window.clearInterval(timer);
  }, [isLiveCloudDuel, customRival?.roomId, duelStage, liveRoomSnapshot, accountId]);

  const handleSendDuelEmote = useCallback(
    (emoteId: DuelEmoteId) => {
      if (duelStage !== 'active') return;
      const now = Date.now();
      if (now < emoteCooldownUntilMs) return;

      setEmoteCooldownUntilMs(now + 3500);
      soundEngine.playUiTap();
      triggerEmoteBubble('player', emoteId);

      const roomId = customRival?.roomId;
      const isLiveRemoteRival = Boolean(
        roomId && customRival && !customRival.uid.startsWith('community_'),
      );
      if (roomId) {
        void multiplayerDuelService.sendDuelEmote(roomId, emoteId);
      }

      // En duelos contra maestros de ciudad o comunidad local, el rival responde de forma contextual
      if (!isLiveRemoteRival && Math.random() < 0.65) {
        if (rivalAutoEmoteTimerRef.current !== null) {
          window.clearTimeout(rivalAutoEmoteTimerRef.current);
        }
        const replyPool: DuelEmoteId[] =
          emoteId === 'burning'
            ? ['hurry', 'fire_icon', 'golden_point']
            : emoteId === 'golden_point'
              ? ['good_bread', 'croissant_icon', 'fire_icon']
              : [...VALID_DUEL_EMOTE_IDS];
        const chosen = replyPool[Math.floor(Math.random() * replyPool.length)] ?? 'good_bread';
        const delayMs = 1150 + Math.floor(Math.random() * 1100);
        rivalAutoEmoteTimerRef.current = window.setTimeout(() => {
          triggerEmoteBubble('rival', chosen);
          rivalAutoEmoteTimerRef.current = null;
        }, delayMs);
      }
    },
    [duelStage, emoteCooldownUntilMs, customRival, triggerEmoteBubble],
  );

  const { goldenMin, goldenMax, perfectMin, perfectMax } = precisionWindow;

  const pushFeedback = useCallback(
    (msg: string, tone: 'great' | 'ok' | 'bad') => {
      feedbackSeqRef.current += 1;
      setFeedback({ text: msg, tone: feedbackSeqRef.current > 0 ? tone : tone, seq: feedbackSeqRef.current });
    },
    [],
  );

  const recordOrderDeliverySample = useCallback((sample: DuelOrderDeliverySample) => {
    deliverySamplesRef.current = [...deliverySamplesRef.current, sample];
  }, []);

  const startNextRound = useCallback(
    (nextIdx: number) => {
      const nextKind = pickRoundKindForLevel(nextIdx, challenge.fromLevel);
      const bakePool = getBakeDishesForLevel(challenge.fromLevel);
      setRoundIndex(nextIdx);
      setRoundKind(nextKind);
      setFeedback(null);
      roundLockedRef.current = false;
      setRoundLocked(false);
      roundStartTsRef.current = performance.now();
      roundWrongIngredientsRef.current = 0;

      if (nextKind === 'precision_bake') {
        heatRef.current = 0;
        setHeatPct(0);
        setPrecisionWindow(createPrecisionWindow(challenge.fromLevel));
        setBakeTargetDish(bakePool[Math.floor(Math.random() * bakePool.length)] ?? DISH_OPTIONS[0]);
      } else if (nextKind === 'combo_order') {
        setComboOrder(generateComboOrder(challenge.fromLevel));
        setComboCursor(0);
        setComboTimeRatio(1);
        setComboTimeLeftSec(comboRoundLimit);
      } else {
        setThiefSpotIdx(Math.floor(Math.random() * 3));
        setThiefTimeRatio(1);
        setThiefTimeLeftSec(thiefRoundLimit);
      }
    },
    [challenge.fromLevel, comboRoundLimit, thiefRoundLimit],
  );

  const launchActiveDuel = useCallback(
    (isRetry: boolean) => {
      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
        nextRoundTimerRef.current = null;
      }
      lossReportedRef.current = false;
      winCelebratedRef.current = false;
      summaryComputedRef.current = false;
      playerScoreRef.current = 0;
      rivalScoreRef.current = 0;
      timeLeftRef.current = totalDuration;
      heatRef.current = 0;
      roundLockedRef.current = false;
      roundStartTsRef.current = performance.now();
      roundWrongIngredientsRef.current = 0;
      deliverySamplesRef.current = [];
      const bakePool = getBakeDishesForLevel(challenge.fromLevel);

      setFinalSummary(null);
      setRankedDelta(null);
      setFirestoreSaveState('idle');
      setPlayerScore(0);
      setRivalScore(0);
      setStreak(0);
      setBestStreak(0);
      setChallengesWon(0);
      setMinigameStageIdx(0);
      setCompletedMinigameResults([]);
      setMinigameBreakdown([]);
      setCupPointsAwarded(null);
      setTimeLeft(totalDuration);
      setTimeRatio(1);
      setTimeRemainingAtFinish(0);
      setFinishReason('defeat');
      setRoundIndex(0);
      setRoundKind('precision_bake');
      setHeatPct(0);
      setPrecisionWindow(createPrecisionWindow(challenge.fromLevel));
      setBakeTargetDish(bakePool[Math.floor(Math.random() * bakePool.length)] ?? DISH_OPTIONS[0]);
      setComboOrder(generateComboOrder(challenge.fromLevel));
      setComboCursor(0);
      setComboTimeRatio(1);
      setComboTimeLeftSec(comboRoundLimit);
      setThiefSpotIdx(Math.floor(Math.random() * 3));
      setThiefTimeRatio(1);
      setThiefTimeLeftSec(thiefRoundLimit);
      setFeedback(null);
      setRoundLocked(false);
      if (isRetry) {
        setDuelAttempt((n) => n + 1);
      }
      soundEngine.playBakeStart();
      setDuelStage('active');
    },
    [challenge.fromLevel, totalDuration, comboRoundLimit, thiefRoundLimit],
  );

  const handleTenMinigameComplete = useCallback(
    (result: DuelMinigameRoundResult) => {
      if (roundLockedRef.current || duelStage !== 'active') return;
      roundLockedRef.current = true;
      setRoundLocked(true);

      const isGood = result.tone === 'great' || result.tone === 'ok';
      const nextStreak = isGood ? streak + 1 : 0;
      const mult = nextStreak >= 2 ? 1 + Math.min(0.35, (nextStreak - 1) * 0.07) : 1;
      const earnedPts = Math.max(25, Math.round(result.points * mult));

      const nextPlayerScore = playerScoreRef.current + earnedPts;
      playerScoreRef.current = nextPlayerScore;
      setPlayerScore(nextPlayerScore);
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      if (isGood) {
        setChallengesWon((c) => c + 1);
      }

      setCompletedMinigameResults((prev) => [...prev, result]);
      recordOrderDeliverySample({
        roundIndex: result.stageNumber - 1,
        kind:
          result.minigameId === 'oven_temp_bake' || result.minigameId === 'express_bake_rush'
            ? 'precision_bake'
            : 'combo_order',
        elapsedSec: result.elapsedSec,
        timeLimitSec: result.timeLimitSec,
        correctIngredients: result.correctIngredients,
        wrongIngredients: result.wrongIngredients,
        completedSteps: result.completedSteps,
        totalSteps: result.totalSteps,
        bakeGrade: result.bakeGrade,
        heatPct: result.heatPct,
        goldenMin: result.goldenMin,
        goldenMax: result.goldenMax,
        perfectMin: result.perfectMin,
        perfectMax: result.perfectMax,
        finishingAccuracyPct: result.finishingAccuracyPct,
      });

      // Avance acumulado del rival por ronda para mantener un marcador tenso durante los 10 minijuegos
      const stageTargetShare = Math.round(
        (effectiveRivalTargetScore / DUEL_TEN_MINIGAMES_CATALOG.length) *
          (0.86 + Math.random() * 0.28),
      );
      const nextRival = Math.min(
        effectiveRivalTargetScore,
        Math.max(rivalScoreRef.current, Math.round((result.stageNumber / 10) * effectiveRivalTargetScore * 0.92)),
      );
      rivalScoreRef.current = Math.min(
        effectiveRivalTargetScore,
        Math.max(nextRival, rivalScoreRef.current + Math.round(stageTargetShare * 0.35)),
      );
      setRivalScore(rivalScoreRef.current);

      const reactionSec = Number(
        Math.max(
          0.35,
          result.elapsedSec / Math.max(1, result.completedSteps || result.totalSteps || 1),
        ).toFixed(2),
      );
      const stageWinner: 'player' | 'rival' | 'tie' =
        earnedPts > stageTargetShare
          ? 'player'
          : earnedPts < stageTargetShare
            ? 'rival'
            : 'tie';
      setMinigameBreakdown((prev) => [
        ...prev,
        {
          stageNumber: result.stageNumber,
          minigameId: result.minigameId,
          playerPoints: earnedPts,
          rivalPoints: stageTargetShare,
          winner: stageWinner,
          reactionSec,
          accuracyPct: Math.round(result.finishingAccuracyPct),
          tone: result.tone,
        },
      ]);

      if (stageWinner === 'player' && vipDuelEffectId === 'vip_fx_golden_confetti') {
        setGoldenFxBurstId((n) => n + 1);
        if (goldenFxTimerRef.current !== null) {
          window.clearTimeout(goldenFxTimerRef.current);
        }
        goldenFxTimerRef.current = window.setTimeout(() => {
          setGoldenFxBurstId(0);
          goldenFxTimerRef.current = null;
        }, 1050);
      }

      pushFeedback(
        nextStreak >= 2
          ? `${result.feedbackText} (×${mult.toFixed(2)})`
          : result.feedbackText,
        result.tone,
      );

      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
      }

      const isFinalStage = minigameStageIdx + 1 >= DUEL_TEN_MINIGAMES_CATALOG.length;
      nextRoundTimerRef.current = window.setTimeout(() => {
        if (isFinalStage) {
          const speedBonus = Math.min(180, Math.round(timeLeftRef.current * 1.4));
          const finalPlayer = playerScoreRef.current + speedBonus;
          playerScoreRef.current = finalPlayer;
          setPlayerScore(finalPlayer);
          rivalScoreRef.current = effectiveRivalTargetScore;
          setRivalScore(effectiveRivalTargetScore);
          setTimeRemainingAtFinish(Math.max(0, timeLeftRef.current));
          setFinishReason(finalPlayer >= effectiveRivalTargetScore ? 'goal_reached' : 'defeat');
          setDuelStage('finished');
        } else {
          setMinigameStageIdx((idx) => idx + 1);
          setFeedback(null);
          roundLockedRef.current = false;
          setRoundLocked(false);
        }
      }, 720);
    },
    [
      duelStage,
      streak,
      minigameStageIdx,
      effectiveRivalTargetScore,
      recordOrderDeliverySample,
      pushFeedback,
      vipDuelEffectId,
    ],
  );

  const reportLossOnce = useCallback(() => {
    if (!lossReportedRef.current) {
      lossReportedRef.current = true;
      onLoseRef.current();
    }
  }, []);

  useEffect(() => {
    return () => {
      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
      }
      if (playerBubbleTimerRef.current !== null) {
        window.clearTimeout(playerBubbleTimerRef.current);
      }
      if (rivalBubbleTimerRef.current !== null) {
        window.clearTimeout(rivalBubbleTimerRef.current);
      }
      if (rivalAutoEmoteTimerRef.current !== null) {
        window.clearTimeout(rivalAutoEmoteTimerRef.current);
      }
      if (reconnectedBannerTimerRef.current !== null) {
        window.clearTimeout(reconnectedBannerTimerRef.current);
      }
    };
  }, []);

  // Reloj del duelo extendido (2:30-3:30 min) y avance continuo del rival
  useEffect(() => {
    if (duelStage !== 'active') return;
    const startTs = performance.now();
    let hiddenStartTs: number | null = document.hidden ? startTs : null;
    let totalPausedMs = 0;

    const onVisibilityChange = () => {
      const now = performance.now();
      if (document.hidden) {
        if (hiddenStartTs === null) {
          hiddenStartTs = now;
        }
      } else if (hiddenStartTs !== null) {
        totalPausedMs += now - hiddenStartTs;
        hiddenStartTs = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intervalId = window.setInterval(() => {
      if (document.hidden || hiddenStartTs !== null) return;
      const elapsed = Math.max(0, (performance.now() - startTs - totalPausedMs) / 1000);
      const remaining = Math.max(0, totalDuration - elapsed);
      const nextSeconds = Math.ceil(remaining);
      timeLeftRef.current = nextSeconds;
      setTimeLeft(nextSeconds);
      setTimeRatio(Math.max(0, Math.min(1, remaining / totalDuration)));

      if (nextSeconds <= 10 && nextSeconds > 0 && lastWarningTickSecRef.current !== nextSeconds) {
        lastWarningTickSecRef.current = nextSeconds;
        soundEngine.playTimeWarningTick(nextSeconds <= 5);
      } else if (nextSeconds > 10) {
        lastWarningTickSecRef.current = null;
      }

      const ratio = Math.min(1, elapsed / totalDuration);
      const wave = Math.sin(ratio * Math.PI * 10) * 32;
      const expectedRival = Math.min(
        effectiveRivalTargetScore,
        Math.max(
          rivalScoreRef.current,
          Math.round(effectiveRivalTargetScore * ratio + (ratio > 0.05 && ratio < 0.96 ? wave : 0)),
        ),
      );
      rivalScoreRef.current = expectedRival;
      setRivalScore(expectedRival);

      if (remaining <= 0) {
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        rivalScoreRef.current = effectiveRivalTargetScore;
        setRivalScore(effectiveRivalTargetScore);
        setTimeRemainingAtFinish(0);
        setFinishReason(
          playerScoreRef.current >= effectiveRivalTargetScore ? 'beat_rival' : 'defeat',
        );
        setDuelStage('finished');
      }
    }, 120);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [duelStage, duelAttempt, totalDuration, effectiveRivalTargetScore]);

  const scheduleNextRound = useCallback(
    (delayMs: number) => {
      roundLockedRef.current = true;
      setRoundLocked(true);
      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
      }
      nextRoundTimerRef.current = window.setTimeout(() => {
        startNextRound(roundIndex + 1);
      }, delayMs);
    },
    [roundIndex, startNextRound],
  );

  // Desactivar loop legado mientras opera el modo extendido de 10 minijuegos
  useEffect(() => {
    if (true || duelStage !== 'active' || roundKind !== 'precision_bake' || roundLocked) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();
    // Velocidad progresiva por nivel (%/seg) + aceleración sutil tras el 45% en niveles altos
    const baseRatePerSec = 42 + Math.min(34, (challenge.fromLevel - 1) * 6.5);
    const highHeatBoost =
      challenge.fromLevel >= 3
        ? 1 + Math.min(0.28, (challenge.fromLevel - 2) * 0.06)
        : 1;

    const step = (now: number) => {
      if (document.hidden) {
        frameId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (roundLockedRef.current) return;

      const curRate =
        heatRef.current >= 45 ? baseRatePerSec * highHeatBoost : baseRatePerSec;
      const nextVal = Math.min(100, heatRef.current + curRate * dt);
      heatRef.current = nextVal;
      setHeatPct(nextVal);

      if (nextVal >= 100) {
        soundEngine.playCustomerUnhappy();
        setStreak(0);
        const burnedElapsed = Math.max(
          0.3,
          (performance.now() - roundStartTsRef.current) / 1000,
        );
        recordOrderDeliverySample({
          roundIndex,
          kind: 'precision_bake',
          elapsedSec: burnedElapsed,
          timeLimitSec: 3.5,
          correctIngredients: 0,
          wrongIngredients: 1,
          completedSteps: 0,
          totalSteps: 1,
          bakeGrade: 'burned',
          heatPct: 100,
          goldenMin,
          goldenMax,
          perfectMin,
          perfectMax,
        });
        const nextScore = Math.max(
          0,
          playerScoreRef.current - DUEL_SCORING_WEIGHTS.BURNED_OR_TIMEOUT_PENALTY,
        );
        playerScoreRef.current = nextScore;
        setPlayerScore(nextScore);
        pushFeedback(
          `${duelCopyRef.current.burnedMsg} (-${DUEL_SCORING_WEIGHTS.BURNED_OR_TIMEOUT_PENALTY} pts)`,
          'bad',
        );
        scheduleNextRound(460);
        return;
      }

      frameId = requestAnimationFrame(step);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frameId) {
          cancelAnimationFrame(frameId);
          frameId = 0;
        }
      } else if (!roundLockedRef.current && frameId === 0) {
        lastTime = performance.now();
        frameId = requestAnimationFrame(step);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!document.hidden) {
      frameId = requestAnimationFrame(step);
    }
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cancelAnimationFrame(frameId);
    };
  }, [
    duelStage,
    roundKind,
    roundLocked,
    roundIndex,
    goldenMin,
    goldenMax,
    perfectMin,
    perfectMax,
    challenge.fromLevel,
    scheduleNextRound,
    pushFeedback,
    recordOrderDeliverySample,
  ]);

  // Desactivar reloj legado de combo mientras opera la suite de 10 minijuegos
  useEffect(() => {
    if (
      true ||
      duelStage !== 'active' ||
      roundKind !== 'combo_order' ||
      roundLocked ||
      comboRoundLimit <= 0
    ) {
      return;
    }

    const startTs = performance.now();
    let hiddenStart: number | null = document.hidden ? startTs : null;
    let pausedMs = 0;

    const onVisibility = () => {
      const now = performance.now();
      if (document.hidden) {
        if (hiddenStart === null) hiddenStart = now;
      } else if (hiddenStart !== null) {
        pausedMs += now - hiddenStart;
        hiddenStart = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const intervalId = window.setInterval(() => {
      if (document.hidden || hiddenStart !== null || roundLockedRef.current) return;
      const elapsed = Math.max(0, (performance.now() - startTs - pausedMs) / 1000);
      const left = Math.max(0, comboRoundLimit - elapsed);
      setComboTimeLeftSec(left);
      setComboTimeRatio(Math.max(0, Math.min(1, left / comboRoundLimit)));

      if (left <= 0) {
        soundEngine.playCustomerUnhappy();
        setStreak(0);
        recordOrderDeliverySample({
          roundIndex,
          kind: 'combo_order',
          elapsedSec: comboRoundLimit,
          timeLimitSec: comboRoundLimit,
          correctIngredients: comboCursor,
          wrongIngredients: roundWrongIngredientsRef.current + 1,
          completedSteps: comboCursor,
          totalSteps: comboOrder.length,
          bakeGrade: 'not_applicable',
        });
        const nextScore = Math.max(
          0,
          playerScoreRef.current - DUEL_SCORING_WEIGHTS.BURNED_OR_TIMEOUT_PENALTY,
        );
        playerScoreRef.current = nextScore;
        setPlayerScore(nextScore);
        pushFeedback(
          `${duelCopyRef.current.comboTimeoutMsg} (-${DUEL_SCORING_WEIGHTS.BURNED_OR_TIMEOUT_PENALTY} pts)`,
          'bad',
        );
        scheduleNextRound(460);
      }
    }, 80);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [
    duelStage,
    roundKind,
    roundLocked,
    roundIndex,
    comboRoundLimit,
    comboCursor,
    comboOrder.length,
    scheduleNextRound,
    pushFeedback,
    recordOrderDeliverySample,
  ]);

  // Desactivar reloj legado de alerta antirrobo mientras opera la suite de 10 minijuegos
  useEffect(() => {
    if (true || duelStage !== 'active' || roundKind !== 'thief_defense' || roundLocked) {
      return;
    }

    const startTs = performance.now();
    let hiddenStart: number | null = document.hidden ? startTs : null;
    let pausedMs = 0;

    const onVisibility = () => {
      const now = performance.now();
      if (document.hidden) {
        if (hiddenStart === null) hiddenStart = now;
      } else if (hiddenStart !== null) {
        pausedMs += now - hiddenStart;
        hiddenStart = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const intervalId = window.setInterval(() => {
      if (document.hidden || hiddenStart !== null || roundLockedRef.current) return;
      const elapsed = Math.max(0, (performance.now() - startTs - pausedMs) / 1000);
      const left = Math.max(0, thiefRoundLimit - elapsed);
      setThiefTimeLeftSec(left);
      setThiefTimeRatio(Math.max(0, Math.min(1, left / thiefRoundLimit)));

      if (left <= 0) {
        soundEngine.playCustomerUnhappy();
        setStreak(0);
        recordOrderDeliverySample({
          roundIndex,
          kind: 'thief_defense',
          elapsedSec: thiefRoundLimit,
          timeLimitSec: thiefRoundLimit,
          correctIngredients: 0,
          wrongIngredients: roundWrongIngredientsRef.current + 1,
          completedSteps: 0,
          totalSteps: 1,
          bakeGrade: 'not_applicable',
        });
        const nextScore = Math.max(0, playerScoreRef.current - 35);
        playerScoreRef.current = nextScore;
        setPlayerScore(nextScore);
        pushFeedback(
          lang === 'en' ? 'Prowler escaped! -35 pts' : '¡El ladrón escapó! -35 pts',
          'bad',
        );
        scheduleNextRound(460);
      }
    }, 70);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [
    duelStage,
    roundKind,
    roundLocked,
    roundIndex,
    thiefRoundLimit,
    lang,
    scheduleNextRound,
    pushFeedback,
    recordOrderDeliverySample,
  ]);

  const handlePullFromOven = useCallback(() => {
    if (duelStage !== 'active' || roundKind !== 'precision_bake' || roundLockedRef.current) {
      return;
    }

    const val = heatRef.current;
    const elapsedSec = Math.max(0.25, (performance.now() - roundStartTsRef.current) / 1000);
    let basePoints = 0;
    let nextStreak = streak;
    let msg = '';
    let tone: 'great' | 'ok' | 'bad' = 'ok';
    let bakeGrade: DuelOrderDeliverySample['bakeGrade'] = 'golden';

    if (val >= perfectMin && val <= perfectMax) {
      nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      basePoints = Math.round(185 * mult);
      msg = duelCopyRef.current.perfectMsg.replace('{pts}', String(basePoints));
      tone = 'great';
      bakeGrade = 'perfect_golden';
      soundEngine.playGoldenTicket();
      setChallengesWon((c) => c + 1);
    } else if (val >= goldenMin && val <= goldenMax) {
      nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      basePoints = Math.round(125 * mult);
      msg = duelCopyRef.current.goldenMsg.replace('{pts}', String(basePoints));
      tone = 'ok';
      bakeGrade = 'golden';
      soundEngine.playOvenDing();
      setChallengesWon((c) => c + 1);
    } else if (val < goldenMin) {
      nextStreak = 0;
      const distBelowRatio = Math.max(0, Math.min(1, (goldenMin - val) / Math.max(1, goldenMin)));
      basePoints = Math.max(5, Math.round((1 - distBelowRatio * 0.85) * 42));
      msg = duelCopyRef.current.rawMsg.replace('{pts}', String(basePoints));
      tone = 'bad';
      bakeGrade = 'underbaked';
      soundEngine.playBakeStart();
    } else {
      nextStreak = 0;
      const distAboveRatio = Math.max(
        0,
        Math.min(1, (val - goldenMax) / Math.max(1, 100 - goldenMax)),
      );
      basePoints = Math.max(4, Math.round((1 - distAboveRatio * 0.88) * 36));
      msg = duelCopyRef.current.overbakedMsg.replace('{pts}', String(basePoints));
      tone = 'bad';
      bakeGrade = 'overbaked';
      soundEngine.playCustomerUnhappy();
    }

    recordOrderDeliverySample({
      roundIndex,
      kind: 'precision_bake',
      elapsedSec,
      timeLimitSec: 3.5,
      correctIngredients: bakeGrade === 'perfect_golden' || bakeGrade === 'golden' ? 1 : 0,
      wrongIngredients: bakeGrade === 'underbaked' || bakeGrade === 'overbaked' ? 1 : 0,
      completedSteps: 1,
      totalSteps: 1,
      bakeGrade,
      heatPct: val,
      goldenMin,
      goldenMax,
      perfectMin,
      perfectMax,
    });

    setStreak(nextStreak);
    setBestStreak((b) => Math.max(b, nextStreak));
    const nextScore = playerScoreRef.current + basePoints;
    playerScoreRef.current = nextScore;
    setPlayerScore(nextScore);
    pushFeedback(msg, tone);

    if (nextScore >= challenge.rivalTargetScore) {
      roundLockedRef.current = true;
      setRoundLocked(true);
      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
        nextRoundTimerRef.current = null;
      }
      setTimeRemainingAtFinish(timeLeftRef.current);
      setFinishReason('goal_reached');
      setDuelStage('finished');
      return;
    }

    scheduleNextRound(420);
  }, [
    duelStage,
    roundKind,
    roundIndex,
    streak,
    perfectMin,
    perfectMax,
    goldenMin,
    goldenMax,
    challenge.rivalTargetScore,
    scheduleNextRound,
    pushFeedback,
    recordOrderDeliverySample,
  ]);

  // Atajo Espacio/Enter para iniciar en briefing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.code === 'Enter') && duelStage === 'briefing') {
        e.preventDefault();
        e.stopPropagation();
        launchActiveDuel(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [duelStage, launchActiveDuel]);

  const handleSelectComboDish = (dishId: DishOption['id']) => {
    if (duelStage !== 'active' || roundKind !== 'combo_order' || roundLockedRef.current) {
      return;
    }

    const expected = comboOrder[comboCursor];
    if (dishId === expected) {
      const nextCursor = comboCursor + 1;
      if (nextCursor >= comboOrder.length) {
        const elapsedSec = Math.max(0.25, (performance.now() - roundStartTsRef.current) / 1000);
        const effLimit = comboRoundLimit > 0 ? comboRoundLimit : 6.5;
        const speedBonus = Math.round(
          Math.max(0, (effLimit - elapsedSec) / effLimit) * 45,
        );
        const nextStreak = streak + 1;
        const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
        const pts = Math.round(215 * mult) + speedBonus;
        const nextScore = playerScoreRef.current + pts;
        playerScoreRef.current = nextScore;

        recordOrderDeliverySample({
          roundIndex,
          kind: 'combo_order',
          elapsedSec,
          timeLimitSec: effLimit,
          correctIngredients: comboOrder.length,
          wrongIngredients: roundWrongIngredientsRef.current,
          completedSteps: comboOrder.length,
          totalSteps: comboOrder.length,
          bakeGrade: 'not_applicable',
        });

        setComboCursor(nextCursor);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setChallengesWon((c) => c + 1);
        setPlayerScore(nextScore);
        pushFeedback(
          duelCopyRef.current.comboCompleteMsg.replace('{pts}', String(pts)),
          'great',
        );
        soundEngine.playCashRegister();

        if (nextScore >= challenge.rivalTargetScore) {
          roundLockedRef.current = true;
          setRoundLocked(true);
          if (nextRoundTimerRef.current) {
            window.clearTimeout(nextRoundTimerRef.current);
            nextRoundTimerRef.current = null;
          }
          setTimeRemainingAtFinish(timeLeftRef.current);
          setFinishReason('goal_reached');
          setDuelStage('finished');
          return;
        }

        scheduleNextRound(400);
      } else {
        setComboCursor(nextCursor);
        soundEngine.playBakeStart();
      }
    } else {
      roundWrongIngredientsRef.current += 1;
      const nextScore = Math.max(
        0,
        playerScoreRef.current - DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY,
      );
      playerScoreRef.current = nextScore;
      setPlayerScore(nextScore);
      soundEngine.playCustomerUnhappy();
      setStreak(0);
      setComboCursor(0);
      pushFeedback(
        `${duelCopyRef.current.comboWrongMsg} (-${DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY} pts)`,
        'bad',
      );
    }
  };

  const handleCatchDuelThief = (spotIdx: number) => {
    if (duelStage !== 'active' || roundKind !== 'thief_defense' || roundLockedRef.current) {
      return;
    }
    if (spotIdx === thiefSpotIdx) {
      const elapsedSec = Math.max(0.2, (performance.now() - roundStartTsRef.current) / 1000);
      const nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      const pts = Math.round(230 * mult);
      const nextScore = playerScoreRef.current + pts;
      playerScoreRef.current = nextScore;

      recordOrderDeliverySample({
        roundIndex,
        kind: 'thief_defense',
        elapsedSec,
        timeLimitSec: thiefRoundLimit,
        correctIngredients: 1,
        wrongIngredients: roundWrongIngredientsRef.current,
        completedSteps: 1,
        totalSteps: 1,
        bakeGrade: 'not_applicable',
      });

      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setChallengesWon((c) => c + 1);
      setPlayerScore(nextScore);
      soundEngine.playGoldenTicket();
      pushFeedback(
        lang === 'en'
          ? `Thief caught! +${pts} pts`
          : `¡Ladrón detenido! +${pts} pts`,
        'great',
      );
      if (nextScore >= challenge.rivalTargetScore) {
        roundLockedRef.current = true;
        setRoundLocked(true);
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        setTimeRemainingAtFinish(timeLeftRef.current);
        setFinishReason('goal_reached');
        setDuelStage('finished');
        return;
      }
      scheduleNextRound(400);
    } else {
      roundWrongIngredientsRef.current += 1;
      const nextScore = Math.max(
        0,
        playerScoreRef.current - DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY,
      );
      playerScoreRef.current = nextScore;
      setPlayerScore(nextScore);
      soundEngine.playCustomerUnhappy();
      setStreak(0);
      pushFeedback(
        lang === 'en'
          ? `Wrong door! -${DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY} pts`
          : `¡Puerta equivocada! -${DUEL_SCORING_WEIGHTS.WRONG_INGREDIENT_PENALTY} pts`,
        'bad',
      );
    }
  };

  const isVictory =
    finishReason === 'opponent_forfeit' ||
    finishReason === 'goal_reached' ||
    playerScore >= Math.max(rivalScore, effectiveRivalTargetScore);

  // Calcular desglose final (velocidad, precisión y reputación) y guardar en Firestore al finalizar
  useEffect(() => {
    if (duelStage !== 'finished' || summaryComputedRef.current) return;
    summaryComputedRef.current = true;

    const summary = chefDuelScoringService.calculateDuelSummary({
      accountId,
      playerDisplayName: playerBakeryName.trim() || 'Miga Mía',
      playerFullTag: playerFullTag.trim() || playerBakeryName.trim() || 'Miga Mía#0000',
      rivalDisplayName: duelText.rivalName,
      rivalFullTag: rivalFullTagLabel,
      cityCode: customRival?.cityCode || challenge.countryCode,
      challengeTitle: duelText.challengeTitle,
      timeLimitSec: totalDuration,
      timeRemainingSec: timeRemainingAtFinish,
      samples: deliverySamplesRef.current,
      bestStreak,
      livePlayerScore: playerScoreRef.current,
      liveRivalScore: rivalScoreRef.current,
      rivalTargetScore: effectiveRivalTargetScore,
    });

    setFinalSummary(summary);
    setFirestoreSaveState('saving');
    void chefDuelScoringService
      .saveDuelResultToFirestore(accountId, summary)
      .then((res) => {
        if (res.ok && res.syncedToFirestore) {
          setFirestoreSaveState('saved_cloud');
        } else if (res.ok) {
          setFirestoreSaveState('saved_local');
        } else {
          setFirestoreSaveState('error');
        }
      })
      .catch(() => {
        setFirestoreSaveState('error');
      });

    // Calcular y persistir ganancia/pérdida de Puntos de Liga (LP), ELO y ascensos/descensos
    const rivalElo =
      customRival?.eloRating ??
      deriveRivalRankedStats(
        challenge.fromLevel,
        (challenge.countryCode || 'mx').charCodeAt(0) || 2,
      ).eloRating;
    const rankedOutcome: 'win' | 'loss' | 'tie' = isVictory ? 'win' : 'loss';
    void rankedEloService
      .recordRankedDuelOutcome({
        accountId: accountId ?? null,
        currentStats: playerRankedStats ?? DEFAULT_RANKED_STATS,
        rivalElo,
        outcome: rankedOutcome,
        accuracyPct: summary.player.accuracyPct,
      })
      .then((deltaRes) => {
        setRankedDelta(deltaRes);
        onRankedStatsUpdatedRef.current?.(deltaRes.after);
        if (deltaRes.lpDelta > 0) {
          window.setTimeout(() => {
            soundEngine.playLpRankUp(deltaRes.rankChange === 'promoted');
          }, 420);
        }

        // Registrar partida en el Historial de Duelos (Match History estilo LoL)
        const totalMinigames = Math.max(
          1,
          completedMinigameResults.length || DUEL_TEN_MINIGAMES_CATALOG.length,
        );
        const minigamesWon =
          completedMinigameResults.length > 0
            ? completedMinigameResults.filter((r) => r.tone !== 'bad').length
            : isVictory
              ? Math.min(totalMinigames, Math.max(6, Math.round(totalMinigames * 0.7)))
              : Math.max(0, Math.round(totalMinigames * 0.4));

        const rivalNameForLog = customRival?.bakeryName || duelText.rivalName;
        const rivalTagDigits = customRival?.tagCode || '0000';
        const rivalFullTagForLog =
          customRival?.fullTag || `${rivalNameForLog}#${rivalTagDigits}`;
        const rivalIsRealPlayer = Boolean(
          customRival && !customRival.isGhostChef && !customRival.uid.startsWith('ghost_'),
        );

        void duelHistoryService
          .recordMatchHistory(accountId ?? null, {
            rivalUid: customRival?.uid || `npc_${challenge.countryCode}`,
            rivalBakeryName: rivalNameForLog,
            rivalTagCode: rivalTagDigits,
            rivalFullTag: rivalFullTagForLog,
            rivalAvatarUrl: customRival?.avatarUrl || '',
            rivalAvatarPreset:
              customRival?.avatarPreset || deriveDefaultAvatarPreset(rivalFullTagForLog),
            rivalIsRealPlayer,
            outcome: isVictory ? 'win' : 'loss',
            playerScore: Math.round(playerScoreRef.current),
            rivalScore: Math.round(rivalScoreRef.current),
            minigamesWon,
            minigamesTotal: totalMinigames,
            accuracyPct: summary.player.accuracyPct,
            lpDelta: deltaRes.lpDelta,
            cityCode: customRival?.cityCode || challenge.countryCode || 'mx',
          })
          .catch(() => {
            // Respaldo seguro sin bloquear pantalla final
          });

        // Actualizar el rango máximo alcanzado en la Temporada 1: Horno Dorado
        void seasonRewardsService
          .syncPeakRank(accountId ?? null, deltaRes.after)
          .catch(() => {
            // Respaldo seguro sin bloquear pantalla final
          });
      })
      .catch(() => {
        // Respaldo seguro sin bloquear pantalla final
      });

    // Actualizar progreso de las 3 Misiones Diarias Competitivas en Firestore / respaldo local
    void duelMissionsService
      .recordDuelCompletion(accountId ?? null, {
        outcome: rankedOutcome,
        accuracyPct: summary.player.accuracyPct,
      })
      .catch(() => {
        // Respaldo seguro sin bloquear resumen
      });

    // Registrar Puntos de Copa del evento semanal "Copa del Horno Dorado"
    void weekendCupEventService
      .recordDuelCompletion(accountId ?? null, {
        won: isVictory,
        accuracyPct: summary.player.accuracyPct,
      })
      .then((cupRes) => {
        setCupPointsAwarded({
          pointsEarned: cupRes.pointsEarned,
          totalCupPoints: cupRes.record.cupPoints,
          duelsPlayed: cupRes.record.duelsPlayed,
        });
      })
      .catch(() => {
        // Respaldo seguro sin bloquear resumen
      });

    clearActiveDuelRoomPointer(accountId ?? null);
    if (customRival?.roomId && finishReason !== 'opponent_forfeit') {
      void multiplayerDuelService.updateRoomStatus(customRival.roomId, 'finished');
    }

    if (isVictory) {
      soundEngine.playDuelVictory();
      if (!winCelebratedRef.current) {
        winCelebratedRef.current = true;
        onVictoryCelebrationRef.current?.();
      }
    } else {
      soundEngine.playDuelDefeat();
    }
  }, [
    duelStage,
    isVictory,
    accountId,
    playerBakeryName,
    playerFullTag,
    duelText.rivalName,
    duelText.challengeTitle,
    rivalFullTagLabel,
    customRival,
    playerRankedStats,
    challenge.countryCode,
    challenge.fromLevel,
    challenge.rivalTargetScore,
    totalDuration,
    timeRemainingAtFinish,
    bestStreak,
  ]);

  const isCustomRivalAlreadyFriend = Boolean(
    customRival &&
      (rivalAddedAsFriend ||
        existingFriendUids?.has(customRival.uid) ||
        existingFriendUids?.has(customRival.fullTag.toLowerCase())),
  );

  const handleAddPostDuelFriend = useCallback(async () => {
    if (!customRival || isAddingRivalFriend || isCustomRivalAlreadyFriend) return;
    setIsAddingRivalFriend(true);
    soundEngine.playUiTap();
    const fallbackStats = deriveRivalRankedStats(customRival.level, 3);
    const lowerName = customRival.bakeryName.toLowerCase();
    const profile: BakeryIdentityProfile = {
      uid: customRival.uid,
      bakeryName: customRival.bakeryName,
      tagCode: customRival.tagCode,
      fullTag: customRival.fullTag,
      bakeryNameLower: lowerName,
      fullTagLower: `${lowerName}#${customRival.tagCode}`,
      normalizedName: lowerName,
      normalizedFullTag: `${lowerName}#${customRival.tagCode}`,
      cityCode: customRival.cityCode,
      level: customRival.level,
      visibility: 'public',
      rankTier: customRival.rankTier ?? fallbackStats.rankTier,
      rankDivision: customRival.rankDivision ?? fallbackStats.rankDivision,
      lp: customRival.lp ?? fallbackStats.lp,
      eloRating: customRival.eloRating ?? fallbackStats.eloRating,
      wins: customRival.wins ?? fallbackStats.wins,
      losses: customRival.losses ?? fallbackStats.losses,
      presenceStatus: 'online',
      lastActiveAt: Date.now(),
      updatedAt: Date.now(),
    };
    try {
      const res = await bakeryDirectoryService.addFriend(accountId ?? null, profile);
      if (res.status === 'added' || res.status === 'already_added') {
        soundEngine.playUiStart();
        setRivalAddedAsFriend(true);
        onFriendAdded?.(customRival.uid);
      }
    } finally {
      setIsAddingRivalFriend(false);
    }
  }, [
    customRival,
    isAddingRivalFriend,
    isCustomRivalAlreadyFriend,
    accountId,
    onFriendAdded,
  ]);

  const handleModalClose = useCallback(() => {
    clearActiveDuelRoomPointer(accountId ?? null);
    if (duelStage === 'active' && isLiveCloudDuel && customRival?.roomId) {
      void multiplayerDuelService.markParticipantDisconnected(
        customRival.roomId,
        resolvedSelfRole,
      );
    }
    if (duelStage === 'finished') {
      if (isVictory) {
        onWin(
          finalSummary?.player.totalScore ?? playerScore,
          finalSummary?.player.reputationEarned ?? 20,
        );
      } else {
        reportLossOnce();
        onClose();
      }
      return;
    }
    onClose();
  }, [
    accountId,
    duelStage,
    isLiveCloudDuel,
    customRival?.roomId,
    resolvedSelfRole,
    isVictory,
    onWin,
    finalSummary,
    playerScore,
    reportLossOnce,
    onClose,
  ]);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleModalClose();
      }
    };
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [handleModalClose]);

  const handleReturnAfterDefeat = useCallback(() => {
    reportLossOnce();
    if (onReturnToLobby) {
      onReturnToLobby();
    } else if (onDefeatContinue) {
      onDefeatContinue();
    } else {
      onClose();
    }
  }, [reportLossOnce, onReturnToLobby, onDefeatContinue, onClose]);

  const targetScore = effectiveRivalTargetScore;
  const maxBarScore = Math.max(targetScore, playerScore, rivalScore, 100);
  const playerPct = Math.min(100, Math.round((playerScore / maxBarScore) * 100));
  const rivalPct = Math.min(100, Math.round((rivalScore / maxBarScore) * 100));
  const goalPct = Math.min(100, Math.round((playerScore / Math.max(1, targetScore)) * 100));
  const pointsToGoal = Math.max(0, targetScore - playerScore);
  const scoreDiff = playerScore - rivalScore;
  const streakMultLabel = streak >= 2 ? `×${(1 + Math.min(0.35, (streak - 1) * 0.07)).toFixed(2)}` : null;

  const currentMinigameMeta =
    DUEL_TEN_MINIGAMES_CATALOG[minigameStageIdx] ?? DUEL_TEN_MINIGAMES_CATALOG[0];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#110602]/86 px-2 py-[max(0.75rem,env(safe-area-inset-top))] sm:p-3"
      onClick={handleModalClose}
    >
      <div
        className="bakery-duel-modal-in championship-shell my-auto flex max-h-[min(94dvh,880px)] w-full max-w-[96vw] flex-col overflow-hidden rounded-2xl text-[#fff8ea] sm:max-w-[660px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera de Campeonato Obsidiana y Oro Cepillado */}
        <div className="championship-header flex shrink-0 items-center justify-between gap-1.5 px-3.5 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-1.5">
            <Swords className="bakery-duel-flame-dance h-3.5 w-3.5 shrink-0 text-[#ffd54f]" />
            <h2 className="font-display truncate text-xs font-bold leading-tight text-[#fff9ef] sm:text-[13px]">
              {duelText.challengeTitle}
            </h2>
            {duelStage === 'active' ? (
              <span className="font-mono-tabular shrink-0 rounded bg-[#f59e0b]/25 px-1.5 py-0.5 text-[10px] font-black text-[#ffd54f]">
                {lang === 'en'
                  ? `Game ${minigameStageIdx + 1}/10`
                  : `Minijuego ${minigameStageIdx + 1}/10`}
              </span>
            ) : (
              <span className="hidden shrink-0 text-[10px] font-bold text-[#ffd54f] sm:inline">
                · {lang === 'en' ? '10 Minigames' : '10 Minijuegos'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              className={`font-mono-tabular flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${
                duelStage === 'active' && timeLeft <= 15
                  ? 'bakery-duel-urgent border-[#ff7a64]/80 bg-[#b91c1c] text-white'
                  : duelStage === 'active' && timeLeft <= 35
                    ? 'border-[#f59e0b]/80 bg-[#92400e] text-[#fef3c7]'
                    : 'border-[#ffd54f]/55 bg-[#471d0c] text-[#ffd54f]'
              }`}
              aria-label={formatDuelClock(duelStage === 'briefing' ? totalDuration : timeLeft)}
            >
              <Clock className="h-3 w-3" />
              <span>{formatDuelClock(duelStage === 'briefing' ? totalDuration : timeLeft)}</span>
            </div>

            <button
              type="button"
              onClick={handleModalClose}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-1.5 py-0.5 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={text.common.close}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{text.common.close}</span>
            </button>
          </div>
        </div>

        {/* Barra delgada de cuenta regresiva visible durante el duelo */}
        {duelStage === 'active' && (
          <div className="h-1 w-full shrink-0 bg-[#3f1a0c]">
            <div
              className={`h-full transition-[width] duration-150 ${
                timeLeft <= 8
                  ? 'bg-[#ef4444]'
                  : timeLeft <= 15
                    ? 'bg-[#f59e0b]'
                    : 'bg-[#16be7e]'
              }`}
              style={{ width: `${Math.round(timeRatio * 100)}%` }}
            />
          </div>
        )}

        {/* Banner compacto de conexión/reconexión en duelos PvP en vivo (margen 20s) */}
        {duelStage === 'active' &&
          isLiveCloudDuel &&
          (isSelfOffline ||
            rivalDisconnectState.disconnected ||
            rivalDisconnectState.justReconnected) && (
            <div
              className={`flex shrink-0 items-center justify-center gap-1.5 border-b px-3 py-1 text-center text-[11px] font-extrabold ${
                isSelfOffline
                  ? 'border-[#f87171]/60 bg-[#991b1b] text-[#fee2e2]'
                  : rivalDisconnectState.disconnected
                    ? 'border-[#f59e0b]/60 bg-[#92400e] text-[#fef3c7]'
                    : 'border-[#34d399]/60 bg-[#065f46] text-[#d1fae5]'
              }`}
            >
              {isSelfOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                  <span>
                    {lang === 'en'
                      ? 'Connection lost — reconnecting to your duel room...'
                      : 'Conexión perdida — reconectando a tu sala de duelo...'}
                  </span>
                </>
              ) : rivalDisconnectState.disconnected ? (
                <>
                  <Wifi className="h-3.5 w-3.5 shrink-0 animate-pulse text-[#fde68a]" />
                  <span>
                    {lang === 'en'
                      ? `Rival disconnected — victory by forfeit in ${rivalDisconnectState.graceRemainingSec}s if they don't return`
                      : `Rival desconectado — victoria automática en ${rivalDisconnectState.graceRemainingSec}s si no regresa`}
                  </span>
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5 shrink-0 text-[#6ee7b7]" />
                  <span>
                    {lang === 'en' ? 'Rival reconnected to the duel!' : '¡El rival se ha reconectado al duelo!'}
                  </span>
                </>
              )}
            </div>
          )}

        {/* Contenido con scroll vertical fluido si la pantalla es baja (nunca recorta contenido) */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:p-3">
          {/* Marcador VS de Campeonato en tiempo real con burbujas de emotes */}
          {duelStage !== 'briefing' && (
            <div className="championship-hud-strip relative rounded-xl px-2.5 py-1.5 text-[#fff8ea]">
              <DuelEmoteBubble bubble={playerEmoteBubble} lang={lang} align="left" />
              <DuelEmoteBubble bubble={rivalEmoteBubble} lang={lang} align="right" />
              {/* Fila compacta de meta concreta + comparación viva */}
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1 border-b border-[#f4ba54]/25 pb-1 text-[10px] font-extrabold">
                <div className="flex items-center gap-1 text-[#f4d7b2]">
                  <Target className="h-2.5 w-2.5 shrink-0 text-[#fbbf24]" />
                  <span>
                    {text.duel.targetGoalTag.replace('{target}', targetScore.toLocaleString(locale))}
                  </span>
                  <span className="font-mono-tabular rounded bg-[#064e3b]/80 px-1.5 py-0.2 text-[#6ee7b7]">
                    {goalPct}%
                  </span>
                </div>

                {duelStage === 'active' && (
                  <div className="flex items-center gap-1">
                    {pointsToGoal > 0 && pointsToGoal <= 240 && (
                      <span className="font-mono-tabular rounded bg-[#78350f]/80 px-1.5 py-0.2 text-[#fde68a]">
                        {text.duel.toGoalTag.replace('{gap}', String(pointsToGoal))}
                      </span>
                    )}
                    <span
                      className={`font-mono-tabular rounded px-1.5 py-0.2 ${
                        scoreDiff > 0
                          ? 'bg-[#065f46]/85 text-[#a7f3d0]'
                          : scoreDiff < 0
                            ? 'bg-[#7f1d1d]/85 text-[#fecaca]'
                            : 'bg-[#78350f]/85 text-[#fde68a]'
                      }`}
                    >
                      {scoreDiff > 0
                        ? text.duel.aheadTag.replace('{diff}', String(scoreDiff))
                        : scoreDiff < 0
                          ? text.duel.behindTag.replace('{diff}', String(Math.abs(scoreDiff)))
                          : text.duel.tiedTag}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {/* Tu Panadería */}
                <div className="min-w-0">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="truncate text-[10.5px] font-bold text-[#6ee7b7]">
                      {text.duel.yourBakery}
                      {streakMultLabel ? (
                        <span className="ml-1 inline-block rounded bg-[#f59e0b]/25 px-1 text-[#fde68a]">
                          {streakMultLabel}
                        </span>
                      ) : null}
                    </span>
                    <span
                      key={playerScore}
                      className={`font-mono-tabular shrink-0 text-xs font-extrabold text-[#6ee7b7] ${
                        playerScore > 0 ? 'bakery-duel-score-pop' : ''
                      }`}
                    >
                      {playerScore.toLocaleString(locale)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#381b0e]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#34d399] to-[#10b981] transition-[width] duration-150"
                      style={{ width: `${playerPct}%` }}
                    />
                  </div>
                </div>

                {/* Separador VS central */}
                <div className="flex shrink-0 items-center justify-center px-0.5 text-center">
                  <span className="rounded border border-[#ffd54f]/70 bg-gradient-to-b from-[#6e3319] to-[#361407] px-2 py-0.5 text-[9.5px] font-extrabold tracking-wide text-[#ffd54f]">
                    VS
                  </span>
                </div>

                {/* Rival */}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <RivalChefPortrait
                      palette={challenge.avatarPalette}
                      countryCode={challenge.countryCode}
                      expression={
                        duelStage === 'finished'
                          ? isVictory
                            ? 'surprised'
                            : 'celebrating'
                          : playerScore > rivalScore + 80
                            ? 'surprised'
                            : 'challenging'
                      }
                      size="xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="truncate text-[10.5px] font-bold text-[#fca5a5]">
                          {duelText.rivalName}
                        </span>
                        <span className="font-mono-tabular shrink-0 text-xs font-extrabold text-[#f87171]">
                          {rivalScore.toLocaleString(locale)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#381b0e]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#fb7185] to-[#dc2626] transition-[width] duration-150"
                          style={{ width: `${rivalPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {duelStage === 'briefing' ? (
            /* PANTALLA DE INICIO CLARO DEL DUELO EXTENDIDO (10 MINIJUEGOS + +12 LP) */
            <div className="bakery-duel-round-in rounded-xl border border-[#f4ba54]/55 bg-[#fffaf1] p-2.5 text-[#361c10] sm:p-3">
              <div className="flex items-center gap-2.5">
                <div className="bakery-crowd-sway-a shrink-0">
                  <RivalChefPortrait
                    palette={challenge.avatarPalette}
                    countryCode={challenge.countryCode}
                    expression="challenging"
                    size="sm"
                  />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-[#92400e]">
                      <Target className="h-2.5 w-2.5" />
                      <span>
                        {lang === 'en'
                          ? `10 MINIGAMES · ${formatDuelClock(totalDuration)}`
                          : `10 MINIJUEGOS · ${formatDuelClock(totalDuration)}`}
                      </span>
                    </span>
                    <span className="font-mono-tabular inline-flex items-center rounded bg-[#d1fae5] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#047857]">
                      +{RANKED_WIN_LP_GAIN} LP {lang === 'en' ? 'Win' : 'Victoria'}
                    </span>
                  </div>
                  <h3 className="font-display mt-1 text-xs font-bold leading-snug text-[#361c10] sm:text-sm">
                    {lang === 'en'
                      ? `Beat ${duelText.rivalName} across 10 bakery challenges (${effectiveRivalTargetScore.toLocaleString(locale)} pts target)`
                      : `Supera a ${duelText.rivalName} en 10 minijuegos encadenados (meta ${effectiveRivalTargetScore.toLocaleString(locale)} pts)`}
                  </h3>
                </div>
              </div>

              {/* Catálogo compacto de los 10 minijuegos de la partida */}
              <div className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-5">
                {DUEL_TEN_MINIGAMES_CATALOG.map((mg) => (
                  <div
                    key={mg.id}
                    className="flex items-center gap-1 rounded-lg border border-[#e6c99b] bg-[#fffcf5] px-1.5 py-1 text-left"
                  >
                    <span className="font-mono-tabular flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#f59e0b]/20 text-[9.5px] font-black text-[#92400e]">
                      {mg.index}
                    </span>
                    <span className="truncate text-[10px] font-bold leading-tight text-[#4e210e]">
                      {lang === 'en' ? mg.shortEn : mg.shortEs}
                    </span>
                  </div>
                ))}
              </div>

              {/* Premio visible y reglas de Liga antes de comenzar */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#f59e0b]/45 bg-[#fff5cc] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#6e3500]">
                <span>
                  {lang === 'en'
                    ? `Ranked: +${RANKED_WIN_LP_GAIN} LP Win / -${RANKED_LOSS_LP_BASE} LP Loss · Promote at 100 LP`
                    : `Liga: +${RANKED_WIN_LP_GAIN} LP Victoria / -${RANKED_LOSS_LP_BASE} LP Derrota · Ascenso a 100 LP`}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular flex items-center gap-1 text-[#047857]">
                    <Coins className="h-3 w-3" />
                    +${challenge.rewardMoney}
                  </span>
                  {challenge.rewardTickets > 0 && (
                    <span className="font-mono-tabular flex items-center gap-1 text-[#b45309]">
                      <Ticket className="h-3 w-3" />
                      +{challenge.rewardTickets}
                    </span>
                  )}
                  <span className="text-[#6d28d9]">
                    {text.common.level} {challenge.targetLevel}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[38px] cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffcf5] px-3.5 py-1.5 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
                >
                  {text.duel.backToBakery}
                </button>
                <button
                  type="button"
                  onClick={() => launchActiveDuel(false)}
                  className="flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-1.5 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-transform hover:scale-[1.01] hover:from-[#ffe277] hover:to-[#f09b1d] active:scale-[0.98] sm:flex-initial"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {lang === 'en'
                      ? 'Start Duel (10 Minigames)'
                      : 'Iniciar Duelo (10 Minijuegos)'}
                  </span>
                </button>
              </div>
            </div>
          ) : duelStage === 'active' ? (
            (() => {
              const currentMeta =
                DUEL_TEN_MINIGAMES_CATALOG[
                  Math.min(minigameStageIdx, DUEL_TEN_MINIGAMES_CATALOG.length - 1)
                ];
              return (
                <div
                  key={`${duelAttempt}_stage_${minigameStageIdx}`}
                  className="bakery-duel-round-in mt-1 space-y-1.5"
                >
                  {/* Cabecera del minijuego activo + indicador 1/10..10/10 + regla rápida */}
                  <div className="championship-hud-strip rounded-xl px-2.5 py-2 text-[#fff8ea]">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="font-mono-tabular shrink-0 rounded-md border border-[#ffd54f]/50 bg-[#4e210e] px-2 py-0.5 text-[10px] font-black text-[#fde68a]">
                          {lang === 'en'
                            ? `Minigame ${currentMeta.index}/10`
                            : `Minijuego ${currentMeta.index}/10`}
                        </span>
                        <h3 className="truncate text-xs font-extrabold text-[#fff8ea] sm:text-sm">
                          {lang === 'en' ? currentMeta.titleEn : currentMeta.titleEs}
                        </h3>
                      </div>
                      <span className="font-mono-tabular shrink-0 rounded-md border border-[#34d399]/40 bg-[#064e3b]/80 px-1.5 py-0.5 text-[10px] font-extrabold text-[#6ee7b7]">
                        +{RANKED_WIN_LP_GAIN} LP {lang === 'en' ? 'on Win' : 'al ganar'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#f2d6b0]">
                      {lang === 'en' ? currentMeta.ruleEn : currentMeta.ruleEs}
                    </p>

                    {/* Tira visual de avance 1..10 */}
                    <div className="mt-1.5 grid grid-cols-10 gap-1" aria-label="Progreso de 10 minijuegos">
                      {DUEL_TEN_MINIGAMES_CATALOG.map((mg, idx) => {
                        const isDone = idx < completedMinigameResults.length;
                        const isCurrent = idx === minigameStageIdx;
                        const prevResult = isDone ? completedMinigameResults[idx] : null;
                        const toneGood = prevResult && prevResult.tone !== 'bad';
                        return (
                          <div
                            key={mg.id}
                            title={`${mg.index}. ${lang === 'en' ? mg.titleEn : mg.titleEs}`}
                            className={`flex h-5 items-center justify-center rounded-md border text-[9.5px] font-black transition-all ${
                              isDone
                                ? toneGood
                                  ? 'border-[#34d399]/80 bg-[#065f46]/85 text-[#a7f3d0]'
                                  : 'border-[#f59e0b]/80 bg-[#78350f]/85 text-[#fde68a]'
                                : isCurrent
                                  ? 'border-[#ffd54f] bg-gradient-to-b from-[#ffd95a] to-[#d97706] text-[#2a1106] ring-1 ring-[#ffd54f]/50'
                                  : 'border-[#f4ba54]/25 bg-[#1b0c06]/85 text-[#c89d6c]'
                            }`}
                          >
                            {isDone ? <Check className="h-3 w-3" /> : mg.index}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Escenario interactivo del minijuego actual */}
                  <div className="rounded-xl border border-[#f4ba54]/55 bg-[#fffcf5] p-2 text-[#361c10] shadow-[0_8px_24px_rgba(0,0,0,0.35)] sm:p-2.5">
                    <DuelTenMinigameStage
                      key={`${duelAttempt}_${currentMeta.id}_${minigameStageIdx}`}
                      meta={currentMeta}
                      difficultyLevel={challenge.fromLevel}
                      lang={lang}
                      disabled={roundLocked}
                      onComplete={handleTenMinigameComplete}
                    />

                    {feedback && (
                      <div className="mt-2 flex justify-center">
                        <div
                          key={feedback.seq}
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-center text-[11px] font-extrabold leading-tight ${
                            feedback.tone === 'great'
                              ? 'bakery-duel-feedback-pop border-[#16be7e]/60 bg-[#d1fae5] text-[#047857]'
                              : feedback.tone === 'ok'
                                ? 'bakery-duel-feedback-pop border-[#f59e0b]/60 bg-[#fef3c7] text-[#92400e]'
                                : 'bakery-duel-shake border-[#ef4444]/50 bg-[#fee2e2] text-[#b91c1c]'
                          }`}
                        >
                          {feedback.text}
                        </div>
                      </div>
                    )}

                    {/* Efecto cosmético VIP: Lluvia de Oro al ganar un minijuego (sin impacto en puntaje) */}
                    {goldenFxBurstId > 0 && (
                      <div
                        key={goldenFxBurstId}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-xl"
                      >
                        <div className="absolute inset-0 bg-gradient-to-b from-[#facc15]/25 via-transparent to-transparent" />
                        {[8, 18, 28, 38, 48, 58, 68, 78, 88].map((leftPct, idx) => (
                          <span
                            key={leftPct}
                            className="absolute top-1 inline-block h-2.5 w-2.5 animate-bounce rounded-sm border border-[#fef08a] bg-gradient-to-br from-[#fef08a] to-[#d97706] shadow-sm motion-reduce:animate-none"
                            style={{
                              left: `${leftPct}%`,
                              animationDelay: `${(idx % 4) * 70}ms`,
                              transform: `rotate(${idx * 32}deg)`,
                            }}
                          />
                        ))}
                        <div className="absolute right-2 top-2 rounded-lg border border-[#fde047] bg-[#24130a]/90 px-2 py-0.5 text-[10px] font-black tracking-wide text-[#fde047] shadow-md">
                          ✨ {lang === 'en' ? 'Golden Rain VIP' : 'Lluvia de Oro VIP'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Barra compacta de reacciones rápidas en tiempo real (sin tapar minijuegos) */}
                  <DuelEmotesBar
                    lang={lang}
                    cooldownUntilMs={emoteCooldownUntilMs}
                    vipEmotesUnlocked={vipEmotesUnlocked}
                    onSendEmote={handleSendDuelEmote}
                  />
                </div>
              );
            })()
          ) : (
            /* PANTALLA DE RESULTADO Y COMPARATIVA FINAL DEL DUELO */
            <div
              className={`bakery-duel-round-in mt-2 rounded-xl border p-2 text-center text-[#361c10] sm:p-2.5 ${
                isVictory
                  ? 'border-[#34d399]/75 bg-[#ecfdf5]'
                  : 'border-[#f87171]/65 bg-[#fff1f0]'
              }`}
            >
              {/* Encabezado de Victoria / Derrota + estado de guardado en Firestore */}
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex flex-wrap items-center gap-1">
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isVictory
                        ? 'bakery-duel-trophy-celebrate bg-gradient-to-b from-[#16be7e] to-[#047857] text-white'
                        : 'bakery-duel-shake bg-gradient-to-b from-[#ff7a64] to-[#dc2626] text-white'
                    }`}
                  >
                    {isVictory ? (
                      <Trophy className="h-3 w-3" />
                    ) : (
                      <Award className="h-3 w-3" />
                    )}
                  </div>
                  <h3 className="font-display text-xs font-bold text-[#361c10] sm:text-sm">
                    {isVictory
                      ? text.duel.victoryTitle.replace('{rival}', duelText.rivalName)
                      : text.duel.defeatTitle.replace('{rival}', duelText.rivalName)}
                  </h3>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                      isVictory
                        ? 'bg-[#d1fae5] text-[#047857]'
                        : 'bg-[#fee2e2] text-[#b91c1c]'
                    }`}
                  >
                    {isVictory
                      ? finishReason === 'opponent_forfeit'
                        ? lang === 'en'
                          ? 'Victory by opponent disconnect (>20s)'
                          : 'Victoria por desconexión del rival (>20s)'
                        : finishReason === 'goal_reached'
                          ? text.duel.goalReachedBadge
                              .replace('{target}', targetScore.toLocaleString(locale))
                              .replace('{sec}', String(timeRemainingAtFinish))
                          : text.duel.timeUpVictoryBadge.replace('{rival}', duelText.rivalName)
                      : text.duel.defeatGapBadge
                          .replace('{gap}', String(Math.max(1, targetScore - playerScore)))
                          .replace('{rival}', duelText.rivalName)}
                  </span>
                </div>

                {/* Indicador de guardado en Firestore */}
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-extrabold ${
                    firestoreSaveState === 'saved_cloud'
                      ? 'border-[#10b981]/50 bg-white text-[#047857]'
                      : firestoreSaveState === 'saving'
                        ? 'border-[#f59e0b]/50 bg-white text-[#b45309]'
                        : 'border-[#d99b43]/40 bg-white text-[#6b4228]'
                  }`}
                >
                  <Check className="h-2.5 w-2.5" />
                  <span>
                    {firestoreSaveState === 'saved_cloud'
                      ? lang === 'en'
                        ? 'Saved in Firestore'
                        : 'Guardado en Firestore'
                      : firestoreSaveState === 'saving'
                        ? lang === 'en'
                          ? 'Syncing...'
                          : 'Sincronizando...'
                        : lang === 'en'
                          ? 'Saved'
                          : 'Registrado'}
                  </span>
                </span>
              </div>

              {/* Progreso Competitivo: Rango, barra animada de LP (+12 LP por victoria / -8 LP derrota) y alerta de Ascenso/Descenso */}
              {rankedDelta && (
                <div className="mt-1.5 rounded-xl border border-[#f2b857]/75 bg-gradient-to-r from-[#361508] via-[#4a1e0c] to-[#361508] p-2.5 text-left text-[#fff8ea] shadow-sm">
                  {rankedDelta.rankChange === 'promoted' && (
                    <div className="mb-1.5 flex items-center justify-between gap-1.5 rounded-lg border border-[#34d399]/70 bg-[#065f46]/85 px-2.5 py-1 text-[10.5px] font-black text-[#d1fae5]">
                      <span className="inline-flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-[#6ee7b7]" />
                        <span>
                          {lang === 'en'
                            ? `PROMOTED TO ${formatRankLabel(rankedDelta.after.rankTier, rankedDelta.after.rankDivision, 'en').toUpperCase()}! (${rankedDelta.before.lp} + ${rankedDelta.lpDelta} → ${rankedDelta.after.lp} LP)`
                            : `¡ASCENSO A ${formatRankLabel(rankedDelta.after.rankTier, rankedDelta.after.rankDivision, 'es').toUpperCase()}! (${rankedDelta.before.lp} + ${rankedDelta.lpDelta} → ${rankedDelta.after.lp} LP)`}
                        </span>
                      </span>
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#fde68a]" />
                    </div>
                  )}
                  {rankedDelta.rankChange === 'demoted' && (
                    <div className="mb-1.5 flex items-center gap-1.5 rounded-lg border border-[#f87171]/60 bg-[#7f1d1d]/80 px-2.5 py-1 text-[10.5px] font-extrabold text-[#fee2e2]">
                      <TrendingDown className="h-3.5 w-3.5 shrink-0 text-[#fca5a5]" />
                      <span>
                        {lang === 'en'
                          ? `Demoted to ${formatRankLabel(rankedDelta.after.rankTier, rankedDelta.after.rankDivision, 'en')} (75 LP)`
                          : `Descenso a ${formatRankLabel(rankedDelta.after.rankTier, rankedDelta.after.rankDivision, 'es')} (75 LP)`}
                      </span>
                    </div>
                  )}

                  <RankProgressStrip
                    tier={rankedDelta.after.rankTier}
                    division={rankedDelta.after.rankDivision}
                    lp={rankedDelta.after.lp}
                    eloRating={rankedDelta.after.eloRating}
                    wins={rankedDelta.after.wins}
                    losses={rankedDelta.after.losses}
                    lang={lang}
                    darkSurface
                    animateFromLp={rankedDelta.barStartLp}
                    lpDeltaLabel={`${rankedDelta.lpDelta >= 0 ? '+' : ''}${rankedDelta.lpDelta} LP`}
                  />
                </div>
              )}

              {/* Puntos de Copa ganados para el Evento de Fin de Semana ("Copa del Horno Dorado") */}
              {cupPointsAwarded && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#f59e0b]/60 bg-gradient-to-r from-[#fff8e1] via-[#fef0c7] to-[#fff8e1] px-2.5 py-1.5 text-left text-[10.5px] text-[#5c2c10]">
                  <span className="inline-flex items-center gap-1.5 font-extrabold">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
                    <span>
                      {lang === 'en' ? 'Golden Oven Cup' : 'Copa del Horno Dorado'}
                    </span>
                    <span className="font-mono-tabular rounded bg-[#b45309] px-1.5 py-0.5 text-[10px] font-black text-[#fffbeb]">
                      +{cupPointsAwarded.pointsEarned} {lang === 'en' ? 'Cup Pts' : 'Pts Copa'}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-[10px] font-bold text-[#7c3d12]">
                    {cupPointsAwarded.totalCupPoints}/{MAX_WEEKEND_CUP_POINTS}{' '}
                    {lang === 'en' ? 'pts' : 'pts'} · {cupPointsAwarded.duelsPlayed}{' '}
                    {lang === 'en' ? 'duels' : 'duelos'}
                  </span>
                </div>
              )}

              {/* Resumen Detallado de Rendimiento: los 10 minijuegos, ganador por reto, reacción promedio y mejor minijuego */}
              {(() => {
                const breakdownByStage = new Map<number, DuelStageBreakdownItem>();
                for (const item of minigameBreakdown) {
                  breakdownByStage.set(item.stageNumber, item);
                }
                const playedCount = minigameBreakdown.length;
                const playerWinsCount = minigameBreakdown.filter((b) => b.winner === 'player').length;
                const rivalWinsCount = minigameBreakdown.filter((b) => b.winner === 'rival').length;
                const avgReactionSec =
                  playedCount > 0
                    ? (
                        minigameBreakdown.reduce((acc, b) => acc + b.reactionSec, 0) / playedCount
                      ).toFixed(2)
                    : finalSummary
                      ? finalSummary.player.avgOrderTimeSec.toFixed(2)
                      : '—';
                const bestStage =
                  playedCount > 0
                    ? minigameBreakdown.reduce((best, cur) =>
                        cur.playerPoints > best.playerPoints ? cur : best,
                      )
                    : null;
                const bestMeta = bestStage
                  ? DUEL_TEN_MINIGAMES_CATALOG.find((m) => m.id === bestStage.minigameId)
                  : null;

                return (
                  <div className="mt-1.5 rounded-xl border border-[#dfb580] bg-[#fffaf0] p-2 text-left shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#ecd2aa] pb-1">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-black uppercase tracking-wide text-[#5c2c10]">
                        <Gauge className="h-3.5 w-3.5 text-[#b45309]" />
                        <span>
                          {lang === 'en'
                            ? '10-Minigame Performance Breakdown'
                            : 'Desglose de Rendimiento · 10 Minijuegos'}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[10px] font-extrabold text-[#7c3d12]">
                        {lang === 'en'
                          ? `You ${playerWinsCount} · Rival ${rivalWinsCount}`
                          : `Tú ${playerWinsCount} · Rival ${rivalWinsCount}`}
                      </span>
                    </div>

                    {/* 3 métricas clave de rendimiento */}
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      <div className="rounded-lg border border-[#e5c290] bg-white px-2 py-1">
                        <span className="block text-[9px] font-bold uppercase tracking-wide text-[#7c4d2b]">
                          {lang === 'en' ? 'Won' : 'Retos ganados'}
                        </span>
                        <span className="font-mono-tabular text-[12px] font-black text-[#047857]">
                          {playerWinsCount}/{DUEL_TEN_MINIGAMES_CATALOG.length}
                        </span>
                      </div>
                      <div className="rounded-lg border border-[#e5c290] bg-white px-2 py-1">
                        <span className="block text-[9px] font-bold uppercase tracking-wide text-[#7c4d2b]">
                          {lang === 'en' ? 'Avg Reaction' : 'Reacción prom.'}
                        </span>
                        <span className="font-mono-tabular inline-flex items-center gap-0.5 text-[12px] font-black text-[#361c10]">
                          <Zap className="h-3 w-3 text-[#d97706]" />
                          {avgReactionSec}s
                        </span>
                      </div>
                      <div className="rounded-lg border border-[#e5c290] bg-white px-2 py-1">
                        <span className="block text-[9px] font-bold uppercase tracking-wide text-[#7c4d2b]">
                          {lang === 'en' ? 'Best Minigame' : 'Mejor minijuego'}
                        </span>
                        <span className="block truncate text-[11px] font-black text-[#b45309]">
                          {bestMeta && bestStage
                            ? `${lang === 'en' ? bestMeta.shortEn : bestMeta.shortEs} · ${bestStage.playerPoints}`
                            : lang === 'en'
                              ? '—'
                              : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Cuadrícula compacta de los 10 retos */}
                    <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {DUEL_TEN_MINIGAMES_CATALOG.map((meta) => {
                        const row = breakdownByStage.get(meta.index);
                        const isBest = Boolean(bestStage && row && bestStage.stageNumber === row.stageNumber);
                        return (
                          <div
                            key={meta.id}
                            className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-[10px] ${
                              !row
                                ? 'border-[#ecd7b7] bg-[#fdf6e9]/60 text-[#9a7250]'
                                : row.winner === 'player'
                                  ? 'border-[#10b981]/45 bg-[#ecfdf5] text-[#064e3b]'
                                  : row.winner === 'rival'
                                    ? 'border-[#f87171]/40 bg-[#fff1f0] text-[#7f1d1d]'
                                    : 'border-[#f59e0b]/45 bg-[#fffbeb] text-[#78350f]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-1">
                              <span className="font-mono-tabular shrink-0 text-[9.5px] font-black opacity-75">
                                #{meta.index}
                              </span>
                              <span className="truncate font-extrabold">
                                {lang === 'en' ? meta.shortEn : meta.shortEs}
                              </span>
                              {isBest && (
                                <Sparkles
                                  className="h-3 w-3 shrink-0 text-[#d97706]"
                                  aria-label={lang === 'en' ? 'Best minigame' : 'Mejor minijuego'}
                                />
                              )}
                            </div>

                            {row ? (
                              <div className="flex shrink-0 items-center gap-1.5">
                                <span className="font-mono-tabular text-[9.5px] font-bold opacity-85">
                                  {row.playerPoints}–{row.rivalPoints} · {row.reactionSec}s
                                </span>
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-black ${
                                    row.winner === 'player'
                                      ? 'bg-[#059669] text-white'
                                      : row.winner === 'rival'
                                        ? 'bg-[#dc2626] text-white'
                                        : 'bg-[#d97706] text-white'
                                  }`}
                                >
                                  {row.winner === 'player' ? (
                                    <>
                                      <Check className="h-2.5 w-2.5" />
                                      <span>{lang === 'en' ? 'You' : 'Tú'}</span>
                                    </>
                                  ) : row.winner === 'rival' ? (
                                    <>
                                      <X className="h-2.5 w-2.5" />
                                      <span>{lang === 'en' ? 'Rival' : 'Rival'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Minus className="h-2.5 w-2.5" />
                                      <span>{lang === 'en' ? 'Tie' : 'Empate'}</span>
                                    </>
                                  )}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[9.5px] font-semibold opacity-70">
                                {lang === 'en' ? 'Skipped' : 'Sin jugar'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Tabla comparativa: Tu Panadería vs Rival (Tiempo, Precisión, Puntaje Total y Reputación) */}
              {finalSummary ? (
                <div className="mt-1 grid grid-cols-1 gap-1.5 text-left sm:grid-cols-2">
                  {/* Columna Jugador */}
                  <div className="rounded-xl border border-[#10b981]/50 bg-[#fffcf5] p-1.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-1 border-b border-[#e5c290] pb-1">
                      <div className="min-w-0">
                        <span className="block text-[8.5px] font-extrabold uppercase tracking-wider text-[#047857]">
                          {lang === 'en' ? 'Your Bakery' : 'Tu Panadería'}
                        </span>
                        <span className="block truncate text-[11px] font-extrabold text-[#361c10]">
                          {finalSummary.player.fullTag}
                        </span>
                      </div>
                      <span className="font-mono-tabular shrink-0 rounded-md bg-[#d1fae5] px-1.5 py-0.5 text-[10.5px] font-black text-[#047857]">
                        {lang === 'en' ? 'Rank' : 'Rango'} {finalSummary.player.grade}
                      </span>
                    </div>

                    <div className="mt-1 space-y-0.5 text-[10px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Total / Avg Time:' : 'Tiempo total / prom.:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#361c10]">
                          {finalSummary.player.totalElapsedSec}s ({finalSummary.player.avgOrderTimeSec}s/ped)
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Speed Score:' : 'Puntaje Velocidad:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#047857]">
                          +{finalSummary.player.speedScore.toLocaleString(locale)} pts
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Weighted Accuracy:' : 'Precisión ponderada:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#0d9488]">
                          {finalSummary.player.accuracyPct}% (+{finalSummary.player.accuracyScore.toLocaleString(locale)} pts)
                        </span>
                      </div>
                      {/* Desglose de los 3 rubros de precisión: 40% Ingredientes, 40% Horneado, 20% Acabado */}
                      <div className="rounded-lg border border-[#10b981]/30 bg-[#f0fdf9] px-1.5 py-0.5 text-[9.5px] leading-tight">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#065f46]">
                            {lang === 'en'
                              ? '• Ingredients & qty (40%):'
                              : '• Ingredientes y cant. (40%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#047857]">
                            {finalSummary.player.ingredientsAccuracyPct}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#065f46]">
                            {lang === 'en'
                              ? '• Optimal baking (40%):'
                              : '• Punto óptimo horneado (40%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#047857]">
                            {finalSummary.player.bakingAccuracyPct}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#065f46]">
                            {lang === 'en'
                              ? '• Finishing / toppings (20%):'
                              : '• Acabado / toppings (20%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#047857]">
                            {finalSummary.player.finishingAccuracyPct}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Error Penalties:' : 'Penalización errores:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#dc2626]">
                          -{finalSummary.player.penaltyPoints} pts ({finalSummary.player.errorCount} err)
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#ead0a8] pt-0.5 text-[11px]">
                        <span className="font-extrabold text-[#361c10]">
                          {lang === 'en' ? 'Total Score:' : 'Puntaje Total:'}
                        </span>
                        <span className="font-mono-tabular font-black text-[#047857]">
                          {finalSummary.player.totalScore.toLocaleString(locale)} pts
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-md bg-[#ecfdf5] px-1.5 py-0.5 text-[10px]">
                        <span className="font-extrabold text-[#047857]">
                          {lang === 'en' ? 'Reputation:' : 'Reputación:'}
                        </span>
                        <span className="font-mono-tabular font-black text-[#047857]">
                          +{finalSummary.player.reputationEarned} Rep (Total: {finalSummary.totalReputationAfter})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Columna Rival */}
                  <div className="rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-1.5 shadow-2xs">
                    <div className="flex items-center justify-between gap-1 border-b border-[#e5c290] pb-1">
                      <div className="min-w-0">
                        <span className="block text-[8.5px] font-extrabold uppercase tracking-wider text-[#b91c1c]">
                          {lang === 'en' ? 'Rival Chef' : 'Chef Rival'}
                        </span>
                        <span className="block truncate text-[11px] font-extrabold text-[#361c10]">
                          {finalSummary.rival.fullTag}
                        </span>
                      </div>
                      <span className="font-mono-tabular shrink-0 rounded-md bg-[#fee2e2] px-1.5 py-0.5 text-[10.5px] font-black text-[#b91c1c]">
                        {lang === 'en' ? 'Rank' : 'Rango'} {finalSummary.rival.grade}
                      </span>
                    </div>

                    <div className="mt-1 space-y-0.5 text-[10px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Total / Avg Time:' : 'Tiempo total / prom.:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#361c10]">
                          {finalSummary.rival.totalElapsedSec}s ({finalSummary.rival.avgOrderTimeSec}s/ped)
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Speed Score:' : 'Puntaje Velocidad:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#b45309]">
                          +{finalSummary.rival.speedScore.toLocaleString(locale)} pts
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Weighted Accuracy:' : 'Precisión ponderada:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#7c3aed]">
                          {finalSummary.rival.accuracyPct}% (+{finalSummary.rival.accuracyScore.toLocaleString(locale)} pts)
                        </span>
                      </div>
                      {/* Desglose de los 3 rubros de precisión del rival: 40% Ingredientes, 40% Horneado, 20% Acabado */}
                      <div className="rounded-lg border border-[#e3be8a]/65 bg-[#fff8ec] px-1.5 py-0.5 text-[9.5px] leading-tight">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#78350f]">
                            {lang === 'en'
                              ? '• Ingredients & qty (40%):'
                              : '• Ingredientes y cant. (40%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#b45309]">
                            {finalSummary.rival.ingredientsAccuracyPct}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#78350f]">
                            {lang === 'en'
                              ? '• Optimal baking (40%):'
                              : '• Punto óptimo horneado (40%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#b45309]">
                            {finalSummary.rival.bakingAccuracyPct}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-[#78350f]">
                            {lang === 'en'
                              ? '• Finishing / toppings (20%):'
                              : '• Acabado / toppings (20%):'}
                          </span>
                          <span className="font-mono-tabular font-extrabold text-[#b45309]">
                            {finalSummary.rival.finishingAccuracyPct}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#6b4228]">
                          {lang === 'en' ? 'Error Penalties:' : 'Penalización errores:'}
                        </span>
                        <span className="font-mono-tabular font-extrabold text-[#dc2626]">
                          -{finalSummary.rival.penaltyPoints} pts ({finalSummary.rival.errorCount} err)
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#ead0a8] pt-0.5 text-[11px]">
                        <span className="font-extrabold text-[#361c10]">
                          {lang === 'en' ? 'Total Score:' : 'Puntaje Total:'}
                        </span>
                        <span className="font-mono-tabular font-black text-[#dc2626]">
                          {finalSummary.rival.totalScore.toLocaleString(locale)} pts
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-md bg-[#fef3c7] px-1.5 py-0.5 text-[10px]">
                        <span className="font-extrabold text-[#92400e]">
                          {lang === 'en' ? 'Reputation:' : 'Reputación:'}
                        </span>
                        <span className="font-mono-tabular font-black text-[#92400e]">
                          +{finalSummary.rival.reputationEarned} Rep
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {isVictory ? (
                <div className="bakery-duel-feedback-pop mt-1 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff5cc] to-[#ffe699] px-2 py-0.5 text-[10.5px] font-extrabold text-[#6e3500]">
                  {challenge.isCityFinale
                    ? lang === 'en'
                      ? `CITY CONQUERED! +$${challenge.rewardMoney}${challenge.rewardTickets > 0 ? ` · +${challenge.rewardTickets} Tickets` : ''} · "NEW CITY" unlocked!`
                      : `¡CIUDAD CONQUISTADA! +$${challenge.rewardMoney}${challenge.rewardTickets > 0 ? ` · +${challenge.rewardTickets} Billetes` : ''} · ¡Mudanza opcional desbloqueada!`
                    : (challenge.rewardTickets > 0
                        ? text.duel.rewardUnlocked
                        : text.duel.rewardUnlockedNoTickets
                      )
                        .replace('{lv}', String(challenge.targetLevel))
                        .replace('{money}', String(challenge.rewardMoney))
                        .replace('{tickets}', String(challenge.rewardTickets))}
                </div>
              ) : (
                <div className="mt-1 rounded-lg border border-[#ee5a4f]/35 bg-[#ffe4e2] px-2 py-0.5 text-[10.5px] font-bold text-[#991b1b]">
                  {lang === 'en'
                    ? 'Your cash and bakery remain 100% intact — retry whenever you are ready!'
                    : 'Tu dinero y panadería quedan 100% intactos — ¡puedes jugar la revancha cuando quieras!'}
                </div>
              )}

              {/* Botones finales: Agregar amigo (si rival no es amigo), Jugar revancha, Nuevo desafío y Volver */}
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                {customRival && (
                  isCustomRivalAlreadyFriend ? (
                    <span className="inline-flex min-h-[30px] items-center gap-1 rounded-xl border border-[#10b981]/50 bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-extrabold text-[#047857]">
                      <UserCheck className="h-3 w-3" />
                      <span>{lang === 'en' ? 'Friends ✓' : 'Amigos ✓'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isAddingRivalFriend}
                      onClick={() => void handleAddPostDuelFriend()}
                      className="flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#10b981]/60 bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-extrabold text-[#047857] transition-colors hover:bg-[#d1fae5] disabled:opacity-60"
                    >
                      {isAddingRivalFriend ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>{lang === 'en' ? 'Adding...' : 'Agregando...'}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3 w-3" />
                          <span>{lang === 'en' ? 'Add Friend' : 'Agregar amigo'}</span>
                        </>
                      )}
                    </button>
                  )
                )}

                {/* 1. Jugar otra vez (revancha inmediata sin volver al menú principal) */}
                <button
                  type="button"
                  onClick={() => launchActiveDuel(true)}
                  className="flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-1.5 text-[11.5px] font-extrabold text-[#3f1a06] shadow-2xs transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{lang === 'en' ? 'Play Again' : 'Jugar otra vez'}</span>
                </button>

                {/* 2. Buscar nuevo rival (encadena búsqueda clasificatoria directa) */}
                <button
                  type="button"
                  onClick={() => {
                    if (onFindNewRival) {
                      onFindNewRival();
                    } else if (onNewChallenge) {
                      onNewChallenge();
                    } else {
                      launchActiveDuel(true);
                    }
                  }}
                  className="flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#b45309] bg-gradient-to-b from-[#fff5e2] to-[#fde4b4] px-3 py-1.5 text-[11.5px] font-extrabold text-[#5c2c10] transition-colors hover:from-[#ffefd1] hover:to-[#fbd692]"
                >
                  <Search className="h-3.5 w-3.5 text-[#b45309]" />
                  <span>{lang === 'en' ? 'Find New Rival' : 'Buscar nuevo rival'}</span>
                </button>

                {!isVictory && onAdRetry && (
                  <button
                    type="button"
                    onClick={() => onAdRetry(() => launchActiveDuel(true))}
                    className="flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#10b981]/50 bg-[#ecfdf5] px-2 py-1 text-[11px] font-extrabold text-[#047857] hover:bg-[#d1fae5]"
                  >
                    <Ticket className="h-3 w-3" />
                    <span>{lang === 'en' ? '+Tickets (Ad)' : '+Tickets (Anuncio)'}</span>
                  </button>
                )}

                {/* 3. Volver al lobby / panadería (reclamando victoria si ganó) */}
                {isVictory ? (
                  <button
                    type="button"
                    onClick={() =>
                      onWin(
                        finalSummary?.player.totalScore ?? playerScore,
                        finalSummary?.player.reputationEarned ?? 20,
                      )
                    }
                    className="flex min-h-[30px] cursor-pointer items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1 text-[11px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                  >
                    <Trophy className="h-3 w-3" />
                    <span>
                      {lang === 'en'
                        ? 'Back to Lobby / Bakery (Claim)'
                        : 'Volver al lobby/panadería'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReturnAfterDefeat}
                    className="min-h-[30px] cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffcf5] px-2.5 py-1 text-[11px] font-extrabold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
                  >
                    {lang === 'en' ? 'Back to Lobby / Bakery' : 'Volver al lobby/panadería'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

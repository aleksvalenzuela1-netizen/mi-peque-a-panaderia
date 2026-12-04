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
  Plane,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { getCityDuelText } from '../i18n/translations';
import { CityDuelConfig } from '../types/bakery';
import { RivalChefPortrait } from './RivalChefPortrait';

interface CulinaryDuelModalProps {
  challenge: CityDuelConfig;
  onWin: (finalScore: number) => void;
  onLose: () => void;
  onDefeatContinue?: () => void;
  onAdRetry?: (restartDuel: () => void) => void;
  onVictoryCelebration?: () => void;
  onClose: () => void;
}

type DuelStage = 'briefing' | 'active' | 'finished';
type RoundKind = 'precision_bake' | 'combo_order' | 'thief_defense';
type FinishReason = 'goal_reached' | 'beat_rival' | 'defeat';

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
  onWin,
  onLose,
  onDefeatContinue,
  onAdRetry,
  onVictoryCelebration,
  onClose,
}) => {
  const { lang, text } = useLanguage();
  const duelText = getCityDuelText(challenge, lang);
  const locale = lang === 'en' ? 'en-US' : 'es-ES';
  const duelCopyRef = useRef(text.duel);
  duelCopyRef.current = text.duel;
  const onLoseRef = useRef(onLose);
  onLoseRef.current = onLose;
  const onVictoryCelebrationRef = useRef(onVictoryCelebration);
  onVictoryCelebrationRef.current = onVictoryCelebration;
  const lossReportedRef = useRef(false);
  const winCelebratedRef = useRef(false);

  const totalDuration = challenge.duelDurationSeconds;
  const comboRoundLimit =
    challenge.fromLevel >= 2
      ? Math.max(4.4, 8.0 - (challenge.fromLevel - 2) * 0.72)
      : 0;
  const [duelStage, setDuelStage] = useState<DuelStage>('briefing');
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

  const activeDishPool = getDishPoolForLevel(challenge.fromLevel);
  const activeBakeDishes = getBakeDishesForLevel(challenge.fromLevel);
  const thiefRoundLimit = challenge.fromLevel >= 6 ? 2.6 : 3.2;

  // Alterna entre retos de horneado exacto, pedidos combinados y defensa antirrobo (Nv.3 y Nv.6)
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

  const heatRef = useRef<number>(0);
  const roundLockedRef = useRef<boolean>(false);
  const nextRoundTimerRef = useRef<number | null>(null);
  const timeLeftRef = useRef<number>(totalDuration);
  const playerScoreRef = useRef<number>(0);
  const feedbackSeqRef = useRef<number>(0);

  const { goldenMin, goldenMax, perfectMin, perfectMax } = precisionWindow;

  const pushFeedback = useCallback(
    (msg: string, tone: 'great' | 'ok' | 'bad') => {
      feedbackSeqRef.current += 1;
      setFeedback({ text: msg, tone, seq: feedbackSeqRef.current });
    },
    [],
  );

  const startNextRound = useCallback(
    (nextIdx: number) => {
      const nextKind = pickRoundKindForLevel(nextIdx, challenge.fromLevel);
      const bakePool = getBakeDishesForLevel(challenge.fromLevel);
      setRoundIndex(nextIdx);
      setRoundKind(nextKind);
      setFeedback(null);
      roundLockedRef.current = false;
      setRoundLocked(false);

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
      playerScoreRef.current = 0;
      timeLeftRef.current = totalDuration;
      heatRef.current = 0;
      roundLockedRef.current = false;
      const bakePool = getBakeDishesForLevel(challenge.fromLevel);

      setPlayerScore(0);
      setRivalScore(0);
      setStreak(0);
      setBestStreak(0);
      setChallengesWon(0);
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
    };
  }, []);

  // Reloj del duelo y avance realista del puntaje del rival (pausa automática si la app pasa a segundo plano)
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

      const ratio = Math.min(1, elapsed / totalDuration);
      // Curva con ligeras oleadas para sentirse como un rival cocinando por tandas
      const wave = Math.sin(ratio * Math.PI * 5) * 28;
      const expectedRival = Math.min(
        challenge.rivalTargetScore,
        Math.max(0, Math.round(challenge.rivalTargetScore * ratio + (ratio > 0.08 && ratio < 0.96 ? wave : 0))),
      );
      setRivalScore(expectedRival);

      if (remaining <= 0) {
        if (nextRoundTimerRef.current) {
          window.clearTimeout(nextRoundTimerRef.current);
          nextRoundTimerRef.current = null;
        }
        setRivalScore(challenge.rivalTargetScore);
        setTimeRemainingAtFinish(0);
        setFinishReason(
          playerScoreRef.current >= challenge.rivalTargetScore ? 'beat_rival' : 'defeat',
        );
        setDuelStage('finished');
      }
    }, 100);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [duelStage, duelAttempt, totalDuration, challenge.rivalTargetScore]);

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

  // Animación fluida del indicador de calor para "Hornear en el punto exacto" (pausa en segundo plano)
  useEffect(() => {
    if (duelStage !== 'active' || roundKind !== 'precision_bake' || roundLocked) {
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
        pushFeedback(duelCopyRef.current.burnedMsg, 'bad');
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
  }, [duelStage, roundKind, roundLocked, challenge.fromLevel, scheduleNextRound, pushFeedback]);

  // Reloj de presión para pedidos combinados a partir del nivel 2
  useEffect(() => {
    if (
      duelStage !== 'active' ||
      roundKind !== 'combo_order' ||
      roundLocked ||
      comboRoundLimit <= 0
    ) {
      return;
    }

    let startTs = performance.now();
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
        pushFeedback(duelCopyRef.current.comboTimeoutMsg, 'bad');
        scheduleNextRound(460);
      }
    }, 80);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [duelStage, roundKind, roundLocked, roundIndex, comboRoundLimit, scheduleNextRound, pushFeedback]);

  // Reloj de alerta antirrobo nocturna (Niveles 3 y 6)
  useEffect(() => {
    if (duelStage !== 'active' || roundKind !== 'thief_defense' || roundLocked) {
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
  }, [duelStage, roundKind, roundLocked, roundIndex, thiefRoundLimit, lang, scheduleNextRound, pushFeedback]);

  const handlePullFromOven = useCallback(() => {
    if (duelStage !== 'active' || roundKind !== 'precision_bake' || roundLockedRef.current) {
      return;
    }

    const val = heatRef.current;
    let basePoints = 0;
    let nextStreak = streak;
    let msg = '';
    let tone: 'great' | 'ok' | 'bad' = 'ok';

    if (val >= perfectMin && val <= perfectMax) {
      nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      basePoints = Math.round(185 * mult);
      msg = duelCopyRef.current.perfectMsg.replace('{pts}', String(basePoints));
      tone = 'great';
      soundEngine.playGoldenTicket();
      setChallengesWon((c) => c + 1);
    } else if (val >= goldenMin && val <= goldenMax) {
      nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      basePoints = Math.round(125 * mult);
      msg = duelCopyRef.current.goldenMsg.replace('{pts}', String(basePoints));
      tone = 'ok';
      soundEngine.playOvenDing();
      setChallengesWon((c) => c + 1);
    } else if (val < goldenMin) {
      nextStreak = 0;
      basePoints = val >= 40 ? 30 : 10;
      msg = duelCopyRef.current.rawMsg.replace('{pts}', String(basePoints));
      tone = 'bad';
      soundEngine.playBakeStart();
    } else {
      nextStreak = 0;
      basePoints = 15;
      msg = duelCopyRef.current.overbakedMsg.replace('{pts}', String(basePoints));
      tone = 'bad';
      soundEngine.playCustomerUnhappy();
    }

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
    streak,
    perfectMin,
    perfectMax,
    goldenMin,
    goldenMax,
    challenge.rivalTargetScore,
    scheduleNextRound,
    pushFeedback,
  ]);

  // Atajo Espacio para iniciar en briefing o sacar del horno durante precisión
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && duelStage === 'active' && roundKind === 'precision_bake') {
        e.preventDefault();
        e.stopPropagation();
        handlePullFromOven();
      } else if ((e.code === 'Space' || e.code === 'Enter') && duelStage === 'briefing') {
        e.preventDefault();
        e.stopPropagation();
        launchActiveDuel(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [duelStage, roundKind, handlePullFromOven, launchActiveDuel]);

  const handleSelectComboDish = (dishId: DishOption['id']) => {
    if (duelStage !== 'active' || roundKind !== 'combo_order' || roundLockedRef.current) {
      return;
    }

    const expected = comboOrder[comboCursor];
    if (dishId === expected) {
      const nextCursor = comboCursor + 1;
      if (nextCursor >= comboOrder.length) {
        const nextStreak = streak + 1;
        const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
        const speedBonus = comboRoundLimit > 0 && comboTimeRatio > 0.35 ? 18 : 0;
        const pts = Math.round(215 * mult) + speedBonus;
        const nextScore = playerScoreRef.current + pts;
        playerScoreRef.current = nextScore;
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
      soundEngine.playCustomerUnhappy();
      setStreak(0);
      setComboCursor(0);
      pushFeedback(duelCopyRef.current.comboWrongMsg, 'bad');
    }
  };

  const handleCatchDuelThief = (spotIdx: number) => {
    if (duelStage !== 'active' || roundKind !== 'thief_defense' || roundLockedRef.current) {
      return;
    }
    if (spotIdx === thiefSpotIdx) {
      const nextStreak = streak + 1;
      const mult = 1 + Math.min(0.6, (nextStreak - 1) * 0.15);
      const pts = Math.round(230 * mult);
      const nextScore = playerScoreRef.current + pts;
      playerScoreRef.current = nextScore;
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
      soundEngine.playCustomerUnhappy();
      setStreak(0);
      pushFeedback(
        lang === 'en' ? 'Wrong door! Tap the red prowler!' : '¡Puerta equivocada! ¡Toca al ladrón!',
        'bad',
      );
    }
  };

  const isVictory =
    finishReason === 'goal_reached' || playerScore >= Math.max(rivalScore, challenge.rivalTargetScore);

  useEffect(() => {
    if (duelStage === 'finished') {
      if (isVictory) {
        soundEngine.playLevelUp();
        if (!winCelebratedRef.current) {
          winCelebratedRef.current = true;
          onVictoryCelebrationRef.current?.();
        }
      } else {
        soundEngine.playCustomerUnhappy();
      }
    }
  }, [duelStage, isVictory]);

  const handleModalClose = useCallback(() => {
    if (duelStage === 'finished') {
      if (isVictory) {
        onWin(playerScore);
      } else {
        reportLossOnce();
        onClose();
      }
      return;
    }
    onClose();
  }, [duelStage, isVictory, onWin, playerScore, reportLossOnce, onClose]);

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
    if (onDefeatContinue) {
      onDefeatContinue();
    } else {
      onClose();
    }
  }, [reportLossOnce, onDefeatContinue, onClose]);

  const targetScore = challenge.rivalTargetScore;
  const maxBarScore = Math.max(targetScore, playerScore, rivalScore, 100);
  const playerPct = Math.min(100, Math.round((playerScore / maxBarScore) * 100));
  const rivalPct = Math.min(100, Math.round((rivalScore / maxBarScore) * 100));
  const goalPct = Math.min(100, Math.round((playerScore / Math.max(1, targetScore)) * 100));
  const pointsToGoal = Math.max(0, targetScore - playerScore);
  const scoreDiff = playerScore - rivalScore;
  const streakMultLabel = streak >= 2 ? `×${(1 + Math.min(0.6, (streak - 1) * 0.15)).toFixed(2)}` : null;

  const inGoldenNow = heatPct >= goldenMin && heatPct <= goldenMax;
  const inPerfectNow = heatPct >= perfectMin && heatPct <= perfectMax;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/78 p-1.5 pt-11 sm:p-2 sm:pt-12"
      onClick={handleModalClose}
    >
      <div
        className="bakery-duel-modal-in flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[680px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera oscura compacta en una sola línea */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-2.5 py-1.5 text-[#fff9ef] sm:px-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <Swords className="bakery-duel-flame-dance h-3.5 w-3.5 shrink-0 text-[#ffd54f] sm:h-4 sm:w-4" />
            <h2 className="font-display truncate text-xs font-bold leading-tight text-[#fff9ef] sm:text-sm">
              {duelText.challengeTitle}
            </h2>
            <span className="hidden shrink-0 text-[11px] font-bold text-[#ffd54f] sm:inline">
              · {duelText.cityName}, {duelText.countryName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              className={`font-mono-tabular flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-extrabold ${
                duelStage === 'active' && timeLeft <= 8
                  ? 'bakery-duel-urgent border-[#ff7a64]/80 bg-[#b91c1c] text-white'
                  : duelStage === 'active' && timeLeft <= 15
                    ? 'border-[#f59e0b]/80 bg-[#92400e] text-[#fef3c7]'
                    : 'border-[#ffd54f]/55 bg-[#471d0c] text-[#ffd54f]'
              }`}
              aria-label={`${duelStage === 'briefing' ? totalDuration : timeLeft}s`}
            >
              <Clock className="h-3 w-3" />
              <span>{duelStage === 'briefing' ? totalDuration : timeLeft}s</span>
            </div>

            <button
              type="button"
              onClick={handleModalClose}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-0.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={text.common.close}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{text.common.close}</span>
            </button>
          </div>
        </div>

        {/* Barra delgada de cuenta regresiva visible durante el duelo */}
        {duelStage === 'active' && (
          <div className="h-1.5 w-full shrink-0 bg-[#3f1a0c]">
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

        {/* Contenido sin scroll vertical */}
        <div className="min-h-0 flex-1 overflow-hidden p-1.5 sm:p-2">
          {/* Marcador VS en tiempo real (visible en activo y resultado) */}
          {duelStage !== 'briefing' && (
            <div className="rounded-xl border border-[#e3be8a] bg-[#fff4de] px-2 py-1.5">
              {/* Fila compacta de meta concreta + comparación viva */}
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1 border-b border-[#ecd8bc] pb-1 text-[10px] font-extrabold sm:text-[11px]">
                <div className="flex items-center gap-1 text-[#6b4228]">
                  <Target className="h-3 w-3 shrink-0 text-[#b45309]" />
                  <span>
                    {text.duel.targetGoalTag.replace('{target}', targetScore.toLocaleString(locale))}
                  </span>
                  <span className="font-mono-tabular rounded bg-[#fffcf5] px-1 py-0.2 text-[#047857]">
                    {goalPct}%
                  </span>
                </div>

                {duelStage === 'active' && (
                  <div className="flex items-center gap-1">
                    {pointsToGoal > 0 && pointsToGoal <= 240 && (
                      <span className="font-mono-tabular rounded bg-[#fef3c7] px-1.5 py-0.2 text-[#92400e]">
                        {text.duel.toGoalTag.replace('{gap}', String(pointsToGoal))}
                      </span>
                    )}
                    <span
                      className={`font-mono-tabular rounded px-1.5 py-0.2 ${
                        scoreDiff > 0
                          ? 'bg-[#d1fae5] text-[#047857]'
                          : scoreDiff < 0
                            ? 'bg-[#fee2e2] text-[#b91c1c]'
                            : 'bg-[#fef3c7] text-[#92400e]'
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
                    <span className="truncate text-[10px] font-bold text-[#047857] sm:text-[11px]">
                      {text.duel.yourBakery}
                      {streakMultLabel ? (
                        <span className="ml-1 inline-block rounded bg-[#fef3c7] px-1 text-[#b45309]">
                          {streakMultLabel}
                        </span>
                      ) : null}
                    </span>
                    <span
                      key={playerScore}
                      className={`font-mono-tabular shrink-0 text-xs font-extrabold text-[#047857] sm:text-sm ${
                        playerScore > 0 ? 'bakery-duel-score-pop' : ''
                      }`}
                    >
                      {playerScore.toLocaleString(locale)}
                    </span>
                  </div>
                  <div className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#16be7e] to-[#047857] transition-[width] duration-150"
                      style={{ width: `${playerPct}%` }}
                    />
                  </div>
                </div>

                {/* Separador VS central */}
                <div className="flex shrink-0 items-center justify-center px-0.5 text-center">
                  <span className="bakery-duel-vs-pulse rounded bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#ffd54f]">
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
                        <span className="truncate text-[10px] font-bold text-[#dc2626] sm:text-[11px]">
                          {duelText.rivalName}
                        </span>
                        <span className="font-mono-tabular shrink-0 text-xs font-extrabold text-[#b91c1c] sm:text-sm">
                          {rivalScore.toLocaleString(locale)}
                        </span>
                      </div>
                      <div className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#ff7a64] to-[#dc2626] transition-[width] duration-150"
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
            /* PANTALLA DE INICIO CLARO DEL DUELO (OBJETIVO + TIEMPO + PREMIO) */
            <div className="bakery-duel-round-in rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2 sm:p-3">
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
                  <div className="inline-flex items-center gap-1 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#92400e]">
                    <Target className="h-3 w-3" />
                    <span>{text.duel.briefingBadge}</span>
                  </div>
                  <h3 className="font-display mt-0.5 text-sm font-bold leading-snug text-[#361c10] sm:text-base">
                    {text.duel.briefingGoal
                      .replace('{target}', targetScore.toLocaleString(locale))
                      .replace('{rival}', duelText.rivalName)
                      .replace('{sec}', String(totalDuration))}
                  </h3>
                </div>
              </div>

              {/* Resumen compacto de objetivo, reloj y cómo sumar puntos */}
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                <div className="flex items-center gap-1.5 rounded-lg border border-[#e3be8a] bg-[#fffcf5] px-2 py-1">
                  <Flame className="bakery-duel-flame-dance h-3.5 w-3.5 shrink-0 text-[#ee5a4f]" />
                  <span className="text-[11px] font-bold leading-tight text-[#5a2813]">
                    {text.duel.briefingOvenHint}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-[#e3be8a] bg-[#fffcf5] px-2 py-1">
                  <Sparkles className="bakery-duel-vs-pulse h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
                  <span className="text-[11px] font-bold leading-tight text-[#5a2813]">
                    {text.duel.briefingComboHint}
                  </span>
                </div>
              </div>

              {/* Premio visible antes de comenzar */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f59e0b]/45 bg-[#fff5cc] px-2.5 py-1 text-[11px] font-extrabold text-[#6e3500]">
                <span>{text.duel.briefingRewardLabel}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular flex items-center gap-1 text-[#047857]">
                    <Coins className="h-3.5 w-3.5" />
                    +${challenge.rewardMoney}
                  </span>
                  {challenge.rewardTickets > 0 && (
                    <span className="font-mono-tabular flex items-center gap-1 text-[#b45309]">
                      <Ticket className="h-3.5 w-3.5" />
                      +{challenge.rewardTickets}
                    </span>
                  )}
                  <span className="text-[#6d28d9]">
                    {text.common.level} {challenge.targetLevel}
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[34px] cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffcf5] px-3.5 py-1 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
                >
                  {text.duel.backToBakery}
                </button>
                <button
                  type="button"
                  onClick={() => launchActiveDuel(false)}
                  className="flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-1 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-transform hover:scale-[1.01] hover:from-[#ffe277] hover:to-[#f09b1d] active:scale-[0.98] sm:flex-initial sm:text-sm"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{text.duel.startDuelBtn}</span>
                </button>
              </div>
            </div>
          ) : duelStage === 'active' ? (
            <div key={`${duelAttempt}_${roundIndex}_${roundKind}`} className="bakery-duel-round-in mt-1">
              {roundKind === 'precision_bake' ? (
                /* RETO A: HORNEAR EN EL PUNTO EXACTO SIN QUEMAR (clic en barra, tarjeta o botón) */
                <div
                  key={feedback?.tone === 'bad' ? `bake_bad_${feedback.seq}` : 'bake_card'}
                  onClick={handlePullFromOven}
                  className={`flex flex-col items-center rounded-xl border bg-[#fffcf5] p-1.5 text-center shadow-xs select-none transition-colors sm:p-2 ${
                    inPerfectNow
                      ? 'border-[#16be7e]'
                      : inGoldenNow
                        ? 'border-[#f59e0b]'
                        : 'border-[#e3be8a]'
                  } ${feedback?.tone === 'bad' ? 'bakery-duel-shake' : ''} ${
                    roundLocked ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-left">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Flame className="bakery-duel-flame-dance h-4 w-4 shrink-0 text-[#ee5a4f]" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold leading-tight text-[#b45309]">
                          {text.duel.precisionKicker.replace('{n}', String(roundIndex + 1))}
                        </div>
                        <h3 className="truncate text-xs font-bold leading-tight text-[#361c10] sm:text-sm">
                          {text.duel.precisionTitle.replace(
                            '{dish}',
                            text.duel.dishes[bakeTargetDish.id],
                          )}
                        </h3>
                      </div>
                    </div>
                    <div className={inGoldenNow ? 'bakery-duel-slot-active shrink-0' : 'shrink-0'}>
                      <DishIcon id={bakeTargetDish.id} className="h-6 w-6" />
                    </div>
                  </div>

                  {/* Barra de temperatura / cocción con zonas marcadas (clicable) */}
                  <div className="mt-1 w-full">
                    <div className="relative h-6 w-full overflow-hidden rounded-lg border border-[#dfb580] bg-[#f7e7cc] sm:h-7">
                      {/* Zona dorada aceptable */}
                      <div
                        className={`absolute top-0 bottom-0 bg-[#fde077] ${
                          inGoldenNow ? 'bakery-duel-zone-glow' : ''
                        }`}
                        style={{
                          left: `${goldenMin}%`,
                          width: `${goldenMax - goldenMin}%`,
                        }}
                      />
                      {/* Núcleo exacto */}
                      <div
                        className="bakery-duel-zone-glow absolute top-0 bottom-0 border-x border-[#b45309]/55 bg-[#f59e0b]"
                        style={{
                          left: `${perfectMin}%`,
                          width: `${perfectMax - perfectMin}%`,
                        }}
                      />
                      {/* Zona de quemado */}
                      <div
                        className="absolute top-0 right-0 bottom-0 bg-[#ef4444]/40"
                        style={{ left: `${goldenMax}%` }}
                      />

                      {/* Barra de progreso actual */}
                      <div
                        className={`absolute top-0 bottom-0 left-0 ${
                          inPerfectNow
                            ? 'bg-[#059669]/35'
                            : inGoldenNow
                              ? 'bg-[#d97706]/30'
                              : 'bg-[#4e210e]/25'
                        }`}
                        style={{ width: `${heatPct}%` }}
                      />
                      {/* Aguja indicadora */}
                      <div
                        className={`absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-xs transition-transform duration-75 ${
                          inPerfectNow
                            ? 'scale-y-105 bg-[#059669]'
                            : inGoldenNow
                              ? 'scale-y-105 bg-[#b45309]'
                              : 'bg-[#361c10]'
                        }`}
                        style={{ left: `${heatPct}%` }}
                      />
                    </div>

                    <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold leading-tight">
                      <span className="text-[#8a5b3c]">{text.duel.raw}</span>
                      <span className={inGoldenNow ? 'text-[#047857]' : 'text-[#b45309]'}>
                        {text.duel.goldenZone
                          .replace('{min}', String(goldenMin))
                          .replace('{max}', String(goldenMax))}
                      </span>
                      <span className="text-[#dc2626]">{text.duel.burn}</span>
                    </div>
                  </div>

                  {feedback && (
                    <div
                      key={feedback.seq}
                      className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold leading-tight sm:text-xs ${
                        feedback.tone === 'great'
                          ? 'bakery-duel-feedback-pop border-[#16be7e]/60 bg-[#d1fae5] text-[#047857]'
                          : feedback.tone === 'ok'
                            ? 'bakery-duel-feedback-pop border-[#f59e0b]/60 bg-[#fef3c7] text-[#92400e]'
                            : 'bakery-duel-shake border-[#ef4444]/50 bg-[#fee2e2] text-[#b91c1c]'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={roundLocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePullFromOven();
                    }}
                    className={`mt-1.5 flex min-h-[36px] w-full max-w-xs cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-1 text-xs font-extrabold shadow-sm transition-transform hover:from-[#ffe277] hover:to-[#f09b1d] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:text-sm ${
                      inGoldenNow
                        ? 'scale-[1.02] bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#059669] text-white'
                        : 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06]'
                    }`}
                  >
                    <Flame className="h-4 w-4" />
                    <span>{text.duel.pullOvenBtn}</span>
                  </button>
                </div>
              ) : roundKind === 'thief_defense' ? (
                /* RETO C: DEFENSA NOCTURNA ANTIRROBO (NIVELES 3 Y 6) */
                <div
                  key={feedback?.tone === 'bad' ? `thief_bad_${feedback.seq}` : 'thief_card'}
                  className={`flex flex-col items-center rounded-xl border border-[#dc2626]/60 bg-[#1e1b2e] p-2 text-[#fff9ef] shadow-xs sm:p-2.5 ${
                    feedback?.tone === 'bad' ? 'bakery-duel-shake' : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-[#f87171]" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold leading-tight text-[#fca5a5]">
                          {lang === 'en'
                            ? `ROUND ${roundIndex + 1} · NIGHT-SHIFT SECURITY`
                            : `RONDA ${roundIndex + 1} · ALERTA NOCTURNA`}
                        </div>
                        <h3 className="truncate text-xs font-bold leading-tight text-white sm:text-sm">
                          {lang === 'en'
                            ? 'Tap the prowler before they grab the cash!'
                            : '¡Toca al ladrón antes de que robe la caja!'}
                        </h3>
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 rounded-full bg-[#7f1d1d] px-2 py-0.5 text-[11px] font-extrabold text-[#fecaca]">
                      {thiefTimeLeftSec.toFixed(1)}s
                    </span>
                  </div>

                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#3b3355]">
                    <div
                      className="h-full bg-gradient-to-r from-[#ef4444] to-[#f97316] transition-[width] duration-75"
                      style={{ width: `${Math.round(thiefTimeRatio * 100)}%` }}
                    />
                  </div>

                  <div className="mt-2 grid w-full max-w-md grid-cols-3 gap-2">
                    {[
                      { es: 'Puerta', en: 'Door' },
                      { es: 'Caja', en: 'Register' },
                      { es: 'Vitrina', en: 'Display' },
                    ].map((spot, idx) => {
                      const hasThief = idx === thiefSpotIdx;
                      return (
                        <button
                          key={spot.en}
                          type="button"
                          disabled={roundLocked}
                          onClick={() => handleCatchDuelThief(idx)}
                          className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-extrabold transition-transform active:scale-95 disabled:opacity-60 ${
                            hasThief
                              ? 'border-[#fca5a5] bg-gradient-to-b from-[#ef4444] to-[#b91c1c] text-white shadow-md ring-2 ring-[#f87171]/60'
                              : 'border-[#4c436b] bg-[#2a2540] text-[#c4bddb] hover:bg-[#342e4f]'
                          }`}
                        >
                          <ShieldAlert
                            className={`h-4 w-4 ${hasThief ? 'text-[#fef08a]' : 'text-[#6d648c]'}`}
                          />
                          <span>
                            {hasThief
                              ? lang === 'en'
                                ? 'CATCH!'
                                : '¡ATRAPAR!'
                              : lang === 'en'
                                ? spot.en
                                : spot.es}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {feedback && (
                    <div
                      key={feedback.seq}
                      className={`mt-1.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold leading-tight ${
                        feedback.tone === 'great'
                          ? 'border-[#34d399]/60 bg-[#064e3b] text-[#a7f3d0]'
                          : 'border-[#f87171]/60 bg-[#7f1d1d] text-[#fecaca]'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                </div>
              ) : (
                /* RETO B: ARMAR PEDIDO COMBINADO EN ORDEN */
                <div
                  key={feedback?.tone === 'bad' ? `combo_bad_${feedback.seq}` : 'combo_card'}
                  className={`flex flex-col items-center rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-1.5 shadow-xs sm:p-2 ${
                    feedback?.tone === 'bad' ? 'bakery-duel-shake' : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Sparkles className="bakery-duel-vs-pulse h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold leading-tight text-[#7c3aed]">
                          {text.duel.comboKicker.replace('{n}', String(roundIndex + 1))}
                        </div>
                        <h3 className="truncate text-xs font-bold leading-tight text-[#361c10] sm:text-sm">
                          {challenge.fromLevel === 4
                            ? lang === 'en'
                              ? 'Timed Catering Tray Order'
                              : 'Bandeja de Catering Cronometrada'
                            : challenge.fromLevel === 2
                              ? lang === 'en'
                                ? 'Seated Coffee & Bread Order'
                                : 'Pedido de Mesa: Café y Pan'
                              : text.duel.comboTitle}
                        </h3>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {comboRoundLimit > 0 && (
                        <span
                          className={`font-mono-tabular rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                            comboTimeLeftSec <= 2
                              ? 'bakery-duel-urgent bg-[#fee2e2] text-[#b91c1c]'
                              : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {comboTimeLeftSec.toFixed(1)}s
                        </span>
                      )}
                      <span className="font-mono-tabular rounded-full bg-[#f5ecff] px-2 py-0.5 text-xs font-bold text-[#6d28d9]">
                        {comboCursor}/{comboOrder.length}
                      </span>
                    </div>
                  </div>

                  {comboRoundLimit > 0 && (
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                      <div
                        className={`h-full transition-[width] duration-75 ${
                          comboTimeLeftSec <= 2 ? 'bg-[#ef4444]' : 'bg-[#7c3aed]'
                        }`}
                        style={{ width: `${Math.round(comboTimeRatio * 100)}%` }}
                      />
                    </div>
                  )}

                  {/* Secuencia solicitada */}
                  <div className="mt-1 flex w-full flex-wrap items-center justify-center gap-1 rounded-lg border border-[#e3be8a] bg-[#fff4de] p-1 sm:gap-1.5">
                    {comboOrder.map((itemId, idx) => {
                      const done = idx < comboCursor;
                      const isCurrent = idx === comboCursor;
                      return (
                        <div
                          key={`${itemId}_${idx}`}
                          className={`flex min-w-[52px] flex-col items-center rounded-lg border px-1.5 py-0.5 transition-colors sm:min-w-[62px] ${
                            done
                              ? 'border-[#16be7e] bg-[#ecfdf5]'
                              : isCurrent
                                ? 'bakery-duel-slot-active border-[#f59e0b] bg-[#fff8dc] ring-2 ring-[#f59e0b]/45'
                                : 'border-[#e3be8a] bg-[#fffcf5] opacity-75'
                          }`}
                        >
                          <div className="relative">
                            <DishIcon id={itemId} className="h-4 w-4 sm:h-5 sm:w-5" />
                            {done && (
                              <span className="bakery-duel-feedback-pop absolute -top-1 -right-2 flex h-3 w-3 items-center justify-center rounded-full bg-[#059669] text-white">
                                <Check className="h-2 w-2" />
                              </span>
                            )}
                          </div>
                          <span className="mt-0.5 text-[10px] font-bold leading-tight text-[#361c10]">
                            {idx + 1}. {text.duel.dishes[itemId]}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Botonera de selección rápida centrada */}
                  <div
                    className={`mx-auto mt-1 grid w-full max-w-lg gap-1.5 ${
                      activeDishPool.length <= 3
                        ? 'grid-cols-3'
                        : activeDishPool.length <= 5
                          ? 'grid-cols-3 sm:grid-cols-5'
                          : 'grid-cols-3 sm:grid-cols-6'
                    }`}
                  >
                    {activeDishPool.map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        disabled={roundLocked}
                        onClick={() => handleSelectComboDish(dish.id)}
                        className="flex min-h-[36px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-[#e3be8a] bg-[#fffaf1] px-1 py-0.5 text-[10px] font-bold text-[#361c10] transition-transform hover:scale-[1.03] hover:border-[#0d9488] hover:bg-[#e6fcf8] active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:text-[11px]"
                      >
                        <DishIcon id={dish.id} className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span className="truncate">{text.duel.dishes[dish.id]}</span>
                      </button>
                    ))}
                  </div>

                  {feedback && (
                    <div
                      key={feedback.seq}
                      className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-center text-[11px] font-extrabold leading-tight sm:text-xs ${
                        feedback.tone === 'great'
                          ? 'bakery-duel-feedback-pop border-[#16be7e]/60 bg-[#d1fae5] text-[#047857]'
                          : feedback.tone === 'ok'
                            ? 'bakery-duel-feedback-pop border-[#f59e0b]/60 bg-[#fef3c7] text-[#92400e]'
                            : 'bakery-duel-shake border-[#ef4444]/50 bg-[#fee2e2] text-[#b91c1c]'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* PANTALLA DE RESULTADO DEL DUELO */
            <div
              className={`bakery-duel-round-in mt-1 rounded-xl border p-2 text-center sm:p-2.5 ${
                isVictory
                  ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
                  : 'border-[#ee5a4f]/40 bg-[#fff1f0]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    isVictory
                      ? 'bakery-duel-trophy-celebrate bg-gradient-to-b from-[#16be7e] to-[#047857] text-white'
                      : 'bakery-duel-shake bg-gradient-to-b from-[#ff7a64] to-[#dc2626] text-white'
                  }`}
                >
                  {isVictory ? <Trophy className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5" />}
                </div>
                <h3 className="font-display text-sm font-bold text-[#361c10] sm:text-base">
                  {isVictory
                    ? text.duel.victoryTitle.replace('{rival}', duelText.rivalName)
                    : text.duel.defeatTitle.replace('{rival}', duelText.rivalName)}
                </h3>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                    isVictory
                      ? 'bg-[#d1fae5] text-[#047857]'
                      : 'bg-[#fee2e2] text-[#b91c1c]'
                  }`}
                >
                  {isVictory
                    ? finishReason === 'goal_reached'
                      ? text.duel.goalReachedBadge
                          .replace('{target}', targetScore.toLocaleString(locale))
                          .replace('{sec}', String(timeRemainingAtFinish))
                      : text.duel.timeUpVictoryBadge.replace('{rival}', duelText.rivalName)
                    : text.duel.defeatGapBadge
                        .replace('{gap}', String(Math.max(1, targetScore - playerScore)))
                        .replace('{rival}', duelText.rivalName)}
                </span>
              </div>

              <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#6b4228]">
                {isVictory
                  ? text.duel.victoryBody
                      .replace('{city}', `${duelText.cityName}, ${duelText.countryName}`)
                      .replace('{lv}', String(challenge.targetLevel))
                  : text.duel.defeatBody
                      .replace('{p}', String(playerScore))
                      .replace('{r}', String(rivalScore))
                      .replace('{city}', duelText.cityName)}
              </p>

              <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg border border-[#e3be8a] bg-[#fffcf5] p-1">
                  <div className="text-[10px] font-semibold text-[#7a4b2a]">
                    {text.duel.yourScore}
                  </div>
                  <div className="font-mono-tabular text-xs font-extrabold text-[#047857] sm:text-sm">
                    {playerScore.toLocaleString(locale)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#e3be8a] bg-[#fffcf5] p-1">
                  <div className="text-[10px] font-semibold text-[#7a4b2a]">
                    {text.duel.rivalScore}
                  </div>
                  <div className="font-mono-tabular text-xs font-extrabold text-[#dc2626] sm:text-sm">
                    {rivalScore.toLocaleString(locale)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#e3be8a] bg-[#fffcf5] p-1">
                  <div className="text-[10px] font-semibold text-[#7a4b2a]">
                    {text.duel.roundsStreak}
                  </div>
                  <div className="font-mono-tabular text-xs font-extrabold text-[#7c3aed] sm:text-sm">
                    {challengesWon} · ×{bestStreak}
                  </div>
                </div>
              </div>

              {isVictory ? (
                <div className="bakery-duel-feedback-pop mt-1.5 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff5cc] to-[#ffe699] px-2 py-1 text-[11px] font-extrabold text-[#6e3500]">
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
                <div className="mt-1.5 rounded-lg border border-[#ee5a4f]/35 bg-[#ffe4e2] px-2 py-1 text-[11px] font-bold text-[#991b1b]">
                  {lang === 'en'
                    ? 'Your cash and bakery remain 100% intact — retry whenever you are ready!'
                    : 'Tu dinero y panadería quedan 100% intactos — ¡puedes reintentar cuando quieras!'}
                </div>
              )}

              <div className="mt-2 flex items-center justify-center gap-2">
                {isVictory ? (
                  <button
                    type="button"
                    onClick={() => onWin(playerScore)}
                    className="flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-1 text-xs font-bold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65] sm:text-sm"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    <span>
                      {challenge.isCityFinale
                        ? lang === 'en'
                          ? 'Claim City Victory!'
                          : '¡Reclamar Victoria de Ciudad!'
                        : lang === 'en'
                          ? `Claim Level ${challenge.targetLevel} Victory!`
                          : `¡Reclamar Victoria Nivel ${challenge.targetLevel}!`}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => launchActiveDuel(true)}
                      className="flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3.5 py-1 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-colors hover:from-[#ffe277] hover:to-[#f09b1d] sm:flex-initial sm:text-sm"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{text.duel.retryDuel}</span>
                    </button>
                    {onAdRetry && (
                      <button
                        type="button"
                        onClick={() => onAdRetry(() => launchActiveDuel(true))}
                        className="flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1 text-xs font-extrabold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        <span>
                          {lang === 'en' ? 'Retry + Tickets (Ad)' : 'Revancha + Tickets (Anuncio)'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleReturnAfterDefeat}
                      className="min-h-[34px] cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffcf5] px-3.5 py-1 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
                    >
                      {text.duel.backToBakery}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

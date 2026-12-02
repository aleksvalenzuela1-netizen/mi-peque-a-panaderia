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
  Flame,
  Plane,
  Sparkles,
  Swords,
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
  onVictoryCelebration?: () => void;
  onClose: () => void;
}

type DuelStage = 'active' | 'finished';
type RoundKind = 'precision_bake' | 'combo_order';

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

function generateComboOrder(level: number): DishOption['id'][] {
  const length = level >= 3 ? 4 : 3;
  const order: DishOption['id'][] = [];
  for (let i = 0; i < length; i++) {
    const pick = DISH_OPTIONS[Math.floor(Math.random() * DISH_OPTIONS.length)].id;
    order.push(pick);
  }
  return order;
}

const BAKE_DISHES = DISH_OPTIONS.filter((d) => d.id !== 'cafe');

export const CulinaryDuelModal: React.FC<CulinaryDuelModalProps> = ({
  challenge,
  onWin,
  onLose,
  onDefeatContinue,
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
  const [duelStage, setDuelStage] = useState<DuelStage>('active');
  const [timeLeft, setTimeLeft] = useState<number>(totalDuration);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [rivalScore, setRivalScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [challengesWon, setChallengesWon] = useState<number>(0);

  // Alterna entre reto de horneado exacto y armado de pedido combinado
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [roundKind, setRoundKind] = useState<RoundKind>('precision_bake');
  const [bakeTargetDish, setBakeTargetDish] = useState<DishOption>(BAKE_DISHES[1]);
  const [heatPct, setHeatPct] = useState<number>(0);
  const [comboOrder, setComboOrder] = useState<DishOption['id'][]>(() =>
    generateComboOrder(challenge.fromLevel),
  );
  const [comboCursor, setComboCursor] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'great' | 'ok' | 'bad';
  } | null>(null);
  const [roundLocked, setRoundLocked] = useState<boolean>(false);

  const heatRef = useRef<number>(0);
  const roundLockedRef = useRef<boolean>(false);
  const nextRoundTimerRef = useRef<number | null>(null);

  const goldenMin = Math.max(58, 63 - (challenge.fromLevel - 1) * 1);
  const goldenMax = Math.max(76, 84 - (challenge.fromLevel - 1) * 1.5);
  const perfectMin = Math.round((goldenMin + goldenMax) / 2) - 5;
  const perfectMax = Math.round((goldenMin + goldenMax) / 2) + 5;

  const startNextRound = useCallback(
    (nextIdx: number) => {
      const nextKind: RoundKind =
        nextIdx % 2 === 0 ? 'precision_bake' : 'combo_order';
      setRoundIndex(nextIdx);
      setRoundKind(nextKind);
      setFeedback(null);
      roundLockedRef.current = false;
      setRoundLocked(false);

      if (nextKind === 'precision_bake') {
        heatRef.current = 0;
        setHeatPct(0);
        setBakeTargetDish(
          BAKE_DISHES[Math.floor(Math.random() * BAKE_DISHES.length)],
        );
      } else {
        setComboOrder(generateComboOrder(challenge.fromLevel));
        setComboCursor(0);
      }
    },
    [challenge.fromLevel],
  );

  useEffect(() => {
    return () => {
      if (nextRoundTimerRef.current) {
        window.clearTimeout(nextRoundTimerRef.current);
      }
    };
  }, []);

  // Reloj del duelo y avance realista del puntaje del rival
  useEffect(() => {
    if (duelStage !== 'active') return;
    const startTs = performance.now();

    const intervalId = window.setInterval(() => {
      const elapsed = (performance.now() - startTs) / 1000;
      const remaining = Math.max(0, totalDuration - elapsed);
      setTimeLeft(Math.ceil(remaining));

      const ratio = Math.min(1, elapsed / totalDuration);
      // Curva con ligeras oleadas para sentirse como un rival cocinando por tandas
      const wave = Math.sin(ratio * Math.PI * 5) * 28;
      const expectedRival = Math.min(
        challenge.rivalTargetScore,
        Math.max(0, Math.round(challenge.rivalTargetScore * ratio + (ratio > 0.08 && ratio < 0.96 ? wave : 0))),
      );
      setRivalScore(expectedRival);

      if (remaining <= 0) {
        setRivalScore(challenge.rivalTargetScore);
        setDuelStage('finished');
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [duelStage, totalDuration, challenge.rivalTargetScore]);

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

  // Animación fluida del indicador de calor para "Hornear en el punto exacto"
  useEffect(() => {
    if (duelStage !== 'active' || roundKind !== 'precision_bake' || roundLocked) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();
    // Velocidad de llenado (%/seg): ~40% a 48%/seg según nivel
    const ratePerSec = 40 + Math.min(14, (challenge.fromLevel - 1) * 3.5);

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (roundLockedRef.current) return;

      const nextVal = Math.min(100, heatRef.current + ratePerSec * dt);
      heatRef.current = nextVal;
      setHeatPct(nextVal);

      if (nextVal >= 100) {
        soundEngine.playCustomerUnhappy();
        setStreak(0);
        setFeedback({
          text: duelCopyRef.current.burnedMsg,
          tone: 'bad',
        });
        scheduleNextRound(460);
        return;
      }

      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [duelStage, roundKind, roundLocked, challenge.fromLevel, scheduleNextRound]);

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
      basePoints = Math.round(180 * mult);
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
      basePoints = val >= 40 ? 35 : 10;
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
    setPlayerScore((s) => s + basePoints);
    setFeedback({ text: msg, tone });
    scheduleNextRound(420);
  }, [duelStage, roundKind, streak, perfectMin, perfectMax, goldenMin, goldenMax, scheduleNextRound]);

  // Atajo Espacio para sacar del horno durante el reto de precisión
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && duelStage === 'active' && roundKind === 'precision_bake') {
        e.preventDefault();
        e.stopPropagation();
        handlePullFromOven();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [duelStage, roundKind, handlePullFromOven]);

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
        const pts = Math.round(210 * mult);
        setComboCursor(nextCursor);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setChallengesWon((c) => c + 1);
        setPlayerScore((s) => s + pts);
        setFeedback({
          text: duelCopyRef.current.comboCompleteMsg.replace('{pts}', String(pts)),
          tone: 'great',
        });
        soundEngine.playCashRegister();
        scheduleNextRound(400);
      } else {
        setComboCursor(nextCursor);
        soundEngine.playBakeStart();
      }
    } else {
      soundEngine.playCustomerUnhappy();
      setStreak(0);
      setComboCursor(0);
      setFeedback({
        text: duelCopyRef.current.comboWrongMsg,
        tone: 'bad',
      });
    }
  };

  useEffect(() => {
    if (duelStage === 'finished') {
      if (playerScore >= rivalScore) {
        soundEngine.playLevelUp();
        if (!winCelebratedRef.current) {
          winCelebratedRef.current = true;
          onVictoryCelebrationRef.current?.();
        }
      } else {
        soundEngine.playCustomerUnhappy();
        if (!lossReportedRef.current) {
          lossReportedRef.current = true;
          onLoseRef.current();
        }
      }
    }
  }, [duelStage, playerScore, rivalScore]);

  const isVictory = playerScore >= rivalScore;
  const maxBarScore = Math.max(challenge.rivalTargetScore, playerScore, rivalScore, 100);
  const playerPct = Math.min(100, Math.round((playerScore / maxBarScore) * 100));
  const rivalPct = Math.min(100, Math.round((rivalScore / maxBarScore) * 100));
  const streakMultLabel = streak >= 2 ? `×${(1 + Math.min(0.6, (streak - 1) * 0.15)).toFixed(2)}` : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/78 p-1 sm:p-2"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera oscura compacta en una sola línea */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-2.5 py-1 text-[#fff9ef] sm:px-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <Swords className="h-3.5 w-3.5 shrink-0 text-[#ffd54f] sm:h-4 sm:w-4" />
            <h2 className="font-display truncate text-xs font-bold leading-tight text-[#fff9ef] sm:text-sm">
              {duelText.challengeTitle}
            </h2>
            <span className="hidden shrink-0 text-[11px] font-bold text-[#ffd54f] sm:inline">
              · {duelText.cityName}, {duelText.countryName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {duelStage === 'active' && (
              <div
                className={`font-mono-tabular flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-bold ${
                  timeLeft <= 8
                    ? 'border-[#ff7a64]/75 bg-[#b91c1c] text-white'
                    : 'border-[#ffd54f]/55 bg-[#471d0c] text-[#ffd54f]'
                }`}
                aria-label={`${timeLeft}s`}
              >
                <Clock className="h-3 w-3" />
                <span>{timeLeft}s</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-0.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={text.common.close}
            >
              <X className="h-3.5 w-3.5" />
              <span>{text.common.close}</span>
            </button>
          </div>
        </div>

        {/* Contenido desplazable de seguridad (en juego cabe 100% sin scroll) */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-1.5">
          {/* Marcador VS ultracompacto sin textos de relleno */}
          <div className="rounded-xl border border-[#e3be8a] bg-[#fff4de] px-2 py-1">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              {/* Tu Panadería */}
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="truncate text-[10px] font-bold text-[#047857] sm:text-[11px]">
                    {text.duel.yourBakery}
                    {streakMultLabel ? (
                      <span className="ml-1 text-[#b45309]">{streakMultLabel}</span>
                    ) : null}
                  </span>
                  <span className="font-mono-tabular shrink-0 text-xs font-extrabold text-[#047857] sm:text-sm">
                    {playerScore.toLocaleString(locale)}
                  </span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#16be7e] to-[#047857] transition-all duration-150"
                    style={{ width: `${playerPct}%` }}
                  />
                </div>
              </div>

              {/* Separador VS central */}
              <div className="flex shrink-0 items-center gap-1 px-0.5 text-center">
                <span className="rounded bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#ffd54f]">
                  VS
                </span>
                {duelStage === 'active' && (
                  <span
                    className={`font-mono-tabular text-[10px] font-extrabold leading-none ${
                      playerScore >= rivalScore ? 'text-[#047857]' : 'text-[#dc2626]'
                    }`}
                  >
                    {playerScore >= rivalScore
                      ? `+${playerScore - rivalScore}`
                      : `-${rivalScore - playerScore}`}
                  </span>
                )}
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
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#ff7a64] to-[#dc2626] transition-all duration-150"
                        style={{ width: `${rivalPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {duelStage === 'active' ? (
            <div className="mt-1">
              {roundKind === 'precision_bake' ? (
                /* RETO A: HORNEAR EN EL PUNTO EXACTO SIN QUEMAR (clic en barra, tarjeta o botón) */
                <div
                  onClick={handlePullFromOven}
                  className={`flex flex-col items-center rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-1.5 text-center shadow-xs select-none sm:p-2 ${
                    roundLocked ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-left">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5 shrink-0 text-[#ee5a4f]" />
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
                    <DishIcon id={bakeTargetDish.id} className="h-6 w-6 shrink-0" />
                  </div>

                  {/* Barra de temperatura / cocción con zonas marcadas (clicable) */}
                  <div className="mt-1 w-full">
                    <div className="relative h-6 w-full overflow-hidden rounded-lg border border-[#dfb580] bg-[#f7e7cc] sm:h-7">
                      {/* Zona dorada aceptable */}
                      <div
                        className="absolute top-0 bottom-0 bg-[#fde077]"
                        style={{
                          left: `${goldenMin}%`,
                          width: `${goldenMax - goldenMin}%`,
                        }}
                      />
                      {/* Núcleo exacto */}
                      <div
                        className="absolute top-0 bottom-0 border-x border-[#b45309]/50 bg-[#f59e0b]"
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
                        className="absolute top-0 bottom-0 left-0 bg-[#4e210e]/25"
                        style={{ width: `${heatPct}%` }}
                      />
                      {/* Aguja indicadora */}
                      <div
                        className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-[#361c10]"
                        style={{ left: `${heatPct}%` }}
                      />
                    </div>

                    <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold leading-tight">
                      <span className="text-[#8a5b3c]">{text.duel.raw}</span>
                      <span className="text-[#b45309]">
                        {text.duel.goldenZone
                          .replace('{min}', String(goldenMin))
                          .replace('{max}', String(goldenMax))}
                      </span>
                      <span className="text-[#dc2626]">{text.duel.burn}</span>
                    </div>
                  </div>

                  {feedback && (
                    <div
                      className={`mt-1 text-[11px] font-extrabold leading-tight sm:text-xs ${
                        feedback.tone === 'great'
                          ? 'text-[#047857]'
                          : feedback.tone === 'ok'
                            ? 'text-[#b45309]'
                            : 'text-[#dc2626]'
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
                    className="mt-1.5 flex min-h-[36px] w-full max-w-xs cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-1 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-colors hover:from-[#ffe277] hover:to-[#f09b1d] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:text-sm"
                  >
                    <Flame className="h-4 w-4" />
                    <span>{text.duel.pullOvenBtn}</span>
                  </button>
                </div>
              ) : (
                /* RETO B: ARMAR PEDIDO COMBINADO EN ORDEN */
                <div className="flex flex-col items-center rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-1.5 shadow-xs sm:p-2">
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold leading-tight text-[#7c3aed]">
                          {text.duel.comboKicker.replace('{n}', String(roundIndex + 1))}
                        </div>
                        <h3 className="truncate text-xs font-bold leading-tight text-[#361c10] sm:text-sm">
                          {text.duel.comboTitle}
                        </h3>
                      </div>
                    </div>
                    <span className="font-mono-tabular shrink-0 rounded-full bg-[#f5ecff] px-2 py-0.5 text-xs font-bold text-[#6d28d9]">
                      {comboCursor}/{comboOrder.length}
                    </span>
                  </div>

                  {/* Secuencia solicitada */}
                  <div className="mt-1 flex w-full flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[#e3be8a] bg-[#fff4de] p-1 sm:gap-2">
                    {comboOrder.map((itemId, idx) => {
                      const done = idx < comboCursor;
                      const isCurrent = idx === comboCursor;
                      return (
                        <div
                          key={`${itemId}_${idx}`}
                          className={`flex min-w-[58px] flex-col items-center rounded-lg border px-1.5 py-0.5 transition-colors sm:min-w-[68px] ${
                            done
                              ? 'border-[#16be7e] bg-[#ecfdf5]'
                              : isCurrent
                                ? 'border-[#f59e0b] bg-[#fff8dc] ring-2 ring-[#f59e0b]/40'
                                : 'border-[#e3be8a] bg-[#fffcf5] opacity-75'
                          }`}
                        >
                          <div className="relative">
                            <DishIcon id={itemId} className="h-4 w-4 sm:h-5 sm:w-5" />
                            {done && (
                              <span className="absolute -top-1 -right-2 flex h-3 w-3 items-center justify-center rounded-full bg-[#059669] text-white">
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
                  <div className="mx-auto mt-1 grid w-full max-w-lg grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {DISH_OPTIONS.map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        disabled={roundLocked}
                        onClick={() => handleSelectComboDish(dish.id)}
                        className="flex min-h-[36px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-[#e3be8a] bg-[#fffaf1] px-1 py-0.5 text-[10px] font-bold text-[#361c10] transition-colors hover:border-[#0d9488] hover:bg-[#e6fcf8] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:text-[11px]"
                      >
                        <DishIcon id={dish.id} className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span className="truncate">{text.duel.dishes[dish.id]}</span>
                      </button>
                    ))}
                  </div>

                  {feedback && (
                    <div
                      className={`mt-1 text-center text-[11px] font-extrabold leading-tight sm:text-xs ${
                        feedback.tone === 'great'
                          ? 'text-[#047857]'
                          : feedback.tone === 'ok'
                            ? 'text-[#b45309]'
                            : 'text-[#dc2626]'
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
              className={`mt-1 rounded-xl border p-2 text-center sm:p-3 ${
                isVictory
                  ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
                  : 'border-[#ee5a4f]/40 bg-[#fff1f0]'
              }`}
            >
              <div
                className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl ${
                  isVictory
                    ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white'
                    : 'bg-gradient-to-b from-[#ff7a64] to-[#dc2626] text-white'
                }`}
              >
                {isVictory ? <Trophy className="h-4 w-4" /> : <Award className="h-4 w-4" />}
              </div>

              <h3 className="font-display mt-1 text-base font-bold text-[#361c10] sm:text-lg">
                {isVictory
                  ? text.duel.victoryTitle.replace('{rival}', duelText.rivalName)
                  : text.duel.defeatTitle.replace('{rival}', duelText.rivalName)}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-[#6b4228]">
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
                  <div className="font-mono-tabular text-sm font-extrabold text-[#047857]">
                    {playerScore}
                  </div>
                </div>
                <div className="rounded-lg border border-[#e3be8a] bg-[#fffcf5] p-1">
                  <div className="text-[10px] font-semibold text-[#7a4b2a]">
                    {text.duel.rivalScore}
                  </div>
                  <div className="font-mono-tabular text-sm font-extrabold text-[#dc2626]">
                    {rivalScore}
                  </div>
                </div>
                <div className="rounded-lg border border-[#e3be8a] bg-[#fffcf5] p-1">
                  <div className="text-[10px] font-semibold text-[#7a4b2a]">
                    {text.duel.roundsStreak}
                  </div>
                  <div className="font-mono-tabular text-sm font-extrabold text-[#7c3aed]">
                    {challengesWon} · ×{bestStreak}
                  </div>
                </div>
              </div>

              {isVictory ? (
                <div className="mt-1.5 rounded-lg border border-[#f59e0b]/60 bg-gradient-to-b from-[#fff5cc] to-[#ffe699] px-2 py-1 text-[11px] font-extrabold text-[#6e3500]">
                  {(challenge.rewardTickets > 0
                    ? text.duel.rewardUnlocked
                    : text.duel.rewardUnlockedNoTickets
                  )
                    .replace('{lv}', String(challenge.targetLevel))
                    .replace('{money}', String(challenge.rewardMoney))
                    .replace('{tickets}', String(challenge.rewardTickets))}
                </div>
              ) : (
                <div className="mt-1.5 rounded-lg border border-[#ee5a4f]/40 bg-[#ffe4e2] px-2 py-1 text-[11px] font-bold text-[#b91c1c]">
                  {text.duel.defeatPenaltyBadge}
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                {isVictory ? (
                  <button
                    type="button"
                    onClick={() => onWin(playerScore)}
                    className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-5 py-1.5 text-xs font-bold text-white shadow-md transition-colors hover:from-[#1ad18c] hover:to-[#058c65] sm:text-sm"
                  >
                    <Plane className="h-4 w-4" />
                    <span>
                      {text.duel.claimAndTravel.replace('{lv}', String(challenge.targetLevel))}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => (onDefeatContinue ? onDefeatContinue() : onClose())}
                    className="min-h-[36px] cursor-pointer rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-5 py-1.5 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                  >
                    {text.duel.backToBakery}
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

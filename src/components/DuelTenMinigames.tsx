/**
 * @file DuelTenMinigames.tsx
 * @description Suite modular de 10 minijuegos distintos de panadería y repostería para el modo
 * Duelo Extendido (2 a 4 minutos totales). Cada minijuego posee una mecánica interactiva única,
 * controles táctiles cómodos (>=44px), visuales SVG artesanales y salida estandarizada compatible
 * con la rúbrica de precisión (40% ingredientes, 40% horneado, 20% acabado).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Droplets,
  Flame,
  Gift,
  Hand,
  Scale,
  Scissors,
  Sparkles,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { BakeFinishGrade } from '../services/chefDuelScoringService';
import { DuelMinigame3DStage } from '../three/DuelMinigame3DStage';

export type DuelMinigameId =
  | 'knead_rhythm'
  | 'exact_measure'
  | 'shape_croissant'
  | 'oven_temp_bake'
  | 'whip_meringue'
  | 'glaze_pour'
  | 'topping_decor'
  | 'even_slicing'
  | 'box_packing'
  | 'express_bake_rush';

export interface DuelMinigameMeta {
  index: number; // 1..10
  id: DuelMinigameId;
  titleEs: string;
  titleEn: string;
  ruleEs: string;
  ruleEn: string;
  shortEs: string;
  shortEn: string;
  timeLimitSec: number;
  category: 'dough' | 'oven' | 'pastry' | 'service';
}

export const DUEL_TEN_MINIGAMES_CATALOG: readonly DuelMinigameMeta[] = [
  {
    index: 1,
    id: 'knead_rhythm',
    titleEs: 'Amasado Rápido al Ritmo',
    titleEn: 'Rhythm Dough Kneading',
    ruleEs: 'Pulsa AMASAR justo en la zona dorada para lograr 6 pliegues elásticos.',
    ruleEn: 'Tap KNEAD inside the golden rhythm zone for 6 elastic folds.',
    shortEs: 'Amasado',
    shortEn: 'Knead',
    timeLimitSec: 17,
    category: 'dough',
  },
  {
    index: 2,
    id: 'exact_measure',
    titleEs: 'Medición Exacta de Harina y Leche',
    titleEn: 'Exact Flour & Liquid Scale',
    ruleEs: 'Vierte harina y leche tibia hasta la franja exacta y confirma cada peso.',
    ruleEn: 'Pour flour & warm milk into the exact target band and confirm each weight.',
    shortEs: 'Medición',
    shortEn: 'Measure',
    timeLimitSec: 20,
    category: 'dough',
  },
  {
    index: 3,
    id: 'shape_croissant',
    titleEs: 'Formado de Croissants y Bolillos',
    titleEn: 'Croissant & Roll Shaping',
    ruleEs: 'Toca los puntos 1 → 5 en orden exacto para formar 2 piezas artesanales.',
    ruleEn: 'Tap fold points 1 → 5 in exact order to shape 2 artisan pastries.',
    shortEs: 'Formado',
    shortEn: 'Shape',
    timeLimitSec: 18,
    category: 'dough',
  },
  {
    index: 4,
    id: 'oven_temp_bake',
    titleEs: 'Control de Temperatura y Horno',
    titleEn: 'Oven Heat & Golden Point',
    ruleEs: 'Mantén el horno entre 185°C y 215°C y retira el pan en Punto Dorado.',
    ruleEn: 'Keep the hearth between 185°C–215°C and pull in the Golden Point.',
    shortEs: 'Horno',
    shortEn: 'Oven',
    timeLimitSec: 19,
    category: 'oven',
  },
  {
    index: 5,
    id: 'whip_meringue',
    titleEs: 'Batido de Crema y Merengue',
    titleEn: 'Meringue Peak Whisking',
    ruleEs: 'Bate rápido hasta Pico Firme (68%–90%) y sostenlo 2.2s sin cortarlo.',
    ruleEn: 'Whisk rapidly into Stiff Peak (68%–90%) and hold 2.2s without curdling.',
    shortEs: 'Batido',
    shortEn: 'Whisk',
    timeLimitSec: 16,
    category: 'pastry',
  },
  {
    index: 6,
    id: 'glaze_pour',
    titleEs: 'Glaseado sin Desbordar',
    titleEn: 'Precision Glaze Coating',
    ruleEs: 'Mantén pulsado para glasear hasta el borde dorado y suelta antes de 100%.',
    ruleEn: 'Hold to pour glaze to the golden rim and release before 100% overflow.',
    shortEs: 'Glaseado',
    shortEn: 'Glaze',
    timeLimitSec: 18,
    category: 'pastry',
  },
  {
    index: 7,
    id: 'topping_decor',
    titleEs: 'Decoración de Toppings y Chispas',
    titleEn: 'Toppings & Sprinkles Decor',
    ruleEs: 'Replica el orden exacto de 3 toppings sobre 2 pasteles especiales.',
    ruleEn: 'Match the exact 3-topping sequence across 2 specialty cakes.',
    shortEs: 'Toppings',
    shortEn: 'Decor',
    timeLimitSec: 18,
    category: 'pastry',
  },
  {
    index: 8,
    id: 'even_slicing',
    titleEs: 'Corte de Rebanadas Parejas',
    titleEn: 'Even Artisan Slicing',
    ruleEs: 'Pulsa CORTAR cuando el cuchillo cruce cada una de las 4 guías doradas.',
    ruleEn: 'Tap SLICE as the bread knife crosses each of the 4 golden guides.',
    shortEs: 'Corte',
    shortEn: 'Slice',
    timeLimitSec: 18,
    category: 'service',
  },
  {
    index: 9,
    id: 'box_packing',
    titleEs: 'Armado de Cajas y Pedidos VIP',
    titleEn: 'VIP Gift Box Packing',
    ruleEs: 'Empaca exactamente las 5 piezas solicitadas en la caja de regalo.',
    ruleEn: 'Pack the exact 5 requested pastries into the VIP gift box.',
    shortEs: 'Cajas VIP',
    shortEn: 'Gift Box',
    timeLimitSec: 18,
    category: 'service',
  },
  {
    index: 10,
    id: 'express_bake_rush',
    titleEs: 'Contra-reloj de Horneado Express',
    titleEn: 'Express Bake-Off Finale',
    ruleEs: '¡Ronda final! Retira 3 charolas rápidas en Punto Dorado sin quemarlas.',
    ruleEn: 'Final rush! Pull 3 fast oven trays in the Golden Point without burning.',
    shortEs: 'Express',
    shortEn: 'Express',
    timeLimitSec: 21,
    category: 'oven',
  },
] as const;

export interface DuelMinigameRoundResult {
  minigameId: DuelMinigameId;
  stageNumber: number; // 1..10
  points: number;
  elapsedSec: number;
  timeLimitSec: number;
  correctIngredients: number;
  wrongIngredients: number;
  completedSteps: number;
  totalSteps: number;
  bakeGrade: BakeFinishGrade;
  heatPct?: number;
  goldenMin?: number;
  goldenMax?: number;
  perfectMin?: number;
  perfectMax?: number;
  finishingAccuracyPct: number;
  feedbackText: string;
  tone: 'great' | 'ok' | 'bad';
}

interface DuelMinigameStageProps {
  meta: DuelMinigameMeta;
  difficultyLevel: number;
  lang: 'es' | 'en';
  disabled: boolean;
  onComplete: (result: DuelMinigameRoundResult) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function useStageTimer(
  limitSec: number,
  disabled: boolean,
  onTimeout: (elapsedSec: number) => void,
) {
  const [timeLeftSec, setTimeLeftSec] = useState<number>(limitSec);
  const startRef = useRef<number>(performance.now());
  const pausedMsRef = useRef<number>(0);
  const hiddenAtRef = useRef<number | null>(null);
  const firedRef = useRef<boolean>(false);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    startRef.current = performance.now();
    pausedMsRef.current = 0;
    hiddenAtRef.current = document.hidden ? performance.now() : null;
    firedRef.current = false;
    setTimeLeftSec(limitSec);
  }, [limitSec]);

  useEffect(() => {
    if (disabled) return;
    const onVis = () => {
      const now = performance.now();
      if (document.hidden) {
        if (hiddenAtRef.current === null) hiddenAtRef.current = now;
      } else if (hiddenAtRef.current !== null) {
        pausedMsRef.current += now - hiddenAtRef.current;
        hiddenAtRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const id = window.setInterval(() => {
      if (document.hidden || hiddenAtRef.current !== null || firedRef.current) return;
      const elapsed = Math.max(0, (performance.now() - startRef.current - pausedMsRef.current) / 1000);
      const left = Math.max(0, limitSec - elapsed);
      setTimeLeftSec(left);
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        onTimeoutRef.current(limitSec);
      }
    }, 80);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(id);
    };
  }, [disabled, limitSec]);

  const getElapsedSec = useCallback(() => {
    return clamp(
      (performance.now() - startRef.current - pausedMsRef.current) / 1000,
      0.3,
      limitSec,
    );
  }, [limitSec]);

  return { timeLeftSec, ratio: clamp(timeLeftSec / Math.max(1, limitSec), 0, 1), getElapsedSec };
}

const StageTimerPill: React.FC<{ timeLeftSec: number; ratio: number }> = ({
  timeLeftSec,
  ratio,
}) => (
  <div className="flex items-center gap-1.5">
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#ecd8bc] sm:w-20">
      <div
        className={`h-full rounded-full transition-[width] duration-100 ${
          timeLeftSec <= 4 ? 'bg-[#ef4444]' : timeLeftSec <= 8 ? 'bg-[#f59e0b]' : 'bg-[#0d9488]'
        }`}
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
    <span
      className={`font-mono-tabular inline-flex items-center gap-0.5 text-[11px] font-black ${
        timeLeftSec <= 4 ? 'text-[#dc2626]' : 'text-[#7c3512]'
      }`}
    >
      <Clock className="h-3 w-3" />
      {timeLeftSec.toFixed(1)}s
    </span>
  </div>
);

const KeyHint: React.FC<{ label: string }> = ({ label }) => (
  <kbd className="hidden sm:inline-flex items-center rounded border border-current/25 bg-black/10 px-1.5 py-0.2 font-mono text-[9.5px] font-black leading-tight opacity-85">
    {label}
  </kbd>
);

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

/* ============================================================================
 * 1. AMASADO RÁPIDO / RITMO
 * ==========================================================================*/
const KneadRhythmStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  difficultyLevel,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const targetFolds = 6;
  const [cursor, setCursor] = useState(50);
  const [folds, setFolds] = useState(0);
  const [misses, setMisses] = useState(0);
  const [squish, setSquish] = useState(false);
  const [lastHint, setLastHint] = useState<string | null>(null);

  const cursorRef = useRef(50);
  const dirRef = useRef(1);
  const foldsRef = useRef(0);
  const missesRef = useRef(0);
  const doneRef = useRef(false);

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const hitCount = foldsRef.current;
      const errCount = missesRef.current + (timedOut && hitCount < targetFolds ? 1 : 0);
      const ratio = hitCount / targetFolds;
      const points = Math.max(
        35,
        Math.round(ratio * 195 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)) - errCount * 18),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: hitCount,
        wrongIngredients: errCount,
        completedSteps: hitCount,
        totalSteps: targetFolds,
        bakeGrade: ratio >= 1 && errCount === 0 ? 'perfect_golden' : ratio >= 0.75 ? 'golden' : 'underbaked',
        finishingAccuracyPct: Math.round(clamp(ratio * 100 - errCount * 10, 20, 100)),
        feedbackText:
          ratio >= 1
            ? isEn
              ? `Silky elastic dough! +${points} pts`
              : `¡Masa sedosa y elástica! +${points} pts`
            : isEn
              ? `Dough folded (${hitCount}/${targetFolds}) · +${points} pts`
              : `Masa amasada (${hitCount}/${targetFolds}) · +${points} pts`,
        tone: ratio >= 1 && errCount <= 1 ? 'great' : ratio >= 0.65 ? 'ok' : 'bad',
      });
    },
    [isEn, meta, onComplete],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let last = performance.now();
    const speed = 108 + Math.min(48, (difficultyLevel - 1) * 9);
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = cursorRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursor(next);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disabled, difficultyLevel]);

  const handleKneadTap = useCallback(() => {
    if (disabled || doneRef.current) return;
    const pos = cursorRef.current;
    const inSweet = pos >= 34 && pos <= 66;
    const inCore = pos >= 43 && pos <= 57;
    if (inSweet) {
      soundEngine.playUiStart();
      foldsRef.current += 1;
      setFolds(foldsRef.current);
      setSquish(true);
      window.setTimeout(() => setSquish(false), 150);
      setLastHint(
        inCore
          ? isEn
            ? 'Perfect fold!'
            : '¡Pliegue perfecto!'
          : isEn
            ? 'Good rhythm!'
            : '¡Buen ritmo!',
      );
      if (foldsRef.current >= targetFolds) {
        finishStage(getElapsedSec(), false);
      }
    } else {
      soundEngine.playCustomerUnhappy();
      missesRef.current += 1;
      setMisses(missesRef.current);
      setLastHint(isEn ? 'Off-beat!' : '¡Fuera de ritmo!');
    }
  }, [disabled, finishStage, getElapsedSec, isEn]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleKneadTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, handleKneadTap]);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn ? `Folds: ${folds}/${targetFolds}` : `Pliegues: ${folds}/${targetFolds}`}
          {misses > 0 ? ` · ${misses} err` : ''}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Masa 3D Soft-Body deformable + harina voladora (táctil directamente) */}
      <div
        role="button"
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          handleKneadTap();
        }}
        className={`cursor-pointer touch-none transition-transform duration-100 ${
          squish ? 'scale-[0.985]' : 'scale-100'
        }`}
      >
        <DuelMinigame3DStage
          minigameId="knead_rhythm"
          progress={folds / targetFolds}
          actionPulse={folds}
          inSweetZone={cursor >= 34 && cursor <= 66}
          label={isEn ? '3D SOFT-BODY DOUGH & FLOUR' : 'MASA 3D SOFT-BODY Y HARINA'}
        />
      </div>

      {/* Barra de ritmo */}
      <div className="relative h-8 w-full overflow-hidden rounded-xl border-2 border-[#d99b43] bg-[#f5e1be]">
        <div
          className="absolute inset-y-0 bg-[#fde68a]/85"
          style={{ left: '34%', width: '32%' }}
        />
        <div
          className="absolute inset-y-0 bg-[#10b981]/55"
          style={{ left: '43%', width: '14%' }}
        />
        <div
          className="absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 rounded-full border border-white bg-[#7c2d12] shadow"
          style={{ left: `${cursor}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#8a5632]">
          {lastHint ?? (isEn ? 'Hit inside the golden center zone' : 'Pulsa cuando el cursor cruce el centro')}
        </span>
        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            e.preventDefault();
            handleKneadTap();
          }}
          className="flex min-h-[48px] min-w-[152px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-2 text-xs font-black text-[#361c10] shadow-sm touch-none active:scale-[0.97] sm:min-h-[44px]"
        >
          <Hand className="h-4 w-4" />
          <span>{isEn ? 'KNEAD DOUGH!' : '¡AMASAR!'}</span>
          <KeyHint label={isEn ? 'Space' : 'Espacio'} />
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. MEDICIÓN EXACTA DE HARINA Y LÍQUIDOS
 * ==========================================================================*/
const ExactMeasureStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const steps = useMemo(
    () => [
      {
        labelEs: 'Harina de fuerza',
        labelEn: 'Bread Flour',
        unit: 'g',
        target: 320 + Math.floor(Math.random() * 5) * 20,
        max: 500,
        tol: 18,
        fillColor: '#f5deb3',
      },
      {
        labelEs: 'Leche tibia',
        labelEn: 'Warm Milk',
        unit: 'ml',
        target: 200 + Math.floor(Math.random() * 5) * 20,
        max: 400,
        tol: 16,
        fillColor: '#e0f2fe',
      },
    ],
    [],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [amount, setAmount] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const [stepScores, setStepScores] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState(0);

  const amountRef = useRef(0);
  const doneRef = useRef(false);
  const stepScoresRef = useRef<number[]>([]);
  const wrongRef = useRef(0);

  const curStep = steps[stepIdx] ?? steps[0];

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setIsPouring(false);
      const scores = [...stepScoresRef.current];
      if (timedOut && scores.length < steps.length) {
        const diff = Math.abs(amountRef.current - curStep.target);
        const partial = Math.round(clamp(100 - (diff / curStep.target) * 140, 15, 100));
        scores.push(partial);
      }
      const avgPct =
        scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / steps.length)
          : 25;
      const points = Math.max(
        40,
        Math.round((avgPct / 100) * 205 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 3)) - wrongRef.current * 15),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: scores.length,
        wrongIngredients: wrongRef.current + (timedOut ? 1 : 0),
        completedSteps: scores.length,
        totalSteps: steps.length,
        bakeGrade: avgPct >= 90 ? 'perfect_golden' : avgPct >= 72 ? 'golden' : 'underbaked',
        finishingAccuracyPct: avgPct,
        feedbackText: isEn
          ? `Scale accuracy ${avgPct}% · +${points} pts`
          : `Precisión de báscula ${avgPct}% · +${points} pts`,
        tone: avgPct >= 86 ? 'great' : avgPct >= 65 ? 'ok' : 'bad',
      });
    },
    [curStep.target, isEn, meta, onComplete, steps.length],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  useEffect(() => {
    if (!isPouring || disabled || doneRef.current) return;
    let raf = 0;
    let last = performance.now();
    const rate = curStep.max * 0.44; // units/sec
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = clamp(amountRef.current + rate * dt, 0, curStep.max);
      amountRef.current = next;
      setAmount(Math.round(next));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPouring, disabled, curStep.max]);

  const adjustAmount = useCallback(
    (delta: number) => {
      if (disabled || doneRef.current) return;
      soundEngine.playUiTap();
      const next = clamp(amountRef.current + delta, 0, curStep.max);
      amountRef.current = next;
      setAmount(Math.round(next));
    },
    [disabled, curStep.max],
  );

  const confirmStep = useCallback(() => {
    if (disabled || doneRef.current || amountRef.current <= 0) return;
    setIsPouring(false);
    const diff = Math.abs(amountRef.current - curStep.target);
    const withinTol = diff <= curStep.tol;
    const pct = withinTol
      ? Math.round(100 - (diff / curStep.tol) * 10)
      : Math.round(clamp(82 - ((diff - curStep.tol) / curStep.target) * 140, 15, 80));

    if (withinTol) {
      soundEngine.playUiStart();
    } else {
      soundEngine.playCustomerUnhappy();
      wrongRef.current += 1;
      setWrongCount(wrongRef.current);
    }

    stepScoresRef.current = [...stepScoresRef.current, pct];
    setStepScores(stepScoresRef.current);

    if (stepIdx + 1 >= steps.length) {
      finishStage(getElapsedSec(), false);
    } else {
      setStepIdx((i) => i + 1);
      amountRef.current = 0;
      setAmount(0);
    }
  }, [disabled, curStep.target, curStep.tol, stepIdx, steps.length, finishStage, getElapsedSec]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) setIsPouring(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        adjustAmount(-15);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        adjustAmount(15);
      } else if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault();
        confirmStep();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsPouring(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [disabled, adjustAmount, confirmStep]);

  const targetLeftPct = ((curStep.target - curStep.tol) / curStep.max) * 100;
  const targetWidthPct = ((curStep.tol * 2) / curStep.max) * 100;
  const fillPct = clamp((amount / curStep.max) * 100, 0, 100);
  const inBandNow = Math.abs(amount - curStep.target) <= curStep.tol;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5a2813]">
          <Scale className="h-3.5 w-3.5 text-[#b45309]" />
          {isEn
            ? `Step ${stepIdx + 1}/${steps.length}: ${curStep.labelEn}`
            : `Paso ${stepIdx + 1}/${steps.length}: ${curStep.labelEs}`}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Escenario 3D: Báscula de latón + bowl de vidrio + vertido en tiempo real */}
      <DuelMinigame3DStage
        minigameId="exact_measure"
        progress={fillPct / 100}
        secondaryValue={stepIdx}
        isActive={isPouring}
        inSweetZone={inBandNow}
        label={isEn ? '3D BRASS SCALE & POUR PHYSICS' : 'BÁSCULA 3D Y VERTIDO EN VIVO'}
      />

      {/* Display digital de báscula */}
      <div className="flex items-center justify-between rounded-xl border border-[#d99b43]/60 bg-[#3a1a0c] px-3 py-2 text-[#fff8ea]">
        <div>
          <span className="block text-[10px] font-bold uppercase text-[#ffd54f]">
            {isEn ? 'Target Weight' : 'Meta exacta'}
          </span>
          <span className="font-mono-tabular text-sm font-black">
            {curStep.target} {curStep.unit}{' '}
            <span className="text-[10px] font-semibold text-[#e6c8a0]">(±{curStep.tol})</span>
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] font-bold uppercase text-[#e6c8a0]">
            {isEn ? 'Current' : 'Báscula'}
          </span>
          <span
            className={`font-mono-tabular text-lg font-black ${
              inBandNow ? 'text-[#34d399]' : amount > curStep.target + curStep.tol ? 'text-[#f87171]' : 'text-[#fff8ea]'
            }`}
          >
            {amount} {curStep.unit}
          </span>
        </div>
      </div>

      {/* Medidor visual con zona exacta */}
      <div className="relative h-7 w-full overflow-hidden rounded-xl border-2 border-[#d99b43] bg-[#f5e7cf]">
        <div
          className="h-full transition-[width] duration-75"
          style={{ width: `${fillPct}%`, backgroundColor: inBandNow ? '#10b981' : '#d97706' }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 border-x-2 border-[#047857] bg-[#10b981]/25"
          style={{ left: `${targetLeftPct}%`, width: `${targetWidthPct}%` }}
        />
      </div>

      {/* Controles: Mantener pulsado (con pointer capture) + ajustes finos + confirmar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              setIsPouring(true);
            }}
            onPointerUp={(e) => {
              try {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              } catch {
                // ignore
              }
              setIsPouring(false);
            }}
            onPointerCancel={() => setIsPouring(false)}
            onLostPointerCapture={() => setIsPouring(false)}
            className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] to-[#e98c15] px-3.5 text-xs font-black text-[#361c10] shadow-xs touch-none active:scale-[0.97] sm:min-h-[44px]"
          >
            <Droplets className="h-4 w-4" />
            <span>{isEn ? 'HOLD TO POUR' : 'MANTÉN VERTER'}</span>
            <KeyHint label={isEn ? 'Space' : 'Espacio'} />
          </button>
          <button
            type="button"
            disabled={disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              adjustAmount(-15);
            }}
            className="flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#dfb580] bg-white px-2.5 text-xs font-extrabold text-[#6b3410] hover:bg-[#fff0d4] active:scale-95 sm:min-h-[44px]"
          >
            <span>-15</span>
            <KeyHint label="←" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              adjustAmount(15);
            }}
            className="flex min-h-[48px] min-w-[48px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#dfb580] bg-white px-2.5 text-xs font-extrabold text-[#6b3410] hover:bg-[#fff0d4] active:scale-95 sm:min-h-[44px]"
          >
            <span>+15</span>
            <KeyHint label="→" />
          </button>
        </div>

        <button
          type="button"
          disabled={disabled || amount <= 0}
          onClick={confirmStep}
          className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1cc88a] to-[#0b845c] px-3.5 text-xs font-black text-white shadow-xs disabled:opacity-50 sm:min-h-[44px]"
        >
          <Check className="h-4 w-4" />
          <span>{isEn ? 'CONFIRM' : 'CONFIRMAR'}</span>
          <KeyHint label="Enter" />
        </button>
      </div>
      {stepScores.length > 0 && wrongCount >= 0 && (
        <span className="text-[10.5px] font-bold text-[#047857]">
          {isEn
            ? `Step 1 accuracy: ${stepScores[0]}%`
            : `Paso 1 confirmado con ${stepScores[0]}% de precisión`}
        </span>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. FORMADO DE CROISSANTS / BOLILLOS (Secuencia 1 → 5 en 2 piezas)
 * ==========================================================================*/
const ShapeCroissantStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const pastries = useMemo(
    () => [
      {
        nameEs: 'Croissant de Mantequilla',
        nameEn: 'Butter Croissant',
        nodes: [
          { n: 1, x: 16, y: 74, labelEs: 'Estirar', labelEn: 'Roll' },
          { n: 2, x: 35, y: 26, labelEs: 'Mantequilla', labelEn: 'Butter' },
          { n: 3, x: 54, y: 62, labelEs: 'Cortar', labelEn: 'Cut' },
          { n: 4, x: 72, y: 24, labelEs: 'Enrollar', labelEn: 'Fold' },
          { n: 5, x: 86, y: 68, labelEs: 'Curvar', labelEn: 'Curve' },
        ],
      },
      {
        nameEs: 'Bolillo Artesanal',
        nameEn: 'Artisan Roll',
        nodes: [
          { n: 1, x: 18, y: 30, labelEs: 'Bolear', labelEn: 'Round' },
          { n: 2, x: 36, y: 72, labelEs: 'Aplanar', labelEn: 'Press' },
          { n: 3, x: 52, y: 28, labelEs: 'Plegar', labelEn: 'Tuck' },
          { n: 4, x: 70, y: 70, labelEs: 'Puntas', labelEn: 'Taper' },
          { n: 5, x: 85, y: 36, labelEs: 'Greñar', labelEn: 'Score' },
        ],
      },
    ],
    [],
  );

  const [pieceIdx, setPieceIdx] = useState(0);
  const [nextNum, setNextNum] = useState(1);
  const [hits, setHits] = useState(0);
  const [errors, setErrors] = useState(0);

  const hitsRef = useRef(0);
  const errorsRef = useRef(0);
  const doneRef = useRef(false);

  const curPastry = pastries[pieceIdx] ?? pastries[0];
  const totalSteps = pastries.length * 5;

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const pct = Math.round(clamp((hitsRef.current / totalSteps) * 100 - errorsRef.current * 10, 20, 100));
      const points = Math.max(
        40,
        Math.round((hitsRef.current / totalSteps) * 200 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)) - errorsRef.current * 16),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: hitsRef.current,
        wrongIngredients: errorsRef.current + (timedOut ? 1 : 0),
        completedSteps: hitsRef.current,
        totalSteps,
        bakeGrade: hitsRef.current >= totalSteps && errorsRef.current === 0 ? 'perfect_golden' : 'golden',
        finishingAccuracyPct: pct,
        feedbackText: isEn
          ? `Pastries shaped (${hitsRef.current}/${totalSteps}) · +${points} pts`
          : `¡Formado artesanal (${hitsRef.current}/${totalSteps})! +${points} pts`,
        tone: hitsRef.current >= totalSteps && errorsRef.current <= 1 ? 'great' : 'ok',
      });
    },
    [isEn, meta, onComplete, totalSteps],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  const nextNumRef = useRef(1);
  const pieceIdxRef = useRef(0);
  const isSwipingRef = useRef(false);

  const tapNode = useCallback(
    (num: number, isFromSwipe = false) => {
      if (disabled || doneRef.current) return;
      if (num === nextNumRef.current) {
        soundEngine.playUiStart();
        hitsRef.current += 1;
        setHits(hitsRef.current);
        if (num === 5) {
          if (pieceIdxRef.current + 1 >= pastries.length) {
            isSwipingRef.current = false;
            finishStage(getElapsedSec(), false);
          } else {
            pieceIdxRef.current += 1;
            nextNumRef.current = 1;
            setPieceIdx(pieceIdxRef.current);
            setNextNum(1);
          }
        } else {
          nextNumRef.current = num + 1;
          setNextNum(nextNumRef.current);
        }
      } else if (!isFromSwipe && num > nextNumRef.current) {
        soundEngine.playCustomerUnhappy();
        errorsRef.current += 1;
        setErrors(errorsRef.current);
      }
    },
    [disabled, pastries.length, finishStage, getElapsedSec],
  );

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        tapNode(Number(e.key), false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, tapNode]);

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSwipingRef.current || disabled || doneRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const nodeBtn = el?.closest('[data-fold-node]') as HTMLElement | null;
    if (!nodeBtn) return;
    const nodeNum = Number(nodeBtn.getAttribute('data-fold-node'));
    if (Number.isFinite(nodeNum) && nodeNum === nextNumRef.current) {
      tapNode(nodeNum, true);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn
            ? `Piece ${pieceIdx + 1}/${pastries.length}: ${curPastry.nameEn}`
            : `Pieza ${pieceIdx + 1}/${pastries.length}: ${curPastry.nameEs}`}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Vista 3D de laminado y curvado progresivo del croissant */}
      <DuelMinigame3DStage
        minigameId="shape_croissant"
        progress={(nextNum - 1) / 5}
        actionPulse={hits}
        secondaryValue={pieceIdx}
        inSweetZone={nextNum >= 4}
        label={isEn ? '3D LAMINATED DOUGH SHAPING' : 'FORMADO LAMINADO 3D'}
      />

      {/* Tablero de formado interactivo (toque o deslizamiento continuo 1 → 5) */}
      <div
        onPointerDown={(e) => {
          isSwipingRef.current = true;
          const targetBtn = (e.target as HTMLElement | null)?.closest('[data-fold-node]') as HTMLElement | null;
          if (targetBtn) {
            e.preventDefault();
            const n = Number(targetBtn.getAttribute('data-fold-node'));
            if (Number.isFinite(n)) tapNode(n, false);
          }
        }}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={() => {
          isSwipingRef.current = false;
        }}
        onPointerCancel={() => {
          isSwipingRef.current = false;
        }}
        onPointerLeave={() => {
          isSwipingRef.current = false;
        }}
        className="relative h-44 w-full overflow-hidden rounded-xl border-2 border-[#e3be8a] bg-gradient-to-br from-[#fef5e2] to-[#f4dfba] touch-none"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path
            d={`M ${curPastry.nodes.map((nd) => `${nd.x} ${nd.y}`).join(' L ')}`}
            fill="none"
            stroke="#c88a42"
            strokeWidth="1.6"
            strokeDasharray="3 3"
          />
        </svg>

        {curPastry.nodes.map((nd) => {
          const done = nd.n < nextNum;
          const isCurrent = nd.n === nextNum;
          return (
            <button
              key={`${pieceIdx}_${nd.n}`}
              type="button"
              data-fold-node={nd.n}
              disabled={disabled || done}
              style={{ left: `${nd.x}%`, top: `${nd.y}%` }}
              className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-full border-2 text-xs font-black shadow-sm touch-none transition-transform active:scale-95 sm:h-11 sm:w-11 ${
                done
                  ? 'border-[#059669] bg-[#10b981] text-white'
                  : isCurrent
                    ? 'scale-110 border-[#b45309] bg-gradient-to-b from-[#ffd95a] to-[#f59e0b] text-[#361c10] ring-4 ring-[#f59e0b]/35'
                    : 'border-[#d99b43] bg-white text-[#7c3512] hover:bg-[#fff3dc]'
              }`}
            >
              <span>{done ? '✓' : nd.n}</span>
              <span className="text-[7.5px] leading-none font-bold">
                {isEn ? nd.labelEn : nd.labelEs}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-[#7a4b2a]">
        <span>
          {isEn
            ? `Tap or swipe 1→5 · ${hits}/${totalSteps} folds`
            : `Toca o desliza 1→5 · ${hits}/${totalSteps} pasos`}
        </span>
        <div className="flex items-center gap-2">
          <KeyHint label="1–5" />
          {errors > 0 && (
            <span className="text-[#b91c1c]">
              {isEn ? `${errors} mis-taps` : `${errors} errores`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. CONTROL DE TEMPERATURA Y PUNTO DE HORNO
 * ==========================================================================*/
const OvenTempBakeStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const [tempC, setTempC] = useState(198);
  const [bakePct, setBakePct] = useState(0);
  const [inZoneSeconds, setInZoneSeconds] = useState(0);

  const tempRef = useRef(198);
  const bakeRef = useRef(0);
  const inZoneSecRef = useRef(0);
  const totalTickSecRef = useRef(0.01);
  const doneRef = useRef(false);

  const goldenMin = 74;
  const goldenMax = 93;
  const perfectMin = 80;
  const perfectMax = 88;

  const finishStage = useCallback(
    (elapsed: number, burned = false, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const curBake = burned ? 100 : Math.round(bakeRef.current);
      const zoneRatio = clamp(inZoneSecRef.current / Math.max(0.1, totalTickSecRef.current), 0, 1);
      const inPerfect = !burned && curBake >= perfectMin && curBake <= perfectMax;
      const inGolden = !burned && curBake >= goldenMin && curBake <= goldenMax;
      const bakeGrade: BakeFinishGrade = burned
        ? 'burned'
        : inPerfect
          ? 'perfect_golden'
          : inGolden
            ? 'golden'
            : curBake > goldenMax
              ? 'overbaked'
              : 'underbaked';

      const basePts = inPerfect ? 215 : inGolden ? 175 : burned ? 35 : 85;
      const points = Math.max(30, Math.round(basePts + zoneRatio * 45 - (timedOut ? 25 : 0)));

      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: inGolden ? 2 : 1,
        wrongIngredients: burned ? 2 : inGolden ? 0 : 1,
        completedSteps: burned ? 0 : 1,
        totalSteps: 1,
        bakeGrade,
        heatPct: curBake,
        goldenMin,
        goldenMax,
        perfectMin,
        perfectMax,
        finishingAccuracyPct: Math.round(zoneRatio * 100),
        feedbackText: inPerfect
          ? isEn
            ? `Master Golden Crust! +${points} pts`
            : `¡Punto Dorado Maestro! +${points} pts`
          : inGolden
            ? isEn
              ? `Golden Hearth Bake! +${points} pts`
              : `¡Horneado en Punto Dorado! +${points} pts`
            : burned
              ? isEn
                ? `Overheated crust! +${points} pts`
                : `¡Se pasó de horno! +${points} pts`
              : isEn
                ? `Pulled at ${curBake}% · +${points} pts`
                : `Retirado al ${curBake}% · +${points} pts`,
        tone: inGolden ? 'great' : burned ? 'bad' : 'ok',
      });
    },
    [isEn, meta, onComplete],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, false, true),
  );

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      totalTickSecRef.current += dt;

      // Deriva natural de temperatura (sube/baja suavemente para requerir regulación)
      const drift = Math.sin(now / 1100) * 18 + 6;
      const nextTemp = clamp(tempRef.current + drift * dt, 140, 255);
      tempRef.current = nextTemp;
      setTempC(Math.round(nextTemp));

      const goodTemp = nextTemp >= 185 && nextTemp <= 215;
      if (goodTemp) {
        inZoneSecRef.current += dt;
        setInZoneSeconds(inZoneSecRef.current);
      }

      const bakeSpeed = nextTemp >= 220 ? 11.5 : goodTemp ? 8.2 : 4.8;
      const nextBake = clamp(bakeRef.current + bakeSpeed * dt, 0, 100);
      bakeRef.current = nextBake;
      setBakePct(Math.round(nextBake));

      if (nextBake >= 100) {
        soundEngine.playCustomerUnhappy();
        finishStage(getElapsedSec(), true, false);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disabled, finishStage, getElapsedSec]);

  const holdIntervalRef = useRef<number | null>(null);

  const stopHoldHeat = useCallback(() => {
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => stopHoldHeat, [stopHoldHeat]);

  const pulseHeat = useCallback(
    (delta: number) => {
      if (disabled || doneRef.current) return;
      soundEngine.playUiTap();
      tempRef.current = clamp(tempRef.current + delta, 140, 255);
      setTempC(Math.round(tempRef.current));
    },
    [disabled],
  );

  const startHoldHeat = useCallback(
    (delta: number) => {
      stopHoldHeat();
      pulseHeat(delta);
      holdIntervalRef.current = window.setInterval(() => {
        if (doneRef.current) {
          stopHoldHeat();
          return;
        }
        pulseHeat(delta > 0 ? 7 : -7);
      }, 120);
    },
    [pulseHeat, stopHoldHeat],
  );

  const pullOven = useCallback(() => {
    if (disabled || doneRef.current || bakeRef.current < 15) return;
    stopHoldHeat();
    soundEngine.playUiStart();
    finishStage(getElapsedSec(), false, false);
  }, [disabled, finishStage, getElapsedSec, stopHoldHeat]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableKeyboardTarget(e.target)) return;
      const lower = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || lower === 'w' || lower === 'd') {
        e.preventDefault();
        pulseHeat(14);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || lower === 's' || lower === 'a') {
        e.preventDefault();
        pulseHeat(-15);
      } else if ((e.code === 'Space' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        pullOven();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, pulseHeat, pullOven]);

  const goodTempNow = tempC >= 185 && tempC <= 215;
  const inPerfectNow = bakePct >= perfectMin && bakePct <= perfectMax;
  const inGoldenNow = bakePct >= goldenMin && bakePct <= goldenMax;
  const liveZoneRatio = clamp(inZoneSeconds / Math.max(0.5, totalTickSecRef.current), 0, 1);
  const livePreviewPts = Math.max(
    30,
    Math.round(
      (inPerfectNow ? 215 : inGoldenNow ? 175 : bakePct > goldenMax ? 60 : 85) +
        liveZoneRatio * 45,
    ),
  );

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#4a2614] bg-[#1a0d08] p-2.5 text-[#fff7eb] shadow-[inset_0_1px_0_rgba(255,213,79,0.14)] select-none sm:p-3">
      {/* Cabecera en tiempo real: Temperatura, Puntaje estimado en vivo y Cronómetro */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-black text-[#fde68a]">
            <Thermometer className="h-3.5 w-3.5 shrink-0 text-[#fb923c]" />
            <span className="font-mono-tabular">{tempC}°C</span>
          </span>
          <span
            className={`text-[10.5px] font-bold ${
              goodTempNow ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'
            }`}
          >
            {goodTempNow
              ? isEn
                ? `Ideal 185–215°C · ${inZoneSeconds.toFixed(1)}s`
                : `Ideal 185–215°C · ${inZoneSeconds.toFixed(1)}s`
              : tempC < 185
                ? isEn
                  ? 'Too cool · Add heat'
                  : 'Bajo · Aviva brasa'
                : isEn
                  ? 'Too hot · Vent now'
                  : 'Alto · Ventila'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-mono-tabular rounded-md border border-[#f59e0b]/45 bg-[#36180a] px-2 py-0.5 text-[10.5px] font-black text-[#ffd54f]">
            {isEn ? `Est. +${livePreviewPts} pts` : `Puntaje +${livePreviewPts} pts`}
          </span>
          <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
        </div>
      </div>

      {/* Horno 3D de bóveda oscura, fuego volumétrico GLSL y dorado PBR progresivo */}
      <DuelMinigame3DStage
        minigameId="oven_temp_bake"
        progress={bakePct / 100}
        heatPct={bakePct}
        tempC={tempC}
        inSweetZone={inGoldenNow}
        label={isEn ? '3D ARTISAN HEARTH · LIVE CRUST' : 'HORNO 3D · DORADO EN VIVO'}
      />

      {/* Barras duales de alto contraste: Termómetro + Cocción / Punto Dorado */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {/* Termómetro */}
        <div className="space-y-1 rounded-lg border border-[#5c3018] bg-[#120805] px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold">
            <span className="text-[#f5d0a1]">
              {isEn ? 'Temperature (185–215°C)' : 'Temperatura (185–215°C)'}
            </span>
            <span className={`font-mono-tabular ${goodTempNow ? 'text-[#34d399]' : 'text-[#fb7185]'}`}>
              {tempC}°C
            </span>
          </div>
          <div className="relative h-4 w-full overflow-hidden rounded-md border border-[#7c4522] bg-[#24120a]">
            <div
              className="absolute inset-y-0 border-x border-[#34d399]/70 bg-[#10b981]/45"
              style={{ left: `${((185 - 140) / 115) * 100}%`, width: `${(30 / 115) * 100}%` }}
            />
            <div
              className={`absolute top-0 bottom-0 w-2.5 -translate-x-1/2 rounded-sm shadow ${
                goodTempNow ? 'bg-[#6ee7b7]' : 'bg-[#f87171]'
              }`}
              style={{ left: `${clamp(((tempC - 140) / 115) * 100, 3, 97)}%` }}
            />
          </div>
        </div>

        {/* Progreso de horneado + Punto Dorado */}
        <div className="space-y-1 rounded-lg border border-[#5c3018] bg-[#120805] px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-extrabold">
            <span className={inGoldenNow ? 'text-[#6ee7b7]' : 'text-[#fde68a]'}>
              {inPerfectNow
                ? isEn
                  ? 'MASTER GOLDEN POINT!'
                  : '¡PUNTO MAESTRO!'
                : inGoldenNow
                  ? isEn
                    ? 'GOLDEN ZONE — PULL!'
                    : '¡PUNTO DORADO — RETIRA!'
                  : bakePct > goldenMax
                    ? isEn
                      ? 'BURNING!'
                      : '¡SE QUEMA!'
                    : isEn
                      ? 'Bake · Golden 74–93%'
                      : 'Cocción · Dorado 74–93%'}
            </span>
            <span className="font-mono-tabular text-[#fff7eb]">{bakePct}%</span>
          </div>
          <div className="relative h-4 w-full overflow-hidden rounded-md border border-[#d97706] bg-[#24120a]">
            {/* Zona dorada 74%..93% */}
            <div
              className="absolute inset-y-0 border-x border-[#fbbf24]/80 bg-[#f59e0b]/45"
              style={{ left: `${goldenMin}%`, width: `${goldenMax - goldenMin}%` }}
            />
            {/* Núcleo perfecto 80%..88% */}
            <div
              className="absolute inset-y-0 bg-[#10b981]/55"
              style={{ left: `${perfectMin}%`, width: `${perfectMax - perfectMin}%` }}
            />
            <div
              className="relative h-full transition-[width] duration-75"
              style={{
                width: `${bakePct}%`,
                backgroundColor: inGoldenNow
                  ? '#10b981'
                  : bakePct > goldenMax
                    ? '#ef4444'
                    : '#f59e0b',
              }}
            />
          </div>
        </div>
      </div>

      {/* Controles táctiles y de PC directos y siempre visibles */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1.45fr]">
        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            e.preventDefault();
            startHoldHeat(-14);
          }}
          onPointerUp={stopHoldHeat}
          onPointerLeave={stopHoldHeat}
          onPointerCancel={stopHoldHeat}
          onClick={(e) => {
            if (e.detail === 0) pulseHeat(-14);
          }}
          className="flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#38bdf8]/70 bg-[#0c354c] px-3 text-xs font-black text-[#e0f2fe] shadow-xs touch-none transition-transform hover:bg-[#0e425e] active:scale-95 disabled:opacity-50"
        >
          <Wind className="h-4 w-4 shrink-0 text-[#7dd3fc]" />
          <span className="whitespace-nowrap">{isEn ? '− Vent' : '− Ventilar'}</span>
          <span className="hidden sm:inline-flex">
            <KeyHint label="↓" />
          </span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onPointerDown={(e) => {
            e.preventDefault();
            startHoldHeat(14);
          }}
          onPointerUp={stopHoldHeat}
          onPointerLeave={stopHoldHeat}
          onPointerCancel={stopHoldHeat}
          onClick={(e) => {
            if (e.detail === 0) pulseHeat(14);
          }}
          className="flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#fb923c]/80 bg-[#6c270c] px-3 text-xs font-black text-[#ffedd5] shadow-xs touch-none transition-transform hover:bg-[#823010] active:scale-95 disabled:opacity-50"
        >
          <Flame className="h-4 w-4 shrink-0 text-[#fdba74]" />
          <span className="whitespace-nowrap">{isEn ? '+ Heat' : '+ Brasa'}</span>
          <span className="hidden sm:inline-flex">
            <KeyHint label="↑" />
          </span>
        </button>

        <button
          type="button"
          disabled={disabled || bakePct < 15}
          onClick={pullOven}
          className={`col-span-2 flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-black shadow-sm touch-none transition-all active:scale-95 disabled:opacity-45 sm:col-span-1 ${
            inGoldenNow
              ? 'bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#047857] text-[#042f2e] ring-2 ring-[#6ee7b7]/75 hover:brightness-105'
              : 'bg-gradient-to-b from-[#ffd95a] via-[#f59e0b] to-[#d97706] text-[#2a1106] hover:brightness-105'
          }`}
        >
          <span className="whitespace-nowrap">
            {inGoldenNow
              ? isEn
                ? `PULL GOLDEN! (+${livePreviewPts})`
                : `¡RETIRAR DORADO! (+${livePreviewPts})`
              : isEn
                ? 'PULL FROM OVEN'
                : '¡RETIRAR DEL HORNO!'}
          </span>
          <span className="hidden sm:inline-flex">
            <KeyHint label={isEn ? 'Space' : 'Espacio'} />
          </span>
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. BATIDO DE CREMA / MERENGUE (Pico firme sin cortar)
 * ==========================================================================*/
const WhipMeringueStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const targetHoldSec = 2.2;
  const [whipPct, setWhipPct] = useState(12);
  const [holdSec, setHoldSec] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);

  const whipRef = useRef(12);
  const holdRef = useRef(0);
  const overwhipCountRef = useRef(0);
  const tapsRef = useRef(0);
  const doneRef = useRef(false);

  const finishStage = useCallback(
    (elapsed: number, curdled = false, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const holdRatio = clamp(holdRef.current / targetHoldSec, 0, 1);
      const points = Math.max(
        35,
        Math.round(
          holdRatio * 205 +
            (curdled ? -40 : 0) +
            (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)),
        ),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: Math.max(1, Math.round(holdRatio * 5)),
        wrongIngredients: curdled ? 2 : overwhipCountRef.current,
        completedSteps: holdRatio >= 1 ? 1 : 0,
        totalSteps: 1,
        bakeGrade: holdRatio >= 1 && !curdled ? 'perfect_golden' : curdled ? 'overbaked' : 'golden',
        finishingAccuracyPct: Math.round(clamp(holdRatio * 100 - (curdled ? 35 : 0), 20, 100)),
        feedbackText:
          holdRatio >= 1
            ? isEn
              ? `Silky Stiff Peaks! +${points} pts`
              : `¡Merengue en Pico Firme! +${points} pts`
            : curdled
              ? isEn
                ? `Over-whipped cream! +${points} pts`
                : `¡Se cortó la crema! +${points} pts`
              : isEn
                ? `Whipped ${Math.round(holdRatio * 100)}% · +${points} pts`
                : `Batido ${Math.round(holdRatio * 100)}% · +${points} pts`,
        tone: holdRatio >= 1 ? 'great' : curdled ? 'bad' : 'ok',
      });
    },
    [isEn, meta, onComplete],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, false, true),
  );

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Decaimiento suave de aireación
      const decay = 22 * dt;
      const nextWhip = clamp(whipRef.current - decay, 0, 100);
      whipRef.current = nextWhip;
      setWhipPct(Math.round(nextWhip));

      if (nextWhip >= 68 && nextWhip <= 91) {
        holdRef.current = Math.min(targetHoldSec, holdRef.current + dt);
        setHoldSec(holdRef.current);
        if (holdRef.current >= targetHoldSec) {
          soundEngine.playLevelUp();
          finishStage(getElapsedSec(), false, false);
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disabled, finishStage, getElapsedSec]);

  const stirLastPtRef = useRef<{ x: number; y: number } | null>(null);
  const stirDistRef = useRef(0);

  const handleWhiskTap = useCallback(() => {
    if (disabled || doneRef.current) return;
    soundEngine.playUiTap();
    tapsRef.current += 1;
    setSpinDeg((d) => d + 75);
    const next = clamp(whipRef.current + 12.5, 0, 100);
    whipRef.current = next;
    setWhipPct(Math.round(next));
    if (next >= 98) {
      overwhipCountRef.current += 1;
      soundEngine.playCustomerUnhappy();
      finishStage(getElapsedSec(), true, false);
    }
  }, [disabled, finishStage, getElapsedSec]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleWhiskTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, handleWhiskTap]);

  const inPeak = whipPct >= 68 && whipPct <= 91;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn
            ? `Stiff Peak Hold: ${holdSec.toFixed(1)}s / ${targetHoldSec}s`
            : `Pico Firme: ${holdSec.toFixed(1)}s / ${targetHoldSec}s`}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Bowl 3D de cobre + batidor de acero + picos firmes de merengue */}
      <DuelMinigame3DStage
        minigameId="whip_meringue"
        progress={whipPct / 100}
        actionPulse={spinDeg}
        inSweetZone={inPeak}
        label={isEn ? '3D COPPER BOWL & STIFF PEAKS' : 'BOWL DE COBRE 3D · PICO FIRME'}
      />

      {/* Bowl + Batidor rotatorio (permite deslizar en círculos o tocar directamente) */}
      <div className="flex items-center justify-center gap-4 py-1">
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            stirLastPtRef.current = { x: e.clientX, y: e.clientY };
            stirDistRef.current = 0;
            handleWhiskTap();
          }}
          onPointerMove={(e) => {
            if (!stirLastPtRef.current || disabled || doneRef.current) return;
            const dx = e.clientX - stirLastPtRef.current.x;
            const dy = e.clientY - stirLastPtRef.current.y;
            stirLastPtRef.current = { x: e.clientX, y: e.clientY };
            stirDistRef.current += Math.hypot(dx, dy);
            if (stirDistRef.current >= 26) {
              stirDistRef.current = 0;
              handleWhiskTap();
            }
          }}
          onPointerUp={() => {
            stirLastPtRef.current = null;
          }}
          onPointerCancel={() => {
            stirLastPtRef.current = null;
          }}
          className="flex h-22 w-22 shrink-0 cursor-grab items-center justify-center rounded-full border-2 border-[#d99b43] bg-white shadow-inner touch-none active:cursor-grabbing"
          title={isEn ? 'Swipe or tap bowl to whisk!' : '¡Desliza o toca el bowl para batir!'}
        >
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 transition-transform duration-100"
            style={{ transform: `rotate(${spinDeg}deg)` }}
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="24" fill="#fffbeb" stroke="#e5c290" strokeWidth="2" />
            <ellipse cx="32" cy="32" rx="18" ry="8" fill="none" stroke="#b45309" strokeWidth="2.4" />
            <ellipse cx="32" cy="32" rx="8" ry="18" fill="none" stroke="#d97706" strokeWidth="2.4" />
            <circle cx="32" cy="32" r="4" fill="#7c3512" />
          </svg>
        </div>

        <div className="flex-1 space-y-1.5">
          <div className="relative h-6 w-full overflow-hidden rounded-xl border-2 border-[#d99b43] bg-[#f5e7cf]">
            <div
              className="absolute inset-y-0 bg-[#10b981]/35"
              style={{ left: '68%', width: '23%' }}
            />
            <div
              className="absolute inset-y-0 bg-[#ef4444]/35"
              style={{ left: '94%', width: '6%' }}
            />
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${whipPct}%`,
                backgroundColor: whipPct > 91 ? '#ef4444' : inPeak ? '#10b981' : '#f59e0b',
              }}
            />
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
            <div
              className="h-full rounded-full bg-[#059669] transition-[width] duration-75"
              style={{ width: `${Math.round((holdSec / targetHoldSec) * 100)}%` }}
            />
          </div>
          <p className="text-[10px] font-semibold text-[#8a5632]">
            {isEn ? 'Tap fast or stir inside the bowl' : 'Toca rápido o desliza dentro del bowl'}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          handleWhiskTap();
        }}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 text-sm font-black text-[#361c10] shadow-sm touch-none active:scale-[0.98] sm:min-h-[46px]"
      >
        <Sparkles className="h-4 w-4" />
        <span>{isEn ? 'TAP RAPIDLY TO WHISK!' : '¡TOCA RÁPIDO PARA BATIR!'}</span>
        <KeyHint label={isEn ? 'Space' : 'Espacio'} />
      </button>
    </div>
  );
};

/* ============================================================================
 * 6. GLASEADO Y COBERTURA SIN DESBORDAR (2 piezas)
 * ==========================================================================*/
const GlazePourStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const pastries = useMemo(
    () => [
      { nameEs: 'Dona de Chocolate Belga', nameEn: 'Belgian Choco Donut', glazeColor: '#6b2d14' },
      { nameEs: 'Éclair de Frambuesa', nameEn: 'Raspberry Éclair', glazeColor: '#db2777' },
    ],
    [],
  );

  const [pieceIdx, setPieceIdx] = useState(0);
  const [fillPct, setFillPct] = useState(0);
  const [pouring, setPouring] = useState(false);

  const fillRef = useRef(0);
  const scoresRef = useRef<number[]>([]);
  const overflowsRef = useRef(0);
  const doneRef = useRef(false);

  const curPastry = pastries[pieceIdx] ?? pastries[0];

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setPouring(false);
      const list = [...scoresRef.current];
      while (list.length < pastries.length) list.push(30);
      const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
      const points = Math.max(
        40,
        Math.round((avg / 100) * 210 - overflowsRef.current * 25 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 3))),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: pastries.length - overflowsRef.current,
        wrongIngredients: overflowsRef.current,
        completedSteps: scoresRef.current.length,
        totalSteps: pastries.length,
        bakeGrade: avg >= 90 ? 'perfect_golden' : avg >= 70 ? 'golden' : 'overbaked',
        finishingAccuracyPct: avg,
        feedbackText: isEn
          ? `Glossy glaze finish ${avg}% · +${points} pts`
          : `Acabado de glaseado ${avg}% · +${points} pts`,
        tone: avg >= 85 ? 'great' : avg >= 60 ? 'ok' : 'bad',
      });
    },
    [isEn, meta, onComplete, pastries.length],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  const advancePiece = useCallback(
    (pct: number, overflowed: boolean) => {
      setPouring(false);
      if (overflowed) {
        overflowsRef.current += 1;
        soundEngine.playCustomerUnhappy();
        scoresRef.current = [...scoresRef.current, 32];
      } else if (pct >= 78 && pct <= 95) {
        soundEngine.playUiStart();
        scoresRef.current = [...scoresRef.current, 100];
      } else {
        soundEngine.playUiTap();
        const dist = pct < 78 ? 78 - pct : pct - 95;
        scoresRef.current = [...scoresRef.current, Math.round(clamp(88 - dist * 1.4, 30, 88))];
      }

      if (pieceIdx + 1 >= pastries.length) {
        finishStage(getElapsedSec(), false);
      } else {
        setPieceIdx((p) => p + 1);
        fillRef.current = 0;
        setFillPct(0);
      }
    },
    [finishStage, getElapsedSec, pastries.length, pieceIdx],
  );

  useEffect(() => {
    if (!pouring || disabled || doneRef.current) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = clamp(fillRef.current + 56 * dt, 0, 100);
      fillRef.current = next;
      setFillPct(Math.round(next));
      if (next >= 100) {
        advancePiece(100, true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pouring, disabled, advancePiece]);

  const pouringRef = useRef(false);
  pouringRef.current = pouring;

  const stopGlazePour = useCallback(() => {
    if (pouringRef.current && fillRef.current > 8) {
      advancePiece(Math.round(fillRef.current), false);
    } else {
      setPouring(false);
    }
  }, [advancePiece]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) setPouring(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        stopGlazePour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [disabled, stopGlazePour]);

  const inRim = fillPct >= 78 && fillPct <= 95;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn
            ? `Pastry ${pieceIdx + 1}/${pastries.length}: ${curPastry.nameEn}`
            : `Pieza ${pieceIdx + 1}/${pastries.length}: ${curPastry.nameEs}`}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Glaseado 3D fluido espejo con gotas en tiempo real sobre plato giratorio */}
      <div className="relative">
        <DuelMinigame3DStage
          minigameId="glaze_pour"
          progress={fillPct / 100}
          isActive={pouring}
          inSweetZone={inRim}
          accentColor={curPastry.glazeColor}
          label={isEn ? '3D MIRROR GLAZE FLUID DRIP' : 'GLASEADO ESPEJO 3D FLUIDO'}
        />
        <span className="font-mono-tabular pointer-events-none absolute right-2.5 bottom-2 rounded-lg border border-[#f4ba54]/50 bg-[#1a0b05]/85 px-2 py-0.5 text-xs font-black text-[#fff8ea]">
          {fillPct}%
        </span>
      </div>

      <div className="text-center text-[11px] font-bold text-[#7a4b2a]">
        {inRim
          ? isEn
            ? 'PERFECT RIM! Release now!'
            : '¡BORDE PERFECTO! ¡Suelta ahora!'
          : isEn
            ? 'Hold until 78%–95%, release before 100%!'
            : 'Mantén hasta 78%–95% y suelta antes de 100%'}
      </div>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          setPouring(true);
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
          stopGlazePour();
        }}
        onPointerCancel={() => setPouring(false)}
        onLostPointerCapture={() => {
          if (pouringRef.current) stopGlazePour();
        }}
        className={`flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-black shadow-sm touch-none transition-colors sm:min-h-[46px] ${
          inRim
            ? 'bg-gradient-to-b from-[#1cc88a] to-[#047857] text-white'
            : 'bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#361c10]'
        }`}
      >
        <Droplets className="h-4 w-4" />
        <span>
          {pouring
            ? isEn
              ? 'RELEASE TO STOP GLAZE!'
              : '¡SUELTA PARA DETENER!'
            : isEn
              ? 'HOLD TO GLAZE PASTRY'
              : 'MANTÉN PULSADO PARA GLASEAR'}
        </span>
        <KeyHint label={isEn ? 'Hold Space' : 'Mantén Espacio'} />
      </button>
    </div>
  );
};

/* ============================================================================
 * 7. DECORACIÓN DE TOPPINGS / CHISPAS (2 pasteles × 3 toppings)
 * ==========================================================================*/
const TOPPING_POOL = [
  { id: 'crema', es: 'Crema', en: 'Cream', color: '#fffbeb', dot: '#f59e0b' },
  { id: 'fresa', es: 'Fresa', en: 'Berry', color: '#ffe4e6', dot: '#e11d48' },
  { id: 'choco', es: 'Chispas', en: 'Choco', color: '#f3e8d8', dot: '#5a2813' },
  { id: 'pistache', es: 'Pistache', en: 'Pistachio', color: '#dcfce7', dot: '#16a34a' },
  { id: 'caramelo', es: 'Caramelo', en: 'Caramel', color: '#fef3c7', dot: '#d97706' },
  { id: 'glass', es: 'Azúcar Glass', en: 'Sugar', color: '#f1f5f9', dot: '#64748b' },
] as const;

const ToppingDecorStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const orders = useMemo(() => {
    const pick = () => {
      const shuffled = [...TOPPING_POOL].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, 3).map((t) => t.id);
    };
    return [pick(), pick()];
  }, []);

  const [cakeIdx, setCakeIdx] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);

  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const doneRef = useRef(false);

  const curOrder = orders[cakeIdx] ?? orders[0];
  const totalNeeded = orders.length * 3;

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const pct = Math.round(clamp((correctRef.current / totalNeeded) * 100 - wrongRef.current * 12, 20, 100));
      const points = Math.max(
        35,
        Math.round((correctRef.current / totalNeeded) * 200 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)) - wrongRef.current * 18),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: correctRef.current,
        wrongIngredients: wrongRef.current + (timedOut ? 1 : 0),
        completedSteps: correctRef.current,
        totalSteps: totalNeeded,
        bakeGrade: correctRef.current >= totalNeeded && wrongRef.current === 0 ? 'perfect_golden' : 'golden',
        finishingAccuracyPct: pct,
        feedbackText: isEn
          ? `Cake toppings ${pct}% · +${points} pts`
          : `Decoración de pasteles ${pct}% · +${points} pts`,
        tone: pct >= 85 ? 'great' : pct >= 60 ? 'ok' : 'bad',
      });
    },
    [isEn, meta, onComplete, totalNeeded],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  const pickTopping = useCallback(
    (id: string) => {
      if (disabled || doneRef.current) return;
      if (curOrder[cursor] === id) {
        soundEngine.playUiStart();
        correctRef.current += 1;
        setCorrect(correctRef.current);
        if (cursor + 1 >= curOrder.length) {
          if (cakeIdx + 1 >= orders.length) {
            finishStage(getElapsedSec(), false);
          } else {
            setCakeIdx((c) => c + 1);
            setCursor(0);
          }
        } else {
          setCursor((c) => c + 1);
        }
      } else {
        soundEngine.playCustomerUnhappy();
        wrongRef.current += 1;
        setWrong(wrongRef.current);
      }
    },
    [disabled, curOrder, cursor, cakeIdx, orders.length, finishStage, getElapsedSec],
  );

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.key >= '1' && e.key <= '6') {
        const item = TOPPING_POOL[Number(e.key) - 1];
        if (item) {
          e.preventDefault();
          pickTopping(item.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, pickTopping]);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn
            ? `Cake ${cakeIdx + 1}/${orders.length} · ${correct}/${totalNeeded}`
            : `Pastel ${cakeIdx + 1}/${orders.length} · ${correct}/${totalNeeded}`}
          {wrong > 0 ? ` · ${wrong} err` : ''}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Pastel 3D con física de gravedad y colisión de toppings */}
      <DuelMinigame3DStage
        minigameId="topping_decor"
        progress={correct / totalNeeded}
        actionPulse={correct}
        secondaryValue={cakeIdx}
        inSweetZone={cursor >= 2}
        label={isEn ? '3D CAKE GRAVITY & TOPPINGS' : 'PASTEL 3D · GRAVEDAD Y TOPPINGS'}
      />

      {/* Secuencia objetivo de 3 toppings */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#e5c290] bg-[#fff3dc] px-3 py-2">
        {curOrder.map((tId, idx) => {
          const item = TOPPING_POOL.find((t) => t.id === tId) ?? TOPPING_POOL[0];
          const done = idx < cursor;
          const active = idx === cursor;
          return (
            <div
              key={`${cakeIdx}_${idx}`}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-extrabold ${
                done
                  ? 'border-[#10b981] bg-[#d1fae5] text-[#047857]'
                  : active
                    ? 'border-[#b45309] bg-white text-[#361c10] ring-2 ring-[#f59e0b]/40'
                    : 'border-[#e3be8a] bg-white/60 text-[#8a5632]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.dot }}
              />
              <span>{done ? '✓' : `${idx + 1}. ${isEn ? item.en : item.es}`}</span>
            </div>
          );
        })}
      </div>

      {/* Bandeja de 6 toppings táctiles (>=48px móvil + atajos 1-6 en PC) */}
      <div className="grid grid-cols-3 gap-2">
        {TOPPING_POOL.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              pickTopping(item.id);
            }}
            style={{ backgroundColor: item.color }}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#d99b43]/70 px-2 text-xs font-extrabold text-[#361c10] shadow-2xs touch-manipulation transition-transform hover:brightness-95 active:scale-95 sm:min-h-[44px]"
          >
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.dot }} />
            <span className="truncate">{isEn ? item.en : item.es}</span>
            <KeyHint label={`${idx + 1}`} />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 8. CORTE DE REBANADAS / PORCIONES PAREJAS (4 guías)
 * ==========================================================================*/
const EvenSlicingStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  difficultyLevel,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const guides = [20, 40, 60, 80];
  const [knifeX, setKnifeX] = useState(8);
  const [cutGuides, setCutGuides] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);

  const knifeRef = useRef(8);
  const dirRef = useRef(1);
  const cutRef = useRef<number[]>([]);
  const missesRef = useRef(0);
  const doneRef = useRef(false);

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const doneCount = cutRef.current.length;
      const pct = Math.round(clamp((doneCount / guides.length) * 100 - missesRef.current * 12, 20, 100));
      const points = Math.max(
        35,
        Math.round((doneCount / guides.length) * 205 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)) - missesRef.current * 18),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: doneCount,
        wrongIngredients: missesRef.current + (timedOut && doneCount < guides.length ? 1 : 0),
        completedSteps: doneCount,
        totalSteps: guides.length,
        bakeGrade: doneCount === guides.length && missesRef.current === 0 ? 'perfect_golden' : 'golden',
        finishingAccuracyPct: pct,
        feedbackText: isEn
          ? `Even slices (${doneCount}/${guides.length}) · +${points} pts`
          : `¡Rebanadas parejas (${doneCount}/${guides.length})! +${points} pts`,
        tone: doneCount === guides.length ? 'great' : doneCount >= 3 ? 'ok' : 'bad',
      });
    },
    [guides.length, isEn, meta, onComplete],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let last = performance.now();
    const speed = 64 + Math.min(32, (difficultyLevel - 1) * 6);
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = knifeRef.current + dirRef.current * speed * dt;
      if (next >= 94) {
        next = 94;
        dirRef.current = -1;
      } else if (next <= 6) {
        next = 6;
        dirRef.current = 1;
      }
      knifeRef.current = next;
      setKnifeX(next);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disabled, difficultyLevel]);

  const handleSlice = useCallback(() => {
    if (disabled || doneRef.current) return;
    const x = knifeRef.current;
    const matched = guides.find((g) => !cutRef.current.includes(g) && Math.abs(x - g) <= 7.5);
    if (matched !== undefined) {
      soundEngine.playUiStart();
      cutRef.current = [...cutRef.current, matched];
      setCutGuides(cutRef.current);
      if (cutRef.current.length >= guides.length) {
        finishStage(getElapsedSec(), false);
      }
    } else {
      soundEngine.playCustomerUnhappy();
      missesRef.current += 1;
      setMisses(missesRef.current);
    }
  }, [disabled, finishStage, getElapsedSec]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleSlice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, handleSlice]);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#5a2813]">
          {isEn
            ? `Slices: ${cutGuides.length}/${guides.length}`
            : `Cortes parejos: ${cutGuides.length}/${guides.length}`}
          {misses > 0 ? ` · ${misses} err` : ''}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Hogaza 3D cortándose con cuchillo de acero cepillado y migas con física */}
      <DuelMinigame3DStage
        minigameId="even_slicing"
        progress={cutGuides.length / guides.length}
        actionPulse={cutGuides.length}
        secondaryValue={knifeX}
        inSweetZone={guides.some((g) => !cutGuides.includes(g) && Math.abs(knifeX - g) <= 7.5)}
        label={isEn ? '3D SOURDOUGH SLICING & CRUMBS' : 'CORTE 3D Y MIGAS CON FÍSICA'}
      />

      {/* Hogaza con 4 guías de corte y cuchillo móvil (también táctil directamente) */}
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          handleSlice();
        }}
        className="relative flex h-24 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-[#c88a42] bg-[#f3d9b1] px-4 touch-none"
      >
        <div className="relative h-14 w-full rounded-2xl border-2 border-[#8a4f22] bg-gradient-to-b from-[#e4a250] to-[#b56b32] shadow-inner">
          {guides.map((g) => {
            const isCut = cutGuides.includes(g);
            return (
              <div
                key={g}
                style={{ left: `${g}%` }}
                className={`absolute inset-y-0 w-1 -translate-x-1/2 ${
                  isCut
                    ? 'bg-[#10b981] shadow-[0_0_8px_#10b981]'
                    : 'border-l-2 border-dashed border-[#fff9ef]'
                }`}
              />
            );
          })}
          {/* Cuchillo móvil */}
          <div
            style={{ left: `${knifeX}%` }}
            className="absolute -top-3 -bottom-3 w-1.5 -translate-x-1/2 rounded-full bg-[#334155] ring-2 ring-white"
          />
        </div>
      </button>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          handleSlice();
        }}
        className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 text-sm font-black text-[#361c10] shadow-sm touch-none active:scale-[0.98] sm:min-h-[46px]"
      >
        <Scissors className="h-4 w-4" />
        <span>{isEn ? 'SLICE ON THE GUIDE!' : '¡CORTAR EN LA GUÍA!'}</span>
        <KeyHint label={isEn ? 'Space' : 'Espacio'} />
      </button>
    </div>
  );
};

/* ============================================================================
 * 9. ARMADO DE CAJAS / PEDIDOS ESPECIALES (5 piezas exactas)
 * ==========================================================================*/
const BOX_ITEMS = [
  { id: 'croissant', es: 'Croissant', en: 'Croissant' },
  { id: 'baguette', es: 'Baguette', en: 'Baguette' },
  { id: 'hogaza', es: 'Hogaza', en: 'Sourdough' },
  { id: 'tarta', es: 'Tarta', en: 'Berry Tart' },
  { id: 'cafe', es: 'Café', en: 'Coffee' },
  { id: 'brioche', es: 'Brioche', en: 'Brioche' },
] as const;

const BoxPackingStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const requiredCounts = useMemo(() => {
    const shuffled = [...BOX_ITEMS].sort(() => Math.random() - 0.5);
    return [
      { ...shuffled[0], need: 2 },
      { ...shuffled[1], need: 2 },
      { ...shuffled[2], need: 1 },
    ];
  }, []);

  const [packed, setPacked] = useState<Record<string, number>>({});
  const [wrong, setWrong] = useState(0);

  const packedRef = useRef<Record<string, number>>({});
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const doneRef = useRef(false);
  const totalNeeded = 5;

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const pct = Math.round(clamp((correctRef.current / totalNeeded) * 100 - wrongRef.current * 14, 20, 100));
      const points = Math.max(
        35,
        Math.round((correctRef.current / totalNeeded) * 205 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 4)) - wrongRef.current * 18),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: correctRef.current,
        wrongIngredients: wrongRef.current + (timedOut ? 1 : 0),
        completedSteps: correctRef.current,
        totalSteps: totalNeeded,
        bakeGrade: correctRef.current === totalNeeded && wrongRef.current === 0 ? 'perfect_golden' : 'golden',
        finishingAccuracyPct: pct,
        feedbackText: isEn
          ? `VIP Box packed (${correctRef.current}/${totalNeeded}) · +${points} pts`
          : `¡Caja VIP lista (${correctRef.current}/${totalNeeded})! +${points} pts`,
        tone: correctRef.current === totalNeeded && wrongRef.current === 0 ? 'great' : 'ok',
      });
    },
    [isEn, meta, onComplete],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  const tapShelfItem = useCallback(
    (id: string) => {
      if (disabled || doneRef.current) return;
      const req = requiredCounts.find((r) => r.id === id);
      const cur = packedRef.current[id] ?? 0;
      if (req && cur < req.need) {
        soundEngine.playUiStart();
        packedRef.current = { ...packedRef.current, [id]: cur + 1 };
        setPacked(packedRef.current);
        correctRef.current += 1;
        if (correctRef.current >= totalNeeded) {
          finishStage(getElapsedSec(), false);
        }
      } else {
        soundEngine.playCustomerUnhappy();
        wrongRef.current += 1;
        setWrong(wrongRef.current);
      }
    },
    [disabled, requiredCounts, finishStage, getElapsedSec],
  );

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.key >= '1' && e.key <= '6') {
        const item = BOX_ITEMS[Number(e.key) - 1];
        if (item) {
          e.preventDefault();
          tapShelfItem(item.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, tapShelfItem]);

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5a2813]">
          <Gift className="h-3.5 w-3.5 text-[#b45309]" />
          {isEn ? `Box Packed: ${correctRef.current}/${totalNeeded}` : `Caja VIP: ${correctRef.current}/${totalNeeded}`}
          {wrong > 0 ? ` · ${wrong} err` : ''}
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Caja de regalo VIP 3D con piezas de panadería cayendo en ranuras */}
      <DuelMinigame3DStage
        minigameId="box_packing"
        progress={correctRef.current / totalNeeded}
        actionPulse={Object.values(packed).reduce((a, b) => a + b, 0)}
        inSweetZone={correctRef.current >= 4}
        label={isEn ? '3D VIP VELVET GIFT BOX' : 'CAJA VIP 3D DE TERCIOPELO'}
      />

      {/* Ticket del pedido especial */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#e5c290] bg-[#fff3dc] px-3 py-2">
        {requiredCounts.map((req) => {
          const cur = packed[req.id] ?? 0;
          const done = cur >= req.need;
          return (
            <span
              key={req.id}
              className={`font-mono-tabular inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-black ${
                done
                  ? 'border-[#10b981] bg-[#d1fae5] text-[#047857]'
                  : 'border-[#d99b43] bg-white text-[#5a2813]'
              }`}
            >
              <span>
                {cur}/{req.need}
              </span>
              <span>{isEn ? req.en : req.es}</span>
            </span>
          );
        })}
      </div>

      {/* Estante de productos (>=48px táctil + atajos 1-6 en PC) */}
      <div className="grid grid-cols-3 gap-2">
        {BOX_ITEMS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              tapShelfItem(item.id);
            }}
            className="flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#d99b43]/75 bg-white px-2 text-xs font-extrabold text-[#361c10] shadow-2xs touch-manipulation transition-all hover:bg-[#fff3dc] active:scale-95 sm:min-h-[44px]"
          >
            <span className="truncate">{isEn ? item.en : item.es}</span>
            <KeyHint label={`${idx + 1}`} />
          </button>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * 10. CONTRA-RELOJ DE HORNEADO EXPRESS (3 charolas consecutivas)
 * ==========================================================================*/
const ExpressBakeRushStage: React.FC<DuelMinigameStageProps> = ({
  meta,
  difficultyLevel,
  lang,
  disabled,
  onComplete,
}) => {
  const isEn = lang === 'en';
  const trays = useMemo(
    () => [
      { es: 'Charola 1: Croissants Express', en: 'Tray 1: Express Croissants', gMin: 56, gMax: 80 },
      { es: 'Charola 2: Brioche Dorado', en: 'Tray 2: Golden Brioche', gMin: 62, gMax: 84 },
      { es: 'Charola 3: Tarta de Campeonato', en: 'Tray 3: Championship Tart', gMin: 66, gMax: 86 },
    ],
    [],
  );

  const [trayIdx, setTrayIdx] = useState(0);
  const [heatPct, setHeatPct] = useState(0);
  const [goldenHits, setGoldenHits] = useState(0);

  const heatRef = useRef(0);
  const goldenHitsRef = useRef(0);
  const burnedRef = useRef(0);
  const heatSamplesRef = useRef<number[]>([]);
  const doneRef = useRef(false);

  const curTray = trays[trayIdx] ?? trays[0];

  const finishStage = useCallback(
    (elapsed: number, timedOut = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const hits = goldenHitsRef.current;
      const burns = burnedRef.current;
      const avgHeat =
        heatSamplesRef.current.length > 0
          ? Math.round(heatSamplesRef.current.reduce((a, b) => a + b, 0) / heatSamplesRef.current.length)
          : 50;
      const points = Math.max(
        45,
        Math.round(hits * 82 + (timedOut ? 0 : Math.max(0, (meta.timeLimitSec - elapsed) * 5)) - burns * 28),
      );
      onComplete({
        minigameId: meta.id,
        stageNumber: meta.index,
        points,
        elapsedSec: elapsed,
        timeLimitSec: meta.timeLimitSec,
        correctIngredients: hits,
        wrongIngredients: burns + (timedOut ? 1 : 0),
        completedSteps: hits,
        totalSteps: trays.length,
        bakeGrade: hits === 3 ? 'perfect_golden' : hits >= 2 ? 'golden' : burns >= 2 ? 'burned' : 'underbaked',
        heatPct: avgHeat,
        goldenMin: 60,
        goldenMax: 84,
        perfectMin: 68,
        perfectMax: 78,
        finishingAccuracyPct: Math.round((hits / trays.length) * 100),
        feedbackText:
          hits === 3
            ? isEn
              ? `TRIPLE GOLDEN EXPRESS! +${points} pts`
              : `¡TRIPLE PUNTO DORADO EXPRESS! +${points} pts`
            : isEn
              ? `Express Bake (${hits}/3 golden) · +${points} pts`
              : `Horneado Express (${hits}/3 doradas) · +${points} pts`,
        tone: hits === 3 ? 'great' : hits >= 2 ? 'ok' : 'bad',
      });
    },
    [isEn, meta, onComplete, trays.length],
  );

  const { timeLeftSec, ratio, getElapsedSec } = useStageTimer(meta.timeLimitSec, disabled, (el) =>
    finishStage(el, true),
  );

  const advanceTray = useCallback(
    (pulledHeat: number, burned: boolean) => {
      heatSamplesRef.current = [...heatSamplesRef.current, pulledHeat];
      const inGolden = !burned && pulledHeat >= curTray.gMin && pulledHeat <= curTray.gMax;
      if (inGolden) {
        soundEngine.playUiStart();
        goldenHitsRef.current += 1;
        setGoldenHits(goldenHitsRef.current);
      } else {
        soundEngine.playCustomerUnhappy();
        if (burned) burnedRef.current += 1;
      }

      if (trayIdx + 1 >= trays.length) {
        finishStage(getElapsedSec(), false);
      } else {
        setTrayIdx((i) => i + 1);
        heatRef.current = 0;
        setHeatPct(0);
      }
    },
    [curTray.gMax, curTray.gMin, finishStage, getElapsedSec, trayIdx, trays.length],
  );

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let last = performance.now();
    const speed = 44 + trayIdx * 8 + Math.min(20, (difficultyLevel - 1) * 4);
    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = clamp(heatRef.current + speed * dt, 0, 100);
      heatRef.current = next;
      setHeatPct(Math.round(next));
      if (next >= 100) {
        advanceTray(100, true);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disabled, trayIdx, difficultyLevel, advanceTray]);

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableKeyboardTarget(e.target)) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        advanceTray(Math.round(heatRef.current), false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, advanceTray]);

  const inGoldenNow = heatPct >= curTray.gMin && heatPct <= curTray.gMax;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#5a2813]">
          <Zap className="h-3.5 w-3.5 text-[#d97706]" />
          {isEn ? curTray.en : curTray.es} ({goldenHits}/3)
        </span>
        <StageTimerPill timeLeftSec={timeLeftSec} ratio={ratio} />
      </div>

      {/* Horno Express 3D de 3 niveles con fuego volumétrico y 3 charolas vivas */}
      <DuelMinigame3DStage
        minigameId="express_bake_rush"
        progress={(trayIdx + heatPct / 100) / trays.length}
        heatPct={heatPct}
        secondaryValue={trayIdx}
        actionPulse={goldenHits + trayIdx}
        inSweetZone={inGoldenNow}
        label={isEn ? '3D TRIPLE-DECK EXPRESS OVEN' : 'HORNO EXPRESS 3D DE 3 NIVELES'}
      />

      {/* Termómetro express (también táctil directamente) */}
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          advanceTray(Math.round(heatRef.current), false);
        }}
        className="relative h-9 w-full cursor-pointer overflow-hidden rounded-xl border-2 border-[#d99b43] bg-[#f5e1be] touch-none"
      >
        <div
          className="absolute inset-y-0 bg-[#10b981]/40"
          style={{ left: `${curTray.gMin}%`, width: `${curTray.gMax - curTray.gMin}%` }}
        />
        <div
          className="h-full transition-[width] duration-75"
          style={{
            width: `${heatPct}%`,
            backgroundColor: inGoldenNow ? '#10b981' : heatPct > curTray.gMax ? '#ef4444' : '#f59e0b',
          }}
        />
        <span className="font-mono-tabular pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-black text-[#361c10]">
          {heatPct}%
        </span>
      </button>

      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          advanceTray(Math.round(heatRef.current), false);
        }}
        className={`flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-black shadow-sm touch-none active:scale-[0.98] sm:min-h-[46px] ${
          inGoldenNow
            ? 'bg-gradient-to-b from-[#1cc88a] to-[#047857] text-white ring-2 ring-[#10b981]/45'
            : 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#361c10]'
        }`}
      >
        <Flame className="h-4 w-4" />
        <span>{isEn ? 'PULL EXPRESS TRAY!' : '¡SACAR CHAROLA EXPRESS!'}</span>
        <KeyHint label={isEn ? 'Space' : 'Espacio'} />
      </button>
    </div>
  );
};

/* ============================================================================
 * DISPATCHER PRINCIPAL DE LOS 10 MINIJUEGOS (blindaje táctil/teclado multiplataforma)
 * ==========================================================================*/
export const DuelTenMinigameStage: React.FC<DuelMinigameStageProps> = (props) => {
  const renderStage = () => {
    switch (props.meta.id) {
      case 'knead_rhythm':
        return <KneadRhythmStage {...props} />;
      case 'exact_measure':
        return <ExactMeasureStage {...props} />;
      case 'shape_croissant':
        return <ShapeCroissantStage {...props} />;
      case 'oven_temp_bake':
        return <OvenTempBakeStage {...props} />;
      case 'whip_meringue':
        return <WhipMeringueStage {...props} />;
      case 'glaze_pour':
        return <GlazePourStage {...props} />;
      case 'topping_decor':
        return <ToppingDecorStage {...props} />;
      case 'even_slicing':
        return <EvenSlicingStage {...props} />;
      case 'box_packing':
        return <BoxPackingStage {...props} />;
      case 'express_bake_rush':
        return <ExpressBakeRushStage {...props} />;
    }
  };

  return (
    <div
      className="select-none touch-manipulation"
      onContextMenu={(e) => e.preventDefault()}
    >
      {renderStage()}
    </div>
  );
};

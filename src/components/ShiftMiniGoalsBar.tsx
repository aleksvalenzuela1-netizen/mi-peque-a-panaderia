/**
 * @file ShiftMiniGoalsBar.tsx
 * @description Rastreador compacto y opcional de hasta 2 mini-metas del turno actual
 * con recompensa automática inmediata (sin interrumpir el juego) y lectura en vivo
 * del flujo "Caja Rápida / Llevar" vs "Consumo en Local".
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coffee,
  ShoppingBag,
  Sparkles,
  Target,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ShiftMiniGoal } from '../types/bakery';

interface ShiftMiniGoalsBarProps {
  goals: ShiftMiniGoal[];
  expressCount: number;
  dineInCount: number;
  hasSalonTables: boolean;
  hudScale?: number;
}

function getShiftGoalLabel(goal: ShiftMiniGoal, lang: 'es' | 'en'): string {
  switch (goal.kind) {
    case 'sell_pieces':
      return lang === 'en'
        ? `Sell ${goal.target} items this shift`
        : `Vende ${goal.target} piezas en este turno`;
    case 'keep_stocked':
      return lang === 'en'
        ? `Keep display stocked (${goal.target}s)`
        : `Mantén vitrina surtida (${goal.target}s)`;
    case 'serve_express':
      return lang === 'en'
        ? `Serve ${goal.target} quick-pickup bags`
        : `Despacha ${goal.target} bolsas rápidas`;
    case 'serve_dine_in':
      return lang === 'en'
        ? `Serve ${goal.target} salon table guests`
        : `Atiende ${goal.target} clientes en mesa`;
    case 'clean_streak':
    default:
      return lang === 'en'
        ? `Keep shop ≥80% clean (${goal.target}s)`
        : `Limpieza ≥80% por ${goal.target}s`;
  }
}

function formatGoalProgress(goal: ShiftMiniGoal): string {
  const cur = Math.min(goal.target, Math.floor(goal.progress));
  if (goal.kind === 'keep_stocked' || goal.kind === 'clean_streak') {
    return `${cur}/${goal.target}s`;
  }
  return `${cur}/${goal.target}`;
}

export const ShiftMiniGoalsBar: React.FC<ShiftMiniGoalsBarProps> = ({
  goals,
  expressCount,
  dineInCount,
  hasSalonTables,
  hudScale = 1,
}) => {
  const { lang } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);

  if (goals.length === 0) return null;

  const doneCount = goals.filter((g) => g.completed).length;
  const allDone = doneCount >= goals.length;
  const totalActiveGuests = expressCount + dineInCount;

  const containerStyle: React.CSSProperties =
    hudScale !== 1
      ? {
          bottom: 'calc(68px + var(--sab))',
          left: 'max(0.5rem, var(--sal))',
          maxWidth: 'calc(100vw - 1rem - var(--sal) - var(--sar))',
          transform: `scale(${hudScale})`,
          transformOrigin: 'bottom left',
        }
      : {
          bottom: 'calc(68px + var(--sab))',
          left: 'max(0.5rem, var(--sal))',
          maxWidth: 'calc(100vw - 1rem - var(--sal) - var(--sar))',
        };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="pointer-events-auto fixed z-10 w-[186px] rounded-xl border border-[#d6913a]/65 bg-[#2d1409]/92 text-[#fff9ef] shadow-lg sm:w-[214px]"
      style={containerStyle}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
    >
      {/* Cabecera compacta colapsable (opcional) */}
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-1.5 px-2 py-1.5 text-left transition-colors hover:bg-white/5"
        aria-expanded={!collapsed}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${
              allDone ? 'bg-[#10b981]/25 text-[#6ee7b7]' : 'bg-[#f59e0b]/25 text-[#ffd24c]'
            }`}
          >
            {allDone ? (
              <Sparkles className="h-2.5 w-2.5" />
            ) : (
              <Target className="h-2.5 w-2.5" />
            )}
          </span>
          <span className="truncate text-[10px] font-extrabold tracking-wide text-[#ffe4b5]">
            {lang === 'en' ? 'Shift Goals' : 'Metas del turno'}
          </span>
          <span
            className={`font-mono-tabular shrink-0 rounded px-1 py-0.5 text-[9px] font-extrabold leading-none ${
              allDone
                ? 'bg-[#065f46] text-[#a7f3d0]'
                : 'bg-[#4b2310] text-[#fcd34d]'
            }`}
          >
            {doneCount}/{goals.length}
          </span>
        </div>
        {collapsed ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#f3cfa0]" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#f3cfa0]" />
        )}
      </button>

      {/* Lista de hasta 2 objetivos claros con premio automático */}
      {!collapsed && (
        <div className="flex flex-col gap-1.5 border-t border-[#d6913a]/30 px-2 py-1.5">
          {goals.slice(0, 2).map((goal) => {
            const pct = Math.max(
              0,
              Math.min(100, Math.round((goal.progress / Math.max(1, goal.target)) * 100)),
            );
            return (
              <div key={goal.id} className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`min-w-0 flex-1 truncate text-[10px] font-bold leading-tight ${
                      goal.completed ? 'text-[#86efac] line-through opacity-90' : 'text-[#fff6e6]'
                    }`}
                    title={getShiftGoalLabel(goal, lang)}
                  >
                    {getShiftGoalLabel(goal, lang)}
                  </span>
                  {goal.completed ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#065f46]/90 px-1 py-0.5 text-[9px] font-extrabold text-[#a7f3d0]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      +${goal.rewardMoney}
                    </span>
                  ) : (
                    <span className="font-mono-tabular shrink-0 text-[9.5px] font-extrabold text-[#ffd24c]">
                      +${goal.rewardMoney}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#4a2210]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        goal.completed
                          ? 'bg-[#10b981]'
                          : 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular shrink-0 text-[9px] font-bold text-[#e7c79c]">
                    {formatGoalProgress(goal)}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Indicador sutil en vivo: Caja Rápida (Llevar) vs Consumo en Local (Salón) */}
          {(totalActiveGuests > 0 || hasSalonTables) && (
            <div className="mt-0.5 flex items-center justify-between gap-1 border-t border-[#d6913a]/25 pt-1 text-[9.5px] font-bold">
              <span className="inline-flex items-center gap-1 text-[#6ee7b7]">
                <ShoppingBag className="h-2.5 w-2.5 shrink-0" />
                <span>{lang === 'en' ? 'To-Go' : 'Llevar'}:</span>
                <span className="font-mono-tabular font-extrabold">{expressCount}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#fcd34d]">
                <Coffee className="h-2.5 w-2.5 shrink-0" />
                <span>{lang === 'en' ? 'Dine-In' : 'Salón'}:</span>
                <span className="font-mono-tabular font-extrabold">{dineInCount}</span>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

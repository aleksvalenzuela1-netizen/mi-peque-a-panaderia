/**
 * @file RankedMatchmakingCard.tsx
 * @description Tarjeta destacada y barra flotante compacta para Matchmaking Rápido Clasificatorio:
 * - Botón principal "Buscar Partida Clasificatoria" dentro de Liga / Clasificatoria.
 * - Estado de búsqueda en vivo con cronómetro MM:SS ("Buscando rival de tu liga... 00:12"),
 *   ampliación gradual del rango de ELO, jugadores en cola y botón "Cancelar búsqueda".
 */

import React from 'react';
import { Loader2, Radio, Swords, Users, X } from 'lucide-react';
import { getMatchmakingEloWindow } from '../services/matchmakingService';
import { BakeryRankDivision, BakeryRankTier, getShortRankLabel } from '../services/rankedEloService';

export interface MatchmakingUiState {
  status: 'idle' | 'searching' | 'matched';
  elapsedSec: number;
  activeQueueCount: number;
  errorMessage: string | null;
}

export function formatMatchmakingTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface RankedMatchmakingCardProps {
  state: MatchmakingUiState;
  rankTier: BakeryRankTier;
  rankDivision: BakeryRankDivision;
  eloRating: number;
  lang: 'es' | 'en';
  onStartSearch: () => void;
  onCancelSearch: () => void;
}

export const RankedMatchmakingCard: React.FC<RankedMatchmakingCardProps> = ({
  state,
  rankTier,
  rankDivision,
  eloRating,
  lang,
  onStartSearch,
  onCancelSearch,
}) => {
  const isEn = lang === 'en';
  const eloWindow = getMatchmakingEloWindow(state.elapsedSec);
  const rankLabel = getShortRankLabel(rankTier, rankDivision, lang);
  const timerLabel = formatMatchmakingTimer(state.elapsedSec);

  if (state.status === 'searching') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col gap-2 rounded-xl border-2 border-[#f59e0b] bg-gradient-to-r from-[#3f1909] via-[#5a250f] to-[#3f1909] px-3 py-2.5 text-[#fff8ea] shadow-[0_10px_24px_rgba(45,17,6,0.35)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffd54f]/75 bg-[#f59e0b]/25 text-[#ffd54f]">
              <Radio className="h-4 w-4 animate-pulse" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black tracking-wide text-[#fff8ea] sm:text-sm">
                  {isEn ? 'Searching for a rival in your league...' : 'Buscando rival de tu liga...'}
                </span>
                <span className="font-mono-tabular rounded-md border border-[#ffd54f]/55 bg-[#260e05] px-2 py-0.5 text-xs font-black text-[#ffd54f]">
                  {timerLabel}
                </span>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-semibold text-[#f3d4a5]">
                <span>
                  {rankLabel} · {eloRating} ELO
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    eloWindow.isExpanded ? 'font-extrabold text-[#fde68a]' : 'text-[#e6c8a0]'
                  }
                >
                  {isEn ? eloWindow.tierLabelEn : eloWindow.tierLabelEs}
                </span>
                {state.activeQueueCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#6ee7b7]">
                      <Users className="h-3 w-3" />
                      {state.activeQueueCount}{' '}
                      {isEn ? 'in queue' : state.activeQueueCount === 1 ? 'en cola' : 'en cola'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancelSearch}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#fca5a5]/60 bg-[#991b1b]/85 px-3 py-1.5 text-xs font-extrabold text-[#fee2e2] transition-colors hover:bg-[#b91c1c]"
          >
            <X className="h-3.5 w-3.5" />
            <span>{isEn ? 'Cancel Search' : 'Cancelar búsqueda'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (state.status === 'matched') {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#34d399] bg-gradient-to-r from-[#064e3b] to-[#065f46] px-3.5 py-2.5 text-[#ecfdf5] shadow-sm">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#6ee7b7]" />
          <span className="text-xs font-black sm:text-sm">
            {isEn
              ? 'Rival found! Opening Competitive Duel Lobby...'
              : '¡Rival encontrado! Abriendo Sala Competitiva...'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#d99b43]/85 bg-gradient-to-r from-[#4b1e0c] via-[#662b12] to-[#4b1e0c] px-3 py-2.5 text-[#fff8ea] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black text-[#ffd54f] sm:text-[13px]">
            {isEn ? 'Quick Ranked Matchmaking' : 'Matchmaking Rápido Clasificatorio'}
          </p>
          <p className="mt-0.5 text-[10.5px] font-semibold leading-snug text-[#f3d4a5]">
            {isEn
              ? `Auto-match by ${rankLabel} / ELO · 10 Minigames · +12 LP on win`
              : `Rival automático por ${rankLabel} / ELO · 10 Minijuegos · +12 LP al ganar`}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartSearch}
          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffe066] via-[#f59e0b] to-[#d97706] px-3.5 py-1.5 text-xs font-black text-[#2a1106] shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition-all hover:brightness-105 active:scale-[0.98]"
        >
          <Swords className="h-4 w-4 shrink-0" />
          <span>
            {isEn ? 'Find Ranked Match' : 'Buscar Partida Clasificatoria'}
          </span>
        </button>
      </div>

      {state.errorMessage && (
        <p className="text-[11px] font-bold text-[#fde68a]">{state.errorMessage}</p>
      )}
    </div>
  );
};

interface FloatingMatchmakingBarProps {
  state: MatchmakingUiState;
  lang: 'es' | 'en';
  onOpenLeague: () => void;
  onCancelSearch: () => void;
}

export const FloatingMatchmakingBar: React.FC<FloatingMatchmakingBarProps> = ({
  state,
  lang,
  onOpenLeague,
  onCancelSearch,
}) => {
  if (state.status !== 'searching') return null;
  const isEn = lang === 'en';
  const eloWindow = getMatchmakingEloWindow(state.elapsedSec);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed top-16 left-1/2 z-40 flex w-[calc(100vw-1.5rem)] max-w-[430px] -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border-2 border-[#f2b857] bg-gradient-to-r from-[#3c180a]/96 via-[#53220f]/96 to-[#3c180a]/96 px-3 py-2 text-[#fff8ea] shadow-[0_14px_34px_rgba(0,0,0,0.52)] backdrop-blur-xs"
    >
      <button
        type="button"
        onClick={onOpenLeague}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#ffd54f]/70 bg-[#f59e0b]/25 text-[#ffd54f]">
          <Radio className="h-4 w-4 animate-pulse" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-extrabold text-[#fff8ea]">
              {isEn ? 'Searching ranked rival...' : 'Buscando rival de tu liga...'}
            </span>
            <span className="font-mono-tabular shrink-0 rounded bg-[#240d04] px-1.5 py-0.5 text-[11px] font-black text-[#ffd54f]">
              {formatMatchmakingTimer(state.elapsedSec)}
            </span>
          </div>
          <span className="block truncate text-[10px] font-semibold text-[#f3d4a5]">
            {isEn ? eloWindow.tierLabelEn : eloWindow.tierLabelEs}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={onCancelSearch}
        className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#fca5a5]/55 bg-[#991b1b]/85 px-2.5 py-1 text-[11px] font-extrabold text-[#fee2e2] transition-colors hover:bg-[#b91c1c]"
      >
        <X className="h-3 w-3" />
        <span>{isEn ? 'Cancel' : 'Cancelar'}</span>
      </button>
    </div>
  );
};

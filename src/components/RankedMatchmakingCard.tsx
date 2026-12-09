/**
 * @file RankedMatchmakingCard.tsx
 * @description Tarjeta destacada y barra flotante compacta para Matchmaking Rápido Clasificatorio:
 * - Botón principal "Buscar Partida Clasificatoria" dentro de Liga / Clasificatoria.
 * - Estado de búsqueda en vivo con cronómetro MM:SS ("Buscando rival de tu liga... 00:12"),
 *   ampliación gradual del rango de ELO, jugadores en cola y botón "Cancelar búsqueda".
 */

import React from 'react';
import { Check, Copy, Loader2, Radio, Sparkles, Swords, Users, X, Zap } from 'lucide-react';
import { FAST_RIVAL_PROMPT_SEC, getMatchmakingEloWindow } from '../services/matchmakingService';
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
  onPlayGhostChef?: () => void;
  ownFullTag?: string;
  ownTagCode?: string;
  copiedOwnTag?: boolean;
  onCopyOwnTag?: () => void;
}

export const RankedMatchmakingCard: React.FC<RankedMatchmakingCardProps> = ({
  state,
  rankTier,
  rankDivision,
  eloRating,
  lang,
  onStartSearch,
  onCancelSearch,
  onPlayGhostChef,
  ownFullTag,
  ownTagCode,
  copiedOwnTag,
  onCopyOwnTag,
}) => {
  const isEn = lang === 'en';
  const eloWindow = getMatchmakingEloWindow(state.elapsedSec);
  const rankLabel = getShortRankLabel(rankTier, rankDivision, lang);
  const timerLabel = formatMatchmakingTimer(state.elapsedSec);
  const isFastPromptActive = state.elapsedSec >= FAST_RIVAL_PROMPT_SEC;
  const remainingFastSec = Math.max(0, FAST_RIVAL_PROMPT_SEC - state.elapsedSec);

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
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isFastPromptActive
                      ? 'border border-[#34d399]/70 bg-[#065f46] text-[#a7f3d0]'
                      : 'border border-[#f59e0b]/45 bg-[#2a1006]/80 text-[#fde68a]'
                  }`}
                >
                  {isFastPromptActive
                    ? isEn
                      ? '8s reached · Fast Rival ready!'
                      : '¡8s cumplidos · Rival rápido listo!'
                    : isEn
                      ? `Fast suggestion in ${remainingFastSec}s`
                      : `Rival rápido en ${remainingFastSec}s`}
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

          {onCopyOwnTag && (ownTagCode || ownFullTag) && (
            <button
              type="button"
              onClick={onCopyOwnTag}
              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#f59e0b]/55 bg-[#2b1005]/90 px-2.5 py-1 text-[11px] font-extrabold text-[#fde68a] transition-colors hover:bg-[#3b1708]"
              title={
                isEn
                  ? `Copy your tag (${ownFullTag || `#${ownTagCode}`}) to invite a friend`
                  : `Copiar tu tag (${ownFullTag || `#${ownTagCode}`}) para invitar a un amigo`
              }
            >
              {copiedOwnTag ? (
                <Check className="h-3.5 w-3.5 text-[#34d399]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#ffd54f]" />
              )}
              <span>
                {copiedOwnTag
                  ? isEn
                    ? 'Copied ✓'
                    : 'Copiado ✓'
                  : `${isEn ? 'Copy' : 'Copiar'} #${ownTagCode || '0000'}`}
              </span>
            </button>
          )}
        </div>

        {/* Fila de acciones rápidas: Jugar contra Chef Fantasma (Rápido) + Cancelar búsqueda */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f59e0b]/30 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {onPlayGhostChef && (
              <button
                type="button"
                onClick={onPlayGhostChef}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-all active:scale-[0.98] ${
                  isFastPromptActive
                    ? 'animate-pulse border-2 border-[#fef08a] bg-gradient-to-b from-[#ffe066] via-[#f59e0b] to-[#d97706] text-[#2a1106] shadow-[0_0_16px_rgba(251,191,36,0.55)] hover:brightness-105'
                    : 'border border-[#ffd54f]/75 bg-gradient-to-b from-[#ffd95a] via-[#f59e0b] to-[#d97706] text-[#2a1106] shadow-xs hover:brightness-105'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isEn
                    ? 'Play vs Ghost Chef (Fast)'
                    : 'Jugar contra Chef Fantasma (Rápido)'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onCancelSearch}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#fca5a5]/60 bg-[#991b1b]/85 px-3 py-1.5 text-xs font-extrabold text-[#fee2e2] transition-colors hover:bg-[#b91c1c]"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isEn ? 'Cancel Search' : 'Cancelar búsqueda'}</span>
            </button>
          </div>

          <span className="text-[10.5px] font-semibold text-[#fde68a]">
            {isFastPromptActive
              ? isEn
                ? 'Start the 10-minigame ranked duel immediately (+12 LP on win)'
                : 'Inicia ya el duelo de 10 minijuegos sin esperar otro jugador (+12 LP)'
              : isEn
                ? 'No rival online? Start the 10-minigame duel anytime'
                : '¿No hay otro jugador conectado? Inicia los 10 minijuegos al instante'}
          </span>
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
              ? `Auto-match by ${rankLabel} / ELO (8s fast option) · 10 Minigames · +12 LP`
              : `Rival automático por ${rankLabel} / ELO (opción rápida 8s) · 10 Minijuegos · +12 LP`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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

          {onPlayGhostChef && (
            <button
              type="button"
              onClick={onPlayGhostChef}
              className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#ffd54f]/70 bg-[#2b1005]/85 px-3 py-1.5 text-xs font-extrabold text-[#ffd54f] transition-colors hover:bg-[#3d1707]"
              title={
                isEn
                  ? 'Start 10-minigame ranked duel vs Ghost Chef right now'
                  : 'Iniciar duelo de 10 minijuegos contra Chef Fantasma al instante'
              }
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffd54f]" />
              <span>
                {isEn
                  ? 'Play vs Ghost Chef (Fast)'
                  : 'Jugar contra Chef Fantasma (Rápido)'}
              </span>
            </button>
          )}
        </div>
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
  onPlayGhostChef?: () => void;
}

export const FloatingMatchmakingBar: React.FC<FloatingMatchmakingBarProps> = ({
  state,
  lang,
  onOpenLeague,
  onCancelSearch,
  onPlayGhostChef,
}) => {
  if (state.status !== 'searching') return null;
  const isEn = lang === 'en';
  const eloWindow = getMatchmakingEloWindow(state.elapsedSec);
  const isFastPromptActive = state.elapsedSec >= FAST_RIVAL_PROMPT_SEC;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed top-16 left-1/2 z-40 flex w-[calc(100vw-1.5rem)] max-w-[490px] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#f2b857] bg-gradient-to-r from-[#3c180a]/96 via-[#53220f]/96 to-[#3c180a]/96 px-3 py-2 text-[#fff8ea] shadow-[0_14px_34px_rgba(0,0,0,0.52)] backdrop-blur-xs"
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

      <div className="flex shrink-0 items-center gap-1.5">
        {onPlayGhostChef && (
          <button
            type="button"
            onClick={onPlayGhostChef}
            className={`inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black text-[#2a1106] transition-all ${
              isFastPromptActive
                ? 'animate-pulse border border-[#fef08a] bg-gradient-to-b from-[#ffe066] to-[#f59e0b]'
                : 'bg-gradient-to-b from-[#ffd95a] to-[#e98c15]'
            }`}
          >
            <Zap className="h-3 w-3 shrink-0" />
            <span>{isEn ? 'Ghost Chef (Fast)' : 'Chef Fantasma (Rápido)'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCancelSearch}
          className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#fca5a5]/55 bg-[#991b1b]/85 px-2.5 py-1 text-[11px] font-extrabold text-[#fee2e2] transition-colors hover:bg-[#b91c1c]"
        >
          <X className="h-3 w-3" />
          <span>{isEn ? 'Cancel' : 'Cancelar'}</span>
        </button>
      </div>
    </div>
  );
};

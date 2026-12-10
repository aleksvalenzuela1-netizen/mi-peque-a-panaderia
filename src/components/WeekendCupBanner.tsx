/**
 * @file WeekendCupBanner.tsx
 * @description Banner compacto del Evento Especial de Fin de Semana ("Copa del Horno Dorado")
 * dentro de Liga / Clasificatoria: contador regresivo en vivo, barra de progreso de Puntos de Copa
 * y 3 hitos con cajas de monedas ($), planos de paredes/muebles premium y marco exclusivo.
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Flame,
  Gift,
  Hammer,
  Loader2,
  Lock,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { BakeryAvatarPreset } from '../services/playerProfileService';
import { BakeryAvatarFrameId } from '../services/seasonRewardsService';
import {
  evaluateWeekendCupMilestones,
  getActiveWeekendCupWindow,
  MAX_WEEKEND_CUP_POINTS,
  WeekendCupEventProgress,
  WeekendCupMilestoneId,
} from '../services/weekendCupEventService';
import { BakeryAvatar } from './BakeryAvatar';

interface WeekendCupBannerProps {
  progress: WeekendCupEventProgress;
  bakeryName: string;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedFrame: BakeryAvatarFrameId;
  lang: 'es' | 'en';
  onClaimMilestone: (milestoneId: WeekendCupMilestoneId) => Promise<void>;
  onEquipFrame?: (frameId: BakeryAvatarFrameId) => Promise<void>;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export const WeekendCupBanner: React.FC<WeekendCupBannerProps> = ({
  progress,
  bakeryName,
  avatarUrl,
  avatarPreset,
  equippedFrame,
  lang,
  onClaimMilestone,
  onEquipFrame,
}) => {
  const isEn = lang === 'en';
  const [expanded, setExpanded] = useState(true);
  const [claimingId, setClaimingId] = useState<WeekendCupMilestoneId | null>(null);
  const [equippingFrame, setEquippingFrame] = useState(false);
  const [timeWindow, setTimeWindow] = useState(() => getActiveWeekendCupWindow());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeWindow(getActiveWeekendCupWindow());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const milestones = evaluateWeekendCupMilestones(progress);
  const claimableCount = milestones.filter((m) => m.canClaim).length;
  const pct = Math.min(
    100,
    Math.round((progress.cupPoints / Math.max(1, MAX_WEEKEND_CUP_POINTS)) * 100),
  );
  const countdownText =
    timeWindow.days > 0
      ? `${timeWindow.days}d ${pad2(timeWindow.hours)}:${pad2(timeWindow.minutes)}:${pad2(timeWindow.seconds)}`
      : `${pad2(timeWindow.hours)}:${pad2(timeWindow.minutes)}:${pad2(timeWindow.seconds)}`;

  const handleClaim = async (milestoneId: WeekendCupMilestoneId) => {
    if (claimingId) return;
    soundEngine.playLevelUp();
    setClaimingId(milestoneId);
    try {
      await onClaimMilestone(milestoneId);
    } finally {
      setClaimingId(null);
    }
  };

  const handleEquipCupFrame = async () => {
    if (!onEquipFrame || equippingFrame || equippedFrame === 'event_copa_horno_dorado') return;
    soundEngine.playUiStart();
    setEquippingFrame(true);
    try {
      await onEquipFrame('event_copa_horno_dorado');
    } finally {
      setEquippingFrame(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#f59e0b]/85 bg-gradient-to-r from-[#451a03] via-[#6b2809] to-[#451a03] text-[#fff8ea] shadow-xs">
      {/* Cabecera compacta + contador regresivo */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playUiTap();
          setExpanded((v) => !v);
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-white/5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#fde047]/80 bg-gradient-to-b from-[#f59e0b]/45 to-[#b45309]/45 text-[#fde047]">
            <Trophy className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="font-display truncate text-xs font-bold text-[#fffbeb] sm:text-sm">
                {isEn ? 'Golden Hearth Cup' : 'Copa del Horno Dorado'}
              </span>
              <span aria-hidden="true" className="text-[#fbbf24]/70">
                ·
              </span>
              <span className="font-mono-tabular inline-flex items-center gap-1 text-[10.5px] font-bold text-[#fde68a]">
                <Clock className="h-3 w-3 shrink-0 text-[#fbbf24]" />
                {countdownText}
              </span>
            </div>
            <div className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[#f3d4ab]">
              <span className="font-extrabold text-[#fde047]">
                {progress.cupPoints}/{MAX_WEEKEND_CUP_POINTS}{' '}
                {isEn ? 'Cup Pts' : 'Pts Copa'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {progress.duelsPlayed} {isEn ? 'duels' : 'duelos'} ({progress.duelsWon}{' '}
                {isEn ? 'W' : 'V'})
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden text-[#fcd34d] sm:inline">
                {isEn ? '+25 pts win / +15 play' : '+25 pts victoria / +15 jugar'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {claimableCount > 0 && (
            <span className="font-mono-tabular inline-flex items-center gap-1 rounded-lg bg-[#10b981] px-2 py-0.5 text-[10.5px] font-black text-white shadow-2xs">
              <Gift className="h-3 w-3" />
              {claimableCount}
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#fde047]">
            <span className="hidden sm:inline">
              {expanded
                ? isEn
                  ? 'Hide'
                  : 'Ocultar'
                : isEn
                  ? 'Milestones'
                  : 'Hitos'}
            </span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </div>
      </button>

      {/* Barra de progreso de Puntos de Copa siempre visible */}
      <div className="px-3 pb-2">
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#240d04]/85 ring-1 ring-[#fbbf24]/25">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fef08a] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Desglose compacto de los 3 Hitos del Evento (3, 7 y 12 duelos / Puntos de Copa) */}
      {expanded && (
        <div className="border-t border-[#fbbf24]/25 bg-[#290f05]/90 p-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {milestones.map((m) => {
              const isClaiming = claimingId === m.id;
              const hasFrameReward = Boolean(m.unlockFrameId);
              const isFrameEquipped = equippedFrame === 'event_copa_horno_dorado';

              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-xl border p-2 ${
                    m.canClaim
                      ? 'border-[#34d399]/80 bg-[#064e3b]/40'
                      : m.claimed
                        ? 'border-[#fbbf24]/45 bg-[#3d1809]/75'
                        : 'border-[#fbbf24]/20 bg-[#1e0b04]/75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-black text-[#fffbeb]">
                        {isEn ? m.titleEn : m.titleEs}
                      </span>
                      <span className="font-mono-tabular text-[9.5px] font-bold text-[#fcd34d]">
                        {m.requiredCupPoints} pts
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2">
                      {hasFrameReward ? (
                        <BakeryAvatar
                          bakeryName={bakeryName}
                          avatarUrl={avatarUrl}
                          avatarPreset={avatarPreset}
                          frameId="event_copa_horno_dorado"
                          size="xs"
                          darkRing
                        />
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#fbbf24]/40 bg-[#f59e0b]/20 text-[#fde047]">
                          {m.order === 1 ? (
                            <Coins className="h-3.5 w-3.5" />
                          ) : (
                            <Hammer className="h-3.5 w-3.5" />
                          )}
                        </span>
                      )}
                      <p className="text-[10px] leading-snug font-semibold text-[#f3d4ab]">
                        {isEn ? m.rewardSummaryEn : m.rewardSummaryEs}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 pt-1">
                    {m.canClaim ? (
                      <button
                        type="button"
                        disabled={Boolean(claimingId)}
                        onClick={() => void handleClaim(m.id)}
                        className="flex min-h-[32px] w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-gradient-to-b from-[#34d399] to-[#059669] px-2.5 py-1 text-[11px] font-black text-white shadow-2xs transition hover:brightness-105 disabled:opacity-60"
                      >
                        {isClaiming ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Gift className="h-3.5 w-3.5" />
                        )}
                        <span>{isEn ? 'Claim Reward' : 'Reclamar'}</span>
                      </button>
                    ) : m.claimed ? (
                      hasFrameReward && onEquipFrame ? (
                        <button
                          type="button"
                          disabled={isFrameEquipped || equippingFrame}
                          onClick={() => void handleEquipCupFrame()}
                          className={`flex min-h-[32px] w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition ${
                            isFrameEquipped
                              ? 'border border-[#34d399]/60 bg-[#059669]/25 text-[#6ee7b7]'
                              : 'cursor-pointer border border-[#fbbf24]/60 bg-[#f59e0b]/25 text-[#fde68a] hover:bg-[#f59e0b]/35'
                          }`}
                        >
                          {equippingFrame ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                          <span>
                            {isFrameEquipped
                              ? isEn
                                ? 'Frame Equipped'
                                : 'Marco equipado'
                              : isEn
                                ? 'Equip Cup Frame'
                                : 'Usar marco Copa'}
                          </span>
                        </button>
                      ) : (
                        <span className="flex min-h-[30px] items-center justify-center gap-1 text-[10.5px] font-extrabold text-[#6ee7b7]">
                          <Check className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Claimed' : 'Reclamado'}</span>
                        </span>
                      )
                    ) : (
                      <div className="flex min-h-[30px] items-center justify-center gap-1 rounded-lg border border-[#fbbf24]/20 bg-black/20 px-2 text-[10px] font-bold text-[#d8b892]">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span className="font-mono-tabular">
                          {Math.min(progress.duelsPlayed, m.requiredDuels)}/{m.requiredDuels}{' '}
                          {isEn ? 'duels' : 'duelos'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#e6c8a0]">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 shrink-0 text-[#fbbf24]" />
              <span>
                {isEn
                  ? 'Blueprints go straight to your Bakery Warehouse ready to build.'
                  : 'Los planos se guardan directo en tu Almacén listos para construir.'}
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * @file SessionMissionsPanel.tsx
 * @description Panel compacto y ligero de 3 misiones cortas por sesión con progreso claro,
 * reclamo directo de recompensa, opción voluntaria ×2 con anuncio recompensado y
 * renovación automática al reclamar. Sin backdrop-filter ni animaciones pesadas para
 * mantener FPS estables en celulares Android de bajos recursos.
 */

import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Play,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getAchievementText } from '../i18n/translations';
import { AchievementItem, SessionMissionItem } from '../types/bakery';
import { runWithTapGuard } from '../utils/tapGuard';

interface SessionMissionsPanelProps {
  missions: SessionMissionItem[];
  achievements: AchievementItem[];
  adBusy: boolean;
  onClaim: (missionId: string, doubleWithAd: boolean) => void;
  onClaimAchievement: (achievementId: string) => void;
}

function comboTargetLabel(targetStreak: number): string {
  if (targetStreak >= 7) return '×3';
  if (targetStreak >= 4) return '×2';
  return '×1.5';
}

const ACH_PER_PAGE = 3;

export const SessionMissionsPanel: React.FC<SessionMissionsPanelProps> = ({
  missions,
  achievements,
  adBusy,
  onClaim,
  onClaimAchievement,
}) => {
  const { lang, text } = useLanguage();
  const t = text.sessionMissions;
  const c = text.common;

  const [expanded, setExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'goals' | 'achievements'>('goals');
  const [achPage, setAchPage] = useState<number>(0);

  if (!missions || missions.length === 0) return null;

  const readyGoalsCount = missions.filter((m) => m.completed).length;
  const readyAchCount = achievements.filter((a) => !a.claimed && a.progress >= a.target).length;
  const readyCount = readyGoalsCount + readyAchCount;

  const totalAchPages = Math.max(1, Math.ceil(achievements.length / ACH_PER_PAGE));
  const safeAchPage = Math.min(achPage, totalAchPages - 1);
  const visibleAchievements = achievements.slice(
    safeAchPage * ACH_PER_PAGE,
    safeAchPage * ACH_PER_PAGE + ACH_PER_PAGE,
  );

  const formatTitle = (m: SessionMissionItem): string => {
    if (m.kind === 'reach_combo') {
      return t.reach_combo.replace('{mult}', comboTargetLabel(m.target));
    }
    return t[m.kind].replace('{target}', String(m.target));
  };

  const formatReward = (m: SessionMissionItem): string => {
    const coins = `+$${m.rewardMoney}`;
    if (m.rewardBoostSeconds && m.rewardBoostSeconds > 0) {
      const boostLabel = m.rewardKind === 'turbo_oven' ? t.turboShort : t.revShort;
      return `${coins} · ${boostLabel} ${m.rewardBoostSeconds}s`;
    }
    return coins;
  };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <aside
      aria-label={t.title}
      style={{
        top: 'calc(60px + var(--sat))',
        right: 'max(4px, var(--sar))',
      }}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
      className="pointer-events-none fixed z-[5] flex flex-col items-end"
    >
      {/* Cabecera compacta y discreta */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        title={`${t.title} / ${t.achievementsTab}`}
        aria-label={`${t.title} (${readyCount > 0 ? `${readyCount} ${t.readyTag}` : `0/${missions.length}`})`}
        className={`pointer-events-auto flex min-h-[20px] cursor-pointer items-center gap-1 rounded-md border px-1.5 py-[1px] text-[9px] font-bold shadow-2xs transition-colors whitespace-nowrap ${
          readyCount > 0
            ? 'border-[#16be7e] bg-[#ecfdf5]/95 text-[#065f46] hover:bg-[#d1fae5]'
            : 'border-[#eca646]/50 bg-[#fffcf5]/88 text-[#5c3018] hover:bg-[#fff4de]'
        }`}
      >
        <Target
          className={`h-2.5 w-2.5 shrink-0 ${
            readyCount > 0 ? 'text-[#059669]' : 'text-[#d97706]'
          }`}
        />
        <span className="hidden sm:inline">{t.title}</span>
        {readyCount > 0 ? (
          <span className="font-mono-tabular rounded bg-[#059669] px-1 text-[8.5px] font-extrabold text-white">
            {readyCount}
          </span>
        ) : (
          <span className="font-mono-tabular text-[8.5px] font-bold text-[#8a522c]">
            0/{missions.length}
          </span>
        )}
        {expanded ? (
          <ChevronUp className="h-2.5 w-2.5 shrink-0 opacity-70" />
        ) : (
          <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-70" />
        )}
      </button>

      {/* Ventana compacta con pestañas Objetivos | Logros (cero scroll vertical) */}
      {expanded && (
        <div className="pointer-events-auto mt-1 w-[198px] space-y-1 rounded-xl border border-[#eca646]/70 bg-[#fffcf5]/96 p-1.5 text-[#361c10] shadow-[0_6px_16px_rgba(52,24,10,0.18)] sm:w-[218px]">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#f6e5c8] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                activeTab === 'goals'
                  ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-2xs'
                  : 'text-[#6b4228] hover:bg-[#fff8ea]'
              }`}
            >
              <Target className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{t.title}</span>
              {readyGoalsCount > 0 && (
                <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[8.5px] font-extrabold text-[#471e07]">
                  {readyGoalsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('achievements')}
              className={`flex cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                activeTab === 'achievements'
                  ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-2xs'
                  : 'text-[#6b4228] hover:bg-[#fff8ea]'
              }`}
            >
              <Trophy className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{t.achievementsTab}</span>
              {readyAchCount > 0 && (
                <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[8.5px] font-extrabold text-[#471e07]">
                  {readyAchCount}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'goals' ? (
            <div className="space-y-1">
              {missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                const isBoost = Boolean(m.rewardBoostSeconds && m.rewardBoostSeconds > 0);
                return (
                  <div
                    key={m.id}
                    className={`rounded-lg border px-1.5 py-1 ${
                      m.completed
                        ? 'border-[#16be7e]/75 bg-[#ecfdf5]'
                        : 'border-[#e8c693]/65 bg-[#fff8ea]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-[10px] font-bold leading-tight text-[#3a1d10]">
                        {formatTitle(m)}
                      </span>
                      <span
                        className={`font-mono-tabular shrink-0 text-[9.5px] font-extrabold ${
                          m.completed ? 'text-[#047857]' : 'text-[#8a522c]'
                        }`}
                      >
                        {m.progress}/{m.target}
                      </span>
                    </div>

                    {!m.completed ? (
                      <div className="mt-1 flex items-center gap-1">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#edd7b4]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#16be7e] transition-[width] duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular inline-flex shrink-0 items-center gap-0.5 text-[9px] font-bold text-[#9a4d12]">
                          {isBoost && <Zap className="h-2 w-2 text-[#d97706]" />}
                          {formatReward(m)}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-1 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            runWithTapGuard(`claim_mission_${m.id}`, () => onClaim(m.id, false), 450)
                          }
                          className="flex min-h-[24px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65] whitespace-nowrap"
                        >
                          <Check className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">
                            {t.claimBtn} {formatReward(m)}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={adBusy}
                          onClick={() =>
                            runWithTapGuard(`claim_mission_ad_${m.id}`, () => onClaim(m.id, true), 550)
                          }
                          title={t.doubleAdTitle}
                          aria-label={t.doubleAdTitle}
                          className="flex min-h-[24px] shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-md border border-[#d97706]/60 bg-gradient-to-b from-[#ffe26a] to-[#f59e0b] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#451d08] shadow-2xs transition-colors hover:from-[#ffea8a] hover:to-[#fbbf24] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                        >
                          <Play className="h-2 w-2 shrink-0 fill-current" />
                          <span>{t.doubleAdBtn}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1.5">
              {visibleAchievements.map((ach) => {
                const aText = getAchievementText(ach, lang);
                const pct = Math.min(
                  100,
                  Math.round((ach.progress / Math.max(1, ach.target)) * 100),
                );
                const readyToClaim = !ach.claimed && ach.progress >= ach.target;
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border px-2 py-1.5 ${
                      ach.claimed
                        ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
                        : readyToClaim
                          ? 'border-[#f59e0b] bg-[#fff8dc]'
                          : 'border-[#e8c693]/65 bg-[#fff8ea]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-[11px] font-bold text-[#3a1d10]">
                        {aText.title}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-[10px] font-extrabold text-[#6b4228]">
                        {ach.progress}/{ach.target}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-[#784625]">{aText.description}</p>
                    {!readyToClaim && !ach.claimed ? (
                      <div className="mt-1 flex items-center gap-1.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#edd7b4]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#f59e0b] transition-[width] duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular shrink-0 text-[10px] font-extrabold text-[#047857]">
                          +${ach.rewardMoney}
                        </span>
                      </div>
                    ) : ach.claimed ? (
                      <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#047857]">
                        <span>+${ach.rewardMoney}</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Check className="h-3 w-3" />
                          {c.completed}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          runWithTapGuard(
                            `claim_ach_${ach.id}`,
                            () => onClaimAchievement(ach.id),
                            450,
                          )
                        }
                        className="mt-1 flex min-h-[26px] w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                      >
                        <Check className="h-3 w-3 shrink-0" />
                        <span>
                          {t.claimBtn} +${ach.rewardMoney}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}

              {totalAchPages > 1 && (
                <div className="flex items-center justify-between pt-0.5 text-[10px] font-bold text-[#6b4228]">
                  <button
                    type="button"
                    disabled={safeAchPage <= 0}
                    onClick={() => setAchPage((p) => Math.max(0, p - 1))}
                    className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fffcf5] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Prev"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <span className="font-mono-tabular">
                    {safeAchPage + 1}/{totalAchPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeAchPage >= totalAchPages - 1}
                    onClick={() => setAchPage((p) => Math.min(totalAchPages - 1, p + 1))}
                    className="flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#dfb580] bg-[#fffcf5] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};

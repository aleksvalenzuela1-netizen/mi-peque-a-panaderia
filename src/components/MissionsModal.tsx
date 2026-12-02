/**
 * @file MissionsModal.tsx
 * @description Panel modal de Misiones Diarias y de Historia para reclamar dinero, XP y Billetes Dorados.
 * Sin backdrop-filter para conservar la fluidez del viewport 3D.
 */

import React, { useState } from 'react';
import { Award, Check, ClipboardList, Calendar, Compass, Trophy, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getAchievementText, getMissionText } from '../i18n/translations';
import { AchievementItem, BakerySnapshot, MissionItem } from '../types/bakery';

interface MissionsModalProps {
  snapshot: BakerySnapshot;
  onClose: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimAchievement: (achievementId: string) => void;
}

type MissionsTab = 'daily' | 'side' | 'story' | 'achievements';

export const MissionsModal: React.FC<MissionsModalProps> = ({
  snapshot,
  onClose,
  onClaimMission,
  onClaimAchievement,
}) => {
  const { lang, text } = useLanguage();
  const t = text.missions;
  const c = text.common;
  const [filter, setFilter] = useState<MissionsTab>('daily');

  const dailyMissions = snapshot.missions.filter((m) => m.type === 'daily');
  const sideMissions = snapshot.missions.filter((m) => m.type === 'side');
  const storyMissions = snapshot.missions.filter((m) => m.type === 'story');
  const visibleMissions =
    filter === 'daily'
      ? dailyMissions
      : filter === 'side'
        ? sideMissions
        : storyMissions;

  const dailyClaimable = dailyMissions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;
  const sideClaimable = sideMissions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;
  const storyClaimable = storyMissions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;

  const renderMissionCard = (m: MissionItem) => {
    const mText = getMissionText(m, lang);
    const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
    const readyToClaim = !m.claimed && m.progress >= m.target;

    return (
      <div
        key={m.id}
        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
          m.claimed
            ? 'border-[#16be7e]/40 bg-[#ecfdf5]'
            : readyToClaim
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[#361c10]">{mText.title}</h4>
            <span className="font-mono-tabular text-xs font-bold text-[#6b4228]">
              {m.progress}/{m.target}
            </span>
          </div>

          <p className="mt-0.5 text-xs text-[#6b4228]">{mText.description}</p>

          {/* Barra de progreso */}
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                m.claimed
                  ? 'bg-gradient-to-r from-[#16be7e] to-[#047857]'
                  : readyToClaim
                    ? 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]'
                    : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Recompensas en texto limpio */}
          <div className="font-mono-tabular mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#6b4228]">
            <span>{t.rewardLabel}</span>
            {m.rewardMoney > 0 && <span className="text-[#047857]">+€{m.rewardMoney}</span>}
            {m.rewardXp > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#7c3aed]">+{m.rewardXp} XP</span>
              </>
            )}
            {m.rewardTickets > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#b45309]">
                  +{m.rewardTickets} {m.rewardTickets > 1 ? c.ticketPlural : c.ticketSingular}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {m.claimed ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#16be7e]/35 bg-[#d1fae5] px-3 py-2 text-xs font-bold text-[#047857]">
              <Check className="h-3.5 w-3.5" />
              {c.claimed}
            </span>
          ) : (
            <button
              type="button"
              disabled={!readyToClaim}
              onClick={() => onClaimMission(m.id)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                readyToClaim
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
              }`}
            >
              {readyToClaim ? c.claim : c.inProgress}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderAchievementCard = (a: AchievementItem) => {
    const aText = getAchievementText(a, lang);
    const pct = Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100));
    const readyToClaim = !a.claimed && a.progress >= a.target;

    return (
      <div
        key={a.id}
        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
          a.claimed
            ? 'border-[#16be7e]/40 bg-[#ecfdf5]'
            : readyToClaim
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[#361c10]">{aText.title}</h4>
            <span className="font-mono-tabular text-xs font-bold text-[#6b4228]">
              {a.progress}/{a.target}
            </span>
          </div>

          <p className="mt-0.5 text-xs text-[#6b4228]">{aText.description}</p>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                a.claimed
                  ? 'bg-gradient-to-r from-[#16be7e] to-[#047857]'
                  : readyToClaim
                    ? 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]'
                    : 'bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#fbbf24]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="font-mono-tabular mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#6b4228]">
            <span>{t.rewardLabel}</span>
            {a.rewardMoney > 0 && <span className="text-[#047857]">+€{a.rewardMoney}</span>}
            {a.rewardXp > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#7c3aed]">+{a.rewardXp} XP</span>
              </>
            )}
            {a.rewardTickets > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#b45309]">
                  +{a.rewardTickets} {a.rewardTickets > 1 ? c.ticketPlural : c.ticketSingular}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {a.claimed ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#16be7e]/35 bg-[#d1fae5] px-3 py-2 text-xs font-bold text-[#047857]">
              <Check className="h-3.5 w-3.5" />
              {c.completed}
            </span>
          ) : (
            <button
              type="button"
              disabled={!readyToClaim}
              onClick={() => onClaimAchievement(a.id)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                readyToClaim
                  ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]'
                  : 'cursor-not-allowed bg-[#ede0ce] text-[#9b7d66]'
              }`}
            >
              {readyToClaim ? c.claim : c.inProgress}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3.5 text-[#fff9ef]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 shrink-0 text-[#ffd54f]" />
              <h2 className="font-display truncate text-xl font-bold text-[#fff9ef]">
                {t.title}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#f6d9b3]">{t.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-3 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-4 w-4" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Selector de pestañas Diarias / Historia / Logros */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#e5c290] bg-[#fff7e7] px-5 py-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-[#e3be8a] bg-[#f8e7c9] p-1">
            <button
              type="button"
              onClick={() => setFilter('daily')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === 'daily'
                  ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                  : 'text-[#6b4228] hover:text-[#361c10]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {t.dailyTab} ({c.day} {snapshot.economy.dayNumber})
              </span>
              {dailyClaimable > 0 && (
                <span className="font-mono-tabular ml-1 rounded bg-[#ffd54f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#471e07]">
                  {dailyClaimable}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setFilter('side')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === 'side'
                  ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#3b1806] shadow-xs'
                  : 'text-[#6b4228] hover:text-[#361c10]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{t.sideTab}</span>
              {sideClaimable > 0 && (
                <span className="font-mono-tabular ml-1 rounded bg-[#ffd54f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#471e07]">
                  {sideClaimable}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setFilter('story')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === 'story'
                  ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                  : 'text-[#6b4228] hover:text-[#361c10]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>{t.storyTab}</span>
              {storyClaimable > 0 && (
                <span className="font-mono-tabular ml-1 rounded bg-[#ffd54f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#471e07]">
                  {storyClaimable}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setFilter('achievements')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                filter === 'achievements'
                  ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-xs'
                  : 'text-[#6b4228] hover:text-[#361c10]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{t.achievementsTab}</span>
              {snapshot.claimableAchievementCount > 0 && (
                <span className="font-mono-tabular ml-1 rounded bg-[#ffd54f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#471e07]">
                  {snapshot.claimableAchievementCount}
                </span>
              )}
            </button>
          </div>

          <span className="font-mono-tabular rounded-full border border-[#c084fc]/45 bg-[#f5ecff] px-2.5 py-0.5 text-xs font-bold text-[#6d28d9]">
            {c.level} {snapshot.level} · {snapshot.xp}/{snapshot.xpToNext} XP
          </span>
        </div>

        {/* Lista de misiones o logros */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-5">
          {filter === 'achievements'
            ? snapshot.achievements.map(renderAchievementCard)
            : visibleMissions.map(renderMissionCard)}
        </div>

        {/* Pie */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#e5c290] bg-[#fff4de] px-5 py-2.5 text-xs text-[#6b4228]">
          <span>
            {filter === 'daily'
              ? t.dailyFoot
              : filter === 'side'
                ? t.sideFoot
                : filter === 'story'
                  ? t.storyFoot
                  : t.achFoot}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-4 py-1.5 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
          >
            {c.close}
          </button>
        </div>
      </div>
    </div>
  );
};

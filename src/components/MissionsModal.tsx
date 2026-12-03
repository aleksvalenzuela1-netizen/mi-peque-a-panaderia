/**
 * @file MissionsModal.tsx
 * @description Panel modal de Misiones Diarias y de Historia para reclamar dinero, XP y Billetes Dorados.
 * Sin backdrop-filter para conservar la fluidez del viewport 3D.
 */

import React, { useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Trophy,
  X,
} from 'lucide-react';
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

const ITEMS_PER_PAGE = 4;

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
  const [page, setPage] = useState(0);

  const dailyMissions = snapshot.missions.filter((m) => m.type === 'daily');
  const sideMissions = snapshot.missions.filter((m) => m.type === 'side');
  const storyMissions = snapshot.missions.filter((m) => m.type === 'story');
  const visibleMissions =
    filter === 'daily'
      ? dailyMissions
      : filter === 'side'
        ? sideMissions
        : storyMissions;

  const totalItems =
    filter === 'achievements' ? snapshot.achievements.length : visibleMissions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const sliceStart = safePage * ITEMS_PER_PAGE;

  const switchFilter = (next: MissionsTab) => {
    setFilter(next);
    setPage(0);
  };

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
        className={`flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 ${
          m.claimed
            ? 'border-[#16be7e]/40 bg-[#ecfdf5]'
            : readyToClaim
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-1.5">
            <h4 className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10]">
              {mText.title}
            </h4>
            <span className="font-mono-tabular shrink-0 text-[11px] font-bold text-[#6b4228]">
              {m.progress}/{m.target}
            </span>
          </div>

          <p className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-[#6b4228]">
            {mText.description}
          </p>

          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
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
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <div className="font-mono-tabular flex min-w-0 flex-wrap items-center gap-1 text-[10px] font-bold text-[#6b4228]">
            {m.rewardMoney > 0 && <span className="text-[#047857]">+${m.rewardMoney}</span>}
            {m.rewardXp > 0 && <span className="text-[#7c3aed]">+{m.rewardXp}XP</span>}
            {m.rewardTickets > 0 && (
              <span className="text-[#b45309]">
                +{m.rewardTickets} {m.rewardTickets > 1 ? c.ticketPlural : c.ticketSingular}
              </span>
            )}
          </div>

          {m.claimed ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#16be7e]/35 bg-[#d1fae5] px-2 py-1 text-[10px] font-bold text-[#047857]">
              <Check className="h-3 w-3" />
              {c.claimed}
            </span>
          ) : (
            <button
              type="button"
              disabled={!readyToClaim}
              onClick={() => onClaimMission(m.id)}
              className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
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
        className={`flex flex-col justify-between gap-1.5 rounded-xl border p-2.5 ${
          a.claimed
            ? 'border-[#16be7e]/40 bg-[#ecfdf5]'
            : readyToClaim
              ? 'border-[#f59e0b]/60 bg-[#fff8dc]'
              : 'border-[#e3be8a] bg-[#fffaf1]'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-1.5">
            <h4 className="min-w-0 flex-1 text-xs leading-tight font-bold break-words text-[#361c10]">
              {aText.title}
            </h4>
            <span className="font-mono-tabular shrink-0 text-[11px] font-bold text-[#6b4228]">
              {a.progress}/{a.target}
            </span>
          </div>

          <p className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-[#6b4228]">
            {aText.description}
          </p>

          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ecd8bc]">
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
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <div className="font-mono-tabular flex min-w-0 flex-wrap items-center gap-1 text-[10px] font-bold text-[#6b4228]">
            {a.rewardMoney > 0 && <span className="text-[#047857]">+${a.rewardMoney}</span>}
            {a.rewardXp > 0 && <span className="text-[#7c3aed]">+{a.rewardXp}XP</span>}
            {a.rewardTickets > 0 && (
              <span className="text-[#b45309]">
                +{a.rewardTickets} {a.rewardTickets > 1 ? c.ticketPlural : c.ticketSingular}
              </span>
            )}
          </div>

          {a.claimed ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#16be7e]/35 bg-[#d1fae5] px-2 py-1 text-[10px] font-bold text-[#047857]">
              <Check className="h-3 w-3" />
              {c.completed}
            </span>
          ) : (
            <button
              type="button"
              disabled={!readyToClaim}
              onClick={() => onClaimAchievement(a.id)}
              className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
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
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/65 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/45 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[740px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <ClipboardList className="h-4 w-4 shrink-0 text-[#ffd54f]" />
            <h2 className="font-display truncate text-base font-bold text-[#fff9ef] sm:text-lg">
              {t.title}
            </h2>
            <span className="font-mono-tabular hidden shrink-0 rounded-full border border-[#f4ba54]/40 bg-[#471d0c] px-2 py-0.5 text-[10px] font-bold text-[#ffd54f] sm:inline">
              {c.level} {snapshot.level} · {snapshot.xp}/{snapshot.xpToNext} XP
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            title={c.close}
            aria-label={c.close}
          >
            <X className="h-3.5 w-3.5" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Selector de pestañas desplazable con iconos y etiquetas completas */}
        <div className="bakery-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#e5c290] bg-[#fff7e7] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => switchFilter('daily')}
            className={`flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              filter === 'daily'
                ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Calendar className="h-3 w-3 shrink-0" />
            <span>{t.dailyTab}</span>
            {dailyClaimable > 0 && (
              <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[9px] font-extrabold text-[#471e07]">
                {dailyClaimable}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => switchFilter('side')}
            className={`flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              filter === 'side'
                ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#3b1806] shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Compass className="h-3 w-3 shrink-0" />
            <span>{t.sideTab}</span>
            {sideClaimable > 0 && (
              <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[9px] font-extrabold text-[#471e07]">
                {sideClaimable}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => switchFilter('story')}
            className={`flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              filter === 'story'
                ? 'bg-gradient-to-b from-[#ff7a64] to-[#e04c42] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Award className="h-3 w-3 shrink-0" />
            <span>{t.storyTab}</span>
            {storyClaimable > 0 && (
              <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[9px] font-extrabold text-[#471e07]">
                {storyClaimable}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => switchFilter('achievements')}
            className={`flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
              filter === 'achievements'
                ? 'bg-gradient-to-b from-[#9333ea] to-[#7c3aed] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Trophy className="h-3 w-3 shrink-0" />
            <span>{t.achievementsTab}</span>
            {snapshot.claimableAchievementCount > 0 && (
              <span className="font-mono-tabular rounded bg-[#ffd54f] px-1 text-[9px] font-extrabold text-[#471e07]">
                {snapshot.claimableAchievementCount}
              </span>
            )}
          </button>
        </div>

        {/* Cuadrícula con scroll interno limpio para evitar cortes en tarjetas */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filter === 'achievements'
              ? snapshot.achievements
                  .slice(sliceStart, sliceStart + ITEMS_PER_PAGE)
                  .map(renderAchievementCard)
              : visibleMissions
                  .slice(sliceStart, sliceStart + ITEMS_PER_PAGE)
                  .map(renderMissionCard)}
          </div>
        </div>

        {/* Pie compacto con paginación ligera cuando hay más de 4 tarjetas */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2 text-[11px] text-[#6b4228]">
          <span className="min-w-0 truncate">
            {filter === 'daily'
              ? t.dailyFoot
              : filter === 'side'
                ? t.sideFoot
                : filter === 'story'
                  ? t.storyFoot
                  : t.achFoot}
          </span>

          <div className="flex shrink-0 items-center gap-2">
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Prev"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-tabular text-[11px] font-bold text-[#361c10]">
                  {safePage + 1}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-3.5 py-1 text-xs font-bold text-[#fff9ef] shadow-xs hover:from-[#7f3c1e] hover:to-[#5a2711]"
            >
              {c.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

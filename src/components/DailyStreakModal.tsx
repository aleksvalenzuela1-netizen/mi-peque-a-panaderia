/**
 * @file DailyStreakModal.tsx
 * @description Modal compacto de Regalo Diario (racha de 7 días) con recompensas crecientes
 * de dinero y Billetes Dorados. Respeta max-h-[85vh], cabecera fija con botón Cerrar,
 * cierre al pulsar fondo exterior y soporte bilingüe completo (ES / EN).
 */

import React from 'react';
import { Check, Coins, Crown, Gift, Lock, Sparkles, Ticket, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { DAILY_STREAK_REWARDS, DailyStreakStatus } from '../types/bakery';

interface DailyStreakModalProps {
  status: DailyStreakStatus;
  onClaim: () => void;
  onClose: () => void;
}

export const DailyStreakModal: React.FC<DailyStreakModalProps> = ({
  status,
  onClaim,
  onClose,
}) => {
  const { text } = useLanguage();
  const t = text.dailyGift;
  const c = text.common;

  const regularDays = DAILY_STREAK_REWARDS.slice(0, 6);
  const grandDay = DAILY_STREAK_REWARDS[6];

  const getDayState = (dayNumber: number): 'claimed' | 'available' | 'locked' => {
    if (status.canClaimToday) {
      if (dayNumber < status.nextRewardDay) return 'claimed';
      if (dayNumber === status.nextRewardDay) return 'available';
      return 'locked';
    }
    if (dayNumber <= status.streakCount) return 'claimed';
    return 'locked';
  };

  return (
    <div
      className="fixed inset-0 z-35 flex items-center justify-center bg-[#241108]/65 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/50 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-3 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffd95a] to-[#e98c15] text-[#471e07] shadow-xs">
              <Gift className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold leading-tight text-[#fff9ef] sm:text-lg">
                {t.title}
              </h2>
              <p className="truncate text-[11px] font-medium text-[#f6d9b3]">
                {t.streakLabel
                  .replace('{current}', String(status.canClaimToday ? status.nextRewardDay : status.streakCount))
                  .replace('{total}', '7')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={c.close}
          >
            <X className="h-4 w-4" />
            <span>{c.close}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-4">
          <p className="text-xs leading-snug text-[#6b4228]">{t.subtitle}</p>

          {/* Días 1 a 6 en cuadrícula compacta 3x2 */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {regularDays.map((item) => {
              const state = getDayState(item.day);
              return (
                <div
                  key={item.day}
                  className={`flex flex-col justify-between rounded-xl border p-2 text-center transition-colors ${
                    state === 'available'
                      ? 'border-2 border-[#f59e0b] bg-[#fff8dc] shadow-xs'
                      : state === 'claimed'
                        ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
                        : 'border-[#e3be8a] bg-[#fffaf1]/85 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span
                      className={
                        state === 'available'
                          ? 'text-[#b45309]'
                          : state === 'claimed'
                            ? 'text-[#047857]'
                            : 'text-[#8a5b3c]'
                      }
                    >
                      {c.day} {item.day}
                    </span>
                    {state === 'claimed' && <Check className="h-3.5 w-3.5 text-[#059669]" />}
                    {state === 'available' && <Sparkles className="h-3 w-3 text-[#f59e0b]" />}
                    {state === 'locked' && <Lock className="h-3 w-3 text-[#a77d5c]" />}
                  </div>

                  <div className="mt-1.5 space-y-0.5">
                    <div className="font-mono-tabular flex items-center justify-center gap-1 text-xs font-extrabold text-[#047857]">
                      <Coins className="h-3 w-3 shrink-0 text-[#f59e0b]" />
                      <span>+€{item.money}</span>
                    </div>
                    {item.tickets > 0 && (
                      <div className="font-mono-tabular flex items-center justify-center gap-1 text-[11px] font-extrabold text-[#b45309]">
                        <Ticket className="h-3 w-3 shrink-0 text-[#d97706]" />
                        <span>+{item.tickets}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Día 7: Gran Premio destacado */}
          {grandDay && (() => {
            const state = getDayState(grandDay.day);
            return (
              <div
                className={`mt-2.5 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                  state === 'available'
                    ? 'border-2 border-[#f59e0b] bg-gradient-to-r from-[#fff6cc] to-[#ffebb0] shadow-xs'
                    : state === 'claimed'
                      ? 'border-[#16be7e]/45 bg-[#ecfdf5]'
                      : 'border-[#f59e0b]/40 bg-[#fff5db]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#471e07] shadow-xs">
                    <Crown className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-[#92400e]">
                      {c.day} 7 · {t.grandReward}
                    </div>
                    <div className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-2.5 text-xs font-extrabold">
                      <span className="flex items-center gap-1 text-[#047857]">
                        <Coins className="h-3.5 w-3.5 text-[#f59e0b]" />
                        +€{grandDay.money}
                      </span>
                      {grandDay.tickets > 0 && (
                        <span className="flex items-center gap-1 text-[#b45309]">
                          <Ticket className="h-3.5 w-3.5 text-[#d97706]" />
                          +{grandDay.tickets} {c.goldenTickets}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-xs font-bold">
                  {state === 'claimed' ? (
                    <span className="inline-flex items-center gap-1 text-[#047857]">
                      <Check className="h-4 w-4" />
                      {c.claimed}
                    </span>
                  ) : state === 'available' ? (
                    <span className="text-[#ee5a4f]">{t.readyTag}</span>
                  ) : (
                    <Lock className="h-4 w-4 text-[#a77d5c]" />
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Pie fijo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2.5">
          <span className="truncate text-[11px] font-medium text-[#6b4228]">
            {status.canClaimToday ? t.todayHint : t.comeBackTomorrow}
          </span>

          {status.canClaimToday ? (
            <button
              type="button"
              onClick={onClaim}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65] whitespace-nowrap"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>
                {t.claimBtn} (+€{status.todayReward.money})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 cursor-pointer rounded-xl bg-gradient-to-b from-[#6e3319] to-[#4e210e] px-4 py-2 text-xs font-bold text-[#fff9ef] shadow-xs transition-colors hover:from-[#7f3c1e] hover:to-[#5a2711] whitespace-nowrap"
            >
              {c.continue}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

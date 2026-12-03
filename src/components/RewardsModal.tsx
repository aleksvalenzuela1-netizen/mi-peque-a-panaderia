/**
 * @file RewardsModal.tsx
 * @description Modal ligero y compacto (max-h-[85vh]) de Recompensas, Referidos y
 * Anuncios Recompensados opcionales. Sin backdrop-filter ni animaciones pesadas
 * para mantener fluidez en celulares Android de bajos recursos; limpia sus
 * temporizadores automáticamente al cerrarse.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Gift,
  Play,
  Share2,
  Ticket,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AuthUser } from '../services/authService';
import {
  AccountReferralLedger,
  formatUsdFromTickets,
  getNetAdTicketsRange,
} from '../services/referralService';
import { AdRewardType, BakerySnapshot } from '../types/bakery';

interface RewardsModalProps {
  snapshot: BakerySnapshot;
  user: AuthUser | null;
  referralLedger: AccountReferralLedger | null;
  personalReferralLink: string;
  shareBonusClaimed: boolean;
  onClaimShareBonus: () => void;
  onWatchAd: (adType: AdRewardType) => void;
  onOpenPayPalExchange: () => void;
  onClose: () => void;
}

function formatBoostCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const RewardsModal: React.FC<RewardsModalProps> = ({
  snapshot,
  user,
  referralLedger,
  personalReferralLink,
  shareBonusClaimed,
  onClaimShareBonus,
  onWatchAd,
  onOpenPayPalExchange,
  onClose,
}) => {
  const { text } = useLanguage();
  const tr = text.rewardsModal;
  const tref = text.referrals;
  const ticketRange = getNetAdTicketsRange();

  const [activeTab, setActiveTab] = useState<'referrals' | 'ads'>('referrals');
  const [copiedTarget, setCopiedTarget] = useState<'code' | 'link' | 'shared' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [onClose]);

  const scheduleCopiedReset = useCallback((kind: 'code' | 'link' | 'shared') => {
    setCopiedTarget(kind);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedTarget(null);
      copyTimerRef.current = null;
    }, 2200);
  }, []);

  const copyTextSafe = useCallback(
    (value: string, kind: 'code' | 'link' | 'shared') => {
      if (!value) return;
      const done = () => {
        scheduleCopiedReset(kind);
        if (!shareBonusClaimed) {
          onClaimShareBonus();
        }
      };

      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(value).then(done).catch(() => {
          const area = document.createElement('textarea');
          area.value = value;
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          try {
            document.execCommand('copy');
            done();
          } finally {
            document.body.removeChild(area);
          }
        });
      } else {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          done();
        } finally {
          document.body.removeChild(area);
        }
      }
    },
    [onClaimShareBonus, scheduleCopiedReset, shareBonusClaimed],
  );

  const handleShareReferral = useCallback(() => {
    if (!personalReferralLink || !user?.referralCode) return;
    const shareText = tr.shareMessage.replace('{code}', user.referralCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      void navigator
        .share({
          title: tr.title,
          text: shareText,
          url: personalReferralLink,
        })
        .then(() => {
          scheduleCopiedReset('shared');
          if (!shareBonusClaimed) {
            onClaimShareBonus();
          }
        })
        .catch(() => {
          // Si el usuario cancela el sheet nativo, no se fuerza nada
        });
      return;
    }
    copyTextSafe(personalReferralLink, 'link');
  }, [
    personalReferralLink,
    user?.referralCode,
    tr.shareMessage,
    tr.title,
    scheduleCopiedReset,
    shareBonusClaimed,
    onClaimShareBonus,
    copyTextSafe,
  ]);

  const hasAccount = Boolean(user && !user.isGuest && user.referralCode);
  const doubleRevActive = snapshot.activeBoosts.doubleRevenue > 0;
  const pendingFraction = referralLedger?.pendingTicketFraction ?? 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#241108]/72 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onClose}
    >
      <div
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[580px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija compacta */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <Gift className="h-4 w-4 shrink-0 text-[#ffd54f]" />
            <h2 className="font-display truncate text-base font-bold sm:text-lg">
              {tr.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="font-mono-tabular flex items-center gap-1 rounded-lg border border-[#ffd54f]/55 bg-[#471d0c] px-2 py-0.5 text-xs font-extrabold text-[#ffd54f]">
              <Ticket className="h-3.5 w-3.5" />
              <span>{snapshot.goldenTickets}</span>
              <span className="hidden text-[10px] font-semibold text-[#fef3c7]/85 sm:inline">
                ({formatUsdFromTickets(snapshot.goldenTickets, 2)})
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={text.common.close}
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{text.common.close}</span>
            </button>
          </div>
        </div>

        {/* Pestañas compactas desplazables sin recorte */}
        <div className="bakery-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#e5c290] bg-[#fff7e7] px-3 py-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('referrals')}
            className={`flex shrink-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'referrals'
                ? 'bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>{tr.referralSectionTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ads')}
            className={`flex shrink-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === 'ads'
                ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#3b1806] shadow-xs'
                : 'text-[#6b4228] hover:bg-[#f6e3c2]'
            }`}
          >
            <Play className="h-3.5 w-3.5 shrink-0" />
            <span>{tr.adsSectionTitle}</span>
          </button>
        </div>

        {/* Cuerpo con scroll interno limpio */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
          {activeTab === 'referrals' ? (
            <section className="rounded-xl border border-[#14b8a6]/35 bg-[#f0fdfa] p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0f5b56]">
                  <Users className="h-3.5 w-3.5 text-[#0d9488]" />
                  <span>{tr.referralSectionTitle}</span>
                </div>
                <span className="text-[10px] font-bold text-[#0f766e]">
                  {tr.referralTangiblePerk}
                </span>
              </div>

              {!hasAccount ? (
                <p className="mt-2 rounded-lg border border-[#99f6e4] bg-white px-3 py-2 text-xs text-[#2b5854]">
                  {tref.guestPrompt}
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {/* Código personal + Enlace personal */}
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                    <div className="rounded-lg border border-[#99f6e4] bg-white p-2">
                      <div className="text-[10px] font-bold text-[#0f766e]">{tref.yourCode}</div>
                      <div className="mt-0.5 flex items-center justify-between gap-1.5">
                        <span className="font-mono-tabular truncate text-xs font-extrabold tracking-wide text-[#0f5b56]">
                          {user?.referralCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyTextSafe(user?.referralCode ?? '', 'code')}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#0d9488] px-2 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-[#0f766e]"
                        >
                          {copiedTarget === 'code' ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedTarget === 'code' ? tr.copiedShort : tr.copyCode}</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#99f6e4] bg-white p-2">
                      <div className="text-[10px] font-bold text-[#0f766e]">{tref.yourLink}</div>
                      <div className="mt-0.5 flex items-center gap-1">
                        <span className="font-mono-tabular min-w-0 flex-1 truncate text-[10px] font-semibold text-[#1e4d49]">
                          {personalReferralLink}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyTextSafe(personalReferralLink, 'link')}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#5eead4] bg-[#f0fdfa] px-1.5 py-0.5 text-[10px] font-bold text-[#0f766e] transition-colors hover:bg-[#ccfbf1]"
                          title={tref.copyLink}
                        >
                          {copiedTarget === 'link' ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedTarget === 'link' ? tr.copiedShort : tr.copyShort}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleShareReferral}
                          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#0f766e] px-1.5 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-[#115e59]"
                          title={tr.shareBtn}
                        >
                          <Share2 className="h-3 w-3" />
                          <span className="hidden sm:inline">{tr.shareBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bono tangible inmediato por compartir */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#f59e0b]/40 bg-[#fffbeb] px-2.5 py-1 text-[10px] font-bold text-[#78350f]">
                    <span className="flex items-center gap-1.5">
                      <Coins className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                      <span>
                        {shareBonusClaimed ? tr.shareBonusDone : tr.shareBonusAvailable}
                      </span>
                    </span>
                    {copiedTarget === 'shared' && (
                      <span className="text-[#047857]">{tr.sharedFeedback}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <div className="rounded-lg border border-[#ccfbf1] bg-white px-2.5 py-1.5">
                      <div className="text-[10px] font-semibold text-[#4f6d69]">
                        {tref.inviteesLabel}
                      </div>
                      <div className="font-mono-tabular text-sm font-extrabold text-[#0f5b56]">
                        {referralLedger?.invitees.length ?? 0}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#ccfbf1] bg-white px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-[#4f6d69]">
                        <span className="truncate">{tref.bonusTicketsLabel}</span>
                        <span className="font-mono-tabular text-[#0f766e]">
                          {pendingFraction.toFixed(1)}/1.0
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-sm font-extrabold text-[#b45309]">
                          +{referralLedger?.totalBonusTicketsEarned ?? 0}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                          <div
                            className="h-full rounded-full bg-[#14b8a6]"
                            style={{ width: `${Math.min(100, Math.round(pendingFraction * 100))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#35635f]">
                    <span className="min-w-0 flex-1 leading-tight">{tref.shareInfo}</span>
                    <button
                      type="button"
                      onClick={onOpenPayPalExchange}
                      className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#14b8a6]/40 bg-white px-2 py-1 text-[11px] font-extrabold text-[#0f766e] hover:bg-[#ccfbf1]"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      <span>{tr.openPayPalBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#5a2813]">
                  <Play className="h-3.5 w-3.5 text-[#d97706]" />
                  <span>{tr.adsSectionTitle}</span>
                </div>
                <span className="text-[10px] font-semibold text-[#8a5b3c]">
                  {tr.adsOptionalNote}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:540px)]:grid-cols-2">
                {/* Tarjeta 1: 2× Ganancias ($) + Tickets */}
                <div className="flex flex-col justify-between rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
                        <Zap className="h-4 w-4 shrink-0 text-[#f59e0b]" />
                        <span>{tr.adDoubleTitle}</span>
                      </span>
                      {doubleRevActive && (
                        <span className="font-mono-tabular text-[10px] font-extrabold text-[#047857]">
                          {tr.activeLabel} · {formatBoostCountdown(snapshot.activeBoosts.doubleRevenue)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#6b4228]">
                      {tr.adDoubleDesc
                        .replace('{min}', String(ticketRange.min))
                        .replace('{max}', String(ticketRange.max))}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onWatchAd('double_revenue')}
                    className="mt-2 flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3 py-1.5 text-xs font-extrabold text-[#3f1a06] shadow-xs transition-colors hover:from-[#ffe277] hover:to-[#f09b1d]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{tr.watchAdBtn}</span>
                  </button>
                </div>

                {/* Tarjeta 2: Tickets Dorados Gratis */}
                <div className="flex flex-col justify-between rounded-xl border border-[#e3be8a] bg-[#fffcf5] p-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
                        <Ticket className="h-4 w-4 shrink-0 text-[#d97706]" />
                        <span>{tr.adTicketsTitle}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#b45309]">
                        +{ticketRange.min}–{ticketRange.max}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#6b4228]">
                      {tr.adTicketsDesc
                        .replace('{min}', String(ticketRange.min))
                        .replace('{max}', String(ticketRange.max))}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onWatchAd('free_tickets')}
                    className="mt-2 flex min-h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    <span>{tr.watchAdBtn}</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

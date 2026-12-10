/**
 * @file RealtimeNotificationsOverlay.tsx
 * @description Banner flotante discreto y claro en tiempo real (`onSnapshot`) dentro del juego
 * para aceptar o rechazar invitaciones de duelo y solicitudes de amistad sin abrir menús.
 */

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, Swords, UserPlus, X } from 'lucide-react';
import { IncomingFriendRequest } from '../services/bakeryDirectoryService';
import { DUEL_MODES_CATALOG, DuelRoomState } from '../services/multiplayerDuelService';
import { getShortRankLabel } from '../services/rankedEloService';

interface RealtimeNotificationsOverlayProps {
  lang: 'es' | 'en';
  incomingDuelInvites: DuelRoomState[];
  incomingFriendRequests: IncomingFriendRequest[];
  offsetForTopBar?: boolean;
  onAcceptDuelInvite: (room: DuelRoomState) => Promise<void> | void;
  onDeclineDuelInvite: (room: DuelRoomState) => void;
  onAcceptFriendRequest: (req: IncomingFriendRequest) => Promise<void> | void;
  onDeclineFriendRequest: (req: IncomingFriendRequest) => Promise<void> | void;
}

export const RealtimeNotificationsOverlay: React.FC<RealtimeNotificationsOverlayProps> = ({
  lang,
  incomingDuelInvites,
  incomingFriendRequests,
  offsetForTopBar = false,
  onAcceptDuelInvite,
  onDeclineDuelInvite,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
}) => {
  const isEn = lang === 'en';
  const [busyId, setBusyId] = useState<string | null>(null);

  const totalPending = incomingDuelInvites.length + incomingFriendRequests.length;
  if (totalPending === 0) return null;

  const activeDuelInvite = incomingDuelInvites[0] ?? null;
  const activeFriendRequest = !activeDuelInvite ? (incomingFriendRequests[0] ?? null) : null;

  const topOffsetClass = offsetForTopBar
    ? 'top-[max(7.75rem,calc(env(safe-area-inset-top)+7rem))]'
    : 'top-[max(4rem,calc(env(safe-area-inset-top)+3.5rem))]';

  return (
    <div
      className={`pointer-events-none fixed left-1/2 z-[55] w-[calc(100vw-1.25rem)] max-w-[440px] -translate-x-1/2 ${topOffsetClass}`}
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {activeDuelInvite && (
          <motion.div
            key={`duel_invite_${activeDuelInvite.roomId}`}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto rounded-2xl border border-[#f2b857] bg-[#36160a]/96 px-3 py-2.5 text-[#fff8ea] shadow-[0_14px_34px_rgba(0,0,0,0.52)] backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ffd54f]/65 bg-[#f59e0b]/25 text-[#ffd54f]">
                  <Swords className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ffd54f]">
                    <span className="truncate">
                      {isEn ? 'Duel Invite · Oven Arena' : 'Invitación a Duelo de Hornos'}
                    </span>
                    {totalPending > 1 && (
                      <span className="font-mono-tabular shrink-0 text-[#fde68a]/85">
                        · 1/{totalPending}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs font-extrabold text-white sm:text-[13px]">
                    {activeDuelInvite.hostBakeryName}{' '}
                    <span className="font-mono-tabular font-bold text-[#ffd54f]">
                      #{activeDuelInvite.hostTagCode}
                    </span>
                  </p>
                  <p className="truncate text-[10.5px] font-medium text-[#f7dec0]/90">
                    {getShortRankLabel(
                      activeDuelInvite.hostRankTier,
                      activeDuelInvite.hostRankDivision,
                      lang,
                    )}
                    {' · '}
                    {isEn
                      ? (DUEL_MODES_CATALOG[activeDuelInvite.modeId]?.titleEn ?? '10-Stage Duel')
                      : (DUEL_MODES_CATALOG[activeDuelInvite.modeId]?.titleEs ?? 'Duelo 10 minijuegos')}
                  </p>
                </div>
              </div>

              <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
                <button
                  type="button"
                  disabled={busyId === activeDuelInvite.roomId}
                  onClick={() => onDeclineDuelInvite(activeDuelInvite)}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#f4ba54]/40 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#f7dec0] transition-colors hover:bg-white/20 disabled:opacity-55 sm:flex-none"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Decline' : 'Rechazar'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === activeDuelInvite.roomId}
                  onClick={async () => {
                    setBusyId(activeDuelInvite.roomId);
                    try {
                      await onAcceptDuelInvite(activeDuelInvite);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-3.5 py-1.5 text-xs font-extrabold text-[#2a1106] shadow-2xs transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 sm:flex-none"
                >
                  {busyId === activeDuelInvite.roomId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>{isEn ? 'Accept' : 'Aceptar'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeFriendRequest && (
          <motion.div
            key={`friend_req_${activeFriendRequest.friendshipId}`}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto rounded-2xl border border-[#34d399]/80 bg-[#0d3328]/96 px-3 py-2.5 text-[#ecfdf5] shadow-[0_14px_34px_rgba(0,0,0,0.5)] backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#6ee7b7]/65 bg-[#10b981]/25 text-[#6ee7b7]">
                  <UserPlus className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6ee7b7]">
                    <span className="truncate">
                      {isEn ? 'Friend Request' : 'Solicitud de amistad'}
                    </span>
                    {totalPending > 1 && (
                      <span className="font-mono-tabular shrink-0 text-[#a7f3d0]/85">
                        · 1/{totalPending}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs font-extrabold text-white sm:text-[13px]">
                    {activeFriendRequest.fromBakeryName}{' '}
                    <span className="font-mono-tabular font-bold text-[#6ee7b7]">
                      #{activeFriendRequest.fromTagCode}
                    </span>
                  </p>
                  <p className="truncate text-[10.5px] font-medium text-[#d1fae5]/85">
                    {isEn
                      ? `Level ${activeFriendRequest.fromLevel} · Wants to join your Friends`
                      : `Nivel ${activeFriendRequest.fromLevel} · Quiere agregarte como amigo`}
                  </p>
                </div>
              </div>

              <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
                <button
                  type="button"
                  disabled={busyId === activeFriendRequest.friendshipId}
                  onClick={async () => {
                    setBusyId(activeFriendRequest.friendshipId);
                    try {
                      await onDeclineFriendRequest(activeFriendRequest);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#a7f3d0]/35 bg-white/10 px-3 py-1.5 text-xs font-bold text-[#d1fae5] transition-colors hover:bg-white/20 disabled:opacity-55 sm:flex-none"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Decline' : 'Rechazar'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === activeFriendRequest.friendshipId}
                  onClick={async () => {
                    setBusyId(activeFriendRequest.friendshipId);
                    try {
                      await onAcceptFriendRequest(activeFriendRequest);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-b from-[#34d399] via-[#10b981] to-[#059669] px-3.5 py-1.5 text-xs font-extrabold text-[#052e16] shadow-2xs transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 sm:flex-none"
                >
                  {busyId === activeFriendRequest.friendshipId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>{isEn ? 'Accept' : 'Aceptar'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

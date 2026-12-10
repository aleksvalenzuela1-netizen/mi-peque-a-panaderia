/**
 * @file DuelEmotesBar.tsx
 * @description Barra compacta y discreta de 6 reacciones/emotes temáticos de panadería en tiempo
 * real durante el duelo, con cooldown anti-spam y burbujas animadas que no tapan los minijuegos.
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DuelEmoteId, DUEL_EMOTES_CATALOG } from '../services/multiplayerDuelService';

export interface ActiveEmoteBubble {
  id: string;
  emoteId: DuelEmoteId;
  receivedAt: number;
}

interface DuelEmoteBubbleProps {
  bubble: ActiveEmoteBubble | null;
  lang: 'es' | 'en';
  align: 'left' | 'right';
}

export const DuelEmoteBubble: React.FC<DuelEmoteBubbleProps> = ({ bubble, lang, align }) => {
  const isEn = lang === 'en';
  const def = bubble
    ? DUEL_EMOTES_CATALOG.find((e) => e.id === bubble.emoteId) ?? DUEL_EMOTES_CATALOG[0]
    : null;

  return (
    <AnimatePresence mode="wait">
      {bubble && def && (
        <motion.div
          key={bubble.id}
          initial={{ opacity: 0, y: 6, scale: 0.82 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.85 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none absolute -top-2 z-20 flex max-w-[165px] items-center gap-1 rounded-xl border px-2 py-0.5 text-[10.5px] font-black whitespace-nowrap shadow-md ${
            align === 'left'
              ? 'left-1.5 border-[#10b981]/80 bg-[#ecfdf5] text-[#065f46]'
              : 'right-1.5 border-[#f59e0b]/85 bg-[#fffbeb] text-[#92400e]'
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="text-xs leading-none" aria-hidden="true">
            {def.icon}
          </span>
          {(isEn ? def.phraseEn : def.phraseEs) && (
            <span className="truncate">{isEn ? def.phraseEn : def.phraseEs}</span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface DuelEmotesBarProps {
  lang: 'es' | 'en';
  cooldownUntilMs: number;
  disabled?: boolean;
  vipEmotesUnlocked?: boolean;
  onSendEmote: (emoteId: DuelEmoteId) => void;
}

export const DuelEmotesBar: React.FC<DuelEmotesBarProps> = ({
  lang,
  cooldownUntilMs,
  disabled = false,
  vipEmotesUnlocked = false,
  onSendEmote,
}) => {
  const isEn = lang === 'en';
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const remainingMs = Math.max(0, cooldownUntilMs - nowMs);
  const isCoolingDown = remainingMs > 0;

  useEffect(() => {
    if (cooldownUntilMs <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= cooldownUntilMs) {
        window.clearInterval(id);
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [cooldownUntilMs]);

  const cooldownSecLabel = Math.ceil(remainingMs / 1000);
  const visibleEmotes = DUEL_EMOTES_CATALOG.filter(
    (emote) => !emote.vipExclusive || vipEmotesUnlocked,
  );

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#e3be8a]/85 bg-[#fff8ea] px-2 py-1"
      aria-label={isEn ? 'Quick bakery duel reactions' : 'Reacciones rápidas de duelo'}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
        {visibleEmotes.map((emote) => {
          const phrase = isEn ? emote.phraseEn : emote.phraseEs;
          const isVip = Boolean(emote.vipExclusive);
          return (
            <button
              key={emote.id}
              type="button"
              disabled={disabled || isCoolingDown}
              onClick={() => onSendEmote(emote.id)}
              title={phrase ? `${emote.icon} ${phrase}` : emote.icon}
              className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                isVip
                  ? 'border-[#f59e0b] bg-gradient-to-b from-[#2b180c] to-[#1a0e07] text-[#fde047] hover:border-[#fde047]'
                  : 'border-[#dfb580]/80 bg-white text-[#4e210e] hover:border-[#d97706] hover:bg-[#fff3d6]'
              }`}
            >
              <span className="text-xs leading-none" aria-hidden="true">
                {emote.icon}
              </span>
              {phrase && <span className="hidden sm:inline">{phrase}</span>}
            </button>
          );
        })}
      </div>

      {isCoolingDown && (
        <span className="font-mono-tabular shrink-0 text-[10px] font-bold text-[#9a5524]">
          {cooldownSecLabel}s
        </span>
      )}
    </div>
  );
};

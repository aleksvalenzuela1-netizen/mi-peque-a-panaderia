/**
 * @file GuideAvatar.tsx
 * @description Mentora panadera guía interactiva (Clara) situada en la esquina superior izquierda
 * debajo de la barra superior. Incluye retrato animado expresivo, voz breve al cambiar de paso
 * y botón de altavoz para repetir el consejo.
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, HelpCircle, Volume2, X } from 'lucide-react';
import { voiceEngine } from '../audio/voiceEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { DockTab } from '../types/bakery';
import { CharacterPortrait } from './CharacterPortrait';

interface GuideAvatarProps {
  isOpen: boolean;
  step: number;
  onStepChange: (step: number) => void;
  onMinimize: () => void;
  onOpen: () => void;
  onOpenDockTab: (tab: DockTab) => void;
  onOpenMissions: () => void;
}

const STEP_META: Array<{ id: string; actionKind?: 'bake' | 'upgrades' | 'missions' }> = [
  { id: 'flour-bake', actionKind: 'bake' },
  { id: 'customers-cash' },
  { id: 'upgrades-missions', actionKind: 'missions' },
];

export const GuideAvatar: React.FC<GuideAvatarProps> = ({
  isOpen,
  step,
  onStepChange,
  onMinimize,
  onOpen,
  onOpenDockTab,
  onOpenMissions,
}) => {
  const { lang, text } = useLanguage();
  const t = text.guide;
  const safeStep = Math.max(0, Math.min(t.steps.length - 1, step));
  const current = t.steps[safeStep];
  const meta = STEP_META[safeStep];
  const isFirst = safeStep === 0;
  const isLast = safeStep === t.steps.length - 1;

  const [isTalking, setIsTalking] = useState(false);
  const talkTimerRef = useRef<number | null>(null);

  const playGuideVoice = (lineText: string) => {
    if (talkTimerRef.current !== null) {
      window.clearTimeout(talkTimerRef.current);
      talkTimerRef.current = null;
    }
    const expression = safeStep === 2 ? 'celebrating' : 'happy';
    if (voiceEngine.isSpeechSupported()) {
      setIsTalking(true);
      const started = voiceEngine.speakLine(
        lineText,
        lang,
        'mentor',
        expression,
        'mentor_clara',
        () => setIsTalking(true),
        () => setIsTalking(false),
      );
      if (!started) {
        setIsTalking(false);
      }
      return;
    }

    // Pequeña ráfaga cálida de 4 blips en modo voz de juego
    setIsTalking(true);
    ['h', 'o', 'l', 'a'].forEach((ch, idx) => {
      window.setTimeout(() => {
        voiceEngine.playCharBlip('mentor', ch, expression, 'mentor_clara');
      }, idx * 75);
    });
    talkTimerRef.current = window.setTimeout(() => {
      setIsTalking(false);
      talkTimerRef.current = null;
    }, 620);
  };

  useEffect(() => {
    if (!isOpen) {
      voiceEngine.stopSpeech();
      setIsTalking(false);
      return;
    }
    return () => {
      if (talkTimerRef.current !== null) {
        window.clearTimeout(talkTimerRef.current);
      }
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleQuickAction = () => {
    if (meta.actionKind === 'bake') {
      onOpenDockTab('bake');
      if (safeStep < t.steps.length - 1) {
        onStepChange(safeStep + 1);
      }
    } else if (meta.actionKind === 'upgrades') {
      onOpenDockTab('upgrades');
      if (safeStep < t.steps.length - 1) {
        onStepChange(safeStep + 1);
      }
    } else if (meta.actionKind === 'missions') {
      voiceEngine.stopSpeech();
      onMinimize();
      onOpenMissions();
    }
  };

  return (
    <div
      className="pointer-events-none fixed z-20 flex items-start justify-start"
      style={{
        top: 'calc(62px + var(--sat))',
        left: 'max(0.375rem, var(--sal))',
        right: 'max(0.375rem, var(--sar))',
      }}
    >
      <AnimatePresence mode="wait">
        <motion.aside
          key="guide-avatar-card"
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="pointer-events-auto flex max-w-[284px] items-start gap-1.5 rounded-xl border border-[#eca646]/70 bg-[#fffcf5]/97 p-2 text-[#361c10] shadow-lg"
          aria-label={t.buttonTitle}
        >
          <CharacterPortrait
            kind="mentor"
            expression={safeStep === 2 ? 'celebrating' : 'happy'}
            isTalking={isTalking}
            size="sm"
            animateEntrance={false}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <div className="font-mono-tabular truncate text-[9px] font-bold text-[#0d9488]">
                  {current.kicker}
                </div>
                <h3 className="truncate text-[11.5px] font-bold text-[#361c10] sm:text-xs">
                  {current.title}
                </h3>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => playGuideVoice(current.speech)}
                  className="flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-md text-[#0d9488] transition-colors hover:bg-[#e6fcf8] hover:text-[#0f766e] active:scale-95"
                  title={text.dialogue.replayAria}
                  aria-label={text.dialogue.replayAria}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    voiceEngine.stopSpeech();
                    onMinimize();
                  }}
                  className="flex min-h-[28px] min-w-[28px] cursor-pointer items-center justify-center rounded-md text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#361c10] active:scale-95"
                  title={t.minimizeTitle}
                  aria-label={t.minimizeTitle}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-1 text-[11px] leading-snug text-[#5c321a]">
              {current.speech}
            </p>

            {current.actionLabel && (
              <button
                type="button"
                onClick={handleQuickAction}
                className="mt-1.5 inline-flex min-h-[30px] cursor-pointer items-center rounded-lg border border-[#14b8a6]/45 bg-[#e6fcf8] px-2 py-0.5 text-[10.5px] font-extrabold text-[#0f766e] transition-all hover:bg-[#ccfbf1] active:scale-[0.97]"
              >
                {current.actionLabel} →
              </button>
            )}

            {/* Navegación entre los 3 pasos */}
            <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-[#ecc38b]/45 pt-1.5">
              <div className="flex items-center gap-1" aria-hidden="true">
                {STEP_META.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onStepChange(idx);
                      playGuideVoice(t.steps[idx].speech);
                    }}
                    className={`h-2 cursor-pointer rounded-full transition-all duration-150 ${
                      idx === safeStep ? 'w-5 bg-[#ee5a4f]' : 'w-2 bg-[#f0d4ad]'
                    }`}
                    title={`${t.stepTooltip} ${idx + 1}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => {
                      const prev = safeStep - 1;
                      onStepChange(prev);
                      playGuideVoice(t.steps[prev].speech);
                    }}
                    className="flex min-h-[32px] cursor-pointer items-center gap-0.5 rounded-lg border border-[#e6b87c]/60 px-2.5 py-1 text-[11px] font-semibold text-[#6b391a] transition-all hover:bg-[#ffefd4] active:scale-95"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>{t.prev}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isLast) {
                      voiceEngine.stopSpeech();
                      onMinimize();
                    } else {
                      const next = safeStep + 1;
                      onStepChange(next);
                      playGuideVoice(t.steps[next].speech);
                    }
                  }}
                  className="flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition-all hover:from-[#1ed08c] hover:to-[#058c65] active:scale-95"
                >
                  <span>{isLast ? t.done : t.next}</span>
                  {isLast ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <ArrowRight className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      </AnimatePresence>
    </div>
  );
};

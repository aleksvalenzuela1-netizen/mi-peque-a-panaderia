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
    return (
      <div className="pointer-events-none fixed top-14 left-3 z-20">
        <button
          type="button"
          onClick={onOpen}
          className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#eca646]/65 bg-[#fffcf5]/95 px-2.5 py-1.5 text-xs font-bold text-[#4a2010] shadow-md transition-colors hover:bg-[#fff2dc]"
          title={t.buttonTitle}
          aria-label={t.buttonTitle}
        >
          <HelpCircle className="h-3.5 w-3.5 text-[#0d9488]" />
          <span>{t.button}</span>
        </button>
      </div>
    );
  }

  const handleQuickAction = () => {
    if (meta.actionKind === 'bake') {
      onOpenDockTab('bake');
    } else if (meta.actionKind === 'upgrades') {
      onOpenDockTab('upgrades');
    } else if (meta.actionKind === 'missions') {
      onOpenMissions();
    }
  };

  return (
    <div className="pointer-events-none fixed top-14 right-3 left-3 z-20 flex items-start justify-start">
      <AnimatePresence mode="wait">
        <motion.aside
          key="guide-avatar-card"
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto flex max-w-[368px] items-start gap-2.5 rounded-2xl border-2 border-[#eca646]/70 bg-[#fffcf5]/97 p-3 text-[#361c10] shadow-xl"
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
            <div className="flex items-start justify-between gap-1.5">
              <div className="min-w-0">
                <div className="font-mono-tabular truncate text-[10px] font-bold text-[#0d9488]">
                  {current.kicker}
                </div>
                <h3 className="truncate text-xs font-bold text-[#361c10] sm:text-sm">
                  {current.title}
                </h3>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => playGuideVoice(current.speech)}
                  className="cursor-pointer rounded-lg p-1 text-[#0d9488] transition-colors hover:bg-[#e6fcf8] hover:text-[#0f766e]"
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
                  className="cursor-pointer rounded-lg p-1 text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#361c10]"
                  title={t.minimizeTitle}
                  aria-label={t.minimizeTitle}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-[#5c321a]">
              {current.speech}
            </p>

            {current.actionLabel && (
              <button
                type="button"
                onClick={handleQuickAction}
                className="mt-2 cursor-pointer text-[11px] font-bold text-[#0d9488] hover:underline"
              >
                {current.actionLabel} →
              </button>
            )}

            {/* Navegación entre los 3 pasos */}
            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#ecc38b]/45 pt-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {STEP_META.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onStepChange(idx);
                      playGuideVoice(t.steps[idx].speech);
                    }}
                    className={`h-1.5 cursor-pointer rounded-full transition-all duration-150 ${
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
                    className="flex cursor-pointer items-center gap-0.5 rounded-lg border border-[#e6b87c]/60 px-2 py-1 text-[11px] font-semibold text-[#6b391a] hover:bg-[#ffefd4]"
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
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition-colors hover:from-[#1ed08c] hover:to-[#058c65]"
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

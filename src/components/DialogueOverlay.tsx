/**
 * @file DialogueOverlay.tsx
 * @description Caja de diálogo compacta en la parte inferior con retratos animados,
 * escritura letra por letra sincronizada con blips de voz procedurales o narración
 * Web Speech API (ES/EN), botón de altavoz para repetir/alternar modo de voz y
 * avance rápido al tocar o saltar. Nunca tapa la barra superior ni se corta en pantallas panorámicas.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { voiceEngine } from '../audio/voiceEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { CityDuelConfig } from '../types/bakery';
import {
  CharacterExpression,
  CharacterKind,
  CharacterPortrait,
} from './CharacterPortrait';

export interface DialogueLine {
  id: string;
  speakerName: string;
  speakerRole?: string;
  character: CharacterKind;
  expression: CharacterExpression;
  text: string;
  countryCode?: string;
  rivalPalette?: CityDuelConfig['avatarPalette'];
  voiceSeed?: string;
}

interface DialogueOverlayProps {
  lines: DialogueLine[];
  sceneTag?: string;
  finalActionLabel?: string;
  onComplete: () => void;
  onSkip?: () => void;
  onLineChange?: (index: number) => void;
  topVisual?: React.ReactNode;
}

const CHAR_INTERVAL_MS = 23;

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({
  lines,
  sceneTag,
  finalActionLabel,
  onComplete,
  onSkip,
  onLineChange,
  topVisual,
}) => {
  const { lang, setLang, text } = useLanguage();
  const d = text.dialogue;

  const [lineIndex, setLineIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [speechActive, setSpeechActive] = useState(false);
  const [audioEnglishOnly, setAudioEnglishOnly] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const typingTimerRef = useRef<number | null>(null);
  const speechSupported = voiceEngine.isSpeechSupported();

  const safeIndex = Math.max(0, Math.min(lines.length - 1, lineIndex));
  const current = lines[safeIndex];
  const fullText = current?.text ?? '';
  const isFinishedTyping = visibleChars >= fullText.length;
  const isLast = safeIndex === lines.length - 1;

  const onLineChangeRef = useRef(onLineChange);
  onLineChangeRef.current = onLineChange;

  useEffect(() => {
    onLineChangeRef.current?.(safeIndex);
  }, [safeIndex]);

  const stopAllMedia = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    voiceEngine.stopSpeech();
    setSpeechActive(false);
  }, []);

  // Limpiar voz narrada y temporizadores al desmontar
  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, [stopAllMedia]);

  // Efecto de escritura letra por letra + narración permanente automática (ES/EN)
  useEffect(() => {
    if (!current) return;

    setVisibleChars(0);
    setSpeechActive(false);
    voiceEngine.stopSpeech();

    const targetText = current.text;
    const voiceLang = audioEnglishOnly ? 'en' : lang;
    let cursor = 0;
    let usingSpeech = false;

    if (speechSupported) {
      setSpeechActive(true);
      usingSpeech = voiceEngine.speakLine(
        targetText,
        voiceLang,
        current.character,
        current.expression,
        current.voiceSeed ?? current.countryCode ?? current.speakerName,
        () => setSpeechActive(true),
        () => setSpeechActive(false),
      );
      if (!usingSpeech) {
        setSpeechActive(false);
      }
    }

    const timer = window.setInterval(() => {
      cursor += 1;
      setVisibleChars(cursor);

      // Respaldo con blips melódicos solo si el navegador no soporta Web Speech API
      if (!speechSupported && cursor <= targetText.length) {
        const ch = targetText[cursor - 1];
        voiceEngine.playCharBlip(
          current.character,
          ch,
          current.expression,
          current.voiceSeed ?? current.countryCode ?? current.speakerName,
        );
      }

      if (cursor >= targetText.length) {
        window.clearInterval(timer);
        if (typingTimerRef.current === timer) {
          typingTimerRef.current = null;
        }
      }
    }, CHAR_INTERVAL_MS);
    typingTimerRef.current = timer;

    return () => {
      window.clearInterval(timer);
      if (typingTimerRef.current === timer) {
        typingTimerRef.current = null;
      }
      voiceEngine.stopSpeech();
    };
  }, [current, lang, audioEnglishOnly, speechSupported, replayNonce]);

  const handleAdvance = useCallback(() => {
    if (!current) {
      stopAllMedia();
      onComplete();
      return;
    }

    // Si aún está escribiendo, muestra toda la línea al instante (avance rápido)
    if (visibleChars < current.text.length) {
      if (typingTimerRef.current !== null) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      setVisibleChars(current.text.length);
      return;
    }

    stopAllMedia();
    if (isLast) {
      onComplete();
    } else {
      setLineIndex((prev) => Math.min(lines.length - 1, prev + 1));
    }
  }, [current, visibleChars, isLast, lines.length, onComplete, stopAllMedia]);

  const handleSkipAll = useCallback(() => {
    stopAllMedia();
    if (onSkip) {
      onSkip();
    } else {
      onComplete();
    }
  }, [onSkip, onComplete, stopAllMedia]);

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setReplayNonce((n) => n + 1);
  };

  // Atajos: Espacio / Enter para avanzar rápido, Escape para saltar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSkipAll();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvance, handleSkipAll]);

  if (!current) return null;

  const isTalking = !isFinishedTyping || speechActive;
  const shownText = fullText.slice(0, visibleChars);

  return (
    <>
      {/* Sombra suave inferior que no tapa ni oscurece la barra superior */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-44 bg-gradient-to-t from-[#241108]/72 via-[#241108]/28 to-transparent"
      />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center justify-end gap-2 px-3 pb-2.5 pt-14 sm:px-6 sm:pb-4">
        {/* Escena visual opcional compacta encima de la caja (ej. bienvenida inicial) */}
        {topVisual && (
          <div className="pointer-events-auto flex w-full max-w-xl justify-center">
            {topVisual}
          </div>
        )}

        {/* Caja de diálogo compacta */}
        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-label={current.speakerName}
          className="pointer-events-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#f4b956] bg-[#fffcf5]/98 text-[#361c10] shadow-[0_18px_40px_rgba(32,14,6,0.46)]"
        >
          {/* Barra superior compacta del diálogo: personaje + controles de idioma/voz + Saltar */}
          <div className="flex items-center justify-between gap-1.5 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3 py-1.5 text-[#fff9ef] sm:px-4">
            <div className="flex min-w-0 items-center gap-1.5 text-xs">
              <span className="font-display truncate text-sm font-bold text-[#ffd54f]">
                {current.speakerName}
              </span>
              {current.speakerRole && (
                <>
                  <span aria-hidden="true" className="text-[#f4b956]/70">
                    ·
                  </span>
                  <span className="hidden truncate text-[11px] font-medium text-[#ffefd6] sm:inline">
                    {current.speakerRole}
                  </span>
                </>
              )}
              {sceneTag && !current.speakerRole && (
                <>
                  <span aria-hidden="true" className="text-[#f4b956]/70">
                    ·
                  </span>
                  <span className="hidden truncate text-[11px] font-medium text-[#ffefd6] sm:inline">
                    {sceneTag}
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {/* Toggle ES / EN de historia y subtítulos */}
              <div
                role="group"
                aria-label={text.langLabel}
                className="inline-flex items-center rounded-lg border border-[#f4ba54]/45 bg-[#3b1708]/75 p-0.5 text-[10px] font-extrabold leading-none"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (lang !== 'es') setLang('es');
                  }}
                  aria-pressed={lang === 'es'}
                  className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors ${
                    lang === 'es'
                      ? 'bg-[#ffd54f] text-[#3a1606]'
                      : 'text-[#ffefd6]/80 hover:text-white'
                  }`}
                >
                  ES
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (lang !== 'en') setLang('en');
                  }}
                  aria-pressed={lang === 'en'}
                  className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors ${
                    lang === 'en'
                      ? 'bg-[#ffd54f] text-[#3a1606]'
                      : 'text-[#ffefd6]/80 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Alternar voz narrada en inglés */}
              {speechSupported && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAudioEnglishOnly((prev) => !prev);
                  }}
                  aria-pressed={audioEnglishOnly}
                  title={
                    lang === 'en'
                      ? 'Toggle English voice narration'
                      : 'Alternar audio en inglés'
                  }
                  className={`flex h-6.5 cursor-pointer items-center rounded-lg border px-1.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                    audioEnglishOnly
                      ? 'border-[#14b8a6] bg-[#0f766e] text-white'
                      : 'border-[#f4ba54]/45 bg-[#fffaf0]/15 text-[#ffefd6] hover:bg-[#fffaf0]/25'
                  }`}
                >
                  {audioEnglishOnly ? 'Audio EN' : lang === 'en' ? 'Voice EN' : 'Voz ES'}
                </button>
              )}

              {/* Botón de altavoz para repetir la frase */}
              <button
                type="button"
                onClick={handleReplay}
                className="flex h-6.5 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 text-[10.5px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25 whitespace-nowrap"
                title={d.replayAria}
                aria-label={d.replayAria}
              >
                <Volume2 className="h-3 w-3 shrink-0 text-[#ffd54f]" />
                <span className="hidden sm:inline">{d.replayBtn}</span>
              </button>

              {/* Saltar diálogo */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSkipAll();
                }}
                className="flex h-6.5 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 text-[10.5px] font-bold text-[#ffefd6] transition-colors hover:bg-[#fffaf0]/25 hover:text-white whitespace-nowrap"
                title={d.skipBtn}
              >
                <SkipForward className="h-3 w-3 shrink-0" />
                <span>{d.skipBtn}</span>
              </button>
            </div>
          </div>

          {/* Cuerpo interactivo: clic o toque avanza rápido */}
          <div
            onClick={handleAdvance}
            className="flex cursor-pointer items-center gap-3 px-3 py-2.5 select-none sm:gap-4 sm:px-4 sm:py-3"
          >
            {/* Retrato expresivo animado con rebote al cambiar de personaje */}
            <AnimatePresence mode="wait">
              <CharacterPortrait
                key={`${current.character}_${current.countryCode ?? ''}_${current.expression}_${safeIndex}`}
                kind={current.character}
                expression={current.expression}
                isTalking={isTalking}
                countryCode={current.countryCode}
                rivalPalette={current.rivalPalette}
                size="md"
                animateEntrance
              />
            </AnimatePresence>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <p className="bakery-scroll max-h-[78px] min-h-[44px] overflow-y-auto text-xs font-medium leading-relaxed text-[#42200f] sm:text-sm">
                {shownText}
                {!isFinishedTyping && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-[#ee5a4f] align-middle"
                  />
                )}
              </p>

              {/* Pie compacto: progreso + botón de continuar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {lines.map((ln, idx) => (
                      <span
                        key={ln.id}
                        className={`h-1.5 rounded-full transition-all duration-150 ${
                          idx === safeIndex
                            ? 'w-5 bg-[#ee5a4f]'
                            : idx < safeIndex
                              ? 'w-2 bg-[#14b8a6]'
                              : 'w-2 bg-[#e8caa0]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="hidden text-[11px] font-semibold text-[#8c5a34] sm:inline">
                    {isFinishedTyping ? d.tapToContinue : d.tapToFastForward}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAdvance();
                  }}
                  className={`flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3.5 py-1 text-xs font-bold shadow-xs transition-all whitespace-nowrap ${
                    isLast && isFinishedTyping
                      ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] text-white hover:from-[#1ad18c] hover:to-[#058c65]'
                      : 'bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] text-[#3f1a06] hover:from-[#ffe277] hover:to-[#f09b1d]'
                  }`}
                >
                  <span>
                    {!isFinishedTyping
                      ? d.fastForwardBtn
                      : isLast
                        ? finalActionLabel ?? d.finishBtn
                        : d.nextBtn}
                  </span>
                  {isLast && isFinishedTyping ? (
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </>
  );
};

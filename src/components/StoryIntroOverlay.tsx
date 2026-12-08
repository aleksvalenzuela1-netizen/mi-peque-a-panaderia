/**
 * @file StoryIntroOverlay.tsx
 * @description Secuencia cinematográfica de apertura en 2 escenas encadenadas
 * (`intro_miga_mia.mp4` -> `escena2_miga_mia.mp4`), ajustada estrictamente a 100dvh
 * sin scroll vertical. Mantiene pausado el reloj de 24h durante ambas escenas, incluye
 * controles "SALTAR / SKIP", "SIGUIENTE / NEXT" y selector ES / EN, y libera el elemento
 * <video> (`src = ''`, `load()`) al finalizar o saltar para mantener 60fps en Android.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';

interface StoryIntroOverlayProps {
  playerName?: string;
  onContinue: () => void;
  onSkip: () => void;
}

interface IntroVideoScene {
  id: string;
  src: string;
  titleEs: string;
  titleEn: string;
  hasDualBuiltInCaptions?: boolean;
}

const INTRO_SCENES: IntroVideoScene[] = [
  {
    id: 'opening_bakery',
    src: './assets/aistudio/intro_miga_mia.mp4_60f68d4d.mp4',
    titleEs: 'Escena 1 de 2 · Gran Apertura',
    titleEn: 'Scene 1 of 2 · Grand Opening',
  },
  {
    id: 'night_thief_tease',
    src: './assets/aistudio/escena2_miga_mia.mp4_28979601.mp4',
    titleEs: 'Escena 2 de 2 · Sombra en la Noche',
    titleEn: 'Scene 2 of 2 · Shadow in the Night',
    hasDualBuiltInCaptions: true,
  },
];

interface SubtitleCue {
  start: number;
  end: number;
  es: string;
  en: string;
}

const SCENE_1_SUBTITLE_CUES: SubtitleCue[] = [
  {
    start: 0,
    end: 1.6,
    es: '¡Por fin lo logramos!',
    en: 'We finally made it!',
  },
  {
    start: 1.6,
    end: 4.9,
    es: 'Después de meses de trabajo, Miga Mía abre sus puertas.',
    en: 'After months of hard work, Miga Mía opens its doors.',
  },
  {
    start: 4.9,
    end: 7.35,
    es: 'El aroma a pan fresco ya se siente.',
    en: 'The aroma of fresh bread is already in the air.',
  },
  {
    start: 7.35,
    end: 30,
    es: 'Pero esto apenas comienza.',
    en: 'But this is only the beginning.',
  },
];

export const StoryIntroOverlay: React.FC<StoryIntroOverlayProps> = ({
  playerName,
  onContinue,
  onSkip,
}) => {
  const { lang, setLang, text } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const releasedRef = useRef(false);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(9);
  const [videoMuted, setVideoMuted] = useState<boolean>(() => soundEngine.isMuted());
  const videoMutedRef = useRef(videoMuted);
  videoMutedRef.current = videoMuted;

  const currentScene = INTRO_SCENES[sceneIndex] ?? INTRO_SCENES[0];
  const isLastScene = sceneIndex >= INTRO_SCENES.length - 1;

  const releaseVideo = useCallback(() => {
    if (releasedRef.current) return;
    releasedRef.current = true;
    soundEngine.setExternalMediaActive(false);

    const video = videoRef.current;
    if (video) {
      try {
        video.pause();
        video.removeAttribute('src');
        video.src = '';
        video.load();
      } catch {
        // Ignorar errores de limpieza en navegadores móviles
      }
    }
  }, []);

  const handleFinish = useCallback(() => {
    releaseVideo();
    onContinue();
  }, [onContinue, releaseVideo]);

  const handleSkip = useCallback(() => {
    releaseVideo();
    onSkip();
  }, [onSkip, releaseVideo]);

  const handleNextScene = useCallback(() => {
    if (!isLastScene) {
      setCurrentTime(0);
      setDuration(9);
      setSceneIndex((prev) => Math.min(INTRO_SCENES.length - 1, prev + 1));
    } else {
      handleFinish();
    }
  }, [handleFinish, isLastScene]);

  // Silenciar música ambiental mientras suenan los videos de apertura y liberar al desmontar
  useEffect(() => {
    releasedRef.current = false;
    soundEngine.setExternalMediaActive(true);
    return () => {
      releaseVideo();
    };
  }, [releaseVideo]);

  // Reproducir automáticamente cada escena al cambiar sceneIndex (1 -> 2)
  useEffect(() => {
    if (releasedRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    setCurrentTime(0);
    setDuration(9);

    try {
      video.src = currentScene.src;
      video.muted = videoMutedRef.current;
      video.load();
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Respaldo automático en caso de restricción de autoplay con audio en móvil
          if (!releasedRef.current && videoRef.current) {
            videoRef.current.muted = true;
            setVideoMuted(true);
            videoRef.current.play().catch(() => {});
          }
        });
      }
    } catch {
      // Ignorar errores transitorios y permitir avanzar con SIGUIENTE / SALTAR
    }
  }, [currentScene.src]);

  // Atajo de teclado Escape para saltar toda la secuencia de apertura
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleSkip]);

  const handleToggleVideoMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !videoMuted;
    video.muted = nextMuted;
    setVideoMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video.play().catch(() => {});
    }
  };

  const activeCue = useMemo(() => {
    return (
      SCENE_1_SUBTITLE_CUES.find(
        (cue) => currentTime >= cue.start && currentTime < cue.end,
      ) ?? SCENE_1_SUBTITLE_CUES[SCENE_1_SUBTITLE_CUES.length - 1]
    );
  }, [currentTime]);

  const progressPct = Math.max(
    0,
    Math.min(100, (currentTime / Math.max(1, duration)) * 100),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Opening Story' : 'Historia de Apertura'}
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#110804] text-[#fff9ef] select-none"
    >
      {/* Barra superior compacta: escena actual, ES/EN, sonido, Siguiente y Saltar */}
      <div
        className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/55 to-transparent py-2 sm:py-2.5"
        style={{
          paddingTop: 'max(0.5rem, var(--sat))',
          paddingLeft: 'max(0.75rem, var(--sal))',
          paddingRight: 'max(0.75rem, var(--sar))',
        }}
      >
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-[#ffe8ba]">
          <span className="truncate font-bold text-[#ffd54f]">
            {lang === 'en' ? currentScene.titleEn : currentScene.titleEs}
          </span>
          {playerName && (
            <>
              <span aria-hidden="true" className="hidden text-white/45 sm:inline">
                ·
              </span>
              <span className="hidden truncate text-[#fff3d6] sm:inline">
                {playerName}
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Selector de idioma y subtítulos ES / EN */}
          <div
            role="group"
            aria-label={text.langLabel}
            className="inline-flex items-center rounded-lg border border-white/25 bg-black/55 p-0.5 text-[11px] font-bold leading-none"
          >
            <button
              type="button"
              onClick={() => {
                if (lang !== 'es') setLang('es');
              }}
              aria-pressed={lang === 'es'}
              className={`min-h-[30px] cursor-pointer rounded-md px-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                lang === 'es'
                  ? 'bg-[#ffd54f] text-[#3a1606]'
                  : 'text-white/80 hover:text-white'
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
              className={`min-h-[30px] cursor-pointer rounded-md px-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-[#ffd54f] text-[#3a1606]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          {/* Botón rápido de sonido del video */}
          <button
            type="button"
            onClick={handleToggleVideoMute}
            aria-label={
              videoMuted
                ? lang === 'en'
                  ? 'Unmute video'
                  : 'Activar sonido'
                : lang === 'en'
                  ? 'Mute video'
                  : 'Silenciar video'
            }
            title={
              videoMuted
                ? lang === 'en'
                  ? 'Unmute video'
                  : 'Activar sonido'
                : lang === 'en'
                  ? 'Mute video'
                  : 'Silenciar video'
            }
            className="flex min-h-[36px] min-w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-black/55 px-2 text-[#ffd54f] transition-colors hover:bg-white/15"
          >
            {videoMuted ? (
              <VolumeX className="h-4 w-4 shrink-0" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" />
            )}
          </button>

          {/* Botón Siguiente para pasar a la Escena 2 o comenzar al terminar */}
          <button
            type="button"
            onClick={handleNextScene}
            className="flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#2dd4bf]/70 bg-gradient-to-b from-[#16be7e] to-[#047857] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.97] whitespace-nowrap sm:text-xs"
          >
            <span>
              {isLastScene
                ? lang === 'en'
                  ? 'Open Bakery'
                  : 'Abrir local'
                : lang === 'en'
                  ? 'Next'
                  : 'Siguiente'}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>

          {/* Botón Saltar para ir directo al mostrador */}
          <button
            type="button"
            onClick={handleSkip}
            className="flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#ffd54f]/70 bg-gradient-to-b from-[#ffbe42] to-[#e47924] px-3 py-1.5 text-[11px] font-extrabold text-[#2b1105] shadow-md transition-transform hover:scale-[1.02] active:scale-[0.97] whitespace-nowrap sm:text-xs"
          >
            <SkipForward className="h-3.5 w-3.5 shrink-0" />
            <span>{lang === 'en' ? 'Skip' : 'Saltar'}</span>
          </button>
        </div>
      </div>

      {/* Contenedor central de video estrictamente contenido en 100dvh sin recortes */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-1 sm:px-3">
        <div className="relative flex h-full w-full max-w-6xl items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            autoPlay
            preload="auto"
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) {
                setDuration(d);
              }
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            onEnded={handleNextScene}
            onError={handleNextScene}
            className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
          />

          {/* Subtítulos en inglés sincronizados para Escena 1 (Escena 2 ya incluye texto ES + EN en cuadro) */}
          {!currentScene.hasDualBuiltInCaptions && lang === 'en' && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3 sm:bottom-5"
            >
              <p
                className="max-w-2xl rounded-lg bg-black/90 px-4 py-2 text-center text-sm font-bold leading-snug text-white shadow-lg sm:text-base"
                style={{ textWrap: 'balance' }}
              >
                {activeCue.en}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Barra discreta de progreso inferior con indicador de Escena 1 -> 2 */}
      <div
        className="relative z-20 shrink-0 pt-1.5 sm:px-6"
        style={{
          paddingBottom: 'max(0.625rem, var(--sab))',
          paddingLeft: 'max(0.75rem, var(--sal))',
          paddingRight: 'max(0.75rem, var(--sar))',
        }}
      >
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3">
          <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
            {INTRO_SCENES.map((sc, idx) => (
              <span
                key={sc.id}
                className={`h-1.5 rounded-full transition-all duration-150 ${
                  idx === sceneIndex
                    ? 'w-5 bg-[#ffd54f]'
                    : idx < sceneIndex
                      ? 'w-2.5 bg-[#16be7e]'
                      : 'w-2.5 bg-white/25'
                }`}
              />
            ))}
          </div>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ffd54f] to-[#f97316] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-white/75">
            {Math.min(Math.ceil(currentTime), Math.ceil(duration))}s / {Math.ceil(duration)}s
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * @file LoadingScreen.tsx
 * @description Sistema unificado de pantallas de carga de bajo consumo para "Miga Mía"
 * con 3 modos específicos:
 *  - 'initial' (~5s): Portada de estudio con el Maestro Panadero central bajo luz dorada,
 *    rodeado por un elenco de 28 personajes en 3 capas de profundidad, título "Miga Mía",
 *    insignia "Creado por Aleks Valenzuela", barra de progreso con % y consejos rápidos.
 *  - 'transition' (~3s): Transición cálida con barra de progreso y mensaje breve.
 *  - 'account' (~2.5s): Acceso a cuenta indicando carga de texturas 3D y datos de partida.
 * Usa solo transform y opacity en CSS, se ajusta estrictamente a 100dvh sin scroll vertical
 * y se desmonta por completo al terminar para cero consumo en segundo plano.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Sparkles, UserCheck, Wheat } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { GraphicsSettings } from '../types/bakery';
import { LoadingHeroScene } from './LoadingHeroScene';

export type LoadingScreenMode = 'initial' | 'account' | 'transition';

interface LoadingScreenProps {
  mode: LoadingScreenMode;
  sceneReady: boolean;
  graphicsSettings: GraphicsSettings;
  accountLabel?: string;
  onReveal?: () => void;
  onFinished: () => void;
}

const MODE_TIMINGS: Record<
  LoadingScreenMode,
  { minDisplayMs: number; safetyMaxMs: number; holdAtFullMs: number; fadeMs: number }
> = {
  // ~5.0s total (4580ms carga + 120ms en 100% + 300ms fade-out)
  initial: { minDisplayMs: 4580, safetyMaxMs: 5400, holdAtFullMs: 120, fadeMs: 300 },
  // ~3.0s total (2600ms carga + 100ms en 100% + 300ms fade-out)
  transition: { minDisplayMs: 2600, safetyMaxMs: 3200, holdAtFullMs: 100, fadeMs: 300 },
  // ~2.5s total (2100ms carga + 100ms en 100% + 300ms fade-out)
  account: { minDisplayMs: 2100, safetyMaxMs: 2700, holdAtFullMs: 100, fadeMs: 300 },
};

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  mode,
  sceneReady,
  graphicsSettings,
  accountLabel,
  onReveal,
  onFinished,
}) => {
  const { text } = useLanguage();
  const t = text.loading;
  const titleName = text.title.gameName;

  const isLowSpec =
    graphicsSettings.quality === 'low' || !graphicsSettings.particlesEnabled;

  const [progress, setProgress] = useState(4);
  const [fadingOut, setFadingOut] = useState(false);
  const [tipIndex, setTipIndex] = useState(() =>
    Math.floor(Math.random() * Math.max(1, t.tips.length)),
  );

  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    const timing = MODE_TIMINGS[mode];
    const startTs = performance.now();
    let finishedTriggered = false;
    let fadeTimerId: number | null = null;
    let unmountTimerId: number | null = null;

    const completeNow = () => {
      if (finishedTriggered) return;
      finishedTriggered = true;
      window.clearInterval(intervalId);
      setProgress(100);
      fadeTimerId = window.setTimeout(() => {
        onRevealRef.current?.();
        setFadingOut(true);
        unmountTimerId = window.setTimeout(() => {
          onFinishedRef.current();
        }, timing.fadeMs);
      }, timing.holdAtFullMs);
    };

    const intervalId = window.setInterval(() => {
      const elapsed = performance.now() - startTs;
      const readyForFinish =
        mode === 'initial'
          ? (sceneReadyRef.current && elapsed >= timing.minDisplayMs) ||
            elapsed >= timing.safetyMaxMs
          : elapsed >= timing.minDisplayMs;

      if (readyForFinish) {
        completeNow();
        return;
      }

      const ratio = Math.min(1, elapsed / timing.minDisplayMs);
      // Curva suave 4% -> 95% acorde al tiempo real transcurrido
      const eased = 1 - Math.pow(1 - ratio, 1.5);
      const nextVal = Math.min(95, 4 + eased * 91);
      setProgress(nextVal);
    }, 50);

    const tipIntervalId = window.setInterval(() => {
      setTipIndex((idx) => (idx + 1) % Math.max(1, t.tips.length));
    }, 2350);

    return () => {
      window.clearInterval(intervalId);
      window.clearInterval(tipIntervalId);
      if (fadeTimerId !== null) window.clearTimeout(fadeTimerId);
      if (unmountTimerId !== null) window.clearTimeout(unmountTimerId);
    };
  }, [mode, t.tips.length]);

  const roundedPct = Math.min(100, Math.round(progress));

  const stageLabel = useMemo(() => {
    if (mode === 'account') {
      if (roundedPct >= 97) return t.accountStageReady;
      if (roundedPct >= 66) return t.accountStage3;
      if (roundedPct >= 32) return t.accountStage2;
      return t.accountStage1;
    }
    if (mode === 'transition') {
      if (roundedPct >= 96) return t.transitionStage3;
      if (roundedPct >= 48) return t.transitionStage2;
      return t.transitionStage1;
    }
    if (roundedPct >= 97) return t.stageReady;
    if (roundedPct >= 68) return t.stageNeighborhood;
    if (roundedPct >= 34) return t.stageDisplay;
    return t.stageOven;
  }, [mode, roundedPct, t]);

  const currentTip = t.tips[tipIndex % Math.max(1, t.tips.length)] ?? '';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={titleName}
      className={`fixed inset-0 z-50 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-3 py-2.5 text-[#fff9ef] select-none transition-opacity duration-300 ease-out ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #8c441c 0%, #4d210d 52%, #1e0b04 100%)',
      }}
    >
      {/* Luz dorada cálida plana sin filtros de desenfoque GPU */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 74% 48% at 50% 36%, rgba(255, 214, 118, 0.22) 0%, rgba(242, 148, 56, 0.06) 54%, rgba(255, 206, 112, 0) 76%)',
        }}
      />

      {/* Marco ornamental sutil de portada de estudio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[#ffd875]/18 sm:inset-4"
      />

      <div
        className={`relative flex max-h-full w-full flex-col items-center justify-between text-center ${
          mode === 'initial' ? 'max-w-[500px] gap-1.5 sm:gap-2' : 'max-w-[390px] justify-center'
        }`}
      >
        {mode === 'initial' ? (
          <>
            {/* Encabezado de estudio: Título "Miga Mía" + insignia de autor */}
            <div className="flex flex-col items-center">
              <div className="mb-0.5 inline-flex items-center gap-1.5 rounded-full border border-[#ffd875]/40 bg-[#2c1106]/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#ffe294] uppercase shadow-xs">
                <Wheat className="h-3 w-3 text-[#ffd15c]" />
                <span>Artisan Bakery World</span>
                <Sparkles className="h-3 w-3 text-[#ffd15c]" />
              </div>

              <h1
                className="font-display text-3xl font-extrabold tracking-tight text-[#fff9ef] sm:text-4xl [@media(max-height:580px)]:text-2xl"
                style={{
                  textWrap: 'balance',
                  textShadow:
                    '0 3px 0 #52200B, 0 6px 16px rgba(18, 6, 2, 0.72)',
                }}
              >
                {titleName}
              </h1>

              {/* Insignia limpia de crédito del creador */}
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-[#f5c068]/45 bg-gradient-to-r from-[#3a1709] via-[#52220e] to-[#3a1709] px-3 py-0.5 shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffd56b]" />
                <span className="text-[11px] font-bold tracking-wide text-[#ffe08c] sm:text-xs">
                  {text.title.creatorCredit}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffd56b]" />
              </div>
            </div>

            {/* Escenario de portada: Maestro Panadero central + 28 personajes en 3 niveles */}
            <div className="relative flex w-full flex-col items-center rounded-2xl border border-[#f7c56e]/30 bg-gradient-to-b from-[#3d190b]/70 via-[#2a1006]/80 to-[#1f0b04]/90 px-2 pt-1.5 pb-1 shadow-[0_14px_32px_rgba(15,5,2,0.55)]">
              <LoadingHeroScene isLowSpec={isLowSpec} />

              <p className="mt-0.5 max-w-[430px] text-[10.5px] font-medium leading-tight text-[#fbd9a3]/92 sm:text-[11px] [@media(max-height:540px)]:hidden">
                {t.initialRosterNote}
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Emblema compacto cálido para carga de cuenta (~2.5s) y transición estándar (~3s) */}
            <div className="relative mb-3.5 flex items-center justify-center [@media(max-height:540px)]:mb-2">
              {!isLowSpec && (
                <div
                  aria-hidden="true"
                  className="bakery-warm-glow pointer-events-none absolute h-24 w-24 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255, 211, 105, 0.34) 0%, rgba(244, 138, 55, 0.08) 56%, rgba(244, 138, 55, 0) 74%)',
                  }}
                />
              )}

              <div
                className={`relative flex h-18 w-18 items-center justify-center rounded-full border-2 border-[#ffe9b3] bg-gradient-to-b from-[#fff8e4] via-[#ffd773] to-[#e48628] shadow-[0_12px_26px_rgba(24,8,2,0.45)] sm:h-20 sm:w-20 [@media(max-height:540px)]:h-14 [@media(max-height:540px)]:w-14 ${
                  isLowSpec ? '' : 'bakery-emblem-float'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1.5 rounded-full border border-[#fff7dc]/80"
                />
                {mode === 'account' ? (
                  <div className="relative flex items-center justify-center text-[#5c260a]">
                    <UserCheck className="h-8 w-8 stroke-[2.2] [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6" />
                  </div>
                ) : (
                  <svg
                    width="38"
                    height="38"
                    viewBox="0 0 48 48"
                    fill="none"
                    aria-hidden="true"
                    className="relative [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7"
                  >
                    <path
                      d="M10 29C10 21.5 16.2 16 24 16C31.8 16 38 21.5 38 29C38 32.3 35.4 34.5 32 34.5H16C12.6 34.5 10 32.3 10 29Z"
                      fill="#8C3B16"
                    />
                    <path
                      d="M12.5 28.5C12.5 22.8 17.6 18.4 24 18.4C30.4 18.4 35.5 22.8 35.5 28.5C35.5 30.8 33.8 32.2 31.4 32.2H16.6C14.2 32.2 12.5 30.8 12.5 28.5Z"
                      fill="#D97426"
                    />
                    <path
                      d="M19 21.5L17 26.5M24.5 20.5L23 26.5M30 21.8L28.5 26.5"
                      stroke="#FFE9B5"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <span className="absolute -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#fff8e4] bg-[#4e210e] text-[#ffd86b] shadow-xs">
                  {mode === 'account' ? (
                    <Layers className="h-3.5 w-3.5" />
                  ) : (
                    <Wheat className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            <h2
              className="font-display text-xl font-bold tracking-tight text-[#fff9ef] sm:text-2xl [@media(max-height:540px)]:text-lg"
              style={{
                textWrap: 'balance',
                textShadow: '0 2px 10px rgba(24, 8, 2, 0.55)',
              }}
            >
              {mode === 'account' ? t.accountTitle : t.transitionTitle}
            </h2>

            <p className="mt-1 text-xs font-medium text-[#fbd9a3] sm:text-sm">
              {mode === 'account' && accountLabel ? (
                <>
                  <span className="font-bold text-[#ffd875]">{accountLabel}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{t.accountSubtitle}</span>
                </>
              ) : mode === 'account' ? (
                t.accountSubtitle
              ) : (
                t.transitionSubtitle
              )}
            </p>
          </>
        )}

        {/* Panel inferior de progreso (transform: scaleX) + porcentaje + consejo breve */}
        <div
          className={`w-full ${
            mode === 'initial'
              ? 'max-w-[460px] rounded-xl border border-[#f5c068]/30 bg-[#220d05]/90 px-3.5 py-2 shadow-md'
              : 'mt-3.5 max-w-[360px] [@media(max-height:540px)]:mt-2'
          }`}
        >
          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-[#ffe8c2]">
              {stageLabel}
            </span>
            <span className="font-mono-tabular shrink-0 rounded bg-[#3a1709] px-1.5 py-0.5 text-xs font-extrabold text-[#ffd86b] border border-[#f5c068]/30">
              {roundedPct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={roundedPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 w-full overflow-hidden rounded-full border border-[#f5c068]/45 bg-[#160702] p-0.5"
          >
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#e88524] via-[#ffd25a] to-[#28c9ae] transition-transform duration-100 ease-out"
              style={{
                transform: `scaleX(${Math.max(0.03, roundedPct / 100)})`,
              }}
            />
          </div>

          {/* Consejo rápido de panadería (presente en carga inicial y transición) */}
          {mode !== 'account' && (
            <div className="mt-1.5 border-t border-[#f5c068]/20 pt-1.5 text-left">
              <p className="line-clamp-2 text-[11px] leading-snug text-[#f7dbb0]/95 sm:text-xs">
                <span className="font-bold text-[#ffd56b]">{t.tipLabel}:</span>{' '}
                <span>{currentTip}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

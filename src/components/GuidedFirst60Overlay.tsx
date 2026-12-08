/**
 * @file GuidedFirst60Overlay.tsx
 * @description Micro-guía no invasiva para los primeros ~60 segundos del Turno 1 de una partida nueva.
 * Muestra el siguiente paso claro (hornear, exhibir en vitrina, cobrar y limpiar/revisar)
 * junto con una flecha sutil 3D en el escenario, desapareciendo automáticamente al completarse o al omitir.
 */

import React from 'react';
import { ArrowRight, CheckCircle2, Coins, Droplets, Flame, Store, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type GuidedFirst60Step = 'bake' | 'display' | 'collect' | 'clean';

interface GuidedFirst60OverlayProps {
  currentStep: GuidedFirst60Step | null;
  completedCount: number;
  remainingSeconds: number;
  totalWindowSeconds: number;
  completedBanner: boolean;
  batchReadyToPull: boolean;
  bakeryIsOpen: boolean;
  onActionStep: (step: GuidedFirst60Step) => void;
  onDismiss: () => void;
}

const STEP_ORDER: GuidedFirst60Step[] = ['bake', 'display', 'collect', 'clean'];

export const GuidedFirst60Overlay: React.FC<GuidedFirst60OverlayProps> = ({
  currentStep,
  completedCount,
  remainingSeconds,
  totalWindowSeconds,
  completedBanner,
  batchReadyToPull,
  bakeryIsOpen,
  onActionStep,
  onDismiss,
}) => {
  const { lang } = useLanguage();

  if (completedBanner) {
    return (
      <div
        className="pointer-events-none fixed left-2 z-20 flex max-w-[270px] items-center gap-2 rounded-xl border-2 border-[#34d399]/85 bg-[#064e3b]/95 px-3 py-2 text-[#ecfdf5] shadow-lg sm:max-w-[310px]"
        style={{
          top: 'calc(66px + var(--sat))',
          left: 'max(0.5rem, var(--sal))',
        }}
        role="status"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6ee7b7]" />
        <div className="min-w-0">
          <div className="text-[11px] font-black leading-tight">
            {lang === 'en' ? 'First shift mastered!' : '¡Primeros pasos listos!'}
          </div>
          <div className="text-[9.5px] font-semibold text-[#a7f3d0]">
            {lang === 'en'
              ? 'Your bakery is running smoothly at your own pace.'
              : 'Tu panadería ya marcha sobre ruedas. ¡A tu ritmo!'}
          </div>
        </div>
      </div>
    );
  }

  if (!currentStep) return null;

  const stepIndex = Math.max(0, STEP_ORDER.indexOf(currentStep));
  const timerPct = Math.max(
    0,
    Math.min(100, (remainingSeconds / Math.max(1, totalWindowSeconds)) * 100),
  );

  const stepCopy: Record<
    GuidedFirst60Step,
    {
      title: string;
      hint: string;
      cta: string;
      icon: React.ReactNode;
    }
  > = {
    bake: {
      title:
        lang === 'en'
          ? '1/4 · Bake your first tray'
          : '1/4 · Hornea tu primera tanda',
      hint:
        lang === 'en'
          ? 'Tap the oven or press Bake to start a batch.'
          : 'Toca el horno 3D o pulsa Ir al horno para hornear.',
      cta: lang === 'en' ? 'Open Oven' : 'Ir al horno',
      icon: <Flame className="h-3.5 w-3.5 text-[#fb923c]" />,
    },
    display: {
      title:
        lang === 'en'
          ? '2/4 · Fill the display case'
          : '2/4 · Exhibe en vitrina',
      hint: batchReadyToPull
        ? lang === 'en'
          ? 'Tray ready! Pull it now into the showcase.'
          : '¡Charola lista! Sácala del horno para exhibirla.'
        : lang === 'en'
          ? 'Once baked, fresh bread fills your glass showcase.'
          : 'Al salir del horno, el pan lucirá en tu vitrina.',
      cta: batchReadyToPull
        ? lang === 'en'
          ? 'Pull Tray'
          : 'Sacar charola'
        : lang === 'en'
          ? 'View Showcase'
          : 'Ver vitrina',
      icon: <Store className="h-3.5 w-3.5 text-[#facc15]" />,
    },
    collect: {
      title:
        lang === 'en'
          ? '3/4 · Ring up your first sale'
          : '3/4 · Cobra tu primera venta',
      hint: !bakeryIsOpen
        ? lang === 'en'
          ? 'Open the bakery so customers enter and pay at the counter.'
          : 'Abre el local para recibir clientes y cobrar en caja.'
        : lang === 'en'
          ? 'Serve a customer or tap the cash stack on the counter.'
          : 'Atiende o toca el efectivo que dejan en el mostrador.',
      cta: !bakeryIsOpen
        ? lang === 'en'
          ? 'Open Bakery'
          : 'Abrir local'
        : lang === 'en'
          ? 'Go to Counter'
          : 'Ir a caja',
      icon: <Coins className="h-3.5 w-3.5 text-[#4ade80]" />,
    },
    clean: {
      title:
        lang === 'en'
          ? '4/4 · Clean & inspect salon'
          : '4/4 · Limpia o revisa el salón',
      hint:
        lang === 'en'
          ? 'Keep floor & tables spotless to protect your stars.'
          : 'Revisa el piso y mesas para proteger tu reputación.',
      cta: lang === 'en' ? 'Clean / Check' : 'Revisar / Limpiar',
      icon: <Droplets className="h-3.5 w-3.5 text-[#2dd4bf]" />,
    },
  };

  const active = stepCopy[currentStep];

  return (
    <aside
      aria-label={lang === 'en' ? 'Quick start guide' : 'Guía rápida inicial'}
      className="pointer-events-none fixed z-20 max-w-[264px] sm:max-w-[292px]"
      style={{
        top: 'calc(66px + var(--sat))',
        left: 'max(0.5rem, var(--sal))',
      }}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="pointer-events-auto relative overflow-hidden rounded-xl border border-[#f4ba54]/75 bg-[#29130a]/95 px-2.5 py-2 text-[#fff7e6] shadow-lg"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#f4ba54]/45 bg-[#3f1e10]">
              {active.icon}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[10.5px] font-black leading-tight text-[#fef3c7]">
                {active.title}
              </div>
              <div className="text-[9px] font-bold text-[#fed7aa]/85">
                {lang === 'en'
                  ? `Quick start · ${completedCount}/4 · ${Math.ceil(remainingSeconds)}s`
                  : `Primeros 60s · ${completedCount}/4 · ${Math.ceil(remainingSeconds)}s`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="flex h-6 shrink-0 cursor-pointer items-center gap-0.5 rounded-md border border-[#f4ba54]/30 bg-[#3d1c0e] px-1.5 text-[9px] font-extrabold text-[#fde68a] transition-colors hover:bg-[#542815]"
            title={lang === 'en' ? 'Skip quick guide' : 'Omitir guía rápida'}
          >
            <span>{lang === 'en' ? 'Skip' : 'Omitir'}</span>
            <X className="h-2.5 w-2.5" />
          </button>
        </div>

        <p className="mt-1.5 text-[10px] leading-snug text-[#ffedd5]/90">
          {active.hint}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2">
          {/* Indicador compacto de 4 pasos */}
          <div className="flex items-center gap-1" aria-hidden="true">
            {STEP_ORDER.map((st, idx) => {
              const isDone = idx < stepIndex;
              const isCurr = idx === stepIndex;
              return (
                <span
                  key={st}
                  className={`h-1.5 rounded-full transition-all ${
                    isDone
                      ? 'w-3 bg-[#34d399]'
                      : isCurr
                        ? 'w-5 bg-[#fbbf24]'
                        : 'w-2.5 bg-[#ffffff]/25'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onActionStep(currentStep)}
            className="flex min-h-[26px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-2.5 py-1 text-[10px] font-black text-white shadow-2xs transition-transform hover:brightness-110 active:scale-95"
          >
            <span>{active.cta}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div
          aria-hidden="true"
          className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-white/15"
        >
          <div
            className="h-full bg-[#fbbf24] transition-[width] duration-300"
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </div>
    </aside>
  );
};

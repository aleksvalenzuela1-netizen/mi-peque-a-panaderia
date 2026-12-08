/**
 * @file FirstPersonOverlay.tsx
 * @description Ventana discreta que se abre automáticamente al activar el modo
 * Primera Persona (velocidad 1x) dentro de la panadería, con opciones de perspectiva,
 * pad táctil/ratón para caminar y girar, y botón directo para volver a vista isométrica.
 */

import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Footprints,
  LogOut,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type FirstPersonPerspective = 'eye' | 'wide' | 'low';

interface FirstPersonOverlayProps {
  perspective: FirstPersonPerspective;
  minimized: boolean;
  onChangePerspective: (perspective: FirstPersonPerspective) => void;
  onRecenterView: () => void;
  onSetMoveInput: (forward: number, right: number, turn: number) => void;
  onToggleMinimize: () => void;
  onExit: () => void;
}

export const FirstPersonOverlay: React.FC<FirstPersonOverlayProps> = ({
  perspective,
  minimized,
  onChangePerspective,
  onRecenterView,
  onSetMoveInput,
  onToggleMinimize,
  onExit,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const onSetMoveInputRef = useRef(onSetMoveInput);
  onSetMoveInputRef.current = onSetMoveInput;

  const stopMove = () => {
    onSetMoveInputRef.current(0, 0, 0);
  };

  useEffect(() => {
    const handleBlur = () => {
      onSetMoveInputRef.current(0, 0, 0);
    };
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      onSetMoveInputRef.current(0, 0, 0);
    };
  }, []);

  const holdBtnHandlers = (forward: number, right: number, turn: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onSetMoveInput(forward, right, turn);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      stopMove();
    },
    onPointerCancel: () => stopMove(),
    onLostPointerCapture: () => stopMove(),
    onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.buttons === 0) stopMove();
    },
  });

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  if (minimized) {
    return (
      <div
        className="pointer-events-auto fixed z-20 flex items-center gap-1 rounded-xl border border-[#f4ba54]/80 bg-[#3a190a]/95 px-2 py-1 text-[#fff9ef] shadow-lg"
        style={{
          bottom: 'calc(3.25rem + var(--sab))',
          right: 'max(0.5rem, var(--sar))',
          maxWidth: 'calc(100vw - 1rem - var(--sal) - var(--sar))',
        }}
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
      >
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-[#ffd54f] transition-transform hover:bg-white/10 active:scale-95 sm:min-h-[28px] sm:px-1.5 sm:py-0.5 sm:text-[10px]"
          title={isEn ? 'Open walk controls' : 'Abrir controles de recorrido'}
        >
          <Footprints strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
          <span>{isEn ? 'Walk Controls' : 'Controles de paseo'}</span>
          <ChevronUp strokeWidth={2.2} className="h-3.5 w-3.5" />
        </button>
        <div className="h-4 w-px bg-[#f4ba54]/35" />
        <button
          type="button"
          onClick={onExit}
          className="flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#ef4444] to-[#b91c1c] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-2xs transition-transform hover:from-[#f87171] hover:to-[#dc2626] active:scale-95 sm:min-h-[28px] sm:px-2 sm:py-0.5 sm:text-[10px]"
        >
          <LogOut strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0" />
          <span>{isEn ? 'Overview' : 'Salir'}</span>
        </button>
      </div>
    );
  }

  const perspectiveOptions: Array<{
    id: FirstPersonPerspective;
    labelEs: string;
    labelEn: string;
  }> = [
    { id: 'eye', labelEs: 'Ojos', labelEn: 'Eye' },
    { id: 'wide', labelEs: 'Amplia', labelEn: 'Wide' },
    { id: 'low', labelEs: 'Vitrina', labelEn: 'Close' },
  ];

  return (
    <aside
      aria-label={isEn ? 'First-person interior controls' : 'Controles de recorrido en primera persona'}
      className="bakery-scroll pointer-events-auto fixed z-20 w-[252px] overflow-y-auto select-none rounded-2xl border-2 border-[#f4ba54]/80 bg-[#3a190a]/95 p-2 text-[#fff9ef] shadow-[0_10px_28px_rgba(24,8,2,0.52)] sm:w-[242px]"
      style={{
        bottom: 'calc(3.25rem + var(--sab))',
        right: 'max(0.5rem, var(--sar))',
        maxWidth: 'calc(100vw - 1rem - var(--sal) - var(--sar))',
        maxHeight: 'calc(100dvh - 6.75rem - var(--sat) - var(--sab))',
      }}
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
    >
      {/* Cabecera compacta */}
      <div className="flex items-center justify-between gap-1 border-b border-[#f4ba54]/30 pb-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#20c5b0] to-[#0d9488] text-white shadow-2xs">
            <Eye strokeWidth={2.2} className="h-3 w-3" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[10.5px] font-extrabold text-[#ffd54f]">
              {isEn ? 'Walk Inside' : 'Recorrido por dentro'}
            </div>
            <div className="truncate text-[8.5px] font-semibold text-[#f6d9b3]/90">
              {isEn ? '1x Speed · Indoors only' : 'Velocidad 1x · Solo por dentro'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopMove();
            onToggleMinimize();
          }}
          className="flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-lg text-[#f6d9b3] transition-colors hover:bg-white/15 active:scale-95 sm:min-h-[26px] sm:min-w-[26px]"
          title={isEn ? 'Minimize panel' : 'Minimizar ventana'}
          aria-label={isEn ? 'Minimize panel' : 'Minimizar ventana'}
        >
          <ChevronDown strokeWidth={2.2} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        </button>
      </div>

      {/* Selector de perspectiva + centrar */}
      <div className="mt-1.5">
        <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-[#fde6c4]">
          <span>{isEn ? 'Perspective' : 'Perspectiva'}</span>
          <button
            type="button"
            onClick={onRecenterView}
            className="flex min-h-[28px] cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[9px] font-bold text-[#ffd54f] transition-colors hover:bg-white/20 active:scale-95 sm:min-h-[24px] sm:px-1.5 sm:text-[8.5px]"
            title={isEn ? 'Recenter view' : 'Centrar vista'}
          >
            <Compass strokeWidth={2} className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            <span>{isEn ? 'Center' : 'Centrar'}</span>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {perspectiveOptions.map((opt) => {
            const active = perspective === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePerspective(opt.id)}
                className={`min-h-[34px] cursor-pointer rounded-lg px-1.5 py-1 text-[10px] font-extrabold transition-all active:scale-95 sm:min-h-[28px] sm:text-[9.5px] ${
                  active
                    ? 'bg-gradient-to-b from-[#ffe066] to-[#f4a623] text-[#3f1a06] shadow-2xs'
                    : 'bg-white/10 text-[#fde6c4] hover:bg-white/18'
                }`}
              >
                {isEn ? opt.labelEn : opt.labelEs}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controles táctiles y de clic para caminar y girar */}
      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-[#f4ba54]/25 bg-black/25 p-1.5">
        {/* Pad de caminata */}
        <div className="grid touch-none grid-cols-3 gap-1">
          <div />
          <button
            type="button"
            {...holdBtnHandlers(1, 0, 0)}
            className="flex h-10 w-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#6b3117] text-[#fff8ec] shadow-2xs active:scale-95 active:bg-[#0d9488] sm:h-8 sm:w-8"
            title={isEn ? 'Walk forward (W / ↑)' : 'Avanzar (W / ↑)'}
            aria-label={isEn ? 'Walk forward' : 'Avanzar'}
          >
            <ArrowUp strokeWidth={2.4} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <div />
          <button
            type="button"
            {...holdBtnHandlers(0, -1, 0)}
            className="flex h-10 w-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#6b3117] text-[#fff8ec] shadow-2xs active:scale-95 active:bg-[#0d9488] sm:h-8 sm:w-8"
            title={isEn ? 'Step left (A / ←)' : 'Izquierda (A / ←)'}
            aria-label={isEn ? 'Step left' : 'Izquierda'}
          >
            <ArrowLeft strokeWidth={2.4} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <button
            type="button"
            {...holdBtnHandlers(-1, 0, 0)}
            className="flex h-10 w-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#6b3117] text-[#fff8ec] shadow-2xs active:scale-95 active:bg-[#0d9488] sm:h-8 sm:w-8"
            title={isEn ? 'Walk backward (S / ↓)' : 'Retroceder (S / ↓)'}
            aria-label={isEn ? 'Walk backward' : 'Retroceder'}
          >
            <ArrowDown strokeWidth={2.4} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
          <button
            type="button"
            {...holdBtnHandlers(0, 1, 0)}
            className="flex h-10 w-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#6b3117] text-[#fff8ec] shadow-2xs active:scale-95 active:bg-[#0d9488] sm:h-8 sm:w-8"
            title={isEn ? 'Step right (D / →)' : 'Derecha (D / →)'}
            aria-label={isEn ? 'Step right' : 'Derecha'}
          >
            <ArrowRight strokeWidth={2.4} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          </button>
        </div>

        {/* Botones de giro de cámara */}
        <div className="flex flex-1 flex-col gap-1">
          <span className="text-center text-[8.5px] font-bold text-[#f6d9b3]">
            {isEn ? 'Look / Turn' : 'Girar vista'}
          </span>
          <div className="grid touch-none grid-cols-2 gap-1">
            <button
              type="button"
              {...holdBtnHandlers(0, 0, 1)}
              className="flex h-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#5b2610] text-[#ffd54f] shadow-2xs active:scale-95 active:bg-[#0d9488] active:text-white sm:h-8"
              title={isEn ? 'Look left (Q)' : 'Mirar a la izquierda (Q)'}
              aria-label={isEn ? 'Look left' : 'Mirar a la izquierda'}
            >
              <RotateCcw strokeWidth={2.2} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              type="button"
              {...holdBtnHandlers(0, 0, -1)}
              className="flex h-10 cursor-pointer touch-none items-center justify-center rounded-lg bg-[#5b2610] text-[#ffd54f] shadow-2xs active:scale-95 active:bg-[#0d9488] active:text-white sm:h-8"
              title={isEn ? 'Look right (E)' : 'Mirar a la derecha (E)'}
              aria-label={isEn ? 'Look right' : 'Mirar a la derecha'}
            >
              <RotateCw strokeWidth={2.2} className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Indicaciones breves para PC y móvil */}
      <p className="mt-1.5 text-[8.5px] leading-snug text-[#f6d9b3]/95">
        {isEn
          ? 'PC: WASD / Arrows + drag view. Touch: drag to look, tap floor or hold arrows.'
          : 'PC: WASD / Flechas + arrastra vista. Celular: arrastra para mirar, toca el piso o usa las flechas.'}
      </p>

      {/* Botón principal para volver a vista isométrica */}
      <button
        type="button"
        onClick={() => {
          stopMove();
          onExit();
        }}
        className="mt-1.5 flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#20c5b0] to-[#0d9488] px-2.5 py-1.5 text-[10.5px] font-extrabold text-white shadow-xs transition-all hover:from-[#26d6bf] hover:to-[#0f766e] active:scale-[0.98] sm:min-h-[32px]"
      >
        <LogOut strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0" />
        <span>{isEn ? 'Back to Bakery View' : 'Volver a la vista normal'}</span>
      </button>
    </aside>
  );
};

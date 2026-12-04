/**
 * @file WhatsNewModal.tsx
 * @description Modal automático y responsive de "Novedades" al iniciar tras cada nueva versión.
 * Respeta la escala del HUD, no interrumpe ni altera el estado de la partida y marca
 * la versión actual como vista al cerrarse.
 */

import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Cloud,
  Megaphone,
  Scaling,
  Shapes,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { ChangelogIconKind, GameChangelogRelease } from '../data/changelog';
import { useLanguage } from '../i18n/LanguageContext';

interface WhatsNewModalProps {
  release: GameChangelogRelease;
  hudScale?: number;
  onClose: () => void;
}

const renderChangelogIcon = (kind: ChangelogIconKind) => {
  switch (kind) {
    case 'scale':
      return <Scaling className="h-4 w-4 shrink-0 text-[#0d9488]" />;
    case 'smartphone':
      return <Smartphone className="h-4 w-4 shrink-0 text-[#d97706]" />;
    case 'cloud':
      return <Cloud className="h-4 w-4 shrink-0 text-[#2563eb]" />;
    case 'shapes':
      return <Shapes className="h-4 w-4 shrink-0 text-[#9333ea]" />;
    case 'sparkles':
    default:
      return <Sparkles className="h-4 w-4 shrink-0 text-[#e11d48]" />;
  }
};

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  release,
  hudScale = 1,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEs = lang === 'es';

  // Permitir cierre limpio con tecla Escape sin propagar a pausa
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  // Escala suave proporcional a hudScale sin desbordar en móvil ni en escritorio
  const safeScale =
    Number.isFinite(hudScale) && hudScale !== 1
      ? Math.max(0.84, Math.min(1.12, hudScale))
      : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e0d05]/55 p-2.5 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border-2 border-[#f4ba54] bg-[#fffaf1] text-[#361c10] shadow-[0_18px_48px_rgba(30,13,5,0.42)]"
        style={
          safeScale !== 1
            ? {
                transform: `scale(${safeScale})`,
                transformOrigin: 'center center',
                maxHeight: `${(86 / safeScale).toFixed(2)}dvh`,
                maxWidth: `min(440px, ${(94 / safeScale).toFixed(2)}vw)`,
              }
            : undefined
        }
      >
        {/* Cabecera cálida con versión clara y botón de cierre */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[#e5c290] bg-gradient-to-r from-[#4b210e] via-[#612c13] to-[#4b210e] px-3.5 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#f4ba54]/60 bg-[#f59e0b]/20 text-[#fde047]">
              <Megaphone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2
                  id="whats-new-title"
                  className="truncate text-sm font-extrabold tracking-tight text-[#fff9ef] sm:text-base"
                >
                  {isEs ? release.headlineEs : release.headlineEn}
                </h2>
                <span className="font-mono-tabular rounded-md border border-[#fde047]/55 bg-[#78350f] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fef08a]">
                  v{release.version}
                </span>
              </div>
              <p className="text-[10.5px] font-medium text-[#f6d9b3]">
                {isEs ? release.releaseDateEs : release.releaseDateEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={isEs ? 'Cerrar novedades' : "Close what's new"}
            title={isEs ? 'Cerrar' : 'Close'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista desplazable de mejoras */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-3.5 py-3">
          <p className="text-[11.5px] leading-snug font-medium text-[#6b4228]">
            {isEs ? release.subtitleEs : release.subtitleEn}
          </p>

          <ul className="space-y-1.5">
            {release.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl border border-[#e8cfa5] bg-white/85 px-2.5 py-2 shadow-[0_1px_2px_rgba(92,47,16,0.06)]"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#efd9b4] bg-[#fff7e7]">
                  {renderChangelogIcon(item.icon)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold leading-tight text-[#361c10]">
                    {isEs ? item.titleEs : item.titleEn}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#6b4228]">
                    {isEs ? item.descEs : item.descEn}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Pie con aviso discreto y botón principal de cierre */}
        <div className="flex shrink-0 flex-col gap-1.5 border-t border-[#e5c290] bg-[#fff5e2] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-center text-[10px] font-semibold text-[#7a4b2a] sm:text-left">
            {isEs
              ? 'No volverá a mostrarse hasta la próxima actualización.'
              : 'Will not show again until the next update.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{isEs ? '¡Entendido, a hornear!' : "Got it, let's bake!"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

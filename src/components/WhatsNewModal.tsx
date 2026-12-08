/**
 * @file WhatsNewModal.tsx
 * @description Modal automático y responsive de "Novedades en Miga Mía" para el despliegue actual.
 * Muestra únicamente los cambios de la compilación vigente (sin historial de versiones anteriores),
 * respeta la escala del HUD y guarda el build visto en localStorage al cerrarse.
 */

import React, { useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Megaphone,
  RefreshCw,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ChangeBadgeKind, GameChangelogRelease } from '../data/changelog';
import { useLanguage } from '../i18n/LanguageContext';

interface WhatsNewModalProps {
  release: GameChangelogRelease;
  hudScale?: number;
  onClose: () => void;
}

function getBadgeIconStyle(kind: ChangeBadgeKind): string {
  switch (kind) {
    case 'feature':
      return 'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]';
    case 'fix':
      return 'border-[#fed7aa] bg-[#fff7ed] text-[#c2410c]';
    case 'update':
    default:
      return 'border-[#efd9b4] bg-[#fff7e7] text-[#b45309]';
  }
}

function getBadgePillStyle(kind: ChangeBadgeKind): string {
  switch (kind) {
    case 'feature':
      return 'border-[#99f6e4] bg-[#e6fcf8] text-[#0f766e]';
    case 'fix':
      return 'border-[#fdba74] bg-[#ffedd5] text-[#c2410c]';
    case 'update':
    default:
      return 'border-[#f4ba54] bg-[#fef3c7] text-[#92400e]';
  }
}

function renderBadgeIcon(kind: ChangeBadgeKind) {
  switch (kind) {
    case 'feature':
      return <Sparkles className="h-4 w-4 shrink-0" />;
    case 'fix':
      return <Wrench className="h-4 w-4 shrink-0" />;
    case 'update':
    default:
      return <RefreshCw className="h-4 w-4 shrink-0" />;
  }
}

function formatBuildDate(iso: string, isEs: boolean): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return isEs ? 'Actualización reciente' : 'Latest update';
    }
    return new Intl.DateTimeFormat(isEs ? 'es-MX' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return isEs ? 'Actualización reciente' : 'Latest update';
  }
}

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

  const formattedDate = useMemo(
    () => formatBuildDate(release.buildTimestamp, isEs),
    [release.buildTimestamp, isEs],
  );

  // Escala suave proporcional a hudScale sin desbordar en móvil ni en escritorio
  const safeScale =
    Number.isFinite(hudScale) && hudScale !== 1
      ? Math.max(0.84, Math.min(1.12, hudScale))
      : 1;

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e0d05]/55 p-2.5 backdrop-blur-[2px] sm:p-4"
      style={{
        paddingTop: 'max(0.75rem, var(--sat))',
        paddingBottom: 'max(0.75rem, var(--sab))',
        paddingLeft: 'max(0.75rem, var(--sal))',
        paddingRight: 'max(0.75rem, var(--sar))',
        touchAction: 'none',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      onPointerDown={stopBleed}
      onTouchStart={stopBleed}
      onWheel={stopBleed}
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
                touchAction: 'pan-y',
                transform: `scale(${safeScale})`,
                transformOrigin: 'center center',
                maxHeight: `${(86 / safeScale).toFixed(2)}dvh`,
                maxWidth: `min(440px, ${(94 / safeScale).toFixed(2)}vw)`,
              }
            : { touchAction: 'pan-y' }
        }
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
      >
        {/* Cabecera cálida con fecha de actualización y botón de cierre */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[#e5c290] bg-gradient-to-r from-[#4b210e] via-[#612c13] to-[#4b210e] px-3.5 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#f4ba54]/60 bg-[#f59e0b]/20 text-[#fde047]">
              <Megaphone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="whats-new-title"
                className="truncate text-sm font-extrabold tracking-tight text-[#fff9ef] sm:text-base"
              >
                {isEs ? release.headlineEs : release.headlineEn}
              </h2>
              <p className="text-[10.5px] font-medium text-[#f6d9b3]">
                {isEs ? `Actualización reciente · ${formattedDate}` : `Latest update · ${formattedDate}`}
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

        {/* Únicamente el resumen amigable de la actualización actual (sin historial anterior) */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#e8cfa5] bg-white/90 px-3 py-2.5 shadow-[0_1px_2px_rgba(92,47,16,0.06)]">
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${getBadgeIconStyle(release.badgeKind)}`}
            >
              {renderBadgeIcon(release.badgeKind)}
            </div>
            <div className="min-w-0 flex-1">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${getBadgePillStyle(release.badgeKind)}`}
              >
                {isEs ? release.badgeLabelEs : release.badgeLabelEn}
              </span>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed font-semibold text-[#361c10]">
                {isEs ? release.summaryEs : release.summaryEn}
              </p>
            </div>
          </div>

          {release.changes.length > 0 && (
            <ul className="space-y-1.5">
              {release.changes.map((line) => (
                <li
                  key={line.id}
                  className="flex items-start gap-2 rounded-xl border border-[#e8cfa5] bg-white/80 px-2.5 py-2 text-[11.5px] leading-snug text-[#4e2a16]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0d9488]"
                  />
                  <span className="min-w-0 flex-1">
                    {isEs ? line.textEs : line.textEn}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pie con aviso discreto y botón principal de cierre */}
        <div className="flex shrink-0 flex-col gap-1.5 border-t border-[#e5c290] bg-[#fff5e2] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-center text-[10px] font-semibold text-[#7a4b2a] sm:text-left">
            {isEs
              ? 'Solo volverá a aparecer cuando llegue una nueva actualización.'
              : 'Only shown again when a new update arrives.'}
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

/**
 * @file PWAInstallButton.tsx
 * @description Botón compacto "DESCARGAR APP / INSTALL" para instalar Miga Mía como PWA.
 * - Se oculta automáticamente cuando el juego ya corre en modo `standalone` o app nativa.
 * - Si el navegador emitió `beforeinstallprompt`, lanza la instalación nativa con un toque.
 * - En iOS Safari o navegadores sin prompt automático, muestra una guía breve y clara.
 */

import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  /** 'pill' para la barra flotante de portada; 'card' para paneles de ajustes */
  variant?: 'pill' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'pill',
  className = '',
}) => {
  const { lang } = useLanguage();
  const { canNativePrompt, isInstalled, isEmbeddedOrPortal, isIOS, triggerInstall } =
    usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  // Ocultar automáticamente si ya está instalada como PWA/app nativa o dentro de CrazyGames / iframe
  if (isInstalled || isEmbeddedOrPortal) return null;

  const isEn = lang === 'en';
  const label = isEn ? 'INSTALL APP' : 'DESCARGAR APP';

  const handleClick = async () => {
    soundEngine.playUiTap();
    if (canNativePrompt) {
      const outcome = await triggerInstall();
      if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      {variant === 'pill' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#ffd875]/80 bg-gradient-to-b from-[#16be7e] to-[#047857] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-[0_4px_12px_rgba(20,10,4,0.35)] transition-transform hover:scale-[1.03] hover:from-[#1ad18c] hover:to-[#058c65] active:scale-[0.97] whitespace-nowrap ${className}`}
          title={
            isEn
              ? 'Install Miga Mía on your device for fullscreen offline play'
              : 'Instala Miga Mía en tu dispositivo para jugar en pantalla completa y sin conexión'
          }
          aria-label={label}
        >
          <Download className="h-3 w-3 shrink-0" />
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#16be7e]/50 bg-gradient-to-r from-[#ecfdf5] to-[#d1fae5] px-3 py-2 text-left transition-colors hover:from-[#d1fae5] hover:to-[#a7f3d0] ${className}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] text-white shadow-xs">
              <Smartphone className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[11px] font-extrabold text-[#065f46]">
                {label}
              </div>
              <div className="truncate text-[10px] font-medium text-[#047857]">
                {isEn
                  ? 'Fullscreen icon & offline play'
                  : 'Ícono en pantalla de inicio y juego offline'}
              </div>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#047857] px-2 py-1 text-[10px] font-extrabold text-white">
            {isEn ? 'Install' : 'Instalar'}
          </span>
        </button>
      )}

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241108]/72 p-3"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#fffaf2] text-[#3a1f12] shadow-2xl sm:max-w-[380px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#4a2c18] via-[#6b3a1c] to-[#4a2c18] px-3.5 py-2 text-[#fff9ef]">
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Smartphone className="h-3.5 w-3.5 text-[#ffd54f]" />
                <span>{isEn ? 'Install Miga Mía' : 'Instalar Miga Mía'}</span>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
                aria-label={isEn ? 'Close' : 'Cerrar'}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 p-3.5 text-xs text-[#5c361c]">
              {isIOS ? (
                <>
                  <p className="font-semibold leading-snug text-[#3a1f12]">
                    {isEn
                      ? 'To install Miga Mía on iPhone or iPad (Safari):'
                      : 'Para instalar Miga Mía en iPhone o iPad (Safari):'}
                  </p>
                  <ol className="space-y-1.5 rounded-xl border border-[#e3be8a] bg-[#fff5e2] p-2.5 text-[11px] font-semibold">
                    <li className="flex items-start gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4a2c18] text-[10px] font-bold text-[#ffd54f]">
                        1
                      </span>
                      <span className="flex items-center gap-1 flex-wrap">
                        {isEn ? 'Tap the' : 'Pulsa el botón'}{' '}
                        <strong className="inline-flex items-center gap-0.5 text-[#0f766e]">
                          <Share className="h-3 w-3" />
                          {isEn ? 'Share' : 'Compartir'}
                        </strong>{' '}
                        {isEn ? 'icon in Safari.' : 'en Safari.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4a2c18] text-[10px] font-bold text-[#ffd54f]">
                        2
                      </span>
                      <span>
                        {isEn
                          ? 'Scroll down and tap "Add to Home Screen".'
                          : 'Desliza y selecciona "Agregar a inicio".'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4a2c18] text-[10px] font-bold text-[#ffd54f]">
                        3
                      </span>
                      <span>
                        {isEn
                          ? 'Tap "Add" — your bakery saves stay intact!'
                          : 'Pulsa "Agregar" — ¡tus partidas guardadas se conservan!'}
                      </span>
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold leading-snug text-[#3a1f12]">
                    {isEn
                      ? 'Install Miga Mía directly from your browser:'
                      : 'Instala Miga Mía directamente desde tu navegador:'}
                  </p>
                  <ol className="space-y-1.5 rounded-xl border border-[#e3be8a] bg-[#fff5e2] p-2.5 text-[11px] font-semibold">
                    <li className="flex items-start gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4a2c18] text-[10px] font-bold text-[#ffd54f]">
                        1
                      </span>
                      <span>
                        {isEn
                          ? 'Open your browser menu (⋮) or the install icon in the address bar.'
                          : 'Abre el menú del navegador (⋮) o el ícono de instalar en la barra de direcciones.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4a2c18] text-[10px] font-bold text-[#ffd54f]">
                        2
                      </span>
                      <span>
                        {isEn
                          ? 'Select "Install app" or "Add to Home Screen".'
                          : 'Elige "Instalar aplicación" o "Agregar a la pantalla principal".'}
                      </span>
                    </li>
                  </ol>
                </>
              )}

              <p className="text-[10px] text-[#7a4b2a]">
                {isEn
                  ? 'All your local bakery progress is safely preserved.'
                  : 'Todo tu progreso local de la panadería se conserva intacto.'}
              </p>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="w-full cursor-pointer rounded-xl bg-gradient-to-b from-[#16be7e] to-[#047857] py-1.5 text-xs font-extrabold text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]"
              >
                {isEn ? 'Got it' : 'Entendido'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

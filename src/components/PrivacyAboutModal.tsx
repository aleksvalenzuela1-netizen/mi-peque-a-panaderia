/**
 * @file PrivacyAboutModal.tsx
 * @description Modal compacto y desplazable de Política de Privacidad, Cookies/Anuncios
 * (cumplimiento Google AdSense / H5 Games) y Créditos para Miga Mía.
 * Respeta estrictamente 100dvh (max-w-[92vw] max-h-[78dvh]) sin backdrop-filter.
 */

import React from 'react';
import { Cookie, Database, Info, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface PrivacyAboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyAboutModal: React.FC<PrivacyAboutModalProps> = ({ open, onClose }) => {
  const { lang, text } = useLanguage();
  if (!open) return null;

  const isEn = lang === 'en';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241108]/74 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-about-title"
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[540px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado fijo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#4a2c18] via-[#6b3a1c] to-[#4a2c18] px-4 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#ffd54f]" />
            <div className="min-w-0">
              <h2
                id="privacy-about-title"
                className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-base"
              >
                {isEn ? 'Privacy Policy & About Miga Mía' : 'Política de Privacidad e Información'}
              </h2>
              <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                {isEn
                  ? 'Local saves, web advertising disclosure & game credits'
                  : 'Guardado local, transparencia de anuncios web y créditos'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={text.common.close}
          >
            <X className="h-3.5 w-3.5" />
            <span>{text.common.close}</span>
          </button>
        </div>

        {/* Cuerpo desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 text-[11px] leading-relaxed text-[#5c361c] sm:p-3.5">
          {/* 1. Almacenamiento local */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Database className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
              <span>
                {isEn
                  ? '1. Local Game Saves (localStorage & Offline Cache)'
                  : '1. Guardado Local de Partidas (localStorage y Caché Offline)'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'Miga Mía stores your bakery progress, unlocked cities, placed ovens/furniture, staff hires, upgrade levels, audio preferences, and language selection directly in your browser using localStorage and an offline Service Worker cache. Your saved data remains on your device and is never sold to third parties. You may erase your saved progress at any time from in-game Settings or your browser site settings.'
                : 'Miga Mía guarda el progreso de tu panadería, ciudades desbloqueadas, hornos y mobiliario colocado, personal contratado, niveles de mejora, ajustes de audio e idioma directamente en tu navegador mediante localStorage y caché offline (Service Worker). Tus datos guardados permanecen en tu dispositivo y nunca se venden a terceros. Puedes borrar tu progreso en cualquier momento desde Ajustes del juego o la configuración del navegador.'}
            </p>
          </section>

          {/* 2. Cookies y Publicidad Web (Google AdSense / H5 Games) */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Cookie className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
              <span>
                {isEn
                  ? '2. Cookies & Third-Party Web Advertising (Google AdSense)'
                  : '2. Cookies y Publicidad Web de Terceros (Google AdSense)'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'Miga Mía is free to play and may display optional rewarded video advertisements triggered only when you choose a bonus (such as 2× revenue, free tickets, bonus flour, or duel rematch). When served through third-party ad partners including Google AdSense / Google H5 Games Ads, Google and its partners may use cookies or device identifiers to serve ads based on your prior visits to this or other websites.'
                : 'Miga Mía es gratuito y puede mostrar anuncios recompensados opcionales que solo se activan cuando eliges una bonificación (como 2× ganancias, tickets gratis, harina extra o revancha de duelo). Cuando se muestran mediante socios publicitarios externos como Google AdSense / Google H5 Games Ads, Google y sus socios pueden utilizar cookies o identificadores del dispositivo para mostrar anuncios basados en tus visitas previas a este u otros sitios web.'}
            </p>
            <p className="mt-1 text-[10.5px] font-medium text-[#6b4228]">
              {isEn
                ? 'You can manage or opt out of personalized advertising at any time via Google Ads Settings (adssettings.google.com) or aboutads.info.'
                : 'Puedes gestionar o desactivar la publicidad personalizada en cualquier momento en Configuración de Anuncios de Google (adssettings.google.com) o en aboutads.info.'}
            </p>
          </section>

          {/* 3. Privacidad y Seguridad */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
              <span>
                {isEn ? '3. Data Minimization & User Control' : '3. Minimización de Datos y Control'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'We do not collect sensitive personal information, payment card details, or precise GPS location. Optional guest or local profile labels stay strictly in your browser storage. When installed as a Progressive Web App (PWA), the app runs locally in standalone mode with the exact same privacy protections.'
                : 'No recopilamos datos personales sensibles, tarjetas de pago ni ubicación GPS precisa. Los perfiles locales o de invitado permanecen estrictamente en el almacenamiento de tu navegador. Al instalar el juego como aplicación web (PWA), funciona localmente en modo independiente con las mismas garantías de privacidad.'}
            </p>
          </section>

          {/* 4. Acerca del Juego y Créditos */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fff5e2] p-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
              <span>{isEn ? '4. About Miga Mía & Credits' : '4. Acerca de Miga Mía y Créditos'}</span>
            </h3>
            <p className="mt-1">
              <strong>Miga Mía — {isEn ? 'Artisan 3D Bakery Tycoon' : 'Panadería Artesanal 3D'}</strong>
              <br />
              {text.title.creatorCredit}
            </p>
            <p className="mt-1 text-[10px] text-[#7a4b2a]">
              {isEn
                ? 'Built for smooth 60fps desktop & mobile web play (PWA). For privacy inquiries or support, please use the official contact channel listed on our web portal.'
                : 'Diseñado para jugar fluido a 60fps en web móvil y escritorio (PWA). Para consultas de privacidad o soporte, utiliza el canal de contacto oficial publicado en nuestro portal web.'}
            </p>
          </section>
        </div>

        {/* Pie fijo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2">
          <span className="text-[10px] font-semibold text-[#7a4b2a]">
            {isEn ? 'PWA Web Edition · Miga Mía' : 'Edición Web PWA · Miga Mía'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-gradient-to-b from-[#16be7e] to-[#047857] px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:from-[#1ad18c] hover:to-[#058c65]"
          >
            {isEn ? 'Close' : 'Entendido'}
          </button>
        </div>
      </div>
    </div>
  );
};

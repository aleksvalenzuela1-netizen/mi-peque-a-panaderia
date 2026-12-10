/**
 * @file PrivacyAboutModal.tsx
 * @description Modal compacto y desplazable de Política de Privacidad (Firestore,
 * perfil de jugador, amigos, guardado local, anuncios opcionales y URL pública
 * lista para Web / Google Play Console).
 */

import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Cookie,
  Copy,
  Database,
  ExternalLink,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getPublicPrivacyPolicyUrl } from './PrivacyPolicyPage';

interface PrivacyAboutModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullPage?: () => void;
}

export const PrivacyAboutModal: React.FC<PrivacyAboutModalProps> = ({
  open,
  onClose,
  onOpenFullPage,
}) => {
  const { lang, text } = useLanguage();
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!open) return null;

  const isEn = lang === 'en';
  const publicUrl = getPublicPrivacyPolicyUrl();

  const handleCopyPublicUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(publicUrl).then(() => {
        setCopiedUrl(true);
        window.setTimeout(() => setCopiedUrl(false), 2200);
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241108]/76 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-about-title"
        className="flex max-h-[82dvh] w-full max-w-[94vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/90 bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[560px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado fijo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#4a2c18] via-[#6b3a1c] to-[#4a2c18] px-4 py-2.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#ffd54f]" />
            <div className="min-w-0">
              <h2
                id="privacy-about-title"
                className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-base"
              >
                {isEn ? 'Privacy Policy & Info' : 'Política de Privacidad e Información'}
              </h2>
              <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                {isEn
                  ? 'Firestore profile sync, local saves & Play Store disclosure'
                  : 'Perfil en Firestore, guardado local y transparencia Web/Android'}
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
        <div className="bakery-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 text-[11.5px] leading-relaxed text-[#5c361c] sm:p-4">
          {/* 1. Perfil y datos sincronizados en Firestore */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-3">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
              <span>
                {isEn
                  ? '1. Player Profile & Competitive Sync (Firestore)'
                  : '1. Perfil de Jugador y Liga en la Nube (Firestore)'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'When you play signed in, we sync only gameplay fields in Google Cloud Firestore: your bakery name (bakeryName), 4-digit tag (#0000), chosen avatar, competitive rank/LP/ELO, equipped chef outfit/title/frame, recent duel history, friends list, active duel rooms, and daily zero-cost friend gifts. Your email stays strictly private to your own account and is never shown publicly or sold.'
                : 'Al jugar con tu cuenta sincronizamos únicamente datos de partida en Google Cloud Firestore: nombre de panadería (bakeryName), código (#0000), avatar elegido, rango/LP/ELO, estilo equipado, historial reciente de duelos, amigos, salas de duelo y regalos diarios sin costo. Tu correo permanece estrictamente privado en tu cuenta y nunca se muestra a otros ni se vende.'}
            </p>
          </section>

          {/* 2. Almacenamiento local */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-3">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Database className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
              <span>
                {isEn
                  ? '2. Local Saves & Device Preferences'
                  : '2. Guardado Local y Preferencias del Dispositivo'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'Offline bakery progress, furniture placement, audio settings, language, and graphics quality (Ultra Next-Gen / Balanced) are saved locally via localStorage and PWA cache. You can reset local data at any time in Settings.'
                : 'El progreso offline de tu panadería, muebles colocados, audio, idioma y calidad gráfica (Ultra Next-Gen / Equilibrado) se guardan en localStorage y caché PWA. Puedes restablecerlos cuando quieras desde Ajustes.'}
            </p>
          </section>

          {/* 3. Anuncios opcionales y control */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fffaf0] p-3">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Cookie className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
              <span>
                {isEn
                  ? '3. Optional Rewarded Ads & User Control'
                  : '3. Anuncios Opcionales y Control del Jugador'}
              </span>
            </h3>
            <p className="mt-1">
              {isEn
                ? 'Optional rewarded ads only run when you tap a bonus. Third-party ad partners (Google AdSense / AdMob) may use cookies or ad IDs per their policies. We never collect payment cards, precise GPS location, or phone contacts.'
                : 'Los anuncios recompensados solo aparecen si eliges activar una bonificación voluntaria. Socios como Google AdSense / AdMob pueden usar cookies o identificadores publicitarios según sus políticas. Nunca recopilamos tarjetas de pago, GPS preciso ni contactos.'}
            </p>
          </section>

          {/* 4. URL pública para Web y Google Play Console */}
          <section className="rounded-xl border border-[#14b8a6]/45 bg-[#f0fdfa] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-extrabold text-[#115e59]">
                  {isEn
                    ? 'Public Privacy Policy URL (Web / Play Console)'
                    : 'URL Pública de Política de Privacidad (Web / Play Console)'}
                </h3>
                <p className="mt-0.5 break-all font-mono text-[10.5px] text-[#0f766e]">
                  {publicUrl}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyPublicUrl}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0d9488]/45 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f766e] hover:bg-[#ccfbf1]/40"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>{isEn ? 'Copied' : 'Copiada'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>{isEn ? 'Copy URL' : 'Copiar URL'}</span>
                    </>
                  )}
                </button>
                {onOpenFullPage && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullPage();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0f766e]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>{isEn ? 'Full Page' : 'Ver página'}</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 5. Acerca y Créditos */}
          <section className="rounded-xl border border-[#e3be8a] bg-[#fff5e2] p-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#361c10]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#7c3aed]" />
              <span>{isEn ? '4. About & Credits' : '4. Acerca del Juego y Créditos'}</span>
            </h3>
            <p className="mt-1">
              <strong>
                {isEn
                  ? 'Mi Pequeña Panadería — 3D Bakery Simulator'
                  : 'Mi Pequeña Panadería — Simulador de Panadería 3D'}
              </strong>
              <br />
              {text.title.creatorCredit}
            </p>
          </section>
        </div>

        {/* Pie fijo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-4 py-2">
          <span className="text-[10px] font-semibold text-[#7a4b2a]">
            {isEn ? 'Web PWA & Android · Firestore Protected' : 'Web PWA y Android · Protegido con Firestore'}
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

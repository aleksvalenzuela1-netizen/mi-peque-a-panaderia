/**
 * @file PrivacyPolicyPage.tsx
 * @description Página pública e integrada de Política de Privacidad para
 * "Mi Pequeña Panadería — Simulador de Panadería 3D", apta como URL directa
 * para web y Google Play Console (`/?page=privacy` o `/privacy-policy`).
 */

import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Globe, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface PrivacyPolicyPageProps {
  onBackToGame: () => void;
}

export function getPublicPrivacyPolicyUrl(): string {
  if (typeof window === 'undefined') return '/privacy-policy.html';
  return `${window.location.origin}/privacy-policy.html`;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBackToGame }) => {
  const { lang, setLang } = useLanguage();
  const isEn = lang === 'en';
  const [copiedUrl, setCopiedUrl] = useState(false);

  const publicUrl = getPublicPrivacyPolicyUrl();

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(publicUrl).then(() => {
        setCopiedUrl(true);
        window.setTimeout(() => setCopiedUrl(false), 2200);
      });
    }
  };

  return (
    <div className="min-h-dvh w-full overflow-y-auto bg-[#faf6ef] text-[#2c180e]">
      {/* Barra superior limpia */}
      <header className="sticky top-0 z-20 border-b border-[#e5d2b5] bg-[#faf6ef]/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToGame}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6b78d] bg-white px-3 py-1.5 text-xs font-bold text-[#4a2614] transition-colors hover:bg-[#f6ead8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEn ? 'Back to Game' : 'Volver al juego'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6b78d] bg-white px-3 py-1.5 text-xs font-bold text-[#4a2614] transition-colors hover:bg-[#f6ead8]"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#047857]" />
                  <span className="text-[#047857]">{isEn ? 'URL copied' : 'URL copiada'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#b45309]" />
                  <span>{isEn ? 'Copy Play Store URL' : 'Copiar URL pública'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang(isEn ? 'es' : 'en')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d6b78d] bg-white px-2.5 py-1.5 text-xs font-bold text-[#4a2614] transition-colors hover:bg-[#f6ead8]"
              aria-label={isEn ? 'Switch to Spanish' : 'Cambiar a inglés'}
            >
              <Globe className="h-3.5 w-3.5 text-[#0d9488]" />
              <span>{isEn ? 'ES' : 'EN'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenido editorial legible */}
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="space-y-2 border-b border-[#e5d2b5] pb-6">
          <div className="flex items-center gap-2 text-xs font-bold text-[#9a5b25]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0d9488]" />
            <span>
              {isEn
                ? 'Mi Pequeña Panadería — 3D Bakery Simulator · Web & Android'
                : 'Mi Pequeña Panadería — Simulador de Panadería 3D · Web y Android'}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#241108] sm:text-4xl">
            {isEn ? 'Privacy Policy' : 'Política de Privacidad'}
          </h1>
          <p className="text-xs font-medium text-[#7a5236]">
            {isEn
              ? 'Last updated: December 2026 · Public URL ready for Web & Google Play Console'
              : 'Última actualización: diciembre de 2026 · URL pública lista para Web y Google Play Console'}
          </p>
        </div>

        <article className="mt-8 space-y-8 text-sm leading-relaxed text-[#472917] sm:text-[15px]">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn ? '1. Overview' : '1. Resumen General'}
            </h2>
            <p>
              {isEn
                ? 'Mi Pequeña Panadería — 3D Bakery Simulator ("the Game") respects your privacy and collects only the minimum game data required to save your bakery progress, display your player profile, enable friendly competitions, and keep leaderboards synchronized across devices.'
                : 'Mi Pequeña Panadería — Simulador de Panadería 3D ("el Juego") respeta tu privacidad y recopila únicamente los datos de juego mínimos necesarios para guardar el progreso de tu panadería, mostrar tu perfil de jugador, habilitar duelos amistosos y mantener sincronizada tu liga entre dispositivos.'}
            </p>
          </section>

          <section className="space-y-2.5 border-t border-[#eadac2] pt-6">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn
                ? '2. Player Profile & Cloud Data (Google Firebase / Firestore)'
                : '2. Perfil de Jugador y Datos en la Nube (Firebase / Firestore)'}
            </h2>
            <p>
              {isEn
                ? 'When you sign in to enable cloud sync and competitive play, the Game stores the following gameplay records in Google Cloud Firestore:'
                : 'Cuando inicias sesión para activar el guardado en la nube y el modo competitivo, el Juego sincroniza en Google Cloud Firestore los siguientes datos de partida:'}
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-[#4f2f1b]">
              <li>
                <strong>{isEn ? 'Public Bakery Identity:' : 'Identidad pública de panadería:'}</strong>{' '}
                {isEn
                  ? 'Your chosen bakery name (bakeryName), 4-digit tag (#0000), selected avatar or preset icon, city, level, and equipped cosmetic style (title, frame, and 3D chef outfit).'
                  : 'Nombre de tu panadería (bakeryName), código identificador de 4 dígitos (#0000), avatar elegido (imagen o ícono artesanal), ciudad, nivel y estilo equipado (título, marco y atuendo 3D del Chef).'}
              </li>
              <li>
                <strong>{isEn ? 'Competitive League & Match History:' : 'Liga competitiva e historial de duelos:'}</strong>{' '}
                {isEn
                  ? 'Your competitive rank tier, division, League Points (LP), ELO rating, wins/losses, seasonal milestones, and recent 10-minigame duel history (scores, accuracy, and rival tag).'
                  : 'Tu liga, división, puntos de liga (LP), índice ELO, victorias/derrotas, metas de temporada e historial reciente de duelos de 10 minijuegos (puntajes, precisión y tag del rival).'}
              </li>
              <li>
                <strong>{isEn ? 'Friends, Real-Time Duels & Daily Gifts:' : 'Amigos, duelos en vivo y regalos diarios:'}</strong>{' '}
                {isEn
                  ? 'Your friend connections, active matchmaking queue ticket, synchronized duel room status/emotes, and daily zero-cost social gifts sent or received between friends.'
                  : 'Tus amistades agregadas, turno activo en búsqueda rápida de rival, estado y gestos de salas de duelo en tiempo real, y regalos diarios sin costo enviados o recibidos entre amigos.'}
              </li>
              <li>
                <strong>{isEn ? 'Private Account & Bakery Save:' : 'Cuenta privada y respaldo de partida:'}</strong>{' '}
                {isEn
                  ? 'Your Google sign-in identifier and email are kept strictly private to your own account document and are never exposed in public profiles, friend lists, or leaderboards.'
                  : 'Tu identificador de acceso con Google y correo electrónico se almacenan de forma estrictamente privada en tu propio documento de cuenta y nunca se muestran en perfiles públicos, listas de amigos ni tablas de clasificación.'}
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-[#eadac2] pt-6">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn ? '3. Local Device Storage & Offline Play' : '3. Almacenamiento Local y Juego Offline'}
            </h2>
            <p>
              {isEn
                ? 'The Game uses browser/app local storage (localStorage and PWA cache) to preserve your offline bakery save, audio volume, language, and 3D graphics quality preset (Ultra Next-Gen or Balanced). You can clear local data at any time from in-game Settings or your device browser settings.'
                : 'El Juego utiliza almacenamiento local del dispositivo (localStorage y caché PWA) para conservar tu partida sin conexión, volumen de audio, idioma y preferencia de calidad gráfica 3D (Ultra Next-Gen o Equilibrado). Puedes borrar estos datos en cualquier momento desde Ajustes del juego o la configuración de tu dispositivo.'}
            </p>
          </section>

          <section className="space-y-2 border-t border-[#eadac2] pt-6">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn ? '4. Optional Advertising & Third Parties' : '4. Publicidad Opcional y Terceros'}
            </h2>
            <p>
              {isEn
                ? 'We never sell your personal information. If optional rewarded advertisements are enabled (for example, choosing a bonus reward in-game), third-party ad networks such as Google AdSense or Google AdMob may process cookies or advertising identifiers strictly in accordance with their own privacy policies. You can manage ad personalization in your Google Account settings.'
                : 'Nunca vendemos tu información personal. Si se muestran anuncios recompensados opcionales (solo cuando decides activar una bonificación voluntaria), socios publicitarios externos como Google AdSense o Google AdMob pueden emplear cookies o identificadores publicitarios conforme a sus propias políticas. Puedes gestionar la personalización de anuncios en la configuración de tu cuenta de Google.'}
            </p>
          </section>

          <section className="space-y-2 border-t border-[#eadac2] pt-6">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn ? '5. Data Security, Retention & Deletion' : '5. Seguridad, Conservación y Eliminación de Datos'}
            </h2>
            <p>
              {isEn
                ? 'All cloud traffic is encrypted via HTTPS/TLS and protected by Firestore Security Rules restricting writes to the verified account owner and duel participants. We do not collect payment card numbers, precise GPS location, or contacts from your phone. You may reset your local save from in-game Settings, remove friends at any time, or request complete deletion of your cloud account data through the support contact listed on our store page.'
                : 'Toda comunicación con la nube viaja cifrada mediante HTTPS/TLS y está protegida por reglas de seguridad de Firestore que restringen la escritura al titular autenticado y a los participantes de cada duelo. No recopilamos tarjetas bancarias, ubicación GPS precisa ni contactos de tu teléfono. Puedes reiniciar tu partida local desde Ajustes, eliminar amigos cuando quieras o solicitar la eliminación completa de tus datos en la nube mediante el correo de soporte publicado en la ficha de la tienda.'}
            </p>
          </section>

          <section className="space-y-2 border-t border-[#eadac2] pt-6">
            <h2 className="text-lg font-bold text-[#241108]">
              {isEn ? '6. Children’s Privacy' : '6. Privacidad de Menores'}
            </h2>
            <p>
              {isEn
                ? 'This game is designed as a family-friendly bakery simulation and does not knowingly collect sensitive personal information from children under 13 (or the minimum digital consent age in your country). If a parent or guardian believes data should be removed, please contact support for prompt deletion.'
                : 'Este juego es una simulación familiar de panadería y no recopila deliberadamente datos personales sensibles de menores de 13 años (o la edad mínima de consentimiento digital aplicable en tu país). Si un padre, madre o tutor solicita la eliminación de datos, serán borrados a la brevedad.'}
            </p>
          </section>

          <section className="rounded-xl border border-[#e3c79b] bg-[#fffaf0] p-4 text-xs text-[#694124]">
            <p className="font-bold text-[#241108]">
              {isEn ? 'Public URL for Google Play Console / Web Listing:' : 'URL pública para Google Play Console / Ficha Web:'}
            </p>
            <p className="mt-1 break-all font-mono text-[11.5px] text-[#0f766e]">{publicUrl}</p>
          </section>
        </article>
      </main>
    </div>
  );
};

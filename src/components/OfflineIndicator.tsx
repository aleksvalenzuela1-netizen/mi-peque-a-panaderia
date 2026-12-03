/**
 * @file OfflineIndicator.tsx
 * @description Indicador discreto cuando el dispositivo no tiene conexión a internet.
 * Informa que el juego sigue funcionando y que el progreso se guarda localmente.
 */

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-2 left-2 z-50 inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/70 bg-[#4a2c18]/94 px-2.5 py-1 text-[10px] font-bold text-[#fef3c7] shadow-md"
    >
      <WifiOff className="h-3 w-3 shrink-0 text-[#fbbf24]" />
      <span>
        {lang === 'en'
          ? 'Offline mode · Saves stay local'
          : 'Sin conexión · Guardado local activo'}
      </span>
    </div>
  );
};

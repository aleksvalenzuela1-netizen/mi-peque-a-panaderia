/**
 * @file inviteShare.ts
 * @description Helper compacto para generar y copiar un mensaje de invitación listo para WhatsApp o chat
 * con el nombre de panadería, código #0000 y enlace limpio del juego.
 */

import { buildFullBakeryTag } from '../services/bakeryDirectoryService';

export function getShareableGameUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const { origin, pathname } = window.location;
    if (!origin || origin === 'null') return window.location.href;
    return `${origin}${pathname}`;
  } catch {
    return '';
  }
}

export function buildWhatsappInviteMessage(params: {
  bakeryName: string;
  tagCode: string;
  lang?: 'es' | 'en';
}): string {
  const fullTag = buildFullBakeryTag(params.bakeryName, params.tagCode);
  const cleanDigits = (params.tagCode || '0000').replace(/\D+/g, '').padStart(4, '0').slice(0, 4);
  const gameUrl = getShareableGameUrl();

  if (params.lang === 'en') {
    return [
      `Challenge me in My Little Bakery!`,
      `My bakery: ${fullTag}`,
      `Add me with #${cleanDigits} to play a Ranked Oven Duel (10 minigames):`,
      gameUrl,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `¡Ven a retarme en Mi Pequeña Panadería!`,
    `Mi panadería: ${fullTag}`,
    `Agrégame con mi código #${cleanDigits} para jugar un Duelo de Hornos (10 minijuegos):`,
    gameUrl,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function copyTextToClipboardSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback textarea below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

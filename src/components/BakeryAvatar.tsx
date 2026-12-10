/**
 * @file BakeryAvatar.tsx
 * @description Avatar clicable de panadería con soporte para foto subida por el jugador,
 * avatares artesanales SVG integrados y fallback limpio de iniciales.
 */

import React, { useState } from 'react';
import {
  AVATAR_PRESETS_META,
  BakeryAvatarPreset,
  deriveDefaultAvatarPreset,
  sanitizeAvatarUrl,
} from '../services/playerProfileService';

import {
  BakeryAvatarFrameId,
  DEFAULT_EQUIPPED_FRAME,
  getAvatarFrameMeta,
} from '../services/seasonRewardsService';

interface BakeryAvatarProps {
  bakeryName: string;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  frameId?: BakeryAvatarFrameId | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  title?: string;
  darkRing?: boolean;
  showPresenceDot?: 'online' | 'in_lobby' | 'in_duel' | 'offline';
}

const SIZE_MAP: Record<NonNullable<BakeryAvatarProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
};

const FRAME_PADDING_MAP: Record<NonNullable<BakeryAvatarProps['size']>, string> = {
  xs: 'p-[2px]',
  sm: 'p-[2.5px]',
  md: 'p-[2.5px]',
  lg: 'p-[3px]',
  xl: 'p-[3.5px]',
};

const PRESENCE_DOT_COLORS: Record<
  NonNullable<BakeryAvatarProps['showPresenceDot']>,
  string
> = {
  online: 'bg-[#10b981]',
  in_lobby: 'bg-[#f59e0b]',
  in_duel: 'bg-[#ef4444]',
  offline: 'bg-[#94a3b8]',
};

export const BakeryAvatarArtwork: React.FC<{
  preset: BakeryAvatarPreset;
  className?: string;
}> = ({ preset, className = 'h-full w-full' }) => {
  const meta = AVATAR_PRESETS_META[preset] ?? AVATAR_PRESETS_META.chef_hat;
  const gradId = `av_bg_${preset}`;

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={meta.bgFrom} />
          <stop offset="100%" stopColor={meta.bgTo} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />

      {preset === 'chef_hat' && (
        <g>
          <path
            d="M19 37C14.5 36.2 12 32.5 13 28C14 23.8 18 21.8 21.5 23C23.2 18.2 27.2 15.5 32 15.5C36.8 15.5 40.8 18.2 42.5 23C46 21.8 50 23.8 51 28C52 32.5 49.5 36.2 45 37V46H19V37Z"
            fill="#fffdf8"
            stroke="#5a2813"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect
            x="19"
            y="43"
            width="26"
            height="6.5"
            rx="2.5"
            fill="#fde68a"
            stroke="#5a2813"
            strokeWidth="2.2"
          />
          <path d="M27 29V39M32 27V39M37 29V39" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {preset === 'croissant' && (
        <g>
          <path
            d="M12 40C13.5 25 22 19 32 19C42 19 50.5 25 52 40C47 44 41.5 41 37.5 36.5C34 39.2 30 39.2 26.5 36.5C22.5 41 17 44 12 40Z"
            fill="#f59e0b"
            stroke="#5a2813"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M23 22L26 36M41 22L38 36M32 19V38"
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {preset === 'sourdough' && (
        <g>
          <path
            d="M11 43C11 26 20 19 32 19C44 19 53 26 53 43C53 47 46 49 32 49C18 49 11 47 11 43Z"
            fill="#c26a2b"
            stroke="#451a03"
            strokeWidth="2.6"
          />
          <path
            d="M21 31C26 26 38 26 43 31M26 24L38 36M22 38L42 38"
            stroke="#fef3c7"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      )}

      {preset === 'coffee' && (
        <g>
          <path
            d="M16 26H43V39C43 45.5 37.5 50 29.5 50C21.5 50 16 45.5 16 39V26Z"
            fill="#fffdf9"
            stroke="#451a03"
            strokeWidth="2.6"
          />
          <path
            d="M43 30H48C51 30 53 32 53 35C53 38 51 40 48 40H43"
            fill="none"
            stroke="#451a03"
            strokeWidth="2.6"
          />
          <rect x="19" y="28" width="21" height="5" rx="2" fill="#78350f" />
          <path
            d="M24 19C24 16 27 15 27 12M34 19C34 16 37 15 37 12"
            stroke="#fff7ed"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {preset === 'cupcake' && (
        <g>
          <path
            d="M17 35H47L43 50H21L17 35Z"
            fill="#fbbf24"
            stroke="#5a2813"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M14 35C14 25 22 20 32 20C42 20 50 25 50 35Z"
            fill="#f472b6"
            stroke="#831843"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="17" r="4.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <circle cx="24" cy="28" r="2" fill="#fff1f2" />
          <circle cx="39" cy="29" r="2" fill="#fff1f2" />
        </g>
      )}

      {preset === 'crown' && (
        <g>
          <path
            d="M12 44L16 21L26 31L32 17L38 31L48 21L52 44H12Z"
            fill="#fbbf24"
            stroke="#451a03"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect
            x="13"
            y="43"
            width="38"
            height="6.5"
            rx="2.5"
            fill="#dc2626"
            stroke="#451a03"
            strokeWidth="2.2"
          />
          <circle cx="32" cy="36" r="3" fill="#fffbeb" />
        </g>
      )}
    </svg>
  );
};

const FrameCornerOrnament: React.FC<{
  ornament: ReturnType<typeof getAvatarFrameMeta>['ornament'];
  size: NonNullable<BakeryAvatarProps['size']>;
}> = ({ ornament, size }) => {
  if (ornament === 'none' || size === 'xs') return null;
  const dim = size === 'xl' ? 'h-5 w-5 -top-2' : size === 'lg' ? 'h-4 w-4 -top-1.5' : 'h-3.5 w-3.5 -top-1.5';
  const fill =
    ornament === 'imperial'
      ? '#ef4444'
      : ornament === 'emerald'
        ? '#10b981'
        : ornament === 'gold'
          ? '#f59e0b'
          : ornament === 'steel'
            ? '#94a3b8'
            : '#c9763c';
  const stroke = ornament === 'imperial' || ornament === 'gold' ? '#fef08a' : '#fffbeb';

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 ${dim} flex items-center justify-center drop-shadow-xs`}
    >
      <svg viewBox="0 0 24 18" className="h-full w-full">
        {ornament === 'imperial' || ornament === 'gold' ? (
          <path
            d="M2 15L4 5L9 10L12 2L15 10L20 5L22 15H2Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M12 2L20 9L12 16L4 9L12 2Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </span>
  );
};

export const BakeryAvatar: React.FC<BakeryAvatarProps> = ({
  bakeryName,
  avatarUrl,
  avatarPreset,
  frameId = DEFAULT_EQUIPPED_FRAME,
  size = 'md',
  onClick,
  title,
  darkRing = false,
  showPresenceDot,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = sanitizeAvatarUrl(avatarUrl);
  const effectivePreset = avatarPreset ?? deriveDefaultAvatarPreset(bakeryName);
  const showImage = Boolean(safeUrl && !imgFailed);
  const frameMeta = getAvatarFrameMeta(frameId);
  const hasSpecialFrame = frameMeta.id !== 'classic';

  const ringClass = hasSpecialFrame
    ? FRAME_PADDING_MAP[size]
    : darkRing
      ? 'border-2 border-[#f4ba54]/85 bg-[#2a1106] shadow-[0_4px_12px_rgba(0,0,0,0.4)]'
      : 'border-2 border-[#d99b43]/80 bg-[#fff5e2] shadow-2xs';

  const frameStyle = hasSpecialFrame
    ? {
        background: frameMeta.ringGradient,
        boxShadow: `0 0 0 1px rgba(255,255,255,0.28) inset, 0 4px 14px ${frameMeta.outerGlow}`,
      }
    : undefined;

  const content = (
    <>
      {hasSpecialFrame && frameMeta.animated && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
        >
          <span
            className="absolute -inset-[55%] animate-[spin_5s_linear_infinite] motion-reduce:animate-none"
            style={{
              background:
                frameMeta.id === 'vip_imperial_aurora'
                  ? 'conic-gradient(from 0deg, #fde047, #f43f5e, #38bdf8, #fbbf24, #fde047)'
                  : 'conic-gradient(from 0deg, #fef08a, #f59e0b, #fffbeb, #d97706, #fef08a)',
            }}
          />
        </span>
      )}
      <span
        className={`relative z-10 block h-full w-full overflow-hidden ${
          hasSpecialFrame ? 'rounded-[9px] bg-[#261006]' : 'rounded-xl'
        }`}
      >
        {showImage ? (
          <img
            src={safeUrl}
            alt={bakeryName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <BakeryAvatarArtwork preset={effectivePreset} className="h-full w-full" />
        )}
      </span>
      <span className="relative z-20">
        <FrameCornerOrnament ornament={frameMeta.ornament} size={size} />
      </span>
      {showPresenceDot && (
        <span
          className={`absolute -right-0.5 -bottom-0.5 z-20 h-3 w-3 rounded-full border-2 ${
            darkRing ? 'border-[#261006]' : 'border-white'
          } ${PRESENCE_DOT_COLORS[showPresenceDot]}`}
        />
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        title={title}
        aria-label={title || bakeryName}
        style={frameStyle}
        className={`relative shrink-0 cursor-pointer rounded-xl transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#0d9488] active:scale-95 ${SIZE_MAP[size]} ${ringClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      title={title}
      style={frameStyle}
      className={`relative shrink-0 rounded-xl ${SIZE_MAP[size]} ${ringClass}`}
    >
      {content}
    </div>
  );
};

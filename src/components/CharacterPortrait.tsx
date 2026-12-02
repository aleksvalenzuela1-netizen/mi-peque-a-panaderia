/**
 * @file CharacterPortrait.tsx
 * @description Retratos ilustrados estilizados y animados para los personajes principales:
 * - Mentora Panadera (cálida y entusiasta, con pañuelo coral y broche de trigo dorado)
 * - Maestros Rivales de cada país (con su paleta y emblema/atuendo típico por código de país)
 * - Clientes VIP (gourmet elegante con boina, monóculo brillante y pin de Billete Dorado)
 * Soporta expresiones dinámicas (happy, surprised, challenging, celebrating), animación de boca
 * al hablar, parpadeo suave y rebote alegre al aparecer.
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CityDuelConfig } from '../types/bakery';

export type CharacterKind = 'mentor' | 'rival' | 'vip';
export type CharacterExpression = 'happy' | 'surprised' | 'challenging' | 'celebrating';

export interface CharacterPortraitProps {
  kind: CharacterKind;
  expression?: CharacterExpression;
  isTalking?: boolean;
  countryCode?: string;
  rivalPalette?: CityDuelConfig['avatarPalette'];
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animateEntrance?: boolean;
  className?: string;
}

const DEFAULT_RIVAL_PALETTE: CityDuelConfig['avatarPalette'] = {
  coatColor: '#fffdf9',
  apronColor: '#c95d2b',
  scarfColor: '#1e8a7a',
  skinColor: '#e8b994',
  hairColor: '#3a2216',
};

interface CountryAccentMeta {
  ribbon: string;
  trim: string;
  emblem: 'sun' | 'tricolor' | 'sakura' | 'leaf' | 'pretzel' | 'star' | 'crown' | 'flower' | 'diamond';
}

const COUNTRY_ACCENTS: Record<string, CountryAccentMeta> = {
  mx: { ribbon: '#1d8a4e', trim: '#e03e36', emblem: 'sun' },
  fr: { ribbon: '#2563eb', trim: '#ef4444', emblem: 'tricolor' },
  jp: { ribbon: '#ec4899', trim: '#fff1f5', emblem: 'sakura' },
  it: { ribbon: '#16a34a', trim: '#dc2626', emblem: 'leaf' },
  de: { ribbon: '#d97706', trim: '#292524', emblem: 'pretzel' },
  ar: { ribbon: '#38bdf8', trim: '#facc15', emblem: 'sun' },
  br: { ribbon: '#16a34a', trim: '#facc15', emblem: 'diamond' },
  es: { ribbon: '#dc2626', trim: '#facc15', emblem: 'flower' },
  ca: { ribbon: '#dc2626', trim: '#ffffff', emblem: 'leaf' },
  kr: { ribbon: '#2563eb', trim: '#ef4444', emblem: 'flower' },
  tr: { ribbon: '#dc2626', trim: '#fde68a', emblem: 'star' },
  ma: { ribbon: '#b91c1c', trim: '#15803d', emblem: 'star' },
  in: { ribbon: '#f97316', trim: '#16a34a', emblem: 'flower' },
  au: { ribbon: '#0284c7', trim: '#facc15', emblem: 'star' },
  gb: { ribbon: '#1d4ed8', trim: '#dc2626', emblem: 'crown' },
  gr: { ribbon: '#0284c7', trim: '#ffffff', emblem: 'leaf' },
  th: { ribbon: '#9333ea', trim: '#facc15', emblem: 'flower' },
  pt: { ribbon: '#15803d', trim: '#dc2626', emblem: 'diamond' },
  se: { ribbon: '#2563eb', trim: '#facc15', emblem: 'crown' },
  pe: { ribbon: '#dc2626', trim: '#f59e0b', emblem: 'diamond' },
};

const CountryHatEmblem: React.FC<{ countryCode?: string }> = ({ countryCode }) => {
  const meta = COUNTRY_ACCENTS[countryCode ?? 'mx'] ?? COUNTRY_ACCENTS.mx;
  switch (meta.emblem) {
    case 'sakura':
      return (
        <g transform="translate(50 22)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-4.2"
              rx="2.3"
              ry="3.6"
              fill="#f9a8d4"
              stroke="#be185d"
              strokeWidth="0.9"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="1.8" fill="#facc15" />
        </g>
      );
    case 'crown':
      return (
        <path
          d="M42 26L44 18L48 22L50 16L52 22L56 18L58 26Z"
          fill="#fbbf24"
          stroke="#92400e"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    case 'sun':
      return (
        <g transform="translate(50 22)">
          <circle cx="0" cy="0" r="4.3" fill="#fbbf24" stroke="#b45309" strokeWidth="1.1" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-5.5"
              x2="0"
              y2="-7.2"
              stroke="#f59e0b"
              strokeWidth="1.2"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      );
    case 'tricolor':
      return (
        <g>
          <rect x="41" y="18" width="6" height="8" rx="1" fill="#2563eb" />
          <rect x="47" y="18" width="6" height="8" fill="#ffffff" />
          <rect x="53" y="18" width="6" height="8" rx="1" fill="#ef4444" />
          <rect x="41" y="18" width="18" height="8" rx="1.5" fill="none" stroke="#6d3a1a" strokeWidth="1.1" />
        </g>
      );
    case 'pretzel':
      return (
        <path
          d="M44 25C42 21 46 17 50 21C54 17 58 21 56 25C54 27 46 27 44 25Z"
          fill="none"
          stroke="#b45309"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    case 'leaf':
      return (
        <g transform="translate(50 22)">
          <path
            d="M0 -6C4 -3 5 2 0 5C-5 2 -4 -3 0 -6Z"
            fill={meta.ribbon}
            stroke="#3f1f0c"
            strokeWidth="1.1"
          />
          <line x1="0" y1="-4" x2="0" y2="5" stroke="#fff9eb" strokeWidth="1" />
        </g>
      );
    case 'diamond':
      return (
        <g transform="translate(50 22)">
          <polygon
            points="0,-6 6,0 0,6 -6,0"
            fill={meta.trim}
            stroke={meta.ribbon}
            strokeWidth="1.4"
          />
          <circle cx="0" cy="0" r="2" fill={meta.ribbon} />
        </g>
      );
    case 'flower':
      return (
        <g transform="translate(50 22)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx="0"
              cy="-4"
              r="2.2"
              fill={meta.ribbon}
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="2.2" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
        </g>
      );
    default:
      return (
        <polygon
          points="50,15 52,20 57,20 53,23 54.5,28 50,25 45.5,28 47,23 43,20 48,20"
          fill="#fbbf24"
          stroke="#92400e"
          strokeWidth="1.1"
        />
      );
  }
};

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  kind,
  expression = 'happy',
  isTalking = false,
  countryCode,
  rivalPalette,
  size = 'md',
  animateEntrance = true,
  className = '',
}) => {
  const [blinking, setBlinking] = useState(false);
  const [mouthFrame, setMouthFrame] = useState<0 | 1 | 2>(0);

  // Parpadeo suave periódico
  useEffect(() => {
    let blinkTimeout: number | null = null;
    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 145);
    }, 3300);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout !== null) window.clearTimeout(blinkTimeout);
    };
  }, []);

  // Animación de boca mientras habla
  useEffect(() => {
    if (!isTalking) {
      setMouthFrame(0);
      return;
    }
    const frames: Array<0 | 1 | 2> = [1, 2, 1, 0, 2, 1];
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % frames.length;
      setMouthFrame(frames[idx]);
    }, 105);
    return () => window.clearInterval(id);
  }, [isTalking]);

  const sizeClass =
    size === 'xs'
      ? 'h-9 w-9'
      : size === 'sm'
        ? 'h-14 w-14'
        : size === 'lg'
          ? 'h-24 w-24 sm:h-28 sm:w-28'
          : 'h-[78px] w-[78px] sm:h-[88px] sm:w-[88px]';

  const palette = rivalPalette ?? DEFAULT_RIVAL_PALETTE;
  const countryAccent = COUNTRY_ACCENTS[countryCode ?? 'mx'] ?? COUNTRY_ACCENTS.mx;

  // Colores de fondo y piel según personaje
  const bgCircle =
    kind === 'mentor'
      ? { fill: '#ffecc8', ring: '#f59e0b', glow: '#fff8e1' }
      : kind === 'vip'
        ? { fill: '#f4e6ff', ring: '#9333ea', glow: '#faf5ff' }
        : { fill: '#ffe5c4', ring: countryAccent.ribbon, glow: '#fff5e4' };

  const skinColor =
    kind === 'mentor' ? '#f8cba6' : kind === 'vip' ? '#f5cfb2' : palette.skinColor;
  const hairColor =
    kind === 'mentor' ? '#8c3b20' : kind === 'vip' ? '#4a304d' : palette.hairColor;

  const renderEyes = () => {
    if (expression === 'celebrating') {
      return (
        <g stroke="#2d190e" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M38 56C40 52 44 52 46 56" />
          <path d="M54 56C56 52 60 52 62 56" />
        </g>
      );
    }

    if (blinking) {
      return (
        <g stroke="#2d190e" strokeWidth="2.2" strokeLinecap="round">
          <line x1="38" y1="55" x2="45" y2="55" />
          <line x1="55" y1="55" x2="62" y2="55" />
        </g>
      );
    }

    const eyeRadius = expression === 'surprised' ? 3.2 : 2.5;
    return (
      <g>
        <circle cx="42" cy="55" r={eyeRadius} fill="#2a180d" />
        <circle cx="58" cy="55" r={eyeRadius} fill="#2a180d" />
        {/* Brillo expresivo */}
        <circle cx="43" cy="53.8" r="0.95" fill="#ffffff" />
        <circle cx="59" cy="53.8" r="0.95" fill="#ffffff" />
        {kind === 'vip' && (
          /* Monóculo dorado elegante del Cliente VIP */
          <g>
            <circle
              cx="58"
              cy="55"
              r="5.6"
              fill="#e0f2fe"
              fillOpacity="0.32"
              stroke="#eab308"
              strokeWidth="1.6"
            />
            <path d="M63.5 57.5Q66 64 64 72" stroke="#eab308" strokeWidth="1" fill="none" />
          </g>
        )}
      </g>
    );
  };

  const renderBrows = () => {
    if (expression === 'challenging') {
      return (
        <g stroke={hairColor} strokeWidth="2.4" strokeLinecap="round">
          <path d="M37 48.5L45.5 51" />
          <path d="M63 48.5L54.5 51" />
        </g>
      );
    }
    if (expression === 'surprised') {
      return (
        <g stroke={hairColor} strokeWidth="2.1" strokeLinecap="round" fill="none">
          <path d="M37.5 48.5Q42 45 46 48" />
          <path d="M54 48Q58 45 62.5 48.5" />
        </g>
      );
    }
    return (
      <g stroke={hairColor} strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M38 49.5Q42 47.8 45.5 49.2" />
        <path d="M54.5 49.2Q58 47.8 62 49.5" />
      </g>
    );
  };

  const renderMouth = () => {
    // Boca animada cuando está hablando
    if (isTalking && mouthFrame > 0) {
      if (mouthFrame === 2) {
        return (
          <g>
            <ellipse
              cx="50"
              cy="64.5"
              rx={expression === 'surprised' ? 4 : 5}
              ry={expression === 'surprised' ? 4.3 : 3.6}
              fill="#8f2424"
              stroke="#5c1f16"
              strokeWidth="1.5"
            />
            <ellipse cx="50" cy="66.3" rx="2.6" ry="1.3" fill="#f48b84" />
          </g>
        );
      }
      return (
        <ellipse
          cx="50"
          cy="64.3"
          rx="4.2"
          ry="2.2"
          fill="#8f2424"
          stroke="#5c1f16"
          strokeWidth="1.4"
        />
      );
    }

    if (expression === 'surprised') {
      return (
        <circle
          cx="50"
          cy="64.8"
          r="3.4"
          fill="#8f2424"
          stroke="#5c1f16"
          strokeWidth="1.5"
        />
      );
    }

    if (expression === 'celebrating') {
      return (
        <g>
          <path
            d="M43.5 62.5Q50 70.5 56.5 62.5Z"
            fill="#8f2424"
            stroke="#5c1f16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M46.5 65.8Q50 67.8 53.5 65.8" stroke="#f59e96" strokeWidth="1.5" fill="none" />
        </g>
      );
    }

    if (expression === 'challenging') {
      return (
        <path
          d="M44 65.2Q50.5 66.5 56.5 62.4"
          stroke="#5c2816"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
      );
    }

    return (
      <path
        d="M44.5 63.2Q50 67.6 55.5 63.2"
        stroke="#632f18"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
    );
  };

  return (
    <motion.div
      initial={animateEntrance ? { scale: 0.78, y: 14, opacity: 0 } : false}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 18 }}
      className={`relative shrink-0 select-none ${sizeClass} ${className}`}
    >
      <motion.svg
        viewBox="0 0 100 104"
        className="h-full w-full drop-shadow-[0_6px_12px_rgba(48,20,8,0.22)]"
        aria-hidden="true"
        animate={
          isTalking
            ? { y: [0, -2.5, 0, -1.5, 0] }
            : expression === 'celebrating'
              ? { y: [0, -3.5, 0], rotate: [-1.5, 1.5, -1.5] }
              : { y: [0, -1.8, 0] }
        }
        transition={{
          duration: isTalking ? 0.55 : expression === 'celebrating' ? 1.4 : 2.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        {/* Medallón circular luminoso */}
        <circle cx="50" cy="56" r="42" fill={bgCircle.fill} stroke={bgCircle.ring} strokeWidth="3" />
        <circle cx="50" cy="56" r="37.5" fill={bgCircle.glow} opacity="0.55" />

        {/* Destellos de expresión (celebrando o sorprendido) */}
        {(expression === 'celebrating' || expression === 'surprised') && (
          <g>
            <path
              d="M15 26L17 31L22 33L17 35L15 40L13 35L8 33L13 31Z"
              fill={expression === 'celebrating' ? '#fbbf24' : '#38bdf8'}
            />
            <path
              d="M86 22L87.5 26L91.5 27.5L87.5 29L86 33L84.5 29L80.5 27.5L84.5 26Z"
              fill={expression === 'celebrating' ? '#f472b6' : '#fbbf24'}
            />
          </g>
        )}

        {/* Cabello trasero (Mentora con moños cálidos / VIP elegante) */}
        {kind === 'mentor' && (
          <g fill={hairColor} stroke="#5a2210" strokeWidth="1.6">
            <circle cx="29" cy="52" r="8.5" />
            <circle cx="71" cy="52" r="8.5" />
            <path d="M29 48C27 62 31 70 36 72H64C69 70 73 62 71 48Z" />
          </g>
        )}

        {kind === 'vip' && (
          <path
            d="M31 48C30 61 33 67 38 69H62C67 67 70 61 69 48Z"
            fill={hairColor}
          />
        )}

        {/* Torso / atuendo */}
        {kind === 'mentor' && (
          <g>
            {/* Blusa crema y delantal turquesa alegre */}
            <path
              d="M23 92C25 75 34 70 50 70C66 70 75 75 77 92Z"
              fill="#fffdf8"
              stroke="#783d18"
              strokeWidth="2.2"
            />
            <path
              d="M35 72H65L68 92H32L35 72Z"
              fill="#14b8a6"
              stroke="#0f766e"
              strokeWidth="1.8"
            />
            {/* Pañuelo coral cálido */}
            <path
              d="M39 70L50 80L61 70"
              fill="#ee5a4f"
              stroke="#8c261e"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Broche dorado de espiga */}
            <circle cx="50" cy="79" r="3.4" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
          </g>
        )}

        {kind === 'rival' && (
          <g>
            {/* Chaquetilla de Maestro Panadero + delantal del país */}
            <path
              d="M23 92C25 75 34 70 50 70C66 70 75 75 77 92Z"
              fill={palette.coatColor}
              stroke="#6d3a1a"
              strokeWidth="2.2"
            />
            <path
              d="M36 72H64L66 92H34L36 72Z"
              fill={palette.apronColor}
              stroke="#6d3a1a"
              strokeWidth="1.8"
            />
            {/* Pañuelo típico */}
            <path
              d="M40 70L50 79L60 70"
              fill={palette.scarfColor}
              stroke="#6d3a1a"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Medalla dorada de campeón */}
            <circle cx="63" cy="81" r="4.6" fill="#fbbf24" stroke="#92400e" strokeWidth="1.4" />
            <circle cx="63" cy="81" r="2" fill="#fffbeb" />
          </g>
        )}

        {kind === 'vip' && (
          <g>
            {/* Abrigo gourmet ciruela con solapa dorada */}
            <path
              d="M23 92C25 75 34 70 50 70C66 70 75 75 77 92Z"
              fill="#7c3aed"
              stroke="#4c1d95"
              strokeWidth="2.2"
            />
            <path
              d="M41 70L50 84L59 70"
              fill="#fffaf0"
              stroke="#4c1d95"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Corbatín coral */}
            <polygon points="44,74 50,77 44,80" fill="#f43f5e" stroke="#881337" strokeWidth="1" />
            <polygon points="56,74 50,77 56,80" fill="#f43f5e" stroke="#881337" strokeWidth="1" />
            <circle cx="50" cy="77" r="2" fill="#fbbf24" />
            {/* Pin de Billete Dorado */}
            <rect
              x="60"
              y="78"
              width="9"
              height="6"
              rx="1.5"
              fill="#fbbf24"
              stroke="#92400e"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Cuello y Rostro */}
        <rect x="45.5" y="65" width="9" height="8" rx="3" fill={skinColor} />
        <circle cx="50" cy="55" r="17.5" fill={skinColor} stroke="#744221" strokeWidth="2" />

        {/* Flequillo delantero */}
        <path
          d={
            kind === 'mentor'
              ? 'M32.5 51C34 39 66 39 67.5 51C62 44 54 43 49 46C44 43 37 45 32.5 51Z'
              : 'M32.5 50C34 40 66 40 67.5 50C62 44 38 44 32.5 50Z'
          }
          fill={hairColor}
        />

        {/* Mejillas cálidas */}
        <ellipse cx="37.5" cy="60.5" rx="3.4" ry="2" fill="#f4726a" opacity="0.55" />
        <ellipse cx="62.5" cy="60.5" rx="3.4" ry="2" fill="#f4726a" opacity="0.55" />

        {/* Cejas, ojos y boca dinámicos */}
        {renderBrows()}
        {renderEyes()}

        {/* Bigote elegante para rival (sutil) */}
        {kind === 'rival' && (
          <path
            d="M42.5 61C45.5 59.2 48.5 60 50 61.2C51.5 60 54.5 59.2 57.5 61"
            stroke={hairColor}
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {renderMouth()}

        {/* Sombrero / Gorro característico */}
        {kind === 'mentor' && (
          <g>
            <path
              d="M31 37C26 28 31 18 39 20C42 12 58 12 61 20C69 18 74 28 69 37V42H31V37Z"
              fill="#fffdf9"
              stroke="#783d18"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <rect
              x="31"
              y="37.5"
              width="38"
              height="5.5"
              rx="2"
              fill="#fbbf24"
              stroke="#783d18"
              strokeWidth="1.6"
            />
            <circle cx="50" cy="40.2" r="2" fill="#ee5a4f" />
          </g>
        )}

        {kind === 'rival' && (
          <g>
            {/* Gorro alto de Maestro Panadero con cinta y emblema del país */}
            <path
              d="M28 36C23 26 28 14 37 16C40 8 60 8 63 16C72 14 77 26 72 36V42H28V36Z"
              fill="#fffdf9"
              stroke="#6d3a1a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect
              x="28"
              y="36.5"
              width="44"
              height="6"
              rx="2"
              fill={countryAccent.ribbon}
              stroke="#6d3a1a"
              strokeWidth="1.6"
            />
            <line
              x1="31"
              y1="39.5"
              x2="69"
              y2="39.5"
              stroke={countryAccent.trim}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <CountryHatEmblem countryCode={countryCode} />
          </g>
        )}

        {kind === 'vip' && (
          <g>
            {/* Boina gourmet con pluma dorada */}
            <path
              d="M28 41C28 29 41 24 54 25C67 26 75 33 72 41Z"
              fill="#7c3aed"
              stroke="#4c1d95"
              strokeWidth="2"
            />
            <rect
              x="30"
              y="38.5"
              width="40"
              height="4.5"
              rx="2"
              fill="#fbbf24"
              stroke="#783d18"
              strokeWidth="1.4"
            />
            <path
              d="M66 32C73 24 80 22 82 26C77 29 73 33 68 37Z"
              fill="#fbbf24"
              stroke="#92400e"
              strokeWidth="1.3"
            />
          </g>
        )}
      </motion.svg>
    </motion.div>
  );
};

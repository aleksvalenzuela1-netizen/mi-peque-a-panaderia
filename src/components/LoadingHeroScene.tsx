/**
 * @file LoadingHeroScene.tsx
 * @description Portada vectorial de estudio ultra ligera en un único SVG para la pantalla
 * de arranque (~5s) de "Miga Mía": presenta al Maestro Panadero protagonista al centro
 * con iluminación dorada cálida, rodeado por un elenco de 28 personajes variados
 * dispuestos en 3 capas de profundidad equilibradas, animando únicamente por compositor
 * (CSS transform/opacity) sin filtros SVG pesados.
 */

import React from 'react';
import { BAKERY_CAST, CastCharacterSpec } from '../data/bakeryCast';

export const NpcPortraitGraphic: React.FC<{
  spec: CastCharacterSpec;
  showShadow?: boolean;
}> = ({ spec, showShadow = true }) => {
  const { skin, hair, coat, accent, hairStyle, accessory } = spec;
  return (
    <>
      {showShadow && <ellipse cx="0" cy="31" rx="14.5" ry="4.2" fill="#170803" opacity="0.34" />}

      {/* Cabello trasero para melenas largas */}
      {hairStyle === 'long' && (
        <path
          d="M-12.5 -11C-14.5 0 -13.5 10.5 -9.5 14.5H9.5C13.5 10.5 14.5 0 12.5 -11Z"
          fill={hair}
        />
      )}
      {hairStyle === 'bob' && (
        <path
          d="M-12.2 -10C-13.2 -1 -12.2 5.5 -8.2 8.5H8.2C12.2 5.5 13.2 -1 12.2 -10Z"
          fill={hair}
        />
      )}
      {hairStyle === 'bun' && (
        <g>
          <circle cx="0" cy="-21.5" r="5.8" fill={hair} stroke="#2B1107" strokeWidth="0.9" />
          <path d="M-4.5 -19.5Q0 -17.5 4.5 -19.5" stroke={accent} strokeWidth="1.4" fill="none" />
        </g>
      )}

      {/* Torso / abrigo con filo de luz cálida */}
      <path
        d="M-14.2 29C-14.2 14.8 -9.2 8.8 0 8.8C9.2 8.8 14.2 14.8 14.2 29Z"
        fill={coat}
        stroke="#2B1107"
        strokeWidth="1.2"
      />
      <path
        d="M-11.5 13.5C-8 10.4 -4 9.5 0 9.5C4 9.5 8 10.4 11.5 13.5"
        stroke="#FFE8B0"
        strokeWidth="0.85"
        strokeOpacity="0.45"
        fill="none"
      />
      {/* Cuello / solapa clara */}
      <path d="M-5.2 9L0 16.4L5.2 9Z" fill={accent} />

      {/* Bufanda o moño */}
      {accessory === 'scarf' && (
        <path
          d="M-8.5 9C-4 13.2 4 13.2 8.5 9V14.2C4 16.2 -4 16.2 -8.5 14.2Z"
          fill={accent}
          stroke="#2B1107"
          strokeWidth="0.8"
        />
      )}
      {accessory === 'bowtie' && (
        <path d="M-5.2 12L0 14.5L-5.2 17ZM5.2 12L0 14.5L5.2 17Z" fill={accent} />
      )}

      {/* Cabeza con ligero borde dorado superior */}
      <circle cx="0" cy="-6" r="10.6" fill={skin} stroke="#2B1107" strokeWidth="1.15" />
      <circle cx="-5.2" cy="-3.4" r="1.7" fill="#EE826A" opacity="0.42" />
      <circle cx="5.2" cy="-3.4" r="1.7" fill="#EE826A" opacity="0.42" />

      {/* Cabello frontal */}
      {hairStyle === 'short' && (
        <path
          d="M-10.6 -7C-10 -15.2 -5 -18.2 0 -18.2C5 -18.2 10 -15.2 10.6 -7C6 -11.2 -6 -11.2 -10.6 -7Z"
          fill={hair}
        />
      )}
      {hairStyle === 'part' && (
        <path
          d="M-10.6 -6C-10 -15.2 -4 -18.2 1 -18.2C7.2 -18.2 10.6 -13.2 10.6 -6C5 -10.2 1 -12.2 -10.6 -6Z"
          fill={hair}
        />
      )}
      {hairStyle === 'curly' && (
        <path
          d="M-11.2 -6C-13.2 -11.2 -9.2 -16.2 -5 -16.2C-3 -19.2 3 -19.2 5 -16.2C9.2 -16.2 13.2 -11.2 11.2 -6C7 -10.2 -7 -10.2 -11.2 -6Z"
          fill={hair}
        />
      )}
      {(hairStyle === 'bob' || hairStyle === 'long' || hairStyle === 'bun') && (
        <path
          d="M-10.6 -7C-9.6 -14.6 -5 -17.6 0 -17.6C5 -17.6 9.6 -14.6 10.6 -7C5 -11.6 -5 -11.6 -10.6 -7Z"
          fill={hair}
        />
      )}

      {/* Ojos con brillo vivo y sonrisa cálida */}
      <circle cx="-3.5" cy="-5.6" r="1.28" fill="#2A140B" />
      <circle cx="3.5" cy="-5.6" r="1.28" fill="#2A140B" />
      <circle cx="-3.1" cy="-6.0" r="0.38" fill="#FFFDF8" />
      <circle cx="3.9" cy="-6.0" r="0.38" fill="#FFFDF8" />
      <path
        d="M-2.9 -1.5C-1.2 0.35 1.2 0.35 2.9 -1.5"
        stroke="#7A341C"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Accesorios ligeros */}
      {accessory === 'glasses' && (
        <g stroke="#3E2212" strokeWidth="1.1" fill="none">
          <circle cx="-3.6" cy="-5.5" r="2.75" />
          <circle cx="3.6" cy="-5.5" r="2.75" />
          <line x1="-0.85" y1="-5.5" x2="0.85" y2="-5.5" />
        </g>
      )}
      {accessory === 'monocle' && (
        <g>
          <circle cx="3.6" cy="-5.5" r="2.9" stroke="#F6C453" strokeWidth="1.25" fill="none" />
          <line x1="6.3" y1="-4.5" x2="7.5" y2="3" stroke="#F6C453" strokeWidth="0.9" />
        </g>
      )}
      {accessory === 'beret' && (
        <path
          d="M-11 -13C-10 -20.2 6.2 -22.2 11.2 -14C4 -15 -4 -15 -11 -13Z"
          fill={accent}
          stroke="#2B1107"
          strokeWidth="1"
        />
      )}
      {accessory === 'cap' && (
        <g>
          <path d="M-10 -12C-9 -19.2 9 -19.2 10 -12Z" fill={accent} stroke="#2B1107" strokeWidth="1" />
          <path d="M-1 -12H13" stroke="#2B1107" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
      {accessory === 'sunhat' && (
        <g>
          <ellipse cx="0" cy="-14" rx="14.6" ry="3.3" fill="#F2CB78" stroke="#2B1107" strokeWidth="1" />
          <path d="M-7 -14C-6 -20.2 6 -20.2 7 -14Z" fill="#E4B354" stroke="#2B1107" strokeWidth="1" />
        </g>
      )}
      {accessory === 'chef' && (
        <g>
          <path
            d="M-8 -13C-11.2 -21.2 -4 -26.2 0 -24.2C4 -26.2 11.2 -21.2 8 -13Z"
            fill="#FFFDF8"
            stroke="#2B1107"
            strokeWidth="1"
          />
          <rect x="-8" y="-15" width="16" height="3.2" rx="1" fill="#F4C056" />
        </g>
      )}
      {accessory === 'bag' && (
        <g transform="translate(10 18)">
          <rect x="-4" y="-5" width="8" height="10" rx="1.5" fill="#E8B974" stroke="#5A2A10" strokeWidth="1" />
          <ellipse cx="0" cy="-6" rx="2.4" ry="1.8" fill="#D47B2B" />
        </g>
      )}
    </>
  );
};

interface CoverStagePlacement {
  spec: CastCharacterSpec;
  cx: number;
  cy: number;
  scale: number;
  tier: 'back' | 'mid' | 'front';
  swayGroup: 'a' | 'b';
}

// 3 personajes extra de portada para completar 28 personajes alrededor del héroe
const EXTRA_COVER_CAST: CastCharacterSpec[] = [
  {
    id: 26,
    unlockLevel: 1,
    x: 0,
    y: 0,
    scale: 1,
    layer: 'a',
    skin: '#F3C39A',
    hair: '#4B2816',
    coat: '#C84B31',
    accent: '#FFD36E',
    hairStyle: 'short',
    accessory: 'cap',
    nameEs: 'Leo Repartidor Express',
    nameEn: 'Leo Express Rider',
    roleEs: 'Mensajero de pedidos calientes',
    roleEn: 'Hot-order delivery rider',
    cityCode: 'cdmx',
    tier: 'regular',
  },
  {
    id: 27,
    unlockLevel: 1,
    x: 0,
    y: 0,
    scale: 1,
    layer: 'b',
    skin: '#E6AE82',
    hair: '#D9C2A3',
    coat: '#5E3A24',
    accent: '#F4C152',
    hairStyle: 'bun',
    accessory: 'glasses',
    nameEs: 'Abuela Jacinta',
    nameEn: 'Grandma Jacinta',
    roleEs: 'Guardiana del recetario de masa madre',
    roleEn: 'Keeper of the sourdough recipe book',
    cityCode: 'madrid',
    tier: 'frequent',
  },
  {
    id: 28,
    unlockLevel: 1,
    x: 0,
    y: 0,
    scale: 1,
    layer: 'a',
    skin: '#F8CFA9',
    hair: '#2B1B12',
    coat: '#264E70',
    accent: '#F9D162',
    hairStyle: 'part',
    accessory: 'chef',
    nameEs: 'Maestro Antoine',
    nameEn: 'Master Antoine',
    roleEs: 'Jurado internacional de pastelería',
    roleEn: 'International pastry judge',
    cityCode: 'paris',
    tier: 'critic',
  },
];

// Disposición en anfiteatro de 3 niveles de profundidad (28 personajes + Maestro Panadero al centro)
const COVER_STAGE_LAYOUT: ReadonlyArray<{
  cx: number;
  cy: number;
  scale: number;
  tier: 'back' | 'mid' | 'front';
  swayGroup: 'a' | 'b';
}> = [
  // Fila superior / fondo (10 personajes: arco panorámico elevado)
  { cx: 42, cy: 76, scale: 0.62, tier: 'back', swayGroup: 'a' },
  { cx: 84, cy: 67, scale: 0.64, tier: 'back', swayGroup: 'b' },
  { cx: 127, cy: 60, scale: 0.65, tier: 'back', swayGroup: 'a' },
  { cx: 171, cy: 55, scale: 0.66, tier: 'back', swayGroup: 'b' },
  { cx: 216, cy: 52, scale: 0.67, tier: 'back', swayGroup: 'a' },
  { cx: 304, cy: 52, scale: 0.67, tier: 'back', swayGroup: 'b' },
  { cx: 349, cy: 55, scale: 0.66, tier: 'back', swayGroup: 'a' },
  { cx: 393, cy: 60, scale: 0.65, tier: 'back', swayGroup: 'b' },
  { cx: 436, cy: 67, scale: 0.64, tier: 'back', swayGroup: 'a' },
  { cx: 478, cy: 76, scale: 0.62, tier: 'back', swayGroup: 'b' },

  // Fila media (10 personajes: flanqueando el aura dorada central)
  { cx: 34, cy: 112, scale: 0.74, tier: 'mid', swayGroup: 'b' },
  { cx: 74, cy: 103, scale: 0.76, tier: 'mid', swayGroup: 'a' },
  { cx: 116, cy: 96, scale: 0.78, tier: 'mid', swayGroup: 'b' },
  { cx: 158, cy: 91, scale: 0.8, tier: 'mid', swayGroup: 'a' },
  { cx: 198, cy: 88, scale: 0.81, tier: 'mid', swayGroup: 'b' },
  { cx: 322, cy: 88, scale: 0.81, tier: 'mid', swayGroup: 'a' },
  { cx: 362, cy: 91, scale: 0.8, tier: 'mid', swayGroup: 'b' },
  { cx: 404, cy: 96, scale: 0.78, tier: 'mid', swayGroup: 'a' },
  { cx: 446, cy: 103, scale: 0.76, tier: 'mid', swayGroup: 'b' },
  { cx: 486, cy: 112, scale: 0.74, tier: 'mid', swayGroup: 'a' },

  // Fila frontal (8 personajes: primer plano a izquierda y derecha del Maestro Panadero)
  { cx: 44, cy: 154, scale: 0.88, tier: 'front', swayGroup: 'a' },
  { cx: 88, cy: 147, scale: 0.91, tier: 'front', swayGroup: 'b' },
  { cx: 134, cy: 141, scale: 0.94, tier: 'front', swayGroup: 'a' },
  { cx: 180, cy: 137, scale: 0.96, tier: 'front', swayGroup: 'b' },
  { cx: 340, cy: 137, scale: 0.96, tier: 'front', swayGroup: 'a' },
  { cx: 386, cy: 141, scale: 0.94, tier: 'front', swayGroup: 'b' },
  { cx: 432, cy: 147, scale: 0.91, tier: 'front', swayGroup: 'a' },
  { cx: 476, cy: 154, scale: 0.88, tier: 'front', swayGroup: 'b' },
];

const FULL_COVER_CAST: CastCharacterSpec[] = [...BAKERY_CAST, ...EXTRA_COVER_CAST];

const STAGE_PLACEMENTS: CoverStagePlacement[] = COVER_STAGE_LAYOUT.map((slot, index) => ({
  spec: FULL_COVER_CAST[index % FULL_COVER_CAST.length],
  ...slot,
}));

interface LoadingHeroSceneProps {
  isLowSpec: boolean;
}

export const LoadingHeroScene: React.FC<LoadingHeroSceneProps> = ({ isLowSpec }) => {
  const backTierA = STAGE_PLACEMENTS.filter((p) => p.tier === 'back' && p.swayGroup === 'a');
  const backTierB = STAGE_PLACEMENTS.filter((p) => p.tier === 'back' && p.swayGroup === 'b');
  const midTierA = STAGE_PLACEMENTS.filter((p) => p.tier === 'mid' && p.swayGroup === 'a');
  const midTierB = STAGE_PLACEMENTS.filter((p) => p.tier === 'mid' && p.swayGroup === 'b');
  const frontTierA = STAGE_PLACEMENTS.filter((p) => p.tier === 'front' && p.swayGroup === 'a');
  const frontTierB = STAGE_PLACEMENTS.filter((p) => p.tier === 'front' && p.swayGroup === 'b');

  return (
    <svg
      viewBox="0 0 520 218"
      className="h-[152px] w-full max-w-[490px] shrink-0 select-none sm:h-[188px] [@media(max-height:580px)]:h-[124px]"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroGoldenSunburst" cx="50%" cy="54%" r="52%">
          <stop offset="0%" stopColor="#FFF3B8" stopOpacity="0.72" />
          <stop offset="38%" stopColor="#FFC952" stopOpacity="0.38" />
          <stop offset="72%" stopColor="#E07A24" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#2C1106" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bakerCenterRim" cx="50%" cy="48%" r="36%">
          <stop offset="0%" stopColor="#FFF9DF" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#FFD261" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F29438" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="stagePodiumGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7A3616" />
          <stop offset="100%" stopColor="#311206" />
        </linearGradient>
        <linearGradient id="goldArchStroke" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F5B947" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#FFE89E" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#F5B947" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Silueta arquitectónica sutil de la panadería y casas del barrio al fondo */}
      <g opacity="0.36">
        {/* Casas laterales del vecindario */}
        <path
          d="M18 148V58L58 34L98 58V148Z"
          fill="#3E1A0B"
          stroke="#A85D28"
          strokeWidth="1"
        />
        <path
          d="M422 148V58L462 34L502 58V148Z"
          fill="#3E1A0B"
          stroke="#A85D28"
          strokeWidth="1"
        />
        {/* Fachada central de la Boulangerie con ventanales arqueados cálidos */}
        <rect
          x="104"
          y="24"
          width="312"
          height="122"
          rx="10"
          fill="#4A1F0D"
          stroke="#C97B36"
          strokeWidth="1.2"
        />
        {/* Toldo clásico a rayas en la parte superior */}
        <path
          d="M112 36H408L416 50H104Z"
          fill="#8E331D"
          stroke="#F6C358"
          strokeWidth="0.9"
        />
        {/* Ventanales iluminados de la panadería */}
        <path d="M138 98V58C138 46 168 46 168 58V98Z" fill="#FFB94E" opacity="0.28" />
        <path d="M352 98V58C352 46 382 46 382 58V98Z" fill="#FFB94E" opacity="0.28" />
      </g>

      {/* Resplandor dorado envolvente de portada de estudio */}
      <ellipse cx="260" cy="116" rx="248" ry="96" fill="url(#heroGoldenSunburst)" />

      {/* Rayos de luz dorada suaves detrás del elenco */}
      <g opacity="0.18" fill="#FFE28A">
        <polygon points="260,122 110,12 148,12" />
        <polygon points="260,122 196,8 232,8" />
        <polygon points="260,122 288,8 324,8" />
        <polygon points="260,122 372,12 410,12" />
        <polygon points="260,122 36,36 68,22" />
        <polygon points="260,122 452,22 484,36" />
      </g>

      {/* Arco dorado ornamental y guirnalda festiva de panadería */}
      <path
        d="M 36 144 A 228 118 0 0 1 484 144"
        fill="none"
        stroke="url(#goldArchStroke)"
        strokeWidth="1.6"
        strokeDasharray="5 4"
      />

      {/* Destellos cálidos de harina y luz dorada */}
      <g fill="#FFF2B2" opacity="0.75">
        <circle cx="96" cy="36" r="1.8" />
        <circle cx="164" cy="24" r="2.2" />
        <circle cx="260" cy="16" r="2.5" />
        <circle cx="356" cy="24" r="2.2" />
        <circle cx="424" cy="36" r="1.8" />
        <circle cx="62" cy="54" r="1.5" />
        <circle cx="458" cy="54" r="1.5" />
      </g>

      {/* Tarima escalonada del elenco en el fondo */}
      <ellipse cx="260" cy="184" rx="242" ry="26" fill="#1C0903" opacity="0.62" />
      <ellipse cx="260" cy="179" rx="224" ry="21" fill="url(#stagePodiumGrad)" stroke="#B86B2B" strokeWidth="1" />
      <ellipse cx="260" cy="174" rx="164" ry="15" fill="#632910" opacity="0.7" />

      {/* ==================== CAPA 1: FILA TRASERA (10 PERSONAJES) ==================== */}
      <g opacity="0.88" className={isLowSpec ? undefined : 'bakery-crowd-sway-a'}>
        {backTierA.map((item) => (
          <g
            key={`back-a-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>
      <g opacity="0.88" className={isLowSpec ? undefined : 'bakery-crowd-sway-b'}>
        {backTierB.map((item) => (
          <g
            key={`back-b-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>

      {/* ==================== CAPA 2: FILA MEDIA (10 PERSONAJES) ==================== */}
      <g opacity="0.95" className={isLowSpec ? undefined : 'bakery-crowd-sway-b'}>
        {midTierB.map((item) => (
          <g
            key={`mid-b-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>
      <g opacity="0.95" className={isLowSpec ? undefined : 'bakery-crowd-sway-a'}>
        {midTierA.map((item) => (
          <g
            key={`mid-a-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>

      {/* ==================== CAPA 3: FILA FRONTAL (8 PERSONAJES) ==================== */}
      <g className={isLowSpec ? undefined : 'bakery-crowd-sway-a'}>
        {frontTierA.map((item) => (
          <g
            key={`front-a-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>
      <g className={isLowSpec ? undefined : 'bakery-crowd-sway-b'}>
        {frontTierB.map((item) => (
          <g
            key={`front-b-${item.spec.id}`}
            transform={`translate(${item.cx} ${item.cy}) scale(${item.scale})`}
          >
            <NpcPortraitGraphic spec={item.spec} />
          </g>
        ))}
      </g>

      {/* Halo dorado focal exclusivo detrás del Maestro Panadero central */}
      <circle cx="260" cy="126" r="72" fill="url(#bakerCenterRim)" />

      {/* ==================== PROTAGONISTA CENTRAL: MAESTRO PANADERO ==================== */}
      <g
        transform="translate(260 134) scale(1.38)"
        className={isLowSpec ? undefined : 'bakery-emblem-float'}
      >
        {/* Sombra y alfombra/pedestal de honor dorado del protagonista */}
        <ellipse cx="0" cy="40" rx="34" ry="8" fill="#140602" opacity="0.55" />
        <ellipse
          cx="0"
          cy="37.5"
          rx="28"
          ry="6"
          fill="#E89A2E"
          stroke="#FFE89C"
          strokeWidth="1.1"
          opacity="0.9"
        />
        <ellipse cx="0" cy="37" rx="22" ry="4" fill="#FFF1B8" opacity="0.45" />

        {/* Resplandor de silueta cálida (rim light) alrededor de los hombros */}
        <path
          d="M-23.5 37C-23.5 16.5 -14.5 8.2 0 8.2C14.5 8.2 23.5 16.5 23.5 37"
          fill="none"
          stroke="#FFE694"
          strokeWidth="2.4"
          opacity="0.75"
        />

        {/* Cuerpo del panadero: filipina doble botonadura crema y delantal maestro */}
        <path
          d="M-22 37C-22 17.5 -13.5 9.5 0 9.5C13.5 9.5 22 17.5 22 37Z"
          fill="#FFF9EE"
          stroke="#3A1809"
          strokeWidth="1.45"
        />
        {/* Mangas y brazos sosteniendo la bandeja real de panes */}
        <path
          d="M-21 18C-25 22 -25 30 -18 33M21 18C25 22 25 30 18 33"
          stroke="#FFF5E1"
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Delantal artesanal marrón canela con tirantes y ribete dorado */}
        <path
          d="M-13 13H13L15 37H-15Z"
          fill="#8E421B"
          stroke="#3A1809"
          strokeWidth="1.3"
        />
        <path d="M-13 16.5H13" stroke="#F6C453" strokeWidth="1.1" />
        <rect
          x="-7"
          y="22"
          width="14"
          height="8.5"
          rx="2"
          fill="#B65B29"
          stroke="#51210C"
          strokeWidth="1"
        />
        {/* Espiga dorada bordada en el bolsillo del delantal */}
        <path d="M0 28.5V24M-2 26L0 24.5L2 26" stroke="#FFE184" strokeWidth="1" strokeLinecap="round" fill="none" />

        {/* Pañuelo terracota de maestro panadero con nudo dorado */}
        <path d="M-9 9.8L0 18L9 9.8Z" fill="#E3533D" stroke="#3A1809" strokeWidth="1.1" />
        <circle cx="0" cy="14.2" r="2.1" fill="#FFD15C" stroke="#3A1809" strokeWidth="0.9" />

        {/* Cabeza carismática con luz cálida de horno */}
        <circle cx="0" cy="-7.2" r="13.8" fill="#F6C9A1" stroke="#3A1809" strokeWidth="1.4" />
        <path
          d="M-11 -14.5C-6 -19.5 6 -19.5 11 -14.5"
          stroke="#FFF3C4"
          strokeWidth="1.2"
          fill="none"
          opacity="0.7"
        />
        {/* Mejillas sonrosadas */}
        <circle cx="-7.2" cy="-4" r="2.3" fill="#EE826A" opacity="0.58" />
        <circle cx="7.2" cy="-4" r="2.3" fill="#EE826A" opacity="0.58" />

        {/* Cejas cálidas y ojos expresivos con doble brillo */}
        <path
          d="M-6.8 -10.8Q-4.4 -12.2 -2.1 -10.8M2.1 -10.8Q4.4 -12.2 6.8 -10.8"
          stroke="#5A2C14"
          strokeWidth="1.15"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="-4.4" cy="-7.8" r="1.75" fill="#2A140A" />
        <circle cx="4.4" cy="-7.8" r="1.75" fill="#2A140A" />
        <circle cx="-3.8" cy="-8.4" r="0.6" fill="#FFFFFF" />
        <circle cx="5.0" cy="-8.4" r="0.6" fill="#FFFFFF" />

        {/* Bigote artesanal y sonrisa acogedora */}
        <path
          d="M-7 -2.3C-4.4 -4.6 -1.1 -3.9 0 -2.3C1.1 -3.9 4.4 -4.6 7 -2.3C4.5 -0.9 1.6 -1.3 0 -2.0C-1.6 -1.3 -4.5 -0.9 -7 -2.3Z"
          fill="#5E2F16"
        />
        <path
          d="M-3.8 0.4C-1.5 2.6 1.5 2.6 3.8 0.4"
          stroke="#7A341C"
          strokeWidth="1.45"
          strokeLinecap="round"
          fill="none"
        />

        {/* Toque / Gorro alto de Maestro Panadero plisado con banda dorada y emblema */}
        <path
          d="M-12.5 -18C-18 -27 -11.5 -38.5 -3.2 -36.2C-1 -39.5 3 -39.5 5.2 -36.2C13.5 -38.5 18 -27 12.5 -18Z"
          fill="#FFFDF9"
          stroke="#3A1809"
          strokeWidth="1.4"
        />
        <line x1="-5.5" y1="-22" x2="-6.5" y2="-32" stroke="#E5D5BA" strokeWidth="1.15" strokeLinecap="round" />
        <line x1="0" y1="-22" x2="0" y2="-33.5" stroke="#E5D5BA" strokeWidth="1.15" strokeLinecap="round" />
        <line x1="5.5" y1="-22" x2="6.5" y2="-32" stroke="#E5D5BA" strokeWidth="1.15" strokeLinecap="round" />
        <rect
          x="-12.5"
          y="-20.2"
          width="25"
          height="5.4"
          rx="1.8"
          fill="#FFD15C"
          stroke="#3A1809"
          strokeWidth="1.2"
        />
        <circle cx="0" cy="-17.5" r="1.9" fill="#FFF7D6" stroke="#8C4315" strokeWidth="0.8" />

        {/* Baguette crujiente a la derecha */}
        <g transform="translate(16.5 15.5) rotate(-24)">
          <ellipse cx="0" cy="0" rx="5.5" ry="14.2" fill="#DC7D29" stroke="#4D210B" strokeWidth="1.2" />
          <path
            d="M-2.3 -7.5L2.3 -4.5M-2.3 -1.2L2.3 1.8M-2.3 5L2.3 8"
            stroke="#FFE9B0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>

        {/* Hogaza dorada de masa madre a la izquierda */}
        <g transform="translate(-15.5 19)">
          <ellipse cx="0" cy="0" rx="9.2" ry="6.6" fill="#E38B32" stroke="#4D210B" strokeWidth="1.2" />
          <path
            d="M-3.8 -2.2L0 1.6M1.5 -2.6L4.8 1.2"
            stroke="#FFEBB8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </g>

        {/* Bandeja central de madera con croissant dorado recién horneado y aroma */}
        <g transform="translate(0 30)">
          <rect
            x="-14"
            y="0"
            width="28"
            height="4"
            rx="2"
            fill="#6B3012"
            stroke="#2B1005"
            strokeWidth="1"
          />
          <path
            d="M-7 0C-6 -5.5 6 -5.5 7 0Z"
            fill="#F4A836"
            stroke="#59240C"
            strokeWidth="1"
          />
          <path
            d="M-3.5 -1.8Q0 -4.2 3.5 -1.8"
            stroke="#FFF1BE"
            strokeWidth="1.1"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
    </svg>
  );
};

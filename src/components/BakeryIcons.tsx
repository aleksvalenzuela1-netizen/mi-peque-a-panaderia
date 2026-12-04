/**
 * @file BakeryIcons.tsx
 * @description Sistema de íconos SVG unificado para Miga Mía.
 * Todos los íconos comparten rejilla 24×24, trazo redondeado (strokeWidth = 2),
 * esquinas suaves y proporción legible a tamaño pequeño en móvil y escritorio.
 */

import React from 'react';

export interface BakeryIconProps extends React.SVGProps<SVGSVGElement> {
  strokeWidth?: number;
  filled?: boolean;
}

/** Horno artesanal de cúpula y boca arqueada (diferenciado de la racha de servicio) */
export const ArtisanOvenIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M4 20V11a8 8 0 0 1 16 0v9" />
    <path d="M3 20h18" />
    <path d="M9 20v-4a3 3 0 0 1 6 0v4" />
    <path d="M12 3v2" />
    <path d="M7.5 8.5h9" />
  </svg>
);

/** Vitrina expositora acristalada de 2 bandejas con reflejo limpio */
export const DisplayVitrineIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M4 13L6.2 5.5A2 2 0 0 1 8.1 4h7.8a2 2 0 0 1 1.9 1.5L20 13" />
    <rect x="3" y="13" width="18" height="6.5" rx="1.5" />
    <path d="M7 9.5h10" />
    <path d="M9.5 6.5l-1.5 3" />
    <path d="M7 19.5V21" />
    <path d="M17 19.5V21" />
  </svg>
);

/** Moneda artesanal de caja con ribete interior */
export const BakeryCoinIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.4.7-2.4 1.8 0 1.2 1 1.6 2.5 2s2.5.8 2.5 2.1c0 1.2-1.1 2-2.6 2-1.2 0-2.2-.5-2.7-1.3" />
    <path d="M12 6.5v11" />
  </svg>
);

/** Boleto Dorado con muescas laterales limpias */
export const GoldenTicketIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M3 8.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5V14a2 2 0 0 0 0-4V8.5Z" />
    <path d="M9 7v10" strokeDasharray="2 2" />
    <path d="M14.8 10.2l.6 1.2 1.3.2-.9.9.2 1.3-1.2-.6-1.2.6.2-1.3-.9-.9 1.3-.2.6-1.2Z" />
  </svg>
);

/** Miga de Oro / Croissant dorado artesanal */
export const GoldenCrumbIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M5.2 17.5c-1.8-2.2-1.6-5.7.6-8.4 2.5-3.1 6.7-4.7 10.6-3.7 2.8.7 4.4 2.8 4.1 5-.3 2-2.2 3.1-4.1 2.7" />
    <path d="M5.2 17.5c2.2 1.7 5.5 1.3 7.8-1 1.6-1.6 2.5-3.4 3.4-5.4" />
    <path d="M8.5 7.2l2.3 4.3" />
    <path d="M12.6 5.6l1 4.4" />
  </svg>
);

/** Saco de harina artesanal atado */
export const FlourSackIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M8.5 4.5L10 7h4l1.5-2.5" />
    <path d="M9 7h6" />
    <path d="M9.5 7C6.8 9.2 5 12.6 5 16a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4c0-3.4-1.8-6.8-4.5-9" />
    <path d="M12 11.5v5" />
    <path d="M10 13.5l2-2 2 2" />
  </svg>
);

/** Fachada de panadería artesanal con toldo y ventanal */
export const StorefrontAwningIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M3 10l1.5-5.5A1.5 1.5 0 0 1 6 3.5h12a1.5 1.5 0 0 1 1.5 1L21 10" />
    <path d="M3 10a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0" />
    <path d="M5 12v8.5h14V12" />
    <rect x="8.5" y="14" width="7" height="4" rx="0.8" />
  </svg>
);

/** Estrella artesanal de esquinas suaves para Nivel y Reputación */
export const ArtisanStarIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  filled = false,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M12 3.2l2.6 5.2 5.7.8-4.1 4 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.1-4 5.7-.8L12 3.2Z" />
  </svg>
);

/** Gorro de panadero artesanal */
export const ChefToqueIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M7 15a4 4 0 0 1-1.3-7.8A4.5 4.5 0 0 1 12 4.5a4.5 4.5 0 0 1 6.3 2.7A4 4 0 0 1 17 15" />
    <rect x="7" y="15" width="10" height="4.5" rx="1" />
    <path d="M10 15v-2.5" />
    <path d="M14 15v-2.5" />
  </svg>
);

/** Timbre/caja de recepción para Cajero */
export const CashierBellIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M4 17a8 8 0 0 1 16 0" />
    <path d="M3 19.5h18" />
    <path d="M12 6.5V9" />
    <path d="M9.5 6.5h5" />
    <path d="M9 13.5a3 3 0 0 1 2-2.2" />
  </svg>
);

/** Llama limpia de racha de servicio */
export const ServiceStreakIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M12.5 3c.6 3-1.4 4.8-2.6 6.4-1.2 1.5-2.4 2.8-2.4 5a4.5 4.5 0 0 0 9 0c0-3.2-2.2-5.6-4-11.4Z" />
    <path d="M12 19a2 2 0 0 0 2-2c0-1.1-.8-1.9-2-3-1.2 1.1-2 1.9-2 3a2 2 0 0 0 2 2Z" />
  </svg>
);

/** Banderines festivos para clima de Festival */
export const FestivalBuntingIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <path d="M3 6.5c6 3 12 3 18 0" />
    <path d="M5 7.5l2 6 2-5" />
    <path d="M10.2 8.7L12 15l1.8-6.3" />
    <path d="M15 8.5l2 5 2-6" />
  </svg>
);

/** Globo estilizado para sucursales del mundo */
export const CityGlobeIcon: React.FC<BakeryIconProps> = ({
  strokeWidth = 2,
  className = 'h-3.5 w-3.5',
  ...props
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M3.6 9h16.8" />
    <path d="M3.6 15h16.8" />
    <path d="M12 3a13 13 0 0 1 0 18" />
    <path d="M12 3a13 13 0 0 0 0 18" />
  </svg>
);

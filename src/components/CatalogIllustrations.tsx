import React from 'react';
import type {
  GoldenRewardId,
  PromoterSkinId,
  SecurityUpgradeId,
  ShopItemCategory,
  ShopItemId,
  StaffRole,
  UpgradeId,
} from '../types/bakery';
import type { PrincipalBakerId } from '../data/expansionV11';

interface ShopIllustrationProps {
  itemId: ShopItemId | GoldenRewardId | string;
  category?: ShopItemCategory | 'vip' | string;
  isSeating?: boolean;
  className?: string;
}

/**
 * Ilustraciones SVG detalladas y coloridas para todas las tarjetas de:
 * - Mesas y Asientos
 * - Objetos y Herramientas Útiles
 * - Adornos y Máquinas
 * - Recompensas VIP
 */
export const ShopItemIllustration: React.FC<ShopIllustrationProps> = ({
  itemId,
  category,
  isSeating,
  className = 'w-11 h-11',
}) => {
  const id = String(itemId);

  if (id === 'machVendingSnacks') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#EFF6FF" />
        {/* Cuerpo de la máquina expendedora */}
        <rect x="13" y="6" width="22" height="36" rx="3" fill="#1E3A8A" stroke="#172554" strokeWidth="1.4" />
        {/* Ventana de cristal */}
        <rect x="16" y="9" width="16" height="20" rx="1.5" fill="#BFDBFE" stroke="#3B82F6" strokeWidth="1.2" />
        {/* Baldas de snacks y bebidas */}
        <line x1="16" y1="14" x2="32" y2="14" stroke="#1E3A8A" strokeWidth="1" />
        <line x1="16" y1="19" x2="32" y2="19" stroke="#1E3A8A" strokeWidth="1" />
        <line x1="16" y1="24" x2="32" y2="24" stroke="#1E3A8A" strokeWidth="1" />
        {/* Snacks coloridos en la vitrina */}
        <circle cx="20" cy="11.5" r="1.6" fill="#EF4444" />
        <circle cx="24" cy="11.5" r="1.6" fill="#F59E0B" />
        <circle cx="28" cy="11.5" r="1.6" fill="#10B981" />
        <rect x="19" y="16" width="3" height="3" fill="#EC4899" />
        <rect x="24" y="16" width="3" height="3" fill="#8B5CF6" />
        <rect x="21" y="21" width="4" height="3" fill="#F97316" />
        {/* Panel inferior de botones y ranura de entrega */}
        <rect x="16" y="31" width="16" height="4" rx="1" fill="#3B82F6" />
        <circle cx="19" cy="33" r="1" fill="#FBBF24" />
        <circle cx="24" cy="33" r="1" fill="#10B981" />
        <circle cx="29" cy="33" r="1" fill="#EF4444" />
        <rect x="19" y="37" width="10" height="3" rx="0.8" fill="#0F172A" />
      </svg>
    );
  }

  // 1) MESAS Y ASIENTOS
  if (id === 'objCafeTable' || id.startsWith('station_table_')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        {/* Silla lateral de roble */}
        <path d="M9 17V36M9 27H16.5V36" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="13" cy="26.5" rx="4.2" ry="1.6" fill="#D97706" stroke="#78350F" strokeWidth="1.1" />
        {/* Pedestal de hierro y base */}
        <rect x="24.8" y="23" width="2.4" height="13" fill="#44403C" />
        <ellipse cx="26" cy="36.5" rx="6.2" ry="2" fill="#292524" />
        {/* Cubierta de mármol con aro de latón */}
        <ellipse cx="26" cy="21.5" rx="11.5" ry="4.2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
        <ellipse cx="26" cy="20.8" rx="10.2" ry="3.4" fill="#FFFBEB" stroke="#E7E5E4" strokeWidth="1" />
        {/* Florero menta con flor coral y taza de café */}
        <rect x="21.5" y="15.5" width="3.2" height="4.8" rx="1.2" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1" />
        <circle cx="23.1" cy="14.2" r="2.2" fill="#FB7185" />
        <rect x="27.5" y="17.2" width="3.8" height="3.2" rx="0.9" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.1" />
        <path d="M31.3 18H32.3C33 18 33 19.8 32.3 19.8H31.3" stroke="#78350F" strokeWidth="1.1" />
      </svg>
    );
  }

  if (isSeating || id.startsWith('obj') && (id.includes('Table') || id.includes('Chair') || id.includes('Bench') || id.includes('Booth') || id.includes('Stool') || id.includes('Sofa') || id.includes('Terrace'))) {
    const isBoothOrSofa = id.includes('Booth') || id.includes('Sofa') || id.includes('Bench');
    const isTerrace = id.includes('Terrace') || id.includes('Parasol');
    const isHighBar = id.includes('Stool') || id.includes('Bar');

    if (isTerrace) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="url(#terraceBg)" />
          <defs>
            <linearGradient id="terraceBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FDE68A" />
            </linearGradient>
          </defs>
          {/* Sombrilla bistró */}
          <path d="M10 18C14 10 34 10 38 18Z" fill="#E11D48" stroke="#881337" strokeWidth="1.4" />
          <path d="M18 18C20 11 28 11 30 18Z" fill="#FFFBEB" />
          <rect x="23" y="18" width="2" height="17" fill="#78350F" />
          {/* Mesa y sillas */}
          <ellipse cx="24" cy="28" rx="9" ry="3" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
          <path d="M12 27V36M12 31H17V36" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M36 27V36M36 31H31V36" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="22" cy="26.5" r="1.5" fill="#FFF" />
          <circle cx="26.5" cy="26.8" r="1.5" fill="#F59E0B" />
        </svg>
      );
    }

    if (isBoothOrSofa) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#FCE7F3" />
          {/* Respaldo acolchado */}
          <rect x="8" y="13" width="10" height="22" rx="4" fill="#BE185D" stroke="#831843" strokeWidth="1.4" />
          <rect x="30" y="13" width="10" height="22" rx="4" fill="#BE185D" stroke="#831843" strokeWidth="1.4" />
          <rect x="11" y="25" width="9" height="6" rx="2" fill="#F43F5E" stroke="#831843" strokeWidth="1.2" />
          <rect x="28" y="25" width="9" height="6" rx="2" fill="#F43F5E" stroke="#831843" strokeWidth="1.2" />
          {/* Mesa central */}
          <rect x="17" y="21" width="14" height="4" rx="1.8" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
          <rect x="22.8" y="25" width="2.4" height="11" fill="#57534E" />
          <rect x="19" y="35" width="10" height="2" rx="1" fill="#44403C" />
          {/* Taza y croissant */}
          <rect x="20" y="18" width="3.2" height="3" rx="0.8" fill="#FFF" stroke="#78350F" strokeWidth="1" />
          <path d="M25.5 20C26.5 18.2 28.5 18.2 29.5 20" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    if (isHighBar) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
          <rect x="10" y="17" width="28" height="4.5" rx="2" fill="#92400E" stroke="#451A03" strokeWidth="1.4" />
          <rect x="14" y="21.5" width="2.5" height="15" fill="#78350F" />
          <rect x="31.5" y="21.5" width="2.5" height="15" fill="#78350F" />
          {/* Bancos altos */}
          <ellipse cx="19" cy="26" rx="4" ry="1.8" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
          <path d="M17.5 28L16.5 36M20.5 28L21.5 36M17 32H21" stroke="#44403C" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="29" cy="26" rx="4" ry="1.8" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
          <path d="M27.5 28L26.5 36M30.5 28L31.5 36M27 32H31" stroke="#44403C" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    }

    // Mesa y sillas bistró clásica
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        {/* Mantel y cubierta de mesa */}
        <ellipse cx="24" cy="23" rx="11" ry="4.2" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <ellipse cx="24" cy="22.3" rx="8.5" ry="2.7" fill="#FFFBEB" />
        <rect x="22.7" y="27" width="2.6" height="10" fill="#57534E" />
        <ellipse cx="24" cy="37" rx="5.5" ry="1.8" fill="#44403C" />
        {/* Sillas laterales */}
        <path d="M10 19V35M10 28H16V35" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M38 19V35M38 28H32V35" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Taza de café y platillo */}
        <circle cx="21.5" cy="21.8" r="2" fill="#78350F" />
        <circle cx="26.5" cy="22" r="2.2" fill="#F59E0B" />
      </svg>
    );
  }

  // 2) BARRA DE CUBIERTOS Y CONDIMENTOS (objCutleryCondimentBar)
  if (id === 'objCutleryCondimentBar') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        {/* Mueble organizador de madera */}
        <rect x="9" y="22" width="30" height="15" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <rect x="11" y="25" width="12" height="9" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1" />
        <rect x="25" y="25" width="12" height="9" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1" />
        {/* Cubiertos y servilletero */}
        <rect x="12" y="14" width="6" height="8" rx="1.2" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
        <path d="M22 13V22M20.5 13V16.5M23.5 13V16.5" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="28" cy="15" rx="2" ry="2.6" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
        <path d="M28 17.6V22" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
        {/* Frascos de canela/azúcar */}
        <rect x="32" y="15" width="4.5" height="7" rx="1.2" fill="#EF4444" stroke="#991B1B" strokeWidth="1.1" />
        <rect x="32.5" y="13.5" width="3.5" height="2" rx="0.6" fill="#E2E8F0" />
      </svg>
    );
  }

  // 3) MÁQUINA DE CAFETERÍA / ESPRESSO (machEspressoBarista)
  if (id === 'machEspressoBarista' || id.includes('Espresso') || id.includes('Coffee')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FDE68A" />
        {/* Cuerpo metálico y cobre de cafetera espresso */}
        <rect x="10" y="12" width="28" height="25" rx="4" fill="#B45309" stroke="#451A03" strokeWidth="1.6" />
        <rect x="12" y="14" width="24" height="6" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
        {/* Manómetros */}
        <circle cx="18" cy="17" r="2" fill="#FFF" stroke="#1E293B" strokeWidth="1" />
        <circle cx="24" cy="17" r="2" fill="#EF4444" />
        <circle cx="30" cy="17" r="2" fill="#10B981" />
        {/* Grupos de extracción y portafiltros */}
        <rect x="14" y="21.5" width="20" height="11" rx="1.5" fill="#1E293B" />
        <rect x="17" y="22.5" width="4" height="3" rx="0.8" fill="#94A3B8" />
        <rect x="27" y="22.5" width="4" height="3" rx="0.8" fill="#94A3B8" />
        {/* Tazas con espuma crema */}
        <rect x="16.5" y="27.5" width="5" height="4.2" rx="1" fill="#FFF" stroke="#D97706" strokeWidth="1" />
        <rect x="26.5" y="27.5" width="5" height="4.2" rx="1" fill="#FFF" stroke="#D97706" strokeWidth="1" />
        {/* Vapor */}
        <path d="M19 9C18 7.5 20 6.5 19 5M29 9C28 7.5 30 6.5 29 5" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // 4) HORNOS Y MÁQUINAS DE HORNEADO
  if (id.includes('Oven') || id === 'rewardGoldenOven') {
    const isGolden = id === 'rewardGoldenOven' || id.includes('Rotary');
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isGolden ? '#FEF08A' : '#FFEDD5'} />
        <rect
          x="10"
          y="11"
          width="28"
          height="26"
          rx="4"
          fill={isGolden ? '#D97706' : '#334155'}
          stroke={isGolden ? '#78350F' : '#0F172A'}
          strokeWidth="1.6"
        />
        {/* Chimenea */}
        <rect x="21" y="6" width="6" height="5" rx="1" fill="#64748B" stroke="#1E293B" strokeWidth="1.2" />
        {/* Ventana con resplandor cálido */}
        <rect x="14" y="16" width="20" height="12" rx="2.5" fill="#F97316" stroke="#FDE047" strokeWidth="1.4" />
        {/* Pan horneándose dentro */}
        <path d="M18 25C19 21 29 21 30 25Z" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
        {/* Controles inferiores */}
        <circle cx="17" cy="32.5" r="1.8" fill="#FDE047" />
        <circle cx="24" cy="32.5" r="1.8" fill="#38BDF8" />
        <circle cx="31" cy="32.5" r="1.8" fill="#4ADE80" />
      </svg>
    );
  }

  // 5) VITRINAS, ISLAS Y EXHIBIDORES
  if (id.includes('Display') || id.includes('Showcase') || id.includes('Island') || id.includes('Gelato') || id.includes('Rack') || id.includes('Chiller')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#E0F2FE" />
        {/* Vitrina de cristal curvado */}
        <path d="M9 26V16C9 13.5 11 12 13.5 12H34.5C37 12 39 13.5 39 16V26H9Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
        <line x1="11" y1="20" x2="37" y2="20" stroke="#0284C7" strokeWidth="1.2" />
        {/* Panes y pasteles en exhibición */}
        <ellipse cx="17" cy="18" rx="3.2" ry="1.8" fill="#F59E0B" stroke="#92400E" strokeWidth="1" />
        <ellipse cx="24" cy="18" rx="3.2" ry="1.8" fill="#EC4899" stroke="#9D174D" strokeWidth="1" />
        <ellipse cx="31" cy="18" rx="3.2" ry="1.8" fill="#D97706" stroke="#78350F" strokeWidth="1" />
        <ellipse cx="20" cy="24" rx="3.5" ry="1.8" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
        <ellipse cx="28" cy="24" rx="3.5" ry="1.8" fill="#A855F7" stroke="#6B21A8" strokeWidth="1" />
        {/* Base de madera */}
        <rect x="8" y="26" width="32" height="10" rx="2.5" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
      </svg>
    );
  }

  // 6) MÁQUINAS DE AMASADO, MOLINO, REBANADORA, JUGOS, TOSTADOR
  if (category === 'machines' || id.startsWith('mach')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F1F5F9" />
        {/* Cabezal de batidora industrial */}
        <path d="M14 14H31C34 14 36 16 36 19V22H18V33H34V37H12V16C12 14.8 12.8 14 14 14Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.5" />
        {/* Bowl de acero inoxidable */}
        <path d="M20 25H34L32 34C31.5 35.5 29.5 36.5 27 36.5C24.5 36.5 22.5 35.5 22 34L20 25Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        {/* Batidor */}
        <line x1="27" y1="22" x2="27" y2="27" stroke="#334155" strokeWidth="1.8" />
        <circle cx="17" cy="18" r="2" fill="#FACC15" stroke="#713F12" strokeWidth="1" />
      </svg>
    );
  }

  // 7) OBJETOS Y HERRAMIENTAS ÚTILES (Báscula, Pala, Tamiz, Moldes, Atril, Estación Empaque)
  if (category === 'objects' || id.startsWith('obj')) {
    if (id.includes('Scale')) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFDF5" />
          <ellipse cx="24" cy="14" rx="10" ry="2.8" fill="#FBBF24" stroke="#92400E" strokeWidth="1.4" />
          <rect x="22" y="16.5" width="4" height="4" fill="#92400E" />
          <path d="M14 36L17 20H31L34 36H14Z" fill="#059669" stroke="#064E3B" strokeWidth="1.5" />
          <circle cx="24" cy="28" r="5" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.3" />
          <path d="M24 28L26.5 25.5" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    if (id.includes('Menu') || id.includes('Podium')) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
          <rect x="13" y="10" width="22" height="16" rx="2.5" fill="#1E293B" stroke="#B45309" strokeWidth="2" />
          <line x1="17" y1="15" x2="27" y2="15" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="17" y1="19" x2="31" y2="19" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="17" y1="22.5" x2="29" y2="22.5" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="22.5" y="26" width="3" height="11" fill="#78350F" />
          <rect x="17" y="36" width="14" height="3" rx="1.5" fill="#92400E" />
        </svg>
      );
    }
    // Herramientas artesanales (pala de madera, rodillo, moldes y saco de harina)
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" />
        {/* Pala de hornear y rodillo cruzados */}
        <rect x="12" y="13" width="14" height="12" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <rect x="17.5" y="25" width="3" height="13" rx="1" fill="#92400E" />
        {/* Moldes y batidor */}
        <circle cx="31" cy="27" r="7" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <circle cx="31" cy="27" r="3.5" fill="#FEF3C7" stroke="#92400E" strokeWidth="1" />
        <path d="M27 14L35 20" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // 8) ADORNOS Y RECOMPENSAS VIP
  if (id.includes('Plant') || id.includes('Olive') || id.includes('Wheat') || id.includes('Planter')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFDF5" />
        {/* Maceta terracota */}
        <path d="M16 27H32L29.5 38H18.5L16 27Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
        <rect x="14.5" y="24" width="19" height="3.5" rx="1.2" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.2" />
        {/* Follaje botánico y flores */}
        <circle cx="24" cy="15" r="6.5" fill="#10B981" stroke="#065F46" strokeWidth="1.4" />
        <circle cx="18.5" cy="19" r="4.8" fill="#059669" stroke="#065F46" strokeWidth="1.2" />
        <circle cx="29.5" cy="19" r="4.8" fill="#34D399" stroke="#065F46" strokeWidth="1.2" />
        <circle cx="22" cy="14" r="1.6" fill="#FDE047" />
        <circle cx="27" cy="17" r="1.6" fill="#F43F5E" />
      </svg>
    );
  }

  if (id.includes('Lamp') || id.includes('Lantern') || id.includes('Neon')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF9C3" />
        <circle cx="24" cy="24" r="13" fill="#FDE047" fillOpacity="0.45" />
        <line x1="24" y1="6" x2="24" y2="14" stroke="#78350F" strokeWidth="2" />
        <path d="M14 22C14 16.5 18.5 13 24 13C29.5 13 34 16.5 34 22H14Z" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
        <circle cx="24" cy="24.5" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.3" />
      </svg>
    );
  }

  // Adorno / Trofeo / Decoración general
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
      {/* Marco decorativo / Trofeo panadero */}
      <rect x="11" y="11" width="26" height="26" rx="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
      <path d="M17 28C17 22 31 22 31 28Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.4" />
      <path d="M21 23L22.5 26M25.5 23L27 26" stroke="#FEF3C7" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="24" cy="17" r="3" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
    </svg>
  );
};

interface StaffRoleIllustrationProps {
  role: StaffRole | PrincipalBakerId | SecurityUpgradeId | 'payroll' | string;
  skinId?: PromoterSkinId;
  className?: string;
}

/**
 * Retratos e íconos SVG detallados y coloridos para cada puesto en Personal y Seguridad:
 * - Cajero / Recepcionista (waiter / master_cashier)
 * - Panadero de Hornos (baker / master_baker)
 * - Barista / Encargado de Cafetería (barista / master_barista)
 * - Mesero de Salón (server)
 * - Personal de Aseo (cleaner)
 * - Promotor con Botarga (promoter + variantes de botarga)
 * - Seguridad y Velador Nocturno (guard, alarm, cameras, reinforced_locks)
 */
export const StaffRoleIllustration: React.FC<StaffRoleIllustrationProps> = ({
  role,
  skinId,
  className = 'w-11 h-11',
}) => {
  // 1) CAJERO / RECEPCIONISTA
  if (role === 'waiter' || role === 'master_cashier') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#E0F2FE" />
        {/* Gorra visera de cajero */}
        <path d="M15 16C15 11.5 33 11.5 33 16H15Z" fill="#0284C7" stroke="#0369A1" strokeWidth="1.4" />
        <path d="M13 16H35" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" />
        {/* Rostro sonriente */}
        <circle cx="24" cy="21" r="6.5" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="21.8" cy="20.2" r="1" fill="#1E293B" />
        <circle cx="26.2" cy="20.2" r="1" fill="#1E293B" />
        <path d="M21.5 23.2C22.8 24.5 25.2 24.5 26.5 23.2" stroke="#9A3412" strokeWidth="1.3" strokeLinecap="round" />
        {/* Uniforme con chaleco y corbatín */}
        <path d="M13 39C14 31 34 31 35 39H13Z" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1.4" />
        <path d="M21 30L24 32L27 30L24 28.5L21 30Z" fill="#F43F5E" />
        {/* Caja registradora / moneda dorada */}
        <circle cx="36" cy="34" r="5.5" fill="#FACC15" stroke="#A16207" strokeWidth="1.3" />
        <path d="M36 31.5V36.5M34.5 33H37.2" stroke="#713F12" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // 2) PANADERO DE HORNOS
  if (role === 'baker' || role === 'master_baker') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF3C7" />
        {/* Toque blanche (gorro alto de chef panadero) */}
        <path d="M16 17V12C14 10 16 7 20 8C22 6 26 6 28 8C32 7 34 10 32 12V17H16Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        {/* Rostro cálido */}
        <circle cx="24" cy="22.5" r="6.3" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="21.8" cy="21.8" r="1" fill="#1E293B" />
        <circle cx="26.2" cy="21.8" r="1" fill="#1E293B" />
        <path d="M21 24.5C22.8 25.8 25.2 25.8 27 24.5" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" />
        {/* Filippina blanca y pañuelo rojo */}
        <path d="M13 40C14 32 34 32 35 40H13Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
        <path d="M20 30L24 34L28 30" fill="#EF4444" stroke="#991B1B" strokeWidth="1.2" />
        {/* Pan recién horneado */}
        <ellipse cx="35.5" cy="35" rx="6" ry="3.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.3" />
      </svg>
    );
  }

  // 3) BARISTA / ENCARGADO DE CAFETERÍA
  if (role === 'barista' || role === 'master_barista') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FDE68A" />
        {/* Boina / gorra de barista artesanal */}
        <path d="M15 16C16 11 32 11 33 16H15Z" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
        {/* Rostro */}
        <circle cx="24" cy="21.5" r="6.3" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="21.8" cy="20.8" r="1" fill="#1E293B" />
        <circle cx="26.2" cy="20.8" r="1" fill="#1E293B" />
        <path d="M21.5 23.8C23 25 25 25 26.5 23.8" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
        {/* Delantal color café espresso */}
        <path d="M13 40C14 31.5 34 31.5 35 40H13Z" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
        <rect x="19" y="32" width="10" height="8" rx="1.5" fill="#B45309" />
        {/* Taza de espresso humeante con arte latte */}
        <rect x="31" y="31" width="9" height="7" rx="2" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.4" />
        <path d="M40 32.5H41.5C42.5 32.5 42.5 36 41.5 36H40" stroke="#78350F" strokeWidth="1.3" />
        <path d="M35.5 28.5C35 27 36.5 26 35.5 24.5" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // 4) MESERO DE SALÓN
  if (role === 'server') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF3C7" />
        {/* Cabello elegante */}
        <path d="M17 17C17 12 31 12 31 17Z" fill="#451A03" />
        <circle cx="24" cy="20.5" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="22" cy="20" r="1" fill="#1E293B" />
        <circle cx="26" cy="20" r="1" fill="#1E293B" />
        <path d="M22 22.8C23.2 23.8 24.8 23.8 26 22.8" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" />
        {/* Chaleco bistró burdeos */}
        <path d="M13 39C14 31 34 31 35 39H13Z" fill="#9F1239" stroke="#881337" strokeWidth="1.4" />
        {/* Charola plateada con cúpula / bebida */}
        <ellipse cx="35" cy="30" rx="8" ry="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
        <path d="M31 29C31 25 39 25 39 29Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
      </svg>
    );
  }

  // 5) PERSONAL DE ASEO
  if (role === 'cleaner') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#CCFBF1" />
        {/* Gorra turquesa de higiene */}
        <path d="M16 16C16 11.5 32 11.5 32 16H16Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.4" />
        <circle cx="24" cy="21" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="22" cy="20.3" r="1" fill="#1E293B" />
        <circle cx="26" cy="20.3" r="1" fill="#1E293B" />
        <path d="M22 23.2C23.2 24.2 24.8 24.2 26 23.2" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" />
        {/* Uniforme turquesa */}
        <path d="M13 39C14 31 34 31 35 39H13Z" fill="#0F766E" stroke="#134E4A" strokeWidth="1.4" />
        {/* Escoba y destellos de limpieza */}
        <line x1="36" y1="12" x2="33" y2="33" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M29 33H37L38.5 39H27.5L29 33Z" fill="#FACC15" stroke="#A16207" strokeWidth="1.2" />
        <path d="M12 14L13.5 17L16.5 18.5L13.5 20L12 23L10.5 20L7.5 18.5L10.5 17L12 14Z" fill="#2DD4BF" />
      </svg>
    );
  }

  // 6) PROMOTOR EXTERIOR Y BOTARGAS
  if (role === 'promoter') {
    const isCoffeeMascot = skinId === 'coffee_mascot';
    const isCroissantMascot = skinId === 'bread_mascot';
    const isFestiveMascot = skinId === 'seasonal_uniform';

    if (isCoffeeMascot) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF3C7" />
          {/* Traje de taza de café gigante */}
          <rect x="13" y="13" width="22" height="25" rx="5" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.8" />
          <rect x="13" y="21" width="22" height="8" fill="#B45309" />
          <path d="M35 19H38C40 19 40 27 38 27H35" stroke="#78350F" strokeWidth="2" />
          <circle cx="21" cy="18" r="1.3" fill="#1E293B" />
          <circle cx="27" cy="18" r="1.3" fill="#1E293B" />
        </svg>
      );
    }

    if (isCroissantMascot || isFestiveMascot) {
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="12" fill={isFestiveMascot ? '#FCE7F3' : '#FEF08A'} />
          {/* Botarga de bollo / croissant dorado */}
          <ellipse cx="24" cy="24" rx="13" ry="11" fill={isFestiveMascot ? '#EC4899' : '#F59E0B'} stroke="#78350F" strokeWidth="1.6" />
          <circle cx="24" cy="23" r="5.5" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.2" />
          <circle cx="22" cy="22.3" r="1" fill="#1E293B" />
          <circle cx="26" cy="22.3" r="1" fill="#1E293B" />
          <path d="M22 25C23 26 25 26 26 25" stroke="#78350F" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF08A" />
        {/* Sombrero llamativo y megáfono/letrero */}
        <ellipse cx="24" cy="14" rx="10" ry="3.5" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <circle cx="24" cy="21" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <circle cx="22" cy="20.3" r="1" fill="#1E293B" />
        <circle cx="26" cy="20.3" r="1" fill="#1E293B" />
        <path d="M13 39C14 31 34 31 35 39H13Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.4" />
        {/* Megáfono */}
        <path d="M31 24L41 19V29L31 24Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" />
      </svg>
    );
  }

  // 7) SEGURIDAD: ALARMA, CÁMARAS, CERRADURAS Y VELADOR NOCTURNO
  if (role === 'alarm') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEE2E2" />
        <path d="M16 32V22C16 17.5 19.5 14 24 14C28.5 14 32 17.5 32 22V32H16Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.6" />
        <rect x="13" y="32" width="22" height="4.5" rx="2" fill="#475569" />
        <path d="M24 7V11M11 15L14 17M37 15L34 17" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (role === 'cameras') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#E0E7FF" />
        <rect x="12" y="16" width="20" height="12" rx="3" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="32" cy="22" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="17" cy="20" r="1.5" fill="#EF4444" />
        <path d="M18 28L13 36H22" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (role === 'reinforced_locks') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="12" fill="#FEF3C7" />
        <path d="M17 21V16C17 12.2 20 9.5 24 9.5C28 9.5 31 12.2 31 16V21" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <rect x="13" y="21" width="22" height="17" rx="4" fill="#F59E0B" stroke="#78350F" strokeWidth="1.6" />
        <circle cx="24" cy="28" r="2.2" fill="#451A03" />
        <path d="M24 30V34" stroke="#451A03" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // VELADOR NOCTURNO / GUARDIA (guard)
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#DBEAFE" />
      {/* Kepi / gorra policial azul marino */}
      <path d="M14 16L17 11H31L34 16H14Z" fill="#1E3A8A" stroke="#172554" strokeWidth="1.4" />
      <circle cx="24" cy="13.5" r="1.8" fill="#FACC15" />
      {/* Rostro */}
      <circle cx="24" cy="21.5" r="6" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
      <circle cx="22" cy="21" r="1" fill="#1E293B" />
      <circle cx="26" cy="21" r="1" fill="#1E293B" />
      {/* Uniforme de guardia con placa dorada */}
      <path d="M13 39C14 31 34 31 35 39H13Z" fill="#1E3A8A" stroke="#172554" strokeWidth="1.5" />
      <polygon points="28,33 30,35 28,38 26,35" fill="#FACC15" />
      {/* Linterna nocturna */}
      <rect x="33" y="26" width="8" height="3.5" rx="1" fill="#334155" transform="rotate(-20 33 26)" />
    </svg>
  );
};

interface UpgradeIllustrationProps {
  upgradeId: UpgradeId;
  className?: string;
}

/**
 * Ilustraciones SVG para las mejoras de equipo y local (Upgrades).
 */
export const UpgradeIllustration: React.FC<UpgradeIllustrationProps> = ({
  upgradeId,
  className = 'w-11 h-11',
}) => {
  switch (upgradeId) {
    case 'ovenSpeed':
      return <ShopItemIllustration itemId="machArtisanOven" category="machines" className={className} />;
    case 'displayCapacity':
      return <ShopItemIllustration itemId="machArtisanDisplay" category="machines" className={className} />;
    case 'bakerAssistant':
      return <StaffRoleIllustration role="baker" className={className} />;
    case 'cashierBot':
      return <StaffRoleIllustration role="waiter" className={className} />;
    case 'cafeSeating':
      return <ShopItemIllustration itemId="objRoundCafeSet" isSeating className={className} />;
    case 'sanitationCare':
      return <StaffRoleIllustration role="cleaner" className={className} />;
    case 'tartaRecipe':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#FCE7F3" />
          <rect x="11" y="24" width="26" height="12" rx="3" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
          <path d="M11 26C15 29 19 23 24 26C29 29 33 23 37 26" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="18" cy="20" r="3" fill="#EF4444" />
          <circle cx="24" cy="19" r="3" fill="#EF4444" />
          <circle cx="30" cy="20" r="3" fill="#EF4444" />
        </svg>
      );
    case 'autoRestock':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
          <path d="M15 16H33L35 36H13L15 16Z" fill="#D97706" stroke="#78350F" strokeWidth="1.6" />
          <rect x="17" y="12" width="14" height="4" rx="1.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.3" />
          <circle cx="24" cy="26" r="5" fill="#FFFBEB" stroke="#92400E" strokeWidth="1.2" />
        </svg>
      );
  }
};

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

  // 1) MESAS Y ASIENTOS (cada modelo con su propio diseño reconocible)
  if (id === 'objCafeTable' || id.startsWith('station_table_')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <path d="M9 17V36M9 27H16.5V36" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="13" cy="26.5" rx="4.2" ry="1.6" fill="#D97706" stroke="#78350F" strokeWidth="1.1" />
        <rect x="24.8" y="23" width="2.4" height="13" fill="#44403C" />
        <ellipse cx="26" cy="36.5" rx="6.2" ry="2" fill="#292524" />
        <ellipse cx="26" cy="21.5" rx="11.5" ry="4.2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
        <ellipse cx="26" cy="20.8" rx="10.2" ry="3.4" fill="#FFFBEB" stroke="#E7E5E4" strokeWidth="1" />
        <rect x="21.5" y="15.5" width="3.2" height="4.8" rx="1.2" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1" />
        <circle cx="23.1" cy="14.2" r="2.2" fill="#FB7185" />
        <rect x="27.5" y="17.2" width="3.8" height="3.2" rx="0.9" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.1" />
      </svg>
    );
  }

  if (id === 'objOakBistroTable') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFEDD5" />
        <rect x="12" y="19" width="24" height="5" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="1.4" />
        <rect x="16" y="24" width="2.5" height="13" fill="#78350F" />
        <rect x="29.5" y="24" width="2.5" height="13" fill="#78350F" />
        <path d="M9 22V36M9 29H14V36" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M39 22V36M39 29H34V36" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="24" cy="17.8" rx="4.5" ry="1.8" fill="#F59E0B" stroke="#78350F" strokeWidth="1.1" />
      </svg>
    );
  }

  if (id === 'objRoundCafeTable') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F0FDFA" />
        <ellipse cx="24" cy="21" rx="12" ry="4.5" fill="#F8FAFC" stroke="#0F766E" strokeWidth="1.4" />
        <ellipse cx="24" cy="21" rx="9" ry="2.8" fill="#E2E8F0" />
        <rect x="22.8" y="25.5" width="2.4" height="11" fill="#334155" />
        <path d="M18 37L24 34L30 37" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        <rect x="20" y="16.5" width="4.2" height="3.8" rx="1" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.1" />
        <circle cx="28" cy="19" r="2" fill="#F43F5E" />
      </svg>
    );
  }

  if (id === 'objCornerBench') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFDF5" />
        <path d="M10 14H22V25H38V34H10V14Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="13" y="25" width="22" height="5" rx="2" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.2" />
        <line x1="12" y1="34" x2="12" y2="39" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="36" y1="34" x2="36" y2="39" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="23" y1="34" x2="23" y2="39" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'objCushionedBooth' || id.includes('Booth') || id.includes('Sofa')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FCE7F3" />
        <rect x="8" y="13" width="10" height="22" rx="4" fill="#BE185D" stroke="#831843" strokeWidth="1.4" />
        <rect x="30" y="13" width="10" height="22" rx="4" fill="#BE185D" stroke="#831843" strokeWidth="1.4" />
        <rect x="11" y="25" width="9" height="6" rx="2" fill="#F43F5E" stroke="#831843" strokeWidth="1.2" />
        <rect x="28" y="25" width="9" height="6" rx="2" fill="#F43F5E" stroke="#831843" strokeWidth="1.2" />
        <rect x="17" y="21" width="14" height="4" rx="1.8" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
        <rect x="22.8" y="25" width="2.4" height="11" fill="#57534E" />
        <rect x="19" y="35" width="10" height="2" rx="1" fill="#44403C" />
        <rect x="20" y="18" width="3.2" height="3" rx="0.8" fill="#FFF" stroke="#78350F" strokeWidth="1" />
        <path d="M25.5 20C26.5 18.2 28.5 18.2 29.5 20" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 2) BARRA DE CUBIERTOS Y CONDIMENTOS
  if (id === 'objCutleryCondimentBar') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="9" y="22" width="30" height="15" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <rect x="11" y="25" width="12" height="9" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1" />
        <rect x="25" y="25" width="12" height="9" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1" />
        <rect x="12" y="14" width="6" height="8" rx="1.2" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
        <path d="M22 13V22M20.5 13V16.5M23.5 13V16.5" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        <ellipse cx="28" cy="15" rx="2" ry="2.6" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
        <path d="M28 17.6V22" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="32" y="15" width="4.5" height="7" rx="1.2" fill="#EF4444" stroke="#991B1B" strokeWidth="1.1" />
        <rect x="32.5" y="13.5" width="3.5" height="2" rx="0.6" fill="#E2E8F0" />
      </svg>
    );
  }

  // 3) OBJETOS Y HERRAMIENTAS ÚTILES (cada herramienta con su propio ícono)
  if (id === 'objTrayOrganizer') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F1F5F9" />
        <rect x="13" y="9" width="22" height="30" rx="2.5" stroke="#475569" strokeWidth="2" />
        <line x1="15" y1="15" x2="33" y2="15" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="15" y1="21" x2="33" y2="21" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="15" y1="27" x2="33" y2="27" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="15" y1="33" x2="33" y2="33" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'objSpiceCrateRack') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF2F2" />
        <rect x="10" y="12" width="28" height="25" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <line x1="10" y1="24" x2="38" y2="24" stroke="#78350F" strokeWidth="1.5" />
        <rect x="14" y="15" width="5" height="7" rx="1.2" fill="#EF4444" />
        <rect x="21.5" y="15" width="5" height="7" rx="1.2" fill="#F59E0B" />
        <rect x="29" y="15" width="5" height="7" rx="1.2" fill="#10B981" />
        <rect x="14" y="27" width="8" height="7" rx="1.2" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
        <rect x="26" y="27" width="8" height="7" rx="1.2" fill="#FDBA74" stroke="#92400E" strokeWidth="1" />
      </svg>
    );
  }

  if (id === 'toolPrecisionScale' || id.includes('Scale')) {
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

  if (id === 'toolThermalPeels') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFEDD5" />
        <rect x="11" y="11" width="13" height="12" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <rect x="16" y="23" width="3" height="15" rx="1" fill="#92400E" />
        <rect x="25" y="13" width="12" height="10" rx="2.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <rect x="29.5" y="23" width="3" height="15" rx="1" fill="#B45309" />
      </svg>
    );
  }

  if (id === 'toolFlourSieve') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEFCE8" />
        <ellipse cx="24" cy="20" rx="12" ry="4.5" fill="#EAB308" stroke="#854D0E" strokeWidth="1.5" />
        <path d="M12 20V27C12 29.8 17.4 32 24 32C30.6 32 36 29.8 36 27V20" fill="#CA8A04" stroke="#854D0E" strokeWidth="1.5" />
        <circle cx="19" cy="36" r="1.3" fill="#D97706" />
        <circle cx="24" cy="37.5" r="1.3" fill="#D97706" />
        <circle cx="29" cy="36" r="1.3" fill="#D97706" />
      </svg>
    );
  }

  if (id === 'objWickerBreadShelf') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="11" y="9" width="26" height="30" rx="2.5" fill="#FFFBEB" stroke="#92400E" strokeWidth="1.6" />
        <line x1="11" y1="19" x2="37" y2="19" stroke="#92400E" strokeWidth="1.5" />
        <line x1="11" y1="29" x2="37" y2="29" stroke="#92400E" strokeWidth="1.5" />
        <ellipse cx="19" cy="15.5" rx="4" ry="2.2" fill="#D97706" />
        <ellipse cx="29" cy="15.5" rx="4" ry="2.2" fill="#F59E0B" />
        <ellipse cx="24" cy="25.5" rx="6.5" ry="2.4" fill="#B45309" />
        <rect x="15" y="32" width="18" height="4.5" rx="1.5" fill="#D97706" />
      </svg>
    );
  }

  if (id === 'objFlourBinCart') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#EFF6FF" />
        <path d="M12 15H36L33 32H15L12 15Z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
        <path d="M13 15C16 11 32 11 35 15" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.4" />
        <circle cx="17" cy="36" r="3" fill="#334155" />
        <circle cx="31" cy="36" r="3" fill="#334155" />
      </svg>
    );
  }

  if (id === 'toolArtisanMolds') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFF7ED" />
        <circle cx="24" cy="24" r="11" fill="#EA580C" stroke="#9A3412" strokeWidth="1.6" />
        <circle cx="24" cy="24" r="5" fill="#FFF7ED" stroke="#9A3412" strokeWidth="1.4" />
        <path d="M24 13V19M24 29V35M13 24H19M29 24H35" stroke="#FDBA74" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'objPackagingStation') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FDF2F8" />
        <rect x="9" y="25" width="30" height="12" rx="2.5" fill="#B45309" stroke="#78350F" strokeWidth="1.4" />
        <rect x="13" y="14" width="12" height="11" rx="2" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.4" />
        <path d="M19 14V25M13 19.5H25" stroke="#EC4899" strokeWidth="1.5" />
        <rect x="28" y="16" width="8" height="9" rx="1.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.3" />
      </svg>
    );
  }

  // 4) MÁQUINAS (cada equipo industrial con su propia silueta)
  if (id === 'machEspressoBarista' || id.includes('Espresso')) {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FDE68A" />
        <rect x="10" y="12" width="28" height="25" rx="4" fill="#B45309" stroke="#451A03" strokeWidth="1.6" />
        <rect x="12" y="14" width="24" height="6" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
        <circle cx="18" cy="17" r="2" fill="#FFF" stroke="#1E293B" strokeWidth="1" />
        <circle cx="24" cy="17" r="2" fill="#EF4444" />
        <circle cx="30" cy="17" r="2" fill="#10B981" />
        <rect x="14" y="21.5" width="20" height="11" rx="1.5" fill="#1E293B" />
        <rect x="16.5" y="27.5" width="5" height="4.2" rx="1" fill="#FFF" stroke="#D97706" strokeWidth="1" />
        <rect x="26.5" y="27.5" width="5" height="4.2" rx="1" fill="#FFF" stroke="#D97706" strokeWidth="1" />
        <path d="M19 9C18 7.5 20 6.5 19 5M29 9C28 7.5 30 6.5 29 5" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'machChilledJuiceDispenser') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFEFF" />
        <rect x="11" y="10" width="11" height="18" rx="3" fill="#FB923C" stroke="#C2410C" strokeWidth="1.4" />
        <rect x="26" y="10" width="11" height="18" rx="3" fill="#4ADE80" stroke="#15803D" strokeWidth="1.4" />
        <rect x="9" y="28" width="30" height="9" rx="2.5" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
        <rect x="15" y="31" width="3" height="3" fill="#E2E8F0" />
        <rect x="30" y="31" width="3" height="3" fill="#E2E8F0" />
      </svg>
    );
  }

  if (id === 'machGrainMill') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <path d="M14 9H34L29 20H19L14 9Z" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
        <rect x="15" y="20" width="18" height="16" rx="3" fill="#92400E" stroke="#451A03" strokeWidth="1.5" />
        <circle cx="24" cy="28" r="4" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
      </svg>
    );
  }

  if (id === 'machBreadSlicer') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F1F5F9" />
        <rect x="10" y="17" width="28" height="18" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
        <line x1="16" y1="12" x2="16" y2="28" stroke="#0F172A" strokeWidth="1.6" />
        <line x1="21" y1="12" x2="21" y2="28" stroke="#0F172A" strokeWidth="1.6" />
        <line x1="26" y1="12" x2="26" y2="28" stroke="#0F172A" strokeWidth="1.6" />
        <line x1="31" y1="12" x2="31" y2="28" stroke="#0F172A" strokeWidth="1.6" />
        <rect x="14" y="29" width="20" height="4" rx="1.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (id === 'machCreamWhipper') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FCE7F3" />
        <rect x="16" y="16" width="16" height="21" rx="4" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
        <path d="M18 16C18 11 30 11 30 16" fill="#FFFFFF" stroke="#9D174D" strokeWidth="1.4" />
        <path d="M32 20H37V25" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'machGlazeWarmer') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="10" y="18" width="28" height="17" rx="3.5" fill="#64748B" stroke="#1E293B" strokeWidth="1.5" />
        <ellipse cx="19" cy="18" rx="6" ry="2.8" fill="#78350F" />
        <ellipse cx="30" cy="18" rx="6" ry="2.8" fill="#EC4899" />
        <circle cx="17" cy="29" r="2" fill="#EF4444" />
        <circle cx="24" cy="29" r="2" fill="#FACC15" />
      </svg>
    );
  }

  if (id === 'machFermentationProofer') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#E0F2FE" />
        <rect x="12" y="8" width="24" height="32" rx="3" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.6" />
        <rect x="15" y="13" width="18" height="22" rx="1.5" fill="#FFFBEB" stroke="#0284C7" strokeWidth="1.2" />
        <ellipse cx="24" cy="19" rx="5.5" ry="2.2" fill="#F59E0B" />
        <ellipse cx="24" cy="26" rx="6" ry="2.4" fill="#D97706" />
        <ellipse cx="24" cy="32" rx="5.5" ry="2" fill="#FBBF24" />
      </svg>
    );
  }

  if (id === 'machCocoaRoaster') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <circle cx="24" cy="25" r="10" fill="#78350F" stroke="#451A03" strokeWidth="1.6" />
        <circle cx="24" cy="25" r="5" fill="#D97706" />
        <path d="M18 10H30L27 16H21L18 10Z" fill="#B45309" stroke="#451A03" strokeWidth="1.3" />
      </svg>
    );
  }

  if (id === 'machCupcakeDepositor') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FAF5FF" />
        <path d="M13 10H35L30 22H18L13 10Z" fill="#9333EA" stroke="#581C87" strokeWidth="1.5" />
        <rect x="21" y="22" width="6" height="5" fill="#64748B" />
        <path d="M15 35H33L31 38H17L15 35Z" fill="#D97706" />
        <circle cx="24" cy="31.5" r="3" fill="#F472B6" />
      </svg>
    );
  }

  if (id === 'machPastryRollerMini' || id === 'machineDoughSheeter') {
    const isIndustrial = id === 'machineDoughSheeter';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isIndustrial ? '#DBEAFE' : '#ECFDF5'} />
        <rect x="8" y="25" width="32" height="5" rx="2" fill={isIndustrial ? '#1D4ED8' : '#0D9488'} stroke="#0F172A" strokeWidth="1.4" />
        <rect x="17" y="14" width="14" height="11" rx="2.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.4" />
        <rect x="11" y="22" width="26" height="3" rx="1" fill="#FDE68A" />
        <line x1="13" y1="30" x2="13" y2="38" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="35" y1="30" x2="35" y2="38" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'machineCoolingRack') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F8FAFC" />
        <rect x="13" y="8" width="22" height="29" rx="2" stroke="#475569" strokeWidth="1.8" />
        <line x1="13" y1="15" x2="35" y2="15" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="13" y1="22" x2="35" y2="22" stroke="#94A3B8" strokeWidth="1.5" />
        <line x1="13" y1="29" x2="35" y2="29" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="16" cy="39" r="2" fill="#334155" />
        <circle cx="32" cy="39" r="2" fill="#334155" />
      </svg>
    );
  }

  if (id === 'machColdBlastChiller' || id === 'machColdGelatoDisplay') {
    const isChiller = id === 'machColdBlastChiller';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#E0F2FE" />
        <rect x="11" y="10" width="26" height="28" rx="3.5" fill={isChiller ? '#0284C7' : '#38BDF8'} stroke="#0C4A6E" strokeWidth="1.5" />
        <path d="M24 16V32M16 24H32M18.5 18.5L29.5 29.5M29.5 18.5L18.5 29.5" stroke="#E0F2FE" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // HORNOS (distinguiendo Artesanal, Piedra, Convección y Rotativo/Dorado)
  if (id.includes('Oven') || id === 'rewardGoldenOven') {
    const isGolden = id === 'rewardGoldenOven' || id === 'machSteamRotaryOven';
    const isStone = id === 'machStoneDeckOven';
    const isConvection = id === 'machineConvectionOven';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isGolden ? '#FEF08A' : isStone ? '#FFEDD5' : isConvection ? '#E2E8F0' : '#FEE2E2'} />
        <rect
          x="10"
          y="11"
          width="28"
          height="26"
          rx="4"
          fill={isGolden ? '#D97706' : isStone ? '#9A3412' : isConvection ? '#475569' : '#334155'}
          stroke={isGolden ? '#78350F' : '#0F172A'}
          strokeWidth="1.6"
        />
        <rect x="21" y="6" width="6" height="5" rx="1" fill="#64748B" stroke="#1E293B" strokeWidth="1.2" />
        <rect x="14" y="16" width="20" height="12" rx="2.5" fill={isConvection ? '#38BDF8' : '#F97316'} stroke="#FDE047" strokeWidth="1.4" />
        <path d="M18 25C19 21 29 21 30 25Z" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
        <circle cx="17" cy="32.5" r="1.8" fill="#FDE047" />
        <circle cx="24" cy="32.5" r="1.8" fill="#38BDF8" />
        <circle cx="31" cy="32.5" r="1.8" fill="#4ADE80" />
      </svg>
    );
  }

  // VITRINAS E ISLAS (distinguiendo Isla Central, Vitrina de Cristal y Vitrina Artesanal)
  if (id === 'objPastryDisplayIsland' || id === 'objGlassPastryCase' || id.includes('Display')) {
    const isIsland = id === 'objPastryDisplayIsland';
    const isGlassCase = id === 'objGlassPastryCase';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isIsland ? '#FDF4FF' : isGlassCase ? '#ECFEFF' : '#E0F2FE'} />
        <path d="M9 26V16C9 13.5 11 12 13.5 12H34.5C37 12 39 13.5 39 16V26H9Z" fill={isIsland ? '#F5D0FE' : '#BAE6FD'} stroke={isIsland ? '#A21CAF' : '#0284C7'} strokeWidth="1.5" />
        <line x1="11" y1="20" x2="37" y2="20" stroke={isIsland ? '#A21CAF' : '#0284C7'} strokeWidth="1.2" />
        <ellipse cx="17" cy="18" rx="3.2" ry="1.8" fill="#F59E0B" stroke="#92400E" strokeWidth="1" />
        <ellipse cx="24" cy="18" rx="3.2" ry="1.8" fill="#EC4899" stroke="#9D174D" strokeWidth="1" />
        <ellipse cx="31" cy="18" rx="3.2" ry="1.8" fill="#D97706" stroke="#78350F" strokeWidth="1" />
        <rect x="8" y="26" width="32" height="10" rx="2.5" fill={isGlassCase ? '#475569' : '#B45309'} stroke="#1E293B" strokeWidth="1.4" />
      </svg>
    );
  }

  // BATIDORAS / AMASADORAS (distinguiendo Planetaria vs Espiral Industrial)
  if (id === 'machPlanetaryBeatMixer' || id === 'machineDoughMixer' || category === 'machines' || id.startsWith('mach')) {
    const isSpiral = id === 'machineDoughMixer';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isSpiral ? '#EFF6FF' : '#FEF2F2'} />
        <path d="M14 14H31C34 14 36 16 36 19V22H18V33H34V37H12V16C12 14.8 12.8 14 14 14Z" fill={isSpiral ? '#0284C7' : '#DC2626'} stroke={isSpiral ? '#0C4A6E' : '#7F1D1D'} strokeWidth="1.5" />
        <path d="M20 25H34L32 34C31.5 35.5 29.5 36.5 27 36.5C24.5 36.5 22.5 35.5 22 34L20 25Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        <line x1="27" y1="22" x2="27" y2="27" stroke="#334155" strokeWidth="1.8" />
        <circle cx="17" cy="18" r="2" fill="#FACC15" stroke="#713F12" strokeWidth="1" />
      </svg>
    );
  }

  // 5) ADORNOS 3D (cada adorno con su propio motivo visual)
  if (id === 'ornLavenderPlanterBox' || id === 'ornAromaticFlowerPlanter' || id === 'ornamentDeluxePlanters') {
    const isLavender = id === 'ornLavenderPlanterBox';
    const isDeluxe = id === 'ornamentDeluxePlanters';
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill={isLavender ? '#F3E8FF' : '#ECFDF5'} />
        <rect x="10" y="25" width="28" height="12" rx="3" fill={isDeluxe ? '#92400E' : '#D97706'} stroke="#78350F" strokeWidth="1.5" />
        <circle cx="17" cy="18" r="5" fill={isLavender ? '#9333EA' : '#10B981'} />
        <circle cx="24" cy="15" r="5.5" fill={isLavender ? '#A855F7' : '#F43F5E'} />
        <circle cx="31" cy="18" r="5" fill={isLavender ? '#7E22CE' : '#F59E0B'} />
      </svg>
    );
  }

  if (id === 'ornTerracottaOlivePot' || id === 'ornHangingHerbRack') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFDF5" />
        <path d="M16 27H32L29.5 38H18.5L16 27Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
        <rect x="14.5" y="24" width="19" height="3.5" rx="1.2" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.2" />
        <circle cx="24" cy="15" r="6.5" fill="#10B981" stroke="#065F46" strokeWidth="1.4" />
        <circle cx="18.5" cy="19" r="4.8" fill="#059669" stroke="#065F46" strokeWidth="1.2" />
        <circle cx="29.5" cy="19" r="4.8" fill="#34D399" stroke="#065F46" strokeWidth="1.2" />
      </svg>
    );
  }

  if (id === 'ornWovenBreadBaskets' || id === 'ornGoldenWheatSheaf') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEFCE8" />
        <path d="M18 36L24 11L30 36" stroke="#CA8A04" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="24" cy="16" rx="4.5" ry="2.2" fill="#FACC15" />
        <ellipse cx="21" cy="22" rx="4" ry="2" fill="#EAB308" />
        <ellipse cx="27" cy="22" rx="4" ry="2" fill="#EAB308" />
        <rect x="17" y="28" width="14" height="4" rx="1.5" fill="#DC2626" />
      </svg>
    );
  }

  if (id === 'ornamentChalkEasel' || id === 'ornMenuChalkboard') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="13" y="10" width="22" height="17" rx="2.5" fill="#1E293B" stroke="#B45309" strokeWidth="2" />
        <line x1="17" y1="15" x2="27" y2="15" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="17" y1="19" x2="31" y2="19" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="17" y1="23" x2="29" y2="23" stroke="#F8FAFC" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M17 27L13 38M31 27L35 38" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'ornMiniGarlandStand' || id === 'ornamentBunting') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFF7ED" />
        <path d="M8 16Q24 26 40 16" stroke="#78350F" strokeWidth="1.8" />
        <polygon points="12,18 18,20 14,27" fill="#EF4444" />
        <polygon points="21,21 27,21 24,29" fill="#FACC15" />
        <polygon points="30,20 36,18 34,27" fill="#14B8A6" />
      </svg>
    );
  }

  if (id === 'ornCeramicCookieJars') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFFBEB" />
        <rect x="12" y="16" width="11" height="19" rx="3.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
        <rect x="14" y="12" width="7" height="4" rx="1.5" fill="#EF4444" />
        <rect x="26" y="19" width="10" height="16" rx="3.5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
        <rect x="28" y="15" width="6" height="4" rx="1.5" fill="#0D9488" />
      </svg>
    );
  }

  if (id === 'ornRoseVasePedestal') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFF1F2" />
        <rect x="18" y="27" width="12" height="11" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
        <path d="M20 27L22 19H26L28 27H20Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
        <circle cx="21" cy="15" r="3.2" fill="#E11D48" />
        <circle cx="27" cy="15" r="3.2" fill="#F43F5E" />
        <circle cx="24" cy="12" r="3.2" fill="#FB7185" />
      </svg>
    );
  }

  if (id === 'ornChocolateFountain') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <ellipse cx="24" cy="34" rx="12" ry="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        <path d="M16 32C16 26 32 26 32 32" fill="#78350F" />
        <path d="M19 24C19 19 29 19 29 24" fill="#92400E" />
        <path d="M21.5 16C21.5 12 26.5 12 26.5 16" fill="#B45309" />
      </svg>
    );
  }

  if (id === 'ornWarmPendantLamp' || id === 'ornParisianStreetLamp' || id.includes('Lamp') || id.includes('Lantern') || id.includes('Neon')) {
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

  if (id === 'ornMasterTrophyCase') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="12" y="9" width="24" height="30" rx="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.6" />
        <path d="M19 15H29V21C29 24 26.8 26 24 26C21.2 26 19 24 19 21V15Z" fill="#FACC15" stroke="#A16207" strokeWidth="1.3" />
        <rect x="22.5" y="26" width="3" height="5" fill="#A16207" />
        <rect x="18" y="31" width="12" height="3" rx="1" fill="#92400E" />
      </svg>
    );
  }

  // 6) PAREDES Y MUROS ARQUITECTÓNICOS 3D
  if (id === 'wallRusticBlock') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#F5F3EF" />
        <rect x="7" y="10" width="34" height="4" rx="1.5" fill="#92400E" />
        <rect x="8" y="14" width="32" height="24" rx="2" fill="#78716C" stroke="#44403C" strokeWidth="1.5" />
        <rect x="10" y="16" width="13" height="6" rx="1" fill="#A8A29E" />
        <rect x="25" y="16" width="13" height="6" rx="1" fill="#9E9791" />
        <rect x="10" y="24" width="8" height="6" rx="1" fill="#9E9791" />
        <rect x="20" y="24" width="11" height="6" rx="1" fill="#B5AFA9" />
        <rect x="33" y="24" width="5" height="6" rx="1" fill="#A8A29E" />
        <rect x="10" y="32" width="14" height="5" rx="1" fill="#A8A29E" />
        <rect x="26" y="32" width="12" height="5" rx="1" fill="#9E9791" />
      </svg>
    );
  }

  if (id === 'wallArtisanBrick') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FFF7ED" />
        <rect x="7" y="10" width="34" height="4" rx="1.5" fill="#9A3412" />
        <rect x="8" y="14" width="32" height="24" rx="2" fill="#7C2D12" stroke="#431407" strokeWidth="1.5" />
        <rect x="10" y="16" width="13" height="5.5" rx="1" fill="#C2410C" />
        <rect x="25" y="16" width="13" height="5.5" rx="1" fill="#EA580C" />
        <rect x="10" y="23.5" width="7" height="5.5" rx="1" fill="#EA580C" />
        <rect x="19" y="23.5" width="11" height="5.5" rx="1" fill="#D97706" />
        <rect x="32" y="23.5" width="6" height="5.5" rx="1" fill="#C2410C" />
        <rect x="10" y="31" width="13" height="5.5" rx="1" fill="#D97706" />
        <rect x="25" y="31" width="13" height="5.5" rx="1" fill="#C2410C" />
      </svg>
    );
  }

  if (id === 'wallWarmStucco') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="7" y="10" width="34" height="3.5" rx="1.2" fill="#78350F" />
        <rect x="8" y="13.5" width="32" height="15" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
        <path d="M13 18Q18 16 23 18M26 22Q31 20 35 22" stroke="#D97706" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="8" y="28.5" width="32" height="9.5" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1.4" />
        <rect x="11" y="30.5" width="11" height="5.5" rx="1" fill="#B45309" />
        <rect x="26" y="30.5" width="11" height="5.5" rx="1" fill="#B45309" />
      </svg>
    );
  }

  if (id === 'wallBakeryTile') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#ECFEFF" />
        <rect x="7" y="10" width="34" height="3.5" rx="1.2" fill="#B45309" />
        <rect x="8" y="13.5" width="32" height="24.5" rx="2" fill="#FFFBEB" stroke="#0F766E" strokeWidth="1.5" />
        <line x1="8" y1="21" x2="40" y2="21" stroke="#D97706" strokeWidth="1.2" />
        <rect x="9" y="22" width="30" height="4.5" fill="#14B8A6" />
        <line x1="8" y1="27.5" x2="40" y2="27.5" stroke="#D97706" strokeWidth="1.2" />
        <line x1="8" y1="33" x2="40" y2="33" stroke="#D97706" strokeWidth="1.2" />
        <line x1="18" y1="13.5" x2="18" y2="38" stroke="#D97706" strokeWidth="1.1" />
        <line x1="29" y1="13.5" x2="29" y2="38" stroke="#D97706" strokeWidth="1.1" />
      </svg>
    );
  }

  if (id === 'wallWindowCounter') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
        <rect x="8" y="10" width="32" height="15" rx="2" fill="#BAE6FD" stroke="#78350F" strokeWidth="2" />
        <line x1="24" y1="10" x2="24" y2="25" stroke="#78350F" strokeWidth="1.6" />
        <rect x="6" y="24.5" width="36" height="4" rx="1.5" fill="#FFF7ED" stroke="#92400E" strokeWidth="1.4" />
        <rect x="8" y="28.5" width="32" height="10" rx="1.5" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.5" />
        <ellipse cx="17" cy="23.5" rx="3.5" ry="1.8" fill="#F59E0B" />
      </svg>
    );
  }

  if (id === 'vipWallBlackMarbleGold') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#18120F" stroke="#F59E0B" strokeWidth="1.5" />
        <rect x="7" y="10" width="34" height="3" rx="1" fill="#FBBF24" />
        <rect x="8" y="13" width="32" height="22" rx="1.5" fill="#1F1B1A" stroke="#D97706" strokeWidth="1.2" />
        <path d="M10 31C16 25 22 28 28 20C32 16 36 17 39 14" stroke="#FDE047" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M11 20C17 19 21 23 29 29C33 32 36 31 39 33" stroke="#D97706" strokeWidth="1.1" strokeLinecap="round" />
        <rect x="7" y="35" width="34" height="3.5" rx="1" fill="#D97706" />
      </svg>
    );
  }

  if (id === 'vipOvenCrystalCopper') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#23140E" stroke="#F59E0B" strokeWidth="1.5" />
        <path d="M10 26C10 15 16 10 24 10C32 10 38 15 38 26V37H10V26Z" fill="#C26A38" stroke="#FDE047" strokeWidth="1.6" />
        <path d="M15 27C15 20 19 17 24 17C29 17 33 20 33 27V33H15V27Z" fill="#38BDF8" fillOpacity="0.28" stroke="#FBBF24" strokeWidth="1.5" />
        <path d="M19 31C20 26 22 25 24 23C26 25 28 26 29 31H19Z" fill="#FB923C" />
        <ellipse cx="24" cy="31" rx="4" ry="1.8" fill="#FEF08A" />
      </svg>
    );
  }

  if (id === 'vipGalaDisplayCase') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#1C1410" stroke="#F59E0B" strokeWidth="1.5" />
        <rect x="9" y="11" width="30" height="17" rx="2" fill="#E0F2FE" fillOpacity="0.22" stroke="#FBBF24" strokeWidth="1.6" />
        <line x1="10" y1="20" x2="38" y2="20" stroke="#FDE047" strokeWidth="1.2" />
        <circle cx="17" cy="17" r="2.2" fill="#F59E0B" />
        <circle cx="24" cy="17" r="2.5" fill="#FDE047" />
        <circle cx="31" cy="17" r="2.2" fill="#FB7185" />
        <circle cx="18" cy="25" r="2.2" fill="#FBBF24" />
        <circle cx="30" cy="25" r="2.2" fill="#F59E0B" />
        <rect x="8" y="28" width="32" height="10" rx="2" fill="#18181B" stroke="#D97706" strokeWidth="1.4" />
      </svg>
    );
  }

  if (id === 'vipNeonSign') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none">
        <rect x="2" y="2" width="44" height="44" rx="11" fill="#170E14" stroke="#F59E0B" strokeWidth="1.5" />
        <rect x="9" y="12" width="30" height="18" rx="4" fill="#2A1520" stroke="#FDE047" strokeWidth="1.8" />
        <text x="24" y="24.5" textAnchor="middle" fill="#FEF08A" fontSize="11" fontWeight="900" fontFamily="sans-serif">
          VIP
        </text>
        <rect x="22" y="30" width="4" height="7" fill="#D97706" />
        <rect x="14" y="36" width="20" height="3.5" rx="1.5" fill="#78350F" stroke="#FBBF24" strokeWidth="1" />
      </svg>
    );
  }

  // Adorno / Cuadro general (ornArtisanPaintingFrame y especiales VIP)
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#FEF3C7" />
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

/**
 * @file RankBadge.tsx
 * @description Emblemas competitivos temáticos de panadería (Masa Madre -> Chef de Élite / Gran Maestro)
 * y barra de progreso de Puntos de Liga (0-100 LP) reutilizables en perfil, sala de espera y resultados.
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  BakeryRankDivision,
  BakeryRankTier,
  formatRankLabel,
  getShortRankLabel,
  RANK_TIERS_META,
} from '../services/rankedEloService';

interface RankCrestSvgProps {
  tier: BakeryRankTier;
  division: BakeryRankDivision;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<RankCrestSvgProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

export const RankCrestSvg: React.FC<RankCrestSvgProps> = ({
  tier,
  division,
  size = 'md',
}) => {
  const meta = RANK_TIERS_META[tier] ?? RANK_TIERS_META.masa_madre;
  const gradId = `crest_grad_${tier}_${size}`;
  const isApex = tier === 'gran_maestro';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${SIZE_CLASSES[size]} shrink-0 drop-shadow-[0_2px_4px_rgba(36,17,8,0.28)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={meta.secondaryColor} />
          <stop offset="55%" stopColor={meta.primaryColor} />
          <stop offset="100%" stopColor="#3b1a0c" />
        </linearGradient>
      </defs>

      {/* Corona superior para ligas altas */}
      {(tier === 'maestro_pastelero' || isApex) && (
        <path
          d="M19 14L24 6L32 11L40 6L45 14Z"
          fill={isApex ? '#fbbf24' : '#34d399'}
          stroke="#3b1a0c"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {/* Escudo octogonal / competitivo estilo horno */}
      <path
        d="M32 7L54 17V36C54 47.5 44.5 55.5 32 59C19.5 55.5 10 47.5 10 36V17L32 7Z"
        fill={`url(#${gradId})`}
        stroke="#fff6de"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Marco interno dorado/metálico */}
      <path
        d="M32 12L49 20V35.5C49 44.3 41.5 50.8 32 53.8C22.5 50.8 15 44.3 15 35.5V20L32 12Z"
        fill="none"
        stroke={meta.secondaryColor}
        strokeWidth="1.6"
        opacity="0.9"
      />

      {/* Espiga de trigo / llama artesanal central */}
      <path
        d="M25 36C25 28 29 22 32 19C35 22 39 28 39 36C39 40 36 43 32 43C28 43 25 40 25 36Z"
        fill="#fff8e7"
        opacity="0.22"
      />
      <path
        d="M32 19V39M32 24L27 21M32 24L37 21M32 30L26 27M32 30L38 27M32 36L27 33M32 36L37 33"
        stroke="#fffaf0"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Etiqueta de división (IV, III, II, I o estrella GM) */}
      <rect
        x="19"
        y="40"
        width="26"
        height="13"
        rx="4"
        fill="#2b1207"
        stroke={meta.secondaryColor}
        strokeWidth="1.4"
      />
      <text
        x="32"
        y="49.5"
        textAnchor="middle"
        fill="#ffe8a3"
        fontSize={isApex ? '9.5' : '9.5'}
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        {isApex ? 'GM' : division}
      </text>
    </svg>
  );
};

interface RankProgressStripProps {
  tier: BakeryRankTier;
  division: BakeryRankDivision;
  lp: number;
  eloRating?: number;
  wins?: number;
  losses?: number;
  lang?: 'es' | 'en';
  compact?: boolean;
  darkSurface?: boolean;
  animateFromLp?: number;
  lpDeltaLabel?: string | null;
}

export const RankProgressStrip: React.FC<RankProgressStripProps> = ({
  tier,
  division,
  lp,
  eloRating,
  wins,
  losses,
  lang = 'es',
  compact = false,
  darkSurface = false,
  animateFromLp,
  lpDeltaLabel,
}) => {
  const meta = RANK_TIERS_META[tier] ?? RANK_TIERS_META.masa_madre;
  const isApex = tier === 'gran_maestro';
  const fillPct = isApex ? Math.min(100, Math.max(15, lp % 100 || 100)) : Math.min(100, Math.max(0, lp));
  const initialPct =
    typeof animateFromLp === 'number'
      ? Math.min(100, Math.max(0, animateFromLp))
      : fillPct;

  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-2.5'} min-w-0`}>
      <RankCrestSvg tier={tier} division={division} size={compact ? 'sm' : 'md'} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <span
            className={`truncate font-extrabold leading-tight ${
              compact ? 'text-[11px]' : 'text-xs sm:text-[13px]'
            } ${darkSurface ? 'text-[#fff7e6]' : 'text-[#361c10]'}`}
          >
            {compact
              ? getShortRankLabel(tier, division, lang)
              : formatRankLabel(tier, division, lang)}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className={`font-mono-tabular font-black ${
                compact ? 'text-[10.5px]' : 'text-xs'
              } ${darkSurface ? 'text-[#ffd54f]' : 'text-[#92400e]'}`}
            >
              {isApex ? `${lp} LP` : `${lp}/100 LP`}
            </span>
            {lpDeltaLabel && (
              <span
                className={`font-mono-tabular text-[10.5px] font-black ${
                  lpDeltaLabel.startsWith('+')
                    ? darkSurface
                      ? 'text-[#6ee7b7]'
                      : 'text-[#047857]'
                    : darkSurface
                      ? 'text-[#fca5a5]'
                      : 'text-[#dc2626]'
                }`}
              >
                ({lpDeltaLabel})
              </span>
            )}
          </div>
        </div>

        {/* Barra de progreso 0-100 LP */}
        <div
          className={`mt-1 h-2 w-full overflow-hidden rounded-full ${
            darkSurface ? 'bg-[#1a0b05]/80 ring-1 ring-[#f4ba54]/30' : 'bg-[#ead8bd]'
          }`}
        >
          <motion.div
            initial={{ width: `${initialPct}%` }}
            animate={{ width: `${fillPct}%` }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${meta.primaryColor}, ${meta.secondaryColor})`,
            }}
          />
        </div>

        {/* Metadatos limpios sin cápsulas */}
        {(typeof eloRating === 'number' || typeof wins === 'number') && (
          <div
            className={`mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold ${
              darkSurface ? 'text-[#e8cfa8]' : 'text-[#7a4b2a]'
            }`}
          >
            {typeof eloRating === 'number' && (
              <span className="font-mono-tabular">ELO {eloRating}</span>
            )}
            {typeof eloRating === 'number' && typeof wins === 'number' && (
              <span aria-hidden="true">·</span>
            )}
            {typeof wins === 'number' && typeof losses === 'number' && (
              <span className="font-mono-tabular">
                {wins}
                {lang === 'en' ? 'W' : 'V'} - {losses}
                {lang === 'en' ? 'L' : 'D'}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

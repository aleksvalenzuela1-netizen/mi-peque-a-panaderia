/**
 * @file SeasonBannerCard.tsx
 * @description Banner compacto de Temporada Competitiva Activa ("Temporada 1: Horno Dorado")
 * para Liga / Clasificatoria, con rango máximo alcanzado, panel desplegable de recompensas
 * por liga (marcos exclusivos de foto, títulos y monedas) y cobro en un clic.
 */

import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Coins, Crown, Gift, Loader2, Lock } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { formatBakeryTitleLabel } from '../services/duelMissionsAndTitlesService';
import { BakeryAvatarPreset } from '../services/playerProfileService';
import { BakeryRankTier, getShortRankLabel } from '../services/rankedEloService';
import {
  ACTIVE_SEASON_CONFIG,
  BakeryAvatarFrameId,
  evaluateSeasonRewards,
  SeasonProgressRecord,
} from '../services/seasonRewardsService';
import { BakeryAvatar } from './BakeryAvatar';
import { RankCrestSvg } from './RankBadge';
import { VIP_SEASON_1_PREMIUM_TRACK } from '../data/vipCatalog';
import { LEAGUE_PRODUCT_IDS, PRODUCTS_CATALOG } from '../types/bakery';
import { getProductText } from '../i18n/translations';

interface SeasonBannerCardProps {
  seasonProgress: SeasonProgressRecord;
  currentTier: BakeryRankTier;
  bakeryName: string;
  avatarUrl?: string;
  avatarPreset?: BakeryAvatarPreset;
  equippedFrame: BakeryAvatarFrameId;
  lang: 'es' | 'en';
  vipSeasonPassActive?: boolean;
  claimedVipPassTiers?: BakeryRankTier[];
  onClaimTierReward: (tier: BakeryRankTier) => Promise<void>;
  onClaimVipPassTier?: (tier: BakeryRankTier) => Promise<void> | void;
  onOpenVipBoutique?: () => void;
  onEquipFrame?: (frameId: BakeryAvatarFrameId) => Promise<void>;
}

export const SeasonBannerCard: React.FC<SeasonBannerCardProps> = ({
  seasonProgress,
  currentTier,
  bakeryName,
  avatarUrl,
  avatarPreset,
  equippedFrame,
  lang,
  vipSeasonPassActive = false,
  claimedVipPassTiers = [],
  onClaimTierReward,
  onClaimVipPassTier,
  onOpenVipBoutique,
  onEquipFrame,
}) => {
  const isEn = lang === 'en';
  const [expanded, setExpanded] = useState(false);
  const [claimingTier, setClaimingTier] = useState<BakeryRankTier | null>(null);
  const [equippingFrame, setEquippingFrame] = useState<BakeryAvatarFrameId | null>(null);

  const rewards = evaluateSeasonRewards(seasonProgress, currentTier);
  const claimableCount = rewards.filter((r) => r.canClaim).length;
  const peakLabel = getShortRankLabel(
    seasonProgress.peakRankTier,
    seasonProgress.peakRankDivision,
    lang,
  );

  const handleClaim = async (tier: BakeryRankTier) => {
    if (claimingTier) return;
    soundEngine.playLevelUp();
    setClaimingTier(tier);
    try {
      await onClaimTierReward(tier);
    } finally {
      setClaimingTier(null);
    }
  };

  const handleEquip = async (frameId: BakeryAvatarFrameId) => {
    if (!onEquipFrame || equippingFrame || equippedFrame === frameId) return;
    soundEngine.playUiStart();
    setEquippingFrame(frameId);
    try {
      await onEquipFrame(frameId);
    } finally {
      setEquippingFrame(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#e3b052] bg-gradient-to-r from-[#3f1909] via-[#59240d] to-[#3f1909] text-[#fff8ea] shadow-xs">
      {/* Cabecera compacta del banner */}
      <button
        type="button"
        onClick={() => {
          soundEngine.playUiTap();
          setExpanded((v) => !v);
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-white/5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#ffd54f]/70 bg-[#f59e0b]/25 text-[#ffd54f]">
            <Crown className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="font-display truncate text-xs font-bold text-[#fff8ea] sm:text-sm">
                {isEn ? ACTIVE_SEASON_CONFIG.titleEn : ACTIVE_SEASON_CONFIG.titleEs}
              </span>
              <span aria-hidden="true" className="text-[#f4ba54]/70">
                ·
              </span>
              <span className="text-[10.5px] font-bold text-[#fde68a]">
                {isEn ? `Peak: ${peakLabel}` : `Máx.: ${peakLabel}`}
              </span>
            </div>
            <p className="truncate text-[10.5px] text-[#e6c8a0]">
              {isEn
                ? 'League recipes, photo frames, titles & coins by tier'
                : 'Recetas exclusivas de panadería, marcos, títulos y monedas por liga'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {claimableCount > 0 && (
            <span className="font-mono-tabular inline-flex items-center gap-1 rounded-lg bg-[#10b981] px-2 py-0.5 text-[10.5px] font-black text-white shadow-2xs">
              <Gift className="h-3 w-3" />
              {claimableCount}
            </span>
          )}
          <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#ffd54f]">
            <span className="hidden sm:inline">
              {expanded
                ? isEn
                  ? 'Hide'
                  : 'Ocultar'
                : isEn
                  ? 'Rewards'
                  : 'Recompensas'}
            </span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </div>
      </button>

      {/* Desglose desplegable de recompensas por cada liga */}
      {expanded && (
        <div className="border-t border-[#f4ba54]/30 bg-[#260e05]/90 p-2.5">
          <div className="flex flex-col gap-2">
            {rewards.map((item) => {
              const isEquipped = equippedFrame === item.frameId;
              const isClaiming = claimingTier === item.tier;
              const isEquipping = equippingFrame === item.frameId;

              return (
                <div
                  key={item.tier}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                    item.unlocked
                      ? 'border-[#f4ba54]/55 bg-[#3c180a]/90'
                      : 'border-[#f4ba54]/20 bg-[#1e0b04]/75 opacity-75'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {/* Vista previa del marco desbloqueable */}
                    <BakeryAvatar
                      bakeryName={bakeryName}
                      avatarUrl={avatarUrl}
                      avatarPreset={avatarPreset}
                      frameId={item.frameId}
                      size="sm"
                      darkRing
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <RankCrestSvg
                          tier={item.tier}
                          division={item.tier === 'gran_maestro' ? 'APEX' : 'I'}
                          size="xs"
                        />
                        <span className="truncate text-xs font-extrabold text-[#fff8ea]">
                          {isEn ? item.labelEn : item.labelEs}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[#e6c8a0]">
                        <span className="font-bold text-[#ffd54f]">
                          {isEn ? item.frameMeta.nameEn : item.frameMeta.nameEs}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>«{formatBakeryTitleLabel(item.titleId, lang)}»</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular inline-flex items-center gap-0.5 font-extrabold text-[#6ee7b7]">
                          <Coins className="h-3 w-3" />+{item.rewardCoins.toLocaleString()}
                        </span>
                      </div>
                      {(() => {
                        const tierRecipeId = LEAGUE_PRODUCT_IDS.find(
                          (pid) => PRODUCTS_CATALOG[pid]?.requiredRankTier === item.tier,
                        );
                        if (!tierRecipeId) return null;
                        const recipeCfg = PRODUCTS_CATALOG[tierRecipeId];
                        const recipeTxt = getProductText(tierRecipeId, lang);
                        return (
                          <div className="font-mono-tabular mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] font-bold text-[#fde68a]">
                            <span>
                              {isEn ? 'Bakery Recipe:' : 'Receta exclusiva:'}{' '}
                              <strong className="text-white">{recipeTxt.name}</strong>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#6ee7b7]">
                              ${recipeCfg.fairPrice.toFixed(2)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>+{recipeCfg.bonusXpPerSale ?? 6} XP</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Acción: Reclamar monedas / Equipar marco / Bloqueado */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.canClaim ? (
                      <button
                        type="button"
                        disabled={isClaiming}
                        onClick={() => void handleClaim(item.tier)}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#34d399] to-[#059669] px-3 py-1 text-[11px] font-black text-white shadow-xs transition-all hover:brightness-105 disabled:opacity-60"
                      >
                        {isClaiming ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Gift className="h-3.5 w-3.5" />
                        )}
                        <span>{isEn ? 'Claim' : 'Reclamar'}</span>
                      </button>
                    ) : item.unlocked ? (
                      onEquipFrame ? (
                        <button
                          type="button"
                          disabled={isEquipped || Boolean(isEquipping)}
                          onClick={() => void handleEquip(item.frameId)}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                            isEquipped
                              ? 'border border-[#34d399]/60 bg-[#059669]/25 text-[#6ee7b7]'
                              : 'cursor-pointer border border-[#f4ba54]/55 bg-[#f59e0b]/20 text-[#fde68a] hover:bg-[#f59e0b]/35'
                          }`}
                        >
                          {isEquipping ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : isEquipped ? (
                            <Check className="h-3 w-3" />
                          ) : null}
                          <span>
                            {isEquipped
                              ? isEn
                                ? 'Equipped'
                                : 'Equipado'
                              : isEn
                                ? 'Equip Frame'
                                : 'Usar marco'}
                          </span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6ee7b7]">
                          <Check className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Claimed' : 'Reclamada'}</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#c7a987]">
                        <Lock className="h-3 w-3" />
                        <span>{isEn ? 'Locked' : 'Bloqueada'}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fila Dorada VIP (Pase Dorado de Temporada 1) */}
          <div className="mt-3 rounded-xl border border-[#fbbf24]/60 bg-gradient-to-r from-[#2e1608] via-[#3c1d0a] to-[#2e1608] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Crown className="h-4 w-4 text-[#fde047]" />
                <span className="text-xs font-black text-[#fef08a]">
                  {isEn ? 'Golden Pass VIP Track' : 'Fila Dorada · Pase Dorado VIP'}
                </span>
                {vipSeasonPassActive && (
                  <span className="rounded bg-[#065f46] px-1.5 py-0.5 text-[9.5px] font-black text-[#a7f3d0]">
                    {isEn ? 'ACTIVE' : 'ACTIVO'}
                  </span>
                )}
              </div>
              {!vipSeasonPassActive && onOpenVipBoutique && (
                <button
                  type="button"
                  onClick={onOpenVipBoutique}
                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-[#fef08a]/70 bg-gradient-to-b from-[#fde047] to-[#d97706] px-2.5 py-1 text-[10.5px] font-black text-[#1c0d04] shadow-xs hover:brightness-105"
                >
                  <Crown className="h-3 w-3" />
                  <span>{isEn ? 'Unlock Golden Pass' : 'Activar Pase Dorado'}</span>
                </button>
              )}
            </div>

            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {VIP_SEASON_1_PREMIUM_TRACK.map((vipTier) => {
                const matchedFree = rewards.find((r) => r.tier === vipTier.tier);
                const tierUnlocked = Boolean(matchedFree?.unlocked);
                const alreadyClaimed = claimedVipPassTiers.includes(vipTier.tier);
                const canClaimVip =
                  vipSeasonPassActive &&
                  tierUnlocked &&
                  !alreadyClaimed &&
                  Boolean(onClaimVipPassTier);

                return (
                  <div
                    key={vipTier.tier}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                      alreadyClaimed
                        ? 'border-[#34d399]/50 bg-[#0d281f]'
                        : canClaimVip
                          ? 'border-[#fde047] bg-[#4a240b]'
                          : 'border-[#f4ba54]/25 bg-[#1b0c05]/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-[#fef08a]">
                        {isEn ? vipTier.titleEn : vipTier.titleEs}
                      </p>
                      <p className="font-mono-tabular truncate text-[10px] text-[#e6c8a0]">
                        +${vipTier.rewardCoins} · 🎟️ {vipTier.bonusTicketCount}
                      </p>
                    </div>
                    {alreadyClaimed ? (
                      <span className="shrink-0 text-[10px] font-black text-[#6ee7b7]">
                        ✓ {isEn ? 'Claimed' : 'Listo'}
                      </span>
                    ) : canClaimVip ? (
                      <button
                        type="button"
                        onClick={() => onClaimVipPassTier?.(vipTier.tier)}
                        className="shrink-0 cursor-pointer rounded-md bg-[#fde047] px-2 py-1 text-[10px] font-black text-[#1c0d04]"
                      >
                        {isEn ? 'Claim' : 'Reclamar'}
                      </button>
                    ) : (
                      <span className="shrink-0 text-[10px] font-bold text-[#c7a987]">
                        {vipSeasonPassActive ? (isEn ? 'Rank up' : 'Sube liga') : 'VIP'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

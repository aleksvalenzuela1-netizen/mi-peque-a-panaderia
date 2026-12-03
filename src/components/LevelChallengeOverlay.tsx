/**
 * @file LevelChallengeOverlay.tsx
 * @description Animación llamativa al completar la barra de XP al 100%:
 * presenta el "¡Desafío del Maestro Panadero!" y al rival campeón de la ciudad actual
 * antes de iniciar el duelo culinario interactivo. Respeta max-h-[85vh] y cierre accesible.
 */

import React from 'react';
import { motion } from 'motion/react';
import { Award, Clock, Coins, Flame, Swords, Target, Ticket, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getCityDuelText, getProductText, getUpgradeText } from '../i18n/translations';
import { CityDuelConfig, PRODUCTS_CATALOG, UPGRADES_CATALOG } from '../types/bakery';
import { RivalChefPortrait } from './RivalChefPortrait';

interface LevelChallengeOverlayProps {
  challenge: CityDuelConfig;
  onStartDuel: () => void;
  onPostpone: () => void;
}

export const LevelChallengeOverlay: React.FC<LevelChallengeOverlayProps> = ({
  challenge,
  onStartDuel,
  onPostpone,
}) => {
  const { lang, text } = useLanguage();
  const duelText = getCityDuelText(challenge, lang);
  const locale = lang === 'en' ? 'en-US' : 'es-ES';

  const newRecipes = Object.values(PRODUCTS_CATALOG).filter(
    (p) => p.id !== 'tarta' && p.unlockLevel === challenge.targetLevel,
  );
  const newUpgrades = UPGRADES_CATALOG.filter(
    (u) => u.requiredLevel === challenge.targetLevel,
  );

  const tierName =
    lang === 'en'
      ? (challenge.tierNameEn ?? duelText.challengeTitle)
      : (challenge.tierNameEs ?? duelText.challengeTitle);
  const tierObjective =
    lang === 'en'
      ? (challenge.tierObjectiveEn ?? '')
      : (challenge.tierObjectiveEs ?? '');
  const isFinale = Boolean(challenge.isCityFinale);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/72 p-2 pt-11 sm:p-3 sm:pt-12"
      onClick={onPostpone}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 8 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-xl sm:max-w-[600px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado fijo con botón visible de cerrar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-3.5 py-2 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <Award className="bakery-duel-flame-dance h-4 w-4 shrink-0 text-[#ffd54f]" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#ffd54f]">
                {isFinale
                  ? lang === 'en'
                    ? `LEVEL ${challenge.fromLevel} · CITY FINALE SHOWDOWN`
                    : `NIVEL ${challenge.fromLevel} · DUELO FINAL DE LA CIUDAD`
                  : text.challenge.headerKicker.replace('{lv}', String(challenge.fromLevel))}
              </div>
              <h2 className="font-display truncate text-sm font-bold leading-tight text-[#fff9ef] sm:text-base">
                {tierName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onPostpone}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2 py-1 text-[11px] font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={text.common.close}
          >
            <X className="h-3.5 w-3.5" />
            <span>{text.common.close}</span>
          </button>
        </div>

        {/* Contenido con scroll interno limpio */}
        <div className="bakery-scroll grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto p-2.5 sm:p-3">
          {/* Tarjeta del rival */}
          <div className="flex flex-col justify-center rounded-xl border border-[#f59e0b]/45 bg-gradient-to-br from-[#fff8dc] via-[#ffefd1] to-[#ffe0b8] p-2.5 sm:p-3">
            <div className="flex items-center gap-2.5">
              <div className="bakery-crowd-sway-a relative flex shrink-0 flex-col items-center">
                <RivalChefPortrait
                  palette={challenge.avatarPalette}
                  countryCode={challenge.countryCode}
                  expression="challenging"
                  size="sm"
                />
                <span className="mt-0.5 text-[10px] font-extrabold text-[#b45309]">
                  {duelText.countryName}
                </span>
              </div>

              <div className="min-w-0 flex-1 text-left">
                <div className="truncate text-[10px] font-bold text-[#0d9488]">
                  {duelText.cityName} · {duelText.challengeTitle}
                </div>
                <h3 className="font-display truncate text-base font-bold leading-tight text-[#361c10] sm:text-lg">
                  {duelText.rivalName}
                </h3>
                <div className="truncate text-[11px] font-bold text-[#e04c42]">
                  {duelText.rivalTitle}
                </div>
                <p className="mt-1 line-clamp-2 rounded-lg border border-[#e3be8a] bg-[#fffcf5]/95 px-2 py-1 text-[11px] italic leading-snug text-[#5c361c]">
                  “{duelText.rivalQuote}”
                </p>
              </div>
            </div>

            {tierObjective && (
              <div className="mt-2 rounded-lg border border-[#0d9488]/30 bg-[#ecfdf5] px-2.5 py-1 text-center text-[11px] font-bold text-[#065f46]">
                {tierObjective}
              </div>
            )}

            {/* Objetivo concreto del duelo */}
            <div className="mt-1.5 flex items-center justify-center gap-1.5 rounded-lg border border-[#d97706]/35 bg-[#fffcf5] px-2 py-1 text-center text-[11px] font-extrabold text-[#5a2813]">
              <Target className="h-3.5 w-3.5 shrink-0 text-[#b45309]" />
              <span className="line-clamp-2">
                {text.challenge.goalBanner
                  .replace('{target}', challenge.rivalTargetScore.toLocaleString(locale))
                  .replace('{rival}', duelText.rivalName)
                  .replace('{sec}', String(challenge.duelDurationSeconds))}
              </span>
            </div>
          </div>

          {/* Datos del duelo + recompensas */}
          <div className="flex flex-col justify-between gap-2">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg border border-[#e3be8a] bg-[#fffaf1] px-1.5 py-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                  <Clock className="h-3 w-3 shrink-0 text-[#0d9488]" />
                  <span className="truncate">{text.challenge.duration}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-extrabold text-[#361c10] sm:text-sm">
                  {challenge.duelDurationSeconds}s
                </div>
              </div>

              <div className="rounded-lg border border-[#e3be8a] bg-[#fffaf1] px-1.5 py-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a4b2a]">
                  <Flame className="h-3 w-3 shrink-0 text-[#ee5a4f]" />
                  <span className="truncate">{text.challenge.rivalGoal}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-extrabold text-[#361c10] sm:text-sm">
                  {challenge.rivalTargetScore.toLocaleString(locale)}
                </div>
              </div>

              <div className="rounded-lg border border-[#c084fc]/45 bg-[#faf5ff] px-1.5 py-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7c3aed]">
                  <Swords className="h-3 w-3 shrink-0 text-[#7c3aed]" />
                  <span className="truncate">{text.challenge.promotion}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-extrabold text-[#6d28d9] sm:text-sm">
                  {isFinale
                    ? lang === 'en'
                      ? 'New City!'
                      : '¡Nueva Ciudad!'
                    : `${text.common.level} ${challenge.targetLevel}`}
                </div>
              </div>
            </div>

            <div className="flex-1 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5">
              <div className="text-[11px] font-extrabold text-[#6b4228]">
                {text.challenge.rewardsTitle}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
                <span className="font-mono-tabular flex items-center gap-1 text-[#047857]">
                  <Coins className="h-3.5 w-3.5 text-[#059669]" />
                  +${challenge.rewardMoney}
                </span>
                {challenge.rewardTickets > 0 && (
                  <span className="font-mono-tabular flex items-center gap-1 text-[#b45309]">
                    <Ticket className="h-3.5 w-3.5 text-[#d97706]" />
                    +{challenge.rewardTickets} {text.common.goldenTickets}
                  </span>
                )}
                <span className="text-[11px] text-[#7c3aed]">
                  {isFinale
                    ? lang === 'en'
                      ? 'Unlocks optional City Relocation & +15% permanent prestige bonus!'
                      : '¡Desbloquea Mudarse a Nueva Ciudad y +15% bono de prestigio permanente!'
                    : text.challenge.unlockLevel.replace('{lv}', String(challenge.targetLevel))}
                </span>
              </div>

              {!isFinale && (newRecipes.length > 0 || newUpgrades.length > 0) && (
                <p className="mt-1.5 line-clamp-2 border-t border-[#e5c290] pt-1.5 text-[11px] leading-snug text-[#6b4228]">
                  <strong>{text.challenge.newContent}</strong>{' '}
                  {[
                    ...newRecipes.map((r) => getProductText(r.id, lang).name),
                    ...newUpgrades.map((u) => getUpgradeText(u.id, lang).name),
                  ].join(', ')}
                </p>
              )}

              <p className="mt-1.5 text-[10px] font-semibold text-[#8c5a35]">
                {lang === 'en'
                  ? 'Zero risk: if you lose, your cash and bakery stay intact and you can retry anytime.'
                  : 'Sin riesgo: si pierdes, tu dinero y panadería quedan intactos y puedes reintentar cuando quieras.'}
              </p>
            </div>
          </div>
        </div>

        {/* Pie fijo con acciones */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-3.5 py-2">
          <button
            type="button"
            onClick={onPostpone}
            className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-3 py-1.5 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
          >
            {text.challenge.later}
          </button>

          <button
            type="button"
            onClick={onStartDuel}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-4 py-1.5 text-xs font-extrabold text-[#3f1a06] shadow-sm transition-transform hover:scale-[1.01] hover:from-[#ffe277] hover:to-[#f09b1d] active:scale-[0.97] sm:flex-initial sm:text-sm"
          >
            <Swords className="bakery-duel-vs-pulse h-3.5 w-3.5" />
            <span>{text.challenge.acceptDuel}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

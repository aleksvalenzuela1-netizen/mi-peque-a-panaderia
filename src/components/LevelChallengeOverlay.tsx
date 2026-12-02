/**
 * @file LevelChallengeOverlay.tsx
 * @description Animación llamativa al completar la barra de XP al 100%:
 * presenta el "¡Desafío del Maestro Panadero!" y al rival campeón de la ciudad actual
 * antes de iniciar el duelo culinario interactivo. Respeta max-h-[85vh] y cierre accesible.
 */

import React from 'react';
import { motion } from 'motion/react';
import { Award, Clock, Coins, Flame, Swords, Ticket, X } from 'lucide-react';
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

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#241108]/72 p-4"
      onClick={onPostpone}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 10 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#c87d2e]/55 bg-[#fffcf5] text-[#361c10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado fijo con botón visible de cerrar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-5 py-3.5 text-[#fff9ef]">
          <div className="flex min-w-0 items-center gap-2">
            <Award className="h-5 w-5 shrink-0 text-[#ffd54f]" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#ffd54f]">
                {text.challenge.headerKicker.replace('{lv}', String(challenge.fromLevel))}
              </div>
              <h2 className="font-display truncate text-lg font-bold leading-tight text-[#fff9ef] sm:text-xl">
                {text.challenge.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onPostpone}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-3 py-1.5 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
            aria-label={text.common.close}
          >
            <X className="h-4 w-4" />
            <span>{text.common.close}</span>
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="bakery-scroll min-h-0 flex-1 overflow-y-auto p-5">
          {/* Escenario de presentación animada del rival */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-2xl border border-[#f59e0b]/45 bg-gradient-to-br from-[#fff8dc] via-[#ffefd1] to-[#ffe0b8] p-4"
          >
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
              <motion.div
                initial={{ scale: 0.72, rotate: -6 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 18,
                  delay: 0.16,
                }}
                className="relative flex shrink-0 flex-col items-center"
              >
                <RivalChefPortrait
                  palette={challenge.avatarPalette}
                  countryCode={challenge.countryCode}
                  expression="challenging"
                  size="lg"
                />
                <span className="mt-1 text-[11px] font-extrabold text-[#b45309]">
                  {text.challenge.champion} · {duelText.countryName}
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.24, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="min-w-0 flex-1 text-center sm:text-left"
              >
                <div className="text-xs font-bold text-[#0d9488]">
                  {duelText.cityName}, {duelText.countryName} · {duelText.challengeTitle}
                </div>
                <h3 className="font-display mt-0.5 text-2xl font-bold text-[#361c10]">
                  {duelText.rivalName}
                </h3>
                <div className="text-xs font-bold text-[#e04c42]">
                  {duelText.rivalTitle}
                </div>
                <p className="mt-2 rounded-xl border border-[#e3be8a] bg-[#fffcf5]/95 px-3 py-2 text-xs italic leading-relaxed text-[#5c361c]">
                  “{duelText.rivalQuote}”
                </p>
              </motion.div>
            </div>

            {/* Datos del duelo */}
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#e3be8a] pt-3 text-center">
              <div className="rounded-lg border border-[#e3be8a]/70 bg-[#fffcf5]/95 px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#7a4b2a]">
                  <Clock className="h-3.5 w-3.5 text-[#0d9488]" />
                  <span>{text.challenge.duration}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#361c10]">
                  {challenge.duelDurationSeconds}s
                </div>
              </div>

              <div className="rounded-lg border border-[#e3be8a]/70 bg-[#fffcf5]/95 px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#7a4b2a]">
                  <Flame className="h-3.5 w-3.5 text-[#ee5a4f]" />
                  <span>{text.challenge.rivalGoal}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#361c10]">
                  {challenge.rivalTargetScore.toLocaleString(locale)} pts
                </div>
              </div>

              <div className="rounded-lg border border-[#c084fc]/45 bg-[#faf5ff] px-2 py-2">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#7c3aed]">
                  <Swords className="h-3.5 w-3.5 text-[#7c3aed]" />
                  <span>{text.challenge.promotion}</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-sm font-extrabold text-[#6d28d9]">
                  {text.common.level} {challenge.targetLevel}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Vista previa de recompensas al ganar */}
          <div className="mt-4 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3.5">
            <div className="text-xs font-extrabold text-[#6b4228]">
              {text.challenge.rewardsTitle}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-bold">
              <span className="font-mono-tabular flex items-center gap-1.5 text-[#047857]">
                <Coins className="h-4 w-4 text-[#059669]" />
                +€{challenge.rewardMoney}
              </span>
              {challenge.rewardTickets > 0 && (
                <span className="font-mono-tabular flex items-center gap-1.5 text-[#b45309]">
                  <Ticket className="h-4 w-4 text-[#d97706]" />
                  +{challenge.rewardTickets} {text.common.goldenTickets}
                </span>
              )}
              <span className="text-[#7c3aed]">
                {text.challenge.unlockLevel.replace('{lv}', String(challenge.targetLevel))}
              </span>
            </div>

            {(newRecipes.length > 0 || newUpgrades.length > 0) && (
              <p className="mt-2 border-t border-[#e5c290] pt-2 text-xs text-[#6b4228]">
                <strong>{text.challenge.newContent}</strong>{' '}
                {[
                  ...newRecipes.map((r) => getProductText(r.id, lang).name),
                  ...newUpgrades.map((u) => getUpgradeText(u.id, lang).name),
                ].join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Pie fijo con acciones */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#e5c290] bg-[#fff4de] px-5 py-3">
          <button
            type="button"
            onClick={onPostpone}
            className="cursor-pointer rounded-lg border border-[#dfb580] bg-[#fffcf5] px-4 py-2 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2]"
          >
            {text.challenge.later}
          </button>

          <button
            type="button"
            onClick={onStartDuel}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd95a] via-[#f8b024] to-[#e98c15] px-5 py-2.5 text-sm font-extrabold text-[#3f1a06] shadow-md transition-colors hover:from-[#ffe277] hover:to-[#f09b1d] sm:flex-initial"
          >
            <Swords className="h-4 w-4" />
            <span>{text.challenge.acceptDuel}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

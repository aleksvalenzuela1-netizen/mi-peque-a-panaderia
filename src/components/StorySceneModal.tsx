/**
 * @file StorySceneModal.tsx
 * @description Modal ligero, interactivo y sin desborde vertical (100dvh) para
 * las "Escenas con Historia". Pausa el reloj de 24h mientras está abierto,
 * muestra retratos animados y permite elegir recompensas o saltar rápidamente.
 */

import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  Moon,
  Shield,
  Sparkles,
  Star,
  Ticket,
  Truck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { StorySceneChoice, StorySceneConfig } from '../types/story';
import { CharacterPortrait } from './CharacterPortrait';

interface StorySceneModalProps {
  scene: StorySceneConfig;
  onSelectChoice: (choice: StorySceneChoice) => void;
  onSkip: () => void;
  countryCode?: string;
}

export const StorySceneModal: React.FC<StorySceneModalProps> = ({
  scene,
  onSelectChoice,
  onSkip,
  countryCode = 'mx',
}) => {
  const { lang, setLang } = useLanguage();

  useEffect(() => {
    soundEngine.playChime();
    return () => {
      // Asegurar que no queden locuciones pendientes al cerrar
    };
  }, [scene.id]);

  const title = lang === 'en' ? scene.titleEn : scene.titleEs;
  const tag = lang === 'en' ? scene.tagEn : scene.tagEs;
  const speakerName = lang === 'en' ? scene.speakerNameEn : scene.speakerNameEs;
  const speakerRole = lang === 'en' ? scene.speakerRoleEn : scene.speakerRoleEs;
  const dialogueLines = lang === 'en' ? scene.dialogueLinesEn : scene.dialogueLinesEs;

  const getCategoryIcon = () => {
    switch (scene.category) {
      case 'city':
        return <BookOpen className="h-4 w-4 text-[#ffd24c]" />;
      case 'critic':
        return <Star className="h-4 w-4 text-[#ffd24c] fill-[#ffd24c]" />;
      case 'catering':
        return <Truck className="h-4 w-4 text-[#ffd24c]" />;
      case 'clock':
        return <Moon className="h-4 w-4 text-[#c084fc]" />;
      case 'theft':
        return <Shield className="h-4 w-4 text-[#f87171]" />;
      case 'recipes':
        return <Sparkles className="h-4 w-4 text-[#38bdf8]" />;
      case 'staff':
        return <Users className="h-4 w-4 text-[#4ade80]" />;
      default:
        return <BookOpen className="h-4 w-4 text-[#ffd24c]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 pt-11 sm:p-3 sm:pt-12 animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b] bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[460px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera con categoría, idioma ES/EN y botón saltar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#dfb580]/50 bg-gradient-to-r from-[#5a2813] via-[#78350f] to-[#5a2813] px-3.5 py-2 text-white">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/15">
              {getCategoryIcon()}
            </span>
            <div className="min-w-0">
              <span className="rounded bg-[#ffd24c]/20 px-1.5 py-0.2 text-[9px] font-extrabold tracking-wider text-[#ffe8a3] uppercase">
                {tag}
              </span>
              <h3 className="text-xs leading-tight font-extrabold tracking-tight break-words sm:text-sm">
                {title}
              </h3>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              role="group"
              aria-label={lang === 'en' ? 'Story language' : 'Idioma de historia'}
              className="inline-flex items-center rounded-lg border border-white/20 bg-black/25 p-0.5 text-[10px] font-extrabold leading-none"
            >
              <button
                type="button"
                onClick={() => {
                  if (lang !== 'es') {
                    soundEngine.playUiTap();
                    setLang('es');
                  }
                }}
                aria-pressed={lang === 'es'}
                className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors ${
                  lang === 'es'
                    ? 'bg-[#ffd24c] text-[#3b1806]'
                    : 'text-[#fde6c4]/80 hover:text-white'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lang !== 'en') {
                    soundEngine.playUiTap();
                    setLang('en');
                  }
                }}
                aria-pressed={lang === 'en'}
                className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors ${
                  lang === 'en'
                    ? 'bg-[#ffd24c] text-[#3b1806]'
                    : 'text-[#fde6c4]/80 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onSkip}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[10.5px] font-bold text-[#fde6c4] hover:bg-white/20 hover:text-white transition-colors"
              title={lang === 'en' ? 'Skip Scene' : 'Saltar Escena'}
            >
              <span>{lang === 'en' ? 'Skip' : 'Saltar'}</span>
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Contenido con personaje y diálogo */}
        <div className="bakery-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto p-3 sm:p-4">
          {/* Fila del orador con retrato animado */}
          <div className="flex items-center gap-3 rounded-xl border border-[#dfb580]/50 bg-gradient-to-r from-[#fffaea] to-[#fff4dc] p-2.5 shadow-2xs">
            <div className="shrink-0 overflow-hidden rounded-xl border-2 border-[#e69f42] bg-[#fffdfa] shadow-xs">
              <CharacterPortrait
                kind={scene.character}
                expression={scene.expression}
                countryCode={countryCode}
                size="sm"
                isTalking
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#4a2010] leading-tight">
                {speakerName}
              </div>
              <div className="text-[10px] font-semibold text-[#854d0e] mt-0.5">
                {speakerRole}
              </div>
            </div>
          </div>

          {/* Líneas de diálogo expresivas */}
          <div className="space-y-1.5 rounded-xl border border-[#e4b674]/40 bg-white/95 p-3 text-xs sm:text-[13px] text-[#422006] leading-relaxed shadow-xs">
            {dialogueLines.map((line, idx) => (
              <p key={idx} className="font-medium">
                {line}
              </p>
            ))}
          </div>

          {/* Opciones y decisiones interactivas con recompensas */}
          <div className="mt-1 space-y-2">
            <div className="text-[11px] font-extrabold text-[#78350f] uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-[#d97706]" />
              <span>{lang === 'en' ? 'Choose Your Focus:' : 'Elige tu decisión:'}</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {scene.choices.map((choice) => {
                const label = lang === 'en' ? choice.labelEn : choice.labelEs;
                const desc = lang === 'en' ? choice.descEn : choice.descEs;
                const eff = choice.effect;

                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => onSelectChoice(choice)}
                    className="group relative flex cursor-pointer flex-col justify-between rounded-xl border-2 border-[#f59e0b]/60 bg-gradient-to-b from-white to-[#fffbeb] p-2.5 text-left shadow-xs transition-all hover:border-[#d97706] hover:shadow-md hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-[12.5px] font-extrabold text-[#451a03] group-hover:text-[#b45309] transition-colors">
                        {label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#d97706] transition-transform group-hover:translate-x-0.5" />
                    </div>

                    <p className="mt-0.5 text-[10.5px] text-[#713f12] leading-snug">
                      {desc}
                    </p>

                    {/* Insignias de recompensa directa */}
                    <div className="mt-2 flex flex-wrap items-center gap-1 pt-1 border-t border-[#f59e0b]/20">
                      {eff.bonusMoney && eff.bonusMoney > 0 && (
                        <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded-md bg-[#d1fae5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#065f46]">
                          <Coins className="h-3 w-3 text-[#059669]" />
                          +${eff.bonusMoney}
                        </span>
                      )}
                      {eff.bonusXp && eff.bonusXp > 0 && (
                        <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded-md bg-[#ede9fe] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6d28d9]">
                          <Zap className="h-3 w-3 text-[#7c3aed]" />
                          +{eff.bonusXp} XP
                        </span>
                      )}
                      {eff.bonusTickets && eff.bonusTickets > 0 && (
                        <span className="font-mono-tabular inline-flex items-center gap-0.5 rounded-md bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#92400e]">
                          <Ticket className="h-3 w-3 text-[#d97706]" />
                          +{eff.bonusTickets} {lang === 'en' ? 'Tickets' : 'Billetes'}
                        </span>
                      )}
                      {eff.bonusBoost === 'turboOven' && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#fee2e2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#991b1b]">
                          <Flame className="h-3 w-3 text-[#dc2626]" />
                          Horno Turbo ({eff.bonusBoostSeconds ?? 60}s)
                        </span>
                      )}
                      {eff.bonusBoost === 'doubleRevenue' && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#14532d]">
                          <Coins className="h-3 w-3 text-[#16a34a]" />
                          2× Ingresos ({eff.bonusBoostSeconds ?? 60}s)
                        </span>
                      )}
                      {eff.bonusBoost === 'vipMagnet' && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#fdf4ff] px-1.5 py-0.5 text-[10px] font-extrabold text-[#86198f]">
                          <Star className="h-3 w-3 text-[#a21caf]" />
                          Imán VIP ({eff.bonusBoostSeconds ?? 90}s)
                        </span>
                      )}
                      {eff.bonusRating && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#fef9c3] px-1.5 py-0.5 text-[10px] font-extrabold text-[#854d0e]">
                          <Star className="h-3 w-3 fill-[#eab308] text-[#ca8a04]" />
                          +{eff.bonusRating} ⭐
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pie con botón de continuar por defecto */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#dfb580]/40 bg-[#fff9eb] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#854d0e]">
            <Clock className="h-3.5 w-3.5 text-[#b45309]" />
            <span>{lang === 'en' ? 'Clock paused while reading' : 'Reloj en pausa mientras lees'}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectChoice(scene.choices[0])}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#10b981] to-[#047857] px-4 py-1.5 text-xs font-bold text-white shadow-md hover:from-[#059669] hover:to-[#065f46] transition-all"
          >
            <span>{lang === 'en' ? 'Continue' : 'Continuar'}</span>
            <Check className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

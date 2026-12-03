/**
 * @file StoryLogModal.tsx
 * @description Modal de "Crónicas del Obrador" que permite revisar y revivir
 * los momentos narrativos desbloqueados a lo largo del viaje mundial y de los sistemas.
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Moon,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { STORY_SCENES_CATALOG, StorySceneConfig } from '../types/story';
import { CharacterPortrait } from './CharacterPortrait';

interface StoryLogModalProps {
  unlockedSceneIds: string[];
  currentCountryCode: string;
  onReplayScene: (scene: StorySceneConfig) => void;
  onClose: () => void;
}

export const StoryLogModal: React.FC<StoryLogModalProps> = ({
  unlockedSceneIds,
  currentCountryCode,
  onReplayScene,
  onClose,
}) => {
  const { lang } = useLanguage();
  const [selectedScene, setSelectedScene] = useState<StorySceneConfig | null>(null);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'city':
        return <BookOpen className="h-3.5 w-3.5 text-[#ffd24c]" />;
      case 'critic':
        return <Star className="h-3.5 w-3.5 text-[#ffd24c] fill-[#ffd24c]" />;
      case 'catering':
        return <Truck className="h-3.5 w-3.5 text-[#ffd24c]" />;
      case 'clock':
        return <Moon className="h-3.5 w-3.5 text-[#c084fc]" />;
      case 'theft':
        return <Shield className="h-3.5 w-3.5 text-[#f87171]" />;
      case 'recipes':
        return <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />;
      case 'staff':
        return <Users className="h-3.5 w-3.5 text-[#4ade80]" />;
      default:
        return <BookOpen className="h-3.5 w-3.5 text-[#ffd24c]" />;
    }
  };

  const unlockedCount = STORY_SCENES_CATALOG.filter((s) =>
    unlockedSceneIds.includes(s.id),
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 pt-11 sm:p-3 sm:pt-12 animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b] bg-[#fffcf5] text-[#361c10] shadow-2xl sm:max-w-[500px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#dfb580]/50 bg-gradient-to-r from-[#5a2813] via-[#78350f] to-[#5a2813] px-3.5 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
              <BookOpen className="h-4 w-4 text-[#ffd24c]" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">
                {lang === 'en' ? 'Bakery Chronicles & Story Moments' : 'Crónicas del Obrador e Historias'}
              </h3>
              <div className="text-[10px] font-semibold text-[#fde6c4]">
                {lang === 'en'
                  ? `${unlockedCount} of ${STORY_SCENES_CATALOG.length} chapters unlocked`
                  : `${unlockedCount} de ${STORY_SCENES_CATALOG.length} crónicas desbloqueadas`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista de Crónicas */}
        <div className="bakery-scroll flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {STORY_SCENES_CATALOG.map((scene) => {
            const isUnlocked = unlockedSceneIds.includes(scene.id);
            const title = lang === 'en' ? scene.titleEn : scene.titleEs;
            const tag = lang === 'en' ? scene.tagEn : scene.tagEs;

            return (
              <div
                key={scene.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border p-2.5 shadow-2xs transition-all ${
                  isUnlocked
                    ? 'border-[#f59e0b]/50 bg-gradient-to-r from-white to-[#fffbeb]'
                    : 'border-[#dfb580]/30 bg-[#f4ece1]/60 opacity-70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isUnlocked
                        ? 'border-[#f59e0b]/40 bg-[#fff5d6]'
                        : 'border-stone-300 bg-stone-200'
                    }`}
                  >
                    {isUnlocked ? getCategoryIcon(scene.category) : <Lock className="h-3.5 w-3.5 text-stone-500" />}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#fef3c7] px-1 py-0.2 text-[9px] font-bold text-[#854d0e]">
                        {tag}
                      </span>
                      {isUnlocked && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-extrabold text-[#059669]">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          {lang === 'en' ? 'Completed' : 'Vivida'}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs leading-tight font-extrabold break-words text-[#361c10]">
                      {title}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end">
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onReplayScene(scene)}
                      className="flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-b from-[#f59e0b] to-[#d97706] px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs hover:from-[#fbbf24] hover:to-[#b45309] transition-all"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{lang === 'en' ? 'Replay' : 'Revivir'}</span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-medium text-[#784625]">
                      {lang === 'en' ? 'Locked' : 'Por descubrir'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pie con botón de cierre */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#dfb580]/40 bg-[#fff8eb] px-3.5 py-2.5">
          <span className="text-[10.5px] font-medium text-[#784625]">
            {lang === 'en'
              ? 'Progress automatically triggers new story scenes across your 24h day.'
              : 'Las historias surgen naturalmente con el progreso de tu panadería.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-white border border-[#dfb580] px-3.5 py-1.5 text-xs font-bold text-[#5c3116] hover:bg-[#fff4de] transition-colors"
          >
            {lang === 'en' ? 'Close' : 'Cerrar'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

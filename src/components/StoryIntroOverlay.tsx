/**
 * @file StoryIntroOverlay.tsx
 * @description Bienvenida inicial animada y con voz a "Mi Pequeña Panadería".
 * Combina viñetas ilustradas compactas con la caja de diálogo expresiva en la parte inferior
 * protagonizada por tu Mentora Panadera (Clara) y el Cliente VIP (Don Aurelio), con opción
 * de avance rápido al tocar, repetir frase, alternar Voz de juego / Voz narrada y Saltar.
 */

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { DialogueLine, DialogueOverlay } from './DialogueOverlay';

interface StoryIntroOverlayProps {
  playerName?: string;
  onContinue: () => void;
  onSkip: () => void;
}

const SceneIllustration: React.FC<{ sceneIndex: number }> = ({ sceneIndex }) => {
  if (sceneIndex === 0) {
    return (
      <svg
        viewBox="0 0 360 144"
        className="h-28 w-full rounded-xl border border-[#e3be8a] bg-[#fff3d9] sm:h-32"
        aria-hidden="true"
      >
        <rect width="360" height="144" fill="#FFF3D9" />
        <circle cx="298" cy="34" r="20" fill="#FFD662" opacity="0.88" />
        <rect x="20" y="50" width="64" height="76" rx="4" fill="#F4C7A1" />
        <rect x="276" y="44" width="64" height="82" rx="4" fill="#B8E6D4" />
        <rect x="94" y="36" width="172" height="90" rx="6" fill="#FFFDF7" stroke="#7A3E18" strokeWidth="2.5" />
        <path d="M88 58H272L264 76H96L88 58Z" fill="#EE5A4F" stroke="#78301B" strokeWidth="2" />
        <path d="M120 58L124 76M152 58L154 76M184 58V76M216 58L214 76M248 58L244 76" stroke="#FFF9EC" strokeWidth="5" />
        <rect x="112" y="84" width="62" height="26" rx="4" fill="#BCECF0" stroke="#783F1A" strokeWidth="2" />
        <rect x="192" y="80" width="38" height="46" rx="4" fill="#B35C22" stroke="#6B3212" strokeWidth="2" />
        <circle cx="222" cy="104" r="2.5" fill="#FFD54F" />
        <rect x="0" y="126" width="360" height="18" fill="#E3C39C" />
        <motion.g
          animate={{ y: [0, -5, 0], rotate: [-4, 4, -4] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '286px', originY: '86px' }}
        >
          <circle cx="286" cy="78" r="9.5" fill="#FFC83D" stroke="#854000" strokeWidth="2" />
          <circle cx="286" cy="78" r="3.8" fill="#FFFDF7" />
          <rect x="284" y="88" width="4" height="15" rx="1.5" fill="#FFC83D" stroke="#854000" strokeWidth="1.5" />
          <rect x="288" y="95" width="6" height="3" fill="#FFC83D" stroke="#854000" strokeWidth="1.2" />
        </motion.g>
      </svg>
    );
  }

  if (sceneIndex === 1) {
    return (
      <svg
        viewBox="0 0 360 144"
        className="h-28 w-full rounded-xl border border-[#e3be8a] bg-[#fff2d6] sm:h-32"
        aria-hidden="true"
      >
        <rect width="360" height="144" fill="#FFF2D6" />
        <rect x="0" y="122" width="360" height="22" fill="#E3C39C" />
        <rect x="44" y="38" width="112" height="84" rx="10" fill="#E06743" stroke="#752C18" strokeWidth="2.5" />
        <path d="M68 104V80C68 62 82 52 100 52C118 52 132 62 132 80V104H68Z" fill="#3B1A10" />
        <motion.ellipse
          cx="100"
          cy="94"
          rx="22"
          ry="8"
          fill="#FFAD33"
          animate={{ opacity: [0.65, 1, 0.65], scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {[82, 100, 118].map((cx, idx) => (
          <motion.path
            key={cx}
            d={`M${cx} 36 C${cx - 6} 26, ${cx + 6} 20, ${cx} 10`}
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            animate={{ y: [0, -5, 0], opacity: [0.35, 0.95, 0.35] }}
            transition={{ duration: 1.9 + idx * 0.25, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
        <motion.g
          animate={{ x: [8, 0, 8] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle cx="230" cy="70" r="14" fill="#F8CAA6" stroke="#6B4022" strokeWidth="2" />
          <path d="M214 122C214 98 246 98 246 122Z" fill="#7C3AED" stroke="#4C1D95" strokeWidth="2" />
          <rect x="270" y="54" width="32" height="20" rx="4" fill="#FFD24C" stroke="#92400E" strokeWidth="2" />
          <text x="286" y="68" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#5C2B00">
            VIP
          </text>
        </motion.g>
      </svg>
    );
  }

  if (sceneIndex === 2) {
    return (
      <svg
        viewBox="0 0 360 144"
        className="h-28 w-full rounded-xl border border-[#e3be8a] bg-[#fff4dc] sm:h-32"
        aria-hidden="true"
      >
        <rect width="360" height="144" fill="#FFF4DC" />
        <rect x="0" y="120" width="360" height="24" fill="#E0BC92" />
        <path
          d="M52 120L60 60C61 52 68 48 78 48H106C116 48 123 52 124 60L132 120H52Z"
          fill="#FFFDF8"
          stroke="#9B6638"
          strokeWidth="2.5"
        />
        <path d="M76 48L70 36H114L108 48" fill="#F4E2C6" stroke="#9B6638" strokeWidth="2" />
        <circle cx="92" cy="86" r="14" fill="#FFECC7" />
        <path d="M92 76V96M86 82L92 77L98 82M86 89L92 84L98 89" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        <rect x="156" y="70" width="150" height="50" rx="8" fill="#FFFDF9" stroke="#7A3E18" strokeWidth="2.5" />
        <rect x="164" y="78" width="134" height="28" rx="4" fill="#D8F5F7" />
        <ellipse cx="194" cy="95" rx="14" ry="7.5" fill="#F5B429" stroke="#9A5310" strokeWidth="1.8" />
        <ellipse cx="231" cy="95" rx="15" ry="8.5" fill="#EA972B" stroke="#9A5310" strokeWidth="1.8" />
        <ellipse cx="268" cy="95" rx="14" ry="7.5" fill="#DE7628" stroke="#853D12" strokeWidth="1.8" />
        <motion.g
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle cx="284" cy="42" r="11" fill="#FFD24C" stroke="#92400E" strokeWidth="2" />
          <text x="284" y="46" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#5C2B00">
            €
          </text>
        </motion.g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 144"
      className="h-28 w-full rounded-xl border border-[#e3be8a] bg-[#fff1d6] sm:h-32"
      aria-hidden="true"
    >
      <rect width="360" height="144" fill="#FFF1D6" />
      <rect x="24" y="70" width="44" height="56" rx="3" fill="#F2C09C" />
      <rect x="74" y="48" width="48" height="78" rx="3" fill="#A9E0D4" />
      <rect x="238" y="54" width="46" height="72" rx="3" fill="#F5D395" />
      <rect x="290" y="72" width="46" height="54" rx="3" fill="#D5B8EC" />
      <rect x="130" y="42" width="100" height="84" rx="6" fill="#FFFDF7" stroke="#7A3E18" strokeWidth="2.5" />
      <path d="M124 62H236L230 76H130L124 62Z" fill="#EE5A4F" stroke="#78301B" strokeWidth="2" />
      <rect x="150" y="86" width="60" height="40" rx="4" fill="#FFE4A3" stroke="#7A3E18" strokeWidth="2" />
      <rect x="0" y="126" width="360" height="18" fill="#DAB78D" />
      {[
        { cx: 146, cy: 24, delay: 0 },
        { cx: 180, cy: 16, delay: 0.25 },
        { cx: 214, cy: 24, delay: 0.5 },
      ].map((star) => (
        <motion.path
          key={star.cx}
          d={`M${star.cx} ${star.cy - 8} L${star.cx + 2.5} ${star.cy - 2.5} L${star.cx + 8} ${star.cy - 1.5} L${star.cx + 3.5} ${star.cy + 2} L${star.cx + 5} ${star.cy + 7.5} L${star.cx} ${star.cy + 4.5} L${star.cx - 5} ${star.cy + 7.5} L${star.cx - 3.5} ${star.cy + 2} L${star.cx - 8} ${star.cy - 1.5} L${star.cx - 2.5} ${star.cy - 2.5} Z`}
          fill="#FFC83D"
          stroke="#92400E"
          strokeWidth="1.2"
          animate={{ scale: [0.92, 1.14, 0.92], y: [0, -3, 0] }}
          transition={{ duration: 1.9, delay: star.delay, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: `${star.cx}px`, originY: `${star.cy}px` }}
        />
      ))}
    </svg>
  );
};

export const StoryIntroOverlay: React.FC<StoryIntroOverlayProps> = ({
  playerName,
  onContinue,
  onSkip,
}) => {
  const { text } = useLanguage();
  const d = text.dialogue;
  const t = text.intro;
  const [sceneIndex, setSceneIndex] = useState(0);

  const lines = useMemo<DialogueLine[]>(() => {
    const line1Text = playerName
      ? d.welcomeLines.line1Named.replace('{name}', playerName)
      : d.welcomeLines.line1Anon;

    return [
      {
        id: 'welcome_1',
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'happy',
        text: line1Text,
        voiceSeed: 'mentor_clara',
      },
      {
        id: 'welcome_2',
        speakerName: d.vipName,
        speakerRole: d.vipRole,
        character: 'vip',
        expression: 'surprised',
        text: d.welcomeLines.line2Vip,
        voiceSeed: 'vip_aurelio',
      },
      {
        id: 'welcome_3',
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'happy',
        text: d.welcomeLines.line3Mentor,
        voiceSeed: 'mentor_clara',
      },
      {
        id: 'welcome_4',
        speakerName: d.mentorName,
        speakerRole: d.mentorRole,
        character: 'mentor',
        expression: 'celebrating',
        text: d.welcomeLines.line4Mentor,
        voiceSeed: 'mentor_clara',
      },
    ];
  }, [d, playerName]);

  const currentScene = t.scenes[Math.min(sceneIndex, t.scenes.length - 1)];

  const visualCard = (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="hidden w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#f4b956]/85 bg-[#fffcf5]/96 p-2.5 shadow-xl sm:flex"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
        <span className="font-mono-tabular text-[10px] font-bold text-[#0d9488]">
          {currentScene.chapter}
        </span>
        <span className="font-display truncate text-xs font-bold text-[#4a1e0b]">
          {currentScene.title}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={sceneIndex}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          <SceneIllustration sceneIndex={sceneIndex} />
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );

  return (
    <DialogueOverlay
      lines={lines}
      sceneTag={d.welcomeSceneTag}
      finalActionLabel={d.welcomeStartBtn}
      onLineChange={setSceneIndex}
      onComplete={onContinue}
      onSkip={onSkip}
      topVisual={visualCard}
    />
  );
};

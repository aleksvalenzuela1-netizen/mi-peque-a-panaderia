/**
 * @file BottomBarHUD.tsx
 * @description Barra inferior delgada con botones de acción compactos (Misiones, Estadísticas,
 * Tienda, Abierto/Cerrado, Sonido y Ajustes) junto al botón "Gestionar panadería",
 * y controles pequeños de velocidad (Pausa, 1x, 2x, 3x) + cámara en la esquina inferior izquierda.
 */

import React from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  DoorClosed,
  DoorOpen,
  Gift,
  Move,
  Music,
  Paintbrush,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GoldenCrumbIcon, StorefrontAwningIcon } from './BakeryIcons';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot, SimSpeed } from '../types/bakery';

interface BottomBarHUDProps {
  snapshot: BakerySnapshot;
  muted: boolean;
  musicMuted: boolean;
  dockCollapsed: boolean;
  editMode: boolean;
  onToggleDock: () => void;
  onToggleEditMode: () => void;
  onToggleOpen: () => void;
  onSetSpeed: (speed: SimSpeed) => void;
  onToggleMute: () => void;
  onToggleMusicMute: () => void;
  onRotateCamera: (radians: number) => void;
  onZoomCamera: (factor: number) => void;
  onResetCamera: () => void;
  onOpenMissions: () => void;
  onOpenStats: () => void;
  onOpenShop: () => void;
  onOpenDesign: () => void;
  onOpenStudio: () => void;
  onOpenRewards: () => void;
  onOpenPauseModal: () => void;
}

export const BottomBarHUD: React.FC<BottomBarHUDProps> = ({
  snapshot,
  muted,
  musicMuted,
  dockCollapsed,
  editMode,
  onToggleDock,
  onToggleEditMode,
  onToggleOpen,
  onSetSpeed,
  onToggleMute,
  onToggleMusicMute,
  onRotateCamera,
  onZoomCamera,
  onResetCamera,
  onOpenMissions,
  onOpenStats,
  onOpenShop,
  onOpenDesign,
  onOpenStudio,
  onOpenRewards,
  onOpenPauseModal,
}) => {
  const { lang, text } = useLanguage();
  const t = text.bottomBar;
  const c = text.common;
  const claimableTotal =
    snapshot.claimableMissionCount + snapshot.claimableAchievementCount;

  return (
    <div className="pointer-events-none fixed right-1.5 bottom-1.5 left-1.5 z-10 flex flex-wrap-reverse items-end justify-between gap-1">
      {/* Esquina inferior izquierda: Velocidad (Pausa, 1x, 2x, 3x) + controles rápidos de cámara */}
      <div className="pointer-events-auto flex items-center gap-1">
        <div
          className="flex items-center gap-0.5 rounded-lg border border-[#eca646]/50 bg-[#fffcf5]/90 p-[2px] text-[#3a1d10] shadow-sm"
          role="group"
          aria-label={t.speedAria}
        >
          {([0, 1, 2, 3] as SimSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSpeed(spd)}
              className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                snapshot.speed === spd
                  ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
                  : 'text-[#6c3d20] hover:bg-[#ffefd4] hover:text-[#3a1d10]'
              }`}
              title={spd === 0 ? t.pauseTitle : `${t.speedTitle} ${spd}x`}
            >
              {spd === 0 ? (
                <span className="flex items-center gap-0.5">
                  <Pause strokeWidth={2} className="h-3 w-3 shrink-0" />
                  <span>{t.pause}</span>
                </span>
              ) : spd === 1 ? (
                <span className="flex items-center gap-0.5">
                  <Play strokeWidth={2} className="h-3 w-3 shrink-0" />
                  <span>1x</span>
                </span>
              ) : (
                `${spd}x`
              )}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-0.5 rounded-lg border border-[#eca646]/50 bg-[#fffcf5]/92 p-[2px] text-[#6c3d20] shadow-sm md:flex">
          <button
            type="button"
            onClick={() => onRotateCamera(-Math.PI / 4)}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotLeft}
            aria-label={t.rotLeft}
          >
            <RotateCcw strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(Math.PI / 4)}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotRight}
            aria-label={t.rotRight}
          >
            <RotateCw strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(1.18)}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomIn}
            aria-label={t.zoomIn}
          >
            <ZoomIn strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(0.85)}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomOut}
            aria-label={t.zoomOut}
          >
            <ZoomOut strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.resetCam}
            aria-label={t.resetCam}
          >
            <Compass strokeWidth={2} className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Barra inferior delgada: Iconos compactos de acción + Gestionar panadería */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-[#eca646]/50 bg-[#fffcf5]/90 p-[2px] text-[#3a1d10] shadow-[0_3px_10px_rgba(62,28,12,0.14)]">
        <button
          type="button"
          onClick={onOpenMissions}
          className="relative flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#7c3aed] transition-colors hover:bg-[#f3e8ff]"
          title={t.missions}
          aria-label={t.missions}
        >
          <ClipboardList strokeWidth={2} className="h-3.5 w-3.5" />
          {claimableTotal > 0 && (
            <span className="font-mono-tabular absolute -top-1 -right-1 rounded-full bg-[#ee5a4f] px-1 text-[8px] leading-tight font-bold text-white shadow-2xs">
              {claimableTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenStats}
          className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#0d9488] transition-colors hover:bg-[#ccfbf1]/70"
          title={t.stats}
          aria-label={t.stats}
        >
          <BarChart3 strokeWidth={2} className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#d97706] transition-colors hover:bg-[#fef3c7]"
          title={t.shop}
          aria-label={t.shop}
        >
          <StorefrontAwningIcon strokeWidth={2} className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenDesign}
          className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#0f766e] transition-colors hover:bg-[#ccfbf1]/80"
          title={t.design}
          aria-label={t.design}
        >
          <Paintbrush strokeWidth={2} className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenStudio}
          className="relative flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#b45309] transition-colors hover:bg-[#fef3c7]"
          title={lang === 'en' ? 'Studio v1.1 (Skins, Weather, Secrets, Prestige, Ranking)' : 'Estudio v1.1 (Skins, Clima, Recetas Secretas, Prestigio, Ranking)'}
          aria-label={lang === 'en' ? 'Studio v1.1' : 'Estudio v1.1'}
        >
          <GoldenCrumbIcon strokeWidth={2} className="h-3.5 w-3.5" />
          {snapshot.earnableGoldenCrumbs > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#f59e0b] ring-1 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRewards}
          className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#e11d48] transition-colors hover:bg-[#ffe4e6]"
          title={t.rewards}
          aria-label={t.rewards}
        >
          <Gift strokeWidth={2} className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleEditMode}
          className={`flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
            editMode
              ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
              : 'text-[#0f766e] hover:bg-[#ccfbf1]/70'
          }`}
          title={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
          aria-label={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
        >
          <Move strokeWidth={2} className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">
            {editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleOpen}
          className={`flex cursor-pointer items-center justify-center rounded-md p-1.5 text-white shadow-2xs transition-colors ${
            snapshot.isOpen
              ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] hover:from-[#1ed08c] hover:to-[#058c65]'
              : 'bg-gradient-to-b from-[#ff6b60] to-[#dc3d36] hover:from-[#ff7e74] hover:to-[#e54b44]'
          }`}
          title={snapshot.isOpen ? t.openTitle : t.closedTitle}
          aria-label={snapshot.isOpen ? t.openTitle : t.closedTitle}
        >
          {snapshot.isOpen ? (
            <DoorOpen strokeWidth={2} className="h-3.5 w-3.5" />
          ) : (
            <DoorClosed strokeWidth={2} className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMusicMute}
          className={`relative flex cursor-pointer items-center justify-center rounded-md p-1.5 transition-colors ${
            musicMuted || muted
              ? 'bg-[#f3e8ff]/70 text-[#8b7a99] opacity-70 hover:bg-[#ffefd4] hover:text-[#6d28d9] hover:opacity-100'
              : 'text-[#6d28d9] hover:bg-[#f3e8ff]'
          }`}
          title={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-label={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-pressed={!musicMuted}
        >
          <Music strokeWidth={2} className="h-3.5 w-3.5" />
          {(musicMuted || muted) && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-0.5 w-3.5 -rotate-45 rounded-full bg-[#dc2626]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex cursor-pointer items-center justify-center rounded-md p-1.5 transition-colors ${
            muted
              ? 'bg-[#fee2e2]/70 text-[#b91c1c] hover:bg-[#fee2e2]'
              : 'text-[#7a4526] hover:bg-[#ffefd4] hover:text-[#3a1d10]'
          }`}
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? (
            <VolumeX strokeWidth={2} className="h-3.5 w-3.5" />
          ) : (
            <Volume2 strokeWidth={2} className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPauseModal}
          className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
          title={t.settings}
          aria-label={t.settings}
        >
          <Settings strokeWidth={2} className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px bg-[#e4b674]/50" />

        <button
          type="button"
          onClick={onToggleDock}
          className={`flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
            dockCollapsed
              ? 'bg-gradient-to-b from-[#6b3117] to-[#4b1f0d] text-[#fff8ec] shadow-xs hover:from-[#7c3a1d] hover:to-[#5b2610]'
              : 'bg-gradient-to-b from-[#ffe270] to-[#f7b128] text-[#451d08] shadow-2xs hover:from-[#ffea91] hover:to-[#fbbe3c]'
          }`}
          title={dockCollapsed ? t.openDockTitle : t.hideDockTitle}
        >
          {dockCollapsed ? (
            <ChevronUp strokeWidth={2} className="h-3 w-3 text-[#ffd24c]" />
          ) : (
            <ChevronDown strokeWidth={2} className="h-3 w-3 text-[#8c3d0c]" />
          )}
          <span>{t.manage}</span>
        </button>
      </div>
    </div>
  );
};

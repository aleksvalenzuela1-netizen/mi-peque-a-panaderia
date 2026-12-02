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
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Store,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot, SimSpeed } from '../types/bakery';

interface BottomBarHUDProps {
  snapshot: BakerySnapshot;
  muted: boolean;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  onToggleOpen: () => void;
  onSetSpeed: (speed: SimSpeed) => void;
  onToggleMute: () => void;
  onRotateCamera: (radians: number) => void;
  onZoomCamera: (factor: number) => void;
  onResetCamera: () => void;
  onOpenMissions: () => void;
  onOpenStats: () => void;
  onOpenShop: () => void;
  onOpenPauseModal: () => void;
}

export const BottomBarHUD: React.FC<BottomBarHUDProps> = ({
  snapshot,
  muted,
  dockCollapsed,
  onToggleDock,
  onToggleOpen,
  onSetSpeed,
  onToggleMute,
  onRotateCamera,
  onZoomCamera,
  onResetCamera,
  onOpenMissions,
  onOpenStats,
  onOpenShop,
  onOpenPauseModal,
}) => {
  const { text } = useLanguage();
  const t = text.bottomBar;
  const c = text.common;
  const claimableTotal =
    snapshot.claimableMissionCount + snapshot.claimableAchievementCount;

  return (
    <div className="pointer-events-none fixed right-3 bottom-2.5 left-3 z-10 flex flex-wrap-reverse items-end justify-between gap-2">
      {/* Esquina inferior izquierda: Velocidad (Pausa, 1x, 2x, 3x) + controles rápidos de cámara */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <div
          className="flex items-center gap-0.5 rounded-2xl border-2 border-[#eca646]/60 bg-[#fffcf5]/95 p-1 text-[#3a1d10] shadow-md"
          role="group"
          aria-label={t.speedAria}
        >
          {([0, 1, 2, 3] as SimSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSpeed(spd)}
              className={`cursor-pointer rounded-xl px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                snapshot.speed === spd
                  ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
                  : 'text-[#6c3d20] hover:bg-[#ffefd4] hover:text-[#3a1d10]'
              }`}
              title={spd === 0 ? t.pauseTitle : `${t.speedTitle} ${spd}x`}
            >
              {spd === 0 ? (
                <span className="flex items-center gap-1">
                  <Pause className="h-3 w-3" />
                  <span>{t.pause}</span>
                </span>
              ) : spd === 1 ? (
                <span className="flex items-center gap-0.5">
                  <Play className="h-2.5 w-2.5" />
                  <span>1x</span>
                </span>
              ) : (
                `${spd}x`
              )}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-0.5 rounded-2xl border-2 border-[#eca646]/55 bg-[#fffcf5]/95 p-1 text-[#6c3d20] shadow-md md:flex">
          <button
            type="button"
            onClick={() => onRotateCamera(-Math.PI / 4)}
            className="cursor-pointer rounded-xl p-1.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotLeft}
            aria-label={t.rotLeft}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(Math.PI / 4)}
            className="cursor-pointer rounded-xl p-1.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotRight}
            aria-label={t.rotRight}
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(1.18)}
            className="cursor-pointer rounded-xl p-1.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomIn}
            aria-label={t.zoomIn}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(0.85)}
            className="cursor-pointer rounded-xl p-1.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomOut}
            aria-label={t.zoomOut}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="cursor-pointer rounded-xl p-1.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.resetCam}
            aria-label={t.resetCam}
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Barra inferior delgada: Iconos compactos de acción + Gestionar panadería */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border-2 border-[#eca646]/65 bg-[#fffcf5]/95 p-1 text-[#3a1d10] shadow-[0_8px_22px_rgba(62,28,12,0.2)]">
        <button
          type="button"
          onClick={onOpenMissions}
          className="relative flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-[#7c3aed] transition-colors hover:bg-[#f3e8ff]"
          title={t.missions}
          aria-label={t.missions}
        >
          <ClipboardList className="h-4 w-4" />
          {claimableTotal > 0 && (
            <span className="font-mono-tabular absolute -top-1 -right-1 rounded-full bg-[#ee5a4f] px-1 text-[9px] leading-tight font-bold text-white shadow-2xs">
              {claimableTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenStats}
          className="flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-[#0d9488] transition-colors hover:bg-[#ccfbf1]/70"
          title={t.stats}
          aria-label={t.stats}
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          className="flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-[#d97706] transition-colors hover:bg-[#fef3c7]"
          title={t.shop}
          aria-label={t.shop}
        >
          <Store className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleOpen}
          className={`flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-white shadow-2xs transition-colors ${
            snapshot.isOpen
              ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] hover:from-[#1ed08c] hover:to-[#058c65]'
              : 'bg-gradient-to-b from-[#ff6b60] to-[#dc3d36] hover:from-[#ff7e74] hover:to-[#e54b44]'
          }`}
          title={snapshot.isOpen ? t.openTitle : t.closedTitle}
          aria-label={snapshot.isOpen ? t.openTitle : t.closedTitle}
        >
          {snapshot.isOpen ? (
            <DoorOpen className="h-4 w-4" />
          ) : (
            <DoorClosed className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenPauseModal}
          className="flex cursor-pointer items-center justify-center rounded-xl p-1.5 text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
          title={t.settings}
          aria-label={t.settings}
        >
          <Settings className="h-4 w-4" />
        </button>

        <div className="mx-0.5 h-5 w-px bg-[#e4b674]/50" />

        <button
          type="button"
          onClick={onToggleDock}
          className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
            dockCollapsed
              ? 'bg-gradient-to-b from-[#6b3117] to-[#4b1f0d] text-[#fff8ec] shadow-xs hover:from-[#7c3a1d] hover:to-[#5b2610]'
              : 'bg-gradient-to-b from-[#ffe270] to-[#f7b128] text-[#451d08] shadow-2xs hover:from-[#ffea91] hover:to-[#fbbe3c]'
          }`}
          title={dockCollapsed ? t.openDockTitle : t.hideDockTitle}
        >
          {dockCollapsed ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#ffd24c]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#8c3d0c]" />
          )}
          <span>{t.manage}</span>
        </button>
      </div>
    </div>
  );
};

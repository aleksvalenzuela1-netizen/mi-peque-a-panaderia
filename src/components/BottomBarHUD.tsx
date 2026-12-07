/**
 * @file BottomBarHUD.tsx
 * @description Barra inferior delgada con botones de acción compactos (Misiones, Estadísticas,
 * Tienda, Abierto/Cerrado, Sonido y Ajustes) junto al botón "Gestionar panadería",
 * y controles pequeños de velocidad (Pausa, 1x, 2x, 3x) + cámara en la esquina inferior izquierda.
 */

import React from 'react';
import {
  Archive,
  BarChart3,
  Camera,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  DoorClosed,
  DoorOpen,
  Eye,
  Medal,
  Move,
  Music,
  Paintbrush,
  Palette,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  ShoppingBag,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BakerySnapshot, SimSpeed } from '../types/bakery';

interface BottomBarHUDProps {
  snapshot: BakerySnapshot;
  hudScale?: number;
  muted: boolean;
  musicMuted: boolean;
  dockCollapsed: boolean;
  editMode: boolean;
  firstPersonMode?: boolean;
  onToggleDock: () => void;
  onToggleEditMode: () => void;
  onToggleFirstPerson?: () => void;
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
  onOpenStorage?: () => void;
  onOpenDesign: () => void;
  onOpenStudio: () => void;
  onOpenRewards: () => void;
  onOpenPauseModal: () => void;
  onToggleCleanView?: () => void;
}

export const BottomBarHUD: React.FC<BottomBarHUDProps> = ({
  snapshot,
  hudScale = 1,
  muted,
  musicMuted,
  dockCollapsed,
  editMode,
  firstPersonMode = false,
  onToggleDock,
  onToggleEditMode,
  onToggleFirstPerson,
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
  onOpenStorage,
  onOpenDesign,
  onOpenStudio,
  onOpenRewards,
  onOpenPauseModal,
  onToggleCleanView,
}) => {
  const { lang, text } = useLanguage();
  const t = text.bottomBar;
  const c = text.common;
  const claimableTotal =
    snapshot.claimableMissionCount + snapshot.claimableAchievementCount;
  const storedCount = Array.from(
    new Set([
      ...(snapshot.storedShopItems ?? []),
      ...(snapshot.storedMovableObjects ?? []),
    ]),
  ).filter((id) => !snapshot.placedObjects[id]).length;

  const scaleStyle: React.CSSProperties =
    hudScale !== 1
      ? {
          bottom: 'max(4px, var(--sab))',
          paddingLeft: 'max(4px, var(--sal))',
          paddingRight: 'max(4px, var(--sar))',
          transform: `scale(${hudScale})`,
          transformOrigin: 'bottom center',
          width: `${(100 / hudScale).toFixed(2)}%`,
          left: `${((1 - 1 / hudScale) * 50).toFixed(2)}%`,
          right: 'auto',
        }
      : {
          bottom: 'max(4px, var(--sab))',
          paddingLeft: 'max(4px, var(--sal))',
          paddingRight: 'max(4px, var(--sar))',
        };

  return (
    <div
      style={scaleStyle}
      className="pointer-events-none fixed right-0 left-0 z-10 flex flex-wrap-reverse items-end justify-between gap-1"
    >
      {/* Esquina inferior izquierda: Velocidad (Pausa, 1x, 2x, 3x) + controles rápidos de cámara */}
      <div className="pointer-events-auto flex items-center gap-1">
        <div
          className="flex items-center gap-[1px] rounded-md border border-[#eca646]/45 bg-[#fffcf5]/92 p-[1.5px] text-[#3a1d10] shadow-xs"
          role="group"
          aria-label={t.speedAria}
        >
          {([0, 1, 2, 3] as SimSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSpeed(spd)}
              className={`cursor-pointer rounded px-1 py-[2px] text-[9px] font-bold transition-colors whitespace-nowrap ${
                snapshot.speed === spd
                  ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
                  : 'text-[#6c3d20] hover:bg-[#ffefd4] hover:text-[#3a1d10]'
              }`}
              title={spd === 0 ? t.pauseTitle : `${t.speedTitle} ${spd}x`}
            >
              {spd === 0 ? (
                <span className="flex items-center gap-0.5">
                  <Pause strokeWidth={2} className="h-2.5 w-2.5 shrink-0" />
                  <span>{t.pause}</span>
                </span>
              ) : spd === 1 ? (
                <span className="flex items-center gap-0.5">
                  <Play strokeWidth={2} className="h-2.5 w-2.5 shrink-0" />
                  <span>1x</span>
                </span>
              ) : (
                `${spd}x`
              )}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-[1px] rounded-md border border-[#eca646]/45 bg-[#fffcf5]/92 p-[1.5px] text-[#6c3d20] shadow-xs md:flex">
          <button
            type="button"
            onClick={() => onRotateCamera(-Math.PI / 4)}
            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotLeft}
            aria-label={t.rotLeft}
          >
            <RotateCcw strokeWidth={2} className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(Math.PI / 4)}
            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.rotRight}
            aria-label={t.rotRight}
          >
            <RotateCw strokeWidth={2} className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(1.18)}
            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomIn}
            aria-label={t.zoomIn}
          >
            <ZoomIn strokeWidth={2} className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(0.85)}
            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.zoomOut}
            aria-label={t.zoomOut}
          >
            <ZoomOut strokeWidth={2} className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="cursor-pointer rounded p-0.5 transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
            title={t.resetCam}
            aria-label={t.resetCam}
          >
            <Compass strokeWidth={2} className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      {/* Barra inferior delgada (~25% más compacta): Iconos de acción + Gestionar panadería */}
      <div className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-[1px] overflow-x-auto rounded-md border border-[#eca646]/45 bg-[#fffcf5]/92 p-[1.5px] text-[#3a1d10] shadow-[0_2px_7px_rgba(62,28,12,0.12)]">
        <button
          type="button"
          onClick={onOpenMissions}
          className="relative flex cursor-pointer items-center justify-center rounded p-1 text-[#7c3aed] transition-colors hover:bg-[#f3e8ff]"
          title={t.missions}
          aria-label={t.missions}
        >
          <ClipboardList strokeWidth={2} className="h-3 w-3" />
          {claimableTotal > 0 && (
            <span className="font-mono-tabular absolute -top-0.5 -right-0.5 rounded-full bg-[#ee5a4f] px-[3px] text-[7.5px] leading-tight font-bold text-white shadow-2xs">
              {claimableTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenStats}
          className="flex cursor-pointer items-center justify-center rounded p-1 text-[#0d9488] transition-colors hover:bg-[#ccfbf1]/70"
          title={t.stats}
          aria-label={t.stats}
        >
          <BarChart3 strokeWidth={2} className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={onOpenShop}
          className="flex cursor-pointer items-center justify-center rounded p-1 text-[#d97706] transition-colors hover:bg-[#fef3c7]"
          title={t.shop}
          aria-label={t.shop}
        >
          <ShoppingBag strokeWidth={2} className="h-3 w-3" />
        </button>

        {onOpenStorage && (
          <button
            type="button"
            onClick={onOpenStorage}
            className={`relative flex cursor-pointer items-center gap-0.5 rounded px-1 py-[2px] text-[9px] font-bold transition-colors whitespace-nowrap ${
              storedCount > 0
                ? 'bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]'
                : 'text-[#059669] hover:bg-[#ecfdf5]'
            }`}
            title={
              lang === 'en'
                ? `Warehouse (${storedCount} stored items)`
                : `Almacén (${storedCount} objetos guardados)`
            }
            aria-label={lang === 'en' ? 'Warehouse' : 'Almacén'}
          >
            <Archive strokeWidth={2} className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">
              {lang === 'en' ? 'Warehouse' : 'Almacén'}
            </span>
            {storedCount > 0 && (
              <span className="font-mono-tabular rounded bg-[#059669] px-1 text-[8px] font-extrabold text-white">
                {storedCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenDesign}
          className="flex cursor-pointer items-center justify-center rounded p-1 text-[#0f766e] transition-colors hover:bg-[#ccfbf1]/80"
          title={t.design}
          aria-label={t.design}
        >
          <Paintbrush strokeWidth={2} className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={onOpenStudio}
          className="relative flex cursor-pointer items-center justify-center rounded p-1 text-[#b45309] transition-colors hover:bg-[#fef3c7]"
          title={lang === 'en' ? 'Studio v1.1 (Skins, Weather, Secrets, Prestige, Ranking)' : 'Estudio v1.1 (Skins, Clima, Recetas Secretas, Prestigio, Ranking)'}
          aria-label={lang === 'en' ? 'Studio v1.1' : 'Estudio v1.1'}
        >
          <Palette strokeWidth={2} className="h-3 w-3" />
          {snapshot.earnableGoldenCrumbs > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#f59e0b] ring-1 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRewards}
          className="flex cursor-pointer items-center justify-center rounded p-1 text-[#e11d48] transition-colors hover:bg-[#ffe4e6]"
          title={t.rewards}
          aria-label={t.rewards}
        >
          <Medal strokeWidth={2} className="h-3 w-3" />
        </button>

        <button
          type="button"
          onClick={onToggleEditMode}
          className={`flex cursor-pointer items-center gap-0.5 rounded px-1 py-[2px] text-[9px] font-bold transition-colors whitespace-nowrap ${
            editMode
              ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
              : 'text-[#0f766e] hover:bg-[#ccfbf1]/70'
          }`}
          title={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
          aria-label={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
        >
          <Move strokeWidth={2} className="h-3 w-3 shrink-0" />
          <span className="hidden sm:inline">
            {editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
          </span>
        </button>

        {onToggleFirstPerson && (() => {
          const isSpeed1x = snapshot.speed === 1;
          const canToggleFp = firstPersonMode || isSpeed1x;
          return (
            <button
              type="button"
              onClick={onToggleFirstPerson}
              disabled={!canToggleFp}
              className={`flex items-center gap-0.5 rounded px-1.5 py-[2px] text-[9px] font-extrabold transition-colors whitespace-nowrap ${
                firstPersonMode
                  ? 'cursor-pointer bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-2xs hover:from-[#fbbf24] hover:to-[#b45309]'
                  : isSpeed1x
                    ? 'cursor-pointer bg-[#fef3c7]/90 text-[#92400e] ring-1 ring-[#f59e0b]/45 hover:bg-[#fde68a]'
                    : 'cursor-not-allowed bg-[#f1f5f9]/70 text-[#94a3b8] opacity-55'
              }`}
              title={
                firstPersonMode
                  ? lang === 'en'
                    ? 'Exit First Person and return to isometric view'
                    : 'Salir de Primera Persona y volver a vista isométrica'
                  : isSpeed1x
                    ? lang === 'en'
                      ? 'Walk inside your bakery in First Person (1x speed)'
                      : 'Recorrer la panadería por dentro en Primera Persona (velocidad 1x)'
                    : lang === 'en'
                      ? 'First Person is only available at 1x speed'
                      : 'Primera Persona disponible solo en velocidad 1x'
              }
              aria-label={lang === 'en' ? 'First Person View' : 'Primera persona'}
              aria-pressed={firstPersonMode}
            >
              <Eye strokeWidth={2.2} className="h-3 w-3 shrink-0" />
              <span className="sm:hidden">
                {firstPersonMode
                  ? lang === 'en'
                    ? 'Exit 1P'
                    : 'Salir 1P'
                  : lang === 'en'
                    ? '1st P.'
                    : '1ª Pers.'}
              </span>
              <span className="hidden sm:inline">
                {firstPersonMode
                  ? lang === 'en'
                    ? 'Exit 1st Person'
                    : 'Salir 1ª Pers.'
                  : lang === 'en'
                    ? 'First Person'
                    : 'Primera persona'}
              </span>
            </button>
          );
        })()}

        <button
          type="button"
          onClick={onToggleOpen}
          className={`flex cursor-pointer items-center justify-center gap-1 rounded px-1.5 py-1 text-white shadow-2xs transition-colors whitespace-nowrap ${
            snapshot.isOpen
              ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] hover:from-[#1ed08c] hover:to-[#058c65]'
              : 'bg-gradient-to-b from-[#dc2626] to-[#991b1b] ring-1 ring-[#fca5a5]/80 hover:from-[#ef4444] hover:to-[#b91c1c]'
          }`}
          title={
            snapshot.isOpen
              ? t.openTitle
              : lang === 'en'
                ? 'Bakery closed · No new guests or delivery orders (click to open)'
                : 'Panadería cerrada · Sin nuevos clientes ni delivery (clic para abrir)'
          }
          aria-label={snapshot.isOpen ? t.openTitle : t.closedTitle}
        >
          {snapshot.isOpen ? (
            <DoorOpen strokeWidth={2} className="h-3 w-3 shrink-0" />
          ) : (
            <DoorClosed strokeWidth={2} className="h-3 w-3 shrink-0" />
          )}
          <span className="text-[8.5px] font-black uppercase tracking-tight">
            {snapshot.isOpen
              ? (lang === 'en' ? 'Open' : 'Abierta')
              : (lang === 'en' ? 'Closed' : 'Cerrada')}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMusicMute}
          className={`relative flex cursor-pointer items-center justify-center rounded p-1 transition-colors ${
            musicMuted || muted
              ? 'bg-[#f3e8ff]/70 text-[#8b7a99] opacity-70 hover:bg-[#ffefd4] hover:text-[#6d28d9] hover:opacity-100'
              : 'text-[#6d28d9] hover:bg-[#f3e8ff]'
          }`}
          title={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-label={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-pressed={!musicMuted}
        >
          <Music strokeWidth={2} className="h-3 w-3" />
          {(musicMuted || muted) && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-[1.5px] w-3 -rotate-45 rounded-full bg-[#dc2626]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex cursor-pointer items-center justify-center rounded p-1 transition-colors ${
            muted
              ? 'bg-[#fee2e2]/70 text-[#b91c1c] hover:bg-[#fee2e2]'
              : 'text-[#7a4526] hover:bg-[#ffefd4] hover:text-[#3a1d10]'
          }`}
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? (
            <VolumeX strokeWidth={2} className="h-3 w-3" />
          ) : (
            <Volume2 strokeWidth={2} className="h-3 w-3" />
          )}
        </button>

        {onToggleCleanView && (
          <button
            type="button"
            onClick={onToggleCleanView}
            className="flex cursor-pointer items-center justify-center rounded p-1 text-[#38bdf8] transition-colors hover:bg-[#e0f2fe]"
            title={lang === 'es' ? 'Vista Limpia (Ocultar HUD para capturas)' : 'Clean View (Hide HUD for screenshots)'}
            aria-label={lang === 'es' ? 'Vista Limpia' : 'Clean View'}
          >
            <Camera strokeWidth={2} className="h-3 w-3" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenPauseModal}
          className="flex cursor-pointer items-center justify-center rounded p-1 text-[#7a4526] transition-colors hover:bg-[#ffefd4] hover:text-[#3a1d10]"
          title={t.settings}
          aria-label={t.settings}
        >
          <Settings strokeWidth={2} className="h-3 w-3" />
        </button>

        <div className="mx-0.5 h-3 w-px bg-[#e4b674]/45" />

        <button
          type="button"
          onClick={onToggleDock}
          className={`flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-[2px] text-[9.5px] font-bold transition-colors whitespace-nowrap ${
            dockCollapsed
              ? 'bg-gradient-to-b from-[#6b3117] to-[#4b1f0d] text-[#fff8ec] shadow-2xs hover:from-[#7c3a1d] hover:to-[#5b2610]'
              : 'bg-gradient-to-b from-[#ffe270] to-[#f7b128] text-[#451d08] shadow-2xs hover:from-[#ffea91] hover:to-[#fbbe3c]'
          }`}
          title={dockCollapsed ? t.openDockTitle : t.hideDockTitle}
        >
          {dockCollapsed ? (
            <ChevronUp strokeWidth={2} className="h-2.5 w-2.5 text-[#ffd24c]" />
          ) : (
            <ChevronDown strokeWidth={2} className="h-2.5 w-2.5 text-[#8c3d0c]" />
          )}
          <span>{t.manage}</span>
        </button>
      </div>
    </div>
  );
};

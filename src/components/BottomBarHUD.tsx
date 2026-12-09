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
  Layers,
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
import { runWithTapGuard } from '../utils/tapGuard';

interface BottomBarHUDProps {
  snapshot: BakerySnapshot;
  hudScale?: number;
  muted: boolean;
  musicMuted: boolean;
  dockCollapsed: boolean;
  editMode: boolean;
  wallCutaway?: boolean;
  firstPersonMode?: boolean;
  onToggleDock: () => void;
  onToggleEditMode: () => void;
  onToggleWallCutaway?: () => void;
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
  onOpenWallsShop?: () => void;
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
  wallCutaway = true,
  firstPersonMode = false,
  onToggleDock,
  onToggleEditMode,
  onToggleWallCutaway,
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
  onOpenWallsShop,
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
          bottom: 'max(6px, var(--sab))',
          paddingLeft: `max(6px, calc(var(--sal) / ${hudScale}))`,
          paddingRight: `max(6px, calc(var(--sar) / ${hudScale}))`,
          transform: `scale(${hudScale})`,
          transformOrigin: 'bottom center',
          width: `${(100 / hudScale).toFixed(2)}%`,
          left: `${((1 - 1 / hudScale) * 50).toFixed(2)}%`,
          right: 'auto',
        }
      : {
          bottom: 'max(6px, var(--sab))',
          paddingLeft: 'max(6px, var(--sal))',
          paddingRight: 'max(6px, var(--sar))',
        };

  const stopBleed = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      style={scaleStyle}
      className="pointer-events-none fixed right-0 left-0 z-10 flex flex-wrap-reverse items-end justify-between gap-1.5"
    >
      {/* Esquina inferior izquierda: Velocidad (Pausa, 1x, 2x, 3x) + controles rápidos de cámara */}
      <div
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
        className="pointer-events-auto flex items-center gap-1"
      >
        <div
          className="flex items-center gap-[3px] rounded-lg border border-[#d9953e]/70 bg-[#fffcf5]/96 p-[3px] text-[#2e160b] shadow-[0_4px_12px_rgba(45,18,6,0.18)]"
          role="group"
          aria-label={t.speedAria}
        >
          {([0, 1, 2, 3] as SimSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSetSpeed(spd)}
              className={`flex min-h-[34px] cursor-pointer items-center justify-center rounded-md px-2 py-1 text-[10px] font-extrabold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:min-h-[26px] sm:px-2 sm:py-[2px] sm:text-[9.5px] ${
                snapshot.speed === spd
                  ? 'bg-gradient-to-b from-[#1fc4b0] to-[#0f766e] text-white shadow-2xs'
                  : 'text-[#522a13] hover:bg-[#ffefd4] hover:text-[#2e160b]'
              }`}
              title={spd === 0 ? t.pauseTitle : `${t.speedTitle} ${spd}x`}
            >
              {spd === 0 ? (
                <span className="flex items-center gap-0.5">
                  <Pause strokeWidth={2.2} className="h-3 w-3 shrink-0 sm:h-2.5 sm:w-2.5" />
                  <span>{t.pause}</span>
                </span>
              ) : spd === 1 ? (
                <span className="flex items-center gap-0.5">
                  <Play strokeWidth={2.2} className="h-3 w-3 shrink-0 sm:h-2.5 sm:w-2.5" />
                  <span>1x</span>
                </span>
              ) : (
                `${spd}x`
              )}
            </button>
          ))}
        </div>

        <div className="hidden items-center gap-[2px] rounded-md border border-[#eca646]/45 bg-[#fffcf5]/92 p-[2px] text-[#6c3d20] shadow-xs md:flex">
          <button
            type="button"
            onClick={() => onRotateCamera(-Math.PI / 4)}
            className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded transition-all hover:bg-[#ffefd4] hover:text-[#3a1d10] active:scale-95"
            title={t.rotLeft}
            aria-label={t.rotLeft}
          >
            <RotateCcw strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(Math.PI / 4)}
            className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded transition-all hover:bg-[#ffefd4] hover:text-[#3a1d10] active:scale-95"
            title={t.rotRight}
            aria-label={t.rotRight}
          >
            <RotateCw strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(1.18)}
            className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded transition-all hover:bg-[#ffefd4] hover:text-[#3a1d10] active:scale-95"
            title={t.zoomIn}
            aria-label={t.zoomIn}
          >
            <ZoomIn strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onZoomCamera(0.85)}
            className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded transition-all hover:bg-[#ffefd4] hover:text-[#3a1d10] active:scale-95"
            title={t.zoomOut}
            aria-label={t.zoomOut}
          >
            <ZoomOut strokeWidth={2} className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="flex min-h-[24px] min-w-[24px] cursor-pointer items-center justify-center rounded transition-all hover:bg-[#ffefd4] hover:text-[#3a1d10] active:scale-95"
            title={t.resetCam}
            aria-label={t.resetCam}
          >
            <Compass strokeWidth={2} className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Barra inferior limpia: Botones visibles de Tienda, Paredes, Almacén, Mover/Construir, Vista Interior y Gestión */}
      <div
        onPointerDown={stopBleed}
        onTouchStart={stopBleed}
        onWheel={stopBleed}
        className="bakery-scroll pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[#d9953e]/75 bg-[#fffcf5]/96 p-1 text-[#2e160b] shadow-[0_4px_12px_rgba(45,18,6,0.18)]"
      >
        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_missions', onOpenMissions, 260)}
          className="relative flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-md text-[#6d28d9] transition-all hover:bg-[#f3e8ff] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] sm:min-h-[28px] sm:min-w-[28px]"
          title={t.missions}
          aria-label={t.missions}
        >
          <ClipboardList strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          {claimableTotal > 0 && (
            <span className="font-mono-tabular absolute top-0 right-0 rounded-full bg-[#ee5a4f] px-[3px] text-[7.5px] leading-tight font-bold text-white shadow-2xs">
              {claimableTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_stats', onOpenStats, 260)}
          className="flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded text-[#0d9488] transition-all hover:bg-[#ccfbf1]/70 active:scale-95 sm:min-h-[26px] sm:min-w-[26px]"
          title={t.stats}
          aria-label={t.stats}
        >
          <BarChart3 strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
        </button>

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_shop', onOpenShop, 260)}
          className="flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-[#d97706]/55 bg-[#fef3c7] px-2 text-[10px] font-extrabold text-[#92400e] shadow-2xs transition-all hover:bg-[#fde68a] active:scale-95 whitespace-nowrap sm:min-h-[28px] sm:text-[9.5px]"
          title={t.shop}
          aria-label={t.shop}
        >
          <ShoppingBag strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0 text-[#d97706] sm:h-3 sm:w-3" />
          <span>{lang === 'en' ? 'Shop' : 'Tienda'}</span>
        </button>

        {onOpenWallsShop && (
          <button
            type="button"
            onClick={() => runWithTapGuard('bottom_walls_shop', onOpenWallsShop, 260)}
            className="flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-[#b45309]/55 bg-[#ffedd5] px-2 text-[10px] font-extrabold text-[#7c2d12] shadow-2xs transition-all hover:bg-[#fed7aa] active:scale-95 whitespace-nowrap sm:min-h-[28px] sm:text-[9.5px]"
            title={
              lang === 'en'
                ? 'Buy, build or replace bakery walls'
                : 'Comprar, colocar o reemplazar paredes de la panadería'
            }
            aria-label={lang === 'en' ? 'Walls' : 'Paredes'}
          >
            <Layers strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0 text-[#c2410c] sm:h-3 sm:w-3" />
            <span>{lang === 'en' ? 'Walls' : 'Paredes'}</span>
          </button>
        )}

        {onOpenStorage && (
          <button
            type="button"
            onClick={() => runWithTapGuard('bottom_storage', onOpenStorage, 260)}
            className={`relative flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition-all active:scale-95 whitespace-nowrap sm:min-h-[28px] sm:text-[9.5px] ${
              storedCount > 0
                ? 'border-[#059669]/55 bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]'
                : 'border-[#10b981]/45 bg-[#f0fdf4] text-[#059669] hover:bg-[#dcfce7]'
            }`}
            title={
              lang === 'en'
                ? `Warehouse (${storedCount} stored items)`
                : `Almacén (${storedCount} objetos guardados)`
            }
            aria-label={lang === 'en' ? 'Warehouse' : 'Almacén'}
          >
            <Archive strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
            <span>
              {lang === 'en' ? 'Warehouse' : 'Almacén'}
            </span>
            {storedCount > 0 && (
              <span className="font-mono-tabular rounded bg-[#059669] px-1 text-[8.5px] font-extrabold text-white">
                {storedCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_edit_mode', onToggleEditMode, 260)}
          className={`flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition-all active:scale-95 whitespace-nowrap sm:min-h-[28px] sm:text-[9.5px] ${
            editMode
              ? 'border-[#0f766e] bg-gradient-to-b from-[#1fc4b0] to-[#0d9488] text-white shadow-2xs'
              : 'border-[#0d9488]/50 bg-[#ccfbf1]/85 text-[#0f766e] hover:bg-[#99f6e4]/80'
          }`}
          title={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
          aria-label={editMode ? text.placement.editModeActiveBtn : text.placement.editModeBtn}
        >
          <Move strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
          <span>
            {editMode
              ? text.placement.editModeActiveBtn
              : lang === 'en'
                ? 'Move / Build'
                : 'Mover / Construir'}
          </span>
        </button>

        {onToggleWallCutaway && (
          <button
            type="button"
            onClick={() => runWithTapGuard('bottom_cutaway', onToggleWallCutaway, 220)}
            className={`flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-[10px] font-extrabold transition-all active:scale-95 whitespace-nowrap sm:min-h-[28px] sm:text-[9.5px] ${
              wallCutaway
                ? 'border-[#0284c7]/55 bg-[#e0f2fe] text-[#0369a1] hover:bg-[#bae6fd]'
                : 'border-[#94a3b8]/55 bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]'
            }`}
            title={
              wallCutaway
                ? lang === 'en'
                  ? 'Wall Cutaway ON (Interior & counter clearly visible — click to show full front wall)'
                  : 'Corte de Pared ACTIVO (Interior y mostrador despejados — clic para ver fachada completa)'
                : lang === 'en'
                  ? 'Full Facade ON (Click to lower front wall and see interior clearly)'
                  : 'Fachada Completa (Clic para activar Corte de Pared y ver el interior)'
            }
            aria-pressed={wallCutaway}
          >
            <Eye strokeWidth={2} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
            <span>
              {wallCutaway
                ? lang === 'en'
                  ? 'Interior View'
                  : 'Vista Interior'
                : lang === 'en'
                  ? 'Full Wall'
                  : 'Muro Completo'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_design', onOpenDesign, 260)}
          className="flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded text-[#0f766e] transition-all hover:bg-[#ccfbf1]/80 active:scale-95 sm:min-h-[26px] sm:min-w-[26px]"
          title={t.design}
          aria-label={t.design}
        >
          <Paintbrush strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
        </button>

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_studio', onOpenStudio, 260)}
          className="relative flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded text-[#b45309] transition-all hover:bg-[#fef3c7] active:scale-95 sm:min-h-[26px] sm:min-w-[26px]"
          title={lang === 'en' ? 'Studio v1.1 (Skins, Weather, Secrets, Prestige, Ranking)' : 'Estudio v1.1 (Skins, Clima, Recetas Secretas, Prestigio, Ranking)'}
          aria-label={lang === 'en' ? 'Studio v1.1' : 'Estudio v1.1'}
        >
          <Palette strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          {snapshot.earnableGoldenCrumbs > 0 && (
            <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-[#f59e0b] ring-1 ring-white" />
          )}
        </button>

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_rewards', onOpenRewards, 260)}
          className="flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded text-[#e11d48] transition-all hover:bg-[#ffe4e6] active:scale-95 sm:min-h-[26px] sm:min-w-[26px]"
          title={t.rewards}
          aria-label={t.rewards}
        >
          <Medal strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
        </button>

        {onToggleFirstPerson && (() => {
          const isSpeed1x = snapshot.speed === 1;
          const canToggleFp = firstPersonMode || isSpeed1x;
          return (
            <button
              type="button"
              onClick={() => runWithTapGuard('bottom_fp', onToggleFirstPerson, 260)}
              disabled={!canToggleFp}
              className={`flex min-h-[34px] shrink-0 items-center justify-center gap-1 rounded-md px-2 text-[10px] font-extrabold transition-all focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:min-h-[28px] sm:px-2 sm:text-[9.5px] ${
                firstPersonMode
                  ? 'cursor-pointer bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-white shadow-2xs hover:from-[#fbbf24] hover:to-[#b45309] active:scale-95'
                  : isSpeed1x
                    ? 'cursor-pointer border border-[#f59e0b]/60 bg-[#fef3c7] text-[#78350f] hover:bg-[#fde68a] active:scale-95'
                    : 'cursor-not-allowed border border-[#cbd5e1] bg-[#e2e8f0]/85 text-[#475569] opacity-80'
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
              <Eye strokeWidth={2.2} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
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
          onClick={() => runWithTapGuard('bottom_toggle_open', onToggleOpen, 300)}
          className={`flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2 text-white shadow-2xs transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:min-h-[28px] sm:px-2 ${
            snapshot.isOpen
              ? 'bg-gradient-to-b from-[#16be7e] to-[#047857] hover:from-[#1ed08c] hover:to-[#058c65]'
              : 'bg-gradient-to-b from-[#dc2626] to-[#991b1b] ring-1 ring-[#fca5a5]/85 hover:from-[#ef4444] hover:to-[#b91c1c]'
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
            <DoorOpen strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
          ) : (
            <DoorClosed strokeWidth={2.1} className="h-3.5 w-3.5 shrink-0 sm:h-3 sm:w-3" />
          )}
          <span className="text-[9.5px] font-black uppercase tracking-tight sm:text-[9px]">
            {snapshot.isOpen
              ? (lang === 'en' ? 'Open' : 'Abierta')
              : (lang === 'en' ? 'Closed' : 'Cerrada')}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMusicMute}
          className={`relative flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-md transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] sm:min-h-[28px] sm:min-w-[28px] ${
            musicMuted || muted
              ? 'bg-[#ede9fe] text-[#5b4b6e] hover:bg-[#ffefd4] hover:text-[#6d28d9]'
              : 'text-[#6d28d9] hover:bg-[#f3e8ff]'
          }`}
          title={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-label={musicMuted ? c.musicUnmuteAria : c.musicMuteAria}
          aria-pressed={!musicMuted}
        >
          <Music strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          {(musicMuted || muted) && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-[1.5px] w-3.5 -rotate-45 rounded-full bg-[#dc2626] sm:w-3"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-md transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] sm:min-h-[28px] sm:min-w-[28px] ${
            muted
              ? 'bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
              : 'text-[#5c2c10] hover:bg-[#ffefd4] hover:text-[#2e160b]'
          }`}
          title={muted ? c.unmuteAria : c.muteAria}
          aria-label={muted ? c.unmuteAria : c.muteAria}
        >
          {muted ? (
            <VolumeX strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          ) : (
            <Volume2 strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          )}
        </button>

        {onToggleCleanView && (
          <button
            type="button"
            onClick={onToggleCleanView}
            className="flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-md text-[#0284c7] transition-all hover:bg-[#e0f2fe] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] sm:min-h-[28px] sm:min-w-[28px]"
            title={lang === 'es' ? 'Vista Limpia (Ocultar HUD para capturas)' : 'Clean View (Hide HUD for screenshots)'}
            aria-label={lang === 'es' ? 'Vista Limpia' : 'Clean View'}
          >
            <Camera strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
          </button>
        )}

        <button
          type="button"
          onClick={() => runWithTapGuard('bottom_pause_modal', onOpenPauseModal, 280)}
          className="flex min-h-[34px] min-w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-md text-[#5c2c10] transition-all hover:bg-[#ffefd4] hover:text-[#2e160b] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] sm:min-h-[28px] sm:min-w-[28px]"
          title={t.settings}
          aria-label={t.settings}
        >
          <Settings strokeWidth={2} className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
        </button>

        <div className="mx-0.5 h-4 w-px bg-[#d9953e]/55" />

        <button
          type="button"
          onClick={onToggleDock}
          className={`flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md px-2.5 text-[10.5px] font-extrabold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#0d9488] whitespace-nowrap sm:min-h-[28px] sm:px-2.5 sm:text-[10px] ${
            dockCollapsed
              ? 'bg-gradient-to-b from-[#6b3117] to-[#4b1f0d] text-[#fff8ec] shadow-2xs hover:from-[#7c3a1d] hover:to-[#5b2610]'
              : 'border border-[#d97706]/50 bg-gradient-to-b from-[#ffe270] to-[#f7b128] text-[#3a1605] shadow-2xs hover:from-[#ffea91] hover:to-[#fbbe3c]'
          }`}
          title={dockCollapsed ? t.openDockTitle : t.hideDockTitle}
        >
          {dockCollapsed ? (
            <ChevronUp strokeWidth={2.2} className="h-3.5 w-3.5 text-[#ffd24c] sm:h-3 sm:w-3" />
          ) : (
            <ChevronDown strokeWidth={2.2} className="h-3.5 w-3.5 text-[#7c2d12] sm:h-3 sm:w-3" />
          )}
          <span>{t.manage}</span>
        </button>
      </div>
    </div>
  );
};

/**
 * @file PerformanceSettingsPanel.tsx
 * @description Panel reutilizable y compacto de ajustes de rendimiento gráfico
 * para móviles de bajos recursos. Sincronizado entre la portada y el menú de pausa.
 */

import React from 'react';
import { Contrast, Cpu, Gauge, Monitor, WandSparkles } from 'lucide-react';
import {
  FpsLimit,
  GRAPHICS_QUALITY_PRESETS,
  GraphicsQuality,
  GraphicsSettings,
  ResolutionScale,
} from '../types/bakery';
import { useLanguage } from '../i18n/LanguageContext';

interface PerformanceSettingsPanelProps {
  settings: GraphicsSettings;
  onChange: (next: GraphicsSettings) => void;
}

const QUALITY_OPTIONS: GraphicsQuality[] = ['low', 'medium', 'high'];
const RESOLUTION_OPTIONS: ResolutionScale[] = [0.5, 0.75, 1.0];
const FPS_OPTIONS: FpsLimit[] = [30, 60];

export const PerformanceSettingsPanel: React.FC<PerformanceSettingsPanelProps> = ({
  settings,
  onChange,
}) => {
  const { text } = useLanguage();
  const perf = text.performance;

  const handleSelectQuality = (quality: GraphicsQuality) => {
    onChange({ ...GRAPHICS_QUALITY_PRESETS[quality] });
  };

  const handleSelectResolution = (resolutionScale: ResolutionScale) => {
    onChange({ ...settings, resolutionScale });
  };

  const handleToggleShadows = () => {
    onChange({ ...settings, shadowsEnabled: !settings.shadowsEnabled });
  };

  const handleToggleParticles = () => {
    onChange({ ...settings, particlesEnabled: !settings.particlesEnabled });
  };

  const handleSelectFps = (fpsLimit: FpsLimit) => {
    onChange({ ...settings, fpsLimit });
  };

  return (
    <div className="space-y-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-2.5 text-[#361c10]">
      <div className="flex items-center justify-between gap-2 border-b border-[#e5c290] pb-1.5">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0f766e]">
          <Cpu className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
          <span className="truncate">{perf.sectionTitle}</span>
        </span>
        <span className="shrink-0 rounded-md border border-[#14b8a6]/35 bg-[#e6fcf8] px-1.5 py-0.5 text-[10px] font-bold text-[#0f766e]">
          {settings.fpsLimit} FPS · {Math.round(settings.resolutionScale * 100)}%
        </span>
      </div>

      {/* Calidad gráfica general (Baja / Media / Alta) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-[#361c10]">{perf.qualityLabel}</span>
          <span className="truncate text-[10px] font-medium text-[#7a4b2a]">{perf.presetHint}</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {QUALITY_OPTIONS.map((q) => {
            const active = settings.quality === q;
            const label =
              q === 'low' ? perf.qualityLow : q === 'medium' ? perf.qualityMedium : perf.qualityHigh;
            return (
              <button
                key={q}
                type="button"
                onClick={() => handleSelectQuality(q)}
                className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? 'border-[#0d9488] bg-[#0d9488] text-white shadow-xs'
                    : 'border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Escala de resolución interna */}
      <div className="space-y-1 border-t border-[#e5c290] pt-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#361c10]">
          <Monitor className="h-3 w-3 shrink-0 text-[#d97706]" />
          <span>{perf.resolutionLabel}</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {RESOLUTION_OPTIONS.map((scale) => {
            const active = settings.resolutionScale === scale;
            return (
              <button
                key={scale}
                type="button"
                onClick={() => handleSelectResolution(scale)}
                className={`font-mono-tabular cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? 'border-[#d97706] bg-[#f59e0b] text-white shadow-xs'
                    : 'border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2]'
                }`}
              >
                {Math.round(scale * 100)}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Sombras y Partículas / Efectos extra */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-[#e5c290] pt-1.5">
        <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#e7cba1] bg-[#fffdf8] px-2 py-1">
          <span className="flex min-w-0 items-center gap-1 text-[11px] font-bold text-[#361c10]">
            <Contrast className="h-3 w-3 shrink-0 text-[#ea580c]" />
            <span className="truncate">{perf.shadowsLabel}</span>
          </span>
          <button
            type="button"
            onClick={handleToggleShadows}
            className={`shrink-0 cursor-pointer rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
              settings.shadowsEnabled
                ? 'border-[#16be7e]/50 bg-[#ecfdf5] text-[#047857]'
                : 'border-[#dfb580] bg-[#f5ede0] text-[#7a4b2a]'
            }`}
          >
            {settings.shadowsEnabled ? perf.on : perf.off}
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#e7cba1] bg-[#fffdf8] px-2 py-1">
          <span className="flex min-w-0 items-center gap-1 text-[11px] font-bold text-[#361c10]">
            <WandSparkles className="h-3 w-3 shrink-0 text-[#7c3aed]" />
            <span className="truncate">{perf.particlesLabel}</span>
          </span>
          <button
            type="button"
            onClick={handleToggleParticles}
            className={`shrink-0 cursor-pointer rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
              settings.particlesEnabled
                ? 'border-[#16be7e]/50 bg-[#ecfdf5] text-[#047857]'
                : 'border-[#dfb580] bg-[#f5ede0] text-[#7a4b2a]'
            }`}
          >
            {settings.particlesEnabled ? perf.on : perf.off}
          </button>
        </div>
      </div>

      {/* Límite de FPS (30 / 60 FPS) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#e5c290] pt-1.5">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#361c10]">
          <Gauge className="h-3 w-3 shrink-0 text-[#0d9488]" />
          <span>{perf.fpsLabel}</span>
        </span>
        <div className="flex items-center gap-1">
          {FPS_OPTIONS.map((fps) => {
            const active = settings.fpsLimit === fps;
            return (
              <button
                key={fps}
                type="button"
                onClick={() => handleSelectFps(fps)}
                className={`font-mono-tabular cursor-pointer rounded-lg border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  active
                    ? 'border-[#0d9488] bg-[#0d9488] text-white shadow-xs'
                    : 'border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2]'
                }`}
              >
                {fps} FPS
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-[10px] leading-tight text-[#7a4b2a]">{perf.lowEndTip}</p>
    </div>
  );
};

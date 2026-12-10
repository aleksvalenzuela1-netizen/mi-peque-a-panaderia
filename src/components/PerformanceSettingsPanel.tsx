/**
 * @file PerformanceSettingsPanel.tsx
 * @description Selector de Calidad Gráfica (Ultra Next-Gen vs. Equilibrado)
 * con ajustes avanzados opcionales y persistencia inmediata en localStorage.
 */

import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Contrast,
  Cpu,
  Gauge,
  Monitor,
  Sparkles,
  WandSparkles,
  Zap,
} from 'lucide-react';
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

const RESOLUTION_OPTIONS: ResolutionScale[] = [0.5, 0.75, 1.0];
const FPS_OPTIONS: FpsLimit[] = [30, 60];

export const PerformanceSettingsPanel: React.FC<PerformanceSettingsPanelProps> = ({
  settings,
  onChange,
}) => {
  const { lang, text } = useLanguage();
  const isEn = lang === 'en';
  const perf = text.performance;
  const [advancedOpen, setAdvancedOpen] = useState(false);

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

  const isUltra = settings.quality === 'high';
  const isBalanced = settings.quality === 'medium';

  return (
    <div className="space-y-2.5 rounded-xl border border-[#e3be8a] bg-[#fffaf1] p-3 text-[#361c10]">
      <div className="flex items-center justify-between gap-2 border-b border-[#e5c290] pb-2">
        <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[#0f766e]">
          <Cpu className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
          <span className="truncate">
            {isEn ? 'Graphics Quality' : 'Calidad Gráfica 3D'}
          </span>
        </span>
        <span className="shrink-0 rounded-md border border-[#14b8a6]/35 bg-[#e6fcf8] px-2 py-0.5 text-[10px] font-bold text-[#0f766e]">
          {isUltra
            ? 'Ultra Next-Gen'
            : isBalanced
              ? isEn
                ? 'Balanced'
                : 'Equilibrado'
              : isEn
                ? 'Eco'
                : 'Ahorro'}{' '}
          · {settings.fpsLimit} FPS
        </span>
      </div>

      {/* Selector principal: Ultra Next-Gen vs. Equilibrado */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleSelectQuality('high')}
          className={`group relative flex cursor-pointer flex-col items-start gap-1 rounded-xl border-2 p-2.5 text-left transition-all ${
            isUltra
              ? 'border-[#d97706] bg-gradient-to-br from-[#fffbeb] via-[#fef3c7] to-[#fde68a]/70 shadow-sm'
              : 'border-[#e4c392] bg-[#fffdf8] hover:border-[#d97706]/60 hover:bg-[#fff8ea]'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[12px] font-black text-[#451a03]">
              <Sparkles className={`h-3.5 w-3.5 shrink-0 ${isUltra ? 'text-[#d97706]' : 'text-[#9a6337]'}`} />
              <span>Ultra Next-Gen</span>
            </span>
            {isUltra ? (
              <span className="flex items-center gap-0.5 rounded-md bg-[#b45309] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                <Check className="h-2.5 w-2.5" />
                {isEn ? 'Active' : 'Activo'}
              </span>
            ) : (
              <span className="rounded-md border border-[#d97706]/35 bg-[#fef3c7] px-1.5 py-0.5 text-[9px] font-bold text-[#92400e]">
                {isEn ? 'Default' : 'Por defecto'}
              </span>
            )}
          </div>
          <p className="text-[10.5px] leading-snug font-medium text-[#6e4120]">
            {isEn
              ? 'Soft shadows, full PBR materials, reflections, post-processing and volumetric particles.'
              : 'Sombras suaves, PBR completo, reflejos, post-procesado y partículas volumétricas.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleSelectQuality('medium')}
          className={`group relative flex cursor-pointer flex-col items-start gap-1 rounded-xl border-2 p-2.5 text-left transition-all ${
            isBalanced
              ? 'border-[#0d9488] bg-gradient-to-br from-[#f0fdfa] via-[#ccfbf1]/70 to-[#99f6e4]/45 shadow-sm'
              : 'border-[#e4c392] bg-[#fffdf8] hover:border-[#0d9488]/60 hover:bg-[#f5fdfb]'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[12px] font-black text-[#134e4a]">
              <Zap className={`h-3.5 w-3.5 shrink-0 ${isBalanced ? 'text-[#0d9488]' : 'text-[#5b7f7b]'}`} />
              <span>{isEn ? 'Balanced' : 'Equilibrado'}</span>
            </span>
            {isBalanced ? (
              <span className="flex items-center gap-0.5 rounded-md bg-[#0f766e] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                <Check className="h-2.5 w-2.5" />
                {isEn ? 'Active' : 'Activo'}
              </span>
            ) : (
              <span className="rounded-md border border-[#14b8a6]/35 bg-[#e6fcf8] px-1.5 py-0.5 text-[9px] font-bold text-[#0f766e]">
                60 FPS
              </span>
            )}
          </div>
          <p className="text-[10.5px] leading-snug font-medium text-[#365f5a]">
            {isEn
              ? 'Stable 60 FPS on mid-range phones while preserving warm artisan lighting and crisp textures.'
              : '60 FPS estables en celulares de gama media conservando la iluminación cálida artesanal.'}
          </p>
        </button>
      </div>

      {/* Desplegable de ajustes finos avanzados */}
      <div className="border-t border-[#e5c290] pt-2">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#e7cba1] bg-[#fffdf8] px-2.5 py-1.5 text-[11px] font-bold text-[#6e4120] transition-colors hover:bg-[#ffeed2]/60"
        >
          <span>
            {isEn ? 'Advanced fine-tuning' : 'Ajustes avanzados (resolución, sombras, FPS)'}
          </span>
          {advancedOpen ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          )}
        </button>

        {advancedOpen && (
          <div className="mt-2 space-y-2 rounded-lg border border-[#e7cba1] bg-[#fffdf8] p-2">
            {/* Modo Ahorro / Baja opcional */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#361c10]">
                {isEn ? 'Battery Saver Mode' : 'Modo Ahorro (Gama baja)'}
              </span>
              <button
                type="button"
                onClick={() => handleSelectQuality(settings.quality === 'low' ? 'medium' : 'low')}
                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  settings.quality === 'low'
                    ? 'border-[#0d9488] bg-[#0d9488] text-white'
                    : 'border-[#dfb580] bg-[#fffaf1] text-[#6e4120] hover:bg-[#ffeed2]'
                }`}
              >
                {settings.quality === 'low'
                  ? isEn
                    ? 'Enabled (30 FPS)'
                    : 'Activado (30 FPS)'
                  : isEn
                    ? 'Enable'
                    : 'Activar'}
              </button>
            </div>

            {/* Escala de resolución interna */}
            <div className="space-y-1 border-t border-[#efe0c8] pt-1.5">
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

            {/* Sombras y Partículas */}
            <div className="grid grid-cols-2 gap-1.5 border-t border-[#efe0c8] pt-1.5">
              <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#e7cba1] bg-[#fffaf1] px-2 py-1">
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

              <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#e7cba1] bg-[#fffaf1] px-2 py-1">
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
            <div className="flex items-center justify-between gap-2 border-t border-[#efe0c8] pt-1.5">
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
          </div>
        )}
      </div>

      <p className="text-[10px] leading-tight text-[#7a4b2a]">
        {isEn
          ? 'Your graphics preference is saved automatically on this device.'
          : 'Tu preferencia gráfica se guarda automáticamente en este dispositivo.'}
      </p>
    </div>
  );
};

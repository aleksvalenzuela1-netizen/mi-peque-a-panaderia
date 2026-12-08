/**
 * @file HudBackupSettingsBlock.tsx
 * @description Controles compactos y coherentes para:
 * 1) Escala del HUD (de chico 70% a grande 120%, con botón Restablecer).
 * 2) Sincronización multi-dispositivo y Exportar / Importar Código de Respaldo portable.
 * Compartido entre Ajustes en Portada y Ajustes en Pausa para mantener comportamiento idéntico.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Eye,
  RefreshCw,
  Scaling,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { AccessibilitySettings, FloatingLabelScale } from '../types/bakery';
import { useLanguage } from '../i18n/LanguageContext';
import {
  cloudSyncService,
  type CloudSyncStatusSnapshot,
} from '../services/cloudSyncService';
import {
  HUD_SCALE_MAX,
  HUD_SCALE_MIN,
  HUD_SCALE_STEP,
  saveService,
} from '../services/saveService';
import { platformBridge } from '../services/platformBridge';

export interface HudBackupSettingsBlockProps {
  hudScale: number;
  isCustomHudScale: boolean;
  onHudScaleChange: (scale: number) => void;
  onResetHudScale: () => void;
  onExportBackupCode: () => string | null;
  onImportBackupCode: (code: string) => {
    ok: boolean;
    level?: number;
    errorCode?: 'empty' | 'invalid_format' | 'corrupted' | 'invalid_save';
  };
  onManualCloudSync?: () => Promise<boolean>;
  accessibilitySettings?: AccessibilitySettings;
  onAccessibilitySettingsChange?: (next: AccessibilitySettings) => void;
  compact?: boolean;
}

export const HudBackupSettingsBlock: React.FC<HudBackupSettingsBlockProps> = ({
  hudScale,
  isCustomHudScale,
  onHudScaleChange,
  onResetHudScale,
  onExportBackupCode,
  onImportBackupCode,
  onManualCloudSync,
  accessibilitySettings,
  onAccessibilitySettingsChange,
  compact = false,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [exportedCode, setExportedCode] = useState<string>('');
  const [exportCopied, setExportCopied] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [showImportBox, setShowImportBox] = useState(false);
  const [manualSyncing, setManualSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatusSnapshot>(() =>
    cloudSyncService.getStatus(),
  );

  useEffect(() => {
    return cloudSyncService.subscribeStatus(setCloudStatus);
  }, []);

  const isCrazyGames = cloudSyncService.isExternalLoginDisabled();
  const platformSummary = platformBridge.getPlatformSummary();
  const firebaseSignedIn = !isCrazyGames && cloudStatus.isSignedInCloud;
  const cloudAvailable = saveService.isCloudSyncAvailable();
  const defaultScalePct = Math.round(saveService.getDefaultHudScale() * 100);
  const currentScalePct = Math.round(hudScale * 100);

  const handleManualSyncClick = async () => {
    if (!onManualCloudSync || manualSyncing) return;
    if (!cloudSyncService.isOnline()) {
      setStatusMessage({
        kind: 'error',
        text: isEn
          ? 'Internet connection required to sync your cloud progress.'
          : 'Se requiere conexión a internet para sincronizar tu progreso en la nube.',
      });
      return;
    }
    setManualSyncing(true);
    setStatusMessage(null);
    try {
      const ok = await onManualCloudSync();
      setStatusMessage(
        ok
          ? {
              kind: 'ok',
              text: isEn
                ? 'Cloud progress synced across devices.'
                : 'Progreso sincronizado en la nube correctamente.',
            }
          : {
              kind: 'error',
              text: isEn
                ? 'Could not sync right now. Check your internet connection.'
                : 'No se pudo sincronizar ahora. Verifica tu conexión a internet.',
            },
      );
    } finally {
      setManualSyncing(false);
    }
  };

  const handleExport = () => {
    const code = onExportBackupCode();
    if (!code) {
      setStatusMessage({
        kind: 'error',
        text: isEn
          ? 'No active progress to export yet.'
          : 'Aún no hay progreso activo para exportar.',
      });
      return;
    }
    setExportedCode(code);
    setShowImportBox(false);
    setStatusMessage({
      kind: 'ok',
      text: isEn
        ? 'Backup code generated. Copy and paste it on your other device.'
        : 'Código de respaldo generado. Cópialo y pégalo en tu otro dispositivo.',
    });
  };

  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleCopyExported = async () => {
    if (!exportedCode) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(exportedCode);
      }
      setExportCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setExportCopied(false);
      }, 1800);
    } catch {
      setExportCopied(false);
    }
  };

  const handleImportSubmit = () => {
    const res = onImportBackupCode(importInput);
    if (!res.ok) {
      const msg =
        res.errorCode === 'empty'
          ? isEn
            ? 'Paste a backup code first.'
            : 'Pega primero un código de respaldo.'
          : res.errorCode === 'corrupted'
            ? isEn
              ? 'The code is incomplete or altered. Copy it again cleanly.'
              : 'El código está incompleto o alterado. Cópialo completo de nuevo.'
            : isEn
              ? 'Invalid backup code format (must start with MIGAMIA1:).'
              : 'Formato inválido (debe empezar con MIGAMIA1:).';
      setStatusMessage({ kind: 'error', text: msg });
      return;
    }

    setImportInput('');
    setShowImportBox(false);
    setExportedCode('');
    setStatusMessage({
      kind: 'ok',
      text: isEn
        ? `Backup restored cleanly (Level ${res.level ?? 1}).`
        : `Respaldo restaurado con éxito (Nivel ${res.level ?? 1}).`,
    });
  };

  return (
    <div
      className={`space-y-2 rounded-xl border border-[#e3be8a] bg-[#fffaf1] text-[#361c10] ${
        compact ? 'p-2' : 'p-2.5'
      }`}
    >
      {/* 1) Control de Escala del HUD */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="flex items-center gap-1.5 font-bold text-[#361c10]">
            <Scaling className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
            <span>{isEn ? 'HUD Scale' : 'Escala del HUD'}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono-tabular rounded bg-[#e6fcf8] px-1.5 py-0.25 text-[10px] font-extrabold text-[#0f766e]">
              {currentScalePct}%
            </span>
            <button
              type="button"
              onClick={onResetHudScale}
              disabled={!isCustomHudScale && currentScalePct === defaultScalePct}
              className="flex cursor-pointer items-center gap-0.5 rounded-md border border-[#dfb580] bg-[#fffcf5] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4228] transition-colors hover:bg-[#ffeed2] disabled:cursor-default disabled:opacity-45"
              title={
                isEn
                  ? `Reset to recommended scale (${defaultScalePct}%)`
                  : `Restablecer a escala recomendada (${defaultScalePct}%)`
              }
            >
              <Undo2 className="h-2.5 w-2.5 shrink-0" />
              <span>{isEn ? 'Reset' : 'Restablecer'}</span>
            </button>
          </div>
        </div>

        <input
          type="range"
          min={Math.round(HUD_SCALE_MIN * 100)}
          max={Math.round(HUD_SCALE_MAX * 100)}
          step={Math.round(HUD_SCALE_STEP * 100)}
          value={currentScalePct}
          onChange={(e) => onHudScaleChange(Number(e.target.value) / 100)}
          className="h-1.5 w-full cursor-pointer accent-[#0d9488]"
          aria-label={isEn ? 'HUD Scale' : 'Escala del HUD'}
        />

        <div className="flex items-center justify-between text-[9.5px] font-semibold text-[#7a4b2a]">
          <span>{isEn ? 'Small (70%)' : 'Chico (70%)'}</span>
          <span>
            {isCustomHudScale
              ? isEn
                ? 'Custom'
                : 'Personalizado'
              : isEn
                ? `Auto (${defaultScalePct}%)`
                : `Auto (${defaultScalePct}%)`}
          </span>
          <span>{isEn ? 'Large (120%)' : 'Grande (120%)'}</span>
        </div>
      </div>

      {/* 1.5) Comodidad y Accesibilidad (movimiento reducido + tamaño de etiquetas flotantes) */}
      {accessibilitySettings && onAccessibilitySettingsChange && (
        <div className="space-y-1.5 border-t border-[#e5c290] pt-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-[#361c10]">
              <Eye className="h-3.5 w-3.5 shrink-0 text-[#0d9488]" />
              <span className="truncate">
                {isEn ? 'Comfort & Accessibility' : 'Comodidad y Accesibilidad'}
              </span>
            </span>
          </div>

          {/* Interruptor de movimiento y vibración reducidos */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#361c10]">
                {isEn ? 'Reduce camera motion & shake' : 'Reducir movimiento y vibración'}
              </div>
              <div className="text-[9.5px] leading-tight text-[#7a4b2a]">
                {isEn
                  ? 'Calms camera sway, walking bob, and screen shake effects.'
                  : 'Suaviza el balanceo de cámara, caminata y sacudidas visuales.'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={accessibilitySettings.reducedCameraMotion}
              onClick={() =>
                onAccessibilitySettingsChange({
                  ...accessibilitySettings,
                  reducedCameraMotion: !accessibilitySettings.reducedCameraMotion,
                })
              }
              className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[10.5px] font-extrabold transition-colors whitespace-nowrap ${
                accessibilitySettings.reducedCameraMotion
                  ? 'border-[#0d9488] bg-[#0d9488] text-white shadow-2xs'
                  : 'border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2]'
              }`}
            >
              {accessibilitySettings.reducedCameraMotion
                ? isEn
                  ? 'On'
                  : 'Activo'
                : isEn
                  ? 'Off'
                  : 'Desactivado'}
            </button>
          </div>

          {/* Escala de etiquetas e indicadores flotantes en 3D */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1 font-bold text-[#361c10]">
                <Sparkles className="h-3 w-3 shrink-0 text-[#d97706]" />
                <span>
                  {isEn ? 'Floating labels & indicators' : 'Etiquetas e indicadores flotantes'}
                </span>
              </span>
              <span className="font-mono-tabular text-[10px] font-bold text-[#7a4b2a]">
                {accessibilitySettings.floatingLabelScale === 'compact'
                  ? '80%'
                  : accessibilitySettings.floatingLabelScale === 'large'
                    ? '125%'
                    : '100%'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'compact', es: 'Compacto', en: 'Compact' },
                  { id: 'normal', es: 'Normal', en: 'Normal' },
                  { id: 'large', es: 'Grande', en: 'Large' },
                ] as ReadonlyArray<{ id: FloatingLabelScale; es: string; en: string }>
              ).map((opt) => {
                const active = accessibilitySettings.floatingLabelScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onAccessibilitySettingsChange({
                        ...accessibilitySettings,
                        floatingLabelScale: opt.id,
                      })
                    }
                    className={`cursor-pointer rounded-lg border px-2 py-1 text-[10.5px] font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#d97706] bg-[#f59e0b] text-white shadow-2xs'
                        : 'border-[#dfb580] bg-[#fffcf5] text-[#5c351e] hover:bg-[#ffeed2]'
                    }`}
                  >
                    {isEn ? opt.en : opt.es}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2) Sincronización y Código de Respaldo Portable */}
      <div className="space-y-1.5 border-t border-[#e5c290] pt-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-[#361c10]">
            {firebaseSignedIn && !cloudStatus.isOnline ? (
              <CloudOff className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
            ) : (
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[#0284c7]" />
            )}
            <span className="truncate">
              {isEn ? 'Cloud Sync & Backup' : 'Nube y Respaldo'}
            </span>
          </span>
          <span
            className={`shrink-0 rounded px-1.5 py-0.25 text-[9px] font-extrabold ${
              firebaseSignedIn && !cloudStatus.isOnline
                ? 'bg-[#fee2e2] text-[#b91c1c]'
                : cloudAvailable
                  ? 'bg-[#dcfce7] text-[#15803d]'
                  : 'bg-[#fef3c7] text-[#92400e]'
            }`}
          >
            {firebaseSignedIn
              ? !cloudStatus.isOnline
                ? isEn
                  ? 'Offline'
                  : 'Sin conexión'
                : cloudStatus.state === 'syncing' || manualSyncing
                  ? isEn
                    ? 'Syncing...'
                    : 'Sincronizando...'
                  : isEn
                    ? 'Cloud Sync Active'
                    : 'Nube Activa'
              : cloudAvailable
                ? isEn
                  ? 'Cloud Active'
                  : 'Nube Activa'
                : isEn
                  ? 'Portable Code'
                  : 'Código Portable'}
          </span>
        </div>

        <p className="text-[10px] leading-snug text-[#7a4b2a]">
          {firebaseSignedIn
            ? !cloudStatus.isOnline
              ? isEn
                ? 'Internet connection required to sync your bakery across devices.'
                : 'Se requiere conexión a internet para sincronizar tu panadería entre dispositivos.'
              : isEn
                ? 'Your money, level, upgrades, and items sync automatically with your Google account.'
                : 'Tu dinero, nivel, mejoras e ítems se sincronizan automáticamente con tu cuenta de Google.'
            : isCrazyGames
              ? isEn
                ? 'Move your bakery between laptop and mobile without losing level, warehouse, or inventory.'
                : 'Transfiere tu panadería entre laptop y celular conservando nivel, almacén e inventario.'
              : isEn
                ? 'Sign in with Google for automatic cloud sync, or use a backup code between devices.'
                : 'Inicia sesión con Google para sincronizar en la nube automáticamente, o usa un código de respaldo.'}
        </p>

        {firebaseSignedIn && onManualCloudSync && (
          <button
            type="button"
            onClick={() => void handleManualSyncClick()}
            disabled={manualSyncing || !cloudStatus.isOnline}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#0ea5e9]/45 bg-[#e0f2fe] px-2 py-1 text-[10.5px] font-extrabold text-[#0369a1] transition-colors hover:bg-[#bae6fd] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <RefreshCw
              className={`h-3 w-3 shrink-0 ${manualSyncing ? 'animate-spin' : ''}`}
            />
            <span>
              {manualSyncing
                ? isEn
                  ? 'Syncing Cloud...'
                  : 'Sincronizando nube...'
                : isEn
                  ? 'Sync Cloud Now'
                  : 'Sincronizar Nube Ahora'}
            </span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#0284c7]/40 bg-[#e0f2fe] px-2 py-1 text-[10.5px] font-extrabold text-[#0369a1] transition-colors hover:bg-[#bae6fd]"
          >
            <Download className="h-3 w-3 shrink-0" />
            <span className="truncate">{isEn ? 'Export Code' : 'Exportar Código'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowImportBox((v) => !v);
              setExportedCode('');
              setStatusMessage(null);
            }}
            className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#16be7e]/45 bg-[#ecfdf5] px-2 py-1 text-[10.5px] font-extrabold text-[#047857] transition-colors hover:bg-[#d1fae5]"
          >
            <Upload className="h-3 w-3 shrink-0" />
            <span className="truncate">{isEn ? 'Import Code' : 'Importar Código'}</span>
          </button>
        </div>

        {exportedCode && (
          <div className="space-y-1 rounded-lg border border-[#bae6fd] bg-white p-1.5">
            <textarea
              readOnly
              value={exportedCode}
              rows={2}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full resize-none rounded border border-[#e5c290] bg-[#fffdf8] p-1 font-mono text-[9px] leading-tight text-[#361c10] focus:outline-none"
              aria-label={isEn ? 'Exported backup code' : 'Código de respaldo exportado'}
            />
            <button
              type="button"
              onClick={handleCopyExported}
              className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-gradient-to-b from-[#0284c7] to-[#0369a1] px-2 py-1 text-[10.5px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#0ea5e9] hover:to-[#0284c7]"
            >
              {exportCopied ? (
                <Check className="h-3 w-3 shrink-0" />
              ) : (
                <Copy className="h-3 w-3 shrink-0" />
              )}
              <span>
                {exportCopied
                  ? isEn
                    ? 'Copied!'
                    : '¡Copiado!'
                  : isEn
                    ? 'Copy Backup Code'
                    : 'Copiar Código de Respaldo'}
              </span>
            </button>
          </div>
        )}

        {showImportBox && (
          <div className="space-y-1 rounded-lg border border-[#a7f3d0] bg-white p-1.5">
            <textarea
              value={importInput}
              onChange={(e) => setImportInput(e.target.value)}
              rows={2}
              placeholder={
                isEn
                  ? 'Paste MIGAMIA1:... backup code here'
                  : 'Pega aquí tu código MIGAMIA1:...'
              }
              className="w-full resize-none rounded border border-[#dfb580] bg-[#fffdf8] p-1 font-mono text-[9.5px] leading-tight text-[#361c10] placeholder:text-[#9c785c] focus:border-[#0d9488] focus:outline-none"
              aria-label={isEn ? 'Paste backup code' : 'Pegar código de respaldo'}
            />
            <button
              type="button"
              onClick={handleImportSubmit}
              className="flex w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-gradient-to-b from-[#16be7e] to-[#047857] px-2 py-1 text-[10.5px] font-extrabold text-white shadow-2xs transition-colors hover:from-[#1ad18c] hover:to-[#058c65]"
            >
              <Upload className="h-3 w-3 shrink-0" />
              <span>{isEn ? 'Restore Progress' : 'Restaurar Partida'}</span>
            </button>
          </div>
        )}

        {statusMessage && (
          <div
            className={`flex items-start gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
              statusMessage.kind === 'ok'
                ? 'border-[#16be7e]/45 bg-[#ecfdf5] text-[#047857]'
                : 'border-[#ef4444]/45 bg-[#fef2f2] text-[#b91c1c]'
            }`}
          >
            {statusMessage.kind === 'ok' ? (
              <Check className="mt-0.5 h-3 w-3 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-[#e5c290]/60 pt-1 text-[9.5px] font-semibold text-[#7a4b2a]">
          <span>{isEn ? `Platform: ${platformSummary.labelEn}` : `Plataforma: ${platformSummary.labelEs}`}</span>
          <span className="truncate font-bold text-[#5a2813]">
            {isEn ? platformSummary.adSourceLabelEn : platformSummary.adSourceLabelEs}
          </span>
        </div>
      </div>
    </div>
  );
};

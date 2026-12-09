/**
 * @file BakeryNamingModal.tsx
 * @description Ventana de inicio / registro obligatoria al entrar al juego (y edición posterior)
 * para configurar la identidad única del jugador: `NombrePanadería#1234`.
 * Incluye validación de nombre, campo numérico de 4 dígitos (`0000`–`9999`) con prefijo `#` fijo,
 * generador aleatorio de 4 dígitos y verificación de disponibilidad/unicidad + guardado en Firestore.
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Dices,
  Hash,
  Loader2,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';
import {
  bakeryDirectoryService,
  cleanBakeryName,
  formatTagCodeInput,
  generateRandomTagCode,
  isValidTagCode,
  MAX_BAKERY_NAME_LENGTH,
  MIN_BAKERY_NAME_LENGTH,
} from '../services/bakeryDirectoryService';
import { runWithTapGuard } from '../utils/tapGuard';

interface BakeryNamingModalProps {
  mode: 'onboarding' | 'rename';
  initialValue?: string;
  initialTagCode?: string;
  accountId?: string | null;
  cityCode?: string;
  level?: number;
  onConfirm: (bakeryName: string, tagCode: string) => void;
  onCancel?: () => void;
}

export const BakeryNamingModal: React.FC<BakeryNamingModalProps> = ({
  mode,
  initialValue = '',
  initialTagCode = '',
  accountId = 'guest',
  cityCode = 'mx',
  level = 1,
  onConfirm,
  onCancel,
}) => {
  const { lang, text } = useLanguage();
  const isEn = lang === 'en';
  const t = text.bakeryNaming;
  const c = text.common;

  const defaultOnboardingName =
    mode === 'onboarding' ? (initialValue.trim() || t.suggestions[0] || 'Miga Mía') : initialValue;

  const [value, setValue] = useState(defaultOnboardingName);
  const [tagCode, setTagCode] = useState<string>(() =>
    isValidTagCode(initialTagCode) ? initialTagCode.trim() : generateRandomTagCode(),
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const nextVal =
      mode === 'onboarding'
        ? initialValue.trim() || t.suggestions[0] || 'Miga Mía'
        : initialValue;
    setValue(nextVal);
    setTagCode((prev) =>
      isValidTagCode(initialTagCode)
        ? initialTagCode.trim()
        : isValidTagCode(prev)
          ? prev
          : generateRandomTagCode(),
    );
    setErrorMsg(null);
    setStatusMsg(null);
  }, [initialValue, initialTagCode, mode, t.suggestions]);

  useEffect(() => {
    if (mode !== 'rename' || !onCancel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onCancel, isSubmitting]);

  const handleGenerateRandomCode = () => {
    soundEngine.playUiTap();
    let nextCode = generateRandomTagCode();
    if (nextCode === tagCode) {
      nextCode = generateRandomTagCode();
    }
    setTagCode(nextCode);
    setErrorMsg(null);
    setStatusMsg(
      isEn
        ? `Generated new 4-digit tag: #${nextCode}`
        : `Nuevo código de 4 dígitos generado: #${nextCode}`,
    );
  };

  const handlePickSuggestion = (suggestion: string) => {
    soundEngine.playUiTap();
    setValue(suggestion.slice(0, MAX_BAKERY_NAME_LENGTH));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanedName = cleanBakeryName(value);
    const cleanedTag = formatTagCodeInput(tagCode);

    if (cleanedName.length < MIN_BAKERY_NAME_LENGTH) {
      setErrorMsg(t.errTooShort);
      return;
    }
    if (cleanedName.length > MAX_BAKERY_NAME_LENGTH) {
      setErrorMsg(t.errTooLong);
      return;
    }
    if (!isValidTagCode(cleanedTag)) {
      setErrorMsg(
        isEn
          ? 'Enter a valid 4-digit numeric code (0000–9999).'
          : 'Ingresa un identificador válido de 4 dígitos numéricos (0000–9999).',
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const result = await bakeryDirectoryService.registerOrUpdateBakeryProfile({
        accountId: accountId || 'guest',
        bakeryName: cleanedName,
        tagCode: cleanedTag,
        cityCode,
        level,
      });

      if (!result.ok) {
        if (result.reason === 'tag_taken') {
          setErrorMsg(
            isEn
              ? `"${cleanedName}#${cleanedTag}" is already registered by another bakery. Try another 4-digit code or tap Random.`
              : `La identidad "${cleanedName}#${cleanedTag}" ya está ocupada por otra panadería. Prueba otro código de 4 dígitos o genera uno aleatorio.`,
          );
        } else if (result.reason === 'invalid_tag') {
          setErrorMsg(
            isEn
              ? 'Your identifier must have exactly 4 numeric digits (0000–9999).'
              : 'El identificador debe tener exactamente 4 dígitos numéricos (0000–9999).',
          );
        } else {
          setErrorMsg(t.errTooShort);
        }
        setIsSubmitting(false);
        return;
      }

      soundEngine.playUiStart();
      onConfirm(cleanedName, cleanedTag);
    } catch {
      soundEngine.playUiStart();
      onConfirm(cleanedName, cleanedTag);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOnboarding = mode === 'onboarding';
  const cleanedPreviewName = cleanBakeryName(value) || (isEn ? 'YourBakery' : 'TuPanadería');
  const paddedPreviewTag = tagCode.padEnd(4, '•');
  const charCount = cleanBakeryName(value).length;

  return (
    <div
      className="fixed inset-0 z-40 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#241108]/72 p-3 sm:p-4"
      onClick={() => {
        if (!isOnboarding && onCancel && !isSubmitting) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bakery-naming-title"
        className="flex max-h-[88dvh] w-full max-w-[94vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/85 bg-[#fffcf5] text-[#361c10] shadow-[0_18px_40px_rgba(24,10,4,0.48)] sm:max-w-[500px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado compacto */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2.5 text-[#fff9ef] [@media(max-height:540px)]:py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ffe9b3]/80 bg-[#f59e0b]/25 text-[#ffd54f]">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="bakery-naming-title"
                className="font-display truncate text-base font-bold leading-tight text-[#fff9ef]"
                style={{ textWrap: 'balance' }}
              >
                {isOnboarding
                  ? isEn
                    ? 'Register Your Bakery Identity'
                    : 'Registro de Identidad de tu Panadería'
                  : t.renameTitle}
              </h2>
              <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                {isEn
                  ? 'Unique Multiplayer Tag · BakeryName#1234'
                  : 'Identificador Único Multijugador · NombrePanadería#1234'}
              </p>
            </div>
          </div>

          {!isOnboarding && onCancel && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25 disabled:opacity-50"
              aria-label={c.close}
            >
              <X className="h-3.5 w-3.5" />
              <span>{c.close}</span>
            </button>
          )}
        </div>

        {/* Formulario con scroll interno limpio */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bakery-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5 sm:p-4"
          noValidate
        >
          <p className="text-xs leading-snug text-[#6b4228] [@media(max-height:540px)]:text-[11px]">
            {isOnboarding
              ? isEn
                ? 'Choose your bakery name and a 4-digit tag (#0000–#9999) so other players can find and add your bakery.'
                : 'Elige el nombre de tu panadería y tu código de 4 dígitos (#0000–#9999) para que otros jugadores puedan buscarte y agregarte.'
              : isEn
                ? 'Update your bakery name or 4-digit tag. Your profile will sync automatically to Firestore.'
                : 'Actualiza el nombre de tu panadería o tu etiqueta de 4 dígitos. Tu perfil se actualizará en Firestore.'}
          </p>

          {/* Fila principal: Nombre de la panadería + Identificador #1234 */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            {/* Campo Nombre de la Panadería */}
            <div className="sm:col-span-7">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="bakery-custom-name-input"
                  className="text-[11px] font-bold text-[#5a2e16]"
                >
                  {t.inputLabel}
                </label>
                <span className="font-mono-tabular text-[10px] font-semibold text-[#855434]">
                  {charCount}/{MAX_BAKERY_NAME_LENGTH}
                </span>
              </div>

              <input
                id="bakery-custom-name-input"
                type="text"
                autoFocus
                maxLength={MAX_BAKERY_NAME_LENGTH}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t.inputPlaceholder}
                className="h-10 w-full rounded-xl border-2 border-[#e4b36f] bg-white px-3 text-sm font-semibold text-[#361c10] placeholder:font-normal placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#0d9488] focus:ring-2 focus:ring-[#0d9488]/20"
              />
            </div>

            {/* Campo Código #1234 + Botón aleatorio */}
            <div className="sm:col-span-5">
              <div className="mb-1 flex items-center justify-between gap-1">
                <label
                  htmlFor="bakery-tag-code-input"
                  className="text-[11px] font-bold text-[#5a2e16]"
                >
                  {isEn ? '4-Digit ID' : 'Código 4 dígitos'}
                </label>
                <span className="font-mono-tabular text-[10px] font-semibold text-[#855434]">
                  0000–9999
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex h-10 flex-1 items-center overflow-hidden rounded-xl border-2 border-[#e4b36f] bg-white transition-colors focus-within:border-[#0d9488] focus-within:ring-2 focus-within:ring-[#0d9488]/20">
                  <span
                    className="flex h-full select-none items-center justify-center border-r border-[#ecd0a6] bg-[#fff4df] px-2.5 font-mono text-sm font-extrabold text-[#b45309]"
                    aria-hidden="true"
                  >
                    #
                  </span>
                  <input
                    id="bakery-tag-code-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    value={tagCode}
                    onChange={(e) => {
                      const digits = formatTagCodeInput(e.target.value);
                      setTagCode(digits);
                      if (errorMsg) setErrorMsg(null);
                      if (statusMsg) setStatusMsg(null);
                    }}
                    placeholder="1234"
                    aria-label={isEn ? '4-digit numeric identifier' : 'Identificador numérico de 4 dígitos'}
                    className="font-mono-tabular h-full w-full bg-transparent px-2.5 text-sm font-extrabold tracking-wider text-[#361c10] placeholder:font-normal placeholder:text-[#a67c5b]/60 outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    runWithTapGuard('random_tag_btn', handleGenerateRandomCode, 180)
                  }
                  title={
                    isEn
                      ? 'Generate random 4-digit code'
                      : 'Generar código aleatorio de 4 dígitos'
                  }
                  aria-label={
                    isEn
                      ? 'Generate random 4-digit code'
                      : 'Generar código aleatorio de 4 dígitos'
                  }
                  className="flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#d99b43] bg-gradient-to-b from-[#fff5df] to-[#fde5b4] px-2.5 text-xs font-extrabold text-[#6b3410] shadow-2xs transition-all hover:border-[#b45309] hover:from-[#fffaec] hover:to-[#fbd993] active:scale-[0.97]"
                >
                  <Dices className="h-4 w-4 text-[#b45309]" />
                  <span className="hidden xs:inline sm:hidden md:inline">
                    {isEn ? 'Random' : 'Azar'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Vista previa de la etiqueta completa NombrePanadería#1234 */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e6c48f] bg-gradient-to-r from-[#fff6e4] via-[#fffaf0] to-[#fff4de] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#f59e0b]/20 text-[#b45309]">
                <Hash className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-[#8c5835]">
                  {isEn ? 'Your Official Bakery Tag' : 'Tu Etiqueta Oficial en la Nube'}
                </span>
                <div className="flex items-baseline gap-0.5 truncate">
                  <span className="truncate text-sm font-extrabold text-[#361c10]">
                    {cleanedPreviewName}
                  </span>
                  <span className="font-mono-tabular text-sm font-black text-[#b45309]">
                    #{paddedPreviewTag}
                  </span>
                </div>
              </div>
            </div>

            {isValidTagCode(tagCode) && charCount >= MIN_BAKERY_NAME_LENGTH && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#10b981]/40 bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-extrabold text-[#047857]">
                <Sparkles className="h-3 w-3" />
                <span>{isEn ? 'Ready' : 'Listo'}</span>
              </span>
            )}
          </div>

          {/* Ideas rápidas en fila compacta */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-[#855434]">{t.suggestionsLabel}</span>
            {t.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => handlePickSuggestion(suggestion)}
                className="min-h-[30px] cursor-pointer rounded-lg border border-[#e3be8a] bg-[#fff5e2] px-2.5 py-1 text-[11px] font-semibold text-[#5a2e16] transition-all hover:border-[#d97706] hover:bg-[#ffe8bf] active:scale-[0.97] whitespace-nowrap"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {statusMsg && !errorMsg && (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#10b981]/40 bg-[#ecfdf5] px-2.5 py-1.5 text-[11px] font-semibold text-[#065f46]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-[11px] font-semibold text-[#b42c22]"
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateRandomCode}
                className="shrink-0 cursor-pointer rounded-md border border-[#b42c22]/30 bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#b42c22] hover:bg-[#ffe4e0]"
              >
                {isEn ? 'New #Tag' : 'Otro #Código'}
              </button>
            </div>
          )}

          {/* Acciones inferiores */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#e5c290]/75 pt-2.5 [@media(max-height:540px)]:pt-2">
            {!isOnboarding && onCancel && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onCancel}
                className="cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffaf1] px-3.5 py-2 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffefd6] disabled:opacity-50"
              >
                {c.cancel}
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_6px_14px_rgba(11,132,92,0.28)] transition-all hover:from-[#22d695] hover:via-[#15b77f] hover:to-[#0d9468] active:translate-y-[1px] disabled:opacity-60 sm:text-sm ${
                isOnboarding ? 'w-full' : ''
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span>
                    {isEn ? 'Verifying & Saving...' : 'Verificando y guardando...'}
                  </span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {isOnboarding
                      ? isEn
                        ? 'Register Bakery & Enter'
                        : 'Registrar Panadería y Entrar'
                      : t.saveBtn}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

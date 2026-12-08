/**
 * @file BakeryNamingModal.tsx
 * @description Vista/modal compacto y sin scroll vertical (100dvh / max-h-[90dvh])
 * para elegir el nombre de la panadería tras el primer acceso o editarlo en cualquier
 * momento dentro de la partida, actualizando el letrero del local al instante.
 */

import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Store, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useLanguage } from '../i18n/LanguageContext';

interface BakeryNamingModalProps {
  mode: 'onboarding' | 'rename';
  initialValue?: string;
  onConfirm: (bakeryName: string) => void;
  onCancel?: () => void;
}

const MAX_BAKERY_NAME_LEN = 24;
const MIN_BAKERY_NAME_LEN = 2;

export const BakeryNamingModal: React.FC<BakeryNamingModalProps> = ({
  mode,
  initialValue = '',
  onConfirm,
  onCancel,
}) => {
  const { text } = useLanguage();
  const t = text.bakeryNaming;
  const c = text.common;

  const defaultOnboardingName =
    mode === 'onboarding' ? (initialValue.trim() || t.suggestions[0] || '') : initialValue;
  const [value, setValue] = useState(defaultOnboardingName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const nextVal =
      mode === 'onboarding' ? (initialValue.trim() || t.suggestions[0] || '') : initialValue;
    setValue(nextVal);
    setErrorMsg(null);
  }, [initialValue, mode, t.suggestions]);

  useEffect(() => {
    if (mode !== 'rename' || !onCancel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onCancel]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().replace(/\s+/g, ' ');
    if (cleaned.length < MIN_BAKERY_NAME_LEN) {
      setErrorMsg(t.errTooShort);
      return;
    }
    if (cleaned.length > MAX_BAKERY_NAME_LEN) {
      setErrorMsg(t.errTooLong);
      return;
    }
    soundEngine.playUiStart();
    onConfirm(cleaned);
  };

  const handlePickSuggestion = (suggestion: string) => {
    soundEngine.playUiTap();
    setValue(suggestion.slice(0, MAX_BAKERY_NAME_LEN));
    setErrorMsg(null);
  };

  const isOnboarding = mode === 'onboarding';
  const charCount = value.trim().replace(/\s+/g, ' ').length;

  return (
    <div
      className="fixed inset-0 z-40 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#241108]/68 p-3 sm:p-4"
      onClick={() => {
        if (!isOnboarding && onCancel) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bakery-naming-title"
        className="flex max-h-[78dvh] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border-2 border-[#f2b857]/85 bg-[#fffcf5] text-[#361c10] shadow-[0_18px_40px_rgba(24,10,4,0.45)] sm:max-w-[450px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Encabezado compacto */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#f4ba54]/45 bg-gradient-to-r from-[#5a2813] via-[#703318] to-[#5a2813] px-4 py-2.5 text-[#fff9ef] [@media(max-height:540px)]:py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ffe9b3]/80 bg-[#f59e0b]/25 text-[#ffd54f]">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="bakery-naming-title"
                className="font-display truncate text-base font-bold leading-tight text-[#fff9ef]"
                style={{ textWrap: 'balance' }}
              >
                {isOnboarding ? t.onboardingTitle : t.renameTitle}
              </h2>
              <p className="truncate text-[10px] font-medium text-[#ffd54f]">
                {text.title.gameName}
              </p>
            </div>
          </div>

          {!isOnboarding && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#f4ba54]/45 bg-[#fffaf0]/15 px-2.5 py-1 text-xs font-bold text-[#fff9ef] transition-colors hover:bg-[#fffaf0]/25"
              aria-label={c.close}
            >
              <X className="h-3.5 w-3.5" />
              <span>{c.close}</span>
            </button>
          )}
        </div>

        {/* Formulario compacto con scroll interno limpio */}
        <form
          onSubmit={handleSubmit}
          className="bakery-scroll flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3 sm:p-4"
          noValidate
        >
          <p className="text-xs leading-snug text-[#6b4228] [@media(max-height:540px)]:text-[11px]">
            {isOnboarding ? t.onboardingSubtitle : t.renameSubtitle}
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="bakery-custom-name-input"
                className="text-[11px] font-bold text-[#5a2e16]"
              >
                {t.inputLabel}
              </label>
              <span className="font-mono-tabular text-[10px] font-semibold text-[#855434]">
                {charCount}/{MAX_BAKERY_NAME_LEN}
              </span>
            </div>

            <input
              id="bakery-custom-name-input"
              type="text"
              autoFocus
              maxLength={MAX_BAKERY_NAME_LEN}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={t.inputPlaceholder}
              className="h-10 w-full rounded-xl border-2 border-[#e4b36f] bg-white px-3 text-sm font-semibold text-[#361c10] placeholder:font-normal placeholder:text-[#a67c5b]/75 outline-none transition-colors focus:border-[#0d9488] focus:ring-2 focus:ring-[#0d9488]/20 [@media(max-height:540px)]:h-9"
            />
          </div>

          {/* Ideas rápidas en fila compacta */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-[#855434]">{t.suggestionsLabel}</span>
            {t.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => handlePickSuggestion(suggestion)}
                className="min-h-[32px] cursor-pointer rounded-lg border border-[#e3be8a] bg-[#fff5e2] px-2.5 py-1 text-[11px] font-semibold text-[#5a2e16] transition-all hover:border-[#d97706] hover:bg-[#ffe8bf] active:scale-[0.97] whitespace-nowrap"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-1.5 rounded-lg border border-[#e05b4f]/45 bg-[#fff0ee] px-2.5 py-1.5 text-[11px] font-semibold text-[#b42c22]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Acciones inferiores */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#e5c290]/75 pt-2.5 [@media(max-height:540px)]:pt-2">
            {!isOnboarding && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="cursor-pointer rounded-xl border border-[#dfb580] bg-[#fffaf1] px-3.5 py-2 text-xs font-bold text-[#6b4228] transition-colors hover:bg-[#ffefd6]"
              >
                {c.cancel}
              </button>
            )}
            <button
              type="submit"
              className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1cc88a] via-[#12a774] to-[#0b845c] px-4 py-2 text-xs font-extrabold text-white shadow-[0_6px_14px_rgba(11,132,92,0.28)] transition-all hover:from-[#22d695] hover:via-[#15b77f] hover:to-[#0d9468] active:translate-y-[1px] sm:text-sm ${
                isOnboarding ? 'w-full' : ''
              }`}
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>{isOnboarding ? t.confirmBtn : t.saveBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * @file LanguageContext.tsx
 * @description Contexto de idioma (ES / EN) persistente en localStorage y selector compacto "ES | EN".
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { saveService } from '../services/saveService';
import { Language, UI_TEXT } from './translations';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  text: (typeof UI_TEXT)[Language];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => saveService.loadLanguage());

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    saveService.saveLanguage(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = UI_TEXT[lang].documentTitle;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, text: UI_TEXT[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

export const LanguageToggle: React.FC<{
  className?: string;
  compact?: boolean;
}> = ({ className = '', compact = false }) => {
  const { lang, setLang, text } = useLanguage();

  return (
    <div
      className={`inline-flex items-center rounded-xl border border-[#785230]/25 bg-[#fdf8f0]/95 p-0.5 text-xs font-bold shadow-sm ${className}`}
      role="group"
      aria-label={text.langLabel}
    >
      <button
        type="button"
        onClick={() => setLang('es')}
        className={`cursor-pointer rounded-lg ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
        } transition-colors ${
          lang === 'es'
            ? 'bg-[#2b1d14] text-[#fdf8f0]'
            : 'text-[#5f4430] hover:bg-[#efe3d1] hover:text-[#2b1d14]'
        }`}
        aria-pressed={lang === 'es'}
      >
        ES
      </button>
      <span className="px-0.5 text-[10px] text-[#785230]/45" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`cursor-pointer rounded-lg ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
        } transition-colors ${
          lang === 'en'
            ? 'bg-[#2b1d14] text-[#fdf8f0]'
            : 'text-[#5f4430] hover:bg-[#efe3d1] hover:text-[#2b1d14]'
        }`}
        aria-pressed={lang === 'en'}
      >
        EN
      </button>
    </div>
  );
};

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  SupportedLanguage,
  SUPPORTED_LANGUAGES,
  LanguageOption,
  translations,
} from './translations';
import { Globe, Check, ChevronDown } from 'lucide-react';

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;
  languages: LanguageOption[];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem('agri_language');
    if (saved === 'kn' || saved === 'hi' || saved === 'en') {
      return saved;
    }
    return 'en';
  });

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('agri_language', lang);
  };

  const t = (key: string, fallback?: string): string => {
    const langDict = translations[language];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English
    const enDict = translations['en'];
    if (enDict && enDict[key]) {
      return enDict[key];
    }
    return fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        languages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

/**
 * Reusable Language Switcher Dropdown Component
 */
export const LanguageSelector: React.FC<{ variant?: 'light' | 'outline' }> = ({
  variant = 'light',
}) => {
  const { language, setLanguage, languages } = useLanguage();
  const [open, setOpen] = useState(false);

  const currentOption = languages.find((l) => l.code === language) || languages[0];

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          variant === 'outline'
            ? 'border border-emerald-300 text-emerald-950 bg-white hover:bg-emerald-50'
            : 'bg-emerald-100/80 hover:bg-emerald-200/80 text-emerald-950 border border-emerald-300/60'
        }`}
        title="Change Language / ಭಾಷೆಯನ್ನು ಬದಲಾಯಿಸಿ / भाषा बदलें"
      >
        <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span className="hidden sm:inline">{currentOption.flag}</span>
        <span className="font-bold">{currentOption.nativeName}</span>
        <ChevronDown className="w-3 h-3 text-emerald-700" />
      </button>

      {open && (
        <div
          onMouseLeave={() => setOpen(false)}
          className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-emerald-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-1"
        >
          <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
            Language / ಭಾಷೆ / भाषा
          </div>
          {languages.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                setLanguage(opt.code);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                language === opt.code
                  ? 'bg-emerald-50 text-emerald-900 font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center space-x-2">
                <span className="text-sm">{opt.flag}</span>
                <div>
                  <div className="font-semibold text-slate-900">{opt.nativeName}</div>
                  <div className="text-[10px] text-slate-500">{opt.name}</div>
                </div>
              </div>
              {language === opt.code && <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};


'use client';

// ============================================================================
// Contexte de langue GLOBAL du site (FR / EN / KH)
// ----------------------------------------------------------------------------
// - Langue par défaut = langue du navigateur (si FR/EN/KH, sinon FR).
// - Choix mémorisé entre visites (localStorage).
// - Fournit `t(key, vars?)`, `lang`, `setLang`.
// - Fallback : une clé absente dans la langue active retombe sur le FR, puis
//   sur la clé elle-même → jamais de page cassée pendant la montée en charge.
//
// Inspiré du contexte du wizard partenaire, généralisé au site entier.
// ============================================================================

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DICTS, DEFAULT_LANG, type Lang } from './dictionaries';

const STORAGE_KEY = 'mycambo_lang';

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<Ctx | null>(null);

// Détecte la langue préférée : localStorage > navigateur > défaut.
function detectLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en' || saved === 'kh') return saved;
  } catch {
    /* localStorage indispo */
  }
  try {
    const nav = (navigator.languages || [navigator.language || '']).map((l) => l.toLowerCase());
    for (const l of nav) {
      if (l.startsWith('fr')) return 'fr';
      if (l.startsWith('en')) return 'en';
      if (l.startsWith('km') || l.startsWith('kh')) return 'kh'; // km = code ISO du khmer
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // SSR + 1er rendu client : DEFAULT_LANG (évite un mismatch d'hydratation).
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    setLangState(detectLang());
  }, []);

  // Met à jour <html lang="…"> pour l'accessibilité et le SEO.
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'kh' ? 'km' : lang;
    }
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      // Fallback en cascade : langue active → FR → clé brute.
      let str = DICTS[lang]?.[key] ?? DICTS.fr[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return str;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

// Hook d'accès à la langue + traduction.
export function useLang(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Fallback défensif hors provider : renvoie le FR.
    return {
      lang: DEFAULT_LANG,
      setLang: () => {},
      t: (key: string, vars?: Record<string, string | number>) => {
        let str = DICTS.fr[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        return str;
      },
    };
  }
  return ctx;
}

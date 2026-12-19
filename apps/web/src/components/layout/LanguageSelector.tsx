'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Globe } from 'lucide-react';
import { useLang } from '@/lib/i18n/LanguageContext';
import { LANGS } from '@/lib/i18n/dictionaries';

// Sélecteur de langue du header : drapeau cliquable → menu déroulant.
export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = LANGS.find((l) => l.code === lang) || LANGS[0];

  // Ferme au clic extérieur.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Choisir la langue"
        className="inline-flex items-center gap-1.5 border border-gris-ligne rounded-full px-2.5 py-1.5 text-xs font-bold text-marine hover:border-marine/40 transition-colors"
      >
        <span className="text-base leading-none">{current.flag}</span>
        {!compact && <span className="uppercase">{current.code}</span>}
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+6px)] right-0 bg-white border border-gris-ligne rounded-xl shadow-cb-lg overflow-hidden w-44 z-50">
          <div className="px-3 py-2 text-[10px] uppercase tracking-wide text-gris-doux font-bold flex items-center gap-1.5 border-b border-gris-ligne">
            <Globe size={11} /> Langue
          </div>
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-gris-fond ${
                l.code === lang ? 'text-ic-or' : 'text-marine'
              }`}
            >
              <span className="text-lg leading-none">{l.flag}</span>
              <span>{l.label}</span>
              {l.code === lang && <Check size={15} className="ml-auto text-ic-vert" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

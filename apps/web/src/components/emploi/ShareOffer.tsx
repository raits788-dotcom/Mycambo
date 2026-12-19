'use client';

import { useState } from 'react';
import { Send, Link2, Check } from 'lucide-react';
import { useLang } from '@/lib/i18n/LanguageContext';

// Bouton de partage d'une offre : Telegram + copier le lien.
// Très utilisé au Cambodge pour faire circuler les offres.
export default function ShareOffer({ title, business }: { title: string; business: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);

  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = `${title} — ${business} · myCAMBO`;

  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback silencieux si le presse-papier est bloqué.
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gris-texte font-bold">{t('emploi.share')} :</span>
      <a
        href={telegramHref}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#229ED9] px-3 py-1.5 rounded-full hover:brightness-105 transition-all"
      >
        <Send size={13} /> Telegram
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-marine bg-white border border-gris-ligne px-3 py-1.5 rounded-full hover:border-marine/40 transition-all"
      >
        {copied ? <Check size={13} className="text-ic-vert" /> : <Link2 size={13} />}
        {copied ? t('emploi.copied') : t('emploi.copy_link')}
      </button>
    </div>
  );
}

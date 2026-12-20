'use client';

import { useLang } from '@/lib/i18n/LanguageContext';

// Texte fixe du hero de l'annuaire (traduit). Les noms de catégories en
// sous-barre viennent d'ailleurs et gardent leur langue.
export default function AnnuaireHero() {
  const { t } = useLang();
  return (
    <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-10 md:py-12">
      <div className="flex items-center gap-3 mb-3">
        <span className="h-px w-8 bg-white/40" />
        <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold">
          {t('nav.directory')}
        </span>
      </div>
      <h1 className="text-3xl md:text-4xl font-extrabold leading-[1.08] mb-3">
        {t('annuaire.title_1')} <span className="text-ic-or">{t('annuaire.title_2')}</span>
      </h1>
      <p className="text-sm md:text-base text-white/85 leading-relaxed max-w-xl mb-4">
        {t('annuaire.desc')}
      </p>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
        <span className="flex items-center gap-1.5"><span className="text-ic-vert">✓</span> {t('rubrique.verified')}</span>
        <span className="flex items-center gap-1.5"><span className="text-ic-vert">✓</span> {t('rubrique.updated')}</span>
        <span className="flex items-center gap-1.5"><span className="text-ic-vert">✓</span> {t('annuaire.direct_contact')}</span>
      </div>
    </div>
  );
}

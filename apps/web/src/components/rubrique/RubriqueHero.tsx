'use client';

import { useLang } from '@/lib/i18n/LanguageContext';

// Bloc gauche du hero d'une rubrique. label/intro viennent de la base (nom de
// catégorie, description) et restent dans leur langue ; seuls les libellés fixes
// (kicker, "Les meilleurs", badges) sont traduits.
export default function RubriqueHero({ label, intro }: { label: string; intro: string }) {
  const { t } = useLang();
  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <span className="h-px w-8 bg-white/40" />
        <span className="text-[11px] uppercase tracking-[0.3em] text-white/75 font-bold">
          {label}
        </span>
      </div>

      <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold leading-[1.08] mb-4">
        {t('rubrique.best')}
        <br />
        <span className="text-ic-or">{label.toLowerCase()}.</span>
      </h1>

      <p className="text-sm text-white/85 leading-relaxed mb-6 max-w-sm">{intro}</p>

      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/75">
        <span className="flex items-center gap-1.5">
          <span className="text-ic-vert">✓</span> {t('rubrique.verified')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="text-ic-vert">✓</span> {t('rubrique.updated')}
        </span>
      </div>
    </div>
  );
}

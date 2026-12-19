'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ANNONCES_SUBNAV } from '@/lib/nav-config';
import { getAdSettings } from '@/lib/ads';
import { useLang } from '@/lib/i18n/LanguageContext';

// href d'onglet → clé de traduction.
const SUBNAV_KEYS: Record<string, string> = {
  '/annonces': 'subnav.all_classifieds',
  '/emploi': 'subnav.jobs',
};

export default function AnnoncesSubNav() {
  const pathname = usePathname();
  const { t } = useLang();
  const [depositsOpen, setDepositsOpen] = useState(false);

  // Dépôt verrouillé (Phase 1) → le CTA affiche "Bientôt disponible"
  // au lieu de renvoyer vers une page inexistante (/annonces/publier).
  useEffect(() => { getAdSettings().then((s) => setDepositsOpen(s.deposits_open)); }, []);

  // Le libellé du CTA dépend de la page (Annonces vs Emploi).
  const isEmploi = pathname?.startsWith('/emploi');
  const ctaLabel = isEmploi ? t('subnav.publish_job') : t('subnav.deposit_ad');
  const ctaHref = isEmploi ? '/emploi/publier' : '/annonces/publier';

  return (
    <div
      className="sticky z-30 bg-gris-fond border-b border-gris-ligne"
      style={{ top: 'var(--header-h, 72px)' }}
    >
      <div className="max-w-wrap mx-auto px-4 md:px-6">
        <div className="flex items-center gap-1 md:gap-2 overflow-x-auto scrollbar-hide">
          {ANNONCES_SUBNAV.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex-shrink-0 px-4 py-3.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap',
                  isActive
                    ? 'text-ic-or border-ic-or'
                    : 'text-gris-texte border-transparent hover:text-marine hover:border-marine/30'
                )}
              >
                {SUBNAV_KEYS[item.href] ? t(SUBNAV_KEYS[item.href]) : item.label}
              </Link>
            );
          })}

          {/* CTA à droite — verrouillé tant que le dépôt est fermé */}
          <div className="ml-auto pl-4 flex-shrink-0">
            {depositsOpen ? (
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 bg-marine text-white text-sm font-bold px-5 py-2 rounded-full hover:bg-marine-dark transition-colors whitespace-nowrap"
              >
                {ctaLabel}
                <span aria-hidden>→</span>
              </Link>
            ) : (
              <span
                className="inline-flex items-center gap-2 bg-gris-fond border border-gris-ligne text-gris-doux text-sm font-bold px-5 py-2 rounded-full whitespace-nowrap cursor-default"
                title="Bientôt disponible"
              >
                {ctaLabel} — {t('common.soon')}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
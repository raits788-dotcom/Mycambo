'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useLang } from '@/lib/i18n/LanguageContext';

// Chaque lien porte une clé de traduction (tKey) + son href.
const COLUMNS = [
  {
    titleKey: 'footer.col_discover',
    links: [
      { tKey: 'footer.discover_cambodia', href: '/decouvrir' },
      { tKey: 'footer.regions', href: '/regions' },
      { tKey: 'footer.experiences', href: '/experiences' },
      { tKey: 'footer.knowhow', href: '/decouvrir#savoir-faire' },
    ],
  },
  {
    titleKey: 'footer.col_directory',
    links: [
      { tKey: 'nav.hotels', href: '/rubrique/hotel' },
      { tKey: 'nav.restaurants', href: '/rubrique/restaurant' },
      { tKey: 'nav.associations', href: '/rubrique/association' },
      { tKey: 'footer.all_directory', href: '/annuaire' },
    ],
  },
  {
    titleKey: 'footer.col_partners',
    links: [
      { tKey: 'footer.become_partner', href: '/devenir-partenaire' },
      { tKey: 'footer.partner_space', href: '/connexion' },
      { tKey: 'footer.our_plans', href: '/devenir-partenaire#formules' },
      { tKey: 'footer.contact', href: '/contact' },
    ],
  },
  {
    titleKey: 'footer.col_legal',
    links: [
      { tKey: 'footer.terms', href: '/legal/cgu' },
      { tKey: 'footer.privacy', href: '/legal/confidentialite' },
      { tKey: 'footer.cookies', href: '/legal/cookies' },
      { tKey: 'footer.legal_notice', href: '/legal/mentions' },
    ],
  },
];

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="bg-ink text-white/70 mt-20">
      <div className="max-w-wrap mx-auto px-4 md:px-8 lg:px-12 xl:px-20 py-14">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-2">
            <Image
              src="/logo-cambo.png"
              alt="myCAMBO"
              width={160}
              height={70}
              className="h-12 w-auto object-contain mb-5 brightness-0 invert"
            />
            <p className="text-sm leading-relaxed text-white/60 max-w-xs">
              {t('footer.tagline')}
            </p>
          </div>

          {/* Colonnes */}
          {COLUMNS.map((col) => (
            <div key={col.titleKey}>
              <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">
                {t(col.titleKey)}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm hover:text-white transition-colors"
                    >
                      {t(link.tKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bas de footer */}
        <div className="mt-14 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} myCAMBO. {t('footer.rights')}
          </p>
          <div className="flex items-center gap-5 text-white/50">
            <a href="#" aria-label="Facebook" className="hover:text-white transition-colors">
              <i className="fab fa-facebook text-lg" />
            </a>
            <a href="#" aria-label="Instagram" className="hover:text-white transition-colors">
              <i className="fab fa-instagram text-lg" />
            </a>
            <a href="#" aria-label="TikTok" className="hover:text-white transition-colors">
              <i className="fab fa-tiktok text-lg" />
            </a>
          </div>
          <p className="text-xs text-white/40">
            {t('footer.made_with')}
          </p>
        </div>
      </div>
    </footer>
  );
}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLang } from '@/lib/i18n/LanguageContext';

const SECTIONS = [
  { labelKey: 'dsubnav.regions', href: '/decouvrir/regions', icon: '📍', descKey: 'disc.d_regions', color: 'bg-ic-bleu' },
  { labelKey: 'dsubnav.culture', href: '/decouvrir/culture', icon: '🎭', descKey: 'disc.d_culture', color: 'bg-ic-violet' },
  { labelKey: 'dsubnav.activities', href: '/decouvrir/activites', icon: '🎯', descKey: 'disc.d_activities', color: 'bg-ic-orange' },
  { labelKey: 'dsubnav.transports', href: '/decouvrir/transports', icon: '🚌', descKey: 'disc.d_transports', color: 'bg-ic-cyan' },
  { labelKey: 'dsubnav.shopping', href: '/decouvrir/shopping', icon: '🛍️', descKey: 'disc.d_shopping', color: 'bg-ic-rose' },
  { labelKey: 'dsubnav.gastronomy', href: '/decouvrir/gastronomie', icon: '🍜', descKey: 'disc.d_gastronomy', color: 'bg-ic-vert' },
  { labelKey: 'dsubnav.practical', href: '/decouvrir/pratique', icon: '📋', descKey: 'disc.d_practical', color: 'bg-ic-or' },
];

export default function DecouvrirPage() {
  const { t } = useLang();
  return (
    <section className="relative text-white overflow-hidden min-h-[calc(100vh-260px)]">
      {/* ===== Image de fond ===== */}
      <Image
        src="https://images.unsplash.com/photo-1565668314564-9d1bebb0a1db?q=85&w=2400&auto=format&fit=crop"
        alt="Cambodge"
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />

      {/* ===== Overlay bleu marine ===== */}
      <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/85 to-marine-dark/90" />

      {/* ===== Contenu 2 colonnes ===== */}
      <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* ===== Colonne gauche : Pitch ===== */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-8 bg-white/40" />
              <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold">
                {t('nav.discover')}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold leading-[1.08] mb-4">
              {t('disc.title_1')}
              <br />
              <span className="text-ic-or">{t('disc.title_2')}</span>
            </h1>

            <p className="text-sm md:text-base text-white/85 leading-relaxed mb-6 max-w-md">
              {t('disc.pitch')}
            </p>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('disc.badge_sections')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('disc.badge_local')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('disc.badge_updated')}
              </span>
            </div>
          </div>

          {/* ===== Colonne droite : Grille des 7 sections ===== */}
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
              {t('disc.explore_theme')}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {SECTIONS.map((section) => (
                <Link
                  key={section.href}
                  href={section.href}
                  className="group bg-white/10 backdrop-blur-md border border-white/15 rounded-lg p-3.5 hover:bg-white/15 hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-md ${section.color} flex items-center justify-center text-white text-base flex-shrink-0`}
                    >
                      <span>{section.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-white text-sm mb-0.5">
                        {t(section.labelKey)}
                      </h3>
                      <p className="text-[11px] text-white/60 leading-relaxed line-clamp-2">
                        {t(section.descKey)}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}

              {/* Dernière carte : voir toutes les rubriques (2×4 = 8 slots, on a 7 sections, on met un lien "Accueil Découvrir" en 8e) */}
              <Link
                href="/decouvrir"
                className="group bg-ic-or/20 backdrop-blur-md border border-ic-or/40 rounded-lg p-3.5 hover:bg-ic-or/30 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-md bg-ic-or flex items-center justify-center text-marine-dark text-base flex-shrink-0 font-bold">
                    ★
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold text-white text-sm mb-0.5">
                      {t('disc.see_all')}
                    </h3>
                    <p className="text-[11px] text-white/70 leading-relaxed">
                      {t('disc.overview')}
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

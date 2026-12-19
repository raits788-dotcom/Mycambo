'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, MapPin, Plus, Tag, Store, Wrench, Home as HomeIcon } from 'lucide-react';
import { getAdCategories, getAdSettings, type AdCategory } from '@/lib/ads';
import { useLang } from '@/lib/i18n/LanguageContext';

// Couleurs de pastille par position (cohérentes avec le reste du site).
const DOT_COLORS = [
  'bg-ic-vert', 'bg-ic-bleu', 'bg-ic-orange', 'bg-ic-violet',
  'bg-ic-rose', 'bg-ic-cyan', 'bg-marine', 'bg-ic-or',
  'bg-ic-bleu', 'bg-ic-rose', 'bg-ic-vert', 'bg-gris-doux',
];

// Les 4 actions (filtrent la liste par intention). tKey = clé de traduction.
const ACTIONS = [
  { key: 'sell',    tKey: 'annonces.sell',          icon: Tag,       cls: 'bg-khmer' },
  { key: 'rent',    tKey: 'annonces.rent',          icon: HomeIcon,  cls: 'bg-ic-bleu' },
  { key: 'search',  tKey: 'annonces.search_intent', icon: Search,    cls: 'bg-ic-vert' },
  { key: 'service', tKey: 'annonces.services',      icon: Wrench,    cls: 'bg-ic-orange' },
];

export default function AnnoncesPage() {
  const { t } = useLang();
  const [cats, setCats] = useState<AdCategory[]>([]);
  const [depositsOpen, setDepositsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [c, s] = await Promise.all([getAdCategories(), getAdSettings()]);
      setCats(c);
      setDepositsOpen(s.deposits_open);
      setLoading(false);
    })();
  }, []);

  return (
    <section className="relative text-white overflow-hidden min-h-[calc(100vh-200px)]">
      <Image
        src="https://images.unsplash.com/photo-1583417319070-4a69db38a482?q=85&w=2400&auto=format&fit=crop"
        alt="Marché au Cambodge"
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/88 to-marine-dark/92" />

      <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-8 md:py-12">
        {/* En-tête */}
        <div className="text-center md:text-left mb-6">
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold mb-2">
            {t('annonces.kicker')}
          </div>
          <h1 className="text-2xl md:text-4xl font-extrabold leading-[1.1] mb-2">
            {t('annonces.title_1')} <span className="text-ic-or">{t('annonces.title_2')}</span>
          </h1>
          <p className="text-sm text-white/80 max-w-md mx-auto md:mx-0">
            {t('annonces.subtitle')}
          </p>
        </div>

        {/* Barre de recherche (visible, mobile-first) */}
        <div className="max-w-2xl mx-auto md:mx-0">
          <div className="bg-white rounded-xl p-2 flex items-center gap-2 shadow-cb-md">
            <Search size={18} className="text-gris-doux ml-2 flex-shrink-0" />
            <input
              type="text"
              placeholder={t('annonces.search_placeholder')}
              className="flex-1 py-2 text-sm text-ink placeholder:text-gris-doux focus:outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-white/85">
            <MapPin size={13} />
            <span className="font-bold">{t('common.all_cambodia')}</span>
          </div>

          {/* 4 boutons d'action */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            {ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <div
                  key={a.key}
                  className={`${a.cls} rounded-xl py-2.5 flex flex-col items-center gap-1 text-white font-bold text-[11px] opacity-95`}
                >
                  <Icon size={16} />
                  {t(a.tKey)}
                </div>
              );
            })}
          </div>
        </div>

        {/* Grille des 12 catégories (base) */}
        <div className="mt-8">
          <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
            {t('annonces.browse_categories')}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {loading
              ? Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-lg bg-white/10 animate-pulse" />
                ))
              : cats.map((c, i) => (
                  <Link
                    key={c.id}
                    href={`/annonces/categorie/${c.slug}`}
                    className="group bg-white/10 backdrop-blur-md border border-white/15 rounded-lg p-3 hover:bg-white/15 hover:-translate-y-0.5 transition-all flex items-center gap-2.5"
                  >
                    <div className={`w-9 h-9 rounded-md ${DOT_COLORS[i % DOT_COLORS.length]} flex items-center justify-center text-base flex-shrink-0`}>
                      <span>{c.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-white text-xs leading-tight truncate">{c.name}</div>
                      <div className="text-[10px] text-white/55">
                        {c.count
                          ? `${c.count} ${c.count > 1 ? t('annonces.ad_many') : t('annonces.ad_one')}`
                          : t('common.soon')}
                      </div>
                    </div>
                  </Link>
                ))}
          </div>
        </div>

        {/* Dépôt — verrouillé tant que deposits_open = false */}
        <div className="mt-8 flex justify-center md:justify-start">
          {depositsOpen ? (
            <Link
              href="/annonces/publier"
              className="inline-flex items-center gap-2 bg-ic-or text-marine-dark font-extrabold px-6 py-3 rounded-full hover:brightness-105 transition-all text-sm shadow-cb-md"
            >
              <Plus size={17} /> {t('annonces.publish')}
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 text-white font-bold px-6 py-3 rounded-full text-sm">
              <Store size={16} /> {t('annonces.deposit_soon')}
            </div>
          )}
        </div>
      </div>

      {/* Bouton flottant mobile (Publier) — menant au même état */}
      {depositsOpen && (
        <Link
          href="/annonces/publier"
          className="md:hidden fixed bottom-5 right-5 z-20 w-14 h-14 rounded-full bg-ic-or text-marine-dark flex items-center justify-center shadow-cb-lg"
          aria-label="Publier une annonce"
        >
          <Plus size={26} />
        </Link>
      )}
    </section>
  );
}

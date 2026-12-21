'use client';

import Image from 'next/image';
import Link from 'next/link';
import SectionSubNav from '@/components/layout/SectionSubNav';
import { useLang } from '@/lib/i18n/LanguageContext';

// Sous-barre Créateurs : filtres par type de créateur (?cat=).
const CREATEURS_LINKS = [
  { label: 'Vidéastes', labelKey: 'crea.videographers', cat: 'video', icon: '🎬' },
  { label: 'Photographes', labelKey: 'crea.photographers', cat: 'photo', icon: '📷' },
  { label: 'Blogueurs', labelKey: 'crea.bloggers', cat: 'blog', icon: '✍️' },
  { label: 'Influenceurs', labelKey: 'crea.influencers', cat: 'influence', icon: '⭐' },
];

const CREATEURS = [
  { name: 'Sok Travel', descKey: 'crea.d_sok', icon: '🎥', color: 'bg-ic-rose' },
  { name: 'Khmer Foodie', descKey: 'crea.d_foodie', icon: '🍜', color: 'bg-ic-orange' },
  { name: 'Angkor Lens', descKey: 'crea.d_angkor', icon: '📷', color: 'bg-ic-bleu' },
  { name: 'Vanna Lifestyle', descKey: 'crea.d_vanna', icon: '✨', color: 'bg-ic-violet' },
  { name: 'Trek Cambodia', descKey: 'crea.d_trek', icon: '🥾', color: 'bg-ic-vert' },
  { name: 'Kampot Diaries', descKey: 'crea.d_kampot', icon: '🌊', color: 'bg-ic-cyan' },
];

export default function InfluenceursPage() {
  const { t } = useLang();
  return (
    <>
    <SectionSubNav basePath="/influenceurs" links={CREATEURS_LINKS} allLabel="Tous" />
    <section className="relative text-white overflow-hidden min-h-[calc(100vh-260px)]">
      <Image
        src="https://images.unsplash.com/photo-1528181304800-259b08848526?q=85&w=2400&auto=format&fit=crop"
        alt="Créateurs Cambodge"
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/85 to-marine-dark/90" />

      <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-10 lg:gap-14 items-center">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-8 bg-white/40" />
              <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold">
                {t('nav.creators')}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold leading-[1.08] mb-4">
              {t('crea.title_1')}
              <br />
              <span className="text-ic-or">{t('crea.title_2')}</span>
            </h1>

            <p className="text-sm md:text-base text-white/85 leading-relaxed mb-6 max-w-md">
              {t('crea.pitch')}
            </p>

            <div className="flex flex-wrap gap-3 mb-6">
              <Link
                href="/influenceurs/rejoindre"
                className="inline-flex items-center gap-2 bg-white text-marine font-bold px-5 py-2.5 rounded-full hover:bg-white/90 transition-colors text-sm"
              >
                {t('crea.become')}
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('crea.badge_verified')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('crea.badge_partners')}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
              {t('crea.featured')}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {CREATEURS.map((c) => (
                <div
                  key={c.name}
                  className="bg-white/10 backdrop-blur-md border border-white/15 rounded-lg p-3.5 hover:bg-white/15 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-md ${c.color} flex items-center justify-center text-base flex-shrink-0`}
                    >
                      <span>{c.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-white text-sm mb-0.5 truncate">
                        {c.name}
                      </h3>
                      <p className="text-[10px] text-white/60 leading-relaxed line-clamp-2">
                        {t(c.descKey)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}

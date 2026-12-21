'use client';

import Image from 'next/image';
import { useLang } from '@/lib/i18n/LanguageContext';

const SECTIONS = [
  { icon: '📜', titleKey: 'cult.history', descKey: 'cult.history_d', color: 'bg-ic-violet' },
  { icon: '🙏', titleKey: 'cult.religion', descKey: 'cult.religion_d', color: 'bg-ic-or' },
  { icon: '🎉', titleKey: 'cult.festivals', descKey: 'cult.festivals_d', color: 'bg-ic-rose' },
  { icon: '🗣️', titleKey: 'cult.language', descKey: 'cult.language_d', color: 'bg-ic-bleu' },
  { icon: '🤝', titleKey: 'cult.etiquette', descKey: 'cult.etiquette_d', color: 'bg-ic-vert' },
  { icon: '💃', titleKey: 'cult.arts', descKey: 'cult.arts_d', color: 'bg-ic-orange' },
];

export default function CulturePage() {
  const { t } = useLang();
  return (
    <section className="relative text-white overflow-hidden min-h-[calc(100vh-260px)]">
      <Image
        src="https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?q=85&w=2400&auto=format&fit=crop"
        alt="Culture khmère"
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
                {t('cult.kicker')}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold leading-[1.08] mb-4">
              {t('cult.title_1')}
              <br />
              <span className="text-ic-or">{t('cult.title_2')}</span>
            </h1>

            <p className="text-sm md:text-base text-white/85 leading-relaxed mb-6 max-w-md">
              {t('cult.pitch')}
            </p>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('cult.badge_heritage')}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-ic-vert">✓</span> {t('cult.badge_tips')}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
              {t('cult.explore_theme')}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SECTIONS.map((s) => (
                <div
                  key={s.titleKey}
                  className="bg-white/10 backdrop-blur-md border border-white/15 rounded-lg p-3.5 hover:bg-white/15 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-md ${s.color} flex items-center justify-center text-base flex-shrink-0`}>
                      <span>{s.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-white text-sm mb-0.5">{t(s.titleKey)}</h3>
                      <p className="text-[10px] text-white/60 leading-relaxed line-clamp-2">{t(s.descKey)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

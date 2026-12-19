'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, MapPin, Plus, Briefcase } from 'lucide-react';
import {
  getJobSectors,
  getAdSettings,
  getPublicJobOffers,
  type JobSector,
  type PublicJobOffer,
} from '@/lib/ads';
import JobOfferCard from '@/components/emploi/JobOfferCard';
import { useLang } from '@/lib/i18n/LanguageContext';

export default function EmploiPage() {
  const { t } = useLang();
  const [sectors, setSectors] = useState<JobSector[]>([]);
  const [offers, setOffers] = useState<PublicJobOffer[]>([]);
  const [depositsOpen, setDepositsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [search, setSearch] = useState('');
  const [activeSector, setActiveSector] = useState<string | null>(null);

  // Chargement initial (secteurs + réglages + offres).
  useEffect(() => {
    (async () => {
      const [s, settings, o] = await Promise.all([
        getJobSectors(),
        getAdSettings(),
        getPublicJobOffers(),
      ]);
      setSectors(s);
      setDepositsOpen(settings.deposits_open);
      setOffers(o);
      setLoading(false);
      setLoadingOffers(false);
    })();
  }, []);

  // Re-filtre (recherche + secteur) avec un petit debounce sur la recherche.
  useEffect(() => {
    const t = setTimeout(async () => {
      setLoadingOffers(true);
      const o = await getPublicJobOffers({
        search,
        sectorSlug: activeSector || undefined,
      });
      setOffers(o);
      setLoadingOffers(false);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, activeSector]);

  const totalOffers = offers.length;

  return (
    <div className="bg-gris-fond min-h-[calc(100vh-200px)]">
      {/* ===== HERO ===== */}
      <section className="relative text-white overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1562564055-71e051d33c19?q=85&w=2400&auto=format&fit=crop"
          alt="Travail au Cambodge"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/88 to-marine-dark/92" />

        <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="text-center md:text-left mb-5">
            <div className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold mb-2">
              {t('emploi.kicker')}
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold leading-[1.1] mb-2">
              {t('emploi.title_1')} <span className="text-ic-or">{t('emploi.title_2')}</span>
            </h1>
            <p className="text-sm text-white/80 max-w-md mx-auto md:mx-0">
              {t('emploi.subtitle')}
            </p>
          </div>

          {/* Recherche */}
          <div className="max-w-2xl mx-auto md:mx-0">
            <div className="bg-white rounded-xl p-2 flex items-center gap-2 shadow-cb-md">
              <Search size={18} className="text-gris-doux ml-2 flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('emploi.search_placeholder')}
                className="flex-1 py-2 text-sm text-ink placeholder:text-gris-doux focus:outline-none bg-transparent"
              />
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-xs text-white/85">
              <MapPin size={13} />
              <span className="font-bold">{t('common.all_cambodia')}</span>
              <span className="opacity-60">·</span>
              <span>{totalOffers} {totalOffers > 1 ? t('emploi.offers_count') : t('emploi.offer_count_one')}</span>
            </div>
          </div>

          {/* Secteurs (chips filtrantes) */}
          <div className="mt-6">
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
              {t('emploi.browse_sectors')}
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveSector(null)}
                className={`text-xs font-bold px-3.5 py-2 rounded-full border transition-all ${
                  activeSector === null
                    ? 'bg-white text-marine border-white'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                }`}
              >
                {t('emploi.all_sectors')}
              </button>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-9 w-24 rounded-full bg-white/10 animate-pulse" />
                  ))
                : sectors.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSector(activeSector === s.slug ? null : s.slug)}
                      className={`text-xs font-bold px-3.5 py-2 rounded-full border transition-all inline-flex items-center gap-1.5 ${
                        activeSector === s.slug
                          ? 'bg-white text-marine border-white'
                          : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                      }`}
                    >
                      <span>{s.icon}</span>
                      {s.name}
                      {s.count ? (
                        <span className={activeSector === s.slug ? 'text-ic-or' : 'text-white/60'}>
                          {s.count}
                        </span>
                      ) : null}
                    </button>
                  ))}
            </div>
          </div>

          {/* Dépôt */}
          <div className="mt-6 flex justify-center md:justify-start">
            {depositsOpen ? (
              <Link
                href="/espace-partenaire/dashboard"
                className="inline-flex items-center gap-2 bg-ic-or text-marine-dark font-extrabold px-5 py-2.5 rounded-full hover:brightness-105 transition-all text-sm shadow-cb-md"
              >
                <Plus size={16} /> {t('emploi.publish_offer')}
              </Link>
            ) : (
              <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 text-white font-bold px-5 py-2.5 rounded-full text-sm">
                <Briefcase size={16} /> {t('emploi.publish_soon')}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== LISTE DES OFFRES ===== */}
      <section className="max-w-wrap mx-auto px-4 md:px-6 py-6">
        {loadingOffers ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl bg-white border border-gris-ligne animate-pulse" />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gris-ligne p-10 text-center">
            <Briefcase size={34} className="text-gris-doux mx-auto mb-3" />
            <p className="text-sm font-bold text-marine mb-1">
              {search || activeSector ? t('emploi.no_match_title') : t('emploi.none_title')}
            </p>
            <p className="text-xs text-gris-texte">
              {search || activeSector ? t('emploi.no_match_text') : t('emploi.none_text')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {offers.map((o) => (
              <JobOfferCard key={o.id} offer={o} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

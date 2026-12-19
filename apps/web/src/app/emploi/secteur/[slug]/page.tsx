'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Briefcase } from 'lucide-react';
import {
  getJobSectors,
  getPublicJobOffers,
  type JobSector,
  type PublicJobOffer,
} from '@/lib/ads';
import JobOfferCard from '@/components/emploi/JobOfferCard';

export default function JobSectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [sector, setSector] = useState<JobSector | null>(null);
  const [offers, setOffers] = useState<PublicJobOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [list, o] = await Promise.all([
        getJobSectors(),
        getPublicJobOffers({ sectorSlug: slug }),
      ]);
      setSector(list.find((s) => s.slug === slug) || null);
      setOffers(o);
      setLoading(false);
    })();
  }, [slug]);

  return (
    <div className="min-h-[calc(100vh-200px)] bg-gris-fond">
      <div className="max-w-wrap mx-auto px-4 py-6">
        <Link href="/emploi" className="inline-flex items-center gap-1.5 text-sm text-gris-texte hover:text-marine mb-4">
          <ArrowLeft size={14} /> Toutes les offres
        </Link>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-lg bg-marine/10 flex items-center justify-center text-xl">
            {sector?.icon || '💼'}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-marine">{sector?.name || 'Secteur'}</h1>
            {!loading && (
              <p className="text-xs text-gris-texte">
                {offers.length} offre{offers.length > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl bg-white border border-gris-ligne animate-pulse" />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gris-ligne p-10 text-center">
            <Briefcase size={30} className="text-gris-doux mx-auto mb-3" />
            <p className="text-sm font-bold text-marine mb-1">Aucune offre dans ce secteur</p>
            <p className="text-xs text-gris-texte">
              Revenez prochainement, de nouvelles offres sont publiées régulièrement.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {offers.map((o) => (
              <JobOfferCard key={o.id} offer={o} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

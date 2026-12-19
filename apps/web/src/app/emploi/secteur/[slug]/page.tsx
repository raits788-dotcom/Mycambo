'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Briefcase } from 'lucide-react';
import { getJobSectors, type JobSector } from '@/lib/ads';

export default function JobSectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [sector, setSector] = useState<JobSector | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJobSectors().then((list) => {
      setSector(list.find((s) => s.slug === slug) || null);
      setLoading(false);
    });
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
          <h1 className="text-xl font-extrabold text-marine">{sector?.name || 'Secteur'}</h1>
        </div>
        <div className="bg-white rounded-xl border border-gris-ligne p-10 text-center">
          <Briefcase size={30} className="text-gris-doux mx-auto mb-3" />
          <p className="text-sm font-bold text-marine mb-1">
            {loading ? 'Chargement…' : 'Aucune offre pour le moment'}
          </p>
          <p className="text-xs text-gris-texte">
            Les offres d&apos;emploi arrivent bientôt sur myCAMBO. Revenez prochainement !
          </p>
        </div>
      </div>
    </div>
  );
}

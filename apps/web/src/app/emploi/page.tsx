'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, MapPin, Plus, Briefcase } from 'lucide-react';
import { getJobSectors, getAdSettings, type JobSector } from '@/lib/ads';

const DOT_COLORS = [
  'bg-ic-bleu', 'bg-ic-orange', 'bg-ic-rose', 'bg-ic-violet', 'bg-ic-cyan', 'bg-ic-vert',
];

export default function EmploiPage() {
  const [sectors, setSectors] = useState<JobSector[]>([]);
  const [depositsOpen, setDepositsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [s, settings] = await Promise.all([getJobSectors(), getAdSettings()]);
      setSectors(s);
      setDepositsOpen(settings.deposits_open);
      setLoading(false);
    })();
  }, []);

  return (
    <section className="relative text-white overflow-hidden min-h-[calc(100vh-200px)]">
      <Image
        src="https://images.unsplash.com/photo-1562564055-71e051d33c19?q=85&w=2400&auto=format&fit=crop"
        alt="Travail au Cambodge"
        fill
        priority
        className="object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/88 to-marine-dark/92" />

      <div className="relative z-10 max-w-wrap mx-auto px-4 md:px-6 py-8 md:py-12">
        <div className="text-center md:text-left mb-6">
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-bold mb-2">
            Emploi
          </div>
          <h1 className="text-2xl md:text-4xl font-extrabold leading-[1.1] mb-2">
            Trouvez votre <span className="text-ic-or">prochain poste.</span>
          </h1>
          <p className="text-sm text-white/80 max-w-md mx-auto md:mx-0">
            Offres d&apos;emploi et de freelance au Cambodge.
          </p>
        </div>

        {/* Recherche */}
        <div className="max-w-2xl mx-auto md:mx-0">
          <div className="bg-white rounded-xl p-2 flex items-center gap-2 shadow-cb-md">
            <Search size={18} className="text-gris-doux ml-2 flex-shrink-0" />
            <input
              type="text"
              placeholder="Serveur, réceptionniste, développeur…"
              className="flex-1 py-2 text-sm text-ink placeholder:text-gris-doux focus:outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-white/85">
            <MapPin size={13} />
            <span className="font-bold">Tout le Cambodge</span>
          </div>
        </div>

        {/* Secteurs (base) */}
        <div className="mt-8">
          <div className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold mb-3">
            Parcourir par secteur
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-lg bg-white/10 animate-pulse" />
                ))
              : sectors.map((s, i) => (
                  <Link
                    key={s.id}
                    href={`/emploi/secteur/${s.slug}`}
                    className="group bg-white/10 backdrop-blur-md border border-white/15 rounded-lg p-3 hover:bg-white/15 hover:-translate-y-0.5 transition-all flex items-center gap-2.5"
                  >
                    <div className={`w-9 h-9 rounded-md ${DOT_COLORS[i % DOT_COLORS.length]} flex items-center justify-center text-base flex-shrink-0`}>
                      <span>{s.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-white text-xs leading-tight truncate">{s.name}</div>
                      <div className="text-[10px] text-white/55">
                        {s.count ? `${s.count} offre${s.count > 1 ? 's' : ''}` : 'Bientôt'}
                      </div>
                    </div>
                  </Link>
                ))}
          </div>
        </div>

        {/* Dépôt — verrouillé */}
        <div className="mt-8 flex justify-center md:justify-start">
          {depositsOpen ? (
            <Link
              href="/emploi/publier"
              className="inline-flex items-center gap-2 bg-ic-or text-marine-dark font-extrabold px-6 py-3 rounded-full hover:brightness-105 transition-all text-sm shadow-cb-md"
            >
              <Plus size={17} /> Publier une offre
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 text-white font-bold px-6 py-3 rounded-full text-sm">
              <Briefcase size={16} /> Publier une offre — bientôt disponible
            </div>
          )}
        </div>
      </div>

      {depositsOpen && (
        <Link
          href="/emploi/publier"
          className="md:hidden fixed bottom-5 right-5 z-20 w-14 h-14 rounded-full bg-ic-or text-marine-dark flex items-center justify-center shadow-cb-lg"
          aria-label="Publier une offre"
        >
          <Plus size={26} />
        </Link>
      )}
    </section>
  );
}

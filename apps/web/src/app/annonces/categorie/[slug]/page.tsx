'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, PackageOpen } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import { getAdCategories, type AdCategory } from '@/lib/ads';

interface Ad {
  id: string;
  title: string;
  price_usd: number | null;
  is_negotiable: boolean;
  city: string | null;
  photos: string[];
  published_at: string | null;
}

export default function AdCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [cat, setCat] = useState<AdCategory | null>(null);
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const cats = await getAdCategories();
      const c = cats.find((x) => x.slug === slug) || null;
      setCat(c);

      if (c) {
        const sb = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        const { data } = await sb
          .from('ads')
          .select('id, title, price_usd, is_negotiable, city, photos, published_at')
          .eq('category_id', c.id)
          .eq('status', 'approved')
          .order('is_boosted', { ascending: false })
          .order('published_at', { ascending: false });
        setAds((data as Ad[]) || []);
      }
      setLoading(false);
    })();
  }, [slug]);

  return (
    <div className="min-h-[calc(100vh-200px)] bg-gris-fond">
      <div className="max-w-wrap mx-auto px-4 py-6">
        <Link href="/annonces" className="inline-flex items-center gap-1.5 text-sm text-gris-texte hover:text-marine mb-4">
          <ArrowLeft size={14} /> Toutes les annonces
        </Link>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-lg bg-marine/10 flex items-center justify-center text-xl">
            {cat?.icon || '🔎'}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-marine">{cat?.name || 'Catégorie'}</h1>
            <p className="text-xs text-gris-texte">
              {loading ? 'Chargement…' : `${ads.length} annonce${ads.length > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {/* Recherche (interface prête) */}
        <div className="bg-white rounded-xl border border-gris-ligne p-2 flex items-center gap-2 mb-5">
          <Search size={16} className="text-gris-doux ml-2" />
          <input
            type="text"
            placeholder={`Rechercher dans ${cat?.name || 'cette catégorie'}…`}
            className="flex-1 py-1.5 text-sm bg-transparent focus:outline-none text-ink"
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-44 rounded-xl bg-white border border-gris-ligne animate-pulse" />
            ))}
          </div>
        ) : ads.length === 0 ? (
          <div className="bg-white rounded-xl border border-gris-ligne p-10 text-center">
            <PackageOpen size={30} className="text-gris-doux mx-auto mb-3" />
            <p className="text-sm font-bold text-marine mb-1">Aucune annonce pour le moment</p>
            <p className="text-xs text-gris-texte">
              Les petites annonces arrivent bientôt sur myCAMBO. Revenez prochainement !
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ads.map((ad) => (
              <div key={ad.id} className="bg-white rounded-xl border border-gris-ligne overflow-hidden">
                <div className="h-28 bg-gris-fond flex items-center justify-center text-gris-doux">
                  {ad.photos?.[0]
                    ? /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={ad.photos[0]} alt={ad.title} className="w-full h-full object-cover" />
                    : <span className="text-2xl">{cat?.icon || '📦'}</span>}
                </div>
                <div className="p-2.5">
                  <div className="font-extrabold text-marine text-sm">
                    {ad.price_usd != null ? `${ad.price_usd} $` : '—'}
                    {ad.is_negotiable && <span className="ml-1 text-[9px] font-bold text-ic-vert">négo.</span>}
                  </div>
                  <div className="text-xs text-gris-texte truncate">{ad.title}</div>
                  {ad.city && <div className="text-[10px] text-gris-doux mt-0.5">📍 {ad.city}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

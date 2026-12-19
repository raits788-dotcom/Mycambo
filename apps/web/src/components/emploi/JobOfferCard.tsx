'use client';

import Link from 'next/link';
import { MapPin, Briefcase } from 'lucide-react';
import type { PublicJobOffer } from '@/lib/ads';

// Couleur du badge selon le type de contrat.
const CONTRACT_STYLES: Record<string, string> = {
  CDI: 'bg-ic-bleu/15 text-ic-bleu',
  CDD: 'bg-ic-orange/15 text-ic-orange',
  Stage: 'bg-ic-vert/15 text-ic-vert',
  Saisonnier: 'bg-ic-violet/15 text-ic-violet',
};

export default function JobOfferCard({ offer }: { offer: PublicJobOffer }) {
  const contractStyle = offer.contract_type
    ? CONTRACT_STYLES[offer.contract_type] || 'bg-gris-fond text-gris-texte'
    : '';

  return (
    <Link
      href={`/emploi/${offer.id}`}
      className="block bg-white border border-gris-ligne rounded-xl p-4 hover:border-marine/40 hover:shadow-cb-sm transition-all relative"
    >
      {offer.contract_type && (
        <span className={`absolute top-4 right-4 text-[10px] font-extrabold px-2.5 py-1 rounded-full ${contractStyle}`}>
          {offer.contract_type}
        </span>
      )}

      <div className="flex items-center gap-3 mb-2.5 pr-16">
        <div
          className="w-11 h-11 rounded-lg flex items-center justify-center text-lg flex-shrink-0 overflow-hidden"
          style={{ backgroundColor: (offer.category_color || '#1e2a5a') + '18' }}
        >
          {offer.business_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={offer.business_photo} alt="" className="w-full h-full object-cover" />
          ) : (
            <span>{offer.category_icon || '💼'}</span>
          )}
        </div>
        <div className="min-w-0">
          <div className="font-extrabold text-marine text-sm leading-tight">{offer.title}</div>
          <div className="text-xs text-gris-texte truncate">
            {offer.business_name}
            {offer.business_city ? ` · ${offer.business_city}` : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap text-[11px] text-gris-texte mb-2.5">
        {offer.location && (
          <span className="inline-flex items-center gap-1 bg-gris-fond px-2 py-1 rounded-md">
            <MapPin size={11} /> {offer.location}
          </span>
        )}
        {offer.sector_name && (
          <span className="inline-flex items-center gap-1 bg-gris-fond px-2 py-1 rounded-md">
            {offer.sector_icon} {offer.sector_name}
          </span>
        )}
      </div>

      {offer.description && (
        <p className="text-xs text-gris-texte leading-relaxed line-clamp-2 mb-3">
          {offer.description}
        </p>
      )}

      <div className="flex items-center justify-between">
        <span className="text-sm font-extrabold text-ic-vert">
          {offer.salary || <span className="text-gris-doux font-bold text-xs">Salaire à négocier</span>}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-marine">
          <Briefcase size={13} /> Voir &amp; postuler →
        </span>
      </div>
    </Link>
  );
}

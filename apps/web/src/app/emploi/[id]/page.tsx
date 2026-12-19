'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
  Building2,
  MessageCircle,
} from 'lucide-react';
import { getPublicJobOffer, type PublicJobOffer } from '@/lib/ads';
import ApplyModal from '@/components/emploi/ApplyModal';
import ShareOffer from '@/components/emploi/ShareOffer';
import { useLang } from '@/lib/i18n/LanguageContext';

const DATE_LOCALE: Record<string, string> = { fr: 'fr-FR', en: 'en-US', kh: 'km-KH' };

function formatDate(value: string | null, locale: string): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function JobOfferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, lang } = useLang();
  const [offer, setOffer] = useState<PublicJobOffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);

  useEffect(() => {
    getPublicJobOffer(id).then((o) => {
      setOffer(o);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-200px)] bg-gris-fond flex items-center justify-center">
        <p className="text-sm text-gris-texte">{t('common.loading')}</p>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-[calc(100vh-200px)] bg-gris-fond">
        <div className="max-w-wrap mx-auto px-4 py-10 text-center">
          <Briefcase size={34} className="text-gris-doux mx-auto mb-3" />
          <p className="text-sm font-bold text-marine mb-2">{t('emploi.not_found')}</p>
          <p className="text-xs text-gris-texte mb-5">
            {t('emploi.not_found_text')}
          </p>
          <Link href="/emploi" className="inline-flex items-center gap-1.5 text-sm font-bold text-marine">
            <ArrowLeft size={14} /> {t('emploi.back_to_offers')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-200px)] bg-gris-fond pb-24 md:pb-6">
      {/* HERO */}
      <section className="bg-gradient-to-br from-marine via-marine to-marine-dark text-white">
        <div className="max-w-wrap mx-auto px-4 md:px-6 py-6">
          <Link href="/emploi" className="inline-flex items-center gap-1.5 text-xs text-white/80 hover:text-white mb-4">
            <ArrowLeft size={13} /> {t('emploi.back_to_offers')}
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 overflow-hidden bg-white/15"
            >
              {offer.business_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={offer.business_photo} alt="" className="w-full h-full object-cover" />
              ) : (
                <span>{offer.category_icon || '💼'}</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-extrabold leading-tight">{offer.title}</h1>
              <div className="text-sm text-white/85">
                {offer.business_name}
                {offer.business_city ? ` · ${offer.business_city}` : ''}
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {offer.is_urgent && (
              <span className="text-[11px] font-bold bg-rouge-khmer px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                ⚡ {t('emploi.urgent')}
              </span>
            )}
            {offer.contract_type && (
              <span className="text-[11px] font-bold bg-white/15 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                <Briefcase size={12} /> {offer.contract_type}
              </span>
            )}
            {offer.location && (
              <span className="text-[11px] font-bold bg-white/15 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                <MapPin size={12} /> {offer.location}
              </span>
            )}
            {offer.salary && (
              <span className="text-[11px] font-bold bg-white/15 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                <DollarSign size={12} /> {offer.salary}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* CORPS */}
      <section className="max-w-wrap mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Infos clés */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <InfoBox icon={<Briefcase size={15} />} label={t('emploi.contract')} value={offer.contract_type || '—'} />
          <InfoBox icon={<MapPin size={15} />} label={t('emploi.location')} value={offer.location || offer.business_city || '—'} />
          <InfoBox icon={<DollarSign size={15} />} label={t('emploi.salary')} value={offer.salary || t('emploi.salary_tbd')} />
          <InfoBox icon={<Calendar size={15} />} label={t('emploi.published_on')} value={formatDate(offer.published_at, DATE_LOCALE[lang]) || '—'} />
        </div>

        {/* Description */}
        {offer.description && (
          <div className="bg-white rounded-xl border border-gris-ligne p-5">
            <h2 className="text-sm font-extrabold text-marine mb-2 flex items-center gap-2">
              <Briefcase size={15} /> {t('emploi.the_job')}
            </h2>
            <p className="text-sm text-gris-texte leading-relaxed whitespace-pre-line">
              {offer.description}
            </p>
          </div>
        )}

        {/* L'établissement */}
        <div className="bg-white rounded-xl border border-gris-ligne p-5">
          <h2 className="text-sm font-extrabold text-marine mb-2 flex items-center gap-2">
            <Building2 size={15} /> {t('emploi.the_establishment')}
          </h2>
          <p className="text-sm text-gris-texte leading-relaxed mb-3">
            {t('emploi.offer_published_by')} <span className="font-bold text-marine">{offer.business_name}</span>
            {offer.sector_name ? ` · ${t('emploi.sector')} ${offer.sector_name}` : ''}.
          </p>
          <Link
            href={`/commerce/${offer.business_slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-marine hover:underline"
          >
            {t('emploi.see_establishment')} →
          </Link>
        </div>

        {/* Partage */}
        <div className="bg-white rounded-xl border border-gris-ligne p-4">
          <ShareOffer title={offer.title} business={offer.business_name} />
        </div>

        {/* Boutons (desktop) */}
        <div className="hidden md:flex gap-3">
          <Link
            href={`/commerce/${offer.business_slug}`}
            className="flex-1 text-center text-sm font-bold text-marine bg-white border border-gris-ligne px-5 py-3 rounded-full hover:border-marine/40 transition-all inline-flex items-center justify-center gap-2"
          >
            <MessageCircle size={16} /> {t('emploi.contact_establishment')}
          </Link>
          <button
            type="button"
            onClick={() => setShowApply(true)}
            className="flex-1 text-center text-sm font-extrabold text-white bg-marine px-5 py-3 rounded-full hover:bg-marine-dark transition-all"
          >
            {t('emploi.apply_now')}
          </button>
        </div>
      </section>

      {/* Barre d'action fixe (mobile) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-gris-ligne p-3 flex gap-2">
        <Link
          href={`/commerce/${offer.business_slug}`}
          className="flex-1 text-center text-sm font-bold text-marine bg-white border border-gris-ligne py-2.5 rounded-full inline-flex items-center justify-center gap-1.5"
        >
          <MessageCircle size={15} /> {t('common.contact')}
        </Link>
        <button
          type="button"
          onClick={() => setShowApply(true)}
          className="flex-1 text-center text-sm font-extrabold text-white bg-marine py-2.5 rounded-full"
        >
          {t('emploi.apply')}
        </button>
      </div>

      {showApply && (
        <ApplyModal
          offer={offer}
          onClose={() => setShowApply(false)}
        />
      )}
    </div>
  );
}

function InfoBox({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gris-ligne p-3">
      <div className="flex items-center gap-1.5 text-gris-doux mb-1">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-sm font-bold text-marine truncate">{value}</div>
    </div>
  );
}

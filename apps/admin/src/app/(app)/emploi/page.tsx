'use client';

import { useEffect, useState } from 'react';
import { Briefcase, Loader2, PackageOpen, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { getPartnerJobOffers, setJobOfferActive } from '@/lib/services';

const TABS = ['active', 'inactive', 'all'] as const;
const TAB_LABELS: Record<string, string> = { active: 'En ligne', inactive: 'Masquées', all: 'Toutes' };

function formatDate(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function AdminEmploiPage() {
  const [offers, setOffers] = useState<any[]>([]);
  const [tab, setTab] = useState<'active' | 'inactive' | 'all'>('active');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const reload = async () => {
    setLoading(true);
    setOffers(await getPartnerJobOffers(tab));
    setLoading(false);
  };
  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [tab]);

  const toggle = async (id: string, next: boolean) => {
    if (!next && !confirm('Masquer cette offre du public ?')) return;
    setProcessing(id);
    try {
      await setJobOfferActive(id, next);
      await reload();
    } catch (e) { alert('Erreur : ' + (e as Error).message); }
    setProcessing(null);
  };

  return (
    <>
      <div className="flex items-center gap-2 mb-1">
        <Briefcase size={20} className="text-marine" />
        <h1 className="text-2xl font-extrabold text-marine">Offres d&apos;emploi</h1>
      </div>
      <p className="text-sm text-gris-texte mb-6">
        Offres publiées par les partenaires (publication directe). Supervision et masquage en cas d&apos;abus.
      </p>

      {/* Onglets */}
      <div className="flex gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={'text-xs font-bold px-4 py-2 rounded-full transition-colors ' +
              (tab === t ? 'bg-marine text-white' : 'bg-white border border-gris-ligne text-gris-texte hover:border-marine')}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gris-ligne overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><Loader2 size={22} className="animate-spin text-marine mx-auto" /></div>
        ) : offers.length === 0 ? (
          <div className="p-12 text-center">
            <PackageOpen size={28} className="text-gris-doux mx-auto mb-3" />
            <p className="text-sm text-gris-texte">
              Aucune offre {tab === 'active' ? 'en ligne' : tab === 'inactive' ? 'masquée' : ''}.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gris-fond text-gris-texte text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3 font-bold">Poste</th>
                <th className="text-left px-3 py-3 font-bold">Établissement</th>
                <th className="text-left px-3 py-3 font-bold">Secteur</th>
                <th className="text-left px-3 py-3 font-bold">Contrat</th>
                <th className="text-left px-3 py-3 font-bold">Publiée le</th>
                <th className="text-left px-3 py-3 font-bold">Statut</th>
                <th className="text-right px-4 py-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-ligne">
              {offers.map((o) => (
                <tr key={o.id} className="hover:bg-gris-fond/50">
                  <td className="px-4 py-3 font-bold text-marine">{o.title}</td>
                  <td className="px-3 py-3 text-gris-texte">
                    <div className="flex items-center gap-1.5">
                      <span>{o.business?.name || '—'}</span>
                      {o.business?.slug && (
                        <a href={`https://dev.mycambo.net/commerce/${o.business.slug}`} target="_blank" rel="noreferrer"
                          className="text-marine/60 hover:text-marine" title="Voir la fiche">
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                    {o.business?.city && <div className="text-[11px] text-gris-doux">{o.business.city}</div>}
                  </td>
                  <td className="px-3 py-3 text-gris-texte">
                    {o.sector ? `${o.sector.icon || ''} ${o.sector.name}` : '—'}
                  </td>
                  <td className="px-3 py-3 text-gris-texte">{o.contract_type || '—'}</td>
                  <td className="px-3 py-3 text-gris-texte">{formatDate(o.published_at || o.created_at)}</td>
                  <td className="px-3 py-3">
                    <span className={'inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ' +
                      (o.is_active ? 'bg-green-100 text-green-700' : 'bg-gris-fond text-gris-doux')}>
                      {o.is_active ? 'En ligne' : 'Masquée'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => toggle(o.id, !o.is_active)}
                        disabled={processing === o.id}
                        className={'w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-50 ' +
                          (o.is_active ? 'text-gris-doux hover:bg-gris-fond' : 'text-green-600 hover:bg-green-100')}
                        title={o.is_active ? 'Masquer' : 'Remettre en ligne'}
                      >
                        {processing === o.id ? <Loader2 size={14} className="animate-spin" />
                          : o.is_active ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

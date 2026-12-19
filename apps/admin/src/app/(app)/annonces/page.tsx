'use client';

import { useEffect, useState } from 'react';
import { Megaphone, Check, X, Loader2, Lock, Unlock, PackageOpen } from 'lucide-react';
import { getAds, updateAdStatus, getAdSettings, updateAdSettings } from '@/lib/services';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-gris-fond text-gris-texte',
  pending: 'bg-orange-100 text-orange-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  expired: 'bg-gris-fond text-gris-doux',
  sold: 'bg-blue-100 text-blue-700',
};
const STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon', pending: 'En attente', approved: 'Publiée',
  rejected: 'Refusée', expired: 'Expirée', sold: 'Vendue',
};
const TABS = ['pending', 'approved', 'all'] as const;
const TAB_LABELS: Record<string, string> = { pending: 'En attente', approved: 'Publiées', all: 'Toutes' };

export default function AdminAnnoncesPage() {
  const [ads, setAds] = useState<any[]>([]);
  const [tab, setTab] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [depositsOpen, setDepositsOpen] = useState(false);
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);
  const [togglingDeposits, setTogglingDeposits] = useState(false);

  const reload = async () => {
    setLoading(true);
    const [list, settings] = await Promise.all([getAds(tab), getAdSettings()]);
    setAds(list);
    setDepositsOpen(!!settings.deposits_open);
    setPaymentsEnabled(!!settings.payments_enabled);
    setLoading(false);
  };
  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [tab]);

  const toggleDeposits = async () => {
    setTogglingDeposits(true);
    try {
      await updateAdSettings({ deposits_open: !depositsOpen });
      setDepositsOpen((v) => !v);
    } catch (e) { alert('Erreur : ' + (e as Error).message); }
    setTogglingDeposits(false);
  };

  const act = async (id: string, status: string) => {
    let reason: string | undefined;
    if (status === 'rejected') {
      reason = prompt('Motif du refus (optionnel) :') || '';
    }
    setProcessing(id);
    try {
      await updateAdStatus(id, status, reason);
      await reload();
    } catch (e) { alert('Erreur : ' + (e as Error).message); }
    setProcessing(null);
  };

  return (
    <>
      <div className="flex items-center gap-2 mb-1">
        <Megaphone size={20} className="text-marine" />
        <h1 className="text-2xl font-extrabold text-marine">Annonces</h1>
      </div>
      <p className="text-sm text-gris-texte mb-6">
        Modération des petites annonces. Rien n&apos;est public sans validation.
      </p>

      {/* Interrupteur global — dépôt ouvert / fermé */}
      <div className="bg-white rounded-xl border border-gris-ligne p-4 mb-6 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className={'w-10 h-10 rounded-lg flex items-center justify-center ' + (depositsOpen ? 'bg-green-100 text-green-700' : 'bg-gris-fond text-gris-doux')}>
            {depositsOpen ? <Unlock size={18} /> : <Lock size={18} />}
          </div>
          <div>
            <div className="font-bold text-marine text-sm">
              Dépôt d&apos;annonces : {depositsOpen ? 'OUVERT' : 'FERMÉ'}
            </div>
            <div className="text-xs text-gris-texte">
              {depositsOpen
                ? 'Les visiteurs peuvent déposer des annonces.'
                : 'Verrouillé — la page publique affiche « Bientôt disponible ». Paiement Wing : ' + (paymentsEnabled ? 'actif' : 'inactif') + '.'}
            </div>
          </div>
        </div>
        <button
          onClick={toggleDeposits}
          disabled={togglingDeposits}
          className={'text-sm font-bold px-4 py-2 rounded-full transition-colors disabled:opacity-50 ' +
            (depositsOpen ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-marine text-white hover:bg-marine-dark')}
        >
          {togglingDeposits ? <Loader2 size={15} className="animate-spin" /> : (depositsOpen ? 'Fermer le dépôt' : 'Ouvrir le dépôt')}
        </button>
      </div>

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
        ) : ads.length === 0 ? (
          <div className="p-12 text-center">
            <PackageOpen size={28} className="text-gris-doux mx-auto mb-3" />
            <p className="text-sm text-gris-texte">Aucune annonce {tab === 'pending' ? 'en attente' : tab === 'approved' ? 'publiée' : ''}.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gris-fond text-gris-texte text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3 font-bold">Annonce</th>
                <th className="text-left px-3 py-3 font-bold">Catégorie</th>
                <th className="text-left px-3 py-3 font-bold">Prix</th>
                <th className="text-left px-3 py-3 font-bold">Ville</th>
                <th className="text-left px-3 py-3 font-bold">Statut</th>
                <th className="text-right px-4 py-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-ligne">
              {ads.map((ad) => (
                <tr key={ad.id} className="hover:bg-gris-fond/50">
                  <td className="px-4 py-3 font-bold text-marine">{ad.title}</td>
                  <td className="px-3 py-3 text-gris-texte">{ad.ad_categories?.icon} {ad.ad_categories?.name || '—'}</td>
                  <td className="px-3 py-3 text-gris-texte">{ad.price_usd != null ? `${ad.price_usd} $` : '—'}</td>
                  <td className="px-3 py-3 text-gris-texte">{ad.city || '—'}</td>
                  <td className="px-3 py-3">
                    <span className={'inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ' + (STATUS_STYLES[ad.status] || '')}>
                      {STATUS_LABELS[ad.status] || ad.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {ad.status !== 'approved' && (
                        <button onClick={() => act(ad.id, 'approved')} disabled={processing === ad.id}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-green-600 hover:bg-green-100 disabled:opacity-50" title="Publier">
                          {processing === ad.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={15} />}
                        </button>
                      )}
                      {ad.status !== 'rejected' && (
                        <button onClick={() => act(ad.id, 'rejected')} disabled={processing === ad.id}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-100 disabled:opacity-50" title="Refuser">
                          <X size={15} />
                        </button>
                      )}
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

'use client';

import { useEffect, useState } from 'react';
import { ScrollText, Loader2, LogIn, Activity, Search, Monitor, Smartphone, Tablet, CheckCircle2, XCircle } from 'lucide-react';
import { getLoginLogs, getPartnerActivity } from '@/lib/services';

type TabId = 'connexions' | 'activite';

function formatDate(v: string | null): string {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// Icône d'appareil à partir du user-agent.
function DeviceIcon({ ua }: { ua: string | null }) {
  const s = (ua || '').toLowerCase();
  if (/tablet|ipad/.test(s)) return <Tablet size={14} className="text-gris-doux" />;
  if (/mobile|android|iphone/.test(s)) return <Smartphone size={14} className="text-gris-doux" />;
  return <Monitor size={14} className="text-gris-doux" />;
}

// Libellé lisible d'une action d'audit.
const ACTION_LABELS: Record<string, string> = {
  login: 'Connexion',
  logout: 'Déconnexion',
  update_business: 'Modification de fiche',
  create_business: 'Création d’établissement',
  delete_business: 'Suppression d’établissement',
  submit_verification: 'Dossier de vérification soumis',
  create_job_offer: 'Offre d’emploi publiée',
  update_profile: 'Modification de profil',
};

export default function LogsPage() {
  const [tab, setTab] = useState<TabId>('connexions');
  const [logins, setLogins] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [onlyFailed, setOnlyFailed] = useState(false);

  const reload = async () => {
    setLoading(true);
    if (tab === 'connexions') {
      setLogins(await getLoginLogs({ search, onlyFailed }));
    } else {
      setActivity(await getPartnerActivity({ search }));
    }
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(reload, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, search, onlyFailed]);

  return (
    <>
      <div className="flex items-center gap-2 mb-1">
        <ScrollText size={20} className="text-marine" />
        <h1 className="text-2xl font-extrabold text-marine">Logs &amp; audit</h1>
      </div>
      <p className="text-sm text-gris-texte mb-6">
        Traçabilité des connexions et de l&apos;activité des partenaires.
      </p>

      {/* Onglets */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('connexions')}
          className={'inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-full transition-colors ' +
            (tab === 'connexions' ? 'bg-marine text-white' : 'bg-white border border-gris-ligne text-gris-texte hover:border-marine')}
        >
          <LogIn size={13} /> Connexions
        </button>
        <button
          onClick={() => setTab('activite')}
          className={'inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-full transition-colors ' +
            (tab === 'activite' ? 'bg-marine text-white' : 'bg-white border border-gris-ligne text-gris-texte hover:border-marine')}
        >
          <Activity size={13} /> Activité partenaires
        </button>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'connexions' ? 'Rechercher un email…' : 'Rechercher une action…'}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gris-ligne rounded-lg focus:outline-none focus:border-marine bg-white"
          />
        </div>
        {tab === 'connexions' && (
          <label className="flex items-center gap-2 text-xs font-bold text-gris-texte cursor-pointer">
            <input type="checkbox" checked={onlyFailed} onChange={(e) => setOnlyFailed(e.target.checked)} className="w-4 h-4 accent-marine" />
            Échecs uniquement
          </label>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gris-ligne overflow-hidden">
        {loading ? (
          <div className="p-12 text-center"><Loader2 size={22} className="animate-spin text-marine mx-auto" /></div>
        ) : tab === 'connexions' ? (
          logins.length === 0 ? (
            <Empty text="Aucune connexion enregistrée." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gris-fond text-gris-texte text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3 font-bold">Email</th>
                  <th className="text-left px-3 py-3 font-bold">Résultat</th>
                  <th className="text-left px-3 py-3 font-bold">Appareil</th>
                  <th className="text-left px-3 py-3 font-bold">IP</th>
                  <th className="text-left px-4 py-3 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gris-ligne">
                {logins.map((l) => (
                  <tr key={l.id} className="hover:bg-gris-fond/50">
                    <td className="px-4 py-3 font-bold text-marine">{l.email || '—'}</td>
                    <td className="px-3 py-3">
                      {l.success ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700"><CheckCircle2 size={13} /> Succès</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600"><XCircle size={13} /> Échec</span>
                      )}
                    </td>
                    <td className="px-3 py-3"><DeviceIcon ua={l.user_agent} /></td>
                    <td className="px-3 py-3 text-gris-texte font-mono text-xs">{l.ip || '—'}</td>
                    <td className="px-4 py-3 text-gris-texte">{formatDate(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : activity.length === 0 ? (
          <Empty text="Aucune activité partenaire enregistrée." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gris-fond text-gris-texte text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3 font-bold">Action</th>
                <th className="text-left px-3 py-3 font-bold">Cible</th>
                <th className="text-left px-3 py-3 font-bold">IP</th>
                <th className="text-left px-4 py-3 font-bold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-ligne">
              {activity.map((a) => (
                <tr key={a.id} className="hover:bg-gris-fond/50">
                  <td className="px-4 py-3 font-bold text-marine">{ACTION_LABELS[a.action] || a.action}</td>
                  <td className="px-3 py-3 text-gris-texte">
                    {a.entity_type || '—'}
                    {a.entity_id && <span className="text-gris-doux text-xs"> · {String(a.entity_id).slice(0, 8)}</span>}
                  </td>
                  <td className="px-3 py-3 text-gris-texte font-mono text-xs">{a.ip || '—'}</td>
                  <td className="px-4 py-3 text-gris-texte">{formatDate(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="p-12 text-center">
      <ScrollText size={28} className="text-gris-doux mx-auto mb-3" />
      <p className="text-sm text-gris-texte">{text}</p>
    </div>
  );
}

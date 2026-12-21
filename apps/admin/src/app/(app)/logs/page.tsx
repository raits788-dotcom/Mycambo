'use client';

import { useEffect, useState, Fragment } from 'react';
import { ScrollText, Loader2, LogIn, Activity, Search, Monitor, Smartphone, Tablet, CheckCircle2, XCircle, Send, ChevronDown } from 'lucide-react';
import { getLoginLogs, getPartnerActivity, getBulkActionLogs } from '@/lib/services';

type TabId = 'connexions' | 'activite' | 'envois';

const BULK_LABELS: Record<string, string> = {
  bulk_send_access: 'Envoi d’accès en masse (Tenants)',
  bulk_remind_verification: 'Relance vérifications en masse',
};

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
  const [bulks, setBulks] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [onlyFailed, setOnlyFailed] = useState(false);

  const reload = async () => {
    setLoading(true);
    if (tab === 'connexions') {
      setLogins(await getLoginLogs({ search, onlyFailed }));
    } else if (tab === 'activite') {
      setActivity(await getPartnerActivity({ search }));
    } else {
      setBulks(await getBulkActionLogs());
    }
    setLoading(false);
  };

  const toggleRow = (id: string) =>
    setExpanded((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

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
        Traçabilité des connexions, de l&apos;activité des partenaires et des envois en masse.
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
        <button
          onClick={() => setTab('envois')}
          className={'inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-full transition-colors ' +
            (tab === 'envois' ? 'bg-marine text-white' : 'bg-white border border-gris-ligne text-gris-texte hover:border-marine')}
        >
          <Send size={13} /> Envois en masse
        </button>
      </div>

      {/* Filtres (pas sur l'onglet envois) */}
      {tab !== 'envois' && (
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
      )}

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
        ) : tab === 'activite' ? (
          activity.length === 0 ? (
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
          )
        ) : bulks.length === 0 ? (
          <Empty text="Aucun envoi en masse enregistré." />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gris-fond text-gris-texte text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3 font-bold">Opération</th>
                <th className="text-left px-3 py-3 font-bold">Résultat</th>
                <th className="text-left px-4 py-3 font-bold">Date</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-ligne">
              {bulks.map((b) => {
                const c = b.changes || {};
                const failures: any[] = Array.isArray(c.failures) ? c.failures : [];
                const hasFail = (c.failed ?? 0) > 0;
                const open = expanded.has(b.id);
                return (
                  <Fragment key={b.id}>
                    <tr
                      className={'hover:bg-gris-fond/50 ' + (hasFail ? 'cursor-pointer' : '')}
                      onClick={() => hasFail && toggleRow(b.id)}
                    >
                      <td className="px-4 py-3 font-bold text-marine">{BULK_LABELS[b.action] || b.action}</td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700">
                          <CheckCircle2 size={13} /> {c.ok ?? 0}/{c.total ?? 0}
                        </span>
                        {hasFail && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 ml-2">
                            <XCircle size={13} /> {c.failed} échec{c.failed > 1 ? 's' : ''}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gris-texte">{formatDate(b.created_at)}</td>
                      <td className="px-3 py-3 text-right">
                        {hasFail && <ChevronDown size={15} className={'text-gris-doux transition-transform ' + (open ? 'rotate-180' : '')} />}
                      </td>
                    </tr>
                    {open && hasFail && (
                      <tr className="bg-red-50/40">
                        <td colSpan={4} className="px-6 py-3">
                          <p className="text-xs font-bold text-red-700 mb-2">Destinataires en échec :</p>
                          <ul className="space-y-1">
                            {failures.map((f, i) => (
                              <li key={i} className="text-xs text-gris-texte flex items-center gap-2">
                                <span className="font-mono text-marine">{f.email}</span>
                                <span className="text-red-600">— {f.error}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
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

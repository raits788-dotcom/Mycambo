'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search, Plus, Filter, Eye, Shield, KeyRound, Building2,
  MoreHorizontal, Loader2, Trash2, Award, Send,
} from 'lucide-react';
import { getTenants, deleteTenant, resendPartnerAccess, logBulkAction, VERIFICATION_LEVELS, type VerificationLevel } from '@/lib/services';
import CreateTenantModal from '@/components/CreateTenantModal';

interface Tenant {
  id: string;
  name: string;
  email: string;
  city: string | null;
  status: 'pending' | 'active' | 'suspended';
  verification_level: VerificationLevel;
  created_at: string;
  plans: { name: string } | null;
  establishments_count?: number;
  establishments_published?: number;
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  pending: 'bg-orange-100 text-orange-700',
  suspended: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Actif',
  pending: 'En attente',
  suspended: 'Suspendu',
};

const PLAN_COLORS: Record<string, string> = {
  Découverte: 'bg-gris-fond text-gris-texte',
  Essentiel: 'bg-blue-100 text-blue-700',
  Pro: 'bg-purple-100 text-purple-700',
  Business: 'bg-orange-100 text-orange-700',
  Entreprise: 'bg-red-100 text-red-700',
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Tenant['status']>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | VerificationLevel>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  // Sélection multiple pour l'envoi des accès en masse.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkSending, setBulkSending] = useState(false);

  const reload = async () => {
    setLoading(true);
    const data = await getTenants();
    setTenants(data as Tenant[]);
    setLoading(false);
  };

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  useEffect(() => {
    reload();
  }, []);

  const handleDelete = async (tenant: Tenant) => {
    if (!confirm(`Supprimer définitivement "${tenant.name}" ?\n\nTous ses établissements seront aussi supprimés. Cette action est irréversible.`)) return;
    setDeleting(tenant.id);
    try {
      await deleteTenant(tenant.id);
      await reload();
    } catch (err) {
      alert('Erreur : ' + (err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const filtered = tenants.filter((t) => {
    const matchSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase()) ||
      (t.city || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchLevel = levelFilter === 'all' || t.verification_level === levelFilter;
    return matchSearch && matchStatus && matchLevel;
  });

  const toggleSelectAll = () =>
    setSelectedIds((prev) =>
      prev.size === filtered.length ? new Set() : new Set(filtered.map((t) => t.id))
    );

  // Envoi des accès en masse : renvoie un lien magique à chaque tenant sélectionné.
  const handleBulkAccess = async () => {
    const targets = filtered.filter((t) => selectedIds.has(t.id));
    if (targets.length === 0) return;
    if (!confirm(`Envoyer l'accès à ${targets.length} partenaire(s) sélectionné(s) ?`)) return;
    setBulkSending(true);
    const results: { email: string; ok: boolean; error?: string }[] = [];
    for (const t of targets) {
      try {
        await resendPartnerAccess(t.id, t.email);
        results.push({ email: t.email, ok: true });
      } catch (e) {
        results.push({ email: t.email, ok: false, error: e instanceof Error ? e.message : 'ERREUR' });
      }
    }
    // Trace l'opération dans les logs (consultable dans Logs & audit).
    await logBulkAction('bulk_send_access', results);
    setBulkSending(false);
    setSelectedIds(new Set());

    const ok = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok);
    if (failed.length === 0) {
      alert(`✅ ${ok}/${targets.length} accès envoyés avec succès.`);
    } else {
      const detail = failed.map((f) => `• ${f.email} — ${f.error}`).join('\n');
      alert(`⚠️ ${ok}/${targets.length} accès envoyés.\n\n${failed.length} échec(s) :\n${detail}\n\n(Détail aussi disponible dans Logs & audit.)`);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-marine mb-1">
            Tenants
          </h1>
          <p className="text-sm text-gris-texte">
            {loading
              ? 'Chargement...'
              : `${tenants.length} partenaires · ${tenants.filter((t) => t.status === 'active').length} actifs`}
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-marine text-white font-bold text-sm px-4 py-2.5 rounded-full hover:bg-marine-dark transition-colors"
        >
          <Plus size={15} />
          Nouveau tenant
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gris-ligne p-4 mb-5 flex flex-wrap gap-3 items-center shadow-cb-sm">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
          <input
            type="text"
            placeholder="Rechercher par nom, email, ville..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gris-doux" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="text-sm rounded-lg border border-gris-ligne px-3 py-2.5 focus:border-marine focus:outline-none"
          >
            <option value="all">Tous statuts</option>
            <option value="active">Actif</option>
            <option value="pending">En attente</option>
            <option value="suspended">Suspendu</option>
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
            className="text-sm rounded-lg border border-gris-ligne px-3 py-2.5 focus:border-marine focus:outline-none"
          >
            <option value="all">Tous niveaux</option>
            <option value="inscrit">Inscrit</option>
            <option value="verifie">Vérifié (Bronze)</option>
            <option value="premium">Premium (Silver)</option>
            <option value="exception">Exception (Gold)</option>
            <option value="legende">Légende (Platine)</option>
          </select>
        </div>
      </div>

      {/* Barre d'envoi en masse */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between bg-marine text-white rounded-xl px-4 py-2.5 mb-3">
          <span className="text-xs font-bold">{selectedIds.size} partenaire(s) sélectionné(s)</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-bold text-white/80 hover:text-white px-3 py-1.5"
            >
              Annuler
            </button>
            <button
              onClick={handleBulkAccess}
              disabled={bulkSending}
              className="flex items-center gap-2 bg-white text-marine font-bold text-xs px-4 py-2 rounded-full hover:bg-white/90 disabled:opacity-50"
            >
              {bulkSending ? (
                <><Loader2 size={12} className="animate-spin" /> Envoi…</>
              ) : (
                <><Send size={12} /> Envoyer les accès</>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gris-ligne overflow-hidden shadow-cb-sm">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 size={24} className="text-marine animate-spin mx-auto mb-3" />
            <p className="text-sm text-gris-texte">Chargement des tenants...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gris-fond text-gris-texte text-xs uppercase tracking-wider">
              <tr>
                <th className="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === filtered.length && filtered.length > 0}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-marine align-middle"
                  />
                </th>
                <th className="text-left px-5 py-3 font-bold">Partenaire</th>
                <th className="text-left px-3 py-3 font-bold">Niveau</th>
                <th className="text-left px-3 py-3 font-bold">Établissements</th>
                <th className="text-left px-3 py-3 font-bold">Ville</th>
                <th className="text-left px-3 py-3 font-bold">Formule</th>
                <th className="text-left px-3 py-3 font-bold">Statut</th>
                <th className="text-right px-5 py-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gris-ligne">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gris-texte">
                    Aucun tenant ne correspond à ces filtres.
                  </td>
                </tr>
              ) : (
                filtered.map((tenant) => {
                  const levelConfig = VERIFICATION_LEVELS[tenant.verification_level || 'inscrit'];
                  return (
                    <tr key={tenant.id} className="hover:bg-gris-fond/50 transition-colors">
                      <td className="px-3 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(tenant.id)}
                          onChange={() => toggleSelect(tenant.id)}
                          className="w-4 h-4 accent-marine align-middle"
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-marine/10 text-marine flex items-center justify-center flex-shrink-0">
                            <Building2 size={16} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-marine truncate">{tenant.name}</div>
                            <div className="text-xs text-gris-texte truncate">{tenant.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ' + levelConfig.bg + ' ' + levelConfig.text}
                        >
                          <Award size={10} />
                          {levelConfig.badge}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        {(() => {
                          const total = tenant.establishments_count ?? 0;
                          const pub = tenant.establishments_published ?? 0;
                          const pending = total - pub;
                          const detail = total === 0
                            ? 'aucun'
                            : [pub > 0 ? `${pub} publié${pub > 1 ? 's' : ''}` : null,
                               pending > 0 ? `${pending} en attente` : null].filter(Boolean).join(' · ');
                          return (
                            <Link
                              href={'/tenants/' + tenant.id}
                              className="inline-flex items-center gap-2 group"
                              title="Voir les établissements de ce tenant"
                            >
                              <span className={'font-extrabold text-base ' + (total === 0 ? 'text-gris-doux' : 'text-marine group-hover:underline')}>
                                {total}
                              </span>
                              <Building2 size={13} className="text-gris-doux" />
                              <span className="text-[10px] text-gris-doux">{detail}</span>
                            </Link>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-4 text-gris-texte">{tenant.city || '—'}</td>
                      <td className="px-3 py-4">
                        <span className={'inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ' + (PLAN_COLORS[tenant.plans?.name || ''] || 'bg-gris-fond text-gris-texte')}>
                          {tenant.plans?.name || 'Aucune'}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <span className={'inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ' + STATUS_STYLES[tenant.status]}>
                          {STATUS_LABELS[tenant.status]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={'/tenants/' + tenant.id}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-gris-texte hover:bg-marine/10 hover:text-marine transition-colors"
                            title="Voir"
                          >
                            <Eye size={14} />
                          </Link>
                          <Link
                            href={'/tenants/' + tenant.id}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-gris-texte hover:bg-purple-100 hover:text-purple-700 transition-colors"
                            title="Impersonate"
                          >
                            <Shield size={14} />
                          </Link>
                          <Link
                            href={'/tenants/' + tenant.id}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-gris-texte hover:bg-orange-100 hover:text-orange-700 transition-colors"
                            title="Reset MDP"
                          >
                            <KeyRound size={14} />
                          </Link>
                          <button
                            onClick={() => handleDelete(tenant)}
                            disabled={deleting === tenant.id}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-100 transition-colors disabled:opacity-50"
                            title="Supprimer"
                          >
                            {deleting === tenant.id
                              ? <Loader2 size={14} className="animate-spin" />
                              : <Trash2 size={14} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-5 text-xs text-gris-texte">
        {filtered.length} sur {tenants.length} tenants
      </div>

      {showCreate && (
        <CreateTenantModal
          onClose={() => setShowCreate(false)}
          onCreated={reload}
        />
      )}
    </>
  );
}
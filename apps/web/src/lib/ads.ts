// ============================================================================
// Petites annonces — lecture publique (catégories, réglages, annonces).
// Le dépôt est fermé tant que ad_settings.deposits_open = false (Phase 1).
// ============================================================================

import { createBrowserClient } from '@supabase/ssr';

function sb() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export type AdCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  position: number;
  count?: number;
};

export type AdSettings = { deposits_open: boolean; payments_enabled: boolean };

// Catégories racines actives + nombre d'annonces publiées par catégorie.
export async function getAdCategories(): Promise<AdCategory[]> {
  try {
    const client = sb();
    const { data: cats } = await client
      .from('ad_categories')
      .select('id, name, slug, icon, color, position, parent_id')
      .eq('is_active', true)
      .is('parent_id', null)
      .order('position');

    // Compteur d'annonces approuvées par catégorie.
    const { data: ads } = await client
      .from('ads')
      .select('category_id')
      .eq('status', 'approved');
    const counts = new Map<string, number>();
    for (const a of ads || []) {
      if (a.category_id) counts.set(a.category_id, (counts.get(a.category_id) || 0) + 1);
    }

    return (cats || []).map((c: any) => ({
      id: c.id, name: c.name, slug: c.slug, icon: c.icon, color: c.color,
      position: c.position, count: counts.get(c.id) || 0,
    }));
  } catch {
    return [];
  }
}

// Réglages globaux (dépôt ouvert ? paiement actif ?).
export async function getAdSettings(): Promise<AdSettings> {
  try {
    const { data } = await sb()
      .from('ad_settings').select('deposits_open, payments_enabled').eq('id', 1).maybeSingle();
    return {
      deposits_open: !!data?.deposits_open,
      payments_enabled: !!data?.payments_enabled,
    };
  } catch {
    return { deposits_open: false, payments_enabled: false };
  }
}

export type JobSector = { id: string; name: string; slug: string; icon: string | null; count?: number };

// Secteurs d'emploi (pilotés en base) + nombre d'offres actives par secteur.
export async function getJobSectors(): Promise<JobSector[]> {
  try {
    const client = sb();
    const { data } = await client
      .from('job_sectors')
      .select('id, name, slug, icon, position')
      .eq('is_active', true)
      .order('position');

    // Compteur d'offres publiées (actives) par secteur, via la vue publique.
    const { data: offers } = await client
      .from('public_job_offers')
      .select('sector_id');
    const counts = new Map<string, number>();
    for (const o of offers || []) {
      if (o.sector_id) counts.set(o.sector_id, (counts.get(o.sector_id) || 0) + 1);
    }

    return (data || []).map((s: any) => ({
      id: s.id, name: s.name, slug: s.slug, icon: s.icon, count: counts.get(s.id) || 0,
    }));
  } catch {
    return [];
  }
}

// ── Offres d'emploi publiques (vue public_job_offers) ───────────────────────
export type PublicJobOffer = {
  id: string;
  title: string;
  description: string | null;
  contract_type: string | null;
  location: string | null;
  salary: string | null;
  sector_id: string | null;
  published_at: string | null;
  is_urgent: boolean;
  business_id: string;
  business_name: string;
  business_slug: string;
  business_city: string | null;
  business_photo: string | null;
  category_icon: string | null;
  category_color: string | null;
  sector_name: string | null;
  sector_slug: string | null;
  sector_icon: string | null;
};

function mapOffer(o: any): PublicJobOffer {
  const photos = Array.isArray(o.business_photos) ? o.business_photos : [];
  const first = photos[0];
  const photo = typeof first === 'string' ? first : (first?.url || first?.src || null);
  return {
    id: o.id,
    title: o.title,
    description: o.description,
    contract_type: o.contract_type,
    location: o.location,
    salary: o.salary,
    sector_id: o.sector_id,
    published_at: o.published_at,
    is_urgent: !!o.is_urgent,
    business_id: o.business_id,
    business_name: o.business_name,
    business_slug: o.business_slug,
    business_city: o.business_city,
    business_photo: photo,
    category_icon: o.category_icon,
    category_color: o.category_color,
    sector_name: o.sector_name,
    sector_slug: o.sector_slug,
    sector_icon: o.sector_icon,
  };
}

// Liste publique des offres actives, avec recherche texte + filtre secteur.
export async function getPublicJobOffers(opts?: {
  sectorSlug?: string;
  search?: string;
}): Promise<PublicJobOffer[]> {
  try {
    let query = sb()
      .from('public_job_offers')
      .select('*')
      .order('published_at', { ascending: false });

    if (opts?.sectorSlug) query = query.eq('sector_slug', opts.sectorSlug);
    if (opts?.search && opts.search.trim()) {
      const term = `%${opts.search.trim()}%`;
      query = query.or(
        `title.ilike.${term},description.ilike.${term},business_name.ilike.${term},location.ilike.${term}`
      );
    }

    const { data } = await query;
    return (data || []).map(mapOffer);
  } catch {
    return [];
  }
}

// Une offre publique par son id (fiche détaillée).
export async function getPublicJobOffer(id: string): Promise<PublicJobOffer | null> {
  try {
    const { data } = await sb()
      .from('public_job_offers')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    return data ? mapOffer(data) : null;
  } catch {
    return null;
  }
}

// Candidature publique à une offre (table job_applications — insert public RLS).
export async function applyToJobOffer(payload: {
  job_offer_id: string;
  business_id: string;
  candidate_name: string;
  candidate_email?: string;
  candidate_phone?: string;
  message?: string;
  // Contexte pour l'email de notification au partenaire.
  offer_title?: string;
  business_name?: string;
  business_slug?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await sb().from('job_applications').insert({
      job_offer_id: payload.job_offer_id,
      business_id: payload.business_id,
      candidate_name: payload.candidate_name,
      candidate_email: payload.candidate_email || null,
      candidate_phone: payload.candidate_phone || null,
      message: payload.message || null,
    });
    if (error) return { ok: false, error: error.message };

    // Notifie le partenaire par email (best-effort, ne bloque jamais la candidature).
    notifyPartnerOfApplication(payload).catch(() => {});
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Erreur' };
  }
}

// Envoie au partenaire un email indiquant l'offre concernée + les coordonnées
// du candidat, pour qu'il puisse le recontacter directement.
async function notifyPartnerOfApplication(payload: {
  business_id: string;
  candidate_name: string;
  candidate_email?: string;
  candidate_phone?: string;
  message?: string;
  offer_title?: string;
  business_name?: string;
  business_slug?: string;
}): Promise<void> {
  const client = sb();
  // Récupère l'email de contact du partenaire (business puis tenant).
  const { data: biz } = await client
    .from('businesses')
    .select('email, name, tenant_id, tenants(email)')
    .eq('id', payload.business_id)
    .maybeSingle();
  const to = (biz as any)?.email || (biz as any)?.tenants?.email;
  if (!to) return;

  const offerTitle = payload.offer_title || 'votre offre';
  const bizName = payload.business_name || (biz as any)?.name || 'votre établissement';
  const slug = payload.business_slug;
  const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const html = `
    <div style="font-family:system-ui,Arial,sans-serif;max-width:560px;margin:0 auto;color:#1e2a5a">
      <div style="background:#1e2a5a;color:#fff;padding:18px 20px;border-radius:12px 12px 0 0">
        <div style="font-size:12px;letter-spacing:2px;opacity:.75;font-weight:700">MYCAMBO · EMPLOI</div>
        <div style="font-size:18px;font-weight:800;margin-top:4px">Nouvelle candidature reçue</div>
      </div>
      <div style="border:1px solid #e4e8f0;border-top:none;border-radius:0 0 12px 12px;padding:20px">
        <p style="font-size:14px;line-height:1.5">
          Bonjour <b>${esc(bizName)}</b>,<br>
          Vous avez reçu une candidature en réponse à votre offre
          <b>« ${esc(offerTitle)} »</b>.
        </p>
        <div style="background:#f4f6fb;border-radius:10px;padding:14px;margin:14px 0">
          <div style="font-size:12px;color:#6b7488;font-weight:700;text-transform:uppercase;margin-bottom:8px">Le candidat</div>
          <div style="font-size:14px"><b>${esc(payload.candidate_name)}</b></div>
          ${payload.candidate_email ? `<div style="font-size:13px;margin-top:4px">✉️ <a href="mailto:${esc(payload.candidate_email)}" style="color:#2f80ed">${esc(payload.candidate_email)}</a></div>` : ''}
          ${payload.candidate_phone ? `<div style="font-size:13px;margin-top:4px">📞 ${esc(payload.candidate_phone)}</div>` : ''}
          ${payload.message ? `<div style="font-size:13px;margin-top:10px;padding-top:10px;border-top:1px solid #e4e8f0;color:#55607a">${esc(payload.message)}</div>` : ''}
        </div>
        <p style="font-size:13px;color:#55607a;line-height:1.5">
          👉 Recontactez directement le candidat par email ou téléphone ci-dessus.
          Vous pouvez aussi gérer cette candidature dans votre espace partenaire.
        </p>
        ${slug ? `<a href="https://dev.mycambo.net/commerce/${esc(slug)}" style="display:inline-block;background:#1e2a5a;color:#fff;text-decoration:none;font-weight:700;font-size:13px;padding:10px 18px;border-radius:20px;margin-top:6px">Voir mon espace</a>` : ''}
      </div>
    </div>`;

  await client.functions.invoke('send-email', {
    body: {
      to,
      subject: `Nouvelle candidature — ${offerTitle}`,
      html,
      tenant_id: (biz as any)?.tenant_id || null,
    },
  });
}

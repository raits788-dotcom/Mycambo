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
    return error ? { ok: false, error: error.message } : { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Erreur' };
  }
}

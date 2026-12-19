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

// Secteurs d'emploi (pilotés en base). Les offres (table jobs) viendront en
// Phase 2 ; pour l'instant le compteur reste à 0.
export async function getJobSectors(): Promise<JobSector[]> {
  try {
    const { data } = await sb()
      .from('job_sectors')
      .select('id, name, slug, icon, position')
      .eq('is_active', true)
      .order('position');
    return (data || []).map((s: any) => ({ id: s.id, name: s.name, slug: s.slug, icon: s.icon, count: 0 }));
  } catch {
    return [];
  }
}

-- ============================================================================
-- 0043 — Secteurs Emploi (socle, verrouillé) + sous-catégories MULTIPLES
-- ----------------------------------------------------------------------------
-- 1) Table job_sectors (secteurs d'emploi pilotés en base, comme ad_categories).
--    Réutilise ad_settings.deposits_open pour verrouiller la publication d'offres
--    (rien d'activé tant que c'est false). Les offres elles-mêmes (table jobs)
--    viendront avec la Phase 2 ; ici on pose juste les secteurs pour la page.
-- 2) businesses.secondary_category_ids (jsonb array) : jusqu'à 2 sous-catégories
--    SECONDAIRES en plus de la principale (category_id). Max 3 au total.
--    Rétrocompatible : category_id reste la principale (classement/icône/filtre).
-- ============================================================================

-- ─── 1. Secteurs d'emploi ───────────────────────────────────────────────────
create table if not exists public.job_sectors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  icon text,
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.job_sectors enable row level security;
drop policy if exists job_sectors_read on public.job_sectors;
create policy job_sectors_read on public.job_sectors for select using (true);
drop policy if exists job_sectors_write on public.job_sectors;
create policy job_sectors_write on public.job_sectors for all
  using (public.is_superadmin()) with check (public.is_superadmin());

insert into public.job_sectors (name, slug, icon, position) values
  ('Hôtellerie',       'hotellerie',   '🏨', 1),
  ('Restauration',     'restauration', '🍜', 2),
  ('ONG & Associations','ong',         '❤️', 3),
  ('Business',         'business',     '💼', 4),
  ('Freelance',        'freelance',    '💻', 5),
  ('Éducation',        'education',    '🎓', 6)
on conflict (slug) do update set
  name = excluded.name, icon = excluded.icon, position = excluded.position, is_active = true;

-- ─── 2. Sous-catégories multiples pour les établissements ───────────────────
-- La principale reste category_id. Les secondaires (0 à 2) vont ici.
alter table public.businesses
  add column if not exists secondary_category_ids jsonb not null default '[]'::jsonb;

-- Index GIN pour filtrer "les établissements ayant telle sous-cat (même en 2e/3e)".
create index if not exists idx_businesses_secondary_cats
  on public.businesses using gin (secondary_category_ids);

select
  (select count(*) from public.job_sectors) as secteurs_emploi,
  (select count(*) from information_schema.columns
     where table_name='businesses' and column_name='secondary_category_ids') as col_secondaires;

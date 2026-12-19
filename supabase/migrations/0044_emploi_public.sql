-- ============================================================================
-- 0044 — EMPLOI PUBLIC : offres des partenaires visibles + candidature publique
-- ----------------------------------------------------------------------------
-- Le socle (job_offers, job_applications) existe depuis 0011. Ici on :
--   1) rattache chaque offre à un secteur (job_sectors, créé en 0043) pour le
--      filtre public, + un published_at pour l'affichage/tri.
--   2) expose une VUE publique public_job_offers qui joint l'offre à son
--      établissement (nom, slug, ville, photo, catégorie) — uniquement les
--      offres actives d'établissements APPROUVÉS. Lecture publique sûre.
--   3) OUVRE le dépôt (ad_settings.deposits_open = true) : publication directe
--      par les partenaires validés, décidée par le propriétaire du site.
-- Rétrocompatible : les offres existantes restent valides (sector_id nullable).
-- ============================================================================

-- ─── 1. Secteur + date de publication sur les offres ────────────────────────
alter table public.job_offers
  add column if not exists sector_id uuid references public.job_sectors(id) on delete set null;

alter table public.job_offers
  add column if not exists published_at timestamptz not null default now();

create index if not exists idx_job_offers_sector on public.job_offers(sector_id);
create index if not exists idx_job_offers_active on public.job_offers(is_active) where is_active = true;

-- ─── 2. Vue publique : offres actives d'établissements approuvés ─────────────
-- security_invoker = true → la vue applique les RLS de l'appelant. Les RLS de
-- job_offers (0011) autorisent déjà la lecture des offres actives par tous.
-- On restreint en plus aux établissements approuvés (visibles publiquement).
create or replace view public.public_job_offers
with (security_invoker = true) as
select
  j.id,
  j.title,
  j.description,
  j.contract_type,
  j.location,
  j.salary,
  j.sector_id,
  j.published_at,
  j.business_id,
  b.name          as business_name,
  b.slug          as business_slug,
  b.city          as business_city,
  b.photos        as business_photos,
  c.name          as category_name,
  c.icon          as category_icon,
  c.color         as category_color,
  s.name          as sector_name,
  s.slug          as sector_slug,
  s.icon          as sector_icon
from public.job_offers j
join public.businesses b   on b.id = j.business_id and b.status = 'approved'
left join public.categories c on c.id = b.category_id
left join public.job_sectors s on s.id = j.sector_id
where j.is_active = true;

grant select on public.public_job_offers to anon, authenticated;

-- ─── 3. Ouvrir le dépôt d'offres (publication directe par les partenaires) ───
-- ad_settings est le singleton (id=1) créé en 0042. deposits_open pilote
-- l'affichage du bouton "Publier une offre" sur /emploi.
update public.ad_settings set deposits_open = true where id = 1;

-- ─── Vérification ───────────────────────────────────────────────────────────
select
  (select count(*) from information_schema.columns
     where table_name='job_offers' and column_name='sector_id') as col_sector,
  (select count(*) from information_schema.views
     where table_name='public_job_offers') as vue_publique,
  (select deposits_open from public.ad_settings where id = 1) as depot_ouvert;

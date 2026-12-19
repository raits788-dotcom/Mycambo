-- ============================================================================
-- 0045 — EMPLOI v2 (quota, expiration, prolongation, urgent) + bonus multicat
-- ----------------------------------------------------------------------------
-- A) Emploi ouvert à TOUTES les formules (canReceiveApplications = true) +
--    quota d'offres ACTIVES par formule (maxJobOffers : 3 en Découverte,
--    -1 = illimité ailleurs). Piloté en base (plans.permissions).
-- B) Durée de vie : chaque offre expire 30 j après publication (expires_at).
--    Prolongeable +30 j, max 3 fois (renewals_count). Au-delà → archivée.
--    Expiration par FILTRAGE DE DATE dans la vue publique (pas de cron).
-- C) Champ "urgent" (badge public) + champ "other_subcategory" (sous-cat libre).
-- D) Reclassement multi-catégorie en console : rien à migrer (colonnes déjà là,
--    0043 a créé secondary_category_ids). On garde juste l'index GIN.
-- ============================================================================

-- ─── A. Permissions : emploi pour toutes les formules + quota ───────────────
-- canReceiveApplications = true partout. maxJobOffers : 3 pour Découverte,
-- -1 (illimité) pour les autres. Fusion dans la colonne jsonb permissions.
update public.plans set permissions = permissions ||
  '{"canReceiveApplications":true,"maxJobOffers":3}'::jsonb
  where slug = 'decouverte';

update public.plans set permissions = permissions ||
  '{"canReceiveApplications":true,"maxJobOffers":-1}'::jsonb
  where slug in ('essentiel','pro','business','entreprise','association');

-- Filet pour d'éventuelles formules personnalisées : emploi activé + illimité
-- si la clé n'existe pas encore.
update public.plans set permissions = permissions ||
  jsonb_build_object(
    'canReceiveApplications', true,
    'maxJobOffers', coalesce((permissions->>'maxJobOffers')::int, -1)
  )
  where not (permissions ? 'maxJobOffers');

-- ─── B. Durée de vie des offres ─────────────────────────────────────────────
alter table public.job_offers
  add column if not exists expires_at timestamptz;

alter table public.job_offers
  add column if not exists renewals_count int not null default 0;

alter table public.job_offers
  add column if not exists is_urgent boolean not null default false;

-- Offres existantes sans date : 30 j à partir de leur publication.
update public.job_offers
  set expires_at = coalesce(published_at, created_at, now()) + interval '30 days'
  where expires_at is null;

-- Désormais toute nouvelle offre démarre avec 30 j de validité.
alter table public.job_offers
  alter column expires_at set default (now() + interval '30 days');

create index if not exists idx_job_offers_expires on public.job_offers(expires_at);

-- ─── B bis. Sous-catégorie libre (bonus multicat) ───────────────────────────
alter table public.businesses
  add column if not exists other_subcategory text;

-- ─── C. Vue publique : n'exposer que les offres NON expirées ────────────────
-- DROP puis CREATE : on ajoute des colonnes au milieu (expires_at, is_urgent),
-- ce que CREATE OR REPLACE VIEW interdit (réordonnancement des colonnes).
drop view if exists public.public_job_offers;
create view public.public_job_offers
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
  j.expires_at,
  j.is_urgent,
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
where j.is_active = true
  and (j.expires_at is null or j.expires_at > now());

grant select on public.public_job_offers to anon, authenticated;

-- ─── D. RPC de prolongation (+30 j, max 3 prolongations) ────────────────────
-- Sécurité : seul le tenant propriétaire de l'offre (ou un superadmin) peut
-- prolonger. Refuse si 3 prolongations déjà utilisées.
create or replace function public.extend_job_offer(p_offer uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offer public.job_offers%rowtype;
begin
  select * into v_offer from public.job_offers where id = p_offer;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Offre introuvable');
  end if;

  -- Contrôle d'accès : propriétaire du tenant ou superadmin.
  if not (public.is_superadmin() or v_offer.tenant_id = public.current_tenant_id()) then
    return jsonb_build_object('ok', false, 'error', 'Non autorisé');
  end if;

  if v_offer.renewals_count >= 3 then
    return jsonb_build_object('ok', false, 'error', 'Limite de 3 prolongations atteinte');
  end if;

  update public.job_offers
    set renewals_count = renewals_count + 1,
        expires_at = greatest(coalesce(expires_at, now()), now()) + interval '30 days',
        is_active = true
    where id = p_offer;

  select * into v_offer from public.job_offers where id = p_offer;
  return jsonb_build_object('ok', true, 'expires_at', v_offer.expires_at, 'renewals_count', v_offer.renewals_count);
end;
$$;

grant execute on function public.extend_job_offer(uuid) to authenticated;

-- ─── Vérification ───────────────────────────────────────────────────────────
select
  (select count(*) from public.plans where permissions ? 'maxJobOffers') as formules_quota,
  (select count(*) from information_schema.columns
     where table_name='job_offers' and column_name='expires_at') as col_expires,
  (select count(*) from information_schema.columns
     where table_name='businesses' and column_name='other_subcategory') as col_autre,
  (select count(*) from information_schema.routines where routine_name='extend_job_offer') as rpc_prolonger;

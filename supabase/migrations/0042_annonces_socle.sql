-- ============================================================================
-- 0042 — Socle PETITES ANNONCES (classifieds) — Phase 1
-- ----------------------------------------------------------------------------
-- Construit la base de données du module d'annonces entre particuliers.
-- IMPORTANT : rien n'est activé pour le public à ce stade. Le dépôt et la
-- publication restent fermés (contrôlés par ad_settings.deposits_open = false).
-- Le paiement Wing est prévu mais non branché. Modération manuelle, comme les
-- établissements : aucune annonce publique sans validation myCAMBO.
-- Tout est piloté en base (catégories + tarifs gérables depuis la console).
-- ============================================================================

-- ─── 1. Catégories d'annonces (pilotées en base, 2 niveaux possibles) ───────
create table if not exists public.ad_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  icon text,                       -- emoji ou clé d'icône
  color text,
  parent_id uuid references public.ad_categories(id) on delete set null,
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_ad_categories_parent on public.ad_categories(parent_id);

-- ─── 2. Tarifs par catégorie/durée (prêts, NON activés) ─────────────────────
-- Grille tarifaire de référence. price_usd = 0 → gratuit. Le fait de facturer
-- réellement dépendra de ad_settings + de l'intégration Wing (phase ultérieure).
create table if not exists public.ad_pricing (
  id uuid primary key default gen_random_uuid(),
  category_slug text not null,     -- slug de la catégorie (ou famille) concernée
  label text not null,             -- ex. "Immobilier (vente)"
  duration_days int not null,      -- 7 / 15 / 30 / 60
  price_usd numeric(6,2) not null default 0,
  boost_price_usd numeric(6,2) not null default 0,
  boost_days int not null default 0,
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ─── 3. Annonces ────────────────────────────────────────────────────────────
-- status : draft (brouillon) / pending (en attente de validation) /
--          approved (publiée) / rejected / expired / sold.
create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,                            -- déposant (compte visiteur, phase 2)
  category_id uuid references public.ad_categories(id) on delete set null,
  intent text not null default 'sell',     -- sell / rent / search / service
  title text not null,
  description text,
  price_usd numeric(12,2),
  price_khr numeric(14,0),
  is_negotiable boolean not null default false,
  city text,
  photos jsonb not null default '[]'::jsonb,   -- URLs (déjà compressées côté client)
  contact_phone text,
  contact_telegram text,
  contact_email text,
  status text not null default 'draft',
  is_boosted boolean not null default false,
  boosted_until timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  rejection_reason text,
  views_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ads_status on public.ads(status);
create index if not exists idx_ads_category on public.ads(category_id);
create index if not exists idx_ads_city on public.ads(city);
create index if not exists idx_ads_published on public.ads(published_at desc);

-- ─── 4. Réglages globaux du module (interrupteurs) ──────────────────────────
-- Une seule ligne. deposits_open pilote l'ouverture du dépôt côté public.
-- Tant que false, la page affiche "Bientôt disponible" et aucun dépôt n'est
-- possible, même gratuit. payments_enabled pilotera Wing plus tard.
create table if not exists public.ad_settings (
  id int primary key default 1,
  deposits_open boolean not null default false,
  payments_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint ad_settings_singleton check (id = 1)
);
insert into public.ad_settings (id, deposits_open, payments_enabled)
values (1, false, false)
on conflict (id) do nothing;

-- ─── 5. RLS ─────────────────────────────────────────────────────────────────
alter table public.ad_categories enable row level security;
alter table public.ad_pricing    enable row level security;
alter table public.ads           enable row level security;
alter table public.ad_settings   enable row level security;

-- Catégories / tarifs / réglages : lecture publique, écriture superadmin.
drop policy if exists ad_categories_read on public.ad_categories;
create policy ad_categories_read on public.ad_categories for select using (true);
drop policy if exists ad_categories_write on public.ad_categories;
create policy ad_categories_write on public.ad_categories for all
  using (public.is_superadmin()) with check (public.is_superadmin());

drop policy if exists ad_pricing_read on public.ad_pricing;
create policy ad_pricing_read on public.ad_pricing for select using (true);
drop policy if exists ad_pricing_write on public.ad_pricing;
create policy ad_pricing_write on public.ad_pricing for all
  using (public.is_superadmin()) with check (public.is_superadmin());

drop policy if exists ad_settings_read on public.ad_settings;
create policy ad_settings_read on public.ad_settings for select using (true);
drop policy if exists ad_settings_write on public.ad_settings;
create policy ad_settings_write on public.ad_settings for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- Annonces : le public ne voit QUE les annonces approuvées (modération).
-- Le superadmin voit tout. (Le dépôt par un visiteur viendra en phase 2 ;
-- aucune policy d'insert publique n'est créée ici → dépôt fermé par défaut.)
drop policy if exists ads_read_public on public.ads;
create policy ads_read_public on public.ads for select
  using (status = 'approved' or public.is_superadmin());
drop policy if exists ads_write_superadmin on public.ads;
create policy ads_write_superadmin on public.ads for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- ─── 6. Seed des 12 catégories (idées DeepSeek, adaptées mobile Cambodge) ────
insert into public.ad_categories (name, slug, icon, position) values
  ('Immobilier',            'immobilier',   '🏠', 1),
  ('Véhicules',             'vehicules',    '🚗', 2),
  ('Maison & Équipement',   'maison',       '🛋️', 3),
  ('High-Tech',             'hightech',     '📱', 4),
  ('Mode',                  'mode',         '👕', 5),
  ('Agriculture & Animaux', 'agriculture',  '🌾', 6),
  ('Emploi & Services',     'emploi',       '💼', 7),
  ('Entreprises & Commerces','entreprises', '🏪', 8),
  ('Loisirs & Sport',       'loisirs',      '🎸', 9),
  ('Enfants & Bébé',        'enfants',      '👶', 10),
  ('Voyage & Tourisme',     'voyage',       '🧳', 11),
  ('Autres',                'autres',       '🔎', 12)
on conflict (slug) do update set
  name = excluded.name, icon = excluded.icon, position = excluded.position, is_active = true;

-- ─── 7. Seed de la grille tarifaire de référence (NON facturée tant que
--        payments_enabled = false) ──────────────────────────────────────────
insert into public.ad_pricing (category_slug, label, duration_days, price_usd, boost_price_usd, boost_days, position) values
  ('immobilier', 'Immobilier (vente)',        30,  5.00, 2.00, 7, 1),
  ('immobilier', 'Immobilier (location)',     30,  3.00, 1.00, 7, 2),
  ('vehicules',  'Véhicules (auto/moto)',     30,  2.00, 1.00, 7, 3),
  ('entreprises','Entreprises & commerces',   30, 10.00, 3.00, 7, 4),
  ('hightech',   'High-tech / Maison / Mode', 15,  1.00, 0.50, 7, 5),
  ('emploi',     'Emploi & services',         30,  2.00, 1.00, 7, 6),
  ('autres',     'Je recherche…',             15,  0.00, 1.00, 7, 7)
on conflict do nothing;

select
  (select count(*) from public.ad_categories) as categories,
  (select count(*) from public.ad_pricing)    as tarifs,
  (select deposits_open from public.ad_settings where id = 1) as depots_ouverts;

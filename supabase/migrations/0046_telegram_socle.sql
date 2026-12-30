-- ============================================================================
-- 0046 — SOCLE TELEGRAM (Lot 2)
-- ============================================================================
-- Prépare la liaison Telegram sans rien casser de l'existant.
-- Toutes les colonnes sont ajoutées en IF NOT EXISTS (idempotent, sûr).
--
-- Deux objectifs :
--   1. Stocker proprement, sur la DEMANDE, le canal de contact préféré choisi
--      au formulaire (aujourd'hui glissé dans le jsonb du 1er établissement).
--   2. Préparer, sur le TENANT, les champs de liaison Telegram qui seront
--      remplis plus tard (Lot 4 : « Se connecter avec Telegram »).
-- ============================================================================

-- ─── 1. partner_requests : canal de contact préféré ─────────────────────────
alter table public.partner_requests
  add column if not exists preferred_channel text,   -- 'telegram'|'facebook'|'whatsapp'|'instagram'|'wechat'|'phone'
  add column if not exists channel_handle   text,    -- identifiant sur ce réseau (@pseudo)
  add column if not exists contact_method   text;    -- sans email : 'telegram'|'phone' (comment confirmer)

comment on column public.partner_requests.preferred_channel is
  'Réseau de contact préféré choisi à l''inscription (remplace l''email comme canal principal).';
comment on column public.partner_requests.channel_handle is
  'Identifiant/pseudo du demandeur sur son réseau préféré.';
comment on column public.partner_requests.contact_method is
  'Pour une demande sans email : comment le demandeur souhaite être confirmé.';

-- email devenu optionnel côté formulaire : on relâche la contrainte NOT NULL
-- si elle existe encore (certaines demandes n'ont pas d'email).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'partner_requests'
      and column_name = 'email' and is_nullable = 'NO'
  ) then
    alter table public.partner_requests alter column email drop not null;
  end if;
end $$;

-- ─── 2. tenants : champs de liaison Telegram (remplis au Lot 4) ─────────────
alter table public.tenants
  add column if not exists preferred_channel text,
  add column if not exists channel_handle    text,
  add column if not exists telegram_id        bigint,     -- id Telegram vérifié (unique)
  add column if not exists telegram_username  text,       -- @pseudo Telegram au moment de la liaison
  add column if not exists telegram_linked_at timestamptz; -- date de liaison

comment on column public.tenants.telegram_id is
  'ID Telegram vérifié cryptographiquement, lié au compte. NULL tant que non lié. Telegram = raccourci de connexion ; l''email reste l''identifiant du compte.';

-- Un même compte Telegram ne peut être lié qu'à un seul tenant.
create unique index if not exists idx_tenants_telegram_id
  on public.tenants (telegram_id)
  where telegram_id is not null;

-- ============================================================================
-- Fin 0046.
-- Aucune donnée existante modifiée. Le bot Telegram et son token vivent dans
-- les secrets Supabase (TELEGRAM_BOT_TOKEN), pas en base.
-- ============================================================================

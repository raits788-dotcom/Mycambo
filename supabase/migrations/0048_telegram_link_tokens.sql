-- ============================================================================
-- 0048 — Jetons de liaison Telegram (Lot 3)
-- ============================================================================
-- Quand un partenaire est validé, on génère un jeton de liaison. Le lien
-- d'activation Telegram est t.me/MyCamboBot?start=<token>. Au /start, le bot
-- reçoit ce token, retrouve le tenant + le user, capture le chat_id et peut
-- alors envoyer l'activation puis lier le compte Telegram.
--
-- Prérequis : 0046 (colonnes telegram_* sur tenants).
-- ============================================================================

create table if not exists public.telegram_link_tokens (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique,          -- token en clair (court, dans l'URL t.me ?start=)
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  user_id     uuid not null,                 -- auth.users.id du partenaire
  request_id  uuid,                          -- demande d'origine (traçabilité)
  chat_id     bigint,                        -- rempli au /start (id de conversation Telegram)
  used_at     timestamptz,                   -- null tant que la liaison n'est pas finalisée
  expires_at  timestamptz not null default (now() + interval '30 days'),
  created_at  timestamptz not null default now()
);

create index if not exists idx_tg_link_tokens_token  on public.telegram_link_tokens(token);
create index if not exists idx_tg_link_tokens_tenant on public.telegram_link_tokens(tenant_id);

comment on table public.telegram_link_tokens is
  'Jetons de liaison Telegram : relient un t.me/bot?start=<token> au bon tenant/user. Le bot capture le chat_id au /start.';

-- RLS : table manipulée uniquement par les Edge Functions (service_role).
alter table public.telegram_link_tokens enable row level security;
-- (aucune policy : le service_role bypass la RLS ; anon/authenticated n'y accèdent pas)

-- ============================================================================
-- Fin 0048.
-- ============================================================================

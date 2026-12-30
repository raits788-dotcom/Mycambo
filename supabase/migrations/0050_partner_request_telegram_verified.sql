-- ============================================================================
-- 0050 — Telegram vérifié dès la demande
-- ============================================================================
-- Permet de capturer le vrai telegram_id (compte Telegram confirmé via le
-- widget) AU MOMENT DE LA DEMANDE, pour éviter un pseudo tapé erroné. À la
-- validation, ce telegram_id est reporté directement sur le tenant.
--
-- Idempotent. Prérequis : 0046, 0047.
-- ============================================================================

alter table public.partner_requests
  add column if not exists telegram_id        bigint,   -- id Telegram vérifié à la demande (NULL si non vérifié)
  add column if not exists telegram_username  text;     -- @pseudo au moment de la vérification

comment on column public.partner_requests.telegram_id is
  'ID Telegram vérifié (widget) à la soumission de la demande. Reporté sur le tenant à la validation.';

-- Étend set_partner_request_contact pour accepter le telegram vérifié.
create or replace function public.set_partner_request_contact(
  p_request_id     uuid,
  p_preferred_channel text default null,
  p_channel_handle    text default null,
  p_contact_method    text default null,
  p_telegram_id       bigint default null,
  p_telegram_username text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.partner_requests
     set preferred_channel = coalesce(p_preferred_channel, preferred_channel),
         channel_handle    = coalesce(p_channel_handle, channel_handle),
         contact_method    = coalesce(p_contact_method, contact_method),
         telegram_id       = coalesce(p_telegram_id, telegram_id),
         telegram_username = coalesce(p_telegram_username, telegram_username)
   where id = p_request_id;
end;
$$;

grant execute on function public.set_partner_request_contact(uuid, text, text, text, bigint, text)
  to anon, authenticated;

-- ============================================================================
-- Fin 0050.
-- ============================================================================

-- ============================================================================
-- 0047 — Renseigner le canal de contact d'une demande partenaire (Lot 2)
-- ============================================================================
-- Approche SANS RISQUE : on ne réécrit pas submit_partner_request (sa définition
-- vit hors repo). On ajoute une fonction complémentaire que le formulaire
-- appelle juste après la création de la demande, pour remplir les 3 colonnes
-- de contact ajoutées en 0046. Si un jour tu intègres ça directement dans
-- submit_partner_request, cette fonction devient inutile (sans danger).
--
-- Prérequis : migration 0046 appliquée (colonnes preferred_channel,
-- channel_handle, contact_method sur partner_requests).
-- ============================================================================

create or replace function public.set_partner_request_contact(
  p_request_id     uuid,
  p_preferred_channel text default null,
  p_channel_handle    text default null,
  p_contact_method    text default null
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
         contact_method    = coalesce(p_contact_method, contact_method)
   where id = p_request_id;
end;
$$;

comment on function public.set_partner_request_contact is
  'Renseigne le canal de contact préféré d''une demande, juste après sa création par submit_partner_request. Évite de réécrire la RPC principale.';

-- Autoriser l'appel depuis le formulaire public (rôle anon) et les utilisateurs.
grant execute on function public.set_partner_request_contact(uuid, text, text, text)
  to anon, authenticated;

-- ============================================================================
-- Fin 0047.
-- ============================================================================

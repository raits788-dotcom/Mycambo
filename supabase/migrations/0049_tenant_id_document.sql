-- ============================================================================
-- 0049 — Pièce d'identité au niveau tenant (règle ID petits commerces)
-- ============================================================================
-- La photo d'identité du représentant n'était stockée que sur partner_requests.
-- Pour la règle « ID requise pour publier un petit commerce lié Telegram », on
-- la reporte sur le tenant (évite une jointure fragile vers la demande).
--
-- Idempotent.
-- ============================================================================

alter table public.tenants
  add column if not exists id_document_url text,          -- URL de la pièce d'identité du représentant
  add column if not exists id_document_added_at timestamptz;

comment on column public.tenants.id_document_url is
  'Pièce d''identité du représentant. Sert à la règle de publication des petits commerces liés Telegram. NULL = non fournie.';

-- Backfill : reporte l'ID depuis la demande d'origine quand elle existe.
-- (sur les demandes dont l'email correspond au tenant ; best-effort).
update public.tenants t
   set id_document_url = pr.photo_representative_id_url,
       id_document_added_at = now()
  from public.partner_requests pr
 where pr.photo_representative_id_url is not null
   and pr.photo_representative_id_url <> ''
   and t.id_document_url is null
   and t.email = pr.email;

-- ============================================================================
-- Fin 0049.
-- ============================================================================

// ============================================================================
// Edge Function : impersonate-action
// ----------------------------------------------------------------------------
// Exécute des opérations "partenaire" avec le service_role quand un SUPERADMIN
// est en impersonation (sa session navigateur sur le site public n'a pas le
// tenant courant, donc les RLS basées sur current_tenant_id() bloquent).
//
// Validé par le token d'impersonation (existe + non expiré). Toutes les
// opérations sont restreintes au tenant du token.
//
// Opérations (champ "op") :
//   referral_get            -> { code } du tenant
//   projects_list           -> projets du tenant
//   project_create          -> crée un projet
//   project_update          -> met à jour un projet (du tenant)
//   project_delete          -> supprime un projet (du tenant)
//   team_list               -> membres + invitations
//   team_invite             -> invite un collaborateur (email, role)
//   team_update_role        -> change le rôle d'un membre
//   team_remove             -> retire un membre
//   team_revoke_invitation  -> annule une invitation
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// Vérifie la signature d'un payload Telegram Login (HMAC-SHA256, clé=SHA256(token)).
async function verifyTelegramAuth(data: Record<string, string>): Promise<boolean> {
  const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
  const { hash, ...fields } = data;
  if (!hash || !BOT_TOKEN) return false;
  const dataCheckString = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const secretKey = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(BOT_TOKEN));
  const key = await crypto.subtle.importKey("raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(dataCheckString));
  const computed = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
  if (computed !== hash) return false;
  const authDate = Number(fields.auth_date || "0");
  if (!authDate || Date.now() / 1000 - authDate > 86400) return false;
  return true;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function json(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();
    const { token, op, payload } = body || {};
    if (!token || !op) return json({ error: "token et op requis" }, 400);

    // Valider le token d'impersonation
    const { data: inv } = await admin
      .from("impersonation_tokens")
      .select("tenant_id, expires_at")
      .eq("token", token)
      .maybeSingle();
    if (!inv) return json({ error: "TOKEN_INVALIDE" }, 403);
    if (new Date(inv.expires_at) < new Date()) {
      return json({ error: "TOKEN_EXPIRE" }, 403);
    }
    const tenantId = inv.tenant_id as string;
    const p = payload || {};

    // fiche principale du tenant (pour les projets)
    async function mainBusinessId(): Promise<string | null> {
      const { data } = await admin
        .from("businesses")
        .select("id")
        .eq("tenant_id", tenantId)
        .limit(1)
        .maybeSingle();
      return data?.id ?? null;
    }

    // Un projet appartient au tenant courant si son business appartient au
    // tenant — indépendamment du tenant_id (parfois NULL sur les imports).
    async function projectBelongsToTenant(projectId: string): Promise<boolean> {
      const { data: proj } = await admin
        .from("association_projects")
        .select("business_id")
        .eq("id", projectId)
        .maybeSingle();
      if (!proj?.business_id) return false;
      const { data: biz } = await admin
        .from("businesses")
        .select("id")
        .eq("id", proj.business_id)
        .eq("tenant_id", tenantId)
        .maybeSingle();
      return !!biz;
    }

    switch (op) {
      // -------- PARRAINAGE --------
      case "referral_get": {
        const { data } = await admin
          .from("referral_codes")
          .select("code")
          .eq("tenant_id", tenantId)
          .maybeSingle();
        return json({ ok: true, code: data?.code ?? null }, 200);
      }

      // -------- PROJETS --------
      case "projects_list": {
        const bizId = p.business_id || (await mainBusinessId());
        const { data } = await admin
          .from("association_projects")
          .select("*")
          .eq("business_id", bizId)
          .order("position", { ascending: true })
          .order("created_at", { ascending: false });
        return json({ ok: true, projects: data || [] }, 200);
      }
      case "project_create": {
        const bizId = p.business_id || (await mainBusinessId());
        if (!bizId) return json({ error: "FICHE_INTROUVABLE" }, 404);
        const { error } = await admin.from("association_projects").insert({
          business_id: bizId,
          tenant_id: tenantId,
          title: p.title,
          description: p.description ?? null,
          goal_amount: p.goal_amount ?? null,
          raised_amount: p.raised_amount ?? 0,
          deadline: p.deadline ?? null,
          image_url: p.image_url ?? null,
        });
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }
      case "project_update": {
        // Vérifie l'appartenance via le business du tenant (robuste même si
        // le projet a tenant_id NULL — cas des imports SQL).
        if (!(await projectBelongsToTenant(p.id))) {
          return json({ error: "HORS_TENANT" }, 404);
        }
        const fields = { ...(p.fields || {}) };
        // On en profite pour recoller le tenant_id s'il manquait.
        fields.tenant_id = tenantId;
        const { error } = await admin
          .from("association_projects")
          .update(fields)
          .eq("id", p.id);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }
      case "project_delete": {
        if (!(await projectBelongsToTenant(p.id))) {
          return json({ error: "HORS_TENANT" }, 404);
        }
        const { error } = await admin
          .from("association_projects")
          .delete()
          .eq("id", p.id);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }

      // -------- UPLOAD PHOTO --------
      // Reçoit un fichier encodé en base64 et l'upload dans le bucket avec le
      // service_role (contourne la RLS storage bloquante en impersonation).
      // payload : { business_id?, folder?, filename, content_type, data_base64 }
      case "photo_upload": {
        const bizId = p.business_id || (await mainBusinessId());
        if (!bizId) return json({ error: "FICHE_INTROUVABLE" }, 404);
        // Vérifie que le business appartient bien au tenant du token.
        const { data: biz } = await admin
          .from("businesses")
          .select("id")
          .eq("id", bizId)
          .eq("tenant_id", tenantId)
          .maybeSingle();
        if (!biz) return json({ error: "HORS_TENANT" }, 404);

        const b64 = String(p.data_base64 || "");
        if (!b64) return json({ error: "FICHIER_MANQUANT" }, 400);
        // base64 -> Uint8Array
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        if (bytes.byteLength > 5 * 1024 * 1024) {
          return json({ error: "FICHIER_TROP_GROS" }, 400);
        }
        const ext = String(p.filename || "photo.jpg").split(".").pop() || "jpg";
        const folder = String(p.folder || "misc");
        const path = `${bizId}/${folder}/${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 8)}.${ext}`;

        const { error: upErr } = await admin.storage
          .from("business-photos")
          .upload(path, bytes, {
            cacheControl: "3600",
            upsert: false,
            contentType: String(p.content_type || "image/jpeg"),
          });
        if (upErr) return json({ error: upErr.message }, 500);

        const { data: pub } = admin.storage
          .from("business-photos")
          .getPublicUrl(path);
        return json({ ok: true, url: pub.publicUrl }, 200);
      }

      // -------- ÉQUIPE --------
      case "team_list": {
        const { data: members } = await admin
          .from("tenant_users")
          .select("id, user_id, role, created_at")
          .eq("tenant_id", tenantId)
          .order("created_at", { ascending: true });
        const { data: invitations } = await admin
          .from("team_invitations")
          .select("id, email, role, status, created_at")
          .eq("tenant_id", tenantId)
          .eq("status", "pending")
          .order("created_at", { ascending: false });
        return json(
          { ok: true, members: members || [], invitations: invitations || [] },
          200
        );
      }
      case "team_invite": {
        const email = String(p.email || "").trim().toLowerCase();
        const role = ["editor", "viewer"].includes(p.role) ? p.role : "editor";
        if (!email) return json({ error: "EMAIL_MANQUANT" }, 400);

        await admin
          .from("team_invitations")
          .update({ status: "revoked" })
          .eq("tenant_id", tenantId)
          .eq("email", email)
          .eq("status", "pending");

        const rawToken =
          crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
        const tokenHash = await sha256(rawToken);
        const expiresAt = new Date(
          Date.now() + 14 * 24 * 60 * 60 * 1000
        ).toISOString();

        const { error } = await admin.from("team_invitations").insert({
          tenant_id: tenantId,
          email,
          role,
          token_hash: tokenHash,
          status: "pending",
          expires_at: expiresAt,
        });
        if (error) return json({ error: error.message }, 500);

        const { data: tenant } = await admin
          .from("tenants").select("name").eq("id", tenantId).maybeSingle();
        const siteUrl = Deno.env.get("SITE_URL") || "https://dev.mycambo.net";
        const link = `${siteUrl}/rejoindre-equipe?token=${rawToken}`;
        const roleLabel = role === "editor" ? "Éditeur" : "Lecteur";
        await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          },
          body: JSON.stringify({
            to: email,
            subject: `Rejoignez l'équipe de ${tenant?.name || "votre association"} sur myCAMBO`,
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
              <div style="background:#1B3A6B;color:white;padding:24px;border-radius:8px 8px 0 0"><h1 style="margin:0;font-size:20px">👥 Invitation à rejoindre une équipe myCAMBO</h1></div>
              <div style="background:#f9fafb;padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
                <p>Bonjour,</p>
                <p>Vous êtes invité(e) à rejoindre l'équipe de <strong>${tenant?.name || "cette association"}</strong> avec le rôle <strong>${roleLabel}</strong>.</p>
                <p style="text-align:center;margin:28px 0"><a href="${link}" style="display:inline-block;background:#1B3A6B;color:white;padding:14px 28px;text-decoration:none;border-radius:6px;font-weight:bold">Rejoindre l'équipe →</a></p>
                <p style="font-size:12px;color:#9ca3af">Ce lien expire dans 14 jours.</p>
              </div></div>`,
          }),
        });
        return json({ ok: true }, 200);
      }
      case "team_update_role": {
        const role = ["editor", "viewer"].includes(p.role) ? p.role : "editor";
        const { data, error } = await admin
          .from("tenant_users")
          .update({ role })
          .eq("id", p.member_id)
          .eq("tenant_id", tenantId)
          .neq("role", "owner")
          .select("id");
        if (error) return json({ error: error.message }, 500);
        if (!data || data.length === 0) return json({ error: "IMPOSSIBLE" }, 404);
        return json({ ok: true }, 200);
      }
      case "team_remove": {
        const { error } = await admin
          .from("tenant_users")
          .delete()
          .eq("id", p.member_id)
          .eq("tenant_id", tenantId)
          .neq("role", "owner");
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }
      case "team_revoke_invitation": {
        const { error } = await admin
          .from("team_invitations")
          .update({ status: "revoked" })
          .eq("id", p.invitation_id)
          .eq("tenant_id", tenantId);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }

      // -------- TELEGRAM (liaison en impersonation) --------
      // payload : { auth: <données signées du widget Telegram Login> }
      case "telegram_link": {
        const authData = p.auth || {};
        if (!(await verifyTelegramAuth(authData))) {
          return json({ error: "INVALID_SIGNATURE" }, 401);
        }
        const telegramId = Number(authData.id);
        // Déjà lié à un AUTRE tenant ?
        const { data: taken } = await admin
          .from("tenants").select("id")
          .eq("telegram_id", telegramId).neq("id", tenantId).maybeSingle();
        if (taken) return json({ error: "ALREADY_LINKED" }, 409);

        const { error } = await admin.from("tenants").update({
          telegram_id: telegramId,
          telegram_username: authData.username || null,
          telegram_linked_at: new Date().toISOString(),
        }).eq("id", tenantId);
        if (error) return json({ error: error.message }, 500);

        await admin.from("audit_logs").insert({
          actor_type: "superadmin",
          action: "telegram.linked_impersonation",
          entity_type: "tenant",
          entity_id: tenantId,
          changes: { telegram_id: telegramId, telegram_username: authData.username || null },
        });
        return json({ ok: true }, 200);
      }
      case "telegram_unlink": {
        const { error } = await admin.from("tenants").update({
          telegram_id: null, telegram_username: null, telegram_linked_at: null,
        }).eq("id", tenantId);
        if (error) return json({ error: error.message }, 500);
        return json({ ok: true }, 200);
      }

      default:
        return json({ error: "OP_INCONNUE" }, 400);
    }
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
});

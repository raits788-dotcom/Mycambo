import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// ============================================================================
// telegram-link-account — lier Telegram au compte connecté (Lot 4)
// ============================================================================
// Appelée depuis l'espace partenaire (utilisateur authentifié). Vérifie :
//   1. la session de l'utilisateur (Authorization: Bearer <jwt>),
//   2. la signature Telegram du widget,
//   3. que l'utilisateur est bien owner du tenant visé,
//   4. que ce compte Telegram n'est pas déjà lié ailleurs,
// puis enregistre telegram_id sur le tenant.
// ============================================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyTelegramAuth(data: Record<string, string>): Promise<boolean> {
  const { hash, ...fields } = data;
  if (!hash) return false;
  const dataCheckString = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join("\n");
  const secretKey = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(BOT_TOKEN));
  const key = await crypto.subtle.importKey("raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(dataCheckString));
  if (toHex(sig) !== hash) return false;
  const authDate = Number(fields.auth_date || "0");
  if (!authDate || Date.now() / 1000 - authDate > 86400) return false;
  return true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { tenant_id, auth } = await req.json();
    if (!tenant_id || !auth) {
      return new Response(JSON.stringify({ error: "BAD_REQUEST" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Vérifie la session de l'appelant.
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const anon = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: `Bearer ${jwt}` } } },
    );
    const { data: { user } } = await anon.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "UNAUTHENTICATED" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Vérifie la signature Telegram.
    if (!(await verifyTelegramAuth(auth))) {
      return new Response(JSON.stringify({ error: "INVALID_SIGNATURE" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const telegramId = Number(auth.id);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 3. L'appelant est-il owner du tenant visé — ou un superadmin ?
    //    (le superadmin peut lier pour le compte d'un partenaire, utile en
    //    impersonation et pour le support.)
    const isSuperadmin = user.app_metadata?.role === "superadmin";
    if (!isSuperadmin) {
      const { data: membership } = await admin
        .from("tenant_users")
        .select("role")
        .eq("tenant_id", tenant_id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!membership || membership.role !== "owner") {
        return new Response(JSON.stringify({ error: "FORBIDDEN" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // 4. Ce compte Telegram est-il déjà lié à un AUTRE tenant ?
    const { data: taken } = await admin
      .from("tenants")
      .select("id")
      .eq("telegram_id", telegramId)
      .neq("id", tenant_id)
      .maybeSingle();
    if (taken) {
      return new Response(JSON.stringify({ error: "ALREADY_LINKED" }), {
        status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Lie.
    await admin.from("tenants").update({
      telegram_id: telegramId,
      telegram_username: auth.username || null,
      telegram_linked_at: new Date().toISOString(),
    }).eq("id", tenant_id);

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      actor_type: "tenant",
      action: "telegram.linked_manual",
      entity_type: "tenant",
      entity_id: tenant_id,
      changes: { telegram_id: telegramId, telegram_username: auth.username || null },
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

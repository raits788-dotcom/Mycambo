import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// ============================================================================
// telegram-login — Connexion « Se connecter avec Telegram » (Lot 4)
// ============================================================================
// Reçoit les données signées du widget Telegram Login, VÉRIFIE la signature
// (HMAC-SHA256 avec le token du bot), retrouve le tenant par telegram_id,
// génère un lien de connexion Supabase (magic link) et le renvoie au front.
//
// Doc signature : https://core.telegram.org/widgets/login#checking-authorization
// ============================================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const SITE_URL = Deno.env.get("SITE_URL") || "https://dev.mycambo.net";

// Importe une clé HMAC à partir de brut.
async function hmacKey(secret: ArrayBuffer): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
}
function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Vérifie la signature Telegram : la clé secrète = SHA256(bot_token), et on
// signe la data_check_string (champs triés, "clé=valeur" joints par \n).
async function verifyTelegramAuth(data: Record<string, string>): Promise<boolean> {
  const { hash, ...fields } = data;
  if (!hash) return false;

  const dataCheckString = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");

  // secret_key = SHA256(bot_token)
  const secretKey = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(BOT_TOKEN));
  const key = await hmacKey(secretKey);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(dataCheckString));
  const computed = toHex(sig);

  // Comparaison + fraîcheur (auth_date < 24h pour éviter le rejeu).
  if (computed !== hash) return false;
  const authDate = Number(fields.auth_date || "0");
  if (!authDate || Date.now() / 1000 - authDate > 86400) return false;
  return true;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = await req.json(); // { id, first_name, username, auth_date, hash, ... }

    // 1. Vérifie la signature Telegram.
    const ok = await verifyTelegramAuth(auth);
    if (!ok) {
      return new Response(JSON.stringify({ error: "INVALID_SIGNATURE" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const telegramId = Number(auth.id);
    if (!telegramId) {
      return new Response(JSON.stringify({ error: "NO_TELEGRAM_ID" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 2. Retrouve le tenant lié à ce compte Telegram.
    const { data: tenant } = await supabase
      .from("tenants")
      .select("id, email")
      .eq("telegram_id", telegramId)
      .maybeSingle();

    if (!tenant) {
      // Compte Telegram non lié : il faut d'abord activer via l'email/bot.
      return new Response(JSON.stringify({ error: "TELEGRAM_NOT_LINKED" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Retrouve l'utilisateur auth du tenant (owner) pour générer un lien.
    const { data: link } = await supabase
      .from("tenant_users")
      .select("user_id")
      .eq("tenant_id", tenant.id)
      .eq("role", "owner")
      .maybeSingle();

    const { data: userList } = await supabase.auth.admin.listUsers();
    const user = userList?.users?.find((u) =>
      (link?.user_id && u.id === link.user_id) || u.email === tenant.email
    );
    if (!user?.email) {
      return new Response(JSON.stringify({ error: "USER_NOT_FOUND" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Génère un lien de connexion Supabase (magic link) pour cet email.
    //    Le front suivra l'action_link pour ouvrir la session.
    const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: user.email,
      // Redirige vers la page de callback qui consomme les jetons du hash et
      // ouvre la session, puis renvoie vers le dashboard. (Un lien direct vers
      // /dashboard laissait les jetons non consommés -> bouclage.)
      options: { redirectTo: `${SITE_URL}/espace-partenaire/callback` },
    });

    if (linkErr || !linkData?.properties?.action_link) {
      return new Response(JSON.stringify({ error: "LINK_FAILED", details: linkErr?.message }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Met à jour le username Telegram au passage (peut avoir changé).
    if (auth.username) {
      await supabase.from("tenants")
        .update({ telegram_username: auth.username })
        .eq("id", tenant.id);
    }

    return new Response(JSON.stringify({
      success: true,
      action_link: linkData.properties.action_link,
    }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

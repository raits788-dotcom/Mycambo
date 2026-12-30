import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

// ============================================================================
// telegram-verify — vérifie un compte Telegram AU MOMENT DE LA DEMANDE
// ----------------------------------------------------------------------------
// Pas de tenant à ce stade : on vérifie seulement la signature du widget
// Telegram Login et on renvoie l'id + le username vérifiés, que le formulaire
// stocke sur la demande. Évite les pseudos tapés erronés.
// ============================================================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";

async function verifyTelegramAuth(data: Record<string, string>): Promise<boolean> {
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

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = await req.json();
    if (!(await verifyTelegramAuth(auth))) {
      return new Response(JSON.stringify({ error: "INVALID_SIGNATURE" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({
      success: true,
      telegram_id: Number(auth.id),
      telegram_username: auth.username || null,
      first_name: auth.first_name || null,
    }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

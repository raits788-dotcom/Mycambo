import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// ============================================================================
// telegram-bot — Webhook du bot Telegram myCAMBO (Lot 3)
// ============================================================================
// Telegram POST ici chaque mise à jour (message, /start, clic bouton).
// Rôle principal : au /start <token>, retrouver le tenant via le jeton de
// liaison, capturer le chat_id, et envoyer le bouton d'activation.
//
// Sécurité : Telegram signe ses appels via un secret d'URL (secret_token)
// qu'on vérifie dans l'en-tête X-Telegram-Bot-Api-Secret-Token.
// ============================================================================

const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const WEBHOOK_SECRET = Deno.env.get("TELEGRAM_WEBHOOK_SECRET") || "";
const SITE_URL = Deno.env.get("SITE_URL") || "https://dev.mycambo.net";
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

// Envoie un message texte (avec clavier inline optionnel).
async function sendMessage(chatId: number, text: string, replyMarkup?: unknown) {
  await fetch(`${TG_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      reply_markup: replyMarkup,
      disable_web_page_preview: true,
    }),
  });
}

// Message d'activation trilingue (le partenaire choisit sa langue sur le site).
function activationText(name: string): string {
  return (
    `🇰🇭 សូមស្វាគមន៍ ${name}! ចុចខាងក្រោមដើម្បីធ្វើឱ្យគណនី myCAMBO របស់អ្នកសកម្ម។\n\n` +
    `🇫🇷 Bienvenue ${name} ! Cliquez ci-dessous pour activer votre accès partenaire myCAMBO et vous connecter en un clic.\n\n` +
    `🇬🇧 Welcome ${name}! Tap below to activate your myCAMBO partner access and log in with one click.`
  );
}

serve(async (req) => {
  // Vérifie le secret d'URL Telegram (anti-usurpation du webhook).
  if (WEBHOOK_SECRET) {
    const got = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (got !== WEBHOOK_SECRET) {
      return new Response("forbidden", { status: 403 });
    }
  }

  let update: any;
  try {
    update = await req.json();
  } catch {
    return new Response("ok"); // Telegram attend toujours 200
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const message = update.message || update.edited_message;
    if (message && typeof message.text === "string") {
      const chatId = message.chat.id as number;
      const text = message.text.trim();

      // /start <token> — liaison d'un compte partenaire
      if (text.startsWith("/start")) {
        const parts = text.split(/\s+/);
        const token = parts[1];

        if (!token) {
          // /start sans token : le bot a bien été démarré (son chat_id est
          // désormais connu), mais on n'a pas de contexte de liaison.
          await sendMessage(
            chatId,
            "🇰🇭 សូមស្វាគមន៍មកកាន់ myCAMBO!\n🇫🇷 Bienvenue sur myCAMBO ! Utilisez le lien d'activation reçu par email pour lier votre compte.\n🇬🇧 Welcome to myCAMBO! Use the activation link from your email to link your account.",
          );
          return new Response("ok");
        }

        // Retrouve le jeton de liaison
        const { data: linkRow } = await supabase
          .from("telegram_link_tokens")
          .select("*, tenants(name)")
          .eq("token", token)
          .maybeSingle();

        if (!linkRow) {
          await sendMessage(chatId, "⚠️ Lien invalide ou expiré. / Link invalid or expired. / តំណមិនត្រឹមត្រូវ។");
          return new Response("ok");
        }
        if (linkRow.expires_at && new Date(linkRow.expires_at) < new Date()) {
          await sendMessage(chatId, "⚠️ Lien expiré. / Link expired. / តំណផុតកំណត់។");
          return new Response("ok");
        }

        // Capture le chat_id + le username Telegram sur le jeton et le tenant.
        const tgUsername = message.from?.username || null;
        await supabase.from("telegram_link_tokens")
          .update({ chat_id: chatId })
          .eq("id", linkRow.id);

        await supabase.from("tenants").update({
          telegram_id: message.from?.id || null,
          telegram_username: tgUsername,
          telegram_linked_at: new Date().toISOString(),
        }).eq("id", linkRow.tenant_id);

        // Lien d'activation du compte (page /a/<token> côté site).
        // On réutilise le magic link du compte : on en génère un frais ici
        // n'est pas nécessaire — le bouton pointe vers la page d'activation
        // qui lira la session. Pour rester simple, on envoie le lien du site.
        const activateUrl = `${SITE_URL}/espace-partenaire/connexion?tg=1`;
        const name = (linkRow as any).tenants?.name || "partenaire";

        await sendMessage(chatId, activationText(name), {
          inline_keyboard: [[
            { text: "✅ Activer / Activate / ធ្វើឱ្យសកម្ម", url: activateUrl },
          ]],
        });

        // Log
        await supabase.from("audit_logs").insert({
          actor_type: "system",
          action: "telegram.linked",
          entity_type: "tenant",
          entity_id: linkRow.tenant_id,
          changes: { chat_id: chatId, telegram_username: tgUsername },
        });

        return new Response("ok");
      }

      // Tout autre message : réponse d'aide minimale.
      await sendMessage(
        chatId,
        "🇫🇷 Je suis le bot myCAMBO. Utilisez votre lien d'activation.\n🇬🇧 I'm the myCAMBO bot. Use your activation link.",
      );
      return new Response("ok");
    }
  } catch (_e) {
    // On renvoie toujours 200 à Telegram pour éviter les ré-essais en boucle.
  }

  return new Response("ok");
});

// ============================================================================
// Edge Function : notify-partner-decision
// ----------------------------------------------------------------------------
// Envoie l'email de décision (approuvée / refusée) à un demandeur partenaire.
//
// APPROUVÉE : l'email affiche TOUJOURS le mot de passe temporaire. La fonction
// create-tenant-from-request (re)génère systématiquement un mot de passe
// temporaire — y compris pour un compte déjà existant — et le renvoie dans
// temp_password. L'ancien comportement « compte existe déjà, mot de passe
// habituel » bloquait les comptes sans mot de passe utilisable ; on l'abandonne.
//
// Réutilise l'Edge Function send-email (SMTP). Verify JWT OFF.
// ============================================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function approvedEmailHtml(name: string, telegramLink?: string | null): string {
  // Bouton Telegram optionnel (Lot 3) : « Activer sur Telegram ». Ouvre le bot
  // via t.me/<bot>?start=<token> ; le bot capture le chat_id et finalise.
  const telegramBlock = telegramLink
    ? `<p style="margin:0 0 16px;">
         <a href="${telegramLink}" style="display:inline-block;background:#229ED9;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;font-size:15px;">
           ✈️ Activer sur Telegram (recommandé)
         </a>
       </p>
       <p style="margin:0 0 16px;font-size:13px;color:#5A6578;">
         Le plus simple : activez et connectez-vous en un clic via Telegram, sans mot de passe.
       </p>`
    : "";
  return _approvedEmailHtml(name, telegramBlock);
}

function _approvedEmailHtml(name: string, telegramBlock: string): string {
  // L'email d'approbation n'embarque PAS de lien d'accès : certains clients
  // mail (Outlook SafeLinks) réécrivent et cassent les liens. L'accès est
  // envoyé séparément par l'équipe myCAMBO (email dédié « Activer mon accès »).
  // Email volontairement simple et robuste (une table, peu de styles inline) :
  // s'affiche correctement partout, Outlook inclus.
  return `
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:24px 0;font-family:Arial,Helvetica,sans-serif;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e6e9ef;">
        <tr><td style="background:#35A85B;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold;">
          Bienvenue sur myCAMBO
        </td></tr>
        <tr><td style="padding:28px;color:#1B3A6B;font-size:15px;line-height:1.6;">
          <p style="margin:0 0 16px;">Bonjour <strong>${name}</strong>,</p>
          <p style="margin:0 0 16px;">
            Bonne nouvelle : votre demande de partenariat a été <strong>approuvée</strong>.
          </p>
          ${telegramBlock}
          <p style="margin:0 0 16px;">
            Vous allez aussi recevoir un email avec votre lien pour définir un
            mot de passe et accéder à votre espace partenaire.
          </p>
          <p style="margin:0 0 4px;font-weight:bold;">Les prochaines étapes :</p>
          <p style="margin:0 0 16px;">
            1. Recevoir votre lien d'accès par email<br>
            2. Définir votre mot de passe<br>
            3. Choisir une formule et compléter vos établissements
          </p>
          <p style="margin:24px 0 0;color:#9AA4B4;font-size:13px;">
            Une question ? Écrivez-nous à contact@mycambo.net
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>`;
}

function rejectedEmailHtml(name: string, reason: string): string {
  return `
  <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:620px;margin:0 auto;color:#1B3A6B;">
    <div style="background:#1B3A6B;padding:22px;border-radius:12px 12px 0 0;">
      <h1 style="color:#fff;margin:0;font-size:20px;">myCAMBO — Suite de votre demande</h1>
    </div>
    <div style="border:1px solid #E6E9EF;border-top:none;border-radius:0 0 12px 12px;padding:24px;">
      <p style="font-size:15px;">Bonjour <strong>${name}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;color:#5A6578;">
        Après étude, nous ne pouvons pas donner suite à votre demande de partenariat pour le moment.
      </p>
      ${reason ? `<div style="background:#F5F7FA;border:1px solid #E6E9EF;border-radius:8px;padding:14px;margin:16px 0;font-size:13px;color:#5A6578;"><strong>Motif :</strong> ${reason}</div>` : ""}
      <p style="font-size:13px;color:#5A6578;">
        Vous pouvez nous recontacter à contact@mycambo.net pour plus d'informations.
      </p>
    </div>
  </div>`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();
    const { request_id, decision, magic_link, telegram_link, temp_password, reason } = body;

    // Récupère la demande pour le nom + l'email.
    const { data: reqRow, error } = await admin
      .from("partner_requests")
      .select("email, legal_representative_name, company_name, legal_name, rejection_reason")
      .eq("id", request_id)
      .maybeSingle();
    if (error || !reqRow) {
      return new Response(JSON.stringify({ error: "REQUEST_NOT_FOUND" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const name = reqRow.legal_representative_name || reqRow.company_name || reqRow.legal_name || "";
    const siteUrl = Deno.env.get("SITE_URL") || "https://dev.mycambo.net";
    const portalUrl = `${siteUrl}/espace-partenaire/connexion`;
    const sendEmailUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-email`;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    let subject: string;
    let html: string;

    if (decision === "approved") {
      subject = "myCAMBO — Votre demande de partenariat est approuvée 🎉";
      html = approvedEmailHtml(name, telegram_link);
    } else {
      subject = "myCAMBO — Suite de votre demande de partenariat";
      html = rejectedEmailHtml(name, reason || reqRow.rejection_reason || "");
    }

    const res = await fetch(sendEmailUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({ to: reqRow.email, subject, html }),
    });

    if (!res.ok) {
      const t = await res.text();
      return new Response(JSON.stringify({ error: "EMAIL_SEND_FAILED", details: t }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

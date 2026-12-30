'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Check, Loader2, Unlink } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import { isImpersonatingNow, impersonateAction } from '@/lib/impersonate-action';

// ============================================================================
// TelegramLinkSection — lier / délier Telegram depuis l'espace partenaire (Lot 4)
// ============================================================================
// - Si déjà lié : affiche le @username et un bouton « Délier ».
// - Sinon : affiche le widget Telegram pour lier le compte courant.
//   Au succès, l'Edge Function telegram-link-account vérifie la signature et
//   enregistre telegram_id sur le tenant de l'utilisateur connecté.
// ============================================================================

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MyCamboBot';

interface Props {
  tenantId: string;
  telegramUsername?: string | null;
  linked: boolean;
  onChange?: () => void;
}

declare global {
  interface Window {
    onTelegramLinkAuth?: (user: Record<string, unknown>) => void;
  }
}

export default function TelegramLinkSection({ tenantId, telegramUsername, linked, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [isLinked, setIsLinked] = useState(linked);
  const [username, setUsername] = useState(telegramUsername || '');

  const supabase = () =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

  useEffect(() => {
    if (isLinked) return;

    window.onTelegramLinkAuth = async (user) => {
      setError('');
      setBusy(true);
      try {
        // En impersonation (superadmin), on passe par impersonate-action qui
        // valide le token d'impersonation au lieu de la session navigateur.
        if (isImpersonatingNow()) {
          await impersonateAction('telegram_link', { auth: user });
        } else {
          const { data: { session } } = await supabase().auth.getSession();
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/telegram-link-account`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                Authorization: `Bearer ${session?.access_token || ''}`,
              },
              body: JSON.stringify({ tenant_id: tenantId, auth: user }),
            }
          );
          const data = await res.json();
          if (!res.ok || !data.success) {
            const messages: Record<string, string> = {
              ALREADY_LINKED: 'Ce compte Telegram est déjà lié à un autre partenaire.',
              FORBIDDEN: "Vous n'êtes pas autorisé à lier ce compte.",
              UNAUTHENTICATED: 'Session expirée. Reconnectez-vous puis réessayez.',
              INVALID_SIGNATURE: 'Vérification Telegram échouée. Réessayez.',
            };
            setError(messages[data.error] || `Liaison impossible (${data.error || 'erreur inconnue'}). Réessayez.`);
            setBusy(false);
            return;
          }
        }
        setIsLinked(true);
        setUsername((user.username as string) || '');
        setBusy(false);
        onChange?.();
      } catch (e) {
        const msg = e instanceof Error ? e.message : '';
        setError(
          msg === 'ALREADY_LINKED'
            ? 'Ce compte Telegram est déjà lié à un autre partenaire.'
            : 'Liaison impossible. Réessayez.'
        );
        setBusy(false);
      }
    };

    const container = containerRef.current;
    if (container && !container.querySelector('script')) {
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.async = true;
      script.setAttribute('data-telegram-login', BOT_USERNAME);
      script.setAttribute('data-size', 'medium');
      script.setAttribute('data-radius', '10');
      script.setAttribute('data-onauth', 'onTelegramLinkAuth(user)');
      script.setAttribute('data-request-access', 'write');
      container.appendChild(script);
    }

    return () => { window.onTelegramLinkAuth = undefined; };
  }, [isLinked, tenantId]);

  const handleUnlink = async () => {
    if (!confirm('Délier votre compte Telegram ? Vous pourrez toujours vous connecter par email.')) return;
    setBusy(true);
    setError('');
    try {
      if (isImpersonatingNow()) {
        await impersonateAction('telegram_unlink');
      } else {
        const { error: updErr } = await supabase()
          .from('tenants')
          .update({ telegram_id: null, telegram_username: null, telegram_linked_at: null })
          .eq('id', tenantId);
        if (updErr) throw updErr;
      }
      setIsLinked(false);
      setUsername('');
      onChange?.();
    } catch {
      setError('Impossible de délier pour le moment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gris-ligne p-6">
      <div className="flex items-center gap-2 mb-4">
        <Send size={16} className="text-[#229ED9]" />
        <h2 className="font-bold text-marine">Connexion Telegram</h2>
      </div>

      {isLinked ? (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-[#2d9150] font-bold">
              <Check size={15} /> Telegram lié
            </span>
            {username && <span className="text-gris-texte">· @{username}</span>}
          </div>
          <button
            onClick={handleUnlink}
            disabled={busy}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline disabled:opacity-50"
          >
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Unlink size={13} />} Délier
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-gris-texte mb-3">
            Liez votre Telegram pour vous connecter en 1 clic, sans mot de passe.
          </p>
          {busy ? (
            <div className="flex items-center gap-2 text-sm text-[#229ED9] font-bold">
              <Loader2 size={15} className="animate-spin" /> Liaison…
            </div>
          ) : (
            <div ref={containerRef} />
          )}
        </>
      )}
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}

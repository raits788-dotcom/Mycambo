'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

// ============================================================================
// TelegramVerifyButton — vérifie le compte Telegram DÈS LA DEMANDE
// ----------------------------------------------------------------------------
// Affiche le widget Telegram Login. Au succès, envoie les données signées à
// l'Edge Function telegram-verify qui valide la signature et renvoie le vrai
// telegram_id. On évite ainsi un pseudo tapé erroné.
// ============================================================================

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MyCamboBot';

interface Props {
  verified: boolean;
  username?: string;
  onVerified: (data: { telegram_id: number; telegram_username: string }) => void;
}

declare global {
  interface Window {
    onTelegramVerify?: (user: Record<string, unknown>) => void;
  }
}

export default function TelegramVerifyButton({ verified, username, onVerified }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (verified) return;

    window.onTelegramVerify = async (user) => {
      setError('');
      setBusy(true);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/telegram-verify`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            },
            body: JSON.stringify(user),
          }
        );
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError('Vérification impossible. Réessayez.');
          setBusy(false);
          return;
        }
        onVerified({ telegram_id: data.telegram_id, telegram_username: data.telegram_username || '' });
        setBusy(false);
      } catch {
        setError('Erreur réseau. Réessayez.');
        setBusy(false);
      }
    };

    const container = containerRef.current;
    if (container && container.childElementCount === 0) {
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.async = true;
      script.setAttribute('data-telegram-login', BOT_USERNAME);
      script.setAttribute('data-size', 'medium');
      script.setAttribute('data-radius', '10');
      script.setAttribute('data-onauth', 'onTelegramVerify(user)');
      script.setAttribute('data-request-access', 'write');
      container.appendChild(script);
    }

    return () => { window.onTelegramVerify = undefined; };
  }, [verified, onVerified]);

  if (verified) {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#2d9150] bg-[#35A85B]/10 rounded-lg px-3 py-2">
        <CheckCircle2 size={15} /> Telegram vérifié{username ? ` · @${username}` : ''}
      </div>
    );
  }

  return (
    <div>
      {busy ? (
        <div className="flex items-center gap-2 text-sm text-[#229ED9] font-bold">
          <Loader2 size={15} className="animate-spin" /> Vérification…
        </div>
      ) : (
        <div ref={containerRef} />
      )}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

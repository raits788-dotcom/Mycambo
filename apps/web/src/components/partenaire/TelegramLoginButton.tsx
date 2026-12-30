'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

// ============================================================================
// TelegramLoginButton — bouton officiel « Login with Telegram » (Lot 4)
// ============================================================================
// Charge le widget officiel telegram-widget.js. Au succès, Telegram appelle
// window.onTelegramAuth(user) avec les données signées. On les envoie à
// l'Edge Function telegram-login qui vérifie la signature et renvoie un
// action_link Supabase ; on suit ce lien pour ouvrir la session.
//
// Prérequis BotFather : /setdomain -> le domaine du site (ex. dev.mycambo.net),
// sinon le widget refuse de s'afficher.
// ============================================================================

const BOT_USERNAME =
  process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'MyCamboBot';

interface Props {
  // Texte d'aide affiché sous le bouton (optionnel).
  helpText?: string;
}

declare global {
  interface Window {
    onTelegramAuth?: (user: Record<string, unknown>) => void;
  }
}

export default function TelegramLoginButton({ helpText }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Callback global appelé par le widget Telegram au succès.
    window.onTelegramAuth = async (user) => {
      setError('');
      setLoading(true);
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/telegram-login`,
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

        if (!res.ok || !data.action_link) {
          if (data.error === 'TELEGRAM_NOT_LINKED') {
            setError(
              "Ce compte Telegram n'est pas encore lié. Activez d'abord votre accès via le lien reçu, puis réessayez."
            );
          } else {
            setError('Connexion Telegram impossible. Réessayez ou utilisez votre email.');
          }
          setLoading(false);
          return;
        }

        // Suit le lien de connexion Supabase -> ouvre la session puis redirige.
        window.location.href = data.action_link;
      } catch {
        setError('Erreur réseau. Réessayez.');
        setLoading(false);
      }
    };

    // Injecte le widget. On vide d'abord le conteneur : le widget crée un
    // <iframe> (pas un <script> persistant), donc un simple garde ne suffisait
    // pas et un double montage (React StrictMode) affichait 2 boutons.
    const container = containerRef.current;
    if (container && container.childElementCount === 0) {
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.async = true;
      script.setAttribute('data-telegram-login', BOT_USERNAME);
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-radius', '12');
      script.setAttribute('data-onauth', 'onTelegramAuth(user)');
      script.setAttribute('data-request-access', 'write');
      container.appendChild(script);
    }

    return () => {
      window.onTelegramAuth = undefined;
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-2">
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[#229ED9] font-bold py-2">
          <Loader2 size={16} className="animate-spin" /> Connexion Telegram…
        </div>
      ) : (
        <div ref={containerRef} />
      )}
      {error && (
        <p className="text-xs text-red-600 text-center max-w-xs">{error}</p>
      )}
      {!error && helpText && (
        <p className="text-[11px] text-gris-doux text-center">{helpText}</p>
      )}
    </div>
  );
}

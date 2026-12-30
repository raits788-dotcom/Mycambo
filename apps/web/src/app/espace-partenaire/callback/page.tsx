'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, AlertCircle } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';

// ============================================================================
// Callback de connexion (magic link Telegram / email)
// ----------------------------------------------------------------------------
// Le magic link renvoie les jetons dans le FRAGMENT d'URL (#access_token=...).
// @supabase/ssr ne les consomme pas tout seul : cette page les lit, établit la
// session via setSession(), puis redirige vers le dashboard. Évite le bouclage
// « token dans l'URL mais session non ouverte ».
// ============================================================================

export default function PartnerCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Jetons passés dans le hash (#access_token=...&refresh_token=...)
      const hash = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
      const params = new URLSearchParams(hash);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      const errDesc = params.get('error_description');

      if (errDesc) {
        setError(decodeURIComponent(errDesc));
        return;
      }

      try {
        if (access_token && refresh_token) {
          const { error: setErr } = await supabase.auth.setSession({ access_token, refresh_token });
          if (setErr) throw setErr;
        } else {
          // Pas de jetons dans le hash : peut-être déjà une session (cookie).
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            setError('Lien de connexion invalide ou expiré. Réessayez.');
            return;
          }
        }

        // Nettoie le hash de l'URL puis redirige.
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', window.location.pathname);
        }
        router.replace('/espace-partenaire/dashboard');
      } catch (e) {
        setError((e as Error).message || 'Connexion impossible.');
      }
    })();
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      {error ? (
        <div className="max-w-sm w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <AlertCircle size={28} className="text-red-500 mx-auto mb-3" />
          <p className="text-sm text-red-700 mb-4">{error}</p>
          <a
            href="/espace-partenaire/connexion"
            className="inline-block bg-marine text-white font-bold py-2.5 px-6 rounded-full text-sm"
          >
            Retour à la connexion
          </a>
        </div>
      ) : (
        <div className="text-center">
          <Loader2 size={28} className="text-marine animate-spin mx-auto mb-3" />
          <p className="text-sm text-gris-texte">Connexion en cours…</p>
        </div>
      )}
    </div>
  );
}

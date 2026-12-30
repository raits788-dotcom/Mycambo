'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2, AlertTriangle, X } from 'lucide-react';
import PartnerSidebar from '@/components/partenaire/PartnerSidebar';
import PartnerTopBar from '@/components/partenaire/PartnerTopBar';
import ImpersonationBanner from '@/components/partenaire/ImpersonationBanner';
import { getImpersonatedTenant, clearImpersonation } from '@/lib/impersonation';
import { createBrowserClient } from '@supabase/ssr';

const TOKEN_KEY = 'mycambo_impersonate_token';

export default function PartnerAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [isPartnerSession, setIsPartnerSession] = useState(false);
  const [partnerBannerDismissed, setPartnerBannerDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      let token: string | null = null;

      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        const urlToken = url.searchParams.get('impersonate');

        if (urlToken) {
          sessionStorage.setItem(TOKEN_KEY, urlToken);
          token = urlToken;
        } else {
          token = sessionStorage.getItem(TOKEN_KEY);
        }
      }

      // 1. Mode IMPERSONATION (SuperAdmin qui se fait passer pour un tenant)
      if (token) {
        const tenant = await getImpersonatedTenant();
        if (cancelled) return;

        if (tenant) {
          setIsImpersonating(true);
          setAuthorized(true);
          setChecking(false);

          const url = new URL(window.location.href);
          if (url.searchParams.has('impersonate')) {
            url.searchParams.delete('impersonate');
            window.history.replaceState({}, '', url.toString());
          }
          return;
        }
        clearImpersonation();
      }

      // 2. Mode NORMAL (session partenaire)
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;

      if (!session) {
        if (pathname !== '/espace-partenaire/connexion') {
          router.replace('/espace-partenaire/connexion');
        }
        return;
      }

      // ▼▼▼ FORCER LE CHANGEMENT DE MDP ▼▼▼
      // Exception : un partenaire LIÉ À TELEGRAM se connecte sans mot de passe,
      // on ne lui impose donc pas d'en définir un. (Il peut toujours en créer
      // un plus tard depuis Paramètres s'il le souhaite.)
      const mustChange = session.user.user_metadata?.must_change_password === true;
      if (mustChange && pathname !== '/espace-partenaire/changer-mot-de-passe') {
        let telegramLinked = false;
        try {
          const { data: link } = await supabase
            .from('tenant_users')
            .select('tenants(telegram_id)')
            .eq('user_id', session.user.id)
            .limit(1)
            .maybeSingle();
          telegramLinked = !!(link?.tenants as any)?.telegram_id;
        } catch { /* best-effort : en cas d'échec, on garde le comportement normal */ }

        if (!telegramLinked) {
          router.replace('/espace-partenaire/changer-mot-de-passe');
          return;
        }
      }
      // ▲▲▲ FIN DÉTECTION ▲▲▲

      setIsPartnerSession(true);

      setAuthorized(true);
      setChecking(false);
    })();

    return () => { cancelled = true; };
  }, [router, pathname]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gris-fond">
        <Loader2 size={24} className="text-marine animate-spin" />
      </div>
    );
  }

  if (!authorized) return null;

  const showPartnerBanner = isPartnerSession && !isImpersonating && !partnerBannerDismissed;
  const showImpersonationBanner = isImpersonating;

  return (
    <div className="min-h-screen bg-gris-fond">
      {/* Bandeau violet — Impersonation SuperAdmin */}
      {showImpersonationBanner && <ImpersonationBanner />}

      {/* Bandeau jaune — Partenaire admin de son espace */}
      {showPartnerBanner && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-yellow-400 text-yellow-950 px-4 py-2 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2 text-xs font-bold">
            <AlertTriangle size={14} />
            MODE ADMIN PARTENAIRE — Vous gérez votre espace myCAMBO
          </div>
          <button
            onClick={() => setPartnerBannerDismissed(true)}
            aria-label="Fermer"
            className="flex items-center gap-1 text-xs font-bold bg-yellow-950/10 hover:bg-yellow-950/20 px-3 py-1 rounded-full"
          >
            <X size={12} /> Fermer
          </button>
        </div>
      )}

      <div className={`flex ${(showImpersonationBanner || showPartnerBanner) ? 'pt-10' : ''}`}>
        <PartnerSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <PartnerTopBar />
          <main className="flex-1 p-6 md:p-8 overflow-x-hidden">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
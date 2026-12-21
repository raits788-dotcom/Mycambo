'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { Mail, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { useLang } from '@/lib/i18n/LanguageContext';

export default function ForgotPasswordPage() {
  const { t } = useLang();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
      // On ne révèle jamais si le compte existe (anti-énumération) : succès affiché
      // quel que soit le résultat.
      await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      setSent(true);
    } catch {
      setError(t('pwd.err_generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] bg-gris-fond flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gris-ligne shadow-cb-md p-7">
        {sent ? (
          <div className="text-center">
            <CheckCircle2 size={44} className="text-ic-vert mx-auto mb-4" />
            <h1 className="text-xl font-extrabold text-marine mb-2">{t('pwd.sent_title')}</h1>
            <p className="text-sm text-gris-texte leading-relaxed mb-6">{t('pwd.sent_text')}</p>
            <Link
              href="/connexion"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-marine hover:underline"
            >
              <ArrowLeft size={14} /> {t('pwd.back_login')}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-extrabold text-marine mb-1">{t('pwd.forgot_title')}</h1>
            <p className="text-sm text-gris-texte leading-relaxed mb-5">{t('pwd.forgot_sub')}</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-ink uppercase tracking-wider">
                  {t('pwd.email')}
                </label>
                <div className="relative mt-1.5">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@email.com"
                    className="w-full pl-10 pr-3 py-2.5 text-sm border border-gris-ligne rounded-lg focus:outline-none focus:border-marine"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full inline-flex items-center justify-center gap-2 bg-marine text-white font-bold text-sm py-3 rounded-full hover:bg-marine-dark transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                {loading ? t('pwd.sending') : t('pwd.send_link')}
              </button>
            </form>

            <div className="mt-5 text-center">
              <Link
                href="/connexion"
                className="inline-flex items-center gap-1.5 text-xs text-gris-texte hover:text-marine"
              >
                <ArrowLeft size={13} /> {t('pwd.back_login')}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

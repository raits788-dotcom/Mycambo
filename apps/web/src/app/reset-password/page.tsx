'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Lock, Eye, EyeOff, CheckCircle2, Loader2 } from 'lucide-react';
import { useLang } from '@/lib/i18n/LanguageContext';

export default function ResetPasswordPage() {
  const { t } = useLang();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Supabase place une session de récupération à l'arrivée via le lien email.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true);
    });
    // Au cas où la session est déjà posée.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError(t('pwd.err_short'));
      return;
    }
    if (password !== confirm) {
      setError(t('pwd.err_mismatch'));
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(t('pwd.err_link'));
      } else {
        setDone(true);
        setTimeout(() => router.push('/connexion'), 2500);
      }
    } catch {
      setError(t('pwd.err_generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-200px)] bg-gris-fond flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gris-ligne shadow-cb-md p-7">
        {done ? (
          <div className="text-center">
            <CheckCircle2 size={44} className="text-ic-vert mx-auto mb-4" />
            <h1 className="text-xl font-extrabold text-marine mb-2">{t('pwd.done_title')}</h1>
            <p className="text-sm text-gris-texte leading-relaxed mb-6">{t('pwd.done_text')}</p>
            <Link href="/connexion" className="inline-flex items-center gap-1.5 text-sm font-bold text-marine hover:underline">
              {t('pwd.go_login')}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-extrabold text-marine mb-1">{t('pwd.reset_title')}</h1>
            <p className="text-sm text-gris-texte leading-relaxed mb-5">{t('pwd.reset_sub')}</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <PasswordField
                label={t('pwd.new')}
                value={password}
                onChange={setPassword}
                show={show}
                toggle={() => setShow((v) => !v)}
              />
              <PasswordField
                label={t('pwd.confirm')}
                value={confirm}
                onChange={setConfirm}
                show={show}
                toggle={() => setShow((v) => !v)}
              />

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={loading || !ready}
                className="w-full inline-flex items-center justify-center gap-2 bg-marine text-white font-bold text-sm py-3 rounded-full hover:bg-marine-dark transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Lock size={15} />}
                {loading ? t('pwd.updating') : t('pwd.update')}
              </button>
              {!ready && !error && (
                <p className="text-[11px] text-gris-doux text-center">{t('common.loading')}</p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function PasswordField({
  label, value, onChange, show, toggle,
}: {
  label: string; value: string; onChange: (v: string) => void; show: boolean; toggle: () => void;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-ink uppercase tracking-wider">{label}</label>
      <div className="relative mt-1.5">
        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
        <input
          type={show ? 'text' : 'password'}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          className="w-full pl-10 pr-10 py-2.5 text-sm border border-gris-ligne rounded-lg focus:outline-none focus:border-marine"
        />
        <button
          type="button"
          onClick={toggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gris-doux hover:text-marine"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

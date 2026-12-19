'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { X, Send, CheckCircle2, MessageCircle } from 'lucide-react';
import { applyToJobOffer, type PublicJobOffer } from '@/lib/ads';
import { useLang } from '@/lib/i18n/LanguageContext';

export default function ApplyModal({
  offer,
  onClose,
}: {
  offer: PublicJobOffer;
  onClose: () => void;
}) {
  const { t } = useLang();
  const [mode, setMode] = useState<'apply' | 'contact'>('apply');
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSending(true);
    setError('');
    const res = await applyToJobOffer({
      job_offer_id: offer.id,
      business_id: offer.business_id,
      candidate_name: form.name.trim(),
      candidate_email: form.email.trim() || undefined,
      candidate_phone: form.phone.trim() || undefined,
      message: form.message.trim() || undefined,
      offer_title: offer.title,
      business_name: offer.business_name,
      business_slug: offer.business_slug,
    });
    setSending(false);
    if (res.ok) setDone(true);
    else setError("Impossible d'envoyer la candidature. Réessayez.");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-marine-dark/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full md:max-w-md rounded-t-2xl md:rounded-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="flex items-start justify-between p-5 pb-3 sticky top-0 bg-white">
          <div className="min-w-0 pr-3">
            <h3 className="text-base font-extrabold text-marine leading-tight">
              {done ? t('emploi.sent_title') : t('emploi.apply_title')}
            </h3>
            <p className="text-xs text-gris-texte truncate">
              {offer.title} — {offer.business_name}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gris-doux hover:text-marine flex-shrink-0">
            <X size={20} />
          </button>
        </div>

        {done ? (
          <div className="px-5 pb-6 text-center">
            <CheckCircle2 size={44} className="text-ic-vert mx-auto mb-3" />
            <p className="text-sm text-gris-texte leading-relaxed mb-5">
              {t('emploi.apply_sent_text')}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-marine text-white font-bold text-sm py-3 rounded-full"
            >
              {t('emploi.close')}
            </button>
          </div>
        ) : (
          <div className="px-5 pb-6">
            {/* Choix du mode */}
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => setMode('apply')}
                className={`flex-1 border rounded-xl p-3 text-center transition-all ${
                  mode === 'apply' ? 'border-marine bg-marine text-white' : 'border-gris-ligne text-gris-texte'
                }`}
              >
                <Send size={18} className="mx-auto mb-1" />
                <span className="text-xs font-bold">{t('emploi.apply_on_mycambo')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('contact')}
                className={`flex-1 border rounded-xl p-3 text-center transition-all ${
                  mode === 'contact' ? 'border-marine bg-marine text-white' : 'border-gris-ligne text-gris-texte'
                }`}
              >
                <MessageCircle size={18} className="mx-auto mb-1" />
                <span className="text-xs font-bold">{t('emploi.contact_directly')}</span>
              </button>
            </div>

            {mode === 'contact' ? (
              <div className="text-center py-4">
                <p className="text-sm text-gris-texte leading-relaxed mb-4">
                  {t('emploi.contact_help')}
                </p>
                <Link
                  href={`/commerce/${offer.business_slug}`}
                  className="inline-flex items-center justify-center gap-2 w-full bg-marine text-white font-bold text-sm py-3 rounded-full"
                >
                  <MessageCircle size={16} /> {t('emploi.see_contact')}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <Field label={t('emploi.your_name')} required>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Sophea Chan"
                    className="w-full text-sm border border-gris-ligne rounded-lg px-3 py-2.5 focus:outline-none focus:border-marine"
                  />
                </Field>
                <Field label={t('emploi.email')}>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="vous@email.com"
                    className="w-full text-sm border border-gris-ligne rounded-lg px-3 py-2.5 focus:outline-none focus:border-marine"
                  />
                </Field>
                <Field label={t('emploi.phone_telegram')}>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+855 …"
                    className="w-full text-sm border border-gris-ligne rounded-lg px-3 py-2.5 focus:outline-none focus:border-marine"
                  />
                </Field>
                <Field label={t('emploi.message')}>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder={t('emploi.message_placeholder')}
                    className="w-full text-sm border border-gris-ligne rounded-lg px-3 py-2.5 focus:outline-none focus:border-marine resize-none"
                  />
                </Field>

                {error && <p className="text-xs text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={sending || !form.name.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 bg-marine text-white font-bold text-sm py-3 rounded-full disabled:opacity-60"
                >
                  <Send size={15} /> {sending ? t('emploi.sending') : t('emploi.send_application')}
                </button>
                <p className="text-[10px] text-gris-doux text-center leading-relaxed">
                  {t('emploi.apply_note')}
                </p>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-bold text-marine mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

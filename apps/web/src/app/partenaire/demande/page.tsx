'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Check } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import WizardProgress from './components/WizardProgress';
import Step1Company from './components/Step1Company';
import Step2Establishments from './components/Step2Establishments';
import Step3Details from './components/Step3Details';
import Step3Photos from './components/Step3Photos';
import Step4Motivation from './components/Step4Motivation';
import Step5Verification from './components/Step5Verification';
import LangSelector from './components/LangSelector';
import { WizardLangProvider, useWizardLang } from './WizardLangContext';

// Un établissement déclaré dans la demande (étapes 2 + 3 Détails).
export interface DemandeEstablishment {
  // Identité (étape 2)
  name: string;
  family_slug: string;    // famille (catégorie racine) choisie
  category_id: string;    // sous-catégorie PRINCIPALE (id en base)
  category: string;       // libellé sous-catégorie principale (compat + Edge fallback slug)
  secondary_category_ids: string[]; // sous-catégories secondaires (0 à 2, max 3 au total)
  city: string;
  address: string;
  website_url: string;
  facebook_url: string;
  google_maps_url: string;
  // Détails (étape 3) — alimentent directement la fiche publique. Optionnels.
  tagline: string;        // accroche -> sous-titre de la fiche
  description: string;    // présentation -> onglet Présentation
  public_phone: string;   // téléphone public (≠ représentant)
  public_email: string;   // email public
  hours: string | import('@/lib/hours').StructuredHours;  // horaires structurés (ou libre, rétrocompat)
  services: string[];     // services cochés (wifi, parking…)
  price_range: string;    // "€" | "€€" | "€€€"
  languages: string[];    // FR / EN / KH / …
}

export interface WizardData {
  // Étape 1 — LE DEMANDEUR (futur admin du tenant)
  structure_type: string;
  registration_authority: string;
  legal_name: string;
  registration_number: string;
  legal_representative_name: string;
  legal_representative_phone: string;
  email: string;
  phone: string;

  // Étape 2 — SES ÉTABLISSEMENTS (catégorie par établissement)
  establishments: DemandeEstablishment[];

  // Étape 3
  photo_exterior_url: string;
  photo_interior_url: string;
  photo_representative_id_url: string;

  // Étape 4
  motivation: string;
  how_found_us: string;

  // Étape 5
  accepts_terms: boolean;
  email_verified: boolean;
}

const EMPTY_ESTABLISHMENT: DemandeEstablishment = {
  name: '', family_slug: '', category_id: '', category: '', secondary_category_ids: [],
  city: '', address: '', website_url: '', facebook_url: '', google_maps_url: '',
  tagline: '', description: '', public_phone: '', public_email: '',
  hours: '', services: [], price_range: '', languages: [],
};

const INITIAL_DATA: WizardData = {
  structure_type: '',
  registration_authority: '',
  legal_name: '',
  registration_number: '',
  legal_representative_name: '',
  legal_representative_phone: '',
  email: '',
  phone: '',
  establishments: [{ ...EMPTY_ESTABLISHMENT }],
  photo_exterior_url: '',
  photo_interior_url: '',
  photo_representative_id_url: '',
  motivation: '',
  how_found_us: '',
  accepts_terms: false,
  email_verified: false,
};

export default function PartnerRequestWizard() {
  return (
    <WizardLangProvider>
      <WizardInner />
    </WizardLangProvider>
  );
}

function WizardInner() {
  const { t } = useWizardLang();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>(INITIAL_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const TOTAL_STEPS = 6;

  const updateData = (updates: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const canGoNext = (): boolean => {
    if (step === 1) {
      // N° d'enregistrement requis uniquement pour company + ngo
      const requiresReg = data.structure_type === 'company' || data.structure_type === 'ngo';
      return !!(
        data.structure_type &&
        data.legal_name &&
        (!requiresReg || data.registration_number) &&
        data.legal_representative_name &&
        data.legal_representative_phone &&
        data.email
      );
    }
    if (step === 2) {
      // Chaque établissement : nom + famille + sous-catégorie + ville.
      return data.establishments.every(
        (e) => e.name && e.family_slug && e.category_id && e.city
      );
    }
    if (step === 3) {
      // Détails : tout optionnel -> toujours franchissable.
      return true;
    }
    if (step === 4) {
      return !!(data.photo_exterior_url && data.photo_interior_url);
    }
    if (step === 5) {
      return data.motivation.length >= 50;
    }
    if (step === 6) {
      return data.accepts_terms && data.email_verified;
    }
    return false;
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS && canGoNext()) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep(step - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    if (!canGoNext()) return;
    setSubmitting(true);

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // ── Verrou d'unicité email (côté serveur) ─────────────────────────────
      // Un email ne peut exister qu'une seule fois : refusé s'il a déjà un
      // compte Auth ou une demande en attente/approuvée. Vérifié par une Edge
      // Function service_role (anti-contournement côté client).
      const availRes = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/check-email-available`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: data.email }),
        }
      );
      const avail = await availRes.json().catch(() => ({ available: false }));
      if (!avail.available) {
        const msg =
          avail.reason === 'ACCOUNT_EXISTS'
            ? t.email_account_exists
            : avail.reason === 'REQUEST_EXISTS'
            ? t.email_request_exists
            : t.email_not_usable;
        alert(msg);
        setSubmitting(false);
        return;
      }

      // Les champs demande (p_category/p_city/réseaux) reflètent le 1er
      // établissement pour compat avec la RPC existante ; le détail par
      // établissement vit dans le jsonb p_establishments (famille,
      // category_id, ville, adresse, réseaux) et sert à l'Edge Function.
      const first = data.establishments[0] || ({} as DemandeEstablishment);

      const { data: requestId, error } = await supabase.rpc('submit_partner_request', {
        p_company_name: data.legal_name,
        p_email: data.email,
        p_phone: data.phone || data.legal_representative_phone,
        p_city: first.city || null,
        p_category: first.category || null,
        p_structure_type: data.structure_type,
        p_registration_authority: data.registration_authority || null,
        p_legal_name: data.legal_name,
        p_registration_number: data.registration_number || null,
        p_legal_representative_name: data.legal_representative_name,
        p_legal_representative_phone: data.legal_representative_phone,
        p_establishment_type: first.category || null,
        p_establishment_count: data.establishments.length,
        p_establishments: data.establishments,
        p_website_url: first.website_url || null,
        p_facebook_url: first.facebook_url || null,
        p_google_maps_url: first.google_maps_url || null,
        p_photo_exterior_url: data.photo_exterior_url,
        p_photo_interior_url: data.photo_interior_url,
        p_photo_representative_id_url: data.photo_representative_id_url || null,
        p_motivation: data.motivation,
        p_how_found_us: data.how_found_us || null,
        p_accepts_terms: data.accepts_terms,
      });

      if (error) throw error;

      // Notifie l'admin
      await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/notify-admin-new-request`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ request_id: requestId }),
        }
      );

      setSubmitted(true);
    } catch (err) {
      console.error('Erreur:', err);
      alert(t.submit_error + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section className="min-h-[calc(100vh-160px)] bg-gris-fond flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <Check size={32} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-extrabold text-marine mb-3">
            {t.done_title}
          </h1>
          <p className="text-sm text-gris-texte leading-relaxed mb-6">
            {t.done_text_1} <b>{t.done_48h}</b>{t.done_text_2}
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6 text-left">
            <p className="text-xs text-blue-800">
              <b>{t.done_next_title}</b>
              <br />
              1. {t.done_next_1}
              <br />
              2. {t.done_next_2}
              <br />
              3. {t.done_next_3}
              <br />
              4. {t.done_next_4}
            </p>
          </div>
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 bg-marine text-white font-bold px-6 py-3 rounded-full hover:bg-marine-dark transition-colors text-sm w-full"
          >
            {t.done_home}
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-gris-fond min-h-[calc(100vh-160px)] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Sélecteur de langue — présent dès l'étape 1, persistant partout */}
        <div className="flex justify-end mb-3">
          <LangSelector />
        </div>

        {/* En-tête */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-extrabold text-marine mb-2">
            {t.header_title}
          </h1>
          <p className="text-sm text-gris-texte">
            {t.header_subtitle}
          </p>
        </div>

        {/* Barre de progression */}
        <WizardProgress currentStep={step} totalSteps={TOTAL_STEPS} />

        {/* Formulaire */}
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
          {step === 1 && <Step1Company data={data} updateData={updateData} />}
          {step === 2 && <Step2Establishments data={data} updateData={updateData} />}
          {step === 3 && <Step3Details data={data} updateData={updateData} />}
          {step === 4 && <Step3Photos data={data} updateData={updateData} />}
          {step === 5 && <Step4Motivation data={data} updateData={updateData} />}
          {step === 6 && <Step5Verification data={data} updateData={updateData} />}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 gap-4">
          <button
            type="button"
            onClick={handlePrev}
            disabled={step === 1}
            className="flex items-center gap-2 text-sm font-bold border border-gris-ligne text-marine px-5 py-3 rounded-full hover:border-marine transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft size={14} />
            {t.nav_prev}
          </button>

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext()}
              className="flex items-center gap-2 text-sm font-bold bg-marine text-white px-6 py-3 rounded-full hover:bg-marine-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.nav_next}
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canGoNext() || submitting}
              className="flex items-center gap-2 text-sm font-bold bg-green-600 text-white px-6 py-3 rounded-full hover:bg-green-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  {t.nav_submitting}
                </>
              ) : (
                <>
                  <Check size={14} />
                  {t.nav_submit}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
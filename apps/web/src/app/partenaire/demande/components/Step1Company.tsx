'use client';

import { Building2, Store, User, Landmark, Phone, Mail, AlertCircle, Shield, CheckCircle2, Check, Send } from 'lucide-react';
import type { WizardData } from '../page';
import { useWizardLang } from '../WizardLangContext';
import TelegramVerifyButton from '@/components/partenaire/TelegramVerifyButton';

interface Props {
  data: WizardData;
  updateData: (updates: Partial<WizardData>) => void;
}

// ─── 4 types regroupés (fini les doublons) ──────────────────────────────────
// id conservé compatible base/RPC ; requiresRegistration pilote le bloc N°.
// kind pilote les libellés adaptatifs (legal / small / org).
const STRUCTURE_TYPES = [
  { id: 'company', key: 'registered', icon: Building2, requiresRegistration: true, authority: 'MoC / MoI', kind: 'legal' as const },
  { id: 'commercial', key: 'shop', icon: Store, requiresRegistration: false, authority: null, kind: 'small' as const },
  { id: 'individual', key: 'individual', icon: User, requiresRegistration: false, authority: null, kind: 'small' as const },
  { id: 'public', key: 'institution', icon: Landmark, requiresRegistration: false, authority: null, kind: 'org' as const },
] as const;

const CHANNELS = ['telegram', 'facebook', 'whatsapp', 'instagram', 'wechat', 'phone'];
const CHANNEL_EMOJI: Record<string, string> = {
  telegram: '✈️', facebook: '📘', whatsapp: '🟢', instagram: '📸', wechat: '💬', phone: '📞',
};

// Badge Obligatoire / Facultatif en toutes lettres.
function Badge({ required, label }: { required: boolean; label: string }) {
  return required ? (
    <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-white bg-orange-500 px-2 py-0.5 rounded-full uppercase tracking-wide">● {label}</span>
  ) : (
    <span className="text-[9px] font-extrabold text-gris-texte bg-gris-fond border border-gris-ligne px-2 py-0.5 rounded-full uppercase tracking-wide">{label}</span>
  );
}

export default function Step1Company({ data, updateData }: Props) {
  const { t } = useWizardLang();
  const selected = STRUCTURE_TYPES.find((s) => s.id === data.structure_type);
  const requiresRegistration = selected?.requiresRegistration ?? false;
  const kind = selected?.kind ?? 'small';

  const nameLabel = kind === 'legal' ? t.s1_name_legal : kind === 'org' ? t.s1_name_org : t.s1_name_small;
  const namePh = kind === 'legal' ? t.s1_name_ph_legal : kind === 'org' ? t.s1_name_ph_org : t.s1_name_ph_small;
  const repLabel = kind === 'legal' ? t.s1_rep_legal : kind === 'org' ? t.s1_rep_org : t.s1_rep_small;
  const repPhoneLabel = kind === 'legal' ? t.s1_repphone_legal : kind === 'org' ? t.s1_repphone_org : t.s1_repphone_small;
  const emailHelp = kind === 'legal' ? t.s1_email_help_legal : t.s1_email_help_small;

  const handleStructureChange = (s: (typeof STRUCTURE_TYPES)[number]) => {
    updateData({
      structure_type: s.id,
      registration_authority: s.authority || '',
    });
  };

  const inputCls = 'w-full px-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-marine flex items-center gap-2 mb-1">
          <Building2 size={18} /> {t.s1_title}
        </h2>
        <p className="text-xs text-gris-texte">{t.s1_subtitle}</p>
      </div>

      {/* Bandeau rassurant Obligatoire / Facultatif */}
      <div className="bg-[#F0F6FF] border border-[#D6E4FB] rounded-xl p-3 flex items-start gap-2.5 text-xs text-marine">
        <span className="text-base leading-none">😊</span>
        <span>
          <b>{t.s1_legend_1}</b>{t.s1_legend_2}
          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-white bg-orange-500 px-1.5 py-0.5 rounded-full uppercase align-middle">● {t.badge_required}</span>
          {t.s1_legend_3}
          <span className="text-[9px] font-extrabold text-gris-texte bg-white border border-gris-ligne px-1.5 py-0.5 rounded-full uppercase align-middle">{t.badge_optional}</span>
          {t.s1_legend_4}
        </span>
      </div>

      {/* Type de structure — 4 cartes */}
      <div className="pl-3 border-l-[3px] border-orange-500">
        <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">
          {t.s1_type_label.replace(' *', '')} <Badge required label={t.badge_required} />
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {STRUCTURE_TYPES.map((s) => {
            const Icon = s.icon;
            const on = data.structure_type === s.id;
            const typeT = t.s1_types4[s.key as keyof typeof t.s1_types4];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStructureChange(s)}
                className={'text-left p-3 rounded-xl border-2 transition-all flex items-start gap-3 ' +
                  (on ? 'border-marine bg-marine/5' : 'border-gris-ligne hover:border-marine/50 hover:bg-gris-fond')}
              >
                <div className={'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ' + (on ? 'bg-marine text-white' : 'bg-gris-fond text-marine')}>
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={'font-bold text-sm ' + (on ? 'text-marine' : 'text-gris-texte')}>{typeT.label}</span>
                    {on && <CheckCircle2 size={12} className="text-marine" />}
                  </div>
                  <div className="text-[10px] text-gris-doux mt-0.5">{typeT.description}</div>
                  <span className={'inline-block mt-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full ' + (s.requiresRegistration ? 'bg-marine/10 text-marine-light' : 'bg-amber-100 text-amber-700')}>
                    {s.requiresRegistration ? '✓ ' : '📷 '}{typeT.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Message conditionnel rouge / ambre */}
      {data.structure_type && (
        <div className={'rounded-lg p-3 flex items-start gap-2 ' + (requiresRegistration ? 'bg-red-50 border border-red-200' : 'bg-amber-50 border border-amber-200')}>
          {requiresRegistration ? <AlertCircle size={14} className="text-red-600 flex-shrink-0 mt-0.5" /> : <Shield size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />}
          <div className="text-xs">
            {requiresRegistration ? (
              <span className="text-red-800"><b>{t.s1_reg_required_1}</b>{t.s1_reg_required_2((selected ? t.s1_types4[selected.key as keyof typeof t.s1_types4].label.toLowerCase() : ''), selected?.authority || '')}</span>
            ) : (
              <span className="text-amber-800"><b>{t.s1_reg_reinforced_1}</b> {t.s1_reg_reinforced_2}<b>{t.s1_reg_reinforced_id}</b>{t.s1_reg_reinforced_mid}<b>{t.s1_reg_reinforced_photos}</b>{t.s1_reg_reinforced_end}</span>
            )}
          </div>
        </div>
      )}

      {/* Nom / raison sociale — libellé adaptatif */}
      <div className="pt-2 space-y-4">
        <div className="pl-3 border-l-[3px] border-orange-500">
          <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">
            {nameLabel} <Badge required label={t.badge_required} />
          </label>
          <input type="text" value={data.legal_name} onChange={(e) => updateData({ legal_name: e.target.value })} placeholder={namePh} className={inputCls} />
          <p className="text-[10px] text-gris-doux mt-1">{t.s1_legal_name_help}</p>
        </div>

        {/* N° enregistrement : requis (company/ngo) ou optionnel */}
        {requiresRegistration ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="pl-3 border-l-[3px] border-orange-500">
              <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{t.s1_authority_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
              <input type="text" value={data.registration_authority || ''} onChange={(e) => updateData({ registration_authority: e.target.value })} placeholder={t.s1_authority_ph} className={inputCls} />
            </div>
            <div className="pl-3 border-l-[3px] border-orange-500">
              <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{t.s1_reg_number_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
              <input type="text" value={data.registration_number} onChange={(e) => updateData({ registration_number: e.target.value })} placeholder={t.s1_reg_number_ph} className={inputCls + ' font-mono'} />
            </div>
          </div>
        ) : data.structure_type ? (
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{t.s1_reg_number_opt_label.replace(' (optionnel)', '').replace(' (optional)', '')} <Badge required={false} label={t.badge_optional} /></label>
            <input type="text" value={data.registration_number} onChange={(e) => updateData({ registration_number: e.target.value })} placeholder={t.s1_reg_number_opt_ph} className={inputCls + ' font-mono'} />
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="pl-3 border-l-[3px] border-orange-500">
            <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{repLabel} <Badge required label={t.badge_required} /></label>
            <input type="text" value={data.legal_representative_name} onChange={(e) => updateData({ legal_representative_name: e.target.value })} placeholder={t.s1_rep_ph} className={inputCls} />
          </div>
          <div className="pl-3 border-l-[3px] border-orange-500">
            <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{repPhoneLabel} <Badge required label={t.badge_required} /></label>
            <div className="relative">
              <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
              <input type="tel" value={data.legal_representative_phone} onChange={(e) => updateData({ legal_representative_phone: e.target.value })} placeholder={t.s1_rep_phone_ph} className={'w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none'} />
            </div>
          </div>
        </div>
      </div>

      {/* Section contact : réseau préféré + email optionnel */}
      <div className="pt-4 border-t border-gris-ligne space-y-4">
        <h3 className="text-xs font-bold text-marine uppercase flex items-center gap-2"><Send size={13} /> {t.s1_contact_section}</h3>

        {/* Réseau préféré — obligatoire, sélection bien visible */}
        <div className="pl-3 border-l-[3px] border-orange-500">
          <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-1">
            {t.s1_channel_label}
            <span className="text-[9px] font-extrabold text-white bg-[#229ED9] px-2 py-0.5 rounded-full">{t.s1_channel_new}</span>
            <Badge required label={t.badge_required} />
          </label>
          <p className="text-[11px] text-gris-doux mb-2.5">{t.s1_channel_help}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CHANNELS.map((c) => {
              const on = data.preferred_channel === c;
              const emoji = CHANNEL_EMOJI[c] || '';
              return (
                <button key={c} type="button" onClick={() => updateData({ preferred_channel: c })}
                  className={'relative px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-all flex items-center justify-center gap-1.5 ' +
                    (on ? 'border-ic-vert bg-ic-vert text-white shadow-sm' : 'border-gris-ligne bg-white text-gris-texte hover:border-ic-vert/60 hover:bg-ic-vert/5')}>
                  <span className="text-base">{emoji}</span>
                  {t.s1_channels[c] || c}
                  {on && <Check size={14} className="absolute top-1.5 right-1.5" />}
                </button>
              );
            })}
          </div>

          {/* Champ identifiant : apparaît et s'adapte APRÈS le choix du réseau */}
          {data.preferred_channel && (
            <div className="mt-3 bg-ic-vert/5 border border-ic-vert/25 rounded-xl p-3">
              <label className="flex items-center gap-2 text-xs font-bold text-marine mb-1.5">
                {CHANNEL_EMOJI[data.preferred_channel]} {t.s1_handle_prompt} {t.s1_channels[data.preferred_channel]} ?
                <Badge required={false} label={t.badge_optional} />
              </label>
              <input
                type="text"
                value={data.channel_handle}
                onChange={(e) => updateData({ channel_handle: e.target.value })}
                placeholder={(t.s1_handle_by_channel[data.preferred_channel]?.ph) || t.s1_handle_ph}
                className="w-full px-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none bg-white"
                autoFocus
              />

              {/* Vérification Telegram dès la demande (évite un pseudo erroné) */}
              {data.preferred_channel === 'telegram' && (
                <div className="mt-2.5 pt-2.5 border-t border-ic-vert/20">
                  <p className="text-[11px] text-gris-texte mb-2">{t.s1_telegram_verify_hint}</p>
                  <TelegramVerifyButton
                    verified={data.telegram_verified}
                    username={data.telegram_username}
                    onVerified={({ telegram_id, telegram_username }) =>
                      updateData({
                        telegram_id,
                        telegram_username,
                        telegram_verified: true,
                        channel_handle: telegram_username ? '@' + telegram_username : data.channel_handle,
                      })
                    }
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{t.s1_phone_public_label} <Badge required={false} label={t.badge_optional} /></label>
          <div className="relative">
            <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
            <input type="tel" value={data.phone} onChange={(e) => updateData({ phone: e.target.value })} placeholder={t.s1_phone_ph} className={'w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none'} />
          </div>
        </div>

        {/* Email — optionnel, présenté comme accès de secours */}
        <div>
          <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-2">{t.s1_email_label.replace(' *', '')} <Badge required={false} label={t.badge_optional} /></label>
          <div className="relative">
            <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux" />
            <input type="email" value={data.email} onChange={(e) => updateData({ email: e.target.value })} placeholder={t.s1_email_ph} className={'w-full pl-9 pr-4 py-2.5 text-sm rounded-lg border border-gris-ligne focus:border-marine focus:outline-none'} />
          </div>
          <p className="text-[11px] text-[#229ED9] mt-1.5">🔐 {emailHelp}</p>
        </div>
      </div>

      {/* Hint étape suivante */}
      <div className="bg-gris-fond rounded-lg p-3 text-xs text-gris-texte">
        <b className="text-marine">{t.s1_next_hint_label}</b>{t.s1_next_hint}
      </div>
    </div>
  );
}

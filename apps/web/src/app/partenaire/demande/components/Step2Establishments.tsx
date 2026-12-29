'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, MapPin, Globe, Star } from 'lucide-react';
import type { WizardData, DemandeEstablishment } from '../page';
import { getCategoryTree, type CategoryFamily } from '@/lib/categories';
import { getCities, type City } from '@/lib/cities';
import { useWizardLang } from '../WizardLangContext';

interface Props {
  data: WizardData;
  updateData: (updates: Partial<WizardData>) => void;
}

const EMPTY: DemandeEstablishment = {
  name: '', family_slug: '', category_id: '', category: '', secondary_category_ids: [],
  city: '', address: '', website_url: '', facebook_url: '', google_maps_url: '',
  tagline: '', description: '', public_phone: '', public_email: '',
  hours: '', services: [], price_range: '', languages: [],
};

const MAX_SUBCATS = 3; // 1 principale + jusqu'à 2 secondaires

function Badge({ required, label }: { required: boolean; label: string }) {
  return required ? (
    <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-white bg-orange-500 px-2 py-0.5 rounded-full uppercase tracking-wide">● {label}</span>
  ) : (
    <span className="text-[9px] font-extrabold text-gris-texte bg-gris-fond border border-gris-ligne px-2 py-0.5 rounded-full uppercase tracking-wide">{label}</span>
  );
}

export default function Step2Establishments({ data, updateData }: Props) {
  const { t } = useWizardLang();
  const MAX_ESTABLISHMENTS = 3;
  const [tree, setTree] = useState<CategoryFamily[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  // Établissements dont la ville est en saisie libre ("Autre").
  const [freeCity, setFreeCity] = useState<Record<number, boolean>>({});

  useEffect(() => { getCategoryTree().then(setTree); }, []);
  useEffect(() => { getCities().then(setCities); }, []);

  // Pré-remplissage malin : si le 1er établissement n'a pas encore de nom,
  // on reprend la raison sociale (modifiable). Pratique pour un indépendant
  // mono-établissement, et évite l'impression de devoir tout retaper.
  useEffect(() => {
    if (data.legal_name && data.establishments.length === 1 && !data.establishments[0].name) {
      const updated = [...data.establishments];
      updated[0] = { ...updated[0], name: data.legal_name };
      updateData({ establishments: updated });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addEstablishment = () => {
    if (data.establishments.length >= MAX_ESTABLISHMENTS) return;
    updateData({ establishments: [...data.establishments, { ...EMPTY }] });
  };

  const removeEstablishment = (index: number) => {
    if (data.establishments.length === 1) return;
    updateData({ establishments: data.establishments.filter((_, i) => i !== index) });
  };

  const patch = (index: number, updates: Partial<DemandeEstablishment>) => {
    const updated = [...data.establishments];
    updated[index] = { ...updated[index], ...updates };
    updateData({ establishments: updated });
  };

  // Changement de famille : réinitialise toutes les sous-catégories.
  const onFamily = (index: number, familySlug: string) => {
    patch(index, { family_slug: familySlug, category_id: '', category: '', secondary_category_ids: [] });
  };

  // Clic sur une sous-catégorie (système de puces, max 3).
  // La PREMIÈRE sélectionnée devient la principale (category_id). Les suivantes
  // vont dans secondary_category_ids. Re-cliquer retire ; retirer la principale
  // promeut la première secondaire en principale.
  const toggleSubcat = (index: number, catId: string, family: CategoryFamily) => {
    const est = data.establishments[index];
    const primary = est.category_id;
    const secondary = est.secondary_category_ids || [];
    const isSelected = primary === catId || secondary.includes(catId);

    if (isSelected) {
      // Retrait
      if (primary === catId) {
        // La principale part → promeut la 1re secondaire.
        const [newPrimary, ...rest] = secondary;
        const child = family.children.find((c) => c.id === newPrimary);
        patch(index, {
          category_id: newPrimary || '',
          category: child?.slug || '',
          secondary_category_ids: rest,
        });
      } else {
        patch(index, { secondary_category_ids: secondary.filter((id) => id !== catId) });
      }
      return;
    }

    // Ajout (si on n'a pas atteint le max)
    const total = (primary ? 1 : 0) + secondary.length;
    if (total >= MAX_SUBCATS) return;
    if (!primary) {
      const child = family.children.find((c) => c.id === catId);
      patch(index, { category_id: catId, category: child?.slug || '' });
    } else {
      patch(index, { secondary_category_ids: [...secondary, catId] });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-marine flex items-center gap-2 mb-1">
          🏢 {t.s2_title}
        </h2>
        <p className="text-xs text-gris-texte">
          {t.s2_subtitle}
        </p>
      </div>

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

      <div className="space-y-4">
        {data.establishments.map((est, index) => {
          const family = tree.find((f) => f.slug === est.family_slug);
          return (
            <div key={index} className="bg-gris-fond rounded-lg p-4 border border-gris-ligne">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-marine uppercase tracking-wider">
                  {t.s2_est_hash(index + 1)}
                </span>
                {data.establishments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEstablishment(index)}
                    className="text-red-500 hover:text-red-700 p-1"
                    title={t.s2_remove}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2 pl-3 border-l-[3px] border-orange-500">
                  <label className="flex items-center gap-2 text-[10px] font-bold text-gris-texte uppercase mb-1">{t.s2_name_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
                  <input
                    type="text"
                    value={est.name}
                    onChange={(e) => patch(index, { name: e.target.value })}
                    placeholder={t.s2_name_ph}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                  />
                </div>

                {/* Type d'établissement en boutons (plus visuel qu'un menu) */}
                <div className="md:col-span-2 pl-3 border-l-[3px] border-orange-500">
                  <label className="flex items-center gap-2 text-[10px] font-bold text-gris-texte uppercase mb-1.5">{t.s2_family_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {tree.map((f) => {
                      const on = est.family_slug === f.slug;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onFamily(index, f.slug)}
                          className={'p-2.5 rounded-xl border-2 text-center transition-all ' + (on ? 'border-marine bg-marine/5' : 'border-gris-ligne bg-white hover:border-marine/50')}
                        >
                          {f.icon && <span className="block text-xl mb-0.5">{f.icon}</span>}
                          <span className={'block text-[11px] font-bold ' + (on ? 'text-marine' : 'text-gris-texte')}>{f.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="md:col-span-2 pl-3 border-l-[3px] border-orange-500">
                  <label className="flex items-center justify-between text-[10px] font-bold text-gris-texte uppercase mb-1.5">
                    <span className="flex items-center gap-2">{t.s2_subcat_label.replace(' *', '')} <Badge required label={t.badge_required} /></span>
                    {family && (
                      <span className="text-gris-doux normal-case font-semibold">
                        {((est.category_id ? 1 : 0) + (est.secondary_category_ids?.length || 0))} / {MAX_SUBCATS} max
                      </span>
                    )}
                  </label>
                  {!family ? (
                    <div className="text-xs text-gris-doux italic py-1">{t.s2_choose_family_first}</div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {family.children.map((c) => {
                          const isPrimary = est.category_id === c.id;
                          const isSecondary = (est.secondary_category_ids || []).includes(c.id);
                          const on = isPrimary || isSecondary;
                          const total = (est.category_id ? 1 : 0) + (est.secondary_category_ids?.length || 0);
                          const full = !on && total >= MAX_SUBCATS;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              disabled={full}
                              onClick={() => toggleSubcat(index, c.id, family)}
                              className={
                                'text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ' +
                                (isPrimary
                                  ? 'bg-marine text-white border-marine'
                                  : isSecondary
                                  ? 'bg-marine/10 text-marine border-marine/30'
                                  : full
                                  ? 'bg-white text-gris-doux border-gris-ligne opacity-40 cursor-not-allowed'
                                  : 'bg-white text-gris-texte border-gris-ligne hover:border-marine')
                              }
                            >
                              {isPrimary && <Star size={10} className="inline mr-1 -mt-0.5 fill-current" />}{c.icon ? c.icon + ' ' : ''}{c.name}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-gris-doux mt-1.5">
                        La 1ʳᵉ choisie est la catégorie principale (classement, icône). Jusqu&apos;à {MAX_SUBCATS} au total.
                      </p>
                    </>
                  )}
                </div>

                <div className="pl-3 border-l-[3px] border-orange-500">
                  <label className="flex items-center gap-2 text-[10px] font-bold text-gris-texte uppercase mb-1">{t.s2_city_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
                  {(() => {
                    // La ville est stockée en texte (est.city). On propose la liste
                    // des villes connues + "Autre" pour une saisie libre. On est en
                    // mode libre si l'utilisateur l'a choisi, ou si la ville déjà
                    // saisie n'est pas dans la liste.
                    const inList = cities.some((c) => c.name === est.city);
                    const isFree = freeCity[index] || (!!est.city && !inList);
                    const selectValue = isFree ? '__other__' : est.city;
                    return (
                      <div className="space-y-2">
                        <div className="relative">
                          <MapPin size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gris-doux z-10" />
                          <select
                            value={selectValue}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (v === '__other__') {
                                setFreeCity((p) => ({ ...p, [index]: true }));
                                patch(index, { city: '' });
                              } else {
                                setFreeCity((p) => ({ ...p, [index]: false }));
                                patch(index, { city: v });
                              }
                            }}
                            className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                          >
                            <option value="">{t.s2_city_choose}</option>
                            {cities.map((c) => (
                              <option key={c.slug} value={c.name}>{c.name}</option>
                            ))}
                            <option value="__other__">{t.s2_city_other}</option>
                          </select>
                        </div>
                        {isFree && (
                          <input
                            type="text"
                            value={est.city}
                            onChange={(e) => patch(index, { city: e.target.value })}
                            placeholder={t.s2_city_other_ph}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                            autoFocus
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div className="pl-3 border-l-[3px] border-orange-500">
                  <label className="flex items-center gap-2 text-[10px] font-bold text-gris-texte uppercase mb-1">{t.s2_address_label.replace(' *', '')} <Badge required label={t.badge_required} /></label>
                  <input
                    type="text"
                    value={est.address}
                    onChange={(e) => patch(index, { address: e.target.value })}
                    placeholder={t.s2_address_ph}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                  />
                </div>

                {/* Présence en ligne par établissement */}
                <div className="md:col-span-2 pt-2 border-t border-gris-ligne">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-gris-texte uppercase mb-2">
                    <Globe size={11} /> {t.s2_online_label.replace(' (optionnel)', '').replace(' (optional)', '')} <Badge required={false} label={t.badge_optional} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                      type="url" value={est.website_url}
                      onChange={(e) => patch(index, { website_url: e.target.value })}
                      placeholder={t.s2_website_ph}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                    />
                    <input
                      type="url" value={est.facebook_url}
                      onChange={(e) => patch(index, { facebook_url: e.target.value })}
                      placeholder={t.s2_facebook_ph}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                    />
                    <input
                      type="url" value={est.google_maps_url}
                      onChange={(e) => patch(index, { google_maps_url: e.target.value })}
                      placeholder={t.s2_maps_ph}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-gris-ligne bg-white focus:border-marine focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {data.establishments.length < MAX_ESTABLISHMENTS && (
        <button
          type="button"
          onClick={addEstablishment}
          className="w-full flex items-center justify-center gap-2 text-sm font-bold border-2 border-dashed border-gris-ligne text-marine py-3 rounded-lg hover:border-marine hover:bg-marine/5 transition-all"
        >
          <Plus size={16} />
          {t.s2_add(data.establishments.length, MAX_ESTABLISHMENTS)}
        </button>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
        <span className="text-blue-600 text-lg">💡</span>
        <p className="text-xs text-blue-800">
          {t.s2_tip}
        </p>
      </div>
    </div>
  );
}

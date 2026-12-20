// ============================================================================
// Traduction des CATÉGORIES et sous-catégories par slug (FR / EN / KH).
// ----------------------------------------------------------------------------
// Les catégories viennent de la base (nom en français). Pour l'affichage
// multilingue de l'interface (menu, sous-navs, badges, filtres), on traduit
// par slug via cette table. Une catégorie sans entrée retombe sur son nom FR.
//
// ⚠️ Toute NOUVELLE catégorie créée en console doit être ajoutée ici pour être
//    traduite (sinon elle s'affiche avec son nom de base — jamais cassée).
// ⚠️ Khmer = traduction de travail, à faire relire par un natif.
// ============================================================================

import type { Lang } from './dictionaries';

type Tri = { en: string; kh: string };

// Clé = slug de catégorie. Valeur = traductions EN / KH. (FR = nom base.)
const CATEGORY_TRANSLATIONS: Record<string, Tri> = {
  // Familles principales (menu + racines)
  'hotel': { en: 'Hotels', kh: 'សណ្ឋាគារ' },
  'restaurant': { en: 'Restaurants', kh: 'ភោជនីយដ្ឋាន' },
  'association': { en: 'Associations', kh: 'សមាគម' },
  'autres-commerces': { en: 'Other businesses', kh: 'អាជីវកម្មផ្សេងទៀត' },
  'createurs': { en: 'Creators', kh: 'អ្នកបង្កើត' },

  // Sous-catégories Hôtels
  'hotel-standard': { en: 'Hotels', kh: 'សណ្ឋាគារ' },
  'hotel-resort': { en: 'Resorts', kh: 'រីសតើ' },
  'hotel-guesthouse': { en: 'Guesthouses', kh: 'ផ្ទះសំណាក់' },
  'hotel-boutique': { en: 'Boutique hotels', kh: 'សណ្ឋាគារប៊ូទិក' },
  'hotel-hostel': { en: 'Hostels', kh: 'ហូស្តែល' },
  'hotel-appart': { en: 'Apart-hotels', kh: 'សណ្ឋាគារអាផាតមិន' },

  // Sous-catégories Restaurants
  'resto-khmer': { en: 'Khmer cuisine', kh: 'ម្ហូបខ្មែរ' },
  'resto-asie': { en: 'Asian', kh: 'អាស៊ី' },
  'resto-ouest': { en: 'Western', kh: 'លោកខាងលិច' },
  'resto-veggie': { en: 'Vegetarian & Vegan', kh: 'បួស & វេហ្គែន' },
  'resto-mer': { en: 'Seafood', kh: 'អាហារសមុទ្រ' },
  'resto-bar': { en: 'Bars & Cafés', kh: 'បារ & ហាងកាហ្វេ' },
  'resto-street': { en: 'Street food', kh: 'អាហារតាមផ្លូវ' },

  // Sous-catégories Associations
  'asso-enfance': { en: 'Children & Education', kh: 'កុមារ & ការអប់រំ' },
  'asso-enviro': { en: 'Environment', kh: 'បរិស្ថាន' },
  'asso-sante': { en: 'Health & Social', kh: 'សុខភាព & សង្គម' },
  'asso-culture': { en: 'Culture & Heritage', kh: 'វប្បធម៌ & បេតិកភណ្ឌ' },
  'asso-animaux': { en: 'Animals', kh: 'សត្វ' },
  'asso-handicap': { en: 'Disability', kh: 'ពិការភាព' },

  // Sous-catégories Autres commerces
  'cafe': { en: 'Cafés & Tea houses', kh: 'ហាងកាហ្វេ & តែ' },
  'shopping': { en: 'Shops & Shopping', kh: 'ហាង & ការដើរទិញឥវ៉ាន់' },
  'activite': { en: 'Activities & Leisure', kh: 'សកម្មភាព & កម្សាន្ត' },
  'spa': { en: 'Spas & Wellness', kh: 'ស្ប៉ា & សុខុមាលភាព' },
  'immobilier': { en: 'Real estate', kh: 'អចលនទ្រព្យ' },
  'transport': { en: 'Transport & Rental', kh: 'ដឹកជញ្ជូន & ជួល' },

  // Créateurs (sous-types)
  'videaste': { en: 'Videographers', kh: 'អ្នកថតវីដេអូ' },
  'photographe': { en: 'Photographers', kh: 'អ្នកថតរូប' },
  'blogueur': { en: 'Bloggers', kh: 'អ្នកសរសេរប្លុក' },
  'influenceur': { en: 'Influencers', kh: 'អ្នកមានឥទ្ធិពល' },
};

// Traduit un nom de catégorie par son slug. Fallback : fallbackName (nom base).
export function translateCategory(slug: string | null | undefined, fallbackName: string, lang: Lang): string {
  if (lang === 'fr' || !slug) return fallbackName;
  const tr = CATEGORY_TRANSLATIONS[slug];
  if (!tr) return fallbackName;
  return lang === 'en' ? tr.en : tr.kh;
}

// ── Labels de qualité (table label_catalog, gérée en console) ────────────────
// Peuplés côté admin : on ne connaît pas les codes à l'avance. On traduit par
// NOM français (clé), avec repli sur le nom d'origine pour tout label inconnu.
const LABEL_TRANSLATIONS: Record<string, Tri> = {
  'Éco-responsable': { en: 'Eco-friendly', kh: 'ការពារបរិស្ថាន' },
  'Fait au Cambodge': { en: 'Made in Cambodia', kh: 'ផលិតនៅកម្ពុជា' },
  'Impact social': { en: 'Social impact', kh: 'ផលប៉ះពាល់សង្គម' },
  'Qualité certifiée': { en: 'Certified quality', kh: 'គុណភាពបញ្ជាក់' },
  'Coup de cœur éditorial': { en: 'Editor’s pick', kh: 'ជម្រើសនិពន្ធ' },
  'Commerce équitable': { en: 'Fair trade', kh: 'ពាណិជ្ជកម្មយុត្តិធម៌' },
  'Vegan friendly': { en: 'Vegan friendly', kh: 'សម្រាប់អ្នកបួស' },
  'Vérifié MyCambo': { en: 'MyCambo verified', kh: 'ផ្ទៀងផ្ទាត់ដោយ MyCambo' },
  'Coup de pouce local': { en: 'Local boost', kh: 'ការគាំទ្រក្នុងស្រុក' },
  'Coup de cœur': { en: 'Favorite', kh: 'ចំណូលចិត្ត' },
  'Mise en avant': { en: 'Featured', kh: 'លេចធ្លោ' },
};

// Traduit un label de qualité par son nom FR. Fallback : le nom d'origine.
export function translateLabel(name: string | null | undefined, lang: Lang): string {
  if (lang === 'fr' || !name) return name || '';
  const tr = LABEL_TRANSLATIONS[name];
  if (!tr) return name;
  return lang === 'en' ? tr.en : tr.kh;
}

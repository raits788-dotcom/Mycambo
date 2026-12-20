import Image from 'next/image';
import type { Metadata } from 'next';
import SectionSubNav from '@/components/layout/SectionSubNav';
import AnnuaireExplorer from '@/components/annuaire/AnnuaireExplorer';
import AnnuaireHero from '@/components/annuaire/AnnuaireHero';

// Sous-barre de l'annuaire : raccourcis vers les grandes familles.
const ANNUAIRE_LINKS = [
  { label: 'Hôtels', labelKey: 'nav.hotels', href: '/rubrique/hotel', icon: '🏨' },
  { label: 'Restaurants', labelKey: 'nav.restaurants', href: '/rubrique/restaurant', icon: '🍜' },
  { label: 'Associations', labelKey: 'nav.associations', href: '/rubrique/association', icon: '🤝' },
  { label: 'Autres commerces', labelKey: 'nav.commerces', href: '/rubrique/autres-commerces', icon: '🏬' },
];

export const metadata: Metadata = {
  title: 'Annuaire',
  description:
    "L'annuaire myCAMBO : hôtels, restaurants, associations, boutiques et services au Cambodge.",
};


export default function AnnuairePage() {
  return (
    <>
      <SectionSubNav basePath="/annuaire" links={ANNUAIRE_LINKS} allLabel="Tout" />

      {/* Hero compact */}
      <section className="relative text-white overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1565668314564-9d1bebb0a1db?q=85&w=2400&auto=format&fit=crop"
          alt="Cambodge"
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-marine/95 via-marine/85 to-marine-dark/90" />
        <AnnuaireHero />
      </section>

      {/* Annuaire interactif : recherche + filtres + groupé par catégorie */}
      <div className="bg-gris-fond">
        <AnnuaireExplorer />
      </div>
    </>
  );
}

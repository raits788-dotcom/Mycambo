'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  MapPin, Phone, Globe, Clock, Heart, Share2, Star, Lock,
} from 'lucide-react';
import CommerceTabsPublic from '@/components/commerce/CommerceTabsPublic';
import AssociationActionsBar from '@/components/association/AssociationActionsBar';
import ContactModal from '@/components/commerce/ContactModal';
import ReservationModal from '@/components/commerce/ReservationModal';
import ApplyModal from '@/components/commerce/ApplyModal';
import DonateModal from '@/components/association/DonateModal';
import VolunteerModal from '@/components/association/VolunteerModal';
import { LevelBadge, SubLabels } from '@/components/ui/LevelBadge';
import { createBrowserClient } from '@supabase/ssr';
import { getPlanPermissions, getPlanPermissionsFromDB, type PlanPermissions } from '@/lib/plan-permissions';
import { getAmenitiesForCategory } from '@/lib/amenities';
import { incrementViews } from '@/lib/stats-tracker';
import { getFamilyNavForCategory, type CategoryNode } from '@/lib/categories';
import CategorySubNav from '@/components/rubrique/CategorySubNav';
import { getActiveOffers, getJobOffers, type Offer, type JobOffer } from '@/lib/services';
import { useLang } from '@/lib/i18n/LanguageContext';
import { displayHours } from '@/lib/hours';

export default function CommercePage() {
  const { t } = useLang();
  const params = useParams();
  const slug = params?.slug as string;

  const [commerce, setCommerce] = useState<any>(null);
  const [tenantLevel, setTenantLevel] = useState<string | null>(null);
  const [tenantLabels, setTenantLabels] = useState<any[]>([]);
  const [amenityLabels, setAmenityLabels] = useState<Record<string, string>>({});
  const [subNav, setSubNav] = useState<{ parentSlug: string; children: CategoryNode[]; activeSlug: string } | null>(null);
  const [planSlug, setPlanSlug] = useState<string>('decouverte');
  const [permissions, setPermissions] = useState<PlanPermissions>(() => getPlanPermissions('decouverte'));
  const [mounted, setMounted] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showReservation, setShowReservation] = useState(false);
  // Onglet actif de la fiche (piloté pour consolider "Nous soutenir").
  const [activeTab, setActiveTab] = useState<any>('info');
  // Modal de soutien ouvert depuis l'onglet ou la barre latérale.
  const [supportModal, setSupportModal] = useState<'donate' | 'volunteer' | null>(null);

  // Ouvre l'onglet "Nous soutenir" puis le formulaire voulu.
  const openSupport = (kind: 'donate' | 'volunteer') => {
    setActiveTab('support');
    setSupportModal(kind);
  };
  const [offers, setOffers] = useState<Offer[]>([]);
  const [jobs, setJobs] = useState<JobOffer[]>([]);
  const [applyTo, setApplyTo] = useState<JobOffer | null>(null);

  useEffect(() => {
    if (!slug) return;

    (async () => {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // 1. Charge l'établissement + le plan du tenant
      const { data: business, error } = await supabase
        .from('businesses')
        .select(`
          *,
          categories(name, slug, icon, color),
          tenants(
            id, name, verification_level, city, email, plan_id,
            plans(slug, name)
          )
        `)
        .eq('slug', slug)
        .eq('status', 'approved')
        .maybeSingle();

      if (error || !business) {
        setCommerce(null);
        setMounted(true);
        return;
      }

      // 1bis. Enregistre une VUE (anti-doublon par session dans incrementViews).
      //       C'est ce qui alimente les vraies statistiques du partenaire.
      incrementViews(business.id).catch(() => {});

      // 2. Détermine le plan + charge ses permissions depuis la base
      const tenantPlan = (business.tenants as any)?.plans?.slug || 'decouverte';
      setPlanSlug(tenantPlan);
      const perms = await getPlanPermissionsFromDB(tenantPlan);
      setPermissions(perms);
      // Offres du moment (si la formule le permet)
      if (perms.canPublishOffers) {
        setOffers(await getActiveOffers(business.id));
      }
      // Offres d'emploi (si la formule permet les candidatures)
      if (perms.canReceiveApplications) {
        setJobs(await getJobOffers(business.id));
      }

      // 3. Formate l'objet commerce (avec détection association robuste)
      const categoryName = business.categories?.name || '';
      const isAssoc = categoryName.toLowerCase().includes('association');

      // Noms des sous-catégories secondaires (multi-catégorie).
      let secondaryNames: string[] = [];
      const secIds = Array.isArray(business.secondary_category_ids) ? business.secondary_category_ids : [];
      if (secIds.length) {
        try {
          const { data: secCats } = await supabase
            .from('categories').select('id, name').in('id', secIds);
          // Conserve l'ordre de secIds.
          secondaryNames = secIds
            .map((id: string) => (secCats || []).find((c: any) => c.id === id)?.name)
            .filter((n: unknown): n is string => typeof n === 'string');
        } catch { /* ignore */ }
      }

      setCommerce({
        ...business,
        type: isAssoc ? 'association' : 'commerce',
        typeLabel: categoryName || 'Établissement',
        category: categoryName,
        secondaryCategories: secondaryNames,
        city: business.city || (business.tenants as any)?.city,
        image: business.photos?.[0]
          || 'https://images.unsplash.com/photo-1497486751825-1233686d5d80?q=85&w=1600&auto=format&fit=crop',
        gallery: business.photos || [],
        description: business.description,
        longDescription: business.long_description,
        rating: 0,
        reviews: 0,
      });

      // 3ter. Sous-barre des sous-catégories (comme en rubrique), avec l'onglet
      //       de l'établissement surligné. Garde la navigation visible sur la fiche.
      try {
        setSubNav(await getFamilyNavForCategory(business.categories?.slug));
      } catch {
        setSubNav(null);
      }

      // 3bis. Charge les libellés de commodités de la famille (source unique).
      //       Permet d'afficher les services en public avec le bon libellé,
      //       cohérent avec le wizard et l'éditeur partenaire.
      try {
        const famAmenities = await getAmenitiesForCategory(business.categories?.slug);
        const map: Record<string, string> = {};
        for (const a of famAmenities) map[a.key] = a.label;
        setAmenityLabels(map);
      } catch {
        setAmenityLabels({});
      }

      // 4. Charge le niveau + labels
      setTenantLevel((business.tenants as any)?.verification_level || 'inscrit');

      const { data: labels } = await supabase
        .from('tenant_labels')
        .select('*, label:label_catalog(*)')
        .eq('tenant_id', business.tenant_id);

      setTenantLabels((labels || []).map((l: any) => l.label).filter(Boolean));

      setMounted(true);
    })();
  }, [slug]);

  if (!mounted) {
    return (
      <div className="p-20 text-center">
        <p className="text-sm text-gris-texte">Chargement...</p>
      </div>
    );
  }

  if (!commerce) {
    return (
      <div className="max-w-wrap mx-auto px-4 md:px-8 lg:px-12 xl:px-20 py-20 text-center">
        <h1 className="text-3xl font-extrabold text-marine mb-3">
          Établissement introuvable
        </h1>
        <p className="text-gris-texte mb-6">
          Cette fiche n&apos;existe pas ou n&apos;est plus disponible.
        </p>
        <Link
          href="/annuaire"
          className="inline-flex items-center gap-2 bg-marine text-white font-bold px-6 py-3 rounded-full hover:bg-marine-dark transition-colors"
        >
          Retour à l&apos;annuaire
        </Link>
      </div>
    );
  }

  const isAssociation = commerce.type === 'association';
  // `permissions` vient de la base (state), avec fallback en dur au premier rendu.

  // La galerie publique respecte la limite `maxPhotos` de la formule.
  // Règle : maxPhotos est le nombre EXACT de photos autorisées.
  //   - undefined  → pas de limite définie → on garde tout
  //   - 0          → zéro photo
  //   - n > 0      → au plus n photos
  // (Découverte = 1 : seule la photo principale est publique.)
  const photoLimit = permissions.maxPhotos;
  const gallery = commerce.gallery || [];
  const visiblePhotos = !permissions.canShowPhotos
    ? []
    : photoLimit === undefined
      ? gallery
      : gallery.slice(0, photoLimit);
  // Le héro n'apparaît que si la formule autorise au moins 1 photo.
  const canShowHero = permissions.canShowPhotos && (photoLimit === undefined || photoLimit >= 1);
  const heroImage = canShowHero && commerce.image
    ? commerce.image
    : 'https://images.unsplash.com/photo-1497486751825-1233686d5d80?q=85&w=1600&auto=format&fit=crop';

  return (
    <>
      {/* Sous-barre des sous-catégories (comme en rubrique), sous le header.
          Reste visible sur la fiche, avec l'onglet de l'établissement surligné. */}
      {subNav && (
        <CategorySubNav
          parentSlug={subNav.parentSlug}
          children={subNav.children}
          activeSlug={subNav.activeSlug}
        />
      )}

      {/* HERO */}
      <section className="relative h-[240px] md:h-[280px] overflow-hidden">
        <Image
          src={heroImage}
          alt={commerce.name}
          fill
          priority
          className="object-cover object-center"
          sizes="100vw"
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/60 to-ink/30" />

        <div className="absolute top-4 right-4 md:right-12 z-20 flex gap-2">
          <button
            aria-label="Enregistrer"
            className="w-10 h-10 rounded-full bg-white/15 backdrop-blur border border-white/25 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <Heart size={17} />
          </button>
          <button
            aria-label="Partager"
            className="w-10 h-10 rounded-full bg-white/15 backdrop-blur border border-white/25 text-white flex items-center justify-center hover:bg-white/25 transition-colors"
          >
            <Share2 size={17} />
          </button>
        </div>

        <div className="absolute inset-0 flex items-end z-10">
          <div className="max-w-wrap mx-auto px-4 md:px-8 lg:px-12 xl:px-20 pb-5 w-full">
            <div className="text-white">
              <div className="flex items-center gap-2 text-xs text-white/85 mb-2 flex-wrap">
                <span className="bg-ic-or text-marine-dark font-bold px-2.5 py-1 rounded-full">
                  {commerce.typeLabel}
                </span>
                {Array.isArray(commerce.secondaryCategories) && commerce.secondaryCategories.map((n: string) => (
                  <span key={n} className="bg-white/20 border border-white/30 font-bold px-2.5 py-1 rounded-full">
                    {n}
                  </span>
                ))}
                {commerce.city && <span>{commerce.city}</span>}
              </div>

              <h1 className="text-2xl md:text-4xl font-extrabold leading-tight mb-2">
                {commerce.name}
              </h1>

              <div className="flex items-center gap-2 flex-wrap mb-2">
                <LevelBadge level={tenantLevel} size="md" />
                {tenantLabels.length > 0 && (
                  <SubLabels labels={tenantLabels} size="sm" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-white/90">
                {commerce.city && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={15} />
                    {commerce.city}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bandeau informatif si des éléments restent bridés par la formule.
          On liste dynamiquement ce qui est réellement masqué (plus de texte figé). */}
      {(() => {
        const missing: string[] = [];
        if (!permissions.canShowDescription) missing.push('la présentation détaillée');
        if (!permissions.canShowHours) missing.push('les horaires');
        if (!permissions.canShowSocialLinks) missing.push('les liens (site, réseaux)');
        if (missing.length === 0) return null;
        const list =
          missing.length === 1
            ? missing[0]
            : missing.slice(0, -1).join(', ') + ' et ' + missing[missing.length - 1];
        return (
          <div className="bg-blue-50 border-b border-blue-200">
            <div className="max-w-wrap mx-auto px-4 md:px-8 lg:px-12 xl:px-20 py-3 flex items-center gap-2">
              <Lock size={14} className="text-blue-600" />
              <p className="text-xs text-blue-800">
                <b>{t('commerce.limited_plan')}</b> {list} {missing.length === 1 ? "n'est" : 'ne sont'} pas
                encore disponible{missing.length === 1 ? '' : 's'} sur cette fiche.
              </p>
            </div>
          </div>
        );
      })()}

      {/* CONTENU */}
      <section className="max-w-wrap mx-auto px-4 md:px-8 lg:px-12 xl:px-20 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-10">
          <div>
            {/* Offres du moment (si la formule le permet et qu'il y en a) */}
            {permissions.canPublishOffers && offers.length > 0 && (
              <div className="mb-6 space-y-3">
                <h2 className="text-lg font-extrabold text-marine flex items-center gap-2">
                  <span className="text-rouge-khmer">★</span> {t('commerce.offers_now')}
                </h2>
                {offers.map((o) => (
                  <div
                    key={o.id}
                    className="border border-rouge-khmer/30 bg-rouge-khmer/5 rounded-xl p-4 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-marine">{o.title}</div>
                      {o.description && (
                        <p className="text-sm text-gris-texte mt-1">{o.description}</p>
                      )}
                      {o.valid_to && (
                        <p className="text-xs text-gris-doux mt-1">
                          {t('commerce.until')} {new Date(o.valid_to).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>
                    {o.discount && (
                      <span className="shrink-0 bg-rouge-khmer text-white font-extrabold text-sm px-3 py-1.5 rounded-full">
                        {o.discount}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Recrutement (si la formule permet les candidatures et qu'il y a des offres) */}
            {/* Les offres d'emploi sont désormais présentées dans l'onglet
                "Emploi" de CommerceTabsPublic (avec message d'attente si vide). */}

            <CommerceTabsPublic
              commerce={{
                ...commerce,
                gallery: visiblePhotos,
              }}
              isAssociation={isAssociation}
              stats={null}
              permissions={permissions}
              amenityLabels={amenityLabels}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onDonate={() => openSupport('donate')}
              onVolunteer={() => openSupport('volunteer')}
              jobs={jobs}
              canReceiveApplications={permissions.canReceiveApplications}
              onApply={(j) => setApplyTo(j as JobOffer)}
            />
          </div>

          <aside className="lg:sticky lg:top-[180px] self-start space-y-4">
            <div className="bg-white border border-gris-ligne rounded-lg p-5 shadow-cb-sm">
              <div className="text-base font-extrabold text-marine mb-4">
                {isAssociation ? t('commerce.support_us') : t('commerce.contact')}
              </div>

              {isAssociation ? (
                <div className="mb-5">
                  <AssociationActionsBar
                    associationSlug={slug}
                    associationName={commerce.name}
                    donationLink={undefined}
                    variant="sidebar"
                    services={commerce.services}
                    supportOptions={commerce.support_options}
                    onDonateClick={() => openSupport('donate')}
                    onVolunteerClick={() => openSupport('volunteer')}
                  />
                </div>
              ) : (
                <div className="space-y-2 mb-5">
                  {permissions.canReceiveMessages && (
                    <button
                      onClick={() => setShowContactModal(true)}
                      className="w-full bg-marine text-white font-bold py-3 rounded-full hover:bg-marine-dark transition-colors text-sm"
                    >
                      {t('commerce.contact_btn')}
                    </button>
                  )}
                  {permissions.canReceiveReservations &&
                    commerce.services?.reservations && (
                      <button
                        onClick={() => setShowReservation(true)}
                        className="w-full bg-ic-vert text-white font-bold py-3 rounded-full hover:opacity-90 transition-opacity text-sm"
                      >
                        {t('commerce.reserve')}
                      </button>
                    )}
                  {commerce.city && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        commerce.address || commerce.city
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full border-[1.5px] border-gris-ligne text-marine font-bold py-3 rounded-full hover:border-marine transition-colors text-sm text-center"
                    >
                      {t('commerce.view_map')}
                    </a>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-gris-ligne space-y-3 text-sm text-gris-texte">
                {commerce.address && (
                  <div className="flex items-start gap-2.5">
                    <MapPin size={15} className="text-gris-doux mt-0.5" />
                    <span>{commerce.address}</span>
                  </div>
                )}
                {commerce.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone size={15} className="text-gris-doux" />
                    <span>{commerce.phone}</span>
                  </div>
                )}
                {commerce.website && (
                  <div className="flex items-center gap-2.5">
                    <Globe size={15} className="text-gris-doux" />
                    <span>{commerce.website}</span>
                  </div>
                )}
                {displayHours(commerce.hours) && (
                  <div className="flex items-center gap-2.5">
                    <Clock size={15} className="text-gris-doux" />
                    <span>{displayHours(commerce.hours)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="text-[11px] text-gris-doux text-center">
              {t('commerce.info_provided')}
            </div>
          </aside>
        </div>
      </section>

      {/* Modale de contact (commerces uniquement) */}
      {showContactModal && !isAssociation && permissions.canReceiveMessages && (
        <ContactModal
          businessId={commerce.id}
          businessName={commerce.name}
          onClose={() => setShowContactModal(false)}
        />
      )}

      {/* Modale de réservation (hôtel / restaurant, selon formule + service activé) */}
      {showReservation && permissions.canReceiveReservations && (
        <ReservationModal
          businessId={commerce.id}
          businessName={commerce.name}
          tenantId={commerce.tenant_id}
          kind={commerce.type === 'hotel' ? 'hotel' : 'restaurant'}
          onClose={() => setShowReservation(false)}
        />
      )}

      {/* Modale de candidature emploi */}
      {applyTo && permissions.canReceiveApplications && (
        <ApplyModal
          jobOfferId={applyTo.id}
          jobTitle={applyTo.title}
          businessId={commerce.id}
          tenantId={commerce.tenant_id}
          onClose={() => setApplyTo(null)}
        />
      )}

      {/* Modale de don (pilotée depuis l'onglet ou la barre latérale) */}
      {supportModal === 'donate' && isAssociation && (
        <DonateModal
          associationSlug={slug}
          associationName={commerce.name}
          donationLink={undefined}
          onClose={() => setSupportModal(null)}
        />
      )}

      {/* Modale de bénévolat */}
      {supportModal === 'volunteer' && isAssociation && (
        <VolunteerModal
          associationSlug={slug}
          associationName={commerce.name}
          onClose={() => setSupportModal(null)}
        />
      )}
    </>
  );
}
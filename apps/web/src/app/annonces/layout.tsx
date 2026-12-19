import type { Metadata } from 'next';
import AnnoncesSubNav from '@/components/layout/AnnoncesSubNav';

export const metadata: Metadata = {
  title: 'Annonces',
  description:
    'Petites annonces au Cambodge : vente, achat, location, services, immobilier.',
};

export default function AnnoncesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AnnoncesSubNav />
      {children}
    </>
  );
}
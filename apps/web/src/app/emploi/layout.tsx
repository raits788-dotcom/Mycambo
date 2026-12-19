import type { Metadata } from 'next';
import AnnoncesSubNav from '@/components/layout/AnnoncesSubNav';

export const metadata: Metadata = {
  title: 'Emploi',
  description: 'Offres d\'emploi et de freelance au Cambodge : hôtellerie, restauration, ONG, business et plus.',
};

export default function EmploiLayout({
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

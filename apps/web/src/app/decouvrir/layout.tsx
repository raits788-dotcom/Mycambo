import type { Metadata } from 'next';
import DiscoverSubNav from '@/components/layout/DiscoverSubNav';

export const metadata: Metadata = {
  title: 'Découvrir le Cambodge',
  description:
    'Régions, culture, activités, transports, shopping, gastronomie et infos pratiques pour découvrir le Cambodge.',
};

export default function DiscoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DiscoverSubNav />
      {children}
    </>
  );
}

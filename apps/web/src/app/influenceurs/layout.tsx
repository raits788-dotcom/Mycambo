import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Créateurs',
  description:
    'Découvrez les créateurs de contenu qui font vivre le Cambodge : vidéastes, photographes, blogueurs.',
};

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

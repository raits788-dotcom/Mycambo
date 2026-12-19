'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Compass, Plus, Heart, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLang } from '@/lib/i18n/LanguageContext';

const items = [
  { id: 'accueil', key: 'nav.home', href: '/', Icon: House },
  { id: 'explorer', key: 'nav.explore', href: '/rubrique/hotel', Icon: Compass },
  { id: 'publier', key: 'nav.publish', href: '/partenaire', Icon: Plus },
  { id: 'favoris', key: 'nav.favorites', href: '#', Icon: Heart },
  { id: 'profil', key: 'nav.profile', href: '/connexion', Icon: User },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useLang();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gris-ligne md:hidden">
      <div className="flex justify-around items-stretch">
        {items.map(({ id, key, href, Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={id}
              href={href}
              className={cn(
                'flex flex-col items-center gap-1 py-2 px-3 flex-1 text-[10px] font-semibold transition-colors',
                isActive ? 'text-marine' : 'text-gris-doux hover:text-marine'
              )}
            >
              <Icon size={20} />
              <span>{t(key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

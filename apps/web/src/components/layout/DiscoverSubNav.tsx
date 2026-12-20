'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { DISCOVER_SUBNAV } from '@/lib/nav-config';
import { useLang } from '@/lib/i18n/LanguageContext';

// href → clé de traduction.
const KEYS: Record<string, string> = {
  '/decouvrir': 'dsubnav.overview',
  '/decouvrir/regions': 'dsubnav.regions',
  '/decouvrir/culture': 'dsubnav.culture',
  '/decouvrir/activites': 'dsubnav.activities',
  '/decouvrir/transports': 'dsubnav.transports',
  '/decouvrir/shopping': 'dsubnav.shopping',
  '/decouvrir/gastronomie': 'dsubnav.gastronomy',
  '/decouvrir/pratique': 'dsubnav.practical',
};

export default function DiscoverSubNav() {
  const pathname = usePathname();
  const { t } = useLang();

  return (
    <div
      className="sticky z-30 bg-gris-fond border-b border-gris-ligne"
      style={{ top: 'var(--header-h, 72px)' }}
    >
      <div className="max-w-wrap mx-auto px-4 md:px-6">
        <div className="flex items-center gap-1 md:gap-2 overflow-x-auto scrollbar-hide">
          {DISCOVER_SUBNAV.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex-shrink-0 px-4 py-3.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap',
                  isActive
                    ? 'text-ic-or border-ic-or'
                    : 'text-gris-texte border-transparent hover:text-marine hover:border-marine/30'
                )}
              >
                {KEYS[item.href] ? t(KEYS[item.href]) : item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

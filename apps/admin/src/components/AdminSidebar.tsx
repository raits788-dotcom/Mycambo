'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Building2,
  Store,
  Star,
  Package,
  CreditCard,
  DollarSign,
  TrendingUp,
  FileText,
  FileEdit,
  Image as ImageIcon,
  BarChart3,
  ScrollText,
  Users,
  Settings,
  Shield,
  ShieldCheck,
  Gift,
  Bell,
  HardDrive,
  Loader2,
  Tag, // ← Ajouté pour les catégories
  MapPin, // villes
  Megaphone, // annonces
  Briefcase, // emploi
  HeartHandshake, // ← Gérance myCAMBO (associations importées)
} from 'lucide-react';
import { cn } from '@my-cambo/utils';
import { getCurrentAdmin, getInitials } from '@/lib/auth';
import {
  getPendingCount,
  getUnreadNotificationCount,
  getPendingRequestsCount,
  getRecentJobOffersCount,
} from '@/lib/services';

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  href: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Pilotage',
    items: [
      { id: 'dashboard', label: "Vue d'ensemble", icon: LayoutDashboard, href: '/dashboard' },
      { id: 'notifications', label: 'Notifications', icon: Bell, href: '/notifications' },
      { id: 'demandes', label: 'Demandes', icon: Inbox, href: '/demandes' },
      { id: 'verifications', label: 'Vérifications', icon: ShieldCheck, href: '/verifications' },
      { id: 'modifications', label: 'Modifications', icon: FileEdit, href: '/modifications' },
    ],
  },
  {
    title: 'Partenaires',
    items: [
      { id: 'tenants', label: 'Tenants', icon: Building2, href: '/tenants' },
      { id: 'etablissements', label: 'Établissements', icon: Store, href: '/etablissements' },
      { id: 'gerance', label: 'Gérance myCAMBO', icon: HeartHandshake, href: '/gerance' },
      { id: 'coups-de-coeur', label: 'Coups de cœur', icon: Star, href: '/coups-de-coeur' },
    ],
  },
  {
    title: 'Monétisation',
    items: [
      { id: 'formules', label: 'Formules', icon: Package, href: '/formules' },
      { id: 'abonnements', label: 'Abonnements', icon: CreditCard, href: '/abonnements' },
      { id: 'paiements', label: 'Paiements', icon: DollarSign, href: '/paiements' },
      { id: 'parrainage', label: 'Parrainage', icon: Gift, href: '/parrainage' },
      { id: 'ca', label: "Chiffre d'affaires", icon: TrendingUp, href: '/abonnements?tab=ca' },
    ],
  },
  {
    title: 'Contenu',
    items: [
      { id: 'cms-pages', label: 'Pages', icon: FileText, href: '/cms' },
      { id: 'cms-carrousel', label: 'Carrousel', icon: ImageIcon, href: '/cms?tab=carrousel' },
      { id: 'categories', label: 'Catégories', icon: Tag, href: '/categories' },
      { id: 'villes', label: 'Villes', icon: MapPin, href: '/villes' },
      { id: 'annonces', label: 'Annonces', icon: Megaphone, href: '/annonces' },
      { id: 'emploi', label: 'Emploi', icon: Briefcase, href: '/emploi' },
    ],
  },
  {
    title: 'Système',
    items: [
      { id: 'statistiques', label: 'Statistiques', icon: BarChart3, href: '/statistiques' },
      { id: 'logs', label: 'Logs & audit', icon: ScrollText, href: '/logs' },
      { id: 'roles', label: 'Rôles', icon: Users, href: '/roles' },
      { id: 'parametres', label: 'Paramètres', icon: Settings, href: '/parametres' },
      { id: 'storage', label: 'Stockage', icon: HardDrive, href: '/storage' },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [userEmail, setUserEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [notifCount, setNotifCount] = useState(0);
  const [requestsCount, setRequestsCount] = useState(0);
  const [recentJobsCount, setRecentJobsCount] = useState(0);

  useEffect(() => {
    (async () => {
      const current = await getCurrentAdmin();
      if (current) setUserEmail(current.email);
      setLoading(false);

      const count = await getPendingCount();
      setPendingCount(count);
      setNotifCount(await getUnreadNotificationCount());
      setRequestsCount(await getPendingRequestsCount());
      setRecentJobsCount(await getRecentJobOffersCount(7));
    })();
  }, [pathname]);

  const initials = getInitials(userEmail);

  return (
    <aside className="w-64 bg-ink text-white flex flex-col shrink-0 min-h-screen">
      {/* Header */}
      <div className="px-6 py-5 border-b border-white/10">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center">
            <Shield size={18} />
          </div>
          <div>
            <div className="font-extrabold text-sm">myCAMBO</div>
            <div className="text-[10px] text-white/50 uppercase tracking-widest">
              Super Admin
            </div>
          </div>
        </Link>
      </div>

      {/* Bloc identité DYNAMIQUE */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
            {loading ? <Loader2 size={14} className="animate-spin" /> : initials}
          </div>
          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="text-xs text-white/50">Chargement...</div>
            ) : (
              <>
                <div className="text-[11px] font-bold text-white truncate">
                  {userEmail}
                </div>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider inline-block mt-0.5 bg-red-100 text-red-700">
                  SuperAdmin
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-6">
            <div className="text-[10px] uppercase tracking-widest text-white/40 font-bold px-3 mb-2">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(item.href.split('?')[0] + '/');

                const badgeValue =
                  item.id === 'verifications' ? pendingCount
                  : item.id === 'notifications' ? notifCount
                  : item.id === 'demandes' ? requestsCount
                  : item.id === 'emploi' ? recentJobsCount
                  : 0;
                const showBadge = badgeValue > 0;

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                      isActive
                        ? 'bg-red-600 text-white font-bold'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    <Icon size={15} className="flex-shrink-0" />
                    <span className="truncate flex-1">{item.label}</span>
                    {showBadge && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                        {badgeValue}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-white/10 text-[10px] text-white/40">
        v0.1 · Supabase · Cloudflare
      </div>
    </aside>
  );
}
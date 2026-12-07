'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Network,
  Activity,
  Trophy,
  Vote,
  BarChart3,
  Settings,
  LogOut,
  Map,
  Bell,
  Gift,
  MessagesSquare,
  Wallet,
  UserPlus,
  ClipboardCheck,
} from 'lucide-react';
import { useIncentivesStatus } from '@/hooks/useIncentives';

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[]; // If specified, only these roles can see this item
  /** Solo visible si el módulo de incentivos está habilitado (o el rol administra incentivos). */
  requiresIncentives?: boolean;
}

const INCENTIVE_ADMIN_ROLES = ['CAMPAIGN_ADMIN', 'COMANDO_CENTRAL', 'AUDITOR', 'SUPER_ADMIN'];

/** Filtra los ítems de navegación según rol y estado del módulo de incentivos. */
export function filterNavItems(
  items: NavItem[],
  role: string | undefined,
  incentivesEnabled: boolean,
): NavItem[] {
  return items.filter((item) => {
    if (item.roles && (!role || !item.roles.includes(role))) return false;
    if (item.requiresIncentives && !incentivesEnabled && !INCENTIVE_ADMIN_ROLES.includes(role ?? ''))
      return false;
    return true;
  });
}

export const navigationItems: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Mi Red',
    href: '/mi-red',
    icon: Network,
  },
  {
    name: 'Comunidad',
    href: '/comunidad',
    icon: MessagesSquare,
  },
  {
    name: 'Ligas',
    href: '/ligas',
    icon: Trophy,
  },
  {
    name: 'Usuarios',
    href: '/usuarios',
    icon: Users,
    roles: ['COORDINADOR', 'LIDER_NODO', 'COMANDO_CENTRAL', 'CAMPAIGN_ADMIN'],
  },
  {
    name: 'Territorios',
    href: '/territorios',
    icon: Map,
    roles: ['LIDER_NODO', 'COMANDO_CENTRAL', 'CAMPAIGN_ADMIN'],
  },
  {
    name: 'Actividades',
    href: '/actividades',
    icon: Activity,
  },
  {
    name: 'Gamificación',
    href: '/gamificacion',
    icon: Trophy,
  },
  {
    name: 'Premios',
    href: '/premios',
    icon: Gift,
  },
  {
    name: 'Invitar',
    href: '/invitar',
    icon: UserPlus,
  },
  {
    name: 'Incentivos',
    href: '/incentivos',
    icon: Wallet,
    requiresIncentives: true,
  },
  {
    name: 'Incentivos admin',
    href: '/incentivos/admin',
    icon: ClipboardCheck,
    roles: ['CAMPAIGN_ADMIN', 'COMANDO_CENTRAL', 'AUDITOR'],
  },
  {
    name: 'Notificaciones',
    href: '/notificaciones',
    icon: Bell,
  },
  {
    name: 'Analíticas',
    href: '/analiticas',
    icon: BarChart3,
    roles: ['COORDINADOR', 'LIDER_NODO', 'COMANDO_CENTRAL', 'CAMPAIGN_ADMIN', 'AUDITOR'],
  },
  {
    name: 'Electoral',
    href: '/electoral',
    icon: Vote,
    roles: ['TESTIGO_ELECTORAL', 'COORDINADOR', 'LIDER_NODO', 'COMANDO_CENTRAL', 'CAMPAIGN_ADMIN'],
  },
  {
    name: 'Reportes',
    href: '/reportes',
    icon: BarChart3,
    roles: ['COORDINADOR', 'LIDER_NODO', 'COMANDO_CENTRAL', 'CAMPAIGN_ADMIN', 'AUDITOR'],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const { data: incentives } = useIncentivesStatus();
  const visibleItems = filterNavItems(navigationItems, user?.role, !!incentives?.enabled);

  return (
    <div className="flex h-screen w-64 flex-col bg-gray-900 text-white">
      {/* Logo */}
      <div className="flex h-16 items-center justify-center border-b border-gray-800">
        <h1 className="text-2xl font-bold text-blue-500">ArmaRedes</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white',
              )}
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User Info & Settings */}
      <div className="border-t border-gray-800 p-4">
        <div className="mb-3 rounded-lg bg-gray-800 p-3">
          <p className="text-sm font-medium text-white">{user?.fullName}</p>
          <p className="text-xs text-gray-400">{user?.role}</p>
          <p className="text-xs text-gray-500">{user?.email}</p>
        </div>

        <div className="space-y-1">
          <Link
            href="/configuracion"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-gray-800 hover:text-white"
          >
            <Settings className="h-4 w-4" />
            Configuración
          </Link>

          <button
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 transition-colors hover:bg-red-600 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  );
}

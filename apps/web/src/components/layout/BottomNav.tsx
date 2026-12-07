'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import { Home, MessagesSquare, Plus, Trophy, MoreHorizontal, Settings, LogOut } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { navigationItems, filterNavItems } from './Sidebar';
import { useIncentivesStatus } from '@/hooks/useIncentives';

const MAIN_HREFS = ['/dashboard', '/comunidad', '/ligas'];

function isActivePath(pathname: string | null, href: string) {
  return pathname === href || !!pathname?.startsWith(href + '/');
}

export function BottomNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const { user, logout } = useAuthStore();
  const [moreOpen, setMoreOpen] = useState(false);

  const { data: incentives } = useIncentivesStatus();
  const moreItems = filterNavItems(navigationItems, user?.role, !!incentives?.enabled).filter(
    (item) => !MAIN_HREFS.includes(item.href),
  );
  const moreActive =
    moreItems.some((i) => isActivePath(pathname, i.href)) ||
    isActivePath(pathname, '/configuracion');

  const tabs = [
    { name: 'Inicio', href: '/dashboard', icon: Home },
    { name: 'Comunidad', href: '/comunidad', icon: MessagesSquare },
  ];
  const tabsRight = [{ name: 'Ligas', href: '/ligas', icon: Trophy }];

  const renderTab = (tab: { name: string; href: string; icon: typeof Home }) => {
    const active = isActivePath(pathname, tab.href);
    const Icon = tab.icon;
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
          active ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        {active && (
          <motion.span
            layoutId="bottomnav-indicator"
            className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary"
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}
          />
        )}
        <Icon className="h-5 w-5" />
        {tab.name}
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto flex h-16 max-w-lg items-stretch">
          {tabs.map(renderTab)}

          <div className="relative flex flex-1 items-start justify-center">
            <Link
              href="/actividades?nueva=1"
              aria-label="Registrar acción"
              className="absolute -top-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background transition-transform active:scale-95"
            >
              <Plus className="h-7 w-7" />
            </Link>
          </div>

          {tabsRight.map(renderTab)}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            className={cn(
              'relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
              moreActive ? 'text-primary' : 'text-muted-foreground',
            )}
          >
            {moreActive && (
              <motion.span
                layoutId="bottomnav-indicator"
                className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary"
                transition={
                  reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }
                }
              />
            )}
            <MoreHorizontal className="h-5 w-5" />
            Más
          </button>
        </div>
      </nav>

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Más opciones">
        <ul className="grid grid-cols-1 gap-1">
          {moreItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-accent',
                    isActivePath(pathname, item.href) && 'bg-accent text-primary',
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/configuracion"
              onClick={() => setMoreOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-accent"
            >
              <Settings className="h-5 w-5" />
              Configuración
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                logout();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              Cerrar sesión
            </button>
          </li>
        </ul>
      </BottomSheet>
    </>
  );
}

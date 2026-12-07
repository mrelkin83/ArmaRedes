'use client';

import { Search } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useAuthStore } from '@/store/authStore';
import NotificationBell from '@/components/notifications/NotificationBell';

export function Navbar() {
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Left Side - Mobile Menu + Search */}
        <div className="flex items-center gap-4">
          {/* Marca en móvil (en escritorio la muestra el Sidebar) */}
          <span className="text-lg font-bold tracking-tight text-foreground lg:hidden">
            Arma<span className="text-primary">Redes</span>
          </span>
          {/* Search Bar */}
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar usuarios, territorios..."
              className="w-64 rounded-lg border border-input bg-muted/50 py-2 pl-10 pr-4 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {/* Right Side - Notifications + User */}
        <div className="flex items-center gap-4">
          {/* Tema + Notificaciones */}
          <ThemeToggle />
          {user?.campaignId && <NotificationBell campaignId={user.campaignId} />}

          {/* User Badge */}
          <div className="hidden items-center gap-2 rounded-lg bg-muted px-3 py-2 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
              {user?.fullName?.charAt(0).toUpperCase()}
            </div>
            <div className="text-sm">
              <p className="font-medium text-foreground">{user?.fullName}</p>
              <p className="text-xs text-muted-foreground">{getRoleDisplayName(user?.role)}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function getRoleDisplayName(role?: string): string {
  const roleNames: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    CAMPAIGN_ADMIN: 'Admin de Campaña',
    COMANDO_CENTRAL: 'Comando Central',
    LIDER_NODO: 'Líder de Nodo',
    COORDINADOR: 'Coordinador',
    ACTIVISTA: 'Activista',
    TESTIGO_ELECTORAL: 'Testigo Electoral',
    AUDITOR: 'Auditor',
  };

  return roleNames[role || ''] || role || 'Usuario';
}

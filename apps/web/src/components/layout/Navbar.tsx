'use client';

import { Search, Menu } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import NotificationBell from '@/components/notifications/NotificationBell';

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="flex h-16 items-center justify-between px-6">
        {/* Left Side - Mobile Menu + Search */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={onMenuClick}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search Bar */}
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar usuarios, territorios..."
              className="w-64 rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Right Side - Notifications + User */}
        <div className="flex items-center gap-4">
          {/* Notifications */}
          {user?.campaignId && <NotificationBell campaignId={user.campaignId} />}

          {/* User Badge */}
          <div className="hidden items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
              {user?.fullName?.charAt(0).toUpperCase()}
            </div>
            <div className="text-sm">
              <p className="font-medium text-gray-900">{user?.fullName}</p>
              <p className="text-xs text-gray-500">{getRoleDisplayName(user?.role)}</p>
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

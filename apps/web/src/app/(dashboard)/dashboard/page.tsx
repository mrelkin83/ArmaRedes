'use client';

import { useAuthStore } from '@/store/authStore';
import { Users, Network, Activity as ActivityIcon, Trophy } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuthStore();

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Bienvenido, <span className="font-medium">{user.fullName}</span>
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Reclutas"
          value="0"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Mi Red"
          value="0 niveles"
          icon={Network}
          color="green"
        />
        <StatCard
          title="Actividades"
          value="0"
          icon={ActivityIcon}
          color="purple"
        />
        <StatCard
          title="Puntos"
          value="0"
          icon={Trophy}
          color="yellow"
        />
      </div>

      {/* User Info Card */}
      <div className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-semibold text-gray-900">Información del Usuario</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem label="Nombre Completo" value={user.fullName} />
          <InfoItem label="Email" value={user.email} />
          <InfoItem label="Rol" value={getRoleDisplayName(user.role)} />
          {user.campaignId && (
            <InfoItem label="Campaña ID" value={user.campaignId} />
          )}
        </div>
      </div>

      {/* Progress Card */}
      <div className="rounded-lg bg-white p-6 shadow">
        <h3 className="text-lg font-semibold text-gray-900">Progreso del Proyecto</h3>
        <div className="mt-4 space-y-2 text-sm">
          <ProgressItem text="✅ Autenticación implementada" completed />
          <ProgressItem text="✅ Multi-tenancy configurado" completed />
          <ProgressItem text="✅ RBAC funcional" completed />
          <ProgressItem text="✅ Gestión de usuarios" completed />
          <ProgressItem text="✅ Territorios implementados" completed />
          <ProgressItem text="🚧 Dashboard con métricas" />
          <ProgressItem text="🚧 Red jerárquica visual" />
          <ProgressItem text="🚧 Actividades y gamificación" />
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  color: 'blue' | 'green' | 'purple' | 'yellow';
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    yellow: 'bg-yellow-100 text-yellow-600',
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`rounded-full p-3 ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

interface InfoItemProps {
  label: string;
  value: string;
}

function InfoItem({ label, value }: InfoItemProps) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-base text-gray-900">{value}</p>
    </div>
  );
}

interface ProgressItemProps {
  text: string;
  completed?: boolean;
}

function ProgressItem({ text, completed = false }: ProgressItemProps) {
  return (
    <p className={completed ? 'text-green-600' : 'text-gray-600'}>{text}</p>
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

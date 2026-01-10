'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { usersApi } from '@/lib/api';
import { Plus, Search, Filter, Pencil, Trash2, Users as UsersIcon, MapPin, Upload, Shield, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { exportUsersToExcel } from '@/lib/exportUtils';
import { UserFormModal } from '@/components/users/UserFormModal';
import { AssignTerritoriesModal } from '@/components/users/AssignTerritoriesModal';
import BulkImportModal from '@/components/users/BulkImportModal';
import { PermissionsModal } from '@/components/permissions/PermissionsModal';

export default function UsersPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningUser, setAssigningUser] = useState<any>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [permissionsUser, setPermissionsUser] = useState<any>(null);

  // Fetch users
  const { data: users, isLoading } = useQuery({
    queryKey: ['users', user?.campaignId, search, roleFilter, statusFilter],
    queryFn: () =>
      usersApi.getAll(user!.campaignId!, {
        search: search || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      }),
    enabled: !!user?.campaignId,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (userId: string) => usersApi.delete(user!.campaignId!, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Usuario eliminado exitosamente');
    },
    onError: () => {
      toast.error('Error al eliminar usuario');
    },
  });

  const handleDelete = (userId: string, userName: string) => {
    if (confirm(`¿Está seguro de eliminar al usuario ${userName}?`)) {
      deleteMutation.mutate(userId);
    }
  };

  const handleEdit = (userToEdit: any) => {
    setEditingUser(userToEdit);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleOpenCreate = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const handleAssignTerritories = (userToAssign: any) => {
    setAssigningUser(userToAssign);
    setIsAssignModalOpen(true);
  };

  const handleCloseAssignModal = () => {
    setIsAssignModalOpen(false);
    setAssigningUser(null);
  };

  const handleManagePermissions = (userToManage: any) => {
    setPermissionsUser(userToManage);
    setIsPermissionsModalOpen(true);
  };

  const handleClosePermissionsModal = () => {
    setIsPermissionsModalOpen(false);
    setPermissionsUser(null);
  };

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <>
      <UserFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        user={editingUser}
      />

      <AssignTerritoriesModal
        isOpen={isAssignModalOpen}
        onClose={handleCloseAssignModal}
        user={assigningUser}
      />

      {permissionsUser && (
        <PermissionsModal
          isOpen={isPermissionsModalOpen}
          onClose={handleClosePermissionsModal}
          userId={permissionsUser.id}
          userName={permissionsUser.fullName}
        />
      )}

      {showBulkImport && (
        <BulkImportModal
          campaignId={user!.campaignId!}
          onClose={() => setShowBulkImport(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
          }}
        />
      )}

      <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Usuarios</h1>
          <p className="mt-2 text-gray-600">Gestiona los usuarios de tu campaña</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              if (users && users.length > 0) {
                exportUsersToExcel(users, `usuarios-${new Date().toISOString().split('T')[0]}`);
                toast.success('Usuarios exportados a Excel');
              } else {
                toast.error('No hay usuarios para exportar');
              }
            }}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-5 w-5" />
            Exportar Excel
          </button>
          <button
            onClick={() => setShowBulkImport(true)}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
          >
            <Upload className="h-5 w-5" />
            Importar CSV
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            Nuevo Usuario
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-lg bg-white p-4 shadow">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, email, teléfono..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Role Filter */}
          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Todos los roles</option>
              <option value="CAMPAIGN_ADMIN">Admin de Campaña</option>
              <option value="COMANDO_CENTRAL">Comando Central</option>
              <option value="LIDER_NODO">Líder de Nodo</option>
              <option value="COORDINADOR">Coordinador</option>
              <option value="ACTIVISTA">Activista</option>
              <option value="TESTIGO_ELECTORAL">Testigo Electoral</option>
              <option value="AUDITOR">Auditor</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVE">Activo</option>
              <option value="INACTIVE">Inactivo</option>
              <option value="DELETED">Eliminado</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Usuarios" value={users?.length || 0} color="blue" />
        <StatCard
          title="Activos"
          value={users?.filter((u: any) => u.status === 'ACTIVE').length || 0}
          color="green"
        />
        <StatCard
          title="Inactivos"
          value={users?.filter((u: any) => u.status === 'INACTIVE').length || 0}
          color="yellow"
        />
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-lg bg-white shadow">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Usuario
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Contacto
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Rol
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Puntos
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Cargando usuarios...
                  </td>
                </tr>
              ) : users?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center">
                    <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">No se encontraron usuarios</p>
                  </td>
                </tr>
              ) : (
                users?.map((userItem: any) => (
                  <tr key={userItem.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                          {userItem.fullName?.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-4">
                          <div className="font-medium text-gray-900">{userItem.fullName}</div>
                          <div className="text-sm text-gray-500">{userItem.documentNumber}</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="text-sm text-gray-900">{userItem.email}</div>
                      <div className="text-sm text-gray-500">{userItem.phone}</div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
                        {getRoleDisplayName(userItem.role)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <StatusBadge status={userItem.status} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                      {userItem.points || 0}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleManagePermissions(userItem)}
                          className="text-purple-600 hover:text-purple-900"
                          title="Gestionar permisos"
                        >
                          <Shield className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleAssignTerritories(userItem)}
                          className="text-green-600 hover:text-green-900"
                          title="Asignar territorios"
                        >
                          <MapPin className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(userItem)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Editar usuario"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(userItem.id, userItem.fullName)}
                          className="text-red-600 hover:text-red-900"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  color: 'blue' | 'green' | 'yellow';
}

function StatCard({ title, value, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className={`mt-2 text-3xl font-bold ${colorClasses[color]}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusConfig = {
    ACTIVE: { label: 'Activo', className: 'bg-green-100 text-green-800' },
    INACTIVE: { label: 'Inactivo', className: 'bg-yellow-100 text-yellow-800' },
    DELETED: { label: 'Eliminado', className: 'bg-red-100 text-red-800' },
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.INACTIVE;

  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}

function getRoleDisplayName(role: string): string {
  const roleNames: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    CAMPAIGN_ADMIN: 'Admin',
    COMANDO_CENTRAL: 'Comando',
    LIDER_NODO: 'Líder',
    COORDINADOR: 'Coord.',
    ACTIVISTA: 'Activista',
    TESTIGO_ELECTORAL: 'Testigo',
    AUDITOR: 'Auditor',
  };

  return roleNames[role] || role;
}

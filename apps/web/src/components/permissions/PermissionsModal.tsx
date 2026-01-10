'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { X, Shield, Check, AlertCircle, Info } from 'lucide-react';
import { toast } from 'sonner';

interface Permission {
  id: string;
  code: string;
  category: string;
  name: string;
  description?: string;
  granted: boolean;
  source: 'role' | 'user';
  isOverridden: boolean;
  override?: {
    granted: boolean;
    grantedBy: string;
    reason?: string;
    createdAt: string;
  } | null;
}

interface UserPermissions {
  userId: string;
  role: string;
  permissions: Permission[];
  grouped: Record<string, Permission[]>;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  USERS: 'Usuarios',
  TERRITORIES: 'Territorios',
  ACTIVITIES: 'Actividades',
  GAMIFICATION: 'Gamificación',
  ELECTORAL: 'Electoral',
  REPORTS: 'Reportes',
  CAMPAIGN: 'Campaña',
  COMMUNICATIONS: 'Comunicaciones',
};

export function PermissionsModal({ isOpen, onClose, userId, userName }: Props) {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>('USERS');
  const [modifyingPermission, setModifyingPermission] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  // Fetch user permissions
  const { data: userPermissions, isLoading } = useQuery<UserPermissions>({
    queryKey: ['permissions', 'user', userId],
    queryFn: async () => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${user?.campaignId}/permissions/user/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch user permissions');
      }

      return response.json();
    },
    enabled: isOpen && !!userId,
  });

  // Assign permission mutation
  const assignMutation = useMutation({
    mutationFn: async ({ permissionCode, granted }: { permissionCode: string; granted: boolean }) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${user?.campaignId}/permissions/assign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            userId,
            permissionCode,
            granted,
            reason: reason || undefined,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to assign permission');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions', 'user', userId] });
      toast.success('Permiso actualizado exitosamente');
      setModifyingPermission(null);
      setReason('');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Error al actualizar permiso');
    },
  });

  // Remove permission mutation
  const removeMutation = useMutation({
    mutationFn: async (permissionCode: string) => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${user?.campaignId}/permissions/remove`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            userId,
            permissionCode,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to remove permission');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['permissions', 'user', userId] });
      toast.success('Permiso restaurado a valor por defecto');
      setModifyingPermission(null);
    },
    onError: () => {
      toast.error('Error al restaurar permiso');
    },
  });

  const handleTogglePermission = (permission: Permission) => {
    setModifyingPermission(permission.code);
  };

  const handleConfirmChange = (permission: Permission, newValue: boolean) => {
    assignMutation.mutate({
      permissionCode: permission.code,
      granted: newValue,
    });
  };

  const handleRemoveOverride = (permissionCode: string) => {
    if (confirm('¿Restaurar este permiso a su valor por defecto del rol?')) {
      removeMutation.mutate(permissionCode);
    }
  };

  if (!isOpen) return null;

  const categories = Object.keys(userPermissions?.grouped || {});
  const currentPermissions = userPermissions?.grouped[selectedCategory] || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-lg bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Gestionar Permisos</h2>
            <p className="mt-1 text-sm text-gray-600">
              Usuario: <span className="font-medium">{userName}</span>
              {userPermissions && (
                <span className="ml-2 text-gray-500">({userPermissions.role})</span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
              <p className="mt-4 text-gray-600">Cargando permisos...</p>
            </div>
          </div>
        ) : (
          <div className="flex" style={{ height: 'calc(90vh - 140px)' }}>
            {/* Categories Sidebar */}
            <div className="w-64 border-r border-gray-200 overflow-y-auto bg-gray-50">
              <div className="p-4">
                <h3 className="mb-3 text-xs font-semibold uppercase text-gray-500">
                  Categorías
                </h3>
                <nav className="space-y-1">
                  {categories.map((category) => {
                    const count = userPermissions?.grouped[category]?.filter(p => p.granted).length || 0;
                    const total = userPermissions?.grouped[category]?.length || 0;

                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                          selectedCategory === category
                            ? 'bg-blue-100 text-blue-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <span>{CATEGORY_LABELS[category] || category}</span>
                        <span className="text-xs text-gray-500">
                          {count}/{total}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Permissions List */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {CATEGORY_LABELS[selectedCategory] || selectedCategory}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Shield className="h-4 w-4" />
                    <span>
                      {currentPermissions.filter(p => p.granted).length} de{' '}
                      {currentPermissions.length} permisos
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {currentPermissions.map((permission) => (
                    <div
                      key={permission.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        permission.isOverridden
                          ? 'border-yellow-300 bg-yellow-50'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">{permission.name}</h4>
                            {permission.isOverridden && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800">
                                <AlertCircle className="h-3 w-3" />
                                Personalizado
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-gray-600">{permission.description}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            Código: <code className="rounded bg-gray-100 px-1">{permission.code}</code>
                          </p>

                          {permission.isOverridden && permission.override && (
                            <div className="mt-2 rounded bg-white p-2 text-xs text-gray-600">
                              <p>
                                <strong>Razón:</strong> {permission.override.reason || 'No especificada'}
                              </p>
                              <p className="mt-1">
                                <strong>Fecha:</strong>{' '}
                                {new Date(permission.override.createdAt).toLocaleString('es-ES')}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="ml-4 flex items-center gap-2">
                          {modifyingPermission === permission.code ? (
                            <div className="flex flex-col gap-2">
                              <input
                                type="text"
                                placeholder="Razón del cambio..."
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="rounded border border-gray-300 px-2 py-1 text-sm"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleConfirmChange(permission, true)}
                                  disabled={assignMutation.isPending}
                                  className="rounded bg-green-600 px-3 py-1 text-xs text-white hover:bg-green-700 disabled:opacity-50"
                                >
                                  Conceder
                                </button>
                                <button
                                  onClick={() => handleConfirmChange(permission, false)}
                                  disabled={assignMutation.isPending}
                                  className="rounded bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                  Denegar
                                </button>
                                <button
                                  onClick={() => setModifyingPermission(null)}
                                  className="rounded bg-gray-300 px-3 py-1 text-xs text-gray-700 hover:bg-gray-400"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => handleTogglePermission(permission)}
                                className={`flex h-8 w-16 items-center justify-center rounded-full px-2 text-xs font-medium transition-colors ${
                                  permission.granted
                                    ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                    : 'bg-red-100 text-red-800 hover:bg-red-200'
                                }`}
                              >
                                {permission.granted ? (
                                  <>
                                    <Check className="mr-1 h-3 w-3" />
                                    Sí
                                  </>
                                ) : (
                                  'No'
                                )}
                              </button>

                              {permission.isOverridden && (
                                <button
                                  onClick={() => handleRemoveOverride(permission.code)}
                                  disabled={removeMutation.isPending}
                                  className="rounded bg-gray-200 p-2 text-gray-600 hover:bg-gray-300 disabled:opacity-50"
                                  title="Restaurar a valor por defecto"
                                >
                                  <Info className="h-4 w-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
                <span>Concedido</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500"></div>
                <span>Denegado</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                <span>Personalizado</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

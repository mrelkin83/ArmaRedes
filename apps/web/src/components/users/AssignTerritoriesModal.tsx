'use client';

import { useState } from 'react';
import { X, MapPin } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';
import { TerritorySelector } from '@/components/territories/TerritorySelector';

interface AssignTerritoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

export function AssignTerritoriesModal({
  isOpen,
  onClose,
  user: selectedUser,
}: AssignTerritoriesModalProps) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  // Get current territory IDs from user
  const currentTerritoryIds =
    selectedUser?.territories?.map((t: any) => t.territoryId) || [];

  const [selectedTerritories, setSelectedTerritories] =
    useState<string[]>(currentTerritoryIds);

  const assignMutation = useMutation({
    mutationFn: () =>
      usersApi.assignTerritories(
        user!.campaignId!,
        selectedUser.id,
        selectedTerritories,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Territorios asignados exitosamente');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al asignar territorios');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    assignMutation.mutate();
  };

  if (!isOpen || !selectedUser) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative w-full max-w-3xl rounded-lg bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Asignar Territorios</h2>
            <p className="mt-1 text-sm text-gray-600">
              Usuario: <span className="font-medium">{selectedUser.fullName}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Current Territories */}
          {currentTerritoryIds.length > 0 && (
            <div className="rounded-lg bg-blue-50 p-4">
              <h3 className="text-sm font-medium text-blue-900">
                Territorios Actuales ({currentTerritoryIds.length})
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedUser.territories?.map((t: any) => (
                  <span
                    key={t.territoryId}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800"
                  >
                    <MapPin className="h-3 w-3" />
                    {t.territory?.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Territory Selector */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Seleccionar Territorios
            </label>
            <p className="mb-3 text-sm text-gray-500">
              Selecciona uno o más territorios para asignar al usuario. Usa las flechas para
              expandir departamentos y ver municipios.
            </p>
            <TerritorySelector
              selectedIds={selectedTerritories}
              onSelectionChange={setSelectedTerritories}
              multiSelect={true}
              maxLevel="MUNICIPIO"
            />
          </div>

          {/* Selected Count */}
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-sm text-gray-700">
              <span className="font-medium">{selectedTerritories.length}</span> territorio
              {selectedTerritories.length !== 1 ? 's' : ''} seleccionado
              {selectedTerritories.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={assignMutation.isPending}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {assignMutation.isPending ? 'Asignando...' : 'Asignar Territorios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useMyInvitations, useRevokeInvitation } from '@/hooks/useInvitations';
import { CheckCircle2, Clock, XCircle, Ban, Copy, Trash2, ExternalLink, MessageCircle } from 'lucide-react';
import type { InvitationStatus } from '@/lib/api/invitations';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const statusConfig = {
  PENDING: {
    icon: Clock,
    color: 'text-yellow-600 bg-yellow-100',
    label: 'Pendiente',
  },
  ACCEPTED: {
    icon: CheckCircle2,
    color: 'text-green-600 bg-green-100',
    label: 'Aceptada',
  },
  EXPIRED: {
    icon: XCircle,
    color: 'text-gray-600 bg-gray-100',
    label: 'Expirada',
  },
  REVOKED: {
    icon: Ban,
    color: 'text-red-600 bg-red-100',
    label: 'Revocada',
  },
};

export function MyInvitationsTable() {
  const [statusFilter, setStatusFilter] = useState<InvitationStatus | undefined>();
  const { data, isLoading, error } = useMyInvitations({ status: statusFilter });
  const revokeInvitation = useRevokeInvitation();

  const handleCopyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleRevoke = async (invitationId: string) => {
    if (confirm('¿Estás seguro de revocar esta invitación?')) {
      await revokeInvitation.mutateAsync(invitationId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Cargando invitaciones...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-red-800">
        Error al cargar invitaciones
      </div>
    );
  }

  const invitations = data?.invitations || [];
  const stats = data?.stats;

  return (
    <div className="space-y-4">
      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-white p-4 shadow">
            <p className="text-sm text-gray-600">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-lg bg-yellow-50 p-4 shadow">
            <p className="text-sm text-yellow-700">Pendientes</p>
            <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
          </div>
          <div className="rounded-lg bg-green-50 p-4 shadow">
            <p className="text-sm text-green-700">Aceptadas</p>
            <p className="text-2xl font-bold text-green-900">{stats.accepted}</p>
          </div>
          <div className="rounded-lg bg-blue-50 p-4 shadow">
            <p className="text-sm text-blue-700">Conversión</p>
            <p className="text-2xl font-bold text-blue-900">
              {stats.conversionRate.toFixed(1)}%
            </p>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex gap-2">
        <button
          onClick={() => setStatusFilter(undefined)}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            !statusFilter
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Todas
        </button>
        {Object.entries(statusConfig).map(([status, config]) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status as InvitationStatus)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {config.label}
          </button>
        ))}
      </div>

      {/* Tabla */}
      {invitations.length === 0 ? (
        <div className="rounded-lg bg-gray-50 p-12 text-center">
          <MessageCircle className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4 text-gray-600">
            No hay invitaciones {statusFilter ? statusConfig[statusFilter].label.toLowerCase() : ''}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Creada
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Aceptada por
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                  Enlace
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {invitations.map((invitation) => {
                const config = statusConfig[invitation.status];
                const Icon = config.icon;

                return (
                  <tr key={invitation.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${config.color}`}>
                        <Icon className="h-4 w-4" />
                        {config.label}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                      {format(new Date(invitation.createdAt), 'dd MMM yyyy HH:mm', { locale: es })}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {invitation.acceptedBy ? (
                        <div>
                          <p className="font-medium">{invitation.acceptedBy.fullName}</p>
                          <p className="text-xs text-gray-500">{invitation.acceptedBy.email}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleCopyLink(invitation.fullLink || '')}
                        className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                      >
                        <Copy className="h-4 w-4" />
                        Copiar
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                      {invitation.status === 'PENDING' && (
                        <button
                          onClick={() => handleRevoke(invitation.id)}
                          disabled={revokeInvitation.isPending}
                          className="text-red-600 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

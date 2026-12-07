'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { activitiesApi } from '@/lib/api';
import { Plus, Search, CheckCircle, XCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { ActivityList } from '@/components/activities/ActivityList';
import { ActivityFormModal } from '@/components/activities/ActivityFormModal';
import { ActivityStatus } from '@/types/activity';

/** Abre el formulario de nueva actividad cuando llega /actividades?nueva=1 */
function NewActivityTrigger({ onOpen }: { onOpen: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const wantsNew = searchParams.get('nueva') === '1';

  useEffect(() => {
    if (wantsNew) {
      onOpen();
      router.replace('/actividades');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsNew]);

  return null;
}

export default function ActividadesPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<any>(null);

  // Fetch activities
  const { data: activitiesData, isLoading } = useQuery({
    queryKey: ['activities', user?.campaignId, search, statusFilter, typeFilter],
    queryFn: () =>
      activitiesApi.getAll(user!.campaignId!, {
        search: search || undefined,
        status: statusFilter || undefined,
        activityTypeId: typeFilter || undefined,
      }),
    enabled: !!user?.campaignId,
  });

  // Tipos de actividad para el filtro (el selector estaba vacío)
  const { data: activityTypes } = useQuery({
    queryKey: ['activity-types', user?.campaignId],
    queryFn: () => activitiesApi.getActivityTypes(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['activities-stats', user?.campaignId],
    queryFn: () => activitiesApi.getStats(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (activityId: string) =>
      activitiesApi.delete(user!.campaignId!, activityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['activities-stats'] });
      toast.success('Actividad eliminada exitosamente');
    },
    onError: () => {
      toast.error('Error al eliminar actividad');
    },
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: ({
      activityId,
      action,
      rejectionReason,
    }: {
      activityId: string;
      action: 'APPROVE' | 'REJECT';
      rejectionReason?: string;
    }) => activitiesApi.approve(user!.campaignId!, activityId, action, rejectionReason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['activities-stats'] });
      queryClient.invalidateQueries({ queryKey: ['gamification'] });
      const message =
        variables.action === 'APPROVE'
          ? 'Actividad aprobada exitosamente'
          : 'Actividad rechazada';
      toast.success(message);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al procesar la actividad');
    },
  });

  const handleDelete = (activityId: string, activityTitle: string) => {
    if (confirm(`¿Está seguro de eliminar la actividad "${activityTitle}"?`)) {
      deleteMutation.mutate(activityId);
    }
  };

  const handleEdit = (activity: any) => {
    setEditingActivity(activity);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingActivity(null);
  };

  const handleOpenCreate = () => {
    setEditingActivity(null);
    setIsModalOpen(true);
  };

  const handleApprove = (activityId: string) => {
    approveMutation.mutate({ activityId, action: 'APPROVE' });
  };

  const handleReject = (activityId: string) => {
    const rejectionReason = prompt('Ingrese la razón del rechazo:');
    if (rejectionReason) {
      approveMutation.mutate({
        activityId,
        action: 'REJECT',
        rejectionReason,
      });
    }
  };

  const canApprove = user?.role && ['SUPER_ADMIN', 'CAMPAIGN_ADMIN', 'COMANDO_CENTRAL', 'LIDER_NODO', 'COORDINADOR'].includes(user.role);

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <>
      <Suspense fallback={null}>
        <NewActivityTrigger onOpen={handleOpenCreate} />
      </Suspense>
      <ActivityFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        activity={editingActivity}
      />

      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Actividades</h1>
            <p className="mt-2 text-gray-600">
              Registra y gestiona tus actividades de campaña
            </p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            Nueva Actividad
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Total"
            value={stats?.total || 0}
            icon={TrendingUp}
            color="blue"
          />
          <StatCard
            title="Pendientes"
            value={stats?.pending || 0}
            icon={Clock}
            color="yellow"
          />
          <StatCard
            title="Aprobadas"
            value={stats?.approved || 0}
            icon={CheckCircle}
            color="green"
          />
          <StatCard
            title="Rechazadas"
            value={stats?.rejected || 0}
            icon={XCircle}
            color="red"
          />
          <StatCard
            title="Puntos Totales"
            value={stats?.totalPoints || 0}
            icon={TrendingUp}
            color="purple"
          />
        </div>

        {/* Filters */}
        <div className="rounded-lg bg-white p-4 shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Search */}
            <div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar actividades..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Todos los estados</option>
                <option value={ActivityStatus.PENDING}>Pendiente</option>
                <option value={ActivityStatus.IN_REVIEW}>En Revisión</option>
                <option value={ActivityStatus.APPROVED}>Aprobada</option>
                <option value={ActivityStatus.REJECTED}>Rechazada</option>
              </select>
            </div>

            {/* Type Filter - Will be populated from API */}
            <div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Todos los tipos</option>
                {(activityTypes ?? []).map((type: any) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Activities List */}
        <ActivityList
          activities={activitiesData?.data || []}
          isLoading={isLoading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onApprove={canApprove ? handleApprove : undefined}
          onReject={canApprove ? handleReject : undefined}
        />
      </div>
    </>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    red: 'bg-red-100 text-red-600',
    purple: 'bg-purple-100 text-purple-600',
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

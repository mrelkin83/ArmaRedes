'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { EvidenceGallery } from './EvidenceGallery';
import { Activity, ActivityStatus } from '@/types/activity';
import { CheckCircle, XCircle, Clock, Pencil, Trash2, MapPin, Image as ImageIcon, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface ActivityListProps {
  activities: Activity[];
  isLoading: boolean;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string, title: string) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export function ActivityList({
  activities,
  isLoading,
  onEdit,
  onDelete,
  onApprove,
  onReject,
}: ActivityListProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg bg-white p-8 shadow">
        <div className="text-center text-gray-500">Cargando actividades...</div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="rounded-lg bg-white p-8 shadow">
        <div className="text-center">
          <Clock className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2 text-sm text-gray-500">
            No se encontraron actividades
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <ActivityCard
          key={activity.id}
          activity={activity}
          onEdit={onEdit}
          onDelete={onDelete}
          onApprove={onApprove}
          onReject={onReject}
        />
      ))}
    </div>
  );
}

interface ActivityCardProps {
  activity: Activity;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string, title: string) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

function ActivityCard({
  activity,
  onEdit,
  onDelete,
  onApprove,
  onReject,
}: ActivityCardProps) {
  const isPending = activity.status === ActivityStatus.PENDING || activity.status === ActivityStatus.IN_REVIEW;
  const canModify = isPending;
  const { user } = useAuthStore();
  // Nadie aprueba/rechaza su propia actividad (el backend también lo bloquea)
  const isOwn = !!user && (activity.userId === user.id || activity.user?.id === user.id);
  const [showEvidence, setShowEvidence] = useState(false);
  const evidenceCount = activity._count?.evidences ?? 0;
  const hasEvidenceUI = evidenceCount > 0 || !!activity.activityType?.requiresEvidence;

  // Incentivos: solo cuentan evidencias no duplicadas y con ubicación
  const paidWork = !!activity.activityType?.isPaidWork;
  const validEvidences = (activity.evidences ?? []).filter((e) => !e.duplicateOfId);
  const hasValidEvidence = validEvidences.length > 0;
  const hasLocation =
    (activity.latitude != null && activity.longitude != null) ||
    validEvidences.some((e) => e.latitude != null && e.longitude != null);
  const workWarnings: string[] = [];
  if (paidWork && isPending) {
    if (!hasValidEvidence) workWarnings.push('no tiene evidencia válida (sin foto o foto repetida)');
    if (!hasLocation) workWarnings.push('no tiene ubicación');
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-start gap-4">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lg text-2xl"
              style={{
                backgroundColor: activity.activityType?.color
                  ? `${activity.activityType.color}20`
                  : '#e5e7eb',
              }}
            >
              {activity.activityType?.icon || '📋'}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  {activity.title}
                </h3>
                <StatusBadge status={activity.status} />
              </div>
              <p className="text-sm text-gray-600">
                {activity.activityType?.name || 'Actividad'}
              </p>
              {paidWork && (
                <span className="mt-1 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                  Trabajo pagable · +{activity.activityType?.workPoints ?? 0} pts de trabajo
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {activity.description && (
            <p className="mt-3 text-sm text-gray-700">{activity.description}</p>
          )}

          {/* Metadata */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-500">
            {activity.user && (
              <div className="flex items-center gap-1">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs text-blue-600">
                  {activity.user.fullName.charAt(0).toUpperCase()}
                </div>
                <span>{activity.user.fullName}</span>
              </div>
            )}
            {activity.territory && (
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                <span>{activity.territory.name}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>
                {formatDistanceToNow(new Date(activity.completedAt), {
                  addSuffix: true,
                  locale: es,
                })}
              </span>
            </div>
            {evidenceCount > 0 && (
              <div className="flex items-center gap-1">
                <ImageIcon className="h-4 w-4" />
                <span>
                  {evidenceCount} {evidenceCount === 1 ? 'foto' : 'fotos'}
                </span>
              </div>
            )}
            <div className="font-semibold text-blue-600">
              {activity.points} pts
            </div>
          </div>

          {workWarnings.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              Esta actividad {workWarnings.join(' y ')}: no otorgará puntos de trabajo
              aunque la apruebes.
            </div>
          )}

          {hasEvidenceUI && user?.campaignId && (
            <>
              <button
                type="button"
                onClick={() => setShowEvidence((v) => !v)}
                className="mt-3 flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
              >
                {showEvidence ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showEvidence ? 'Ocultar evidencia' : 'Ver evidencia'}
              </button>
              {showEvidence && (
                <EvidenceGallery
                  campaignId={user.campaignId}
                  activityId={activity.id}
                  latitude={activity.latitude}
                  longitude={activity.longitude}
                  locationAccuracy={activity.locationAccuracy}
                />
              )}
            </>
          )}

          {/* Rejection Reason */}
          {activity.status === ActivityStatus.REJECTED && activity.rejectionReason && (
            <div className="mt-3 rounded-lg bg-red-50 p-3">
              <p className="text-sm font-medium text-red-800">
                Razón del rechazo:
              </p>
              <p className="mt-1 text-sm text-red-700">
                {activity.rejectionReason}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {onApprove && isPending && !isOwn && (
            <button
              onClick={() => onApprove(activity.id)}
              className="rounded-lg p-2 text-green-600 hover:bg-green-50"
              title="Aprobar"
            >
              <CheckCircle className="h-5 w-5" />
            </button>
          )}
          {onReject && isPending && !isOwn && (
            <button
              onClick={() => onReject(activity.id)}
              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
              title="Rechazar"
            >
              <XCircle className="h-5 w-5" />
            </button>
          )}
          {canModify && (
            <button
              onClick={() => onEdit(activity)}
              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
              title="Editar"
            >
              <Pencil className="h-5 w-5" />
            </button>
          )}
          {canModify && (
            <button
              onClick={() => onDelete(activity.id, activity.title)}
              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
              title="Eliminar"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: ActivityStatus }) {
  const statusConfig = {
    [ActivityStatus.PENDING]: {
      label: 'Pendiente',
      className: 'bg-yellow-100 text-yellow-800',
    },
    [ActivityStatus.IN_REVIEW]: {
      label: 'En Revisión',
      className: 'bg-blue-100 text-blue-800',
    },
    [ActivityStatus.APPROVED]: {
      label: 'Aprobada',
      className: 'bg-green-100 text-green-800',
    },
    [ActivityStatus.REJECTED]: {
      label: 'Rechazada',
      className: 'bg-red-100 text-red-800',
    },
  };

  const config = statusConfig[status] || statusConfig[ActivityStatus.PENDING];

  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

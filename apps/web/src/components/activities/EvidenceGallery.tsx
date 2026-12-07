'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ExternalLink, Loader2, MapPin } from 'lucide-react';
import { activitiesApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { ActivityEvidence } from '@/types/activity';

export function osmLink(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

/** Descarga la imagen con el token (axios) y la expone como object URL. */
function useEvidenceImage(url: string) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    activitiesApi
      .getEvidenceBlob(url)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return { src, failed };
}

function Thumb({ evidence, onOpen }: { evidence: ActivityEvidence; onOpen: () => void }) {
  const { src, failed } = useEvidenceImage(evidence.url);
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!src}
      className={cn(
        'relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border bg-gray-100',
        evidence.duplicateOfId ? 'border-red-400 ring-2 ring-red-300' : 'border-gray-200',
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Evidencia" className="h-full w-full object-cover" />
      ) : failed ? (
        <span className="flex h-full items-center justify-center p-1 text-xs text-red-600">
          Error al cargar
        </span>
      ) : (
        <Loader2 className="mx-auto h-5 w-5 animate-spin text-gray-400" />
      )}
      {evidence.duplicateOfId && (
        <span className="absolute inset-x-0 bottom-0 bg-red-600 py-0.5 text-center text-[10px] font-semibold text-white">
          Foto repetida
        </span>
      )}
    </button>
  );
}

function EvidenceDetail({ evidence }: { evidence: ActivityEvidence }) {
  const { src } = useEvidenceImage(evidence.url);
  return (
    <div className="space-y-3 px-2">
      {evidence.duplicateOfId && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Foto repetida: esta misma imagen ya fue usada en otra actividad de la campaña.
          </span>
        </div>
      )}
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Evidencia" className="max-h-[60vh] w-full rounded-lg object-contain" />
      ) : (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" />
      )}
      <div className="space-y-1 text-sm text-gray-600">
        {evidence.latitude != null && evidence.longitude != null ? (
          <a
            href={osmLink(evidence.latitude, evidence.longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-600 hover:underline"
          >
            <MapPin className="h-4 w-4" />
            {evidence.latitude.toFixed(5)}, {evidence.longitude.toFixed(5)}
            {evidence.accuracyMeters != null && ` (±${Math.round(evidence.accuracyMeters)} m)`}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <p className="text-amber-700">Esta foto no tiene ubicación.</p>
        )}
        {evidence.capturedAt && (
          <p>Capturada: {new Date(evidence.capturedAt).toLocaleString('es-CO')}</p>
        )}
        <p>Subida: {new Date(evidence.createdAt).toLocaleString('es-CO')}</p>
      </div>
    </div>
  );
}

interface EvidenceGalleryProps {
  campaignId: string;
  activityId: string;
  /** Ubicación de registro de la actividad (opcional). */
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
}

export function EvidenceGallery({
  campaignId,
  activityId,
  latitude,
  longitude,
  locationAccuracy,
}: EvidenceGalleryProps) {
  const [selected, setSelected] = useState<ActivityEvidence | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<ActivityEvidence[]>({
    queryKey: ['activity-evidence', campaignId, activityId],
    queryFn: () => activitiesApi.listEvidence(campaignId, activityId),
  });

  const hasDuplicate = (data ?? []).some((e) => e.duplicateOfId);

  return (
    <div className="mt-4 space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-gray-800">Evidencia</span>
        {hasDuplicate && (
          <Badge variant="destructive">
            <AlertTriangle className="h-3 w-3" />
            Foto repetida
          </Badge>
        )}
        {latitude != null && longitude != null ? (
          <a
            href={osmLink(latitude, longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-600 hover:underline"
          >
            <MapPin className="h-4 w-4" />
            Ubicación de registro
            {locationAccuracy != null && ` (±${Math.round(locationAccuracy)} m)`}
          </a>
        ) : (
          <Badge variant="warning">Sin ubicación de registro</Badge>
        )}
      </div>

      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-gray-400" />}
      {isError && (
        <p className="text-sm text-red-600">
          No se pudo cargar la evidencia.{' '}
          <button type="button" className="underline" onClick={() => refetch()}>
            Reintentar
          </button>
        </p>
      )}
      {data && data.length === 0 && (
        <p className="text-sm text-amber-700">Esta actividad no tiene evidencias adjuntas.</p>
      )}
      {data && data.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {data.map((e) => (
            <Thumb key={e.id} evidence={e} onOpen={() => setSelected(e)} />
          ))}
        </div>
      )}

      <BottomSheet open={!!selected} onClose={() => setSelected(null)} title="Detalle de evidencia">
        {selected && <EvidenceDetail evidence={selected} />}
      </BottomSheet>
    </div>
  );
}

'use client';

import { useRef } from 'react';
import { Camera, ImagePlus, Loader2, MapPin, MapPinOff, RefreshCw, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GeoStatus, GeoPosition } from '@/hooks/useGeolocation';

export interface EvidenceItem {
  id: string;
  /** Imagen ya comprimida (JPEG). */
  blob: Blob;
  previewUrl: string;
  capturedAt: string;
  geo: GeoPosition | null;
  status: 'pending' | 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
}

interface EvidencePickerProps {
  items: EvidenceItem[];
  maxItems: number;
  disabled?: boolean;
  processing?: boolean;
  geoStatus: GeoStatus;
  geoPosition: GeoPosition | null;
  onRetryGeo: () => void;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
}

export function GeoStatusLine({
  status,
  position,
  onRetry,
}: {
  status: GeoStatus;
  position: GeoPosition | null;
  onRetry: () => void;
}) {
  if (status === 'loading' || status === 'idle') {
    return (
      <p className="flex items-center gap-1 text-sm text-gray-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Obteniendo ubicación...
      </p>
    );
  }
  if (status === 'ok' && position) {
    return (
      <p className="flex items-center gap-1 text-sm text-green-700">
        <MapPin className="h-4 w-4" /> Ubicación capturada ±{Math.round(position.accuracy)}m
      </p>
    );
  }
  return (
    <p className="flex flex-wrap items-center gap-1 text-sm text-amber-700">
      <MapPinOff className="h-4 w-4" /> Sin ubicación: actívala para que tu acción cuente
      <button type="button" onClick={onRetry} className="ml-1 underline">
        Reintentar
      </button>
    </p>
  );
}

export function EvidencePicker({
  items,
  maxItems,
  disabled,
  processing,
  geoStatus,
  geoPosition,
  onRetryGeo,
  onFiles,
  onRemove,
}: EvidencePickerProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const full = items.length >= maxItems;

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // permite volver a elegir la misma foto
    if (files.length > 0) onFiles(files);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">
        Evidencia (fotos) * <span className="font-normal text-gray-500">máx. {maxItems}</span>
      </label>

      <GeoStatusLine status={geoStatus} position={geoPosition} onRetry={onRetryGeo} />

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handle}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handle}
      />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={disabled || full || processing}
          onClick={() => cameraRef.current?.click()}
        >
          <Camera className="h-4 w-4" /> Tomar foto
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || full || processing}
          onClick={() => galleryRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" /> Elegir de galería
        </Button>
        {processing && (
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Procesando...
          </span>
        )}
      </div>

      {items.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                'relative aspect-square overflow-hidden rounded-lg border bg-gray-100',
                item.status === 'error' ? 'border-red-400' : 'border-gray-200',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.previewUrl} alt="Vista previa" className="h-full w-full object-cover" />

              {item.status === 'uploading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="mt-1 text-xs">{item.progress}%</span>
                </div>
              )}
              {item.status === 'done' && (
                <span className="absolute bottom-1 left-1 rounded bg-green-600 px-1.5 text-[10px] font-semibold text-white">
                  Subida
                </span>
              )}
              {item.status === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-900/70 p-1 text-center text-white">
                  <AlertCircle className="h-5 w-5" />
                  <span className="text-[10px] leading-tight">{item.error ?? 'Falló la subida'}</span>
                  <span className="flex items-center gap-0.5 text-[10px] underline">
                    <RefreshCw className="h-3 w-3" /> Reintenta al guardar
                  </span>
                </div>
              )}
              {!item.geo && item.status !== 'uploading' && item.status !== 'error' && (
                <span className="absolute bottom-1 left-1 rounded bg-amber-500 px-1.5 text-[10px] font-semibold text-white">
                  Sin GPS
                </span>
              )}

              {item.status !== 'uploading' && item.status !== 'done' && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  disabled={disabled}
                  aria-label="Quitar foto"
                  className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

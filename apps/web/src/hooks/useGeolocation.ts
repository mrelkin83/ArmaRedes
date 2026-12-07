'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type GeoStatus = 'idle' | 'loading' | 'ok' | 'denied' | 'unavailable';

export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Captura la ubicación del dispositivo con alta precisión. Pide permiso al
 * activarse (`enabled`) y expone `request` para reintentar y `getCurrent` para
 * leer la última posición conocida sin depender del render.
 */
export function useGeolocation(enabled: boolean) {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const positionRef = useRef<GeoPosition | null>(null);

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      return;
    }
    setStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        positionRef.current = next;
        setPosition(next);
        setStatus('ok');
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    if (enabled) request();
  }, [enabled, request]);

  const getCurrent = useCallback(() => positionRef.current, []);

  return { status, position, request, getCurrent };
}

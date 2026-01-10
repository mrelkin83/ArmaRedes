import { useEffect, useCallback, useState } from 'react';
import { toast } from 'sonner';

interface SyncMessage {
  type: 'SYNC_SUCCESS' | 'SYNC_ERROR';
  action: 'check-in' | 'result';
  message: string;
}

export function useBackgroundSync() {
  const [isSupported, setIsSupported] = useState(false);
  const [hasPendingSync, setHasPendingSync] = useState(false);

  useEffect(() => {
    // Check if background sync is supported
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      setIsSupported(true);

      // Listen for sync messages from service worker
      navigator.serviceWorker.addEventListener('message', handleSyncMessage);

      // Check for pending syncs on mount
      checkPendingSync();

      return () => {
        navigator.serviceWorker.removeEventListener('message', handleSyncMessage);
      };
    }
  }, []);

  const handleSyncMessage = (event: MessageEvent<SyncMessage>) => {
    const { data } = event;

    if (data.type === 'SYNC_SUCCESS') {
      toast.success(data.message);
      setHasPendingSync(false);

      // Invalidate queries to refresh data
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('background-sync-complete'));
      }
    } else if (data.type === 'SYNC_ERROR') {
      toast.error(data.message);
    }
  };

  const checkPendingSync = async () => {
    try {
      if (!('caches' in window)) return;

      const cache = await caches.open('pending-requests');
      const requests = await cache.keys();

      const hasPending = requests.some(
        (req) =>
          req.url.includes('/api/electoral/witnesses/check-in') ||
          req.url.includes('/api/electoral/results')
      );

      setHasPendingSync(hasPending);
    } catch (error) {
      console.error('Error checking pending sync:', error);
    }
  };

  const registerSync = useCallback(
    async (tag: 'sync-check-in' | 'sync-results') => {
      if (!isSupported) {
        console.warn('Background sync not supported');
        return false;
      }

      try {
        const registration = await navigator.serviceWorker.ready;
        // @ts-ignore - sync API not in standard TS types
        await registration.sync.register(tag);
        setHasPendingSync(true);
        toast.info('Acción guardada para sincronizar cuando haya conexión');
        return true;
      } catch (error) {
        console.error('Failed to register sync:', error);
        toast.error('Error al guardar para sincronización');
        return false;
      }
    },
    [isSupported]
  );

  const requestPeriodicSync = useCallback(async () => {
    if (!('periodicSync' in navigator.serviceWorker)) {
      console.warn('Periodic sync not supported');
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;

      // @ts-ignore - periodicSync is not in TS types yet
      await registration.periodicSync.register('sync-pending-data', {
        minInterval: 60 * 60 * 1000, // 1 hour
      });

      console.log('Periodic sync registered');
      return true;
    } catch (error) {
      console.error('Failed to register periodic sync:', error);
      return false;
    }
  }, []);

  const clearPendingSync = useCallback(async () => {
    try {
      if (!('caches' in window)) return;

      const cache = await caches.open('pending-requests');
      await cache.delete('/api/electoral/witnesses/check-in');
      await cache.delete('/api/electoral/results');

      setHasPendingSync(false);
      toast.success('Cola de sincronización limpiada');
    } catch (error) {
      console.error('Error clearing sync queue:', error);
      toast.error('Error al limpiar cola de sincronización');
    }
  }, []);

  return {
    isSupported,
    hasPendingSync,
    registerSync,
    requestPeriodicSync,
    clearPendingSync,
    checkPendingSync,
  };
}

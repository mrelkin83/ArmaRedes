'use client';

import { useEffect, useState } from 'react';
import { useBackgroundSync } from '@/hooks/useBackgroundSync';
import { Cloud, CloudOff, Loader2, RefreshCw } from 'lucide-react';

export function SyncIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  const { hasPendingSync, checkPendingSync } = useBackgroundSync();

  useEffect(() => {
    // Initial check
    setIsOnline(navigator.onLine);

    // Listen for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Refresh pending sync status when coming back online
    window.addEventListener('online', checkPendingSync);
    window.addEventListener('background-sync-complete', checkPendingSync);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', checkPendingSync);
      window.removeEventListener('background-sync-complete', checkPendingSync);
    };
  }, [checkPendingSync]);

  // Don't show if online and no pending sync
  if (isOnline && !hasPendingSync) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium shadow-lg transition-all ${
        isOnline
          ? 'bg-blue-500 text-white'
          : 'bg-yellow-500 text-yellow-900'
      }`}
    >
      {!isOnline ? (
        <>
          <CloudOff className="h-4 w-4" />
          <span>Sin conexión</span>
        </>
      ) : hasPendingSync ? (
        <>
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Sincronizando datos...</span>
        </>
      ) : null}
    </div>
  );
}

export function SyncStatusBadge() {
  const [isOnline, setIsOnline] = useState(true);
  const { hasPendingSync } = useBackgroundSync();

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOnline) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-800">
        <CloudOff className="h-3 w-3" />
        <span>Offline</span>
      </div>
    );
  }

  if (hasPendingSync) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Sincronizando</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
      <Cloud className="h-3 w-3" />
      <span>Online</span>
    </div>
  );
}

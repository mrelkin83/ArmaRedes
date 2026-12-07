'use client';

import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import { Notification } from '@/types/notification';
import { acquireNotificationsSocket, releaseNotificationsSocket } from '@/lib/socket';

interface UseNotificationsOptions {
  campaignId: string;
  onNewNotification?: (notification: Notification) => void;
  onUnreadCountUpdate?: (count: number) => void;
  onNotificationRead?: (notificationId: string) => void;
  onAllNotificationsRead?: () => void;
  onNotificationDeleted?: (notificationId: string) => void;
}

export function useNotifications(options: UseNotificationsOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const { user, accessToken } = useAuthStore();

  // Los callbacks se guardan en un ref para no reconectar en cada render
  const handlersRef = useRef(options);
  handlersRef.current = options;

  useEffect(() => {
    if (!user || !accessToken) return;

    const socket = acquireNotificationsSocket();
    if (!socket) return;
    socketRef.current = socket;

    setIsConnected(socket.connected);

    const onConnect = () => {
      setIsConnected(true);
      setConnectionError(null);
    };
    const onDisconnect = () => setIsConnected(false);
    const onConnectError = (error: Error) => {
      setConnectionError(error.message);
      setIsConnected(false);
    };
    const onNew = (n: Notification) => handlersRef.current.onNewNotification?.(n);
    const onUnread = (d: { count: number }) => handlersRef.current.onUnreadCountUpdate?.(d.count);
    const onRead = (d: { notificationId: string }) =>
      handlersRef.current.onNotificationRead?.(d.notificationId);
    const onAllRead = () => handlersRef.current.onAllNotificationsRead?.();
    const onDeleted = (d: { notificationId: string }) =>
      handlersRef.current.onNotificationDeleted?.(d.notificationId);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('new-notification', onNew);
    socket.on('unread-count-update', onUnread);
    socket.on('notification-read', onRead);
    socket.on('all-notifications-read', onAllRead);
    socket.on('notification-deleted', onDeleted);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('new-notification', onNew);
      socket.off('unread-count-update', onUnread);
      socket.off('notification-read', onRead);
      socket.off('all-notifications-read', onAllRead);
      socket.off('notification-deleted', onDeleted);
      socketRef.current = null;
      releaseNotificationsSocket();
    };
  }, [user, accessToken]);

  return {
    isConnected,
    connectionError,
    socket: socketRef.current,
  };
}

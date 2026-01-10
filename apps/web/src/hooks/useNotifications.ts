'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import { Notification } from '@/types/notification';

interface UseNotificationsOptions {
  campaignId: string;
  onNewNotification?: (notification: Notification) => void;
  onUnreadCountUpdate?: (count: number) => void;
  onNotificationRead?: (notificationId: string) => void;
  onAllNotificationsRead?: () => void;
  onNotificationDeleted?: (notificationId: string) => void;
}

export function useNotifications(options: UseNotificationsOptions) {
  const { campaignId, onNewNotification, onUnreadCountUpdate, onNotificationRead, onAllNotificationsRead, onNotificationDeleted } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const { user } = useAuthStore();

  // Get token from auth store
  const getToken = useCallback(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  }, []);

  // Connect to WebSocket
  useEffect(() => {
    // Only connect if we have a user and token
    const token = getToken();
    if (!user || !token) {
      return;
    }

    // Create socket connection
    const socket = io('http://localhost:3000/notifications', {
      auth: {
        token,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    // Connection event handlers
    socket.on('connect', () => {
      console.log('[WebSocket] Connected to notifications');
      setIsConnected(true);
      setConnectionError(null);
    });

    socket.on('connected', (data) => {
      console.log('[WebSocket] Connection confirmed:', data);
    });

    socket.on('disconnect', (reason) => {
      console.log('[WebSocket] Disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('[WebSocket] Connection error:', error);
      setConnectionError(error.message);
      setIsConnected(false);
    });

    // Notification event handlers
    socket.on('new-notification', (notification: Notification) => {
      console.log('[WebSocket] New notification:', notification);
      if (onNewNotification) {
        onNewNotification(notification);
      }
    });

    socket.on('unread-count-update', (data: { count: number }) => {
      console.log('[WebSocket] Unread count update:', data.count);
      if (onUnreadCountUpdate) {
        onUnreadCountUpdate(data.count);
      }
    });

    socket.on('notification-read', (data: { notificationId: string }) => {
      console.log('[WebSocket] Notification read:', data.notificationId);
      if (onNotificationRead) {
        onNotificationRead(data.notificationId);
      }
    });

    socket.on('all-notifications-read', () => {
      console.log('[WebSocket] All notifications read');
      if (onAllNotificationsRead) {
        onAllNotificationsRead();
      }
    });

    socket.on('notification-deleted', (data: { notificationId: string }) => {
      console.log('[WebSocket] Notification deleted:', data.notificationId);
      if (onNotificationDeleted) {
        onNotificationDeleted(data.notificationId);
      }
    });

    // Cleanup on unmount
    return () => {
      console.log('[WebSocket] Disconnecting...');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, campaignId, getToken, onNewNotification, onUnreadCountUpdate, onNotificationRead, onAllNotificationsRead, onNotificationDeleted]);

  return {
    isConnected,
    connectionError,
    socket: socketRef.current,
  };
}

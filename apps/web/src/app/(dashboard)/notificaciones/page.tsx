'use client';

import { useState, useEffect, useCallback } from 'react';
import { notificationsApi } from '@/lib/api-notifications';
import { Notification, NotificationType } from '@/types/notification';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Bell, Filter, Trash2, Settings } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useNotifications } from '@/hooks/useNotifications';
import { toast } from 'sonner';

export default function NotificationsPage() {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const LIMIT = 20;

  // Handle real-time notification events
  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    toast.info(notification.title, {
      description: notification.message,
    });
  }, []);

  const handleNotificationRead = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
  }, []);

  const handleAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  }, []);

  const handleNotificationDeleted = useCallback((notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  }, []);

  // Connect to WebSocket for real-time updates
  const { isConnected } = useNotifications({
    campaignId: user?.campaignId || '',
    onNewNotification: handleNewNotification,
    onNotificationRead: handleNotificationRead,
    onAllNotificationsRead: handleAllNotificationsRead,
    onNotificationDeleted: handleNotificationDeleted,
  });

  useEffect(() => {
    if (user?.campaignId) {
      loadNotifications();
    }
  }, [filter, typeFilter, page, user?.campaignId]);

  const loadNotifications = async () => {
    if (!user?.campaignId) return;

    setLoading(true);
    try {
      const params: any = {
        limit: LIMIT,
        offset: page * LIMIT,
      };

      if (filter === 'unread') {
        params.isRead = false;
      } else if (filter === 'read') {
        params.isRead = true;
      }

      if (typeFilter !== 'all') {
        params.type = typeFilter;
      }

      const response = await notificationsApi.getAll(user.campaignId, params);

      if (page === 0) {
        setNotifications(response);
      } else {
        setNotifications(prev => [...prev, ...response]);
      }

      setHasMore(response.length === LIMIT);
    } catch (error) {
      console.error('Error loading notifications:', error);
      toast.error('Error al cargar notificaciones');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    if (!user?.campaignId) return;

    try {
      await notificationsApi.markAsRead(user.campaignId, notificationId);
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      toast.success('Notificación marcada como leída');
    } catch (error) {
      console.error('Error marking as read:', error);
      toast.error('Error al marcar como leída');
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user?.campaignId) return;

    try {
      await notificationsApi.markAllAsRead(user.campaignId);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('Todas las notificaciones marcadas como leídas');
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Error al marcar todas como leídas');
    }
  };

  const handleDelete = async (notificationId: string) => {
    if (!user?.campaignId) return;

    try {
      await notificationsApi.delete(user.campaignId, notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      toast.success('Notificación eliminada');
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Error al eliminar notificación');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ACTIVITY_APPROVED':
        return '✅';
      case 'ACTIVITY_REJECTED':
        return '❌';
      case 'POINTS_EARNED':
        return '⭐';
      case 'BADGE_EARNED':
        return '🏆';
      case 'RANK_UP':
        return '📈';
      case 'EVENT_REMINDER':
      case 'EVENT_CREATED':
      case 'EVENT_UPDATED':
        return '📅';
      case 'REWARD_AVAILABLE':
      case 'REWARD_CLAIMED':
        return '🎁';
      case 'SYSTEM_ANNOUNCEMENT':
        return '📢';
      default:
        return '🔔';
    }
  };

  const getNotificationTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      ACTIVITY_APPROVED: 'Actividad aprobada',
      ACTIVITY_REJECTED: 'Actividad rechazada',
      POINTS_EARNED: 'Puntos ganados',
      BADGE_EARNED: 'Insignia obtenida',
      RANK_UP: 'Subida de rango',
      EVENT_REMINDER: 'Recordatorio de evento',
      EVENT_CREATED: 'Evento creado',
      EVENT_UPDATED: 'Evento actualizado',
      REWARD_AVAILABLE: 'Recompensa disponible',
      REWARD_CLAIMED: 'Recompensa reclamada',
      SYSTEM_ANNOUNCEMENT: 'Anuncio del sistema',
      CUSTOM: 'Personalizado',
    };
    return labels[type] || type;
  };

  const resetFilters = () => {
    setFilter('all');
    setTypeFilter('all');
    setPage(0);
  };

  if (!user) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Bell className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Notificaciones
          </h1>
          {isConnected && (
            <span className="flex items-center space-x-1 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
              <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></span>
              <span>En vivo</span>
            </span>
          )}
        </div>
        <Link
          href="/configuracion/notificaciones"
          className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
        >
          <Settings className="h-5 w-5" />
          <span>Preferencias</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-2">
            <Filter className="h-5 w-5 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Filtros:
            </span>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => { setFilter('all'); setPage(0); }}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => { setFilter('unread'); setPage(0); }}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                filter === 'unread'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              No leídas
            </button>
            <button
              onClick={() => { setFilter('read'); setPage(0); }}
              className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                filter === 'read'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Leídas
            </button>
          </div>

          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
            className="px-3 py-1 rounded-lg text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
          >
            <option value="all">Todos los tipos</option>
            {Object.values(NotificationType).map((type) => (
              <option key={type} value={type}>
                {getNotificationTypeLabel(type)}
              </option>
            ))}
          </select>

          {(filter !== 'all' || typeFilter !== 'all') && (
            <button
              onClick={resetFilters}
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Limpiar filtros
            </button>
          )}

          {filter === 'all' && notifications.some(n => !n.isRead) && (
            <button
              onClick={handleMarkAllAsRead}
              className="ml-auto text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Marcar todas como leídas
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {loading && page === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Cargando notificaciones...
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <Bell className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              No tienes notificaciones
            </p>
          </div>
        ) : (
          <>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow ${
                  !notification.isRead ? 'border-l-4 border-blue-600' : ''
                }`}
              >
                <div className="flex items-start space-x-4">
                  <span className="text-3xl flex-shrink-0">
                    {getNotificationIcon(notification.type)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {notification.message}
                        </p>
                        <div className="flex items-center space-x-4 mt-2">
                          <span className="text-xs text-gray-500 dark:text-gray-500">
                            {formatDistanceToNow(new Date(notification.createdAt), {
                              addSuffix: true,
                              locale: es,
                            })}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-500">
                            {getNotificationTypeLabel(notification.type)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        {!notification.isRead && (
                          <button
                            onClick={() => handleMarkAsRead(notification.id)}
                            className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
                          >
                            Marcar leída
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(notification.id)}
                          className="p-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {notification.actionUrl && (
                      <Link
                        href={notification.actionUrl}
                        className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 mt-2 inline-block"
                      >
                        Ver más →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Load More */}
            {hasMore && (
              <div className="text-center pt-4">
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Cargando...' : 'Cargar más'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

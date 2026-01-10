'use client';

import { useState, useEffect } from 'react';
import { notificationsApi } from '@/lib/api-notifications';
import { NotificationPreferences } from '@/types/notification';
import { Settings, Save, Bell, Mail, MessageCircle, Smartphone } from 'lucide-react';

const CAMPAIGN_ID = 'camp_2024_default';

export default function NotificationPreferencesPage() {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    setLoading(true);
    try {
      const response = await notificationsApi.getPreferences(CAMPAIGN_ID);
      setPreferences(response);
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!preferences) return;

    setSaving(true);
    setSuccess(false);
    try {
      await notificationsApi.updatePreferences(CAMPAIGN_ID, {
        emailEnabled: preferences.emailEnabled,
        whatsappEnabled: preferences.whatsappEnabled,
        smsEnabled: preferences.smsEnabled,
        pushEnabled: preferences.pushEnabled,
        activityNotifications: preferences.activityNotifications,
        gamificationNotifications: preferences.gamificationNotifications,
        eventNotifications: preferences.eventNotifications,
        rewardNotifications: preferences.rewardNotifications,
        systemNotifications: preferences.systemNotifications,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving preferences:', error);
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = (key: keyof NotificationPreferences, value: boolean) => {
    if (!preferences) return;
    setPreferences({ ...preferences, [key]: value });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <Settings className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Preferencias de Notificaciones
          </h1>
        </div>
        <div className="text-center py-12 text-gray-500">
          Cargando preferencias...
        </div>
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <Settings className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Preferencias de Notificaciones
          </h1>
        </div>
        <div className="text-center py-12 text-red-500">
          Error al cargar las preferencias
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Settings className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Preferencias de Notificaciones
          </h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="h-5 w-5" />
          <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
        </button>
      </div>

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200 px-4 py-3 rounded-lg">
          Preferencias guardadas correctamente
        </div>
      )}

      {/* Channels Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Canales de Notificación
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Selecciona los canales por los que deseas recibir notificaciones
        </p>

        <div className="space-y-4">
          {/* In-App (always enabled) */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Bell className="h-6 w-6 text-blue-600" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  Notificaciones en la aplicación
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Siempre habilitado
                </p>
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={true}
                disabled
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-not-allowed opacity-50"
              />
            </div>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Mail className="h-6 w-6 text-green-600" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  Correo electrónico
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Recibe notificaciones por email
                </p>
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.emailEnabled}
                onChange={(e) => updatePreference('emailEnabled', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* WhatsApp */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-3">
              <MessageCircle className="h-6 w-6 text-green-500" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  WhatsApp
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Recibe notificaciones por WhatsApp
                </p>
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.whatsappEnabled}
                onChange={(e) => updatePreference('whatsappEnabled', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* SMS */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Smartphone className="h-6 w-6 text-purple-600" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  SMS
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Recibe notificaciones por mensaje de texto
                </p>
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.smsEnabled}
                onChange={(e) => updatePreference('smsEnabled', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Push */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Bell className="h-6 w-6 text-orange-600" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  Notificaciones Push
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Recibe notificaciones push en tu dispositivo
                </p>
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.pushEnabled}
                onChange={(e) => updatePreference('pushEnabled', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Categories Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Categorías de Notificación
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Selecciona qué tipos de notificaciones deseas recibir
        </p>

        <div className="space-y-4">
          {/* Activities */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Actividades
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Aprobaciones, rechazos y actualizaciones de actividades
              </p>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.activityNotifications}
                onChange={(e) => updatePreference('activityNotifications', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Gamification */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Gamificación
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Puntos ganados, insignias obtenidas y cambios de rango
              </p>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.gamificationNotifications}
                onChange={(e) => updatePreference('gamificationNotifications', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Events */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Eventos
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Recordatorios, nuevos eventos y actualizaciones
              </p>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.eventNotifications}
                onChange={(e) => updatePreference('eventNotifications', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Rewards */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Recompensas
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Recompensas disponibles y reclamadas
              </p>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.rewardNotifications}
                onChange={(e) => updatePreference('rewardNotifications', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>

          {/* System */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Sistema
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Anuncios importantes y actualizaciones del sistema
              </p>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.systemNotifications}
                onChange={(e) => updatePreference('systemNotifications', e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Save Button (Bottom) */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="h-5 w-5" />
          <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
        </button>
      </div>
    </div>
  );
}

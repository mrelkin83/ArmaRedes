'use client';

import { useState } from 'react';

export default function MensajeriaPage() {
  const [selectedChannel, setSelectedChannel] = useState<'all' | 'email' | 'sms' | 'whatsapp' | 'push'>('all');
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'all'>('week');

  // Estadísticas mock (en producción vendrían del backend)
  const stats = {
    email: {
      sent: 1247,
      delivered: 1189,
      opened: 743,
      clicked: 321,
      failed: 58
    },
    sms: {
      sent: 856,
      delivered: 841,
      failed: 15
    },
    whatsapp: {
      sent: 2134,
      delivered: 2098,
      read: 1876,
      failed: 36
    },
    push: {
      sent: 3421,
      delivered: 3201,
      opened: 2145,
      failed: 220
    }
  };

  const channels = [
    { id: 'all', name: 'Todos los Canales', icon: '📊', color: 'gray' },
    { id: 'email', name: 'Email', icon: '📧', color: 'blue' },
    { id: 'sms', name: 'SMS', icon: '📱', color: 'green' },
    { id: 'whatsapp', name: 'WhatsApp', icon: '💬', color: 'emerald' },
    { id: 'push', name: 'Push', icon: '🔔', color: 'purple' },
  ];

  const getChannelStats = () => {
    if (selectedChannel === 'all') {
      const total = stats.email.sent + stats.sms.sent + stats.whatsapp.sent + stats.push.sent;
      const delivered = stats.email.delivered + stats.sms.delivered + stats.whatsapp.delivered + stats.push.delivered;
      const failed = stats.email.failed + stats.sms.failed + stats.whatsapp.failed + stats.push.failed;
      return { sent: total, delivered, failed };
    }
    return stats[selectedChannel as keyof typeof stats];
  };

  const currentStats = getChannelStats();

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Centro de Mensajería</h1>
        <p className="mt-2 text-gray-600">Gestión de comunicaciones multi-canal</p>
      </div>

      {/* Filtros de Canal */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {channels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => setSelectedChannel(channel.id as any)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                selectedChannel === channel.id
                  ? `bg-${channel.color}-600 text-white shadow-md`
                  : `bg-white text-gray-700 hover:bg-${channel.color}-50 border border-gray-300`
              }`}
            >
              <span className="mr-2">{channel.icon}</span>
              {channel.name}
            </button>
          ))}
        </div>
      </div>

      {/* Estadísticas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Enviados</p>
            <span className="text-2xl">📤</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{currentStats.sent?.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1">Esta semana</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Entregados</p>
            <span className="text-2xl">✅</span>
          </div>
          <p className="text-3xl font-bold text-green-600">{currentStats.delivered?.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1">
            {((currentStats.delivered! / currentStats.sent!) * 100).toFixed(1)}% tasa de entrega
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Fallidos</p>
            <span className="text-2xl">❌</span>
          </div>
          <p className="text-3xl font-bold text-red-600">{currentStats.failed?.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1">
            {((currentStats.failed! / currentStats.sent!) * 100).toFixed(1)}% tasa de fallo
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Tasa de Éxito</p>
            <span className="text-2xl">📊</span>
          </div>
          <p className="text-3xl font-bold text-blue-600">
            {((currentStats.delivered! / currentStats.sent!) * 100).toFixed(1)}%
          </p>
          <p className="text-xs text-gray-500 mt-1">Rendimiento general</p>
        </div>
      </div>

      {/* Estadísticas Detalladas por Canal */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Estadísticas por Canal</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Canal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enviados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entregados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tasa de Éxito
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fallidos
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <span className="mr-2">📧</span>
                    <span className="font-medium">Email</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{stats.email.sent.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-green-600">{stats.email.delivered.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${(stats.email.delivered / stats.email.sent) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm">{((stats.email.delivered / stats.email.sent) * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-red-600">{stats.email.failed}</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <span className="mr-2">📱</span>
                    <span className="font-medium">SMS</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{stats.sms.sent.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-green-600">{stats.sms.delivered.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${(stats.sms.delivered / stats.sms.sent) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm">{((stats.sms.delivered / stats.sms.sent) * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-red-600">{stats.sms.failed}</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <span className="mr-2">💬</span>
                    <span className="font-medium">WhatsApp</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{stats.whatsapp.sent.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-green-600">{stats.whatsapp.delivered.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${(stats.whatsapp.delivered / stats.whatsapp.sent) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm">{((stats.whatsapp.delivered / stats.whatsapp.sent) * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-red-600">{stats.whatsapp.failed}</td>
              </tr>
              <tr>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <span className="mr-2">🔔</span>
                    <span className="font-medium">Push</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{stats.push.sent.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-green-600">{stats.push.delivered.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${(stats.push.delivered / stats.push.sent) * 100}%` }}
                      ></div>
                    </div>
                    <span className="text-sm">{((stats.push.delivered / stats.push.sent) * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-red-600">{stats.push.failed}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Configuración de Proveedores */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Estado de Proveedores</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <span className="text-2xl mr-3">📧</span>
                <div>
                  <h3 className="font-medium">SendGrid</h3>
                  <p className="text-sm text-gray-500">Proveedor de Email</p>
                </div>
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Activo</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">Plan: Essentials | 50K emails/mes</p>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <span className="text-2xl mr-3">📱</span>
                <div>
                  <h3 className="font-medium">Twilio</h3>
                  <p className="text-sm text-gray-500">Proveedor de SMS</p>
                </div>
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Activo</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">Créditos: $150.00 USD</p>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <span className="text-2xl mr-3">💬</span>
                <div>
                  <h3 className="font-medium">WhatsApp Business</h3>
                  <p className="text-sm text-gray-500">Meta Platform</p>
                </div>
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Activo</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">Templates: 5 aprobados</p>
          </div>

          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <span className="text-2xl mr-3">🔔</span>
                <div>
                  <h3 className="font-medium">Firebase Cloud Messaging</h3>
                  <p className="text-sm text-gray-500">Google Firebase</p>
                </div>
              </div>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Activo</span>
            </div>
            <p className="text-xs text-gray-600 mt-2">Gratis | Sin límites</p>
          </div>
        </div>
      </div>

      {/* Información */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-3">💡 Información</h3>
        <ul className="text-sm text-blue-800 space-y-2">
          <li>• Los mensajes se envían automáticamente según las preferencias del usuario</li>
          <li>• Puedes configurar recordatorios automáticos para eventos</li>
          <li>• Las notificaciones de actividades aprobadas se envían por todos los canales habilitados</li>
          <li>• Los cron jobs procesan recordatorios cada 5 minutos</li>
        </ul>
      </div>
    </div>
  );
}

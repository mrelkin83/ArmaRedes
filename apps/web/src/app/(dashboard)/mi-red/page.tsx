'use client';

import { useState } from 'react';
import { PowerTree, GenealogyStats } from '@/components/genealogy';
import { WhatsAppInviteButton } from '@/components/invitations';
import { MyInvitationsTable } from '@/components/invitations';

/**
 * 🔴 CONTRATO TÉCNICO: Página Mi Red
 * MÓDULO CENTRAL - Árbol de Poder + Invitaciones + Estadísticas
 */

export default function MiRedPage() {
  const [activeTab, setActiveTab] = useState('arbol');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mi Red Genealógica</h1>
          <p className="mt-2 text-gray-600">
            Visualiza y gestiona tu estructura genealógica inmutable
          </p>
        </div>
        <WhatsAppInviteButton variant="primary" size="lg" />
      </div>

      {/* Tabs */}
      <div className="rounded-lg bg-white shadow">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('arbol')}
              className={`${
                activeTab === 'arbol'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
              } whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium`}
            >
              Árbol de Poder
            </button>
            <button
              onClick={() => setActiveTab('estadisticas')}
              className={`${
                activeTab === 'estadisticas'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
              } whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium`}
            >
              Estadísticas
            </button>
            <button
              onClick={() => setActiveTab('invitaciones')}
              className={`${
                activeTab === 'invitaciones'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
              } whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium`}
            >
              Mis Invitaciones
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Árbol de Poder */}
          {activeTab === 'arbol' && (
            <div>
              <PowerTree maxDepth={5} width={1200} height={800} />
            </div>
          )}

          {/* Estadísticas */}
          {activeTab === 'estadisticas' && (
            <div>
              <GenealogyStats />
            </div>
          )}

          {/* Invitaciones */}
          {activeTab === 'invitaciones' && (
            <div className="space-y-6">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <h3 className="font-semibold text-blue-900">
                  Invita a nuevos miembros a tu red
                </h3>
                <p className="mt-1 text-sm text-blue-700">
                  Cada persona que se registre con tu enlace quedará permanentemente conectada a ti
                  en el árbol genealógico. Usa el botón de arriba para crear una nueva invitación
                  por WhatsApp.
                </p>
              </div>

              <MyInvitationsTable />
            </div>
          )}
        </div>
      </div>

      {/* Contract Notice */}
      <div className="rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white shadow-lg">
        <div className="flex items-start gap-4">
          <div className="text-4xl">🔴</div>
          <div>
            <h3 className="text-lg font-bold">Contrato Técnico: Genealogía Inmutable</h3>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Esta estructura genealógica es{' '}
              <strong className="text-white">permanente e inmutable</strong>. Cada conexión
              padre-hijo no puede modificarse una vez establecida. Este árbol es la columna
              vertebral de tu red y determina todas las relaciones jerárquicas, distribución de
              puntos, y comunicación dentro del sistema.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              <strong className="text-white">WhatsApp es el canal principal</strong> de
              crecimiento. Cada invitación que envíes quedará registrada genealógicamente, creando
              un vínculo inquebrantable entre tú y quien acepte tu invitación.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

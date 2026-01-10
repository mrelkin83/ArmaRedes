'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  useMyWitnessAssignment,
  useCurrentCheckIn,
  useCheckIn,
  useCheckOut,
  useConfirmWitnessAssignment,
} from '@/hooks/useElectoral';
import {
  WitnessStatus,
  WITNESS_STATUS_LABELS,
  WITNESS_TYPE_LABELS,
  GeoLocation,
} from '@/types/electoral';

export default function WitnessCheckInPage() {
  const router = useRouter();

  // Fetch witness assignment and current check-in status
  const { data: assignment, isLoading: loadingAssignment } = useMyWitnessAssignment();
  const { data: currentCheckIn, isLoading: loadingCheckIn } = useCurrentCheckIn(
    assignment?.id || ''
  );

  // Mutations
  const confirmMutation = useConfirmWitnessAssignment();
  const checkInMutation = useCheckIn();
  const checkOutMutation = useCheckOut();

  // Local state
  const [geoLocation, setGeoLocation] = useState<GeoLocation | null>(null);
  const [geoError, setGeoError] = useState<string>('');
  const [checkInNotes, setCheckInNotes] = useState('');
  const [checkOutNotes, setCheckOutNotes] = useState('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  // Get geolocation on mount
  useEffect(() => {
    if ('geolocation' in navigator) {
      setIsGettingLocation(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGeoLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          });
          setIsGettingLocation(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setGeoError('No se pudo obtener la ubicación. Verifica los permisos.');
          setIsGettingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    } else {
      setGeoError('Tu navegador no soporta geolocalización.');
    }
  }, []);

  const handleConfirmAssignment = () => {
    if (!assignment) return;
    confirmMutation.mutate(assignment.id);
  };

  const handleCheckIn = () => {
    if (!assignment || !assignment.electoralPostId) {
      alert('No tienes un puesto asignado. Contacta al coordinador.');
      return;
    }

    checkInMutation.mutate({
      witnessId: assignment.id,
      dto: {
        electoralPostId: assignment.electoralPostId,
        latitude: geoLocation?.latitude,
        longitude: geoLocation?.longitude,
        notes: checkInNotes.trim() || undefined,
      },
    });
  };

  const handleCheckOut = () => {
    if (!assignment) return;

    checkOutMutation.mutate({
      witnessId: assignment.id,
      dto: {
        latitude: geoLocation?.latitude,
        longitude: geoLocation?.longitude,
        checkOutNotes: checkOutNotes.trim() || undefined,
      },
    });
  };

  const refreshLocation = () => {
    if ('geolocation' in navigator) {
      setIsGettingLocation(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGeoLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          });
          setIsGettingLocation(false);
          setGeoError('');
        },
        (error) => {
          console.error('Geolocation error:', error);
          setGeoError('No se pudo obtener la ubicación.');
          setIsGettingLocation(false);
        }
      );
    }
  };

  // Loading state
  if (loadingAssignment || loadingCheckIn) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando tu asignación...</div>
      </div>
    );
  }

  // No assignment
  if (!assignment) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Sin Asignación</h1>
          <p className="text-gray-600 mb-6">
            No tienes una asignación como testigo electoral. Contacta al coordinador de tu campaña
            para recibir tu asignación.
          </p>
          <Link
            href="/electoral"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-block"
          >
            Volver a Electoral
          </Link>
        </div>
      </div>
    );
  }

  const isCheckedIn = !!currentCheckIn && !currentCheckIn.checkOutAt;
  const canCheckIn = assignment.status === WitnessStatus.CONFIRMADO && !isCheckedIn;
  const canCheckOut = isCheckedIn;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link href="/electoral" className="text-blue-600 hover:underline mb-2 inline-block">
          ← Volver a Electoral
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Testigo Electoral</h1>
        <p className="text-gray-600 mt-2">Registra tu entrada y salida del puesto de votación</p>
      </div>

      {/* Assignment Info */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Tu Asignación</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-500">Tipo de testigo</div>
            <div className="font-medium">{WITNESS_TYPE_LABELS[assignment.type]}</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Estado</div>
            <div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                  assignment.status === WitnessStatus.CONFIRMADO
                    ? 'bg-green-100 text-green-800'
                    : assignment.status === WitnessStatus.PENDIENTE
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {WITNESS_STATUS_LABELS[assignment.status]}
              </span>
            </div>
          </div>

          {assignment.votingCenter && (
            <>
              <div>
                <div className="text-sm text-gray-500">Centro de votación</div>
                <div className="font-medium">{assignment.votingCenter.name}</div>
              </div>

              <div>
                <div className="text-sm text-gray-500">Código</div>
                <div className="font-medium">{assignment.votingCenter.code}</div>
              </div>

              <div className="md:col-span-2">
                <div className="text-sm text-gray-500">Dirección</div>
                <div className="font-medium">{assignment.votingCenter.address}</div>
              </div>
            </>
          )}

          {assignment.electoralPost && (
            <div>
              <div className="text-sm text-gray-500">Puesto asignado</div>
              <div className="font-medium">Mesa #{assignment.electoralPost.postNumber}</div>
            </div>
          )}

          {assignment.emergencyContact && (
            <>
              <div>
                <div className="text-sm text-gray-500">Contacto de emergencia</div>
                <div className="font-medium">{assignment.emergencyContact}</div>
              </div>

              {assignment.emergencyPhone && (
                <div>
                  <div className="text-sm text-gray-500">Teléfono de emergencia</div>
                  <div className="font-medium">{assignment.emergencyPhone}</div>
                </div>
              )}
            </>
          )}
        </div>

        {assignment.notes && (
          <div className="mt-4">
            <div className="text-sm text-gray-500">Notas</div>
            <div className="text-gray-700">{assignment.notes}</div>
          </div>
        )}

        {/* Confirm Assignment Button */}
        {assignment.status === WitnessStatus.PENDIENTE && (
          <div className="mt-6">
            <button
              onClick={handleConfirmAssignment}
              disabled={confirmMutation.isPending}
              className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
            >
              {confirmMutation.isPending ? 'Confirmando...' : 'Confirmar Asignación'}
            </button>
            <p className="text-sm text-gray-500 mt-2 text-center">
              Debes confirmar tu asignación antes de poder hacer check-in
            </p>
          </div>
        )}
      </div>

      {/* Current Check-In Status */}
      {currentCheckIn && (
        <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg mb-6">
          <h2 className="text-xl font-bold text-blue-900 mb-4">
            {currentCheckIn.checkOutAt ? 'Último Check-In' : 'Check-In Activo'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-blue-700">Entrada</div>
              <div className="font-medium text-blue-900">
                {format(new Date(currentCheckIn.checkInAt), "dd MMM yyyy 'a las' HH:mm", {
                  locale: es,
                })}
              </div>
            </div>

            {currentCheckIn.checkOutAt && (
              <div>
                <div className="text-sm text-blue-700">Salida</div>
                <div className="font-medium text-blue-900">
                  {format(new Date(currentCheckIn.checkOutAt), "dd MMM yyyy 'a las' HH:mm", {
                    locale: es,
                  })}
                </div>
              </div>
            )}

            {currentCheckIn.notes && (
              <div className="md:col-span-2">
                <div className="text-sm text-blue-700">Notas de entrada</div>
                <div className="text-blue-900">{currentCheckIn.notes}</div>
              </div>
            )}

            {currentCheckIn.checkOutNotes && (
              <div className="md:col-span-2">
                <div className="text-sm text-blue-700">Notas de salida</div>
                <div className="text-blue-900">{currentCheckIn.checkOutNotes}</div>
              </div>
            )}
          </div>

          {!currentCheckIn.checkOutAt && (
            <div className="mt-4 flex items-center gap-2 text-green-700">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="font-medium">Actualmente en el puesto de votación</span>
            </div>
          )}
        </div>
      )}

      {/* Geolocation Status */}
      <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Ubicación GPS</h2>
          <button
            onClick={refreshLocation}
            disabled={isGettingLocation}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            {isGettingLocation ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        {geoError ? (
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
            <div className="text-red-800 font-medium mb-2">Error de Ubicación</div>
            <div className="text-red-700 text-sm">{geoError}</div>
            <button
              onClick={refreshLocation}
              className="mt-3 text-sm text-red-700 hover:text-red-900 font-medium"
            >
              Intentar de nuevo
            </button>
          </div>
        ) : geoLocation ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-green-700">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="font-medium">Ubicación obtenida</span>
            </div>
            <div className="text-sm text-gray-600">
              Lat: {geoLocation.latitude.toFixed(6)}, Lng: {geoLocation.longitude.toFixed(6)}
            </div>
            {geoLocation.accuracy && (
              <div className="text-sm text-gray-500">
                Precisión: {geoLocation.accuracy.toFixed(0)} metros
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-500">Obteniendo ubicación...</div>
        )}
      </div>

      {/* Check-In Form */}
      {canCheckIn && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Registrar Entrada</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notas (opcional)
              </label>
              <textarea
                value={checkInNotes}
                onChange={(e) => setCheckInNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Todo en orden, llegué a tiempo"
              />
            </div>

            <button
              onClick={handleCheckIn}
              disabled={checkInMutation.isPending || !geoLocation}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
            >
              {checkInMutation.isPending ? 'Registrando...' : 'Registrar Check-In'}
            </button>

            {!geoLocation && (
              <p className="text-sm text-amber-600 text-center">
                Esperando ubicación GPS para habilitar check-in
              </p>
            )}
          </div>
        </div>
      )}

      {/* Check-Out Form */}
      {canCheckOut && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Registrar Salida</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notas de salida (opcional)
              </label>
              <textarea
                value={checkOutNotes}
                onChange={(e) => setCheckOutNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Jornada finalizada, sin novedades"
              />
            </div>

            <button
              onClick={handleCheckOut}
              disabled={checkOutMutation.isPending || !geoLocation}
              className="w-full px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
            >
              {checkOutMutation.isPending ? 'Registrando...' : 'Registrar Check-Out'}
            </button>

            {!geoLocation && (
              <p className="text-sm text-amber-600 text-center">
                Esperando ubicación GPS para habilitar check-out
              </p>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Acciones Rápidas</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Link
            href="/electoral/resultados/reportar"
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-center"
          >
            Reportar Resultados
          </Link>

          <Link
            href="/electoral/testigos/check-in/historial"
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-center"
          >
            Ver Historial
          </Link>
        </div>
      </div>
    </div>
  );
}

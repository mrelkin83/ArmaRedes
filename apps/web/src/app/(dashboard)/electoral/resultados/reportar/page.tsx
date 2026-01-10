'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  useMyWitnessAssignment,
  useCreateElectoralResult,
  useUploadE14Photo,
} from '@/hooks/useElectoral';

export default function ReportResultsPage() {
  const router = useRouter();

  // Fetch witness assignment
  const { data: assignment, isLoading: loadingAssignment } = useMyWitnessAssignment();

  // Mutations
  const createResultMutation = useCreateElectoralResult();
  const uploadPhotoMutation = useUploadE14Photo();

  // Form state
  const [totalVotes, setTotalVotes] = useState<number>(0);
  const [blankVotes, setBlankVotes] = useState<number>(0);
  const [nullVotes, setNullVotes] = useState<number>(0);
  const [candidateVotes, setCandidateVotes] = useState<
    Array<{ candidateId: string; candidateName: string; votes: number }>
  >([]);
  const [e14Photos, setE14Photos] = useState<File[]>([]);
  const [uploadedPhotoUrls, setUploadedPhotoUrls] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isUploading, setIsUploading] = useState(false);

  // Initialize candidates (in real app, fetch from backend)
  useEffect(() => {
    // For demo purposes, initialize with some candidates
    // In production, fetch from backend based on campaign
    setCandidateVotes([
      { candidateId: '1', candidateName: 'Candidato A', votes: 0 },
      { candidateId: '2', candidateName: 'Candidato B', votes: 0 },
      { candidateId: '3', candidateName: 'Candidato C', votes: 0 },
    ]);
  }, []);

  // Auto-calculate total votes
  useEffect(() => {
    const candidateSum = candidateVotes.reduce((sum, c) => sum + c.votes, 0);
    const calculatedTotal = candidateSum + blankVotes + nullVotes;
    setTotalVotes(calculatedTotal);
  }, [candidateVotes, blankVotes, nullVotes]);

  const handleCandidateVoteChange = (candidateId: string, votes: number) => {
    setCandidateVotes((prev) =>
      prev.map((c) => (c.candidateId === candidateId ? { ...c, votes } : c))
    );
    if (errors.votes) {
      setErrors((prev) => ({ ...prev, votes: '' }));
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setE14Photos((prev) => [...prev, ...files]);
    if (errors.photos) {
      setErrors((prev) => ({ ...prev, photos: '' }));
    }
  };

  const removePhoto = (index: number) => {
    setE14Photos((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (totalVotes === 0) {
      newErrors.votes = 'Debe registrar al menos un voto';
    }

    const candidateSum = candidateVotes.reduce((sum, c) => sum + c.votes, 0);
    if (candidateSum + blankVotes + nullVotes !== totalVotes) {
      newErrors.votes = 'La suma de votos no coincide con el total';
    }

    if (e14Photos.length === 0 && uploadedPhotoUrls.length === 0) {
      newErrors.photos = 'Debe subir al menos una foto del formulario E-14';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    if (!assignment?.electoralPostId) {
      alert('No tienes un puesto asignado. No puedes reportar resultados.');
      return;
    }

    // Upload photos first
    setIsUploading(true);
    const photoUrls: string[] = [...uploadedPhotoUrls];

    for (const photo of e14Photos) {
      try {
        const result = await uploadPhotoMutation.mutateAsync(photo);
        photoUrls.push(result.url);
      } catch (error) {
        console.error('Error uploading photo:', error);
        setIsUploading(false);
        return;
      }
    }

    setIsUploading(false);

    // Prepare results object
    const results: Record<string, number> = {};
    candidateVotes.forEach((c) => {
      results[c.candidateId] = c.votes;
    });

    // Create electoral result
    createResultMutation.mutate(
      {
        electoralPostId: assignment.electoralPostId,
        totalVotes,
        blankVotes,
        nullVotes,
        results,
        e14Photos: photoUrls,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          router.push('/electoral/resultados');
        },
      }
    );
  };

  // Loading state
  if (loadingAssignment) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Cargando...</div>
      </div>
    );
  }

  // No assignment
  if (!assignment || !assignment.electoralPostId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Sin Asignación</h1>
          <p className="text-gray-600 mb-6">
            No tienes un puesto de votación asignado. No puedes reportar resultados sin una
            asignación válida.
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

  return (
    <div className="p-6 max-w-4xl mx-auto pb-20">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/electoral/testigos/check-in"
          className="text-blue-600 hover:underline mb-2 inline-block"
        >
          ← Volver a Check-In
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Reportar Resultados</h1>
        <p className="text-gray-600 mt-2">Ingresa los resultados del formulario E-14</p>
      </div>

      {/* Assignment Info */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
        <div className="text-sm text-blue-700 mb-1">Reportando para:</div>
        <div className="font-bold text-blue-900">
          {assignment.votingCenter?.name} - Mesa #{assignment.electoralPost?.postNumber}
        </div>
        {assignment.electoralPost && (
          <div className="text-sm text-blue-700 mt-1">
            Total de votantes registrados: {assignment.electoralPost.totalVoters}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Candidate Votes */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Votos por Candidato</h2>

          <div className="space-y-4">
            {candidateVotes.map((candidate) => (
              <div key={candidate.candidateId}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {candidate.candidateName}
                </label>
                <input
                  type="number"
                  min="0"
                  value={candidate.votes || ''}
                  onChange={(e) =>
                    handleCandidateVoteChange(
                      candidate.candidateId,
                      parseInt(e.target.value) || 0
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-lg font-medium"
                  placeholder="0"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Blank and Null Votes */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Votos en Blanco y Nulos</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Votos en Blanco
              </label>
              <input
                type="number"
                min="0"
                value={blankVotes || ''}
                onChange={(e) => setBlankVotes(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-lg font-medium"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Votos Nulos</label>
              <input
                type="number"
                min="0"
                value={nullVotes || ''}
                onChange={(e) => setNullVotes(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-lg font-medium"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Total Votes Summary */}
        <div className="bg-green-50 border border-green-200 p-6 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-green-700">Total de Votos</div>
              <div className="text-3xl font-bold text-green-900">{totalVotes}</div>
            </div>
            {assignment.electoralPost && totalVotes > assignment.electoralPost.totalVoters && (
              <div className="bg-red-100 border border-red-300 px-3 py-2 rounded-lg">
                <div className="text-red-800 text-sm font-medium">⚠️ Excede votantes registrados</div>
              </div>
            )}
          </div>

          {errors.votes && <p className="text-red-500 text-sm mt-2">{errors.votes}</p>}
        </div>

        {/* E-14 Photos */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Fotos del Formulario E-14 <span className="text-red-500">*</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block w-full px-4 py-8 border-2 border-dashed border-gray-300 rounded-lg text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <div className="text-gray-600">
                  <div className="text-4xl mb-2">📷</div>
                  <div className="font-medium">Tomar o seleccionar fotos</div>
                  <div className="text-sm mt-1">
                    Toma fotos claras del formulario E-14. Puedes subir múltiples fotos.
                  </div>
                </div>
              </label>
            </div>

            {/* Photo Preview */}
            {e14Photos.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {e14Photos.map((photo, index) => (
                  <div key={index} className="relative">
                    <img
                      src={URL.createObjectURL(photo)}
                      alt={`E-14 foto ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full text-xs hover:bg-red-600"
                    >
                      ✕
                    </button>
                    <div className="text-xs text-gray-500 mt-1 truncate">{photo.name}</div>
                  </div>
                ))}
              </div>
            )}

            {errors.photos && <p className="text-red-500 text-sm">{errors.photos}</p>}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Notas Adicionales</h2>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            placeholder="Ej: Jornada sin incidentes, proceso ordenado"
          />
          <p className="text-sm text-gray-500 mt-1">
            Opcional: Registra cualquier incidente o situación especial durante la jornada
          </p>
        </div>

        {/* Submit Button */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 -mx-6">
          <div className="max-w-4xl mx-auto flex gap-3 justify-end">
            <Link
              href="/electoral/testigos/check-in"
              className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={
                createResultMutation.isPending || isUploading || uploadPhotoMutation.isPending
              }
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
            >
              {isUploading
                ? 'Subiendo fotos...'
                : createResultMutation.isPending
                ? 'Reportando...'
                : 'Reportar Resultados'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

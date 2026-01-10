'use client';

import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload, Download, FileText, AlertCircle, CheckCircle, X } from 'lucide-react';
import { toast } from 'sonner';

interface BulkImportModalProps {
  campaignId: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ValidationResult {
  isValid: boolean;
  errors: Array<{ row: number; email: string; error: string }>;
  preview: any[];
  totalRows: number;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: Array<{ row: number; email: string; error: string }>;
  users: Array<{
    id: string;
    email: string;
    name: string;
    tempPassword: string;
  }>;
}

export default function BulkImportModal({
  campaignId,
  onClose,
  onSuccess,
}: BulkImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<'upload' | 'validate' | 'confirm' | 'result'>('upload');
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Download template mutation
  const downloadTemplate = () => {
    const link = document.createElement('a');
    link.href = `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${campaignId}/users/import/template`;
    link.download = 'usuarios-plantilla.csv';
    link.click();
  };

  // Validate CSV mutation
  const validateMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${campaignId}/users/import/validate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error validating file');
      }

      return response.json();
    },
    onSuccess: (data: ValidationResult) => {
      setValidationResult(data);
      if (data.isValid) {
        setStep('confirm');
        toast.success('Archivo validado correctamente');
      } else {
        setStep('validate');
        toast.error(`Se encontraron ${data.errors.length} errores en el archivo`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message);
      setStep('upload');
    },
  });

  // Import CSV mutation
  const importMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('No file selected');

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${campaignId}/users/import/csv?skipDuplicates=${skipDuplicates}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error importing users');
      }

      return response.json();
    },
    onSuccess: (data: ImportResult) => {
      setImportResult(data);
      setStep('result');
      toast.success(`${data.success} usuarios importados correctamente`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast.error('El archivo debe ser un CSV');
        return;
      }
      setFile(selectedFile);
      setStep('upload');
      setValidationResult(null);
      setImportResult(null);
    }
  };

  const handleValidate = () => {
    if (!file) {
      toast.error('Por favor selecciona un archivo');
      return;
    }
    validateMutation.mutate(file);
  };

  const handleImport = () => {
    importMutation.mutate();
  };

  const handleDownloadPasswords = () => {
    if (!importResult) return;

    const csvContent = [
      ['Email', 'Nombre', 'Contraseña Temporal'].join(','),
      ...importResult.users.map(u => [u.email, u.name, u.tempPassword].join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'usuarios-contraseñas.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Importación Masiva de Usuarios
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Importa múltiples usuarios desde un archivo CSV
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-gray-100"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Step 1: Upload */}
        {step === 'upload' && (
          <div className="space-y-6">
            {/* Download Template */}
            <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-6">
              <div className="flex items-center gap-4">
                <Download className="h-8 w-8 text-blue-500" />
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">Descarga la Plantilla</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Usa nuestra plantilla CSV para asegurar el formato correcto
                  </p>
                </div>
                <button
                  onClick={downloadTemplate}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  Descargar Plantilla
                </button>
              </div>
            </div>

            {/* Upload File */}
            <div className="rounded-lg border-2 border-dashed border-gray-300 p-8">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 font-medium text-gray-900">
                  Selecciona un archivo CSV
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  o arrastra y suelta aquí
                </p>
                {file && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-sm text-green-600">
                    <FileText className="h-4 w-4" />
                    <span>{file.name}</span>
                  </div>
                )}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 rounded-lg bg-primary-600 px-6 py-2 text-white hover:bg-primary-700"
                >
                  Seleccionar Archivo
                </button>
              </div>
            </div>

            {/* Instructions */}
            <div className="rounded-lg bg-blue-50 p-4">
              <h4 className="font-medium text-blue-900">Formato del archivo CSV:</h4>
              <ul className="mt-2 space-y-1 text-sm text-blue-800">
                <li>• <strong>nombre</strong>: Nombre del usuario (requerido)</li>
                <li>• <strong>apellido</strong>: Apellido del usuario (requerido)</li>
                <li>• <strong>email</strong>: Email único (requerido)</li>
                <li>• <strong>telefono</strong>: Número de teléfono (opcional)</li>
                <li>• <strong>documento</strong>: Número de documento único (requerido)</li>
                <li>• <strong>rol</strong>: LIDER, COORDINADOR, ACTIVISTA, etc. (requerido)</li>
                <li>• <strong>territorio</strong>: Código o nombre del territorio (opcional)</li>
                <li>• <strong>reclutador</strong>: Email o documento del reclutador (opcional)</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={onClose}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleValidate}
                disabled={!file || validateMutation.isPending}
                className="rounded-lg bg-primary-600 px-6 py-2 text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {validateMutation.isPending ? 'Validando...' : 'Validar Archivo'}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Validation Errors */}
        {step === 'validate' && validationResult && (
          <div className="space-y-6">
            <div className="rounded-lg bg-red-50 p-4">
              <div className="flex items-center gap-2 text-red-800">
                <AlertCircle className="h-5 w-5" />
                <h3 className="font-medium">
                  Se encontraron {validationResult.errors.length} errores
                </h3>
              </div>
            </div>

            {/* Errors List */}
            <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Fila
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Email
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                      Error
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {validationResult.errors.map((error, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900">
                        {error.row}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                        {error.email}
                      </td>
                      <td className="px-4 py-3 text-sm text-red-600">{error.error}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setStep('upload')}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
              >
                Volver
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirm Import */}
        {step === 'confirm' && validationResult && (
          <div className="space-y-6">
            <div className="rounded-lg bg-green-50 p-4">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="h-5 w-5" />
                <h3 className="font-medium">Archivo validado correctamente</h3>
              </div>
            </div>

            {/* Preview */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">
                Vista previa ({validationResult.totalRows} usuarios)
              </h4>
              <div className="max-h-96 overflow-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Nombre
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Documento
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Rol
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {validationResult.preview.map((row, i) => (
                      <tr key={i}>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900">
                          {row.nombre} {row.apellido}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                          {row.email}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                          {row.documento}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                          {row.rol}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Options */}
            <div className="rounded-lg border border-gray-200 p-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">
                  Saltar usuarios duplicados (email o documento existente)
                </span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setStep('upload')}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
              >
                Volver
              </button>
              <button
                onClick={handleImport}
                disabled={importMutation.isPending}
                className="rounded-lg bg-green-600 px-6 py-2 text-white hover:bg-green-700 disabled:opacity-50"
              >
                {importMutation.isPending ? 'Importando...' : `Importar ${validationResult.totalRows} Usuarios`}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Result */}
        {step === 'result' && importResult && (
          <div className="space-y-6">
            {/* Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-green-50 p-4">
                <div className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="h-5 w-5" />
                  <div>
                    <p className="text-2xl font-bold">{importResult.success}</p>
                    <p className="text-sm">Usuarios creados</p>
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-red-50 p-4">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="h-5 w-5" />
                  <div>
                    <p className="text-2xl font-bold">{importResult.failed}</p>
                    <p className="text-sm">Errores</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Download Passwords */}
            {importResult.users.length > 0 && (
              <div className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-medium text-yellow-900">
                      ¡Importante! Descarga las contraseñas temporales
                    </h4>
                    <p className="mt-1 text-sm text-yellow-800">
                      Las contraseñas temporales solo se mostrarán una vez. Descarga el archivo
                      CSV con los usuarios y sus contraseñas.
                    </p>
                    <button
                      onClick={handleDownloadPasswords}
                      className="mt-3 flex items-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 text-white hover:bg-yellow-700"
                    >
                      <Download className="h-4 w-4" />
                      Descargar Contraseñas
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Errors if any */}
            {importResult.errors.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-3">
                  Errores ({importResult.errors.length})
                </h4>
                <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                          Fila
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                          Email
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                          Error
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {importResult.errors.map((error, i) => (
                        <tr key={i}>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-900">
                            {error.row}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                            {error.email}
                          </td>
                          <td className="px-4 py-3 text-sm text-red-600">{error.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  onSuccess();
                  onClose();
                }}
                className="rounded-lg bg-primary-600 px-6 py-2 text-white hover:bg-primary-700"
              >
                Finalizar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

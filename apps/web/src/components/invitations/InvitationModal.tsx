'use client';

import { useState } from 'react';
import { X, Copy, QrCode, ExternalLink, Check } from 'lucide-react';
import Image from 'next/image';
import type { WhatsAppInvitationResponse } from '@/lib/api/invitations';

interface InvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitation: WhatsAppInvitationResponse | null;
}

export function InvitationModal({ isOpen, onClose, invitation }: InvitationModalProps) {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  if (!isOpen || !invitation) return null;

  const handleCopyLink = async () => {
    if (!invitation.invitation.fullLink) return;

    try {
      await navigator.clipboard.writeText(invitation.invitation.fullLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleShareWhatsApp = () => {
    window.open(invitation.whatsappUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            🔴 Invitación Genealógica
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setShowQR(false)}
            className={`px-4 py-2 text-sm font-medium transition ${
              !showQR
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Mensaje
          </button>
          <button
            onClick={() => setShowQR(true)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition ${
              showQR
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <QrCode className="h-4 w-4" />
            Código QR
          </button>
        </div>

        {/* Content */}
        {!showQR ? (
          <div className="space-y-4">
            {/* Mensaje */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Mensaje de WhatsApp
              </label>
              <textarea
                readOnly
                value={invitation.message}
                className="h-32 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 text-sm text-gray-700"
              />
              <p className="mt-1 text-xs text-gray-500">
                Este mensaje incluye tu enlace personal genealógico
              </p>
            </div>

            {/* Enlace */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Enlace único
              </label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={invitation.invitation.fullLink}
                  className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700"
                />
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-green-600" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Botón WhatsApp */}
            <button
              onClick={handleShareWhatsApp}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-medium text-white transition hover:bg-green-700"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              Compartir por WhatsApp
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* QR Code */}
            <div className="flex flex-col items-center">
              {invitation.qrCode ? (
                <div className="rounded-lg border-4 border-gray-200 p-4">
                  <Image
                    src={invitation.qrCode}
                    alt="QR Code"
                    width={250}
                    height={250}
                    className="h-auto w-full"
                  />
                </div>
              ) : (
                <div className="flex h-64 w-64 items-center justify-center rounded-lg bg-gray-100">
                  <p className="text-gray-500">QR no disponible</p>
                </div>
              )}

              <p className="mt-4 text-center text-sm text-gray-600">
                Escanea este código para unirte a la red
              </p>
              <p className="mt-1 text-center text-xs text-gray-500">
                El código QR establece la conexión genealógica de forma automática
              </p>
            </div>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-6 rounded-lg bg-blue-50 p-4">
          <p className="text-sm text-blue-900">
            <strong>🔴 Contrato Técnico:</strong> Este enlace establece una conexión
            genealógica <strong>inmutable</strong>. Quien se registre con este enlace quedará
            permanentemente conectado a ti en el árbol de la red.
          </p>
        </div>
      </div>
    </div>
  );
}

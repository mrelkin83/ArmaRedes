'use client';

import { useState } from 'react';
import { MessageCircle, Loader2 } from 'lucide-react';
import { useCreateWhatsAppInvitation } from '@/hooks/useInvitations';
import { InvitationModal } from './InvitationModal';
import type { WhatsAppInvitationResponse } from '@/lib/api/invitations';

interface WhatsAppInviteButtonProps {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}

export function WhatsAppInviteButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: WhatsAppInviteButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentInvitation, setCurrentInvitation] = useState<WhatsAppInvitationResponse | null>(
    null
  );

  const createInvitation = useCreateWhatsAppInvitation();

  const handleClick = async () => {
    try {
      const result = await createInvitation.mutateAsync({});
      setCurrentInvitation(result);
      setIsModalOpen(true);
    } catch (error) {
      // Error manejado por el hook
      console.error('Failed to create invitation:', error);
    }
  };

  // Estilos por variante
  const variantStyles = {
    primary: 'bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-600/30',
    secondary: 'bg-blue-600 text-white hover:bg-blue-700',
    outline:
      'border-2 border-green-600 text-green-600 hover:bg-green-50 bg-white',
  };

  // Estilos por tamaño
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <>
      <button
        onClick={handleClick}
        disabled={createInvitation.isPending}
        className={`
          flex items-center justify-center gap-2 rounded-lg font-medium
          transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${fullWidth ? 'w-full' : ''}
          ${className}
        `}
      >
        {createInvitation.isPending ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Generando...
          </>
        ) : (
          <>
            <MessageCircle className="h-5 w-5" />
            Invitar por WhatsApp
          </>
        )}
      </button>

      <InvitationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        invitation={currentInvitation}
      />
    </>
  );
}

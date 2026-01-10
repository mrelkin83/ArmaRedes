import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invitationsApi, type CreateWhatsAppInvitationDto, type InvitationStatus, type InvitationChannel } from '@/lib/api/invitations';
import { toast } from 'sonner';

// Query keys
export const invitationKeys = {
  all: ['invitations'] as const,
  myInvitations: (filters?: { status?: InvitationStatus; channel?: InvitationChannel }) =>
    [...invitationKeys.all, 'my', filters] as const,
  byToken: (token: string, campaignId: string) =>
    [...invitationKeys.all, 'token', token, campaignId] as const,
};

/**
 * 🔴 CONTRATO TÉCNICO: Hook para crear invitación por WhatsApp
 * Canal principal de crecimiento genealógico
 */
export function useCreateWhatsAppInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateWhatsAppInvitationDto = {}) =>
      invitationsApi.createWhatsAppInvitation(dto),
    onSuccess: () => {
      // Invalidar lista de invitaciones
      queryClient.invalidateQueries({ queryKey: invitationKeys.all });
      toast.success('Invitación creada exitosamente');
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || 'Error al crear invitación';
      toast.error(message);
    },
  });
}

/**
 * Obtener invitaciones del usuario
 */
export function useMyInvitations(filters?: {
  status?: InvitationStatus;
  channel?: InvitationChannel;
}) {
  return useQuery({
    queryKey: invitationKeys.myInvitations(filters),
    queryFn: () => invitationsApi.getMyInvitations(filters),
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}

/**
 * Obtener invitación por token (para registro)
 */
export function useInvitationByToken(token: string, campaignId: string, enabled = true) {
  return useQuery({
    queryKey: invitationKeys.byToken(token, campaignId),
    queryFn: () => invitationsApi.getInvitationByToken(token, campaignId),
    enabled: enabled && !!token && !!campaignId,
    retry: false,
  });
}

/**
 * Revocar invitación
 */
export function useRevokeInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) => invitationsApi.revokeInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all });
      toast.success('Invitación revocada');
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || 'Error al revocar invitación';
      toast.error(message);
    },
  });
}

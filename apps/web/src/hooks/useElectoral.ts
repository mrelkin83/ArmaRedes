// Electoral Module React Query Hooks
// Hooks for voting centers, witnesses, check-ins, and results

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  electoralApi,
  votingCentersApi,
  electoralPostsApi,
  witnessesApi,
  electoralResultsApi,
} from '@/lib/api/electoral';
import {
  CreateVotingCenterDto,
  UpdateVotingCenterDto,
  CreateElectoralPostDto,
  UpdateElectoralPostDto,
  CreateWitnessDto,
  UpdateWitnessDto,
  CreateCheckInDto,
  CreateCheckOutDto,
  CreateElectoralResultDto,
  UpdateElectoralResultDto,
  VotingCenterFilters,
  WitnessFilters,
  ElectoralResultFilters,
} from '@/types/electoral';

// ==================== QUERY KEYS ====================

export const votingCenterKeys = {
  all: ['voting-centers'] as const,
  lists: () => [...votingCenterKeys.all, 'list'] as const,
  list: (filters?: VotingCenterFilters) => [...votingCenterKeys.lists(), { filters }] as const,
  details: () => [...votingCenterKeys.all, 'detail'] as const,
  detail: (id: string) => [...votingCenterKeys.details(), id] as const,
  posts: (id: string) => [...votingCenterKeys.detail(id), 'posts'] as const,
  witnesses: (id: string) => [...votingCenterKeys.detail(id), 'witnesses'] as const,
};

export const electoralPostKeys = {
  all: ['electoral-posts'] as const,
  lists: () => [...electoralPostKeys.all, 'list'] as const,
  details: () => [...electoralPostKeys.all, 'detail'] as const,
  detail: (id: string) => [...electoralPostKeys.details(), id] as const,
  witnesses: (id: string) => [...electoralPostKeys.detail(id), 'witnesses'] as const,
  results: (id: string) => [...electoralPostKeys.detail(id), 'results'] as const,
};

export const witnessKeys = {
  all: ['witnesses'] as const,
  lists: () => [...witnessKeys.all, 'list'] as const,
  list: (filters?: WitnessFilters) => [...witnessKeys.lists(), { filters }] as const,
  details: () => [...witnessKeys.all, 'detail'] as const,
  detail: (id: string) => [...witnessKeys.details(), id] as const,
  myAssignment: () => [...witnessKeys.all, 'my-assignment'] as const,
  checkIns: (id: string) => [...witnessKeys.detail(id), 'checkins'] as const,
  currentCheckIn: (id: string) => [...witnessKeys.detail(id), 'current-checkin'] as const,
};

export const electoralResultKeys = {
  all: ['electoral-results'] as const,
  lists: () => [...electoralResultKeys.all, 'list'] as const,
  list: (filters?: ElectoralResultFilters) => [...electoralResultKeys.lists(), { filters }] as const,
  details: () => [...electoralResultKeys.all, 'detail'] as const,
  detail: (id: string) => [...electoralResultKeys.details(), id] as const,
};

// ==================== VOTING CENTERS QUERIES ====================

export function useVotingCenters(filters?: VotingCenterFilters) {
  return useQuery({
    queryKey: votingCenterKeys.list(filters),
    queryFn: () => votingCentersApi.getAll(filters),
  });
}

export function useVotingCenter(id: string) {
  return useQuery({
    queryKey: votingCenterKeys.detail(id),
    queryFn: () => votingCentersApi.getById(id),
    enabled: !!id,
  });
}

export function useVotingCenterPosts(votingCenterId: string) {
  return useQuery({
    queryKey: votingCenterKeys.posts(votingCenterId),
    queryFn: () => votingCentersApi.getPosts(votingCenterId),
    enabled: !!votingCenterId,
  });
}

export function useVotingCenterWitnesses(votingCenterId: string) {
  return useQuery({
    queryKey: votingCenterKeys.witnesses(votingCenterId),
    queryFn: () => votingCentersApi.getWitnesses(votingCenterId),
    enabled: !!votingCenterId,
  });
}

// ==================== VOTING CENTERS MUTATIONS ====================

export function useCreateVotingCenter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateVotingCenterDto) => votingCentersApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: votingCenterKeys.lists() });
      toast.success('Centro de votación creado exitosamente');
    },
    onError: () => {
      toast.error('Error al crear el centro de votación');
    },
  });
}

export function useUpdateVotingCenter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateVotingCenterDto }) =>
      votingCentersApi.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: votingCenterKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: votingCenterKeys.lists() });
      toast.success('Centro de votación actualizado');
    },
    onError: () => {
      toast.error('Error al actualizar el centro de votación');
    },
  });
}

export function useDeleteVotingCenter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => votingCentersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: votingCenterKeys.lists() });
      toast.success('Centro de votación eliminado');
    },
    onError: () => {
      toast.error('Error al eliminar el centro de votación');
    },
  });
}

// ==================== ELECTORAL POSTS QUERIES ====================

export function useElectoralPosts() {
  return useQuery({
    queryKey: electoralPostKeys.lists(),
    queryFn: () => electoralPostsApi.getAll(),
  });
}

export function useElectoralPost(id: string) {
  return useQuery({
    queryKey: electoralPostKeys.detail(id),
    queryFn: () => electoralPostsApi.getById(id),
    enabled: !!id,
  });
}

export function useElectoralPostWitnesses(postId: string) {
  return useQuery({
    queryKey: electoralPostKeys.witnesses(postId),
    queryFn: () => electoralPostsApi.getWitnesses(postId),
    enabled: !!postId,
  });
}

export function useElectoralPostResults(postId: string) {
  return useQuery({
    queryKey: electoralPostKeys.results(postId),
    queryFn: () => electoralPostsApi.getResults(postId),
    enabled: !!postId,
  });
}

// ==================== ELECTORAL POSTS MUTATIONS ====================

export function useCreateElectoralPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateElectoralPostDto) => electoralPostsApi.create(dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: electoralPostKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: votingCenterKeys.posts(variables.votingCenterId),
      });
      toast.success('Puesto de votación creado');
    },
    onError: () => {
      toast.error('Error al crear el puesto de votación');
    },
  });
}

export function useUpdateElectoralPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateElectoralPostDto }) =>
      electoralPostsApi.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: electoralPostKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: electoralPostKeys.lists() });
      toast.success('Puesto de votación actualizado');
    },
    onError: () => {
      toast.error('Error al actualizar el puesto de votación');
    },
  });
}

export function useDeleteElectoralPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => electoralPostsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: electoralPostKeys.lists() });
      toast.success('Puesto de votación eliminado');
    },
    onError: () => {
      toast.error('Error al eliminar el puesto de votación');
    },
  });
}

// ==================== WITNESSES QUERIES ====================

export function useWitnesses(filters?: WitnessFilters) {
  return useQuery({
    queryKey: witnessKeys.list(filters),
    queryFn: () => witnessesApi.getAll(filters),
  });
}

export function useWitness(id: string) {
  return useQuery({
    queryKey: witnessKeys.detail(id),
    queryFn: () => witnessesApi.getById(id),
    enabled: !!id,
  });
}

export function useMyWitnessAssignment() {
  return useQuery({
    queryKey: witnessKeys.myAssignment(),
    queryFn: () => witnessesApi.getMyAssignment(),
  });
}

export function useWitnessCheckIns(witnessId: string) {
  return useQuery({
    queryKey: witnessKeys.checkIns(witnessId),
    queryFn: () => witnessesApi.getCheckIns(witnessId),
    enabled: !!witnessId,
  });
}

export function useCurrentCheckIn(witnessId: string) {
  return useQuery({
    queryKey: witnessKeys.currentCheckIn(witnessId),
    queryFn: () => witnessesApi.getCurrentCheckIn(witnessId),
    enabled: !!witnessId,
    refetchInterval: 30000, // Refetch every 30 seconds to keep status updated
  });
}

// ==================== WITNESSES MUTATIONS ====================

export function useCreateWitness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateWitnessDto) => witnessesApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.lists() });
      toast.success('Testigo asignado exitosamente');
    },
    onError: () => {
      toast.error('Error al asignar el testigo');
    },
  });
}

export function useUpdateWitness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateWitnessDto }) =>
      witnessesApi.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.lists() });
      toast.success('Testigo actualizado');
    },
    onError: () => {
      toast.error('Error al actualizar el testigo');
    },
  });
}

export function useConfirmWitnessAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => witnessesApi.confirmAssignment(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.myAssignment() });
      toast.success('Asignación confirmada');
    },
    onError: () => {
      toast.error('Error al confirmar la asignación');
    },
  });
}

export function useDeleteWitness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => witnessesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.lists() });
      toast.success('Testigo eliminado');
    },
    onError: () => {
      toast.error('Error al eliminar el testigo');
    },
  });
}

export function useCheckIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ witnessId, dto }: { witnessId: string; dto: CreateCheckInDto }) =>
      witnessesApi.checkIn(witnessId, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.currentCheckIn(variables.witnessId) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.checkIns(variables.witnessId) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.detail(variables.witnessId) });
      toast.success('Check-in registrado exitosamente');
    },
    onError: () => {
      toast.error('Error al registrar el check-in');
    },
  });
}

export function useCheckOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ witnessId, dto }: { witnessId: string; dto: CreateCheckOutDto }) =>
      witnessesApi.checkOut(witnessId, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: witnessKeys.currentCheckIn(variables.witnessId) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.checkIns(variables.witnessId) });
      queryClient.invalidateQueries({ queryKey: witnessKeys.detail(variables.witnessId) });
      toast.success('Check-out registrado exitosamente');
    },
    onError: () => {
      toast.error('Error al registrar el check-out');
    },
  });
}

// ==================== ELECTORAL RESULTS QUERIES ====================

export function useElectoralResults(filters?: ElectoralResultFilters) {
  return useQuery({
    queryKey: electoralResultKeys.list(filters),
    queryFn: () => electoralResultsApi.getAll(filters),
  });
}

export function useElectoralResult(id: string) {
  return useQuery({
    queryKey: electoralResultKeys.detail(id),
    queryFn: () => electoralResultsApi.getById(id),
    enabled: !!id,
  });
}

// ==================== ELECTORAL RESULTS MUTATIONS ====================

export function useCreateElectoralResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateElectoralResultDto) => electoralResultsApi.create(dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: electoralPostKeys.results(variables.electoralPostId),
      });
      toast.success('Resultados reportados exitosamente');
    },
    onError: () => {
      toast.error('Error al reportar los resultados');
    },
  });
}

export function useUpdateElectoralResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateElectoralResultDto }) =>
      electoralResultsApi.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.lists() });
      toast.success('Resultados actualizados');
    },
    onError: () => {
      toast.error('Error al actualizar los resultados');
    },
  });
}

export function useVerifyElectoralResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => electoralResultsApi.verify(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.lists() });
      toast.success('Resultados verificados');
    },
    onError: () => {
      toast.error('Error al verificar los resultados');
    },
  });
}

export function useDeleteElectoralResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => electoralResultsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: electoralResultKeys.lists() });
      toast.success('Resultados eliminados');
    },
    onError: () => {
      toast.error('Error al eliminar los resultados');
    },
  });
}

export function useUploadE14Photo() {
  return useMutation({
    mutationFn: (file: File) => electoralResultsApi.uploadE14Photo(file),
    onError: () => {
      toast.error('Error al subir la foto del E-14');
    },
  });
}

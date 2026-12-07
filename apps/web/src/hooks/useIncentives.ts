import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { incentivesApi } from '@/lib/api-incentives';

export const incentivesStatusKey = (campaignId?: string | null) => [
  'incentives-status',
  campaignId,
];

/** Estado del módulo de incentivos para el usuario actual (cache largo). */
export function useIncentivesStatus(options?: { enabled?: boolean }) {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery({
    queryKey: incentivesStatusKey(campaignId),
    queryFn: () => incentivesApi.getStatus(campaignId as string),
    enabled: !!campaignId && (options?.enabled ?? true),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

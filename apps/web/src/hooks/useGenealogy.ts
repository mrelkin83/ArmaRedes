import { useQuery } from '@tanstack/react-query';
import { genealogyApi } from '@/lib/api/genealogy';

/**
 * 🔴 CONTRATO TÉCNICO: Hooks para el Árbol de Poder
 */

// Query keys
export const genealogyKeys = {
  all: ['genealogy'] as const,
  tree: (userId?: string, maxDepth = 5) =>
    [...genealogyKeys.all, 'tree', userId, maxDepth] as const,
  stats: (userId?: string) => [...genealogyKeys.all, 'stats', userId] as const,
  path: () => [...genealogyKeys.all, 'path'] as const,
  search: (query: string) => [...genealogyKeys.all, 'search', query] as const,
};

/**
 * 🔴 HOOK PRINCIPAL: Obtener árbol genealógico
 */
export function useMyTree(maxDepth = 5) {
  return useQuery({
    queryKey: genealogyKeys.tree(undefined, maxDepth),
    queryFn: () => genealogyApi.getMyTree(maxDepth),
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}

/**
 * Obtener árbol de otro usuario (ADMIN/LEADER)
 */
export function useUserTree(userId: string, maxDepth = 5, enabled = true) {
  return useQuery({
    queryKey: genealogyKeys.tree(userId, maxDepth),
    queryFn: () => genealogyApi.getUserTree(userId, maxDepth),
    enabled: enabled && !!userId,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Obtener estadísticas genealógicas
 */
export function useMyStats() {
  return useQuery({
    queryKey: genealogyKeys.stats(),
    queryFn: () => genealogyApi.getMyStats(),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Obtener estadísticas de otro usuario (ADMIN/LEADER)
 */
export function useUserStats(userId: string, enabled = true) {
  return useQuery({
    queryKey: genealogyKeys.stats(userId),
    queryFn: () => genealogyApi.getUserStats(userId),
    enabled: enabled && !!userId,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Obtener ruta genealógica
 */
export function useMyPath() {
  return useQuery({
    queryKey: genealogyKeys.path(),
    queryFn: () => genealogyApi.getMyPath(),
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * Buscar en árbol genealógico
 */
export function useSearchInTree(query: string) {
  return useQuery({
    queryKey: genealogyKeys.search(query),
    queryFn: () => genealogyApi.searchInMyTree(query),
    enabled: query.trim().length >= 2,
    staleTime: 1000 * 60 * 2,
  });
}

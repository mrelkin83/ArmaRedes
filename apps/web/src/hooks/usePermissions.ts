import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';

interface Permission {
  id: string;
  code: string;
  category: string;
  name: string;
  description?: string;
  granted: boolean;
  source: 'role' | 'user';
  isOverridden: boolean;
  override?: {
    granted: boolean;
    grantedBy: string;
    reason?: string;
    createdAt: string;
  } | null;
}

interface UserPermissions {
  userId: string;
  role: string;
  permissions: Permission[];
  grouped: Record<string, Permission[]>;
}

export function usePermissions() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);

  const { data: userPermissions, isLoading } = useQuery<UserPermissions>({
    queryKey: ['permissions', 'me', user?.id],
    queryFn: async () => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/v1/campaigns/${user?.campaignId}/permissions/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch permissions');
      }

      return response.json();
    },
    enabled: !!user && !!token,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  /**
   * Check if user has a specific permission
   */
  const hasPermission = (permissionCode: string): boolean => {
    if (!userPermissions) return false;
    const permission = userPermissions.permissions.find(p => p.code === permissionCode);
    return permission?.granted ?? false;
  };

  /**
   * Check if user has ANY of the specified permissions
   */
  const hasAnyPermission = (permissionCodes: string[]): boolean => {
    if (!userPermissions) return false;
    return permissionCodes.some(code => hasPermission(code));
  };

  /**
   * Check if user has ALL of the specified permissions
   */
  const hasAllPermissions = (permissionCodes: string[]): boolean => {
    if (!userPermissions) return false;
    return permissionCodes.every(code => hasPermission(code));
  };

  /**
   * Get permissions by category
   */
  const getPermissionsByCategory = (category: string): Permission[] => {
    if (!userPermissions) return [];
    return userPermissions.grouped[category] || [];
  };

  /**
   * Get all granted permissions
   */
  const getGrantedPermissions = (): Permission[] => {
    if (!userPermissions) return [];
    return userPermissions.permissions.filter(p => p.granted);
  };

  return {
    permissions: userPermissions?.permissions || [],
    grouped: userPermissions?.grouped || {},
    role: userPermissions?.role,
    isLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    getPermissionsByCategory,
    getGrantedPermissions,
  };
}

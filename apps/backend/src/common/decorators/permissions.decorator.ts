import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to require specific permissions for a route
 * Usage: @RequirePermissions('users.create', 'users.edit')
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Decorator to require at least one of the specified permissions
 * Usage: @RequireAnyPermission('users.edit', 'users.view')
 */
export const RequireAnyPermission = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, { any: permissions });

/**
 * Decorator to require all specified permissions
 * Usage: @RequireAllPermissions('users.edit', 'territories.assign')
 */
export const RequireAllPermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, { all: permissions });

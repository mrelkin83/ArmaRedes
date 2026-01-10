import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { JwtPayload } from '@/modules/auth/interfaces/jwt-payload.interface';
import { PermissionsService } from '@/modules/permissions/permissions.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionsService: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[] | { any: string[] } | { all: string[] }>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const userId = user.sub;

    // Handle different permission requirement types
    if (Array.isArray(requiredPermissions)) {
      // Default: require ALL permissions
      return this.checkAllPermissions(userId, requiredPermissions);
    } else if ('any' in requiredPermissions) {
      // Require at least ONE permission
      return this.checkAnyPermission(userId, requiredPermissions.any);
    } else if ('all' in requiredPermissions) {
      // Explicitly require ALL permissions
      return this.checkAllPermissions(userId, requiredPermissions.all);
    }

    return false;
  }

  private async checkAllPermissions(userId: string, permissions: string[]): Promise<boolean> {
    try {
      await this.permissionsService.requireAllPermissions(userId, permissions);
      return true;
    } catch (error) {
      throw new ForbiddenException(
        `Missing required permissions: ${permissions.join(', ')}`,
      );
    }
  }

  private async checkAnyPermission(userId: string, permissions: string[]): Promise<boolean> {
    try {
      await this.permissionsService.requireAnyPermission(userId, permissions);
      return true;
    } catch (error) {
      throw new ForbiddenException(
        `At least one of these permissions is required: ${permissions.join(', ')}`,
      );
    }
  }
}

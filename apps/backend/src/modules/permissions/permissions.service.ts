import { Injectable, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { Role, PermissionCategory } from '@prisma/client';

interface UserPermissionDto {
  userId: string;
  permissionCode: string;
  granted: boolean;
  grantedBy: string;
  reason?: string;
}

export interface PermissionCheck {
  hasPermission: boolean;
  source: 'role' | 'user' | 'denied';
  granted: boolean;
}

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Check if a user has a specific permission
   * Logic:
   * 1. Check user-specific permissions first (overrides)
   * 2. If no user-specific permission, check role permissions
   * 3. Default to false if not found
   */
  async hasPermission(
    userId: string,
    permissionCode: string,
  ): Promise<boolean> {
    try {
      const check = await this.checkPermission(userId, permissionCode);
      return check.hasPermission;
    } catch (error) {
      this.logger.error(`Error checking permission ${permissionCode} for user ${userId}`, error);
      return false;
    }
  }

  /**
   * Check permission with detailed information
   */
  async checkPermission(
    userId: string,
    permissionCode: string,
  ): Promise<PermissionCheck> {
    // Get user with their role
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!user) {
      return { hasPermission: false, source: 'denied', granted: false };
    }

    // Get permission
    const permission = await this.prisma.permission.findUnique({
      where: { code: permissionCode },
    });

    if (!permission || !permission.isActive) {
      return { hasPermission: false, source: 'denied', granted: false };
    }

    // 1. Check user-specific permission (override)
    const userPermission = await this.prisma.userPermission.findUnique({
      where: {
        userId_permissionId: {
          userId,
          permissionId: permission.id,
        },
      },
    });

    if (userPermission) {
      return {
        hasPermission: userPermission.granted,
        source: 'user',
        granted: userPermission.granted,
      };
    }

    // 2. Check role permission (default)
    const rolePermission = await this.prisma.rolePermission.findUnique({
      where: {
        role_permissionId: {
          role: user.role,
          permissionId: permission.id,
        },
      },
    });

    if (rolePermission) {
      return {
        hasPermission: rolePermission.granted,
        source: 'role',
        granted: rolePermission.granted,
      };
    }

    // 3. Default deny
    return { hasPermission: false, source: 'denied', granted: false };
  }

  /**
   * Check multiple permissions at once
   */
  async hasPermissions(
    userId: string,
    permissionCodes: string[],
  ): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};

    for (const code of permissionCodes) {
      results[code] = await this.hasPermission(userId, code);
    }

    return results;
  }

  /**
   * Get all permissions for a user (combining role + user overrides)
   */
  async getUserPermissions(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Get all active permissions
    const allPermissions = await this.prisma.permission.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });

    // Get role permissions
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { role: user.role },
      include: { permission: true },
    });

    // Get user-specific permissions
    const userPermissions = await this.prisma.userPermission.findMany({
      where: { userId },
      include: { permission: true },
    });

    // Build permission map
    const rolePermMap = new Map(
      rolePermissions.map(rp => [rp.permission.code, rp.granted])
    );
    const userPermMap = new Map(
      userPermissions.map(up => [up.permission.code, {
        granted: up.granted,
        grantedBy: up.grantedBy,
        reason: up.reason,
        createdAt: up.createdAt,
      }])
    );

    // Combine permissions
    const permissions = allPermissions.map(perm => {
      const userOverride = userPermMap.get(perm.code);
      const roleDefault = rolePermMap.get(perm.code) ?? false;

      return {
        id: perm.id,
        code: perm.code,
        category: perm.category,
        name: perm.name,
        description: perm.description,
        granted: userOverride ? userOverride.granted : roleDefault,
        source: userOverride ? 'user' : 'role',
        isOverridden: !!userOverride,
        override: userOverride || null,
      };
    });

    // Group by category
    const grouped = permissions.reduce((acc, perm) => {
      if (!acc[perm.category]) {
        acc[perm.category] = [];
      }
      acc[perm.category].push(perm);
      return acc;
    }, {} as Record<string, typeof permissions>);

    return {
      userId: user.id,
      role: user.role,
      permissions,
      grouped,
    };
  }

  /**
   * Assign a custom permission to a user (override)
   */
  async assignUserPermission(dto: UserPermissionDto) {
    // Validate permission exists
    const permission = await this.prisma.permission.findUnique({
      where: { code: dto.permissionCode },
    });

    if (!permission) {
      throw new BadRequestException(`Permission ${dto.permissionCode} not found`);
    }

    // Validate user exists
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Validate grantor has the permission they're trying to grant
    const grantorHasPermission = await this.hasPermission(
      dto.grantedBy,
      dto.permissionCode,
    );

    if (!grantorHasPermission) {
      throw new ForbiddenException(
        'You cannot grant a permission you do not have yourself',
      );
    }

    // Get previous value for audit
    const existing = await this.prisma.userPermission.findUnique({
      where: {
        userId_permissionId: {
          userId: dto.userId,
          permissionId: permission.id,
        },
      },
    });

    // Upsert user permission
    const userPermission = await this.prisma.userPermission.upsert({
      where: {
        userId_permissionId: {
          userId: dto.userId,
          permissionId: permission.id,
        },
      },
      update: {
        granted: dto.granted,
        grantedBy: dto.grantedBy,
        reason: dto.reason,
        updatedAt: new Date(),
      },
      create: {
        userId: dto.userId,
        permissionId: permission.id,
        granted: dto.granted,
        grantedBy: dto.grantedBy,
        reason: dto.reason,
      },
      include: { permission: true },
    });

    // Create audit log
    await this.prisma.permissionAuditLog.create({
      data: {
        userId: dto.userId,
        permissionId: permission.id,
        action: existing ? (dto.granted ? 'GRANTED' : 'DENIED') : 'GRANTED',
        previousValue: existing?.granted ?? null,
        newValue: dto.granted,
        changedBy: dto.grantedBy,
        reason: dto.reason,
        metadata: {
          permissionCode: permission.code,
          permissionName: permission.name,
          userRole: user.role,
        },
      },
    });

    this.logger.log(
      `Permission ${dto.permissionCode} ${dto.granted ? 'granted to' : 'denied from'} user ${dto.userId} by ${dto.grantedBy}`,
    );

    return userPermission;
  }

  /**
   * Remove a user-specific permission (revert to role default)
   */
  async removeUserPermission(userId: string, permissionCode: string, removedBy: string) {
    const permission = await this.prisma.permission.findUnique({
      where: { code: permissionCode },
    });

    if (!permission) {
      throw new BadRequestException(`Permission ${permissionCode} not found`);
    }

    const userPermission = await this.prisma.userPermission.findUnique({
      where: {
        userId_permissionId: {
          userId,
          permissionId: permission.id,
        },
      },
    });

    if (!userPermission) {
      throw new BadRequestException('User permission not found');
    }

    // Delete user permission
    await this.prisma.userPermission.delete({
      where: {
        userId_permissionId: {
          userId,
          permissionId: permission.id,
        },
      },
    });

    // Create audit log
    await this.prisma.permissionAuditLog.create({
      data: {
        userId,
        permissionId: permission.id,
        action: 'REMOVED',
        previousValue: userPermission.granted,
        newValue: null,
        changedBy: removedBy,
        reason: 'Override removed, reverting to role default',
      },
    });

    this.logger.log(
      `User permission ${permissionCode} removed for user ${userId} by ${removedBy}`,
    );

    return { success: true };
  }

  /**
   * Get all available permissions (for UI)
   */
  async getAllPermissions() {
    const permissions = await this.prisma.permission.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });

    // Group by category
    const grouped = permissions.reduce((acc, perm) => {
      if (!acc[perm.category]) {
        acc[perm.category] = [];
      }
      acc[perm.category].push(perm);
      return acc;
    }, {} as Record<PermissionCategory, typeof permissions>);

    return { permissions, grouped };
  }

  /**
   * Get role default permissions
   */
  async getRolePermissions(role: Role) {
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { role },
      include: { permission: true },
    });

    return rolePermissions.map(rp => ({
      ...rp.permission,
      granted: rp.granted,
    }));
  }

  /**
   * Get permission audit log for a user
   */
  async getUserPermissionAuditLog(userId: string, limit = 50) {
    const logs = await this.prisma.permissionAuditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return logs;
  }

  /**
   * Require permission (throws if not granted) - for use in services
   */
  async requirePermission(userId: string, permissionCode: string) {
    const hasPermission = await this.hasPermission(userId, permissionCode);

    if (!hasPermission) {
      throw new ForbiddenException(
        `Permission required: ${permissionCode}`,
      );
    }
  }

  /**
   * Require any of the permissions (throws if none are granted)
   */
  async requireAnyPermission(userId: string, permissionCodes: string[]) {
    const results = await this.hasPermissions(userId, permissionCodes);
    const hasAny = Object.values(results).some(granted => granted);

    if (!hasAny) {
      throw new ForbiddenException(
        `At least one of these permissions is required: ${permissionCodes.join(', ')}`,
      );
    }
  }

  /**
   * Require all permissions (throws if any is not granted)
   */
  async requireAllPermissions(userId: string, permissionCodes: string[]) {
    const results = await this.hasPermissions(userId, permissionCodes);
    const missingPermissions = permissionCodes.filter(code => !results[code]);

    if (missingPermissions.length > 0) {
      throw new ForbiddenException(
        `Missing required permissions: ${missingPermissions.join(', ')}`,
      );
    }
  }
}

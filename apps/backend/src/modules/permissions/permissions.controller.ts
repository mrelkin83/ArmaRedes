import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PermissionsService } from './permissions.service';
import { AssignPermissionDto, RemovePermissionDto, CheckPermissionDto, CheckMultiplePermissionsDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ROLES } from '@/shared/constants/permissions';

@ApiTags('permissions')
@Controller({ path: 'campaigns/:campaignId/permissions', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@ApiBearerAuth()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get('all')
  @ApiOperation({ summary: 'Get all available permissions' })
  @ApiResponse({ status: 200, description: 'All permissions retrieved successfully' })
  getAllPermissions() {
    return this.permissionsService.getAllPermissions();
  }

  @Get('role/:role')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Get default permissions for a role' })
  @ApiResponse({ status: 200, description: 'Role permissions retrieved successfully' })
  getRolePermissions(@Param('role') role: string) {
    return this.permissionsService.getRolePermissions(role as any);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get all permissions for a specific user' })
  @ApiResponse({
    status: 200,
    description: 'User permissions retrieved successfully',
    schema: {
      example: {
        userId: 'user_123',
        role: 'COORDINADOR',
        permissions: [
          {
            id: 'perm_1',
            code: 'users.view',
            category: 'USERS',
            name: 'Ver Usuarios',
            granted: true,
            source: 'role',
            isOverridden: false,
            override: null
          },
          {
            id: 'perm_2',
            code: 'users.create',
            category: 'USERS',
            name: 'Crear Usuarios',
            granted: true,
            source: 'user',
            isOverridden: true,
            override: {
              granted: true,
              grantedBy: 'admin_123',
              reason: 'Temporary permission for recruitment campaign',
              createdAt: '2025-12-24T00:00:00Z'
            }
          }
        ],
        grouped: {
          USERS: [],
          TERRITORIES: [],
          // ... other categories
        }
      }
    }
  })
  getUserPermissions(@Param('userId') userId: string) {
    return this.permissionsService.getUserPermissions(userId);
  }

  @Get('user/:userId/audit')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Get permission audit log for a user' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Audit log retrieved successfully' })
  getUserAuditLog(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    return this.permissionsService.getUserPermissionAuditLog(userId, limitNum);
  }

  @Post('check')
  @ApiOperation({ summary: 'Check if a user has a specific permission' })
  @ApiResponse({
    status: 200,
    description: 'Permission check result',
    schema: {
      example: {
        hasPermission: true,
        source: 'role',
        granted: true
      }
    }
  })
  checkPermission(@Body() dto: CheckPermissionDto) {
    return this.permissionsService.checkPermission(dto.userId, dto.permissionCode);
  }

  @Post('check-multiple')
  @ApiOperation({ summary: 'Check multiple permissions at once' })
  @ApiResponse({
    status: 200,
    description: 'Multiple permission check results',
    schema: {
      example: {
        'users.view': true,
        'users.create': true,
        'users.delete': false
      }
    }
  })
  checkMultiplePermissions(@Body() dto: CheckMultiplePermissionsDto) {
    return this.permissionsService.hasPermissions(dto.userId, dto.permissionCodes);
  }

  @Post('assign')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({
    summary: 'Assign or deny a custom permission to a user',
    description: 'Override role-based permissions for a specific user. Only users with the permission can grant it to others.'
  })
  @ApiResponse({
    status: 201,
    description: 'Permission assigned successfully',
    schema: {
      example: {
        id: 'up_123',
        userId: 'user_123',
        permissionId: 'perm_456',
        granted: true,
        grantedBy: 'admin_789',
        reason: 'Special assignment for project',
        createdAt: '2025-12-24T00:00:00Z',
        permission: {
          code: 'users.delete',
          name: 'Eliminar Usuarios',
          category: 'USERS'
        }
      }
    }
  })
  assignPermission(
    @Body() dto: AssignPermissionDto,
    @CurrentUser('sub') currentUserId: string,
  ) {
    return this.permissionsService.assignUserPermission({
      userId: dto.userId,
      permissionCode: dto.permissionCode,
      granted: dto.granted,
      grantedBy: currentUserId,
      reason: dto.reason,
    });
  }

  @Delete('remove')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({
    summary: 'Remove a custom permission (revert to role default)',
    description: 'Removes the user-specific override, reverting to the default role permission'
  })
  @ApiResponse({
    status: 200,
    description: 'Permission removed successfully',
    schema: {
      example: {
        success: true
      }
    }
  })
  removePermission(
    @Body() dto: RemovePermissionDto,
    @CurrentUser('sub') currentUserId: string,
  ) {
    return this.permissionsService.removeUserPermission(
      dto.userId,
      dto.permissionCode,
      currentUserId,
    );
  }

  @Get('me')
  @ApiOperation({ summary: 'Get my own permissions' })
  @ApiResponse({ status: 200, description: 'Current user permissions retrieved' })
  getMyPermissions(@CurrentUser('sub') userId: string) {
    return this.permissionsService.getUserPermissions(userId);
  }
}

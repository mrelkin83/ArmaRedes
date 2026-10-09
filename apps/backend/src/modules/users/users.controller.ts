import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Response } from 'express';
import { UsersService } from './users.service';
import { UsersImportService } from './users-import.service';
import { CreateUserDto, UpdateUserDto, AssignTerritoryDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { CurrentTenant } from '@/common/decorators/current-tenant.decorator';
import { ROLES } from '@/shared/constants/permissions';
import { UserStatus } from '@prisma/client';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';

@ApiTags('users')
@Controller({ path: 'campaigns/:campaignId/users', version: '1' })
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly usersImportService: UsersImportService,
  ) {}

  @Post()
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.LIDER_NODO, ROLES.COORDINADOR)
  @ApiOperation({ summary: 'Create a new user in the campaign' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  create(
    @Param('campaignId') campaignId: string,
    @Body() createUserDto: CreateUserDto,
    @CurrentUser('sub') createdBy: string,
  ) {
    return this.usersService.create(campaignId, createUserDto, createdBy);
  }

  @Get()
  @ApiOperation({ summary: 'Get all users in the campaign' })
  @ApiQuery({ name: 'role', required: false })
  @ApiQuery({ name: 'status', required: false, enum: UserStatus })
  @ApiQuery({ name: 'recruitedBy', required: false })
  @ApiQuery({ name: 'territoryId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  findAll(
    @Param('campaignId') campaignId: string,
    @Query('role') role?: string,
    @Query('status') status?: UserStatus,
    @Query('recruitedBy') recruitedBy?: string,
    @Query('territoryId') territoryId?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(campaignId, {
      role,
      status,
      recruitedBy,
      territoryId,
      search,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findOne(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.usersService.findOne(campaignId, id);
  }

  @Get(':id/subordinates')
  @ApiOperation({ summary: "Get user's subordinates (network)" })
  @ApiQuery({ name: 'maxDepth', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Subordinates retrieved successfully' })
  getSubordinates(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Query('maxDepth', new OptionalIntPipe({ min: 1, max: 20 })) maxDepth?: number,
  ) {
    return this.usersService.getSubordinates(campaignId, id, maxDepth);
  }

  @Get(':id/hierarchy-tree')
  @ApiOperation({ summary: "Get user's hierarchy tree" })
  @ApiQuery({ name: 'maxDepth', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Hierarchy tree retrieved successfully' })
  getHierarchyTree(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Query('maxDepth', new OptionalIntPipe({ min: 1, max: 20 })) maxDepth?: number,
  ) {
    return this.usersService.getHierarchyTree(campaignId, id, maxDepth || 5);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: "Get user's statistics" })
  @ApiResponse({ status: 200, description: 'User stats retrieved successfully' })
  getUserStats(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.usersService.getUserStats(campaignId, id);
  }

  @Patch(':id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.LIDER_NODO, ROLES.COORDINADOR)
  @ApiOperation({ summary: 'Update a user' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  update(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser('sub') updatedBy: string,
  ) {
    return this.usersService.update(campaignId, id, updateUserDto, updatedBy);
  }

  @Post('assign-territories')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.LIDER_NODO)
  @ApiOperation({ summary: 'Assign territories to a user' })
  @ApiResponse({ status: 200, description: 'Territories assigned successfully' })
  assignTerritories(
    @Param('campaignId') campaignId: string,
    @Body() assignTerritoryDto: AssignTerritoryDto,
  ) {
    return this.usersService.assignTerritories(campaignId, assignTerritoryDto);
  }

  @Delete(':id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Delete a user (soft delete)' })
  @ApiResponse({ status: 200, description: 'User deleted successfully' })
  remove(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @CurrentUser('sub') deletedBy: string,
  ) {
    return this.usersService.remove(campaignId, id, deletedBy);
  }

  // ==================== BULK IMPORT ENDPOINTS ====================

  @Get('import/template')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({
    summary: 'Download CSV template for bulk user import',
    description: 'Returns a CSV template file with example data for bulk importing users'
  })
  @ApiResponse({
    status: 200,
    description: 'CSV template downloaded successfully',
    content: {
      'text/csv': {
        schema: {
          type: 'string',
          example: 'nombre,apellido,email,telefono,documento,rol,territorio,reclutador'
        }
      }
    }
  })
  downloadTemplate(@Res() res: Response) {
    const template = this.usersImportService.getCsvTemplate();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=usuarios-plantilla.csv');
    res.send(template);
  }

  @Post('import/validate')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Validate CSV file before import',
    description: 'Validates the CSV file structure and returns preview with any errors found'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CSV file to validate'
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Validation completed',
    schema: {
      example: {
        isValid: true,
        errors: [],
        preview: [
          {
            nombre: 'Juan',
            apellido: 'Pérez',
            email: 'juan.perez@example.com',
            telefono: '3001234567',
            documento: '1234567890',
            rol: 'LIDER',
            territorio: '05001',
            reclutador: ''
          }
        ],
        totalRows: 100
      }
    }
  })
  async validateCsvFile(
    @Param('campaignId') campaignId: string,
    @UploadedFile() file: any,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (file.mimetype !== 'text/csv' && !file.originalname.endsWith('.csv')) {
      throw new BadRequestException('File must be a CSV file');
    }

    return this.usersImportService.validateCsvFile(file.buffer, campaignId);
  }

  @Post('import/csv')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Import users from CSV file',
    description: 'Imports multiple users from a CSV file. Generates temporary passwords for all users.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CSV file with users data'
        },
        skipDuplicates: {
          type: 'boolean',
          default: true,
          description: 'Skip users that already exist instead of failing'
        }
      }
    }
  })
  @ApiQuery({
    name: 'skipDuplicates',
    required: false,
    type: Boolean,
    description: 'Skip duplicates (default: true)'
  })
  @ApiResponse({
    status: 201,
    description: 'Import completed',
    schema: {
      example: {
        success: 95,
        failed: 5,
        errors: [
          { row: 12, email: 'test@example.com', error: 'Usuario ya existe' }
        ],
        users: [
          {
            id: 'user-uuid',
            email: 'user@example.com',
            name: 'Juan Pérez',
            tempPassword: 'Abc123XyZ456'
          }
        ]
      }
    }
  })
  async importUsersFromCsv(
    @Param('campaignId') campaignId: string,
    @UploadedFile() file: any,
    @Query('skipDuplicates') skipDuplicates?: string,
    @CurrentUser('sub') importedBy?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (file.mimetype !== 'text/csv' && !file.originalname.endsWith('.csv')) {
      throw new BadRequestException('File must be a CSV file');
    }

    const skip = skipDuplicates === 'false' ? false : true;

    return this.usersImportService.importUsersFromCsv(file.buffer, campaignId, skip, importedBy);
  }
}


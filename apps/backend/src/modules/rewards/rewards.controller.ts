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
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { RewardsService } from './rewards.service';
import { CreateRewardDto, UpdateRewardDto, UpdateClaimDto } from './dto';
import { ClaimStatus } from '@prisma/client';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
// import { RolesGuard } from '../auth/guards/roles.guard';
// import { Roles } from '../auth/decorators/roles.decorator';
// import { Role } from '@prisma/client';

@ApiTags('Rewards')
@ApiBearerAuth()
// @UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campaigns/:campaignId/rewards')
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo premio' })
  @ApiResponse({ status: 201, description: 'Premio creado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  // @Roles(Role.CAMPAIGN_ADMIN, Role.COMANDO_CENTRAL)
  create(
    @Param('campaignId') campaignId: string,
    @Body() createRewardDto: CreateRewardDto,
  ) {
    return this.rewardsService.create(campaignId, createRewardDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos los premios' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Lista de premios' })
  findAll(
    @Param('campaignId') campaignId: string,
    @Query('includeInactive') includeInactive?: boolean,
  ) {
    return this.rewardsService.findAll(campaignId, includeInactive);
  }

  @Get('available')
  @ApiOperation({ summary: 'Obtener premios disponibles para el usuario' })
  @ApiResponse({ status: 200, description: 'Lista de premios disponibles' })
  findAvailable(
    @Param('campaignId') campaignId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId || 'test-user-id';
    return this.rewardsService.findAvailable(campaignId, userId);
  }

  @Get('claims/my-claims')
  @ApiOperation({ summary: 'Obtener mis canjes de premios' })
  @ApiResponse({ status: 200, description: 'Historial de canjes' })
  getMyClaims(
    @Param('campaignId') campaignId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId || 'test-user-id';
    return this.rewardsService.getMyClaims(campaignId, userId);
  }

  @Get('claims')
  @ApiOperation({ summary: 'Obtener todos los canjes (admin)' })
  @ApiQuery({ name: 'status', required: false, enum: ClaimStatus })
  @ApiResponse({ status: 200, description: 'Lista de canjes' })
  // @Roles(Role.CAMPAIGN_ADMIN, Role.COMANDO_CENTRAL)
  getAllClaims(
    @Param('campaignId') campaignId: string,
    @Query('status') status?: ClaimStatus,
  ) {
    return this.rewardsService.getAllClaims(campaignId, status);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Resumen de premios y canjes de la campaña' })
  @ApiResponse({ status: 200, description: 'Estadísticas de premios' })
  getStats(@Param('campaignId') campaignId: string) {
    return this.rewardsService.getStats(campaignId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un premio por ID' })
  @ApiResponse({ status: 200, description: 'Premio encontrado' })
  @ApiResponse({ status: 404, description: 'Premio no encontrado' })
  findOne(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
  ) {
    return this.rewardsService.findOne(campaignId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un premio' })
  @ApiResponse({ status: 200, description: 'Premio actualizado' })
  @ApiResponse({ status: 404, description: 'Premio no encontrado' })
  // @Roles(Role.CAMPAIGN_ADMIN, Role.COMANDO_CENTRAL)
  update(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() updateRewardDto: UpdateRewardDto,
  ) {
    return this.rewardsService.update(campaignId, id, updateRewardDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un premio (soft delete)' })
  @ApiResponse({ status: 200, description: 'Premio eliminado' })
  @ApiResponse({ status: 404, description: 'Premio no encontrado' })
  // @Roles(Role.CAMPAIGN_ADMIN, Role.COMANDO_CENTRAL)
  remove(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
  ) {
    return this.rewardsService.remove(campaignId, id);
  }

  @Post(':id/claim')
  @ApiOperation({ summary: 'Canjear un premio' })
  @ApiResponse({ status: 201, description: 'Premio canjeado exitosamente' })
  @ApiResponse({ status: 400, description: 'Puntos insuficientes o premio no disponible' })
  @ApiResponse({ status: 404, description: 'Premio no encontrado' })
  claimReward(
    @Param('campaignId') campaignId: string,
    @Param('id') rewardId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId || 'test-user-id';
    return this.rewardsService.claimReward(campaignId, userId, rewardId);
  }

  @Patch('claims/:claimId')
  @ApiOperation({ summary: 'Actualizar estado de un canje (admin)' })
  @ApiResponse({ status: 200, description: 'Estado actualizado' })
  @ApiResponse({ status: 404, description: 'Canje no encontrado' })
  // @Roles(Role.CAMPAIGN_ADMIN, Role.COMANDO_CENTRAL)
  updateClaimStatus(
    @Param('campaignId') campaignId: string,
    @Param('claimId') claimId: string,
    @Body() updateClaimDto: UpdateClaimDto,
  ) {
    return this.rewardsService.updateClaimStatus(campaignId, claimId, updateClaimDto);
  }
}

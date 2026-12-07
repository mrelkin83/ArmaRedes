import {
  Controller,
  Get,
  Param,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PointsService } from './services/points.service';
import { RanksService } from './services/ranks.service';
import { BadgesService } from './services/badges.service';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
import { MissionsService, MissionsResponse } from './services/missions.service';
import { ProgressionService } from './services/progression.service';
import { ProgressResponseDto } from './dto/progress-response.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';

@ApiTags('Gamification')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('campaigns/:campaignId/gamification')
export class GamificationController {
  constructor(
    private pointsService: PointsService,
    private ranksService: RanksService,
    private badgesService: BadgesService,
    private missionsService: MissionsService,
    private progressionService: ProgressionService
  ) {}

  /** Obtiene el id del usuario autenticado o lanza 401. */
  private getUserId(req: any): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('Usuario no autenticado');
    }
    return userId;
  }

  // ============ PROGRESS & MISSIONS ============

  @Get('progress')
  @ApiOperation({ summary: 'Resumen de progreso: puntos, rango, siguiente rango y racha' })
  @ApiResponse({ status: 200, description: 'Progreso del usuario' })
  async getProgress(@Request() req: any): Promise<ProgressResponseDto> {
    return this.progressionService.getProgress(this.getUserId(req));
  }

  @Get('missions')
  @ApiOperation({ summary: 'Misiones diarias y semanales del usuario con su progreso' })
  @ApiResponse({ status: 200, description: 'Misiones del periodo actual' })
  async getMissions(
    @Request() req: any,
    @Param('campaignId') campaignId: string
  ): Promise<MissionsResponse> {
    return this.missionsService.getUserMissions(this.getUserId(req), campaignId);
  }

  // ============ PROFILE ============

  @Get('profile')
  @ApiOperation({ summary: 'Obtener perfil de gamificación del usuario actual' })
  @ApiResponse({ status: 200, description: 'Perfil de gamificación' })
  async getProfile(@Request() req: any) {
    const userId = this.getUserId(req);

    const [pointsStats, rankProgress, userBadges, badgeProgress] = await Promise.all([
      this.pointsService.getUserPointsStats(userId),
      this.ranksService.getRankProgress(userId),
      this.badgesService.getUserBadges(userId),
      this.badgesService.getBadgeProgress(userId),
    ]);

    return {
      points: pointsStats,
      rank: rankProgress,
      badges: userBadges,
      badgeProgress: badgeProgress.slice(0, 5), // Top 5 próximas insignias
    };
  }

  // ============ POINTS ============

  @Get('points/history')
  @ApiOperation({ summary: 'Obtener historial de puntos' })
  @ApiResponse({ status: 200, description: 'Historial de transacciones' })
  async getPointsHistory(
    @Request() req: any,
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number,
    @Query('offset', new OptionalIntPipe({ min: 0 })) offset?: number
  ) {
    const userId = this.getUserId(req);
    return this.pointsService.getTransactionHistory(userId, limit, offset);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Obtener tabla de posiciones' })
  @ApiResponse({ status: 200, description: 'Top usuarios por puntos' })
  async getLeaderboard(
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number,
    @Query('territoryId') territoryId?: string
  ) {
    return this.pointsService.getLeaderboard(limit, territoryId);
  }

  @Get('ranking')
  @ApiOperation({ summary: 'Obtener posición del usuario en el leaderboard' })
  @ApiResponse({ status: 200, description: 'Posición del usuario' })
  async getUserRanking(@Request() req: any, @Query('territoryId') territoryId?: string) {
    const userId = this.getUserId(req);
    return this.pointsService.getUserRanking(userId, territoryId);
  }

  // ============ RANKS ============

  @Get('ranks')
  @ApiOperation({ summary: 'Obtener todos los rangos' })
  @ApiResponse({ status: 200, description: 'Lista de rangos' })
  async getAllRanks() {
    return this.ranksService.getAllRanks();
  }

  @Get('ranks/distribution')
  @ApiOperation({ summary: 'Obtener distribución de usuarios por rango' })
  @ApiResponse({ status: 200, description: 'Distribución de rangos' })
  async getRankDistribution() {
    return this.ranksService.getRankDistribution();
  }

  @Get('ranks/:rankId/users')
  @ApiOperation({ summary: 'Obtener usuarios de un rango específico' })
  @ApiResponse({ status: 200, description: 'Usuarios del rango' })
  async getUsersByRank(
    @Param('rankId') rankId: string,
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number
  ) {
    return this.ranksService.getUsersByRank(rankId, limit);
  }

  // ============ BADGES ============

  @Get('badges')
  @ApiOperation({ summary: 'Obtener todas las insignias disponibles' })
  @ApiResponse({ status: 200, description: 'Lista de insignias' })
  async getAllBadges() {
    return this.badgesService.getAllBadges();
  }

  @Get('badges/stats')
  @ApiOperation({ summary: 'Obtener estadísticas de insignias' })
  @ApiResponse({ status: 200, description: 'Estadísticas de insignias' })
  async getBadgeStats() {
    return this.badgesService.getBadgeStats();
  }

  @Get('badges/my-badges')
  @ApiOperation({ summary: 'Obtener insignias del usuario actual' })
  @ApiResponse({ status: 200, description: 'Insignias del usuario' })
  async getMyBadges(@Request() req: any) {
    const userId = this.getUserId(req);
    return this.badgesService.getUserBadges(userId);
  }

  @Get('badges/progress')
  @ApiOperation({ summary: 'Obtener progreso hacia insignias' })
  @ApiResponse({ status: 200, description: 'Progreso de insignias' })
  async getBadgeProgress(@Request() req: any) {
    const userId = this.getUserId(req);
    return this.badgesService.getBadgeProgress(userId);
  }
}

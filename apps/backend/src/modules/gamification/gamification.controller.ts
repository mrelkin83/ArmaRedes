import { Controller, Get, Param, Query, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PointsService } from './services/points.service';
import { RanksService } from './services/ranks.service';
import { BadgesService } from './services/badges.service';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
// import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Gamification')
@ApiBearerAuth()
// @UseGuards(JwtAuthGuard)
@Controller('campaigns/:campaignId/gamification')
export class GamificationController {
  constructor(
    private pointsService: PointsService,
    private ranksService: RanksService,
    private badgesService: BadgesService,
  ) {}

  // ============ PROFILE ============

  @Get('profile')
  @ApiOperation({ summary: 'Obtener perfil de gamificación del usuario actual' })
  @ApiResponse({ status: 200, description: 'Perfil de gamificación' })
  async getProfile(@Request() req: any) {
    const userId = req.user?.userId || 'test-user-id';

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
    @Query('offset', new OptionalIntPipe({ min: 0 })) offset?: number,
  ) {
    const userId = req.user?.userId || 'test-user-id';
    return this.pointsService.getTransactionHistory(userId, limit, offset);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Obtener tabla de posiciones' })
  @ApiResponse({ status: 200, description: 'Top usuarios por puntos' })
  async getLeaderboard(
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number,
    @Query('territoryId') territoryId?: string,
  ) {
    return this.pointsService.getLeaderboard(limit, territoryId);
  }

  @Get('ranking')
  @ApiOperation({ summary: 'Obtener posición del usuario en el leaderboard' })
  @ApiResponse({ status: 200, description: 'Posición del usuario' })
  async getUserRanking(
    @Request() req: any,
    @Query('territoryId') territoryId?: string,
  ) {
    const userId = req.user?.userId || 'test-user-id';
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
    @Query('limit', new OptionalIntPipe({ min: 1, max: 200 })) limit?: number,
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
    const userId = req.user?.userId || 'test-user-id';
    return this.badgesService.getUserBadges(userId);
  }

  @Get('badges/progress')
  @ApiOperation({ summary: 'Obtener progreso hacia insignias' })
  @ApiResponse({ status: 200, description: 'Progreso de insignias' })
  async getBadgeProgress(@Request() req: any) {
    const userId = req.user?.userId || 'test-user-id';
    return this.badgesService.getBadgeProgress(userId);
  }
}

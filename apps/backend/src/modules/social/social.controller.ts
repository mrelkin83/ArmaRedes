import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
import { FeedScope, FeedService } from './feed.service';
import { LeaguesService } from './leagues.service';
import { CreateAnnouncementDto, ToggleReactionDto } from './dto/social.dto';

@ApiTags('Social')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('campaigns/:campaignId/social')
export class SocialController {
  constructor(
    private feedService: FeedService,
    private leaguesService: LeaguesService
  ) {}

  private getUserId(req: any): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('Usuario no autenticado');
    }
    return userId;
  }

  @Get('feed')
  @ApiOperation({ summary: 'Feed de comunidad (mi red o toda la campaña)' })
  async getFeed(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Query('scope') scope?: string,
    @Query('cursor') cursor?: string,
    @Query('limit', new OptionalIntPipe({ min: 1, max: 50 })) limit?: number
  ) {
    const safeScope: FeedScope = scope === 'campaign' ? 'campaign' : 'network';
    return this.feedService.list(
      this.getUserId(req),
      campaignId,
      safeScope,
      cursor || undefined,
      limit ?? 20
    );
  }

  @Post('feed/announcements')
  @Roles('CAMPAIGN_ADMIN', 'COMANDO_CENTRAL')
  @Throttle({ medium: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Publicar un anuncio del Comando' })
  async createAnnouncement(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Body() dto: CreateAnnouncementDto
  ) {
    return this.feedService.createAnnouncement(
      this.getUserId(req),
      campaignId,
      dto.text,
      dto.pinHours ?? 0
    );
  }

  @Post('feed/:id/reactions')
  @HttpCode(200)
  @Throttle({ short: { limit: 5, ttl: 1000 }, medium: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'Alternar una reacción en una publicación' })
  async toggleReaction(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() dto: ToggleReactionDto
  ) {
    return this.feedService.toggleReaction(this.getUserId(req), campaignId, id, dto.type);
  }

  @Delete('feed/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar una publicación (admins o autor del anuncio)' })
  async remove(
    @Request() req: any,
    @Param('campaignId') campaignId: string,
    @Param('id') id: string
  ): Promise<void> {
    await this.feedService.remove(this.getUserId(req), req.user?.role, campaignId, id);
  }

  @Get('leagues/me')
  @ApiOperation({ summary: 'Liga semanal del usuario' })
  async getMyLeague(@Request() req: any) {
    return this.leaguesService.getMyLeague(this.getUserId(req));
  }

  @Get('leagues/teams')
  @ApiOperation({ summary: 'Ranking semanal de equipos' })
  async getTeams(@Request() req: any) {
    return this.leaguesService.getTeams(this.getUserId(req));
  }
}

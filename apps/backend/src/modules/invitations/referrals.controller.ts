import { Controller, Get, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { TenantGuard } from '@/common/guards/tenant.guard';
import { ReferralsService } from './referrals.service';

/** Enlace de invitación personal del usuario autenticado. */
@ApiTags('Invitations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('campaigns/:campaignId/invitations')
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  private getUserId(req: any): string {
    const userId = req.user?.userId;
    if (!userId) throw new UnauthorizedException('Usuario no autenticado');
    return userId;
  }

  @Get('my-link')
  @ApiOperation({ summary: 'Enlace de invitación personal y reutilizable' })
  async getMyLink(@Req() req: any) {
    return this.referralsService.getOrCreateLink(req.params.campaignId, this.getUserId(req));
  }

  @Get('my-link/stats')
  @ApiOperation({ summary: 'Personas que se unieron con el enlace personal' })
  async getMyLinkStats(@Req() req: any) {
    return this.referralsService.getStats(this.getUserId(req));
  }
}

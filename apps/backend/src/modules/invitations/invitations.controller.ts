import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Patch,
} from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { CreateWhatsAppInvitationDto } from './dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { InvitationChannel, InvitationStatus } from '@prisma/client';
import { ROLES } from '@/shared/constants/permissions';

@Controller('invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  /**
   * 🔴 CONTRATO TÉCNICO: Endpoint principal de WhatsApp
   * Crea invitación genealógica con enlace único y QR
   */
  @Post('whatsapp')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  async createWhatsAppInvitation(
    @Req() req: any,
    @Body() dto: CreateWhatsAppInvitationDto,
  ) {
    const { campaignId, userId } = req.user;
    return this.invitationsService.createWhatsAppInvitation(campaignId, userId, dto);
  }

  /**
   * Obtener invitaciones del usuario
   */
  @Get('my-invitations')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  async getMyInvitations(
    @Req() req: any,
    @Query('status') status?: InvitationStatus,
    @Query('channel') channel?: InvitationChannel,
  ) {
    const { campaignId, userId } = req.user;
    return this.invitationsService.getUserInvitations(campaignId, userId, {
      status,
      channel,
    });
  }

  /**
   * Obtener invitación por token (público para registro)
   */
  @Get('token/:token')
  @Public()
  async getInvitationByToken(
    @Param('token') token: string,
    @Query('campaignId') campaignId: string,
  ) {
    return this.invitationsService.getInvitationByToken(campaignId, token);
  }

  /**
   * Revocar invitación
   */
  @Patch(':id/revoke')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  async revokeInvitation(@Req() req: any, @Param('id') invitationId: string) {
    const { campaignId, userId } = req.user;
    return this.invitationsService.revokeInvitation(campaignId, invitationId, userId);
  }
}

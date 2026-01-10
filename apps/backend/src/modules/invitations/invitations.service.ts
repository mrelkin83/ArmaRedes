import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateWhatsAppInvitationDto } from './dto';
import { InvitationChannel, InvitationStatus } from '@prisma/client';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';

@Injectable()
export class InvitationsService {
  constructor(private prisma: PrismaService) {}

  /**
   * 🔴 CONTRATO TÉCNICO: Crear invitación por WhatsApp
   * El enlace generado establece la genealogía de forma INMUTABLE
   */
  async createWhatsAppInvitation(
    campaignId: string,
    inviterId: string,
    dto: CreateWhatsAppInvitationDto,
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Verificar que el invitador existe y está activo
      const inviter = await this.prisma.user.findUnique({
        where: { id: inviterId },
        select: { id: true, fullName: true, status: true },
      });

      if (!inviter || inviter.status !== 'ACTIVE') {
        throw new BadRequestException('Inviter not found or inactive');
      }

      // Generar token único criptográfico
      const token = this.generateSecureToken();
      const uniqueLink = `${process.env.NEXT_PUBLIC_APP_URL || 'https://app.armaredes.com'}/join/${token}`;

      // Generar QR code
      const qrCode = await this.generateQRCode(uniqueLink);

      // Mensaje por defecto o personalizado
      const defaultMessage = `¡Hola! ${inviter.fullName} te invita a unirte a nuestra red.

📱 Regístrate aquí: ${uniqueLink}

Este enlace es personal y te conecta directamente con ${inviter.fullName}.

¡Únete y comienza a hacer la diferencia!`;

      const message = dto.customMessage || defaultMessage;

      // Crear invitación en BD
      const invitation = await this.prisma.invitation.create({
        data: {
          inviterId,
          channel: InvitationChannel.WHATSAPP,
          uniqueLink: token, // Guardamos solo el token
          qrCode,
          message,
          status: InvitationStatus.PENDING,
          expiresAt: dto.expiresAt || this.getDefaultExpiration(),
        },
        include: {
          inviter: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },
      });

      // URL de WhatsApp con mensaje prellenado
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

      return {
        invitation: {
          ...invitation,
          fullLink: uniqueLink,
        },
        whatsappUrl,
        qrCode,
        message,
      };
    });
  }

  /**
   * Aceptar invitación y establecer genealogía
   */
  async acceptInvitation(campaignId: string, token: string, acceptedByUserId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Buscar invitación
      const invitation = await this.prisma.invitation.findUnique({
        where: { uniqueLink: token },
        include: {
          inviter: {
            select: { id: true, fullName: true },
          },
        },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      // Validaciones
      if (invitation.status !== InvitationStatus.PENDING) {
        throw new BadRequestException(`Invitation already ${invitation.status.toLowerCase()}`);
      }

      if (invitation.expiresAt && new Date() > invitation.expiresAt) {
        await this.prisma.invitation.update({
          where: { id: invitation.id },
          data: { status: InvitationStatus.EXPIRED },
        });
        throw new BadRequestException('Invitation has expired');
      }

      // Marcar como aceptada
      const updated = await this.prisma.invitation.update({
        where: { id: invitation.id },
        data: {
          status: InvitationStatus.ACCEPTED,
          acceptedByUserId,
          acceptedAt: new Date(),
        },
        include: {
          inviter: true,
          acceptedBy: true,
        },
      });

      return {
        invitation: updated,
        genealogy: {
          parentId: invitation.inviterId,
          parent: invitation.inviter,
        },
      };
    });
  }

  /**
   * Obtener invitaciones del usuario
   */
  async getUserInvitations(
    campaignId: string,
    userId: string,
    filters?: { status?: InvitationStatus; channel?: InvitationChannel },
  ) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const where: any = { inviterId: userId };

      if (filters?.status) {
        where.status = filters.status;
      }

      if (filters?.channel) {
        where.channel = filters.channel;
      }

      const invitations = await this.prisma.invitation.findMany({
        where,
        include: {
          acceptedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Estadísticas
      const stats = {
        total: invitations.length,
        pending: invitations.filter((i) => i.status === InvitationStatus.PENDING).length,
        accepted: invitations.filter((i) => i.status === InvitationStatus.ACCEPTED).length,
        expired: invitations.filter((i) => i.status === InvitationStatus.EXPIRED).length,
        conversionRate:
          invitations.length > 0
            ? (invitations.filter((i) => i.status === InvitationStatus.ACCEPTED).length /
                invitations.length) *
              100
            : 0,
      };

      return {
        invitations: invitations.map((inv) => ({
          ...inv,
          fullLink: `${process.env.NEXT_PUBLIC_APP_URL || 'https://app.armaredes.com'}/join/${inv.uniqueLink}`,
        })),
        stats,
      };
    });
  }

  /**
   * Obtener invitación por token
   */
  async getInvitationByToken(campaignId: string, token: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const invitation = await this.prisma.invitation.findUnique({
        where: { uniqueLink: token },
        include: {
          inviter: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      // Check if expired
      if (invitation.expiresAt && new Date() > invitation.expiresAt) {
        if (invitation.status === InvitationStatus.PENDING) {
          await this.prisma.invitation.update({
            where: { id: invitation.id },
            data: { status: InvitationStatus.EXPIRED },
          });
        }
        throw new BadRequestException('Invitation has expired');
      }

      return invitation;
    });
  }

  /**
   * Revocar invitación
   */
  async revokeInvitation(campaignId: string, invitationId: string, revokerId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const invitation = await this.prisma.invitation.findUnique({
        where: { id: invitationId },
      });

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      // Solo el invitador puede revocar
      if (invitation.inviterId !== revokerId) {
        throw new BadRequestException('Only the inviter can revoke this invitation');
      }

      if (invitation.status !== InvitationStatus.PENDING) {
        throw new BadRequestException('Can only revoke pending invitations');
      }

      return this.prisma.invitation.update({
        where: { id: invitationId },
        data: { status: InvitationStatus.REVOKED },
      });
    });
  }

  // ============================================================================
  // PRIVATE HELPERS
  // ============================================================================

  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('base64url');
  }

  private async generateQRCode(text: string): Promise<string> {
    try {
      return await QRCode.toDataURL(text, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 300,
        margin: 2,
      });
    } catch (error) {
      console.error('QR generation failed:', error);
      return '';
    }
  }

  private getDefaultExpiration(): Date {
    // Por defecto: 30 días
    const expiration = new Date();
    expiration.setDate(expiration.getDate() + 30);
    return expiration;
  }
}

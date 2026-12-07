import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, Role } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuthService } from '@/modules/auth/auth.service';
import { NotificationsGateway } from '@/modules/notifications/notifications.gateway';
import { FeedService } from '@/modules/social/feed.service';
import { ReferralRegisterDto } from './dto';

const CODE_LENGTH = 10;
const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_PATTERN = new RegExp(`^[0-9A-Za-z]{${CODE_LENGTH}}$`);
const MAX_GENERATION_ATTEMPTS = 5;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface ReferralLink {
  code: string;
  url: string;
}

export interface ReferralPublicInfo {
  inviterFirstName: string;
  campaignName: string;
  campaignId: string;
}

/**
 * Enlace de invitación personal y reutilizable: cada usuario tiene un
 * `referralCode` fijo; quien se registra con él queda reclutado por su dueño
 * (misma lógica de jerarquía/closure que el registro con invitación).
 */
@Injectable()
export class ReferralsService {
  private readonly logger = new Logger(ReferralsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly gateway: NotificationsGateway,
    private readonly feedService: FeedService
  ) {}

  /** Código aleatorio de 10 caracteres base62 (~59 bits), no adivinable. */
  generateCode(): string {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
    }
    return code;
  }

  isValidCode(code: string): boolean {
    return typeof code === 'string' && CODE_PATTERN.test(code);
  }

  buildUrl(code: string): string {
    const base = (
      this.config.get<string>('FRONTEND_URL') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');
    return `${base}/i/${code}`;
  }

  /** Devuelve el enlace del usuario, generando el código la primera vez. */
  async getOrCreateLink(campaignId: string, userId: string): Promise<ReferralLink> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, referralCode: true, status: true },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (user.referralCode) {
      return { code: user.referralCode, url: this.buildUrl(user.referralCode) };
    }

    for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
      const code = this.generateCode();
      try {
        // updateMany con referralCode null evita pisar un código creado en paralelo.
        const { count } = await this.prisma.user.updateMany({
          where: { id: userId, referralCode: null },
          data: { referralCode: code, referralCampaignId: campaignId },
        });
        if (count === 0) {
          const current = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { referralCode: true },
          });
          if (current?.referralCode) {
            return { code: current.referralCode, url: this.buildUrl(current.referralCode) };
          }
          continue;
        }
        return { code, url: this.buildUrl(code) };
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          continue; // colisión con el código de otro usuario: reintentar
        }
        throw error;
      }
    }

    throw new ConflictException('No se pudo generar tu enlace, inténtalo de nuevo');
  }

  async getStats(userId: string): Promise<{ joined: number; joinedThisWeek: number }> {
    const base: Prisma.UserWhereInput = {
      recruitedBy: userId,
      metadata: { path: ['viaReferral'], equals: true },
    };
    const [joined, joinedThisWeek] = await Promise.all([
      this.prisma.user.count({ where: base }),
      this.prisma.user.count({
        where: { ...base, createdAt: { gte: new Date(Date.now() - WEEK_MS) } },
      }),
    ]);
    return { joined, joinedThisWeek };
  }

  /** Información mínima y no sensible para la página pública de invitación. */
  async getPublicInfo(code: string): Promise<ReferralPublicInfo> {
    const inviter = await this.findInviter(code);
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: inviter.referralCampaignId as string },
      select: { id: true, name: true },
    });
    if (!campaign) throw new NotFoundException('Invitación no encontrada');

    return {
      inviterFirstName: this.firstName(inviter.fullName),
      campaignName: campaign.name,
      campaignId: campaign.id,
    };
  }

  /** Registra a un invitado como ACTIVISTA reclutado por el dueño del código. */
  async register(code: string, dto: ReferralRegisterDto) {
    if (dto.acceptsDataPolicy !== true) {
      throw new BadRequestException(
        'Debes autorizar el tratamiento de tus datos personales para continuar'
      );
    }

    const inviter = await this.findInviter(code);
    const campaignId = inviter.referralCampaignId as string;
    const acceptedAt = new Date();

    // El correo es opcional en el formulario, pero la cuenta lo requiere único.
    const email =
      dto.email?.toLowerCase() ||
      `${dto.documentNumber.toLowerCase()}@sin-correo.armaredes.invalid`;

    let result: Awaited<ReturnType<AuthService['register']>>;
    try {
      result = await this.authService.register({
        email,
        phone: dto.phone,
        password: dto.password,
        fullName: dto.fullName,
        documentType: dto.documentType || 'CC',
        documentNumber: dto.documentNumber,
        role: Role.ACTIVISTA,
        recruitedBy: inviter.id,
        campaignId,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new ConflictException(
          'Ya existe una cuenta con ese correo, celular o documento. Inicia sesión.'
        );
      }
      throw error;
    }

    // Constancia de la autorización (Ley 1581) y origen del registro.
    try {
      await this.prisma.user.update({
        where: { id: result.user.id },
        data: {
          metadata: {
            viaReferral: true,
            referralCode: code,
            dataPolicyAcceptedAt: acceptedAt.toISOString(),
          },
        },
      });
    } catch (error: any) {
      this.logger.error(`No se pudo guardar la constancia de registro: ${error?.message}`);
    }

    const memberName = this.firstName(dto.fullName);
    try {
      this.gateway.emitToUser(inviter.id, 'referral:joined', { name: memberName });
    } catch (error: any) {
      this.logger.warn(`No se pudo notificar al invitador: ${error?.message}`);
    }
    await this.feedService.publish(campaignId, result.user.id, 'NEW_MEMBER', {
      memberName,
      inviterId: inviter.id,
    });

    return result;
  }

  private async findInviter(code: string) {
    if (!this.isValidCode(code)) throw new NotFoundException('Invitación no encontrada');

    const inviter = await this.prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true, fullName: true, status: true, referralCampaignId: true },
    });

    if (!inviter || inviter.status !== 'ACTIVE' || !inviter.referralCampaignId) {
      throw new NotFoundException('Invitación no encontrada');
    }
    return inviter;
  }

  private firstName(fullName: string): string {
    return (fullName || '').trim().split(/\s+/)[0] || '';
  }
}

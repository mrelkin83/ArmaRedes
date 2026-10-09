import { randomUUID } from 'crypto';
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { RedisService } from '@/database/redis/redis.service';
import { LoginDto, RegisterDto } from './dto';
import { JwtPayload, AuthResponse, AuthTokens } from './interfaces/jwt-payload.interface';
import { getRolePermissions } from '@/shared/constants/permissions';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private redisService: RedisService,
  ) {}

  /**
   * Login user (Campaign user or SuperAdmin)
   */
  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const { email, password, campaignId } = loginDto;

    // Check if SuperAdmin login
    if (!campaignId) {
      return this.loginSuperAdmin(email, password);
    }

    // Campaign user login
    return this.loginCampaignUser(email, password, campaignId);
  }

  /**
   * Login SuperAdmin
   */
  private async loginSuperAdmin(email: string, password: string): Promise<AuthResponse> {
    const superAdmin = await this.prisma.superAdminUser.findUnique({
      where: { email },
    });

    if (!superAdmin || !superAdmin.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, superAdmin.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens({
      sub: superAdmin.id,
      email: superAdmin.email,
      role: 'SUPER_ADMIN',
      permissions: ['*'], // SuperAdmin has all permissions
    });

    // Store refresh token in Redis
    await this.storeRefreshToken(superAdmin.id, tokens.refreshToken);

    return {
      ...tokens,
      user: {
        id: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.name,
        role: 'SUPER_ADMIN',
      },
    };
  }

  /**
   * Login Campaign User
   */
  private async loginCampaignUser(
    email: string,
    password: string,
    campaignId: string,
  ): Promise<AuthResponse> {
    // Verify campaign exists
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign || campaign.status !== 'ACTIVE') {
      throw new UnauthorizedException('Campaign not found or inactive');
    }

    // Query user from campaign schema using safe table reference
    const usersTable = await this.tenantSchema.tableRef(campaign.id, 'users');
    const users = await this.prisma.$queryRaw<any[]>(
      Prisma.sql`SELECT * FROM ${usersTable} WHERE "email" = ${email} LIMIT 1`
    );

    const user = users[0];

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const permissions = getRolePermissions(user.role);

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      campaignId: campaign.id,
      role: user.role,
      permissions,
    });

    // Store refresh token
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    // Update last active using safe table reference
    await this.prisma.$executeRaw(
      Prisma.sql`UPDATE ${usersTable} SET "lastActiveAt" = NOW() WHERE "id" = ${user.id}`
    );

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        campaignId: campaign.id,
      },
    };
  }

  /**
   * Register new campaign user
   * 🔴 CONTRATO TÉCNICO: Acepta invitationToken para establecer genealogía inmutable
   */
  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const { email, phone, password, campaignId, invitationToken, ...userData } = registerDto;

    // Verify campaign exists
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new ConflictException('Campaign not found');
    }

    // Check if user already exists using safe table reference
    const usersTable = await this.tenantSchema.tableRef(campaign.id, 'users');
    const existingUsers = await this.prisma.$queryRaw<any[]>(
      Prisma.sql`
        SELECT * FROM ${usersTable}
        WHERE "email" = ${email}
          OR "phone" = ${phone}
          OR "documentNumber" = ${userData.documentNumber}
        LIMIT 1
      `
    );

    const existingUser = existingUsers[0];

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // 🔴 CONTRATO TÉCNICO: Validar token de invitación si se proporciona
    let recruitedBy = userData.recruitedBy;
    let invitationId: string | undefined;

    if (invitationToken) {
      try {
        // Buscar invitación por token
        const invitation = await this.prisma.invitation.findFirst({
          where: {
            uniqueLink: invitationToken,
            status: 'PENDING',
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: new Date() } },
            ],
          },
        });

        if (invitation) {
          // 🔴 ESTABLECER GENEALOGÍA INMUTABLE
          recruitedBy = invitation.inviterId;
          invitationId = invitation.id;
          this.logger.log(`✅ Invitación válida: ${invitationToken} → recruitedBy: ${recruitedBy}`);
        } else {
          this.logger.warn(`⚠️ Token de invitación inválido o expirado: ${invitationToken}`);
        }
      } catch (error) {
        this.logger.error('Error al validar token de invitación:', error);
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // El nivel jerárquico es el del reclutador + 1. Antes se fijaba siempre a
    // 1, lo que aplanaba el árbol a partir del segundo nivel.
    let hierarchyLevel = 0;

    if (recruitedBy) {
      const recruiters = await this.prisma.$queryRaw<any[]>(
        Prisma.sql`
          SELECT "hierarchyLevel" FROM ${usersTable}
          WHERE "id" = ${recruitedBy} LIMIT 1
        `,
      );

      if (!recruiters[0]) {
        throw new ConflictException('Recruiter not found in this campaign');
      }

      hierarchyLevel = Number(recruiters[0].hierarchyLevel ?? 0) + 1;
    }

    // La columna "id" es TEXT NOT NULL sin default en la base de datos (Prisma
    // genera el cuid en el cliente), así que hay que proporcionarlo aquí.
    const users = await this.prisma.$queryRaw<any[]>(
      Prisma.sql`
        INSERT INTO ${usersTable} (
          "id", "email", "phone", "password", "fullName", "documentType", "documentNumber",
          "role", "recruitedBy", "hierarchyLevel", "points", "status", "createdAt", "updatedAt"
        ) VALUES (
          ${randomUUID()}, ${email}, ${phone}, ${hashedPassword},
          ${userData.fullName}, ${userData.documentType}, ${userData.documentNumber},
          ${userData.role}::"Role", ${recruitedBy || null}, ${hierarchyLevel}, 0, 'ACTIVE', NOW(), NOW()
        )
        RETURNING *
      `
    );

    const user = users[0];

    // If recruited by someone, create hierarchy closure entries
    if (recruitedBy) {
      await this.createHierarchyClosures(campaign.id, user.id, recruitedBy);
    }

    // 🔴 MARCAR INVITACIÓN COMO ACEPTADA
    if (invitationId) {
      try {
        await this.prisma.invitation.update({
          where: { id: invitationId },
          data: {
            status: 'ACCEPTED',
            acceptedAt: new Date(),
          },
        });
        this.logger.log(`✅ Invitación ${invitationId} marcada como ACCEPTED`);
      } catch (error) {
        this.logger.error('Error al actualizar invitación:', error);
      }
    }

    const permissions = getRolePermissions(user.role);

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      campaignId: campaign.id,
      role: user.role,
      permissions,
    });

    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        campaignId: campaign.id,
      },
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      // Verify refresh token in Redis
      const storedToken = await this.redisService.getRefreshToken(payload.sub);
      if (!storedToken || storedToken !== refreshToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new tokens
      const tokens = await this.generateTokens({
        sub: payload.sub,
        email: payload.email,
        campaignId: payload.campaignId,
        role: payload.role,
        permissions: payload.permissions,
      });

      // Update refresh token in Redis
      await this.storeRefreshToken(payload.sub, tokens.refreshToken);

      return tokens;
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Logout user
   */
  async logout(userId: string): Promise<void> {
    await this.redisService.deleteRefreshToken(userId);
  }

  /**
   * Generate JWT tokens (access + refresh)
   */
  private async generateTokens(payload: Omit<JwtPayload, 'type'>): Promise<AuthTokens> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...payload, type: 'access' },
        {
          secret: this.configService.get<string>('jwt.secret'),
          expiresIn: this.configService.get<string>('jwt.expiresIn'),
        },
      ),
      this.jwtService.signAsync(
        { ...payload, type: 'refresh' },
        {
          secret: this.configService.get<string>('jwt.refreshSecret'),
          expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  /**
   * Store refresh token in Redis
   */
  private async storeRefreshToken(userId: string, token: string): Promise<void> {
    try {
      const ttl = 7 * 24 * 60 * 60; // 7 days in seconds
      await this.redisService.setRefreshToken(userId, token, ttl);
    } catch (error) {
      this.logger.warn('⚠️ Failed to store refresh token in Redis (Redis unavailable)');
      // Continue without Redis - refresh tokens won't work but login will
    }
  }

  /**
   * Create hierarchy closure entries for new user
   */
  private async createHierarchyClosures(
    campaignId: string,
    userId: string,
    recruiterId: string,
  ): Promise<void> {
    const hierarchyTable = await this.tenantSchema.tableRef(
      campaignId,
      'user_hierarchy_closure',
    );

    // Self-reference (depth 0) using safe table reference
    await this.prisma.$executeRaw(
      Prisma.sql`
        INSERT INTO ${hierarchyTable} ("ancestorId", "descendantId", "depth")
        VALUES (${userId}, ${userId}, 0)
        ON CONFLICT DO NOTHING
      `
    );

    // Get all ancestors of the recruiter using safe table reference
    const recruiterAncestors = await this.prisma.$queryRaw<any[]>(
      Prisma.sql`
        SELECT * FROM ${hierarchyTable}
        WHERE "descendantId" = ${recruiterId}
      `
    );

    // Create closure entries for all ancestors using safe table reference
    for (const ancestor of recruiterAncestors) {
      await this.prisma.$executeRaw(
        Prisma.sql`
          INSERT INTO ${hierarchyTable} ("ancestorId", "descendantId", "depth")
          VALUES (${ancestor.ancestorId}, ${userId}, ${ancestor.depth + 1})
          ON CONFLICT DO NOTHING
        `
      );
    }
  }

  /**
   * Validate user by ID (used by JWT strategy)
   */
  async validateUser(userId: string, campaignId?: string) {
    if (!campaignId) {
      // SuperAdmin
      return this.prisma.superAdminUser.findUnique({
        where: { id: userId },
      });
    }

    // Campaign user
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      return null;
    }

    // Get user using safe table reference
    const usersTable = await this.tenantSchema.tableRef(campaign.id, 'users');
    const users = await this.prisma.$queryRaw<any[]>(
      Prisma.sql`SELECT * FROM ${usersTable} WHERE "id" = ${userId} LIMIT 1`
    );

    return users[0] || null;
  }
}

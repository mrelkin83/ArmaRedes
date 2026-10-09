import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { RedisService } from '@/database/redis/redis.service';
import { LoginDto, RegisterDto } from './dto';

describe('AuthService', () => {
  let service: AuthService;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let redisService: RedisService;
  let configService: ConfigService;

  const mockPrismaService = {
    superAdminUser: {
      findUnique: jest.fn(),
    },
    campaign: {
      findUnique: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    signAsync: jest.fn(),
    verify: jest.fn(),
  };

  const mockRedisService = {
    storeRefreshToken: jest.fn(),
    getRefreshToken: jest.fn(),
    deleteRefreshToken: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config: Record<string, any> = {
        'jwt.secret': 'test-secret',
        'jwt.expiresIn': '15m',
        'jwt.refreshSecret': 'test-refresh-secret',
        'jwt.refreshExpiresIn': '7d',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        {
          provide: TenantSchemaService,
          useValue: {
            getSchemaName: jest.fn().mockResolvedValue('public'),
            tableRef: jest.fn().mockImplementation((_c, table) => require('@prisma/client').Prisma.raw(`"public"."${table}"`)),
          },
        },
        { provide: JwtService, useValue: mockJwtService },
        { provide: RedisService, useValue: mockRedisService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prismaService = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
    redisService = module.get<RedisService>(RedisService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    describe('SuperAdmin login', () => {
      const superAdminLoginDto: LoginDto = {
        email: 'admin@test.com',
        password: 'password123',
      };

      it('should successfully login a SuperAdmin with valid credentials', async () => {
        const hashedPassword = await bcrypt.hash('password123', 10);
        const superAdmin = {
          id: 'superadmin-1',
          email: 'admin@test.com',
          password: hashedPassword,
          name: 'Super Admin',
          isActive: true,
        };

        mockPrismaService.superAdminUser.findUnique.mockResolvedValue(superAdmin);
        mockJwtService.signAsync
          .mockResolvedValueOnce('access-token')
          .mockResolvedValueOnce('refresh-token');
        mockRedisService.storeRefreshToken.mockResolvedValue(undefined);

        const result = await service.login(superAdminLoginDto);

        expect(result).toHaveProperty('accessToken', 'access-token');
        expect(result).toHaveProperty('refreshToken', 'refresh-token');
        expect(result.user).toMatchObject({
          id: 'superadmin-1',
          email: 'admin@test.com',
          fullName: 'Super Admin',
          role: 'SUPER_ADMIN',
        });
        expect(mockPrismaService.superAdminUser.findUnique).toHaveBeenCalledWith({
          where: { email: 'admin@test.com' },
        });
      });

      it('should throw UnauthorizedException if SuperAdmin not found', async () => {
        mockPrismaService.superAdminUser.findUnique.mockResolvedValue(null);

        await expect(service.login(superAdminLoginDto)).rejects.toThrow(UnauthorizedException);
      });

      it('should throw UnauthorizedException if SuperAdmin is inactive', async () => {
        const superAdmin = {
          id: 'superadmin-1',
          email: 'admin@test.com',
          password: 'hashed',
          name: 'Super Admin',
          isActive: false,
        };

        mockPrismaService.superAdminUser.findUnique.mockResolvedValue(superAdmin);

        await expect(service.login(superAdminLoginDto)).rejects.toThrow(UnauthorizedException);
      });

      it('should throw UnauthorizedException if password is invalid', async () => {
        const hashedPassword = await bcrypt.hash('differentPassword', 10);
        const superAdmin = {
          id: 'superadmin-1',
          email: 'admin@test.com',
          password: hashedPassword,
          name: 'Super Admin',
          isActive: true,
        };

        mockPrismaService.superAdminUser.findUnique.mockResolvedValue(superAdmin);

        await expect(service.login(superAdminLoginDto)).rejects.toThrow(UnauthorizedException);
      });
    });

    describe('Campaign user login', () => {
      const campaignLoginDto: LoginDto = {
        email: 'user@test.com',
        password: 'password123',
        campaignId: 'campaign-1',
      };

      it('should successfully login a campaign user with valid credentials', async () => {
        const hashedPassword = await bcrypt.hash('password123', 10);
        const campaign = {
          id: 'campaign-1',
          schemaName: 'camp_2024_test',
          status: 'ACTIVE',
        };
        const user = {
          id: 'user-1',
          email: 'user@test.com',
          password: hashedPassword,
          fullName: 'Test User',
          role: 'ACTIVISTA',
          status: 'ACTIVE',
        };

        mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
        mockPrismaService.$queryRaw.mockResolvedValue([user]);
        mockPrismaService.$executeRaw.mockResolvedValue(undefined);
        mockJwtService.signAsync
          .mockResolvedValueOnce('access-token')
          .mockResolvedValueOnce('refresh-token');
        mockRedisService.storeRefreshToken.mockResolvedValue(undefined);

        const result = await service.login(campaignLoginDto);

        expect(result).toHaveProperty('accessToken', 'access-token');
        expect(result).toHaveProperty('refreshToken', 'refresh-token');
        expect(result.user).toMatchObject({
          id: 'user-1',
          email: 'user@test.com',
          fullName: 'Test User',
          role: 'ACTIVISTA',
          campaignId: 'campaign-1',
        });
      });

      it('should throw UnauthorizedException if campaign not found', async () => {
        mockPrismaService.campaign.findUnique.mockResolvedValue(null);

        await expect(service.login(campaignLoginDto)).rejects.toThrow(UnauthorizedException);
      });

      it('should throw UnauthorizedException if campaign is not active', async () => {
        const campaign = {
          id: 'campaign-1',
          schemaName: 'camp_2024_test',
          status: 'PAUSED',
        };

        mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);

        await expect(service.login(campaignLoginDto)).rejects.toThrow(UnauthorizedException);
      });

      it('should throw UnauthorizedException if user not found in campaign', async () => {
        const campaign = {
          id: 'campaign-1',
          schemaName: 'camp_2024_test',
          status: 'ACTIVE',
        };

        mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
        mockPrismaService.$queryRaw.mockResolvedValue([]);

        await expect(service.login(campaignLoginDto)).rejects.toThrow(UnauthorizedException);
      });

      it('should throw UnauthorizedException if user is inactive', async () => {
        const campaign = {
          id: 'campaign-1',
          schemaName: 'camp_2024_test',
          status: 'ACTIVE',
        };
        const user = {
          id: 'user-1',
          email: 'user@test.com',
          password: 'hashed',
          fullName: 'Test User',
          role: 'ACTIVISTA',
          status: 'INACTIVE',
        };

        mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
        mockPrismaService.$queryRaw.mockResolvedValue([user]);

        await expect(service.login(campaignLoginDto)).rejects.toThrow(UnauthorizedException);
      });
    });
  });

  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'newuser@test.com',
      phone: '+573001234567',
      password: 'password123',
      fullName: 'New User',
      documentType: 'CC',
      documentNumber: '123456789',
      role: 'ACTIVISTA',
      campaignId: 'campaign-1',
    };

    it('should successfully register a new user', async () => {
      const campaign = {
        id: 'campaign-1',
        schemaName: 'camp_2024_test',
        status: 'ACTIVE',
      };
      const createdUser = {
        id: 'user-1',
        email: 'newuser@test.com',
        fullName: 'New User',
        role: 'ACTIVISTA',
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([]) // No existing user
        .mockResolvedValueOnce([createdUser]); // Created user
      mockPrismaService.$executeRaw.mockResolvedValue(undefined);
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      mockRedisService.storeRefreshToken.mockResolvedValue(undefined);

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user).toMatchObject({
        id: 'user-1',
        email: 'newuser@test.com',
        fullName: 'New User',
        role: 'ACTIVISTA',
      });
    });

    it('should throw ConflictException if campaign not found', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if user already exists', async () => {
      const campaign = {
        id: 'campaign-1',
        schemaName: 'camp_2024_test',
        status: 'ACTIVE',
      };
      const existingUser = {
        id: 'existing-user',
        email: 'newuser@test.com',
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
      mockPrismaService.$queryRaw.mockResolvedValue([existingUser]);

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('refreshToken', () => {
    it('should successfully refresh tokens', async () => {
      const refreshToken = 'valid-refresh-token';
      const payload = {
        sub: 'user-1',
        email: 'user@test.com',
        campaignId: 'campaign-1',
        role: 'ACTIVISTA',
        permissions: ['activities:create', 'activities:read'],
      };

      mockJwtService.verify.mockReturnValue(payload);
      mockRedisService.getRefreshToken.mockResolvedValue(refreshToken);
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');
      mockRedisService.storeRefreshToken.mockResolvedValue(undefined);

      const result = await service.refreshToken(refreshToken);

      expect(result).toHaveProperty('accessToken', 'new-access-token');
      expect(result).toHaveProperty('refreshToken', 'new-refresh-token');
      expect(mockJwtService.verify).toHaveBeenCalledWith(refreshToken, {
        secret: 'test-refresh-secret',
      });
    });

    it('should throw UnauthorizedException if refresh token is invalid', async () => {
      const invalidToken = 'invalid-token';

      mockJwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(service.refreshToken(invalidToken)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if refresh token not found in Redis', async () => {
      const refreshToken = 'valid-refresh-token';
      const payload = {
        sub: 'user-1',
        email: 'user@test.com',
      };

      mockJwtService.verify.mockReturnValue(payload);
      mockRedisService.getRefreshToken.mockResolvedValue(null);

      await expect(service.refreshToken(refreshToken)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if refresh token does not match stored token', async () => {
      const refreshToken = 'valid-refresh-token';
      const storedToken = 'different-refresh-token';
      const payload = {
        sub: 'user-1',
        email: 'user@test.com',
      };

      mockJwtService.verify.mockReturnValue(payload);
      mockRedisService.getRefreshToken.mockResolvedValue(storedToken);

      await expect(service.refreshToken(refreshToken)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should successfully logout a user', async () => {
      const userId = 'user-1';
      mockRedisService.deleteRefreshToken.mockResolvedValue(undefined);

      await service.logout(userId);

      expect(mockRedisService.deleteRefreshToken).toHaveBeenCalledWith(userId);
    });
  });

  describe('validateUser', () => {
    it('should validate SuperAdmin user', async () => {
      const superAdmin = {
        id: 'superadmin-1',
        email: 'admin@test.com',
        name: 'Super Admin',
      };

      mockPrismaService.superAdminUser.findUnique.mockResolvedValue(superAdmin);

      const result = await service.validateUser('superadmin-1');

      expect(result).toEqual(superAdmin);
      expect(mockPrismaService.superAdminUser.findUnique).toHaveBeenCalledWith({
        where: { id: 'superadmin-1' },
      });
    });

    it('should validate campaign user', async () => {
      const campaign = {
        id: 'campaign-1',
        schemaName: 'camp_2024_test',
      };
      const user = {
        id: 'user-1',
        email: 'user@test.com',
        fullName: 'Test User',
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
      mockPrismaService.$queryRaw.mockResolvedValue([user]);

      const result = await service.validateUser('user-1', 'campaign-1');

      expect(result).toEqual(user);
    });

    it('should return null if campaign not found', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      const result = await service.validateUser('user-1', 'invalid-campaign');

      expect(result).toBeNull();
    });

    it('should return null if user not found in campaign', async () => {
      const campaign = {
        id: 'campaign-1',
        schemaName: 'camp_2024_test',
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue(campaign);
      mockPrismaService.$queryRaw.mockResolvedValue([]);

      const result = await service.validateUser('invalid-user', 'campaign-1');

      expect(result).toBeNull();
    });
  });
});

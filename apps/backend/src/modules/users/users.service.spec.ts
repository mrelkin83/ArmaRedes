import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';
import { HierarchyService } from './hierarchy.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, AssignTerritoryDto } from './dto';
import { UserStatus, Role } from '@prisma/client';

describe('UsersService', () => {
  let service: UsersService;
  let prismaService: PrismaService;
  let hierarchyService: HierarchyService;

  const mockCampaign = {
    id: 'campaign-1',
    schemaName: 'campaign_test',
    name: 'Test Campaign',
  };

  const mockUser = {
    id: 'user-1',
    email: 'test@example.com',
    phone: '+573001234567',
    fullName: 'Test User',
    documentType: 'CC',
    documentNumber: '1234567890',
    password: 'hashed_password',
    role: Role.ACTIVISTA,
    recruitedBy: null,
    hierarchyLevel: 0,
    points: 0,
    currentRank: 'NOVATO',
    status: UserStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastActiveAt: new Date(),
  };

  const mockPrismaService = {
    campaign: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    userHierarchyClosure: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    userTerritory: {
      create: jest.fn(),
      createMany: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
    },
    withSchema: jest.fn((schemaName, callback) => callback()),
  };

  const mockHierarchyService = {
    createHierarchyClosures: jest.fn(),
    calculateHierarchyLevel: jest.fn(),
    validateCanManage: jest.fn(),
    getDescendants: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: HierarchyService, useValue: mockHierarchyService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prismaService = module.get<PrismaService>(PrismaService);
    hierarchyService = module.get<HierarchyService>(HierarchyService);

    // Reset all mocks before each test
    jest.clearAllMocks();

    // Default campaign mock
    mockPrismaService.campaign.findUnique.mockResolvedValue(mockCampaign);
  });

  describe('create', () => {
    const createUserDto: CreateUserDto = {
      email: 'newuser@example.com',
      phone: '+573001234568',
      fullName: 'New User',
      documentType: 'CC',
      documentNumber: '9876543210',
      password: 'Password123!',
      role: Role.ACTIVISTA,
    };

    it('should create a user successfully without recruiter', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({
        ...mockUser,
        ...createUserDto,
        id: 'new-user-1',
        password: 'hashed_password',
      });
      mockPrismaService.userHierarchyClosure.create.mockResolvedValue({});

      const result = await service.create(mockCampaign.id, createUserDto);

      expect(result).toBeDefined();
      expect(result.email).toBe(createUserDto.email);
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: createUserDto.email,
            recruitedBy: undefined,
          }),
        }),
      );
      expect(mockPrismaService.userHierarchyClosure.create).toHaveBeenCalled();
    });

    it('should create a user with recruiter and create hierarchy closures', async () => {
      const recruiter = { ...mockUser, id: 'recruiter-1', status: UserStatus.ACTIVE };
      const createDtoWithRecruiter = { ...createUserDto, recruitedBy: 'recruiter-1' };

      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue(recruiter);
      mockPrismaService.user.create.mockResolvedValue({
        ...mockUser,
        id: 'new-user-2',
        recruitedBy: 'recruiter-1',
      });
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        id: 'new-user-2',
        hierarchyLevel: 1,
      });
      mockHierarchyService.createHierarchyClosures.mockResolvedValue(undefined);
      mockHierarchyService.calculateHierarchyLevel.mockResolvedValue(1);

      const result = await service.create(mockCampaign.id, createDtoWithRecruiter);

      expect(result).toBeDefined();
      expect(mockHierarchyService.createHierarchyClosures).toHaveBeenCalledWith(
        mockCampaign.schemaName,
        expect.any(String),
        'recruiter-1',
      );
      expect(mockHierarchyService.calculateHierarchyLevel).toHaveBeenCalled();
    });

    it('should throw NotFoundException if campaign does not exist', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.create('invalid-campaign', createUserDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if user with same email exists', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(mockUser);

      await expect(
        service.create(mockCampaign.id, createUserDto),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if user with same phone exists', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({
        ...mockUser,
        email: 'different@example.com',
        phone: createUserDto.phone,
      });

      await expect(
        service.create(mockCampaign.id, createUserDto),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if user with same document exists', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({
        ...mockUser,
        email: 'different@example.com',
        documentNumber: createUserDto.documentNumber,
      });

      await expect(
        service.create(mockCampaign.id, createUserDto),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if recruiter does not exist', async () => {
      const createDtoWithRecruiter = { ...createUserDto, recruitedBy: 'invalid-recruiter' };
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.create(mockCampaign.id, createDtoWithRecruiter),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if recruiter is inactive', async () => {
      const inactiveRecruiter = { ...mockUser, id: 'recruiter-1', status: UserStatus.INACTIVE };
      const createDtoWithRecruiter = { ...createUserDto, recruitedBy: 'recruiter-1' };

      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.findUnique.mockResolvedValue(inactiveRecruiter);

      await expect(
        service.create(mockCampaign.id, createDtoWithRecruiter),
      ).rejects.toThrow(NotFoundException);
    });

    it('should hash password before storing', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);

      await service.create(mockCampaign.id, createUserDto);

      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            password: expect.not.stringMatching(createUserDto.password),
          }),
        }),
      );
    });
  });

  describe('update', () => {
    const updateDto: UpdateUserDto = {
      fullName: 'Updated Name',
      phone: '+573009999999',
    };

    it('should update user successfully', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        ...updateDto,
      });

      const result = await service.update(mockCampaign.id, mockUser.id, updateDto);

      expect(result).toBeDefined();
      expect(result.fullName).toBe(updateDto.fullName);
      expect(mockPrismaService.user.update).toHaveBeenCalled();
    });

    it('🔴 CRÍTICO: should throw ForbiddenException when trying to modify recruitedBy', async () => {
      const userWithRecruiter = {
        ...mockUser,
        recruitedBy: 'original-recruiter',
      };
      const forbiddenUpdateDto: UpdateUserDto = {
        recruitedBy: 'new-recruiter',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(userWithRecruiter);

      await expect(
        service.update(mockCampaign.id, mockUser.id, forbiddenUpdateDto),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.update(mockCampaign.id, mockUser.id, forbiddenUpdateDto),
      ).rejects.toThrow(/VIOLACIÓN DEL CONTRATO TÉCNICO.*inmutable/i);
    });

    it('should allow setting recruitedBy for the first time (null -> value)', async () => {
      const userWithoutRecruiter = {
        ...mockUser,
        recruitedBy: null,
      };
      const updateDtoWithRecruiter: UpdateUserDto = {
        recruitedBy: 'new-recruiter',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(userWithoutRecruiter);
      mockPrismaService.user.update.mockResolvedValue({
        ...userWithoutRecruiter,
        recruitedBy: 'new-recruiter',
      });

      const result = await service.update(
        mockCampaign.id,
        mockUser.id,
        updateDtoWithRecruiter,
      );

      expect(result).toBeDefined();
      expect(mockPrismaService.user.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if campaign does not exist', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.update('invalid-campaign', mockUser.id, updateDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockCampaign.id, 'invalid-user', updateDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should validate hierarchy when updatedBy is provided', async () => {
      const updaterId = 'manager-1';
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        ...updateDto,
      });
      mockHierarchyService.validateCanManage.mockResolvedValue(undefined);

      await service.update(mockCampaign.id, mockUser.id, updateDto, updaterId);

      expect(mockHierarchyService.validateCanManage).toHaveBeenCalledWith(
        mockCampaign.schemaName,
        updaterId,
        mockUser.id,
      );
    });
  });

  describe('findAll', () => {
    const mockUsers = [
      mockUser,
      { ...mockUser, id: 'user-2', email: 'user2@example.com' },
      { ...mockUser, id: 'user-3', email: 'user3@example.com' },
    ];

    it('should return all users without filters', async () => {
      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);

      const result = await service.findAll(mockCampaign.id);

      expect(result).toHaveLength(3);
      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
    });

    it('should filter users by role', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUsers[0]]);

      const result = await service.findAll(mockCampaign.id, { role: Role.ACTIVISTA });

      expect(result).toHaveLength(1);
      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ role: Role.ACTIVISTA }),
        }),
      );
    });

    it('should filter users by status', async () => {
      mockPrismaService.user.findMany.mockResolvedValue(mockUsers);

      await service.findAll(mockCampaign.id, { status: UserStatus.ACTIVE });

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: UserStatus.ACTIVE }),
        }),
      );
    });

    it('should filter users by recruitedBy', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUsers[0]]);

      await service.findAll(mockCampaign.id, { recruitedBy: 'recruiter-1' });

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ recruitedBy: 'recruiter-1' }),
        }),
      );
    });

    it('should search users by text', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUsers[0]]);

      await service.findAll(mockCampaign.id, { search: 'Test' });

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ fullName: expect.anything() }),
              expect.objectContaining({ email: expect.anything() }),
            ]),
          }),
        }),
      );
    });

    it('should filter users by territory', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUsers[0]]);

      await service.findAll(mockCampaign.id, { territoryId: 'territory-1' });

      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            territories: {
              some: {
                territoryId: 'territory-1',
              },
            },
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findOne(mockCampaign.id, mockUser.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(mockUser.id);
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.findOne(mockCampaign.id, 'invalid-user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete a user', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        status: UserStatus.DELETED,
      });

      const result = await service.remove(mockCampaign.id, mockUser.id);

      expect(result.status).toBe(UserStatus.DELETED);
      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockUser.id },
          data: expect.objectContaining({ status: UserStatus.DELETED }),
        }),
      );
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.remove(mockCampaign.id, 'invalid-user'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('assignTerritories', () => {
    const assignDto: AssignTerritoryDto = {
      userId: 'user-1',
      territoryIds: ['territory-1', 'territory-2'],
    };

    it('should assign territories to user', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.userTerritory.deleteMany.mockResolvedValue({ count: 0 });
      mockPrismaService.userTerritory.createMany.mockResolvedValue({ count: 2 });

      const result = await service.assignTerritories(mockCampaign.id, assignDto);

      expect(result).toBeDefined();
      expect(mockPrismaService.userTerritory.deleteMany).toHaveBeenCalled();
      expect(mockPrismaService.userTerritory.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({ userId: assignDto.userId }),
          ]),
        }),
      );
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.assignTerritories(mockCampaign.id, assignDto),
      ).rejects.toThrow(NotFoundException);
    });
  });
});

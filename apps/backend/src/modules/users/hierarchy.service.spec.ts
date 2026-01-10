import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { HierarchyService } from './hierarchy.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { Role } from '@prisma/client';

describe('HierarchyService', () => {
  let service: HierarchyService;
  let prismaService: PrismaService;

  const schemaName = 'campaign_test';

  const mockManager = {
    id: 'manager-1',
    role: Role.LIDER_NODO,
    fullName: 'Manager User',
  };

  const mockSubordinate = {
    id: 'subordinate-1',
    email: 'subordinate@example.com',
    fullName: 'Subordinate User',
    role: Role.ACTIVISTA,
    status: 'ACTIVE',
    points: 0,
    currentRank: 'NOVATO',
    hierarchyLevel: 1,
    createdAt: new Date(),
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    userHierarchyClosure: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
    },
    withSchema: jest.fn((schemaName, callback) => callback()),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HierarchyService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<HierarchyService>(HierarchyService);
    prismaService = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('canManageUser', () => {
    it('should return true if manager can manage subordinate', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockManager);
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue({
        ancestorId: mockManager.id,
        descendantId: mockSubordinate.id,
        depth: 1,
      });

      const result = await service.canManageUser(
        schemaName,
        mockManager.id,
        mockSubordinate.id,
      );

      expect(result).toBe(true);
      expect(mockPrismaService.userHierarchyClosure.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ancestorId: mockManager.id,
            descendantId: mockSubordinate.id,
            depth: { gt: 0 },
          }),
        }),
      );
    });

    it('should return false if manager does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.canManageUser(
        schemaName,
        'invalid-manager',
        mockSubordinate.id,
      );

      expect(result).toBe(false);
    });

    it('should return false if user role cannot manage subordinates', async () => {
      const nonManager = { ...mockManager, role: Role.ACTIVISTA };
      mockPrismaService.user.findUnique.mockResolvedValue(nonManager);

      const result = await service.canManageUser(
        schemaName,
        nonManager.id,
        mockSubordinate.id,
      );

      expect(result).toBe(false);
    });

    it('should return false if target is not a subordinate', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockManager);
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue(null);

      const result = await service.canManageUser(
        schemaName,
        mockManager.id,
        'unrelated-user',
      );

      expect(result).toBe(false);
    });
  });

  describe('getSubordinates', () => {
    const mockClosures = [
      {
        depth: 1,
        descendant: mockSubordinate,
      },
      {
        depth: 2,
        descendant: {
          id: 'subordinate-2',
          email: 'sub2@example.com',
          fullName: 'Sub 2',
          role: Role.ACTIVISTA,
          status: 'ACTIVE',
          points: 50,
          currentRank: 'NOVATO',
          hierarchyLevel: 2,
          createdAt: new Date(),
        },
      },
    ];

    it('should return all subordinates with depth', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue(mockClosures);

      const result = await service.getSubordinates(schemaName, mockManager.id);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('depth', 1);
      expect(result[1]).toHaveProperty('depth', 2);
      expect(mockPrismaService.userHierarchyClosure.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ancestorId: mockManager.id,
            depth: { gt: 0 },
          }),
        }),
      );
    });

    it('should respect maxDepth parameter', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([mockClosures[0]]);

      await service.getSubordinates(schemaName, mockManager.id, 1);

      expect(mockPrismaService.userHierarchyClosure.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            depth: { lte: 1, gt: 0 },
          }),
        }),
      );
    });

    it('should return empty array if user has no subordinates', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([]);

      const result = await service.getSubordinates(schemaName, 'user-with-no-subs');

      expect(result).toHaveLength(0);
    });
  });

  describe('getAncestors', () => {
    const mockAncestorClosures = [
      {
        depth: 1,
        ancestor: {
          id: 'parent-1',
          email: 'parent@example.com',
          fullName: 'Parent User',
          role: Role.COORDINADOR,
          status: 'ACTIVE',
          points: 100,
          currentRank: 'BRONCE',
          hierarchyLevel: 0,
          createdAt: new Date(),
        },
      },
    ];

    it('should return all ancestors in hierarchy chain', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue(
        mockAncestorClosures,
      );

      const result = await service.getAncestors(schemaName, mockSubordinate.id);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('depth', 1);
      expect(result[0].id).toBe('parent-1');
      expect(mockPrismaService.userHierarchyClosure.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            descendantId: mockSubordinate.id,
            depth: { gt: 0 },
          }),
        }),
      );
    });

    it('should return empty array for root users (no ancestors)', async () => {
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([]);

      const result = await service.getAncestors(schemaName, 'root-user-id');

      expect(result).toHaveLength(0);
    });
  });

  describe('getDirectRecruits', () => {
    it('should return only direct recruits (depth = 1)', async () => {
      const directRecruits = [
        {
          id: 'recruit-1',
          email: 'recruit1@example.com',
          fullName: 'Direct Recruit 1',
          role: Role.ACTIVISTA,
          status: 'ACTIVE',
          points: 0,
          currentRank: 'NOVATO',
          createdAt: new Date(),
        },
        {
          id: 'recruit-2',
          email: 'recruit2@example.com',
          fullName: 'Direct Recruit 2',
          role: Role.ACTIVISTA,
          status: 'ACTIVE',
          points: 0,
          currentRank: 'NOVATO',
          createdAt: new Date(),
        },
      ];

      mockPrismaService.user.findMany.mockResolvedValue(directRecruits);

      const result = await service.getDirectRecruits(schemaName, mockManager.id);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('recruit-1');
      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            recruitedBy: mockManager.id,
          },
        }),
      );
    });
  });

  describe('createHierarchyClosures', () => {
    it('should create hierarchy closures for new user', async () => {
      const newUserId = 'new-user-1';
      const parentId = 'parent-1';

      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([
        { ancestorId: parentId, descendantId: parentId, depth: 0 },
        { ancestorId: 'grandparent-1', descendantId: parentId, depth: 1 },
      ]);
      mockPrismaService.userHierarchyClosure.create.mockResolvedValue({});

      await service.createHierarchyClosures(schemaName, newUserId, parentId);

      // Should create self-reference first
      expect(mockPrismaService.userHierarchyClosure.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            ancestorId: newUserId,
            descendantId: newUserId,
            depth: 0,
          },
        }),
      );

      // Should create closures for all ancestors (2 ancestors = 3 total creates including self)
      expect(mockPrismaService.userHierarchyClosure.create).toHaveBeenCalledTimes(3);
    });
  });

  describe('calculateHierarchyLevel', () => {
    it('should calculate correct hierarchy level based on depth', async () => {
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue({
        depth: 3,
      });

      const result = await service.calculateHierarchyLevel(schemaName, 'user-id');

      expect(result).toBe(3);
    });

    it('should return 0 for root users', async () => {
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue(null);

      const result = await service.calculateHierarchyLevel(schemaName, 'root-user');

      expect(result).toBe(0);
    });
  });

  describe('validateCanManage', () => {
    it('should not throw if manager can manage target', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockManager);
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue({
        ancestorId: mockManager.id,
        descendantId: mockSubordinate.id,
        depth: 1,
      });

      await expect(
        service.validateCanManage(schemaName, mockManager.id, mockSubordinate.id),
      ).resolves.not.toThrow();
    });

    it('should throw ForbiddenException if manager cannot manage target', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockManager);
      mockPrismaService.userHierarchyClosure.findFirst.mockResolvedValue(null);

      await expect(
        service.validateCanManage(schemaName, mockManager.id, 'unrelated-user'),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { GenealogyService } from './genealogy.service';
import { PrismaService } from '../../database/prisma/prisma.service';

describe('GenealogyService', () => {
  let service: GenealogyService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    campaign: {
      findUnique: jest.fn(),
    },
    userHierarchyClosure: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $queryRawUnsafe: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GenealogyService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<GenealogyService>(GenealogyService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getTree', () => {
    it('should return a tree structure with descendants', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';

      // Mock campaign
      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      // Mock root user
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        {
          id: userId,
          fullName: 'Carlos Rodríguez',
          email: 'carlos@example.com',
          role: 'ADMIN',
          points: 1000,
          status: 'ACTIVE',
          hierarchyLevel: 0,
          recruitedBy: null,
        },
      ]);

      // Mock descendants
      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([
        {
          ancestorId: userId,
          descendantId: 'user-2',
          depth: 1,
          descendant: {
            id: 'user-2',
            fullName: 'María García',
            email: 'maria@example.com',
            role: 'LIDER',
            points: 500,
            status: 'ACTIVE',
            hierarchyLevel: 1,
            recruitedBy: userId,
            currentRank: null,
          },
        },
      ]);

      const result = await service.getTree(campaignId, userId, 5);

      expect(result).toBeDefined();
      expect(result.id).toBe(userId);
      expect(result.fullName).toBe('Carlos Rodríguez');
      expect(mockPrismaService.campaign.findUnique).toHaveBeenCalledWith({
        where: { id: campaignId },
      });
    });

    it('should throw error if campaign not found', async () => {
      const campaignId = 'invalid-campaign';
      const userId = 'user-1';

      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      await expect(service.getTree(campaignId, userId)).rejects.toThrow(
        'Campaign not found'
      );
    });
  });

  describe('getStats', () => {
    it('should return genealogy statistics', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';

      // Mock campaign
      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      // Mock total descendants count
      mockPrismaService.userHierarchyClosure.count.mockResolvedValueOnce(10);

      // Mock direct children count
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ count: '5' }]);

      // Mock max depth
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ maxDepth: 3 }]);

      // Mock total points
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { totalPoints: '5000' },
      ]);

      // Mock active members
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ count: '8' }]);

      // Mock growth rates (daily, weekly, monthly)
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ count: '2' }]); // daily
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ count: '5' }]); // weekly
      mockPrismaService.$queryRaw.mockResolvedValueOnce([{ count: '10' }]); // monthly

      // Mock branch stats
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        {
          childId: 'user-2',
          childName: 'María García',
          descendantCount: '8',
          totalPoints: '3000',
        },
      ]);

      const result = await service.getStats(campaignId, userId);

      expect(result).toBeDefined();
      expect(result.totalDescendants).toBe(10);
      expect(result.directChildren).toBe(5);
      expect(result.maxDepth).toBe(3);
      expect(result.totalPoints).toBe(5000);
      expect(result.activeMembers).toBe(8);
      expect(result.growthRate.daily).toBe(2);
      expect(result.growthRate.weekly).toBe(5);
      expect(result.growthRate.monthly).toBe(10);
      expect(result.branchStats).toHaveLength(1);
    });
  });

  describe('calculateGrowthRate', () => {
    it('should calculate growth rate for a period', async () => {
      const schemaName = 'campaign_demo';
      const userId = 'user-1';
      const days = 7;

      mockPrismaService.$queryRaw.mockResolvedValue([{ count: '5' }]);

      const result = await service['calculateGrowthRate'](
        schemaName,
        userId,
        days
      );

      expect(result).toBe(5);
    });
  });

  describe('calculateBranchStats', () => {
    it('should calculate statistics for each branch', async () => {
      const schemaName = 'campaign_demo';
      const userId = 'user-1';

      mockPrismaService.$queryRaw.mockResolvedValue([
        {
          childId: 'user-2',
          childName: 'María García',
          descendantCount: '8',
          totalPoints: '3000',
        },
        {
          childId: 'user-3',
          childName: 'Juan Martínez',
          descendantCount: '5',
          totalPoints: '2000',
        },
      ]);

      const result = await service['calculateBranchStats'](schemaName, userId);

      expect(result).toHaveLength(2);
      expect(result[0].childName).toBe('María García');
      expect(result[0].descendantCount).toBe(8);
      expect(result[0].totalPoints).toBe(3000);
    });
  });

  describe('getPath', () => {
    it('should return path from ancestor to user', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-3';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      mockPrismaService.$queryRaw.mockResolvedValue([
        {
          id: 'user-1',
          fullName: 'Carlos Rodríguez',
          email: 'carlos@example.com',
          role: 'ADMIN',
          hierarchyLevel: 0,
        },
        {
          id: 'user-2',
          fullName: 'María García',
          email: 'maria@example.com',
          role: 'LIDER',
          hierarchyLevel: 1,
        },
        {
          id: 'user-3',
          fullName: 'Ana López',
          email: 'ana@example.com',
          role: 'COORDINADOR',
          hierarchyLevel: 2,
        },
      ]);

      const result = await service.getPath(campaignId, userId);

      expect(result).toBeDefined();
      expect(result).toHaveLength(3);
      expect(result[0].fullName).toBe('Carlos Rodríguez');
      expect(result[2].fullName).toBe('Ana López');
    });
  });

  describe('searchInTree', () => {
    it('should search users in genealogical tree', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';
      const searchTerm = 'María';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      mockPrismaService.$queryRaw.mockResolvedValue([
        {
          id: 'user-2',
          fullName: 'María García',
          email: 'maria@example.com',
          role: 'LIDER',
          depth: 1,
        },
      ]);

      const result = await service.searchInTree(campaignId, userId, searchTerm);

      expect(result).toBeDefined();
      expect(result).toHaveLength(1);
      expect(result[0].fullName).toBe('María García');
    });
  });

  describe('Edge Cases', () => {
    it('should handle user with no descendants', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-leaf';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        {
          id: userId,
          fullName: 'Leaf User',
          email: 'leaf@example.com',
          role: 'ACTIVISTA',
          points: 100,
          status: 'ACTIVE',
          hierarchyLevel: 3,
          recruitedBy: 'user-parent',
        },
      ]);

      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([]);

      const result = await service.getTree(campaignId, userId);

      expect(result).toBeDefined();
      expect(result.children).toHaveLength(0);
    });

    it('should handle max depth limit', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';
      const maxDepth = 2;

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        {
          id: userId,
          fullName: 'Root User',
          email: 'root@example.com',
          role: 'ADMIN',
          points: 1000,
          status: 'ACTIVE',
          hierarchyLevel: 0,
          recruitedBy: null,
        },
      ]);

      mockPrismaService.userHierarchyClosure.findMany.mockResolvedValue([]);

      const result = await service.getTree(campaignId, userId, maxDepth);

      expect(result).toBeDefined();
      expect(mockPrismaService.userHierarchyClosure.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            depth: { lte: maxDepth, gt: 0 },
          }),
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';

      mockPrismaService.campaign.findUnique.mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(service.getTree(campaignId, userId)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle invalid user ID', async () => {
      const campaignId = 'campaign-1';
      const userId = 'invalid-user';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_demo',
      });

      mockPrismaService.$queryRaw.mockResolvedValue([]);

      await expect(service.getTree(campaignId, userId)).rejects.toThrow();
    });
  });
});

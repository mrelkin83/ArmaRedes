import { Test, TestingModule } from '@nestjs/testing';
import { RewardsService } from './rewards.service';
import { PrismaService } from '../../database/prisma/prisma.service';
import { PointsService } from '../gamification/services/points.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { RewardType, ClaimStatus } from './dto';

describe('RewardsService', () => {
  let service: RewardsService;
  let prismaService: PrismaService;
  let pointsService: PointsService;

  const mockPrismaService = {
    reward: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    rewardClaim: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockPointsService = {
    deductPoints: jest.fn(),
    awardPoints: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RewardsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: PointsService,
          useValue: mockPointsService,
        },
      ],
    }).compile();

    service = module.get<RewardsService>(RewardsService);
    prismaService = module.get<PrismaService>(PrismaService);
    pointsService = module.get<PointsService>(PointsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new reward', async () => {
      const createRewardDto = {
        name: 'Camiseta de campaña',
        description: 'Camiseta oficial',
        type: RewardType.PRIZE,
        pointsCost: 500,
        inventory: 100,
        isActive: true,
      };

      const expectedReward = {
        id: 'reward-id',
        ...createRewardDto,
        createdAt: new Date(),
      };

      mockPrismaService.reward.create.mockResolvedValue(expectedReward);

      const result = await service.create(createRewardDto);

      expect(result).toEqual(expectedReward);
      expect(mockPrismaService.reward.create).toHaveBeenCalledWith({
        data: createRewardDto,
      });
    });
  });

  describe('findAll', () => {
    it('should return all active rewards with availability info', async () => {
      const mockRewards = [
        {
          id: 'reward-1',
          name: 'Reward 1',
          type: RewardType.PRIZE,
          pointsCost: 500,
          inventory: 100,
          isActive: true,
          _count: { claims: 15 },
        },
      ];

      mockPrismaService.reward.findMany.mockResolvedValue(mockRewards);

      const result = await service.findAll(true);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('availableInventory', 85);
      expect(result[0]).toHaveProperty('claimsCount', 15);
    });
  });

  describe('getAvailableRewards', () => {
    it('should return only rewards user can afford with available inventory', async () => {
      const userId = 'user-id';

      mockPrismaService.user.findUnique.mockResolvedValue({
        points: 1000,
      });

      const mockRewards = [
        {
          id: 'reward-1',
          name: 'Affordable Reward',
          pointsCost: 500,
          inventory: 100,
          isActive: true,
          _count: { claims: 10 },
        },
        {
          id: 'reward-2',
          name: 'Too Expensive',
          pointsCost: 2000,
          inventory: 100,
          isActive: true,
          _count: { claims: 10 },
        },
        {
          id: 'reward-3',
          name: 'No Inventory',
          pointsCost: 300,
          inventory: 10,
          isActive: true,
          _count: { claims: 10 },
        },
      ];

      mockPrismaService.reward.findMany.mockResolvedValue(mockRewards);

      const result = await service.getAvailableRewards(userId);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('reward-1');
    });
  });

  describe('claimReward', () => {
    it('should successfully claim a reward', async () => {
      const userId = 'user-id';
      const rewardId = 'reward-id';
      const claimRewardDto = {
        rewardId,
        deliveryAddress: 'Test Address',
        notes: 'Size M',
      };

      const mockReward = {
        id: rewardId,
        name: 'Test Reward',
        pointsCost: 500,
        inventory: 100,
        isActive: true,
        _count: { claims: 10 },
      };

      const mockUser = {
        points: 1000,
        fullName: 'John Doe',
      };

      const mockClaim = {
        id: 'claim-id',
        userId,
        rewardId,
        status: ClaimStatus.PENDING,
        ...claimRewardDto,
        reward: mockReward,
        user: mockUser,
      };

      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...mockReward,
        claimsCount: 10,
        availableInventory: 90,
      } as any);

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return callback({
          rewardClaim: {
            create: jest.fn().mockResolvedValue(mockClaim),
          },
        });
      });

      mockPointsService.deductPoints.mockResolvedValue({
        previousBalance: 1000,
        newBalance: 500,
        pointsDeducted: 500,
      });

      const result = await service.claimReward(userId, claimRewardDto);

      expect(result).toBeDefined();
      expect(result.status).toBe(ClaimStatus.PENDING);
    });

    it('should throw error if user has insufficient points', async () => {
      const userId = 'user-id';
      const rewardId = 'reward-id';
      const claimRewardDto = {
        rewardId,
      };

      const mockReward = {
        id: rewardId,
        name: 'Test Reward',
        pointsCost: 500,
        inventory: 100,
        isActive: true,
        _count: { claims: 10 },
      };

      const mockUser = {
        points: 300, // Insufficient
        fullName: 'John Doe',
      };

      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...mockReward,
        claimsCount: 10,
        availableInventory: 90,
      } as any);

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.claimReward(userId, claimRewardDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw error if reward is out of stock', async () => {
      const userId = 'user-id';
      const rewardId = 'reward-id';
      const claimRewardDto = {
        rewardId,
      };

      const mockReward = {
        id: rewardId,
        name: 'Test Reward',
        pointsCost: 500,
        inventory: 10,
        isActive: true,
        _count: { claims: 10 },
      };

      const mockUser = {
        points: 1000,
        fullName: 'John Doe',
      };

      jest.spyOn(service, 'findOne').mockResolvedValue({
        ...mockReward,
        claimsCount: 10,
        availableInventory: 0, // Out of stock
      } as any);

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.claimReward(userId, claimRewardDto),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateClaimStatus', () => {
    it('should update claim to APPROVED', async () => {
      const claimId = 'claim-id';
      const updateClaimDto = {
        status: ClaimStatus.APPROVED,
        adminNotes: 'Approved for delivery',
      };

      const mockClaim = {
        id: claimId,
        userId: 'user-id',
        rewardId: 'reward-id',
        status: ClaimStatus.PENDING,
        reward: {
          pointsCost: 500,
          name: 'Test Reward',
        },
      };

      jest.spyOn(service, 'findOneClaim').mockResolvedValue(mockClaim as any);
      mockPrismaService.rewardClaim.update.mockResolvedValue({
        ...mockClaim,
        ...updateClaimDto,
      });

      const result = await service.updateClaimStatus(claimId, updateClaimDto);

      expect(result.status).toBe(ClaimStatus.APPROVED);
      expect(mockPrismaService.rewardClaim.update).toHaveBeenCalled();
    });

    it('should refund points when rejecting a claim', async () => {
      const claimId = 'claim-id';
      const updateClaimDto = {
        status: ClaimStatus.REJECTED,
        rejectionReason: 'Out of stock',
      };

      const mockClaim = {
        id: claimId,
        userId: 'user-id',
        rewardId: 'reward-id',
        status: ClaimStatus.PENDING,
        reward: {
          pointsCost: 500,
          name: 'Test Reward',
        },
      };

      jest.spyOn(service, 'findOneClaim').mockResolvedValue(mockClaim as any);
      mockPrismaService.rewardClaim.update.mockResolvedValue({
        ...mockClaim,
        ...updateClaimDto,
      });

      mockPointsService.awardPoints.mockResolvedValue({
        previousBalance: 500,
        newBalance: 1000,
        pointsAwarded: 500,
      });

      await service.updateClaimStatus(claimId, updateClaimDto);

      expect(mockPointsService.awardPoints).toHaveBeenCalledWith(
        mockClaim.userId,
        mockClaim.reward.pointsCost,
        expect.any(String),
        expect.any(String),
        undefined,
        expect.any(Object),
      );
    });

    it('should throw error when rejecting without reason', async () => {
      const claimId = 'claim-id';
      const updateClaimDto = {
        status: ClaimStatus.REJECTED,
        // Missing rejectionReason
      };

      const mockClaim = {
        id: claimId,
        status: ClaimStatus.PENDING,
      };

      jest.spyOn(service, 'findOneClaim').mockResolvedValue(mockClaim as any);

      await expect(
        service.updateClaimStatus(claimId, updateClaimDto as any),
      ).rejects.toThrow(BadRequestException);
    });
  });
});

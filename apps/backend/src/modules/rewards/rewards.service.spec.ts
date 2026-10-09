import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ClaimStatus, RewardType } from '@prisma/client';
import { RewardsService } from './rewards.service';
import { PrismaService } from '../../database/prisma/prisma.service';
import { TenantSchemaService } from '../../database/prisma/tenant-schema.service';
import { PointsService } from '../gamification/services/points.service';

/**
 * RewardsService trabaja con SQL parametrizado contra el schema del tenant que
 * resuelve TenantSchemaService.
 */
describe('RewardsService', () => {
  let service: RewardsService;

  const mockPrismaService = {
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };

  const mockTenantSchema = {
    getSchemaName: jest.fn().mockResolvedValue('public'),
  };

  const mockPointsService = {
    deductPoints: jest.fn(),
    awardPoints: jest.fn(),
  };

  const campaignId = 'campaign-1';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RewardsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: TenantSchemaService, useValue: mockTenantSchema },
        { provide: PointsService, useValue: mockPointsService },
      ],
    }).compile();

    service = module.get<RewardsService>(RewardsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockTenantSchema.getSchemaName.mockResolvedValue('public');
  });

  describe('create', () => {
    it('devuelve el premio insertado', async () => {
      const dto = {
        name: 'Camiseta de campaña',
        description: 'Camiseta oficial',
        type: RewardType.PRIZE,
        pointsCost: 500,
        inventory: 100,
      };

      const expected = { id: 'reward-1', ...dto };
      mockPrismaService.$queryRaw.mockResolvedValueOnce([expected]);

      const result = await service.create(campaignId, dto);

      expect(result).toEqual(expected);
      expect(mockTenantSchema.getSchemaName).toHaveBeenCalledWith(campaignId);
    });
  });

  describe('findOne', () => {
    it('lanza NotFound si el premio no existe', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      await expect(service.findOne(campaignId, 'missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('claimReward', () => {
    const reward = {
      id: 'reward-1',
      name: 'Test Reward',
      pointsCost: 500,
      inventory: 10,
      isActive: true,
    };

    it('descuenta puntos, reserva inventario y crea el canje', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([reward]) // findOne
        .mockResolvedValueOnce([{ points: 1000, fullName: 'John Doe' }]) // usuario
        .mockResolvedValueOnce([{ id: 'claim-1', status: ClaimStatus.PENDING }]); // insert
      mockPrismaService.$executeRaw.mockResolvedValueOnce(1); // reserva inventario

      const result = await service.claimReward(campaignId, 'user-1', 'reward-1');

      expect(result.status).toBe(ClaimStatus.PENDING);
      expect(mockPointsService.deductPoints).toHaveBeenCalledWith(
        'user-1',
        500,
        'REWARD_CLAIM',
        expect.stringContaining('Test Reward'),
      );
    });

    it('rechaza el canje si faltan puntos', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([reward])
        .mockResolvedValueOnce([{ points: 300, fullName: 'John Doe' }]);

      await expect(
        service.claimReward(campaignId, 'user-1', 'reward-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPointsService.deductPoints).not.toHaveBeenCalled();
    });

    it('rechaza el canje si el premio está agotado', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { ...reward, inventory: 0 },
      ]);

      await expect(
        service.claimReward(campaignId, 'user-1', 'reward-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('no descuenta puntos si otro usuario se llevó la última unidad', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([{ ...reward, inventory: 1 }])
        .mockResolvedValueOnce([{ points: 1000, fullName: 'John Doe' }]);
      mockPrismaService.$executeRaw.mockResolvedValueOnce(0); // ya no queda stock

      await expect(
        service.claimReward(campaignId, 'user-1', 'reward-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPointsService.deductPoints).not.toHaveBeenCalled();
    });

    it('devuelve el inventario si falla el descuento de puntos', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([reward])
        .mockResolvedValueOnce([{ points: 1000, fullName: 'John Doe' }]);
      mockPrismaService.$executeRaw
        .mockResolvedValueOnce(1) // reserva
        .mockResolvedValueOnce(1); // compensación
      mockPointsService.deductPoints.mockRejectedValueOnce(new Error('boom'));

      await expect(
        service.claimReward(campaignId, 'user-1', 'reward-1'),
      ).rejects.toThrow('boom');

      expect(mockPrismaService.$executeRaw).toHaveBeenCalledTimes(2);
    });
  });

  describe('updateClaimStatus', () => {
    it('marca el canje como aprobado', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([
        { id: 'claim-1', status: ClaimStatus.APPROVED, userId: 'user-1' },
      ]);

      const result = await service.updateClaimStatus(campaignId, 'claim-1', {
        status: ClaimStatus.APPROVED,
      });

      expect(result.status).toBe(ClaimStatus.APPROVED);
      expect(mockPointsService.awardPoints).not.toHaveBeenCalled();
    });

    it('reembolsa puntos e inventario al rechazar', async () => {
      mockPrismaService.$queryRaw
        .mockResolvedValueOnce([
          {
            id: 'claim-1',
            status: ClaimStatus.REJECTED,
            userId: 'user-1',
            rewardId: 'reward-1',
          },
        ])
        .mockResolvedValueOnce([
          { id: 'reward-1', name: 'Test Reward', pointsCost: 500, inventory: 5 },
        ]);
      mockPrismaService.$executeRaw.mockResolvedValueOnce(1);

      await service.updateClaimStatus(campaignId, 'claim-1', {
        status: ClaimStatus.REJECTED,
      });

      // El orden de los argumentos era erróneo: se pasaba campaignId como userId.
      expect(mockPointsService.awardPoints).toHaveBeenCalledWith(
        'user-1',
        500,
        'REWARD_REFUND',
        expect.stringContaining('Test Reward'),
      );
    });

    it('lanza NotFound si el canje no existe', async () => {
      mockPrismaService.$queryRaw.mockResolvedValueOnce([]);

      await expect(
        service.updateClaimStatus(campaignId, 'missing', {
          status: ClaimStatus.APPROVED,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});

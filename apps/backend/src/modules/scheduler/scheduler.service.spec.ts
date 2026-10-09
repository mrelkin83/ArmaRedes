import { Test, TestingModule } from '@nestjs/testing';
import { SchedulerService } from './scheduler.service';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '../../database/prisma/tenant-schema.service';
import { EventRemindersService } from '../events/reminders.service';
import { GamificationService } from '../gamification/gamification.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('SchedulerService', () => {
  let service: SchedulerService;
  let prismaService: PrismaService;
  let eventRemindersService: EventRemindersService;
  let gamificationService: GamificationService;
  let notificationsService: NotificationsService;

  const mockCampaign = {
    id: 'camp_123',
    schemaName: 'campaign_test_001',
    name: 'Test Campaign',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchedulerService,
        {
          provide: TenantSchemaService,
          useValue: { getSchemaName: jest.fn().mockResolvedValue('public') },
        },
        {
          provide: PrismaService,
          useValue: {
            campaign: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
            },
            $queryRawUnsafe: jest.fn(),
            $executeRawUnsafe: jest.fn(),
            $queryRaw: jest.fn(),
            $executeRaw: jest.fn(),
          },
        },
        {
          provide: EventRemindersService,
          useValue: {
            processPendingReminders: jest.fn(),
          },
        },
        {
          provide: GamificationService,
          useValue: {
            updateLeaderboard: jest.fn(),
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SchedulerService>(SchedulerService);
    prismaService = module.get<PrismaService>(PrismaService);
    eventRemindersService = module.get<EventRemindersService>(EventRemindersService);
    gamificationService = module.get<GamificationService>(GamificationService);
    notificationsService = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('processEventReminders', () => {
    it('should process reminders for all active campaigns', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(eventRemindersService, 'processPendingReminders').mockResolvedValue({
        processed: 5,
        campaign: mockCampaign.id,
      });

      // Act
      await service.processEventReminders();

      // Assert
      expect(prismaService.campaign.findMany).toHaveBeenCalledWith({
        where: { status: 'ACTIVE' },
        select: { id: true, schemaName: true, name: true },
      });
      expect(eventRemindersService.processPendingReminders).toHaveBeenCalledWith(mockCampaign.id);
    });

    it('should handle errors gracefully for individual campaigns', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(eventRemindersService, 'processPendingReminders').mockRejectedValue(
        new Error('Service unavailable'),
      );

      // Act & Assert
      await expect(service.processEventReminders()).resolves.not.toThrow();
    });

    it('should skip campaigns with no reminders', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(eventRemindersService, 'processPendingReminders').mockResolvedValue({
        processed: 0,
        campaign: mockCampaign.id,
      });

      // Act
      await service.processEventReminders();

      // Assert
      expect(eventRemindersService.processPendingReminders).toHaveBeenCalledTimes(1);
    });
  });

  describe('sendWitness24HourNotifications', () => {
    it('should send notifications to confirmed witnesses', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);

      const witnesses = [
        {
          id: 'wit_1',
          userId: 'user_1',
          fullName: 'Juan Pérez',
          email: 'juan@test.com',
          phone: '+573001234567',
          centerName: 'Centro Norte',
          postName: 'Mesa 15A',
          assignedAt: new Date(),
        },
      ];

      jest.spyOn(prismaService, '$queryRaw').mockResolvedValue(witnesses as any);
      jest.spyOn(prismaService, '$executeRaw').mockResolvedValue(1 as any);
      jest.spyOn(notificationsService, 'create').mockResolvedValue({} as any);

      // Act
      await service.sendWitness24HourNotifications();

      // Assert
      expect(notificationsService.create).toHaveBeenCalledWith(
        mockCampaign.id,
        expect.objectContaining({
          userId: witnesses[0].userId,
          type: 'WITNESS_REMINDER',
          title: 'Recordatorio - Testigo Electoral',
        }),
      );
    });
  });

  describe('updateDailyLeaderboards', () => {
    it('should update leaderboard for all active campaigns', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);
      jest.spyOn(prismaService, '$queryRawUnsafe').mockResolvedValue([]);
      jest.spyOn(gamificationService, 'updateLeaderboard').mockResolvedValue({
        period: 'daily',
        topUsers: [],
        count: 0,
        updatedAt: new Date(),
      });

      // Act
      await service.updateDailyLeaderboards();

      // Assert
      expect(prismaService.campaign.findMany).toHaveBeenCalledWith({
        where: { status: 'ACTIVE' },
        select: { id: true, schemaName: true, name: true },
      });
    });
  });

  describe('updateWeeklyLeaderboards', () => {
    it('should update weekly leaderboard on Mondays', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);
      jest.spyOn(prismaService, '$queryRawUnsafe').mockResolvedValue([]);

      // Act
      await service.updateWeeklyLeaderboards();

      // Assert
      expect(prismaService.campaign.findMany).toHaveBeenCalledWith({
        where: { status: 'ACTIVE' },
        select: { id: true, schemaName: true, name: true },
      });
    });
  });

  describe('cleanOldNotifications', () => {
    it('should delete notifications older than 30 days', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);
      jest.spyOn(prismaService, '$executeRawUnsafe').mockResolvedValue(150); // 150 deleted

      // Act
      await service.cleanOldNotifications();

      // Assert
      expect(prismaService.$executeRawUnsafe).toHaveBeenCalled();
    });

    it('should skip campaigns with no old notifications', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);
      jest.spyOn(prismaService, '$executeRawUnsafe').mockResolvedValue(0); // 0 deleted

      // Act
      await service.cleanOldNotifications();

      // Assert
      expect(prismaService.$executeRawUnsafe).toHaveBeenCalled();
    });
  });

  describe('sendReengagementNotifications', () => {
    it('should send messages to inactive users', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);

      const inactiveUsers = [
        {
          id: 'user_1',
          fullName: 'María García',
          email: 'maria@test.com',
          lastActivityDate: new Date('2025-01-01'),
        },
      ];

      jest.spyOn(prismaService, '$queryRawUnsafe').mockResolvedValue(inactiveUsers);
      jest.spyOn(notificationsService, 'create').mockResolvedValue({} as any);

      // Act
      await service.sendReengagementNotifications();

      // Assert
      expect(notificationsService.create).toHaveBeenCalledWith(
        mockCampaign.id,
        expect.objectContaining({
          userId: inactiveUsers[0].id,
          type: 'REENGAGEMENT',
          title: 'Te extrañamos en la campaña',
        }),
      );
    });

    it('should limit to 50 users per execution', async () => {
      // Arrange
      const campaigns = [mockCampaign];
      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest.spyOn(prismaService.campaign, 'findUnique').mockResolvedValue({
        schemaName: mockCampaign.schemaName,
      } as any);

      // Create 60 inactive users
      const inactiveUsers = Array.from({ length: 60 }, (_, i) => ({
        id: `user_${i}`,
        fullName: `User ${i}`,
        email: `user${i}@test.com`,
        lastActivityDate: new Date('2025-01-01'),
      }));

      jest.spyOn(prismaService, '$queryRawUnsafe').mockResolvedValue(inactiveUsers.slice(0, 50));

      // Act
      await service.sendReengagementNotifications();

      // Assert - Should only get first 50 due to LIMIT in query
      const calls = (prismaService.$queryRawUnsafe as jest.Mock).mock.calls;
      const query = calls[0][0];
      expect(query).toContain('LIMIT 50');
    });
  });

  describe('error handling', () => {
    it('should log errors but continue processing other campaigns', async () => {
      // Arrange
      const campaigns = [
        mockCampaign,
        { id: 'camp_456', schemaName: 'campaign_test_002', name: 'Test Campaign 2' },
      ];

      jest.spyOn(prismaService.campaign, 'findMany').mockResolvedValue(campaigns as any);
      jest
        .spyOn(eventRemindersService, 'processPendingReminders')
        .mockRejectedValueOnce(new Error('Error campaign 1'))
        .mockResolvedValueOnce({ processed: 3, campaign: 'camp_456' });

      // Act
      await service.processEventReminders();

      // Assert
      expect(eventRemindersService.processPendingReminders).toHaveBeenCalledTimes(2);
    });
  });
});

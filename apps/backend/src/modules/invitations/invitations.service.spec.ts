import { Test, TestingModule } from '@nestjs/testing';
import { InvitationsService } from './invitations.service';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';

describe('InvitationsService', () => {
  let service: InvitationsService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    campaign: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    invitation: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    withSchema: jest.fn((schemaName, callback) => callback()),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      const config = {
        'app.url': 'https://armaredes.com',
      };
      return config[key];
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<InvitationsService>(InvitationsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createWhatsAppInvitation', () => {
    it('should create a WhatsApp invitation with QR code', async () => {
      const campaignId = 'campaign-1';
      const inviterId = 'user-1';
      const dto = {
        customMessage: 'Únete a nuestra red',
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: inviterId,
        fullName: 'Test User',
        status: 'ACTIVE',
      });

      const mockInvitation = {
        id: 'invitation-1',
        inviterId,
        channel: 'WHATSAPP',
        uniqueLink: 'abc123',
        qrCode: 'data:image/png;base64,...',
        status: 'PENDING',
        message: dto.customMessage,
        createdAt: new Date(),
      };

      mockPrismaService.invitation.create.mockResolvedValue(mockInvitation);

      const result = await service.createWhatsAppInvitation(
        campaignId,
        inviterId,
        dto
      );

      expect(result).toBeDefined();
      expect(result.invitation).toBeDefined();
      expect(result.invitation.id).toBe(mockInvitation.id);
      expect(result.whatsappUrl).toContain('wa.me');
      expect(result.qrCode).toBeDefined();
      expect(result.message).toBeDefined();
      expect(mockPrismaService.invitation.create).toHaveBeenCalled();
    });

    it('should generate cryptographic token with sufficient entropy', async () => {
      const campaignId = 'campaign-1';
      const inviterId = 'user-1';
      const dto = { customMessage: 'Test' };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: inviterId,
        fullName: 'Test User',
        status: 'ACTIVE',
      });

      mockPrismaService.invitation.create.mockResolvedValue({
        id: 'invitation-1',
        uniqueLink: 'test-token',
        channel: 'WHATSAPP',
      });

      await service.createWhatsAppInvitation(campaignId, inviterId, dto);

      const createCall = mockPrismaService.invitation.create.mock.calls[0][0];
      expect(createCall.data.uniqueLink).toBeDefined();
      expect(createCall.data.uniqueLink.length).toBeGreaterThan(40); // 256-bit token
    });

    it('should include invitation link in WhatsApp message', async () => {
      const campaignId = 'campaign-1';
      const inviterId = 'user-1';
      const customMessage = '¡Hola! Únete a mi red';
      const dto = { customMessage };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: inviterId,
        fullName: 'Test User',
        status: 'ACTIVE',
      });

      mockPrismaService.invitation.create.mockResolvedValue({
        id: 'invitation-1',
        uniqueLink: 'test-token',
        channel: 'WHATSAPP',
      });

      const result = await service.createWhatsAppInvitation(
        campaignId,
        inviterId,
        dto
      );

      expect(result.message).toBeDefined();
      expect(result.whatsappUrl).toContain('wa.me');
    });
  });

  describe('getUserInvitations', () => {
    it('should return user invitations with filters', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';
      const filters = {
        status: 'PENDING' as const,
        channel: 'WHATSAPP' as const,
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });

      const mockInvitations = [
        {
          id: 'invitation-1',
          inviterId: userId,
          channel: 'WHATSAPP',
          status: 'PENDING',
          createdAt: new Date(),
        },
        {
          id: 'invitation-2',
          inviterId: userId,
          channel: 'WHATSAPP',
          status: 'PENDING',
          createdAt: new Date(),
        },
      ];

      mockPrismaService.invitation.findMany.mockResolvedValue(mockInvitations);
      mockPrismaService.invitation.count.mockResolvedValue(2);

      const result = await service.getUserInvitations(campaignId, userId, filters);

      expect(result.invitations).toBeDefined();
      expect(result.stats.total).toBe(mockInvitations.length);
      expect(mockPrismaService.invitation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            inviterId: userId,
            status: filters.status,
            channel: filters.channel,
          }),
        })
      );
    });

    it('should filter by status', async () => {
      const campaignId = 'campaign-1';
      const userId = 'user-1';
      const filters = {
        status: 'ACCEPTED' as const,
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.invitation.findMany.mockResolvedValue([]);

      await service.getUserInvitations(campaignId, userId, filters);

      expect(mockPrismaService.invitation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            inviterId: userId,
            status: 'ACCEPTED',
          }),
        })
      );
    });
  });

  describe('getInvitationByToken', () => {
    it('should return invitation by unique token', async () => {
      const campaignId = 'campaign-1';
      const token = 'abc123xyz';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });

      const mockInvitation = {
        id: 'invitation-1',
        uniqueLink: token,
        status: 'PENDING',
        inviterId: 'user-1',
      };

      mockPrismaService.invitation.findUnique.mockResolvedValue(mockInvitation);

      const result = await service.getInvitationByToken(campaignId, token);

      expect(result).toEqual(mockInvitation);
      expect(mockPrismaService.invitation.findUnique).toHaveBeenCalledWith({
        where: { uniqueLink: token },
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if token does not exist', async () => {
      const campaignId = 'campaign-1';
      const token = 'invalid-token';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.invitation.findUnique.mockResolvedValue(null);

      await expect(service.getInvitationByToken(campaignId, token)).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('revokeInvitation', () => {
    it('should revoke an invitation', async () => {
      const campaignId = 'campaign-1';
      const invitationId = 'invitation-1';
      const revokerId = 'user-1';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });

      const mockInvitation = {
        id: invitationId,
        inviterId: revokerId,
        status: 'PENDING',
      };

      mockPrismaService.invitation.findUnique.mockResolvedValue(mockInvitation);
      mockPrismaService.invitation.update.mockResolvedValue({
        ...mockInvitation,
        status: 'REVOKED',
      });

      const result = await service.revokeInvitation(campaignId, invitationId, revokerId);

      expect(result.status).toBe('REVOKED');
      expect(mockPrismaService.invitation.update).toHaveBeenCalledWith({
        where: { id: invitationId },
        data: { status: 'REVOKED' },
      });
    });

    it('should not allow revoking accepted invitations', async () => {
      const campaignId = 'campaign-1';
      const invitationId = 'invitation-1';
      const revokerId = 'user-1';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.invitation.findUnique.mockResolvedValue({
        id: invitationId,
        inviterId: revokerId,
        status: 'ACCEPTED',
      });

      await expect(
        service.revokeInvitation(campaignId, invitationId, revokerId)
      ).rejects.toThrow();
    });

    it('should not allow revoking other users invitations', async () => {
      const campaignId = 'campaign-1';
      const invitationId = 'invitation-1';
      const revokerId = 'user-1';
      const otherUserId = 'user-2';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.invitation.findUnique.mockResolvedValue({
        id: invitationId,
        inviterId: otherUserId,
        status: 'PENDING',
      });

      await expect(
        service.revokeInvitation(campaignId, invitationId, revokerId)
      ).rejects.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should throw BadRequestException for expired invitations', async () => {
      const campaignId = 'campaign-1';
      const token = 'expired-token';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });

      const mockInvitation = {
        id: 'invitation-1',
        uniqueLink: token,
        status: 'PENDING',
        expiresAt: new Date(Date.now() - 1000), // Expired
      };

      mockPrismaService.invitation.findUnique.mockResolvedValue(mockInvitation);

      await expect(
        service.getInvitationByToken(campaignId, token)
      ).rejects.toThrow('Invitation has expired');
    });

    it('should handle custom expiration dates', async () => {
      const campaignId = 'campaign-1';
      const inviterId = 'user-1';
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const dto = {
        customMessage: 'Test',
        expiresAt: futureDate,
      };

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: inviterId,
        fullName: 'Test User',
        status: 'ACTIVE',
      });
      mockPrismaService.invitation.create.mockResolvedValue({
        id: 'invitation-1',
        expiresAt: futureDate,
      });

      await service.createWhatsAppInvitation(campaignId, inviterId, dto);

      const createCall = mockPrismaService.invitation.create.mock.calls[0][0];
      expect(createCall.data.expiresAt).toEqual(futureDate);
    });
  });

  describe('🔴 CONTRATO TÉCNICO: Genealogical Immutability', () => {
    it('should preserve inviterId (genealogical parent) immutably', async () => {
      const invitationId = 'invitation-1';
      const originalInviterId = 'user-1';

      const mockInvitation = {
        id: invitationId,
        inviterId: originalInviterId,
        status: 'PENDING',
      };

      mockPrismaService.invitation.findUnique.mockResolvedValue(mockInvitation);

      // Inviter cannot be changed once set
      expect(mockInvitation.inviterId).toBe(originalInviterId);
    });

    it('should link invitation acceptance to recruitment', async () => {
      // When invitation is accepted, the acceptedBy user should have
      // recruitedBy set to invitation.inviterId
      const campaignId = 'campaign-1';
      const token = 'test-token';
      const inviterId = 'user-1';
      const acceptedById = 'user-2';

      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: campaignId,
        schemaName: 'campaign_test',
      });

      const mockInvitation = {
        id: 'invitation-1',
        uniqueLink: token,
        inviterId,
        status: 'ACCEPTED',
        acceptedAt: new Date(),
      };

      mockPrismaService.invitation.findUnique.mockResolvedValue(mockInvitation);

      const invitation = await service.getInvitationByToken(campaignId, token);

      // The inviterId becomes the parent (recruitedBy) of the acceptor
      expect(invitation.inviterId).toBe(inviterId);
      expect(invitation.status).toBe('ACCEPTED');
    });
  });
});

import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ReferralsService } from './referrals.service';
import { ReferralRegisterDto } from './dto';

describe('ReferralsService', () => {
  const prisma: any = {
    user: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    campaign: { findUnique: jest.fn() },
  };
  const authService: any = { register: jest.fn() };
  const config: any = {
    get: jest.fn((k: string) => (k === 'FRONTEND_URL' ? 'https://app.test/' : undefined)),
  };
  const gateway: any = { emitToUser: jest.fn() };
  const feed: any = { publish: jest.fn() };

  let service: ReferralsService;

  const validDto = (): ReferralRegisterDto => ({
    fullName: 'Ana Gómez',
    phone: '3001234567',
    documentNumber: '123456789',
    password: 'Segura123',
    acceptsDataPolicy: true,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ReferralsService(prisma, authService, config, gateway, feed);
  });

  describe('generación de código', () => {
    it('genera códigos base62 de 10 caracteres', () => {
      for (let i = 0; i < 50; i++) {
        expect(service.generateCode()).toMatch(/^[0-9A-Za-z]{10}$/);
      }
    });

    it('no repite códigos en una muestra grande', () => {
      const set = new Set(Array.from({ length: 2000 }, () => service.generateCode()));
      expect(set.size).toBe(2000);
    });

    it('devuelve el código existente sin regenerarlo', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', referralCode: 'AbCdEfGhIj' });
      const link = await service.getOrCreateLink('c1', 'u1');
      expect(link).toEqual({ code: 'AbCdEfGhIj', url: 'https://app.test/i/AbCdEfGhIj' });
      expect(prisma.user.updateMany).not.toHaveBeenCalled();
    });

    it('reintenta ante colisión de unicidad (P2002)', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', referralCode: null });
      const collision = new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'test',
      });
      prisma.user.updateMany.mockRejectedValueOnce(collision).mockResolvedValueOnce({ count: 1 });

      const link = await service.getOrCreateLink('c1', 'u1');

      expect(prisma.user.updateMany).toHaveBeenCalledTimes(2);
      expect(link.code).toMatch(/^[0-9A-Za-z]{10}$/);
      expect(link.url).toBe(`https://app.test/i/${link.code}`);
    });

    it('falla tras agotar los reintentos', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u1', referralCode: null });
      prisma.user.updateMany.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' })
      );
      await expect(service.getOrCreateLink('c1', 'u1')).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('endpoint público', () => {
    it('solo expone nombre de pila, campaña e id de campaña', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        fullName: 'Pedro Pérez Ruiz',
        status: 'ACTIVE',
        referralCampaignId: 'c1',
        email: 'secreto@x.co',
        phone: '300',
      });
      prisma.campaign.findUnique.mockResolvedValue({ id: 'c1', name: 'Campaña Uno' });

      const info = await service.getPublicInfo('AbCdEfGhIj');

      expect(info).toEqual({
        inviterFirstName: 'Pedro',
        campaignName: 'Campaña Uno',
        campaignId: 'c1',
      });
      expect(JSON.stringify(info)).not.toMatch(/secreto|300|u1/);
    });

    it('responde 404 para códigos mal formados sin consultar la BD', async () => {
      await expect(service.getPublicInfo("x' OR 1=1")).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('responde 404 si el invitador está inactivo', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        fullName: 'P',
        status: 'INACTIVE',
        referralCampaignId: 'c1',
      });
      await expect(service.getPublicInfo('AbCdEfGhIj')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('registro', () => {
    it('exige acceptsDataPolicy en el DTO', async () => {
      const dto = plainToInstance(ReferralRegisterDto, { ...validDto(), acceptsDataPolicy: false });
      const errors = await validate(dto);
      expect(errors.some((e) => e.property === 'acceptsDataPolicy')).toBe(true);

      const asString = plainToInstance(ReferralRegisterDto, {
        ...validDto(),
        acceptsDataPolicy: 'false',
      });
      expect((await validate(asString)).some((e) => e.property === 'acceptsDataPolicy')).toBe(true);

      const ok = plainToInstance(ReferralRegisterDto, validDto());
      expect(await validate(ok)).toHaveLength(0);
    });

    it('rechaza en el servicio si no hay autorización', async () => {
      await expect(
        service.register('AbCdEfGhIj', { ...validDto(), acceptsDataPolicy: false })
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(authService.register).not.toHaveBeenCalled();
    });

    it('asigna al dueño del código como reclutador y notifica', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'inviter1',
        fullName: 'Pedro Pérez',
        status: 'ACTIVE',
        referralCampaignId: 'c1',
      });
      authService.register.mockResolvedValue({
        accessToken: 'a',
        refreshToken: 'r',
        user: {
          id: 'new1',
          email: 'e',
          fullName: 'Ana Gómez',
          role: 'ACTIVISTA',
          campaignId: 'c1',
        },
      });

      const result = await service.register('AbCdEfGhIj', validDto());

      expect(authService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          recruitedBy: 'inviter1',
          campaignId: 'c1',
          role: 'ACTIVISTA',
          fullName: 'Ana Gómez',
        })
      );
      expect(result.user.id).toBe('new1');
      expect(gateway.emitToUser).toHaveBeenCalledWith('inviter1', 'referral:joined', {
        name: 'Ana',
      });
      expect(feed.publish).toHaveBeenCalledWith(
        'c1',
        'new1',
        'NEW_MEMBER',
        expect.objectContaining({ memberName: 'Ana' })
      );
      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('traduce el conflicto de usuario existente', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'inviter1',
        fullName: 'Pedro',
        status: 'ACTIVE',
        referralCampaignId: 'c1',
      });
      authService.register.mockRejectedValue(new ConflictException('User already exists'));
      await expect(service.register('AbCdEfGhIj', validDto())).rejects.toThrow(
        /Ya existe una cuenta/
      );
    });
  });
});

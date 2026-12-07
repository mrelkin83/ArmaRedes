import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateItemDto, UpdateItemDto } from './dto/incentives.dto';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  /** Catálogo visible para activistas: solo ítems activos y con existencias. */
  listActive(campaignId: string) {
    return this.prisma.incentiveItem.findMany({
      where: { campaignId, active: true, OR: [{ stock: null }, { stock: { gt: 0 } }] },
      orderBy: [{ category: 'asc' }, { workPointsCost: 'asc' }],
    });
  }

  listAll(campaignId: string) {
    return this.prisma.incentiveItem.findMany({
      where: { campaignId },
      orderBy: [{ active: 'desc' }, { category: 'asc' }, { name: 'asc' }],
    });
  }

  async create(campaignId: string, actorId: string, dto: CreateItemDto) {
    const item = await this.prisma.incentiveItem.create({
      data: {
        campaignId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        category: dto.category,
        unitValueCOP: dto.unitValueCOP,
        workPointsCost: dto.workPointsCost,
        stock: dto.stock ?? null,
        active: dto.active ?? true,
      },
    });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_ITEM_CREATED',
      resource: 'IncentiveItem',
      resourceId: item.id,
      changes: { campaignId, ...dto },
    });
    return item;
  }

  private async findOwned(campaignId: string, id: string) {
    const item = await this.prisma.incentiveItem.findUnique({ where: { id } });
    if (!item || item.campaignId !== campaignId) {
      throw new NotFoundException('Ítem no encontrado');
    }
    return item;
  }

  async update(campaignId: string, id: string, actorId: string, dto: UpdateItemDto) {
    await this.findOwned(campaignId, id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.name !== undefined) data.name = dto.name.trim();
    const item = await this.prisma.incentiveItem.update({ where: { id }, data });
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_ITEM_UPDATED',
      resource: 'IncentiveItem',
      resourceId: id,
      changes: { campaignId, ...dto },
    });
    return item;
  }

  /** Elimina el ítem; si ya tiene canjes solo se desactiva para conservar el rastro. */
  async remove(campaignId: string, id: string, actorId: string) {
    await this.findOwned(campaignId, id);
    const used = await this.prisma.incentiveRedemption.count({ where: { itemId: id } });
    if (used > 0) {
      await this.prisma.incentiveItem.update({ where: { id }, data: { active: false } });
    } else {
      await this.prisma.incentiveItem.delete({ where: { id } });
    }
    await this.audit.createLog({
      userId: actorId,
      action: 'INCENTIVES_ITEM_REMOVED',
      resource: 'IncentiveItem',
      resourceId: id,
      changes: { campaignId, deactivatedOnly: used > 0 },
    });
    return { deleted: used === 0, deactivated: used > 0 };
  }
}

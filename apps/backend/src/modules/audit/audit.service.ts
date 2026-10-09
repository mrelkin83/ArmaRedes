import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuditFiltersDto } from './dto';

export interface CreateAuditLogData {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  changes?: any;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  async createLog(data: CreateAuditLogData) {
    try {
      const log = await this.prisma.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          resource: data.resource,
          resourceId: data.resourceId,
          changes: data.changes || null,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        },
      });

      this.logger.log(`Audit log created: ${data.action} on ${data.resource} by ${data.userId}`);
      return log;
    } catch (error: any) {
      this.logger.error(`Failed to create audit log: ${error?.message || 'Unknown error'}`);
      return null;
    }
  }

  async findAll(filters: AuditFiltersDto) {
    const {
      page = 1,
      limit = 50,
      userId,
      action,
      resource,
      resourceId,
      dateFrom,
      dateTo,
    } = filters;

    const skip = (page - 1) * limit;
    const where: any = {};

    if (userId) where.userId = userId;
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (resource) where.resource = resource;
    if (resourceId) where.resourceId = resourceId;

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data: logs,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    return this.prisma.auditLog.findUnique({
      where: { id },
    });
  }

  async getStats() {
    const [total, byAction, byResource, recentActivity] = await Promise.all([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.groupBy({
        by: ['action'],
        _count: true,
        orderBy: { _count: { action: 'desc' } },
        take: 10,
      }),
      this.prisma.auditLog.groupBy({
        by: ['resource'],
        _count: true,
        orderBy: { _count: { resource: 'desc' } },
        take: 10,
      }),
      this.prisma.auditLog.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24h
          },
        },
      }),
    ]);

    return {
      total,
      last24h: recentActivity,
      topActions: byAction.map((item) => ({
        action: item.action,
        count: item._count,
      })),
      topResources: byResource.map((item) => ({
        resource: item.resource,
        count: item._count,
      })),
    };
  }
}

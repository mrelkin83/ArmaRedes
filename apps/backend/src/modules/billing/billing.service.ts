import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { CreateUsageDto, UpdatePaymentDto } from './dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class BillingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create or update usage record for a campaign month
   */
  async recordUsage(createDto: CreateUsageDto) {
    const existingUsage = await this.prisma.billingUsage.findUnique({
      where: {
        campaignId_month: {
          campaignId: createDto.campaignId,
          month: createDto.month,
        },
      },
    });

    if (existingUsage) {
      return this.prisma.billingUsage.update({
        where: {
          campaignId_month: {
            campaignId: createDto.campaignId,
            month: createDto.month,
          },
        },
        data: {
          activeUsers: createDto.activeUsers,
          amount: new Decimal(createDto.amount),
        },
      });
    }

    return this.prisma.billingUsage.create({
      data: {
        campaignId: createDto.campaignId,
        month: createDto.month,
        activeUsers: createDto.activeUsers,
        amount: new Decimal(createDto.amount),
      },
    });
  }

  /**
   * Get all usage records for a campaign
   */
  async getUsageByCampaign(campaignId: string) {
    return this.prisma.billingUsage.findMany({
      where: { campaignId },
      orderBy: { month: 'desc' },
    });
  }

  /**
   * Get usage for a specific month
   */
  async getUsageByMonth(month: string) {
    return this.prisma.billingUsage.findMany({
      where: { month },
      orderBy: { amount: 'desc' },
    });
  }

  /**
   * Get unpaid invoices
   */
  async getUnpaidInvoices() {
    return this.prisma.billingUsage.findMany({
      where: { paid: false },
      orderBy: { month: 'desc' },
    });
  }

  /**
   * Mark invoice as paid
   */
  async markAsPaid(id: string) {
    const usage = await this.prisma.billingUsage.findUnique({
      where: { id },
    });

    if (!usage) throw new NotFoundException('Billing usage record not found');

    return this.prisma.billingUsage.update({
      where: { id },
      data: {
        paid: true,
        paidAt: new Date(),
      },
    });
  }

  /**
   * Get billing summary for a campaign
   */
  async getCampaignSummary(campaignId: string) {
    const usageRecords = await this.prisma.billingUsage.findMany({
      where: { campaignId },
    });

    const totalAmount = usageRecords.reduce(
      (sum, record) => sum + parseFloat(record.amount.toString()),
      0,
    );

    const paidAmount = usageRecords
      .filter((r) => r.paid)
      .reduce((sum, record) => sum + parseFloat(record.amount.toString()), 0);

    const unpaidAmount = usageRecords
      .filter((r) => !r.paid)
      .reduce((sum, record) => sum + parseFloat(record.amount.toString()), 0);

    return {
      campaignId,
      totalRecords: usageRecords.length,
      totalAmount,
      paidAmount,
      unpaidAmount,
      paidRecords: usageRecords.filter((r) => r.paid).length,
      unpaidRecords: usageRecords.filter((r) => !r.paid).length,
    };
  }

  /**
   * Get billing statistics by month
   */
  async getMonthlyStats(month: string) {
    const usageRecords = await this.prisma.billingUsage.findMany({
      where: { month },
    });

    const totalRevenue = usageRecords.reduce(
      (sum, record) => sum + parseFloat(record.amount.toString()),
      0,
    );

    const paidRevenue = usageRecords
      .filter((r) => r.paid)
      .reduce((sum, record) => sum + parseFloat(record.amount.toString()), 0);

    const totalUsers = usageRecords.reduce((sum, record) => sum + record.activeUsers, 0);

    return {
      month,
      totalCampaigns: usageRecords.length,
      totalRevenue,
      paidRevenue,
      unpaidRevenue: totalRevenue - paidRevenue,
      totalUsers,
      averageUsersPerCampaign: usageRecords.length > 0 ? totalUsers / usageRecords.length : 0,
    };
  }
}

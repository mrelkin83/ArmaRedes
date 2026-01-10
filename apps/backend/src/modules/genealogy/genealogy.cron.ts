import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { createTableReference } from '@/common/utils/sql-helpers';

/**
 * 🔴 CONTRATO TÉCNICO: Alertas Genealógicas Automatizadas
 * Sistema de detección de patrones genealógicos críticos
 *
 * NOTA: Este servicio usa queries SQL raw para compatibilidad con multi-tenancy
 */

@Injectable()
export class GenealogyCronService {
  private readonly logger = new Logger(GenealogyCronService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * 🔴 CRON 1: Detectar crecimiento diario excepcional
   * Se ejecuta todos los días a las 6:00 AM
   */
  @Cron('0 6 * * *')
  async detectDailyGrowth() {
    this.logger.log('🔴 CRON: Detectando crecimiento diario excepcional...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, schemaName: true },
      });

      let totalAlerts = 0;

      for (const campaign of campaigns) {
        const usersTable = createTableReference(campaign.schemaName, 'users');
        const closureTable = createTableReference(campaign.schemaName, 'user_hierarchy_closure');

        // Obtener usuarios con crecimiento excepcional ayer (>10 nuevos reclutas)
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const usersWithGrowth = await this.prisma.$queryRaw<any[]>(
          Prisma.sql`
            SELECT
              u."id",
              u."fullName",
              u."email",
              COUNT(recruited."id") as "newRecruits"
            FROM ${usersTable} u
            LEFT JOIN ${usersTable} recruited
              ON recruited."recruitedBy" = u."id"
              AND recruited."createdAt" >= ${yesterday}
              AND recruited."createdAt" < ${today}
            GROUP BY u."id", u."fullName", u."email"
            HAVING COUNT(recruited."id") >= 10
            ORDER BY "newRecruits" DESC
          `
        );

        for (const user of usersWithGrowth) {
          this.logger.log(
            `🚀 ALERTA: Usuario ${user.fullName} (${user.email}) reclutó ${user.newRecruits} personas ayer!`
          );
          totalAlerts++;
        }
      }

      this.logger.log(`✅ Crecimiento diario: ${totalAlerts} alertas detectadas`);
    } catch (error) {
      this.logger.error('❌ Error en detectDailyGrowth:', error);
    }
  }

  /**
   * 🔴 CRON 2: Identificar líderes semanales
   * Se ejecuta todos los lunes a las 7:00 AM
   */
  @Cron('0 7 * * 1')
  async detectWeeklyLeaders() {
    this.logger.log('🔴 CRON: Identificando líderes semanales...');

    try {
      const campaigns = await this.prisma.campaign.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, schemaName: true },
      });

      for (const campaign of campaigns) {
        const usersTable = createTableReference(campaign.schemaName, 'users');
        const closureTable = createTableReference(campaign.schemaName, 'user_hierarchy_closure');

        // Obtener top 10 reclutadores de la semana
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const topRecruiters = await this.prisma.$queryRaw<any[]>(
          Prisma.sql`
            SELECT
              u."id",
              u."fullName",
              u."email",
              u."role",
              u."points",
              COUNT(recruited."id") as "weeklyRecruits",
              (
                SELECT COUNT(*)
                FROM ${closureTable} c
                WHERE c."ancestorId" = u."id" AND c."depth" > 0
              ) as "totalDescendants"
            FROM ${usersTable} u
            LEFT JOIN ${usersTable} recruited
              ON recruited."recruitedBy" = u."id"
              AND recruited."createdAt" >= ${oneWeekAgo}
            WHERE u."status" = 'ACTIVE'
            GROUP BY u."id", u."fullName", u."email", u."role", u."points"
            HAVING COUNT(recruited."id") > 0
            ORDER BY "weeklyRecruits" DESC, "totalDescendants" DESC
            LIMIT 10
          `
        );

        this.logger.log(`📊 TOP 10 Líderes Semanales - Campaña ${campaign.id}:`);
        topRecruiters.forEach((leader, index) => {
          this.logger.log(
            `   ${index + 1}. ${leader.fullName} - ${leader.weeklyRecruits} reclutas esta semana (Total red: ${leader.totalDescendants})`
          );
        });

        // Otorgar bonus de puntos a top 3
        for (let i = 0; i < Math.min(3, topRecruiters.length); i++) {
          const leader = topRecruiters[i];
          const bonusPoints = [500, 300, 200][i]; // Bonus decreciente

          await this.prisma.$executeRaw(
            Prisma.sql`
              UPDATE ${usersTable}
              SET "points" = "points" + ${bonusPoints}
              WHERE "id" = ${leader.id}
            `
          );

          this.logger.log(`   🏆 Bonus de ${bonusPoints} puntos otorgado a ${leader.fullName}`);
        }
      }

      this.logger.log('✅ Líderes semanales identificados y bonificados');
    } catch (error) {
      this.logger.error('❌ Error en detectWeeklyLeaders:', error);
    }
  }

  /**
   * 🔴 CRON 3: Detectar hitos mensuales (100, 500, 1000, 5000 descendientes)
   * Se ejecuta el día 1 de cada mes a las 8:00 AM
   */
  @Cron('0 8 1 * *')
  async detectMonthlyMilestones() {
    this.logger.log('🔴 CRON: Detectando hitos mensuales...');

    try {
      const milestoneThresholds = [100, 500, 1000, 5000];

      // Obtener invitaciones aceptadas en el último mes
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

      const acceptedInvitations = await this.prisma.invitation.groupBy({
        by: ['inviterId'],
        where: {
          status: 'ACCEPTED',
          acceptedAt: {
            gte: oneMonthAgo,
          },
        },
        _count: {
          id: true,
        },
      });

      let milestonesDetected = 0;

      for (const group of acceptedInvitations) {
        const count = group._count.id;

        // Verificar si alcanzó algún hito
        for (const threshold of milestoneThresholds) {
          if (count >= threshold && count < threshold + 10) {
            milestonesDetected++;
            this.logger.log(`🎉 Usuario ${group.inviterId} alcanzó ${count} invitaciones aceptadas (hito: ${threshold})`);
          }
        }
      }

      this.logger.log(`✅ Hitos mensuales: ${milestonesDetected} detectados`);
    } catch (error) {
      this.logger.error('❌ Error en detectMonthlyMilestones:', error);
    }
  }

  /**
   * 🔴 CRON 4: Detectar invitaciones expiradas
   * Se ejecuta cada 6 horas
   */
  @Cron('0 */6 * * *')
  async detectExpiredInvitations() {
    this.logger.log('🔴 CRON: Detectando invitaciones expiradas...');

    try {
      const now = new Date();

      // Marcar invitaciones expiradas
      const result = await this.prisma.invitation.updateMany({
        where: {
          status: 'PENDING',
          expiresAt: {
            lt: now,
            not: null,
          },
        },
        data: {
          status: 'EXPIRED',
        },
      });

      this.logger.log(`✅ Invitaciones expiradas: ${result.count} marcadas`);
    } catch (error) {
      this.logger.error('❌ Error en detectExpiredInvitations:', error);
    }
  }

  /**
   * CRON 5: Generar reporte semanal de invitaciones
   * Se ejecuta todos los domingos a las 8:00 AM
   */
  @Cron('0 8 * * 0')
  async generateWeeklyReport() {
    this.logger.log('📊 CRON: Generando reporte semanal de invitaciones...');

    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      // Estadísticas de la semana
      const [totalCreated, totalAccepted, totalExpired, totalRevoked] = await Promise.all([
        this.prisma.invitation.count({
          where: { createdAt: { gte: oneWeekAgo } },
        }),
        this.prisma.invitation.count({
          where: { status: 'ACCEPTED', acceptedAt: { gte: oneWeekAgo } },
        }),
        this.prisma.invitation.count({
          where: { status: 'EXPIRED', updatedAt: { gte: oneWeekAgo } },
        }),
        this.prisma.invitation.count({
          where: { status: 'REVOKED', updatedAt: { gte: oneWeekAgo } },
        }),
      ]);

      const conversionRate = totalCreated > 0
        ? ((totalAccepted / totalCreated) * 100).toFixed(2)
        : '0.00';

      this.logger.log('📊 Reporte Semanal de Invitaciones:');
      this.logger.log(`   - Total creadas: ${totalCreated}`);
      this.logger.log(`   - Total aceptadas: ${totalAccepted}`);
      this.logger.log(`   - Total expiradas: ${totalExpired}`);
      this.logger.log(`   - Total revocadas: ${totalRevoked}`);
      this.logger.log(`   - Tasa de conversión: ${conversionRate}%`);

      this.logger.log('✅ Reporte semanal generado');
    } catch (error) {
      this.logger.error('❌ Error en generateWeeklyReport:', error);
    }
  }

  /**
   * CRON 6: Limpieza de invitaciones antiguas
   * Se ejecuta el primer día de cada mes a las 2:00 AM
   */
  @Cron('0 2 1 * *')
  async cleanupOldInvitations() {
    this.logger.log('🧹 CRON: Limpiando invitaciones antiguas...');

    try {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      // Eliminar invitaciones antiguas que no fueron aceptadas
      const result = await this.prisma.invitation.deleteMany({
        where: {
          createdAt: { lt: sixMonthsAgo },
          status: { in: ['EXPIRED', 'REVOKED'] },
        },
      });

      this.logger.log(`✅ Limpieza: ${result.count} invitaciones eliminadas`);
    } catch (error) {
      this.logger.error('❌ Error en cleanupOldInvitations:', error);
    }
  }
}

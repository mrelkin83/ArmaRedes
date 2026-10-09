import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { WitnessCheckInDto, WitnessCheckOutDto } from './dto/witness-checkin.dto';
import { ReportResultsDto } from './dto/report-results.dto';

@Injectable()
export class ElectoralExtendedService {
  private readonly logger = new Logger(ElectoralExtendedService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Check-in de testigo electoral
   */
  async witnessCheckIn(userId: string, checkInDto: WitnessCheckInDto) {
    // Verificar que el usuario es testigo asignado a esta mesa
    const witness = await this.prisma.electoralWitness.findFirst({
      where: {
        userId,
        postId: checkInDto.electoralPostId,
      },
      include: { post: true },
    });

    if (!witness) {
      throw new BadRequestException('Usuario no está asignado como testigo en esta mesa');
    }

    // Verificar que no haya check-in previo sin check-out
    const existingCheckIn = await this.prisma.$queryRaw`
      SELECT * FROM witness_checkins
      WHERE "witnessId" = ${witness.id}
        AND "checkOutAt" IS NULL
      LIMIT 1
    ` as any[];

    if (existingCheckIn && existingCheckIn.length > 0) {
      throw new BadRequestException('Ya existe un check-in activo para este testigo');
    }

    // Crear check-in
    const checkIn = await this.prisma.$executeRaw`
      INSERT INTO witness_checkins (
        id, "witnessId", "electoralPostId", "checkInAt",
        latitude, longitude, notes, metadata, "createdAt", "updatedAt"
      ) VALUES (
        ${this.generateId()},
        ${witness.id},
        ${checkInDto.electoralPostId},
        NOW(),
        ${checkInDto.latitude || null},
        ${checkInDto.longitude || null},
        ${checkInDto.notes || null},
        ${JSON.stringify(checkInDto.metadata || {})}::jsonb,
        NOW(),
        NOW()
      )
    `;

    // Actualizar estado del testigo.
    // 'ACTIVE' no es un valor del enum WitnessStatus; el estado correcto al
    // llegar al puesto es IN_POST.
    await this.prisma.electoralWitness.update({
      where: { id: witness.id },
      data: { status: 'IN_POST', arrivedAt: new Date() },
    });

    this.logger.log(`Testigo ${userId} hizo check-in en mesa ${checkInDto.electoralPostId}`);

    return {
      success: true,
      message: 'Check-in exitoso',
      post: witness.post,
    };
  }

  /**
   * Check-out de testigo electoral
   */
  async witnessCheckOut(userId: string, checkOutDto: WitnessCheckOutDto) {
    // Buscar check-in activo
    const witness = await this.prisma.electoralWitness.findFirst({
      where: { userId },
      include: { post: true },
    });

    if (!witness) {
      throw new NotFoundException('Testigo no encontrado');
    }

    const activeCheckIns = await this.prisma.$queryRaw`
      SELECT * FROM witness_checkins
      WHERE "witnessId" = ${witness.id}
        AND "checkOutAt" IS NULL
      LIMIT 1
    ` as any[];

    if (!activeCheckIns || activeCheckIns.length === 0) {
      throw new BadRequestException('No hay check-in activo para hacer check-out');
    }

    const checkIn = activeCheckIns[0];

    // Actualizar con check-out
    await this.prisma.$executeRaw`
      UPDATE witness_checkins
      SET "checkOutAt" = NOW(),
          "checkOutNotes" = ${checkOutDto.notes || null},
          "checkOutMetadata" = ${JSON.stringify(checkOutDto.metadata || {})}::jsonb,
          "updatedAt" = NOW()
      WHERE id = ${checkIn.id}
    `;

    // Actualizar estado del testigo
    await this.prisma.electoralWitness.update({
      where: { id: witness.id },
      data: { status: 'COMPLETED' as any },
    });

    // Calcular duración
    const checkInTime = new Date(checkIn.checkInAt);
    const checkOutTime = new Date();
    const durationMinutes = Math.floor((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60));

    this.logger.log(`Testigo ${userId} hizo check-out después de ${durationMinutes} minutos`);

    return {
      success: true,
      message: 'Check-out exitoso',
      durationMinutes,
    };
  }

  /**
   * Obtener estado de check-in actual
   */
  async getWitnessCheckInStatus(userId: string) {
    const witness = await this.prisma.electoralWitness.findFirst({
      where: { userId },
      include: { post: true },
    });

    if (!witness) {
      return {
        hasActiveCheckIn: false,
        witness: null,
      };
    }

    const activeCheckIns = await this.prisma.$queryRaw`
      SELECT * FROM witness_checkins
      WHERE "witnessId" = ${witness.id}
        AND "checkOutAt" IS NULL
      LIMIT 1
    ` as any[];

    return {
      hasActiveCheckIn: activeCheckIns && activeCheckIns.length > 0,
      witness,
      checkIn: activeCheckIns && activeCheckIns.length > 0 ? activeCheckIns[0] : null,
      post: witness.post,
    };
  }

  /**
   * Reportar resultados de votación
   */
  async reportResults(userId: string, resultsDto: ReportResultsDto) {
    // Verificar que el usuario es testigo de esta mesa
    const witness = await this.prisma.electoralWitness.findFirst({
      where: {
        userId,
        postId: resultsDto.electoralPostId,
      },
    });

    if (!witness) {
      throw new BadRequestException('Usuario no está asignado como testigo en esta mesa');
    }

    // Validar que los votos cuadren
    const totalReported = resultsDto.results.reduce((sum, r) => sum + r.votes, 0) +
                          resultsDto.blankVotes +
                          resultsDto.nullVotes;

    if (totalReported !== resultsDto.totalVotes) {
      throw new BadRequestException(
        `Los votos reportados (${totalReported}) no coinciden con el total (${resultsDto.totalVotes})`
      );
    }

    // Crear reporte de resultados
    const reportId = this.generateId();
    await this.prisma.$executeRaw`
      INSERT INTO electoral_results (
        id, "electoralPostId", "reportedBy", "totalVotes",
        "blankVotes", "nullVotes", "unmarkedBallots",
        results, "e14Photos", observations, metadata,
        "reportedAt", "createdAt", "updatedAt"
      ) VALUES (
        ${reportId},
        ${resultsDto.electoralPostId},
        ${userId},
        ${resultsDto.totalVotes},
        ${resultsDto.blankVotes},
        ${resultsDto.nullVotes},
        ${resultsDto.unmarkedBallots},
        ${JSON.stringify(resultsDto.results)}::jsonb,
        ${JSON.stringify(resultsDto.e14Photos || [])}::jsonb,
        ${resultsDto.observations || null},
        ${JSON.stringify(resultsDto.metadata || {})}::jsonb,
        NOW(),
        NOW(),
        NOW()
      )
    `;

    this.logger.log(`Resultados reportados para mesa ${resultsDto.electoralPostId} por testigo ${userId}`);

    return {
      success: true,
      message: 'Resultados reportados exitosamente',
      reportId,
    };
  }

  /**
   * Obtener dashboard en tiempo real
   */
  async getDashboard(campaignId?: string) {
    // Total de mesas
    const totalPosts = await this.prisma.electoralPost.count();

    // Testigos asignados
    const totalWitnesses = await this.prisma.electoralWitness.count();

    // Testigos activos (con check-in activo)
    const activeWitnesses = await this.prisma.$queryRaw`
      SELECT COUNT(DISTINCT "witnessId") as count
      FROM witness_checkins
      WHERE "checkOutAt" IS NULL
    ` as any[];

    // Incidentes reportados
    const incidents = await this.prisma.incident.groupBy({
      by: ['status'],
      _count: true,
    });

    const incidentStats = {
      total: incidents.reduce((sum, i) => sum + i._count, 0),
      open: incidents.find(i => i.status === 'OPEN')?._count || 0,
      inProgress: incidents.find(i => i.status === 'IN_PROGRESS')?._count || 0,
      resolved: incidents.find(i => i.status === 'RESOLVED')?._count || 0,
    };

    // Resultados reportados
    const resultsReported = await this.prisma.$queryRaw`
      SELECT COUNT(*) as count FROM electoral_results
    ` as any[];

    // Cobertura
    const coverage = totalPosts > 0
      ? Math.round((resultsReported[0]?.count || 0) / totalPosts * 100)
      : 0;

    // Mesas por estado
    const postsWithResults = await this.prisma.$queryRaw`
      SELECT COUNT(DISTINCT "electoralPostId") as count
      FROM electoral_results
    ` as any[];

    const postsWithWitnesses = totalWitnesses;
    const postsWithoutWitnesses = totalPosts - totalWitnesses;

    return {
      summary: {
        totalPosts,
        totalWitnesses,
        activeWitnesses: activeWitnesses[0]?.count || 0,
        coverage: `${coverage}%`,
      },
      incidents: incidentStats,
      results: {
        reported: resultsReported[0]?.count || 0,
        pending: totalPosts - (resultsReported[0]?.count || 0),
      },
      posts: {
        withResults: postsWithResults[0]?.count || 0,
        withWitnesses: postsWithWitnesses,
        withoutWitnesses: postsWithoutWitnesses,
      },
    };
  }

  /**
   * Obtener resultados consolidados
   */
  async getConsolidatedResults(territoryId?: string) {
    // territoryId llega de la query string: va parametrizado, no concatenado.
    const whereClause = territoryId
      ? Prisma.sql`WHERE ep."territoryId" = ${territoryId}`
      : Prisma.empty;

    return this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        er.*,
        ep.name as "postName",
        ep."territoryId",
        u."fullName" as "reportedByName"
      FROM electoral_results er
      INNER JOIN electoral_posts ep ON er."electoralPostId" = ep.id
      INNER JOIN users u ON er."reportedBy" = u.id
      ${whereClause}
      ORDER BY er."reportedAt" DESC
    `);
  }

  /**
   * Exportar datos oficiales
   */
  async exportOfficialData() {
    // Obtener todos los resultados con información completa
    const data = await this.prisma.$queryRawUnsafe(`
      SELECT
        ep.name as "Mesa",
        ep.address as "Dirección",
        t.name as "Territorio",
        er."totalVotes" as "Total Votos",
        er."blankVotes" as "Votos en Blanco",
        er."nullVotes" as "Votos Nulos",
        er."unmarkedBallots" as "Tarjetas No Marcadas",
        er.results as "Resultados",
        er."reportedAt" as "Hora Reporte",
        u."fullName" as "Reportado Por"
      FROM electoral_results er
      INNER JOIN electoral_posts ep ON er."electoralPostId" = ep.id
      INNER JOIN territories t ON ep."territoryId" = t.id
      INNER JOIN users u ON er."reportedBy" = u.id
      ORDER BY t.name, ep.name
    `);

    return {
      exportDate: new Date().toISOString(),
      totalRecords: (data as any[]).length,
      data,
    };
  }

  /**
   * Obtener incidentes críticos en tiempo real
   */
  async getCriticalIncidents() {
    return this.prisma.incident.findMany({
      where: {
        severity: { in: ['HIGH', 'CRITICAL'] },
        status: { in: ['OPEN', 'IN_PROGRESS'] },
      },
      include: {
        post: {
          include: { territory: true },
        },
      },
      orderBy: [
        { severity: 'desc' },
        { createdAt: 'desc' },
      ],
      take: 20,
    });
  }

  /**
   * Generar ID único
   */
  private generateId(): string {
    return `elec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

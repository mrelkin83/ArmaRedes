import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

/**
 * Resuelve el schema de PostgreSQL que contiene los datos de una campaña.
 *
 * Contexto: el diseño original asumía un schema dedicado por campaña
 * (`campaign_<id>`), pero el aprovisionamiento de tablas nunca se ejecutaba,
 * de modo que esos schemas quedaban vacíos y toda consulta contra ellos
 * fallaba con `42P01 relation does not exist`. Al mismo tiempo, el cliente de
 * Prisma siempre escribe en el schema de la conexión (normalmente `public`),
 * porque genera identificadores totalmente cualificados y `SET search_path` no
 * lo afecta.
 *
 * Este servicio unifica ambos mundos:
 *  - Si la campaña tiene un schema propio REAL (existe y contiene las tablas
 *    de tenant), se usa ese schema.
 *  - Si no, se usa el schema de la conexión de Prisma y se corrige el registro
 *    de la campaña para que ambos caminos (Prisma y SQL crudo) operen sobre
 *    los mismos datos.
 *
 * Además valida el identificador antes de interpolarlo, cerrando la vía de
 * inyección por nombre de schema.
 */
@Injectable()
export class TenantSchemaService {
  private readonly logger = new Logger(TenantSchemaService.name);

  /** Tabla usada como testigo para saber si un schema está aprovisionado. */
  private static readonly PROBE_TABLE = 'users';

  private static readonly IDENTIFIER_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

  private static readonly FORBIDDEN_SCHEMAS = [
    'information_schema',
    'pg_catalog',
    'pg_temp',
    'pg_toast',
  ];

  private defaultSchema?: string;
  private readonly cache = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Schema al que apunta la conexión de Prisma (respeta `?schema=` del
   * DATABASE_URL). Es donde viven realmente las tablas migradas.
   */
  async getDefaultSchema(): Promise<string> {
    if (this.defaultSchema) {
      return this.defaultSchema;
    }

    const rows = await this.prisma.$queryRaw<Array<{ schema: string | null }>>(
      Prisma.sql`SELECT current_schema() AS schema`,
    );

    this.defaultSchema = this.assertSafeIdentifier(rows[0]?.schema || 'public');
    return this.defaultSchema;
  }

  /**
   * Devuelve el schema que debe usarse para los datos de una campaña.
   *
   * @throws NotFoundException si la campaña no existe.
   */
  async getSchemaName(campaignId: string): Promise<string> {
    if (!campaignId) {
      throw new NotFoundException('Campaign not found');
    }

    const cached = this.cache.get(campaignId);
    if (cached) {
      return cached;
    }

    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true, schemaName: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const resolved = await this.resolve(campaign.id, campaign.schemaName);
    this.cache.set(campaignId, resolved);
    return resolved;
  }

  /**
   * Igual que {@link getSchemaName} pero devolviendo también la campaña, para
   * los llamadores que necesitan sus metadatos y evitar una segunda consulta.
   */
  async getCampaignWithSchema(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    const schemaName =
      this.cache.get(campaignId) ??
      (await this.resolve(campaign.id, campaign.schemaName));

    this.cache.set(campaignId, schemaName);

    return { campaign, schemaName };
  }

  /** Invalida la caché de una campaña (o de todas si no se indica). */
  invalidate(campaignId?: string): void {
    if (campaignId) {
      this.cache.delete(campaignId);
    } else {
      this.cache.clear();
    }
  }

  /**
   * Referencia segura `"schema"."tabla"` para componer consultas con
   * `Prisma.sql`.
   */
  async tableRef(campaignId: string, tableName: string): Promise<Prisma.Sql> {
    const schema = await this.getSchemaName(campaignId);
    return Prisma.raw(`"${schema}"."${this.assertSafeIdentifier(tableName)}"`);
  }

  /** Valida un identificador SQL antes de interpolarlo. */
  assertSafeIdentifier(identifier: string): string {
    if (!TenantSchemaService.IDENTIFIER_PATTERN.test(identifier)) {
      throw new Error(`Invalid SQL identifier: ${identifier}`);
    }

    if (TenantSchemaService.FORBIDDEN_SCHEMAS.includes(identifier.toLowerCase())) {
      throw new Error(`Reserved schema name: ${identifier}`);
    }

    return identifier;
  }

  private async resolve(
    campaignId: string,
    declaredSchema: string | null,
  ): Promise<string> {
    const fallback = await this.getDefaultSchema();

    if (declaredSchema && this.isSafe(declaredSchema)) {
      if (declaredSchema === fallback) {
        return fallback;
      }

      if (await this.isProvisioned(declaredSchema)) {
        return declaredSchema;
      }
    }

    this.logger.warn(
      `Campaña ${campaignId}: el schema "${declaredSchema ?? ''}" no está ` +
        `aprovisionado; se usará "${fallback}".`,
    );

    await this.persistSchemaName(campaignId, fallback);

    return fallback;
  }

  private isSafe(identifier: string): boolean {
    try {
      this.assertSafeIdentifier(identifier);
      return true;
    } catch {
      return false;
    }
  }

  /** Un schema se considera aprovisionado si contiene la tabla testigo. */
  private async isProvisioned(schemaName: string): Promise<boolean> {
    const rows = await this.prisma.$queryRaw<Array<{ exists: boolean }>>(
      Prisma.sql`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = ${schemaName}
            AND table_name = ${TenantSchemaService.PROBE_TABLE}
        ) AS "exists"
      `,
    );

    return rows[0]?.exists === true;
  }

  private async persistSchemaName(
    campaignId: string,
    schemaName: string,
  ): Promise<void> {
    try {
      await this.prisma.campaign.update({
        where: { id: campaignId },
        data: { schemaName },
      });
    } catch (error) {
      // Otra campaña ya reclamó ese schemaName (es @unique). No es fatal:
      // la resolución en memoria sigue siendo correcta.
      this.logger.debug(
        `No se pudo persistir schemaName de ${campaignId}: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
  }
}

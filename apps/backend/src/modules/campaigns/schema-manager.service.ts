import { readdirSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';

/**
 * Manages dynamic schema creation for multi-tenant campaigns.
 *
 * El aprovisionamiento replica el DDL de las migraciones de Prisma dentro del
 * schema destino. Antes esta clase reportaba éxito sin crear ninguna tabla, lo
 * que dejaba schemas vacíos y hacía fallar toda consulta de tenant con
 * `42P01 relation does not exist`.
 */
@Injectable()
export class SchemaManagerService {
  private readonly logger = new Logger(SchemaManagerService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create a new schema for a campaign and provision its tables.
   */
  async createCampaignSchema(campaignId: string): Promise<void> {
    const schemaName = this.generateSchemaName(campaignId);

    try {
      await this.prisma.createCampaignSchema(schemaName);
      await this.runMigrationsForSchema(schemaName);

      this.logger.log(`✅ Campaign schema created: ${schemaName}`);
    } catch (error) {
      this.logger.error(`❌ Failed to create campaign schema: ${schemaName}`, error);
      throw error;
    }
  }

  /**
   * Delete a campaign schema (use with extreme caution!)
   */
  async deleteCampaignSchema(campaignId: string): Promise<void> {
    const schemaName = this.generateSchemaName(campaignId);

    try {
      await this.prisma.dropCampaignSchema(schemaName);
      this.logger.log(`✅ Campaign schema deleted: ${schemaName}`);
    } catch (error) {
      this.logger.error(`❌ Failed to delete campaign schema: ${schemaName}`, error);
      throw error;
    }
  }

  /**
   * Generate schema name from campaign ID
   */
  private generateSchemaName(campaignId: string): string {
    return `campaign_${campaignId.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  }

  /**
   * Aplica el DDL de todas las migraciones dentro del schema indicado.
   *
   * Se ejecuta en una única transacción para que `SET search_path` afecte
   * realmente a las sentencias siguientes: con `$executeRawUnsafe` sueltos,
   * cada sentencia puede tomar una conexión distinta del pool y el
   * `search_path` se pierde.
   */
  private async runMigrationsForSchema(schemaName: string): Promise<void> {
    const statements = this.loadMigrationStatements();

    if (statements.length === 0) {
      throw new Error(
        'No se encontraron migraciones para aprovisionar el schema. ' +
          'Verifica que el directorio prisma/migrations esté disponible.',
      );
    }

    await this.prisma.$transaction([
      this.prisma.$executeRawUnsafe(`SET LOCAL search_path TO "${schemaName}"`),
      ...statements.map((statement) =>
        this.prisma.$executeRawUnsafe(statement),
      ),
    ]);

    this.logger.log(
      `Migraciones aplicadas al schema ${schemaName} (${statements.length} sentencias)`,
    );
  }

  /** Lee y ordena el SQL de `prisma/migrations`, dividido por sentencia. */
  private loadMigrationStatements(): string[] {
    const migrationsDir = join(process.cwd(), 'prisma', 'migrations');

    if (!existsSync(migrationsDir)) {
      return [];
    }

    const folders = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    const statements: string[] = [];

    for (const folder of folders) {
      const file = join(migrationsDir, folder, 'migration.sql');

      if (!existsSync(file)) {
        continue;
      }

      statements.push(...this.splitStatements(readFileSync(file, 'utf8')));
    }

    return statements;
  }

  /**
   * Divide un script SQL en sentencias, ignorando comentarios de línea.
   * Las migraciones generadas por Prisma son DDL plano (sin cuerpos de
   * función), por lo que basta con separar por `;` fuera de literales.
   */
  private splitStatements(sql: string): string[] {
    const withoutComments = sql
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n');

    const statements: string[] = [];
    let current = '';
    let inString = false;

    for (let i = 0; i < withoutComments.length; i++) {
      const char = withoutComments[i];

      if (char === "'") {
        // '' escapa una comilla dentro de un literal
        if (inString && withoutComments[i + 1] === "'") {
          current += "''";
          i++;
          continue;
        }
        inString = !inString;
      }

      if (char === ';' && !inString) {
        const statement = current.trim();
        if (statement) {
          statements.push(statement);
        }
        current = '';
        continue;
      }

      current += char;
    }

    const tail = current.trim();
    if (tail) {
      statements.push(tail);
    }

    return statements;
  }
}

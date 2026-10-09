import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(private configService: ConfigService) {
    super({
      datasources: {
        db: {
          url: configService.get<string>('DATABASE_URL'),
        },
      },
      log:
        configService.get('NODE_ENV') === 'development'
          ? ['query', 'info', 'warn', 'error']
          : ['warn', 'error'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Database connected successfully');
    } catch (error) {
      this.logger.error('❌ Database connection failed', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }

  /**
   * Ejecuta el callback en el contexto de datos de un tenant.
   *
   * IMPORTANTE: esta función NO ejecuta `SET search_path`. El cliente de
   * Prisma genera identificadores totalmente cualificados a partir del schema
   * de la conexión, por lo que `search_path` no afectaba a las consultas del
   * ORM: era un no-op que además mutaba el estado de una conexión agrupada
   * (con pgBouncer/Neon esa mutación se filtra a otras peticiones).
   *
   * Se conserva como punto único de extensión para cuando se implemente un
   * cliente por tenant. Ver `TenantSchemaService` para la resolución del
   * schema usado por las consultas SQL crudas.
   */
  async withSchema<T>(_schemaName: string, callback: () => Promise<T>): Promise<T> {
    return callback();
  }

  /**
   * Create a new schema for a campaign
   */
  async createCampaignSchema(schemaName: string): Promise<void> {
    const safeSchema = this.assertSafeSchemaName(schemaName);

    try {
      await this.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${safeSchema}"`);
      this.logger.log(`✅ Created schema: ${safeSchema}`);
    } catch (error) {
      this.logger.error(`❌ Failed to create schema: ${safeSchema}`, error);
      throw error;
    }
  }

  /**
   * Drop a campaign schema (use with caution!)
   */
  async dropCampaignSchema(schemaName: string): Promise<void> {
    const safeSchema = this.assertSafeSchemaName(schemaName);

    if (safeSchema === 'public') {
      throw new Error('Cannot drop public schema');
    }

    try {
      await this.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${safeSchema}" CASCADE`);
      this.logger.log(`✅ Dropped schema: ${safeSchema}`);
    } catch (error) {
      this.logger.error(`❌ Failed to drop schema: ${safeSchema}`, error);
      throw error;
    }
  }

  /** Impide inyección por nombre de schema en sentencias DDL. */
  private assertSafeSchemaName(schemaName: string): string {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schemaName)) {
      throw new Error(`Invalid schema name: ${schemaName}`);
    }

    return schemaName;
  }
}

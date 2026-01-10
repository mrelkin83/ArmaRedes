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
      log: configService.get('NODE_ENV') === 'development'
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
   * Execute raw SQL with tenant schema context
   * Use this for multi-tenant operations
   */
  async withSchema<T>(schemaName: string, callback: () => Promise<T>): Promise<T> {
    try {
      // Set the schema for this connection
      await this.$executeRawUnsafe(`SET search_path TO "${schemaName}"`);
      const result = await callback();
      // Reset to public schema
      await this.$executeRawUnsafe(`SET search_path TO public`);
      return result;
    } catch (error) {
      // Ensure we reset even on error
      await this.$executeRawUnsafe(`SET search_path TO public`);
      throw error;
    }
  }

  /**
   * Create a new schema for a campaign
   */
  async createCampaignSchema(schemaName: string): Promise<void> {
    try {
      // Create the schema
      await this.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);

      // Run migrations for the new schema
      // Note: This requires prisma migrate deploy with schema context
      this.logger.log(`✅ Created schema: ${schemaName}`);
    } catch (error) {
      this.logger.error(`❌ Failed to create schema: ${schemaName}`, error);
      throw error;
    }
  }

  /**
   * Drop a campaign schema (use with caution!)
   */
  async dropCampaignSchema(schemaName: string): Promise<void> {
    if (schemaName === 'public') {
      throw new Error('Cannot drop public schema');
    }

    try {
      await this.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
      this.logger.log(`✅ Dropped schema: ${schemaName}`);
    } catch (error) {
      this.logger.error(`❌ Failed to drop schema: ${schemaName}`, error);
      throw error;
    }
  }
}

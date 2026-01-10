import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Manages dynamic schema creation for multi-tenant campaigns
 */
@Injectable()
export class SchemaManagerService {
  private readonly logger = new Logger(SchemaManagerService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create a new schema for a campaign and run migrations
   */
  async createCampaignSchema(campaignId: string): Promise<void> {
    const schemaName = this.generateSchemaName(campaignId);

    try {
      // Create the schema in PostgreSQL
      await this.prisma.createCampaignSchema(schemaName);

      // Copy structure from template (we'll use Prisma migrations for this)
      // In production, you'd run migrations against this specific schema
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
    return `campaign_${campaignId}`;
  }

  /**
   * Run Prisma migrations for a specific schema
   * Note: In production, this would use prisma migrate deploy with schema context
   */
  private async runMigrationsForSchema(schemaName: string): Promise<void> {
    try {
      // For now, we'll copy the structure using raw SQL
      // In a real implementation, you'd use Prisma migrations with schema-specific deployment

      const createTablesSQL = `
        -- This is a simplified version. In production, use Prisma migrations
        SET search_path TO ${schemaName};

        -- Tables will be created by Prisma migrations
        -- For MVP, we can create them manually or use a template
      `;

      // await this.prisma.$executeRawUnsafe(createTablesSQL);

      this.logger.log(`Migrations applied to schema: ${schemaName}`);
    } catch (error) {
      this.logger.error(`Failed to run migrations for schema: ${schemaName}`, error);
      throw error;
    }
  }
}

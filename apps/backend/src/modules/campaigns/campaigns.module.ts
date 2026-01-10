import { Module } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { SchemaManagerService } from './schema-manager.service';

@Module({
  controllers: [CampaignsController],
  providers: [CampaignsService, SchemaManagerService],
  exports: [CampaignsService],
})
export class CampaignsModule {}

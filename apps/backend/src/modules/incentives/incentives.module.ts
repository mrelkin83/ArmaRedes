import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { IncentivesController } from './incentives.controller';
import { IncentivesSettingsService } from './incentives-settings.service';
import { AgreementsService } from './agreements.service';
import { WorkPointsService } from './work-points.service';
import { CatalogService } from './catalog.service';
import { RedemptionsService } from './redemptions.service';
import { ExportService } from './export.service';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [IncentivesController],
  providers: [
    IncentivesSettingsService,
    AgreementsService,
    WorkPointsService,
    CatalogService,
    RedemptionsService,
    ExportService,
  ],
  exports: [WorkPointsService],
})
export class IncentivesModule {}

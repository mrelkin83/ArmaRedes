import { Module } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { ActivityEvidenceService } from './activity-evidence.service';
import { ActivityAccessService } from './activity-access.service';
import { EvidenceStorageService } from './evidence-storage.service';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GamificationModule } from '../gamification/gamification.module';
import { IncentivesModule } from '../incentives/incentives.module';

@Module({
  imports: [PrismaModule, NotificationsModule, GamificationModule, IncentivesModule],
  controllers: [ActivitiesController],
  providers: [
    ActivitiesService,
    ActivityEvidenceService,
    EvidenceStorageService,
    ActivityAccessService,
  ],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}

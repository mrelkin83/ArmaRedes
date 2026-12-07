import { Module } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { ActivityEvidenceService } from './activity-evidence.service';
import { EvidenceStorageService } from './evidence-storage.service';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GamificationModule } from '../gamification/gamification.module';

@Module({
  imports: [PrismaModule, NotificationsModule, GamificationModule],
  controllers: [ActivitiesController],
  providers: [ActivitiesService, ActivityEvidenceService, EvidenceStorageService],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}

import { Module } from '@nestjs/common';
import { GamificationController } from './gamification.controller';
import { GamificationService } from './gamification.service';
import { PointsService } from './services/points.service';
import { RanksService } from './services/ranks.service';
import { BadgesService } from './services/badges.service';
import { MissionsService } from './services/missions.service';
import { ProgressionService } from './services/progression.service';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { FeedModule } from '../social/feed.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, NotificationsModule, FeedModule],
  controllers: [GamificationController],
  providers: [
    GamificationService,
    PointsService,
    RanksService,
    BadgesService,
    MissionsService,
    ProgressionService,
  ],
  exports: [
    GamificationService,
    PointsService,
    RanksService,
    BadgesService,
    MissionsService,
    ProgressionService,
  ],
})
export class GamificationModule {}

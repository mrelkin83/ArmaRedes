import { Module } from '@nestjs/common';
import { GamificationController } from './gamification.controller';
import { GamificationService } from './gamification.service';
import { PointsService } from './services/points.service';
import { RanksService } from './services/ranks.service';
import { BadgesService } from './services/badges.service';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [GamificationController],
  providers: [GamificationService, PointsService, RanksService, BadgesService],
  exports: [GamificationService, PointsService, RanksService, BadgesService],
})
export class GamificationModule {}

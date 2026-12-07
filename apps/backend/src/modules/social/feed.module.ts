import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FeedService } from './feed.service';

/**
 * Módulo mínimo con FeedService para que Gamification pueda publicar hitos
 * sin dependencia circular con SocialModule (que a su vez usa PointsService).
 */
@Module({
  imports: [PrismaModule, NotificationsModule],
  providers: [FeedService],
  exports: [FeedService],
})
export class FeedModule {}

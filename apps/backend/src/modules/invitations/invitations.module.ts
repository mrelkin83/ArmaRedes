import { Module } from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { InvitationsController } from './invitations.controller';
import { ReferralsService } from './referrals.service';
import { ReferralsController } from './referrals.controller';
import { PublicReferralsController } from './public-referrals.controller';
import { PrismaModule } from '@/database/prisma/prisma.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { FeedModule } from '@/modules/social/feed.module';

@Module({
  imports: [PrismaModule, AuthModule, NotificationsModule, FeedModule],
  controllers: [InvitationsController, ReferralsController, PublicReferralsController],
  providers: [InvitationsService, ReferralsService],
  exports: [InvitationsService, ReferralsService],
})
export class InvitationsModule {}

import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { GamificationModule } from '../gamification/gamification.module';
import { FeedModule } from './feed.module';
import { LeaguesService } from './leagues.service';
import { SocialController } from './social.controller';

@Module({
  imports: [PrismaModule, GamificationModule, FeedModule],
  controllers: [SocialController],
  providers: [LeaguesService],
  exports: [LeaguesService, FeedModule],
})
export class SocialModule {}

import { Module } from '@nestjs/common';
import { EventsService } from './events.service';
import { EventRemindersService } from './reminders.service';
import { EventsController } from './events.controller';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { ActivitiesModule } from '../activities/activities.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, ActivitiesModule, NotificationsModule],
  controllers: [EventsController],
  providers: [EventsService, EventRemindersService],
  exports: [EventsService, EventRemindersService],
})
export class EventsModule {}

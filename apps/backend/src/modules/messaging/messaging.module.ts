import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { WhatsAppService } from './whatsapp.service';
import { SmsService } from './sms.service';
import { EmailService } from './email.service';
import { PushNotificationService } from './push-notification.service';
import { MessagingService } from './messaging.service';
import { SchedulingService } from './scheduling.service';
import { PrismaModule } from '../../database/prisma/prisma.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [
    ConfigModule,
    ScheduleModule.forRoot(),
    PrismaModule,
    EventsModule,
  ],
  providers: [
    WhatsAppService,
    SmsService,
    EmailService,
    PushNotificationService,
    MessagingService,
    SchedulingService,
  ],
  exports: [MessagingService],
})
export class MessagingModule {}

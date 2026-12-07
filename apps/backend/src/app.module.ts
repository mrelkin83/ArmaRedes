import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './modules/auth/auth.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { UsersModule } from './modules/users/users.module';
import { TerritoriesModule } from './modules/territories/territories.module';
import { ActivitiesModule } from './modules/activities/activities.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { IncentivesModule } from './modules/incentives/incentives.module';
import { SocialModule } from './modules/social/social.module';
import { RewardsModule } from './modules/rewards/rewards.module';
import { AuditModule } from './modules/audit/audit.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ElectoralModule } from './modules/electoral/electoral.module';
import { NetworkModule } from './modules/network/network.module';
import { BillingModule } from './modules/billing/billing.module';
import { ReportsModule } from './modules/reports/reports.module';
import { EventsModule } from './modules/events/events.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { GenealogyModule } from './modules/genealogy/genealogy.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { HealthModule } from './modules/health/health.module';
import { PrismaModule } from './database/prisma/prisma.module';
import { RedisModule } from './database/redis/redis.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { databaseConfig } from './config/database.config';
import { jwtConfig } from './config/jwt.config';
import { validateEnv } from './config/env.validation';
import { redisConfig } from './config/redis.config';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, redisConfig],
      envFilePath: ['.env.local', '.env'],
      validate: validateEnv,
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 second
        limit: 10,
      },
      {
        name: 'medium',
        ttl: 60000, // 1 minute
        limit: 100,
      },
      {
        name: 'long',
        ttl: 900000, // 15 minutes
        limit: 1000,
      },
    ]),

    // Schedule (for cron jobs)
    ScheduleModule.forRoot(),

    // Database
    PrismaModule,
    RedisModule,

    // Feature modules
    AuthModule,
    CampaignsModule,
    UsersModule,
    TerritoriesModule,
    ActivitiesModule,
    GamificationModule,
    IncentivesModule,
    SocialModule,
    RewardsModule,
    AuditModule,
    AnalyticsModule,
    ElectoralModule,
    NetworkModule,
    BillingModule,
    ReportsModule,
    EventsModule,
    NotificationsModule,
    SchedulerModule,
    InvitationsModule,
    GenealogyModule,
    PermissionsModule,
    HealthModule,

    // Will add more modules:
    // IntegrationsModule,
  ],
  providers: [
    // Global guards
    // ThrottlerModule estaba configurado pero su guard nunca se registraba,
    // así que el rate limiting no se aplicaba a ninguna ruta.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}

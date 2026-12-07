import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

// PrismaModule y RedisModule son globales: no hace falta importarlos.
@Module({
  controllers: [HealthController],
})
export class HealthModule {}

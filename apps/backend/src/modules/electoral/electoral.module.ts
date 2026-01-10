import { Module } from '@nestjs/common';
import { ElectoralService } from './electoral.service';
import { ElectoralExtendedService } from './electoral-extended.service';
import { ElectoralController } from './electoral.controller';
import { PrismaModule } from '../../database/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ElectoralController],
  providers: [ElectoralService, ElectoralExtendedService],
  exports: [ElectoralService, ElectoralExtendedService],
})
export class ElectoralModule {}

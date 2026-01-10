import { Module } from '@nestjs/common';
import { GenealogyService } from './genealogy.service';
import { GenealogyController } from './genealogy.controller';
import { GenealogyCronService } from './genealogy.cron';
import { PrismaModule } from '../../database/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [GenealogyController],
  providers: [GenealogyService, GenealogyCronService],
  exports: [GenealogyService],
})
export class GenealogyModule {}

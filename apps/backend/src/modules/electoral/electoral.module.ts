import { Module } from '@nestjs/common';
import { ElectoralService } from './electoral.service';
import { ElectoralExtendedService } from './electoral-extended.service';
import { VotingCentersService } from './voting-centers.service';
import { FileStorageService } from './file-storage.service';
import { ElectoralController } from './electoral.controller';
import { VotingCentersController } from './voting-centers.controller';
import { PrismaModule } from '../../database/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  // El orden importa: las rutas literales de ElectoralController
  // (`witnesses/status`, `results/consolidated`) deben resolverse antes que
  // las paramétricas de VotingCentersController (`witnesses/:id`, `results/:id`).
  controllers: [ElectoralController, VotingCentersController],
  providers: [
    ElectoralService,
    ElectoralExtendedService,
    VotingCentersService,
    FileStorageService,
  ],
  exports: [ElectoralService, ElectoralExtendedService, VotingCentersService],
})
export class ElectoralModule {}

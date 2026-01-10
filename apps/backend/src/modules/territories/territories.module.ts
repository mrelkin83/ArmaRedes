import { Module } from '@nestjs/common';
import { TerritoriesService } from './territories.service';
import { TerritoriesController } from './territories.controller';
import { ColombiaDataService } from './colombia-data.service';

@Module({
  controllers: [TerritoriesController],
  providers: [TerritoriesService, ColombiaDataService],
  exports: [TerritoriesService, ColombiaDataService],
})
export class TerritoriesModule {}

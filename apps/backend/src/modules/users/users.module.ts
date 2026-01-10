import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { HierarchyService } from './hierarchy.service';
import { UsersImportService } from './users-import.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, HierarchyService, UsersImportService],
  exports: [UsersService, HierarchyService, UsersImportService],
})
export class UsersModule {}

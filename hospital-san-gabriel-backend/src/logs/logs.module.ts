import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccesoLog } from './entities/acceso-log.entity.js';
import { LogsService } from './logs.service.js';
import { LogsController } from './logs.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([AccesoLog])],
  controllers: [LogsController],
  providers: [LogsService],
  exports: [LogsService],
})
export class LogsModule {}

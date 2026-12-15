import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DoctoresService } from './doctores.service.js';
import { DoctoresController } from './doctores.controller.js';
import { Doctor } from './entities/doctor.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Doctor])],
  controllers: [DoctoresController],
  providers: [DoctoresService],
  exports: [DoctoresService],
})
export class DoctoresModule {}

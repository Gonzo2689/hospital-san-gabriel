import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CitasService } from './citas.service.js';
import { CitasController } from './citas.controller.js';
import { Cita } from './entities/cita.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cita, Doctor])],
  controllers: [CitasController],
  providers: [CitasService],
})
export class CitasModule {}

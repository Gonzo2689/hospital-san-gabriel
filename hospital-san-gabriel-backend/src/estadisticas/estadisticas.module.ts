import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstadisticasController } from './estadisticas.controller.js';
import { EstadisticasService } from './estadisticas.service.js';
import { Cita } from '../citas/entities/cita.entity.js';
import { Paciente } from '../pacientes/entities/paciente.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { Habitacion } from '../habitaciones/entities/habitacion.entity.js';
import { Cama } from '../habitaciones/entities/cama.entity.js';
import { Insumo } from '../inventario/entities/insumo.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cita, Paciente, Doctor, Habitacion, Cama, Insumo])],
  controllers: [EstadisticasController],
  providers: [EstadisticasService],
})
export class EstadisticasModule {}

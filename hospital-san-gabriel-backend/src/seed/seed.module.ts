import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { Paciente } from '../pacientes/entities/paciente.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { Cita } from '../citas/entities/cita.entity.js';
import { Habitacion } from '../habitaciones/entities/habitacion.entity.js';
import { Cama } from '../habitaciones/entities/cama.entity.js';
import { Insumo } from '../inventario/entities/insumo.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Paciente, Doctor, Cita, Habitacion, Cama, Insumo])],
  providers: [SeedService],
})
export class SeedModule {}

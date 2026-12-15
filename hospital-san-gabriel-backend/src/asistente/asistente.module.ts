import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsistenteController } from './asistente.controller.js';
import { AsistenteService } from './asistente.service.js';
import { Cita } from '../citas/entities/cita.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { Habitacion } from '../habitaciones/entities/habitacion.entity.js';
import { Insumo } from '../inventario/entities/insumo.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Cita, Doctor, Habitacion, Insumo])],
  controllers: [AsistenteController],
  providers: [AsistenteService],
})
export class AsistenteModule {}

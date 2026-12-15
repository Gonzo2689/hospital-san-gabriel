import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HabitacionesService } from './habitaciones.service.js';
import { HabitacionesController } from './habitaciones.controller.js';
import { Habitacion } from './entities/habitacion.entity.js';
import { Cama } from './entities/cama.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Habitacion, Cama])],
  controllers: [HabitacionesController],
  providers: [HabitacionesService],
})
export class HabitacionesModule {}

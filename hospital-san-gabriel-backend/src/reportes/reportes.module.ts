import { Module } from '@nestjs/common';
import { PacientesModule } from '../pacientes/pacientes.module.js';
import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';

@Module({
  imports: [PacientesModule],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}

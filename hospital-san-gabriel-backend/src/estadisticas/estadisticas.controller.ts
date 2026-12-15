import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { EstadisticasService } from './estadisticas.service.js';

@ApiTags('Estadísticas')
@ApiBearerAuth()
@Roles('admin')
@Controller('estadisticas')
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  // GET /estadisticas/resumen - Datos reales para los gráficos estadísticos
  @Get('resumen')
  @ApiOperation({ summary: 'Resumen estadístico: citas por día, por especialidad, estado de pacientes y camas' })
  resumen() {
    return this.estadisticasService.resumen();
  }
}

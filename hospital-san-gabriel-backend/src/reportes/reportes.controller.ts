import { Controller, Get, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ReportesService } from './reportes.service.js';

@ApiTags('Reportes PDF')
@ApiBearerAuth()
@Roles('admin')
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  // GET /reportes/pacientes - Descarga el reporte de pacientes en PDF
  @Get('pacientes')
  @ApiOperation({ summary: 'Reporte de pacientes en PDF con membrete del hospital' })
  @ApiProduces('application/pdf')
  async pacientes(): Promise<StreamableFile> {
    const pdf = await this.reportesService.pacientesPdf();
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: 'attachment; filename="reporte-pacientes-hospital-san-gabriel.pdf"',
    });
  }
}

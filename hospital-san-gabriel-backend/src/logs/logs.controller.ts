import { Controller, Get, ParseIntPipe, Query, DefaultValuePipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { LogsService } from './logs.service.js';

@ApiTags('Logs de acceso')
@ApiBearerAuth()
@Roles('admin')
@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  // GET /logs?limite=200 - Bitácora de ingresos y salidas (solo administrador)
  @Get()
  @ApiOperation({ summary: 'Bitácora de accesos (usuario, IP, evento, navegador, fecha y hora)' })
  listar(@Query('limite', new DefaultValuePipe(200), ParseIntPipe) limite: number) {
    return this.logsService.listar(Math.min(Math.max(limite, 1), 1000));
  }
}

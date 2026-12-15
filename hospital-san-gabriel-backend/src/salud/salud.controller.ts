import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Publica } from '../common/decorators/public.decorator.js';

@ApiTags('Salud del sistema')
@Controller('salud')
export class SaludController {
  constructor(@InjectDataSource() private dataSource: DataSource) {}

  // GET /salud - Lo usan Docker y Kubernetes (liveness/readiness) y el panel de despliegue
  @Publica()
  @Get()
  @ApiOperation({ summary: 'Estado de la API y de la conexión con MySQL' })
  async salud() {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException({ estado: 'error', baseDeDatos: 'sin conexión' });
    }
    return {
      estado: 'ok',
      baseDeDatos: 'conectada',
      version: '1.0.0',
      uptimeSegundos: Math.round(process.uptime()),
      fecha: new Date().toISOString(),
    };
  }
}

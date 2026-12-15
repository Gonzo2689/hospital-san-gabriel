import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { HabitacionesService } from './habitaciones.service.js';
import { AsignarCamaDto, CreateHabitacionDto } from './dto/habitacion.dto.js';
import { Habitacion } from './entities/habitacion.entity.js';

@ApiTags('Habitaciones y camas')
@ApiBearerAuth()
@Controller('habitaciones')
export class HabitacionesController {
  constructor(private readonly habitacionesService: HabitacionesService) {}

  // GET /habitaciones - Lo ven admin y paciente (camas disponibles)
  @Get()
  findAll(): Promise<Habitacion[]> {
    return this.habitacionesService.findAll();
  }

  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateHabitacionDto): Promise<Habitacion> {
    return this.habitacionesService.create(dto);
  }

  @Roles('admin')
  @Patch(':id/mantenimiento')
  @ApiOperation({ summary: 'Activa o desactiva el mantenimiento de una sala' })
  mantenimiento(@Param('id', ParseIntPipe) id: number): Promise<Habitacion> {
    return this.habitacionesService.alternarMantenimiento(id);
  }

  @Roles('admin')
  @Post(':id/camas/:numero/asignar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Asigna un paciente a una cama libre' })
  asignar(
    @Param('id', ParseIntPipe) id: number,
    @Param('numero', ParseIntPipe) numero: number,
    @Body() dto: AsignarCamaDto,
  ): Promise<Habitacion> {
    return this.habitacionesService.asignarCama(id, numero, dto);
  }

  @Roles('admin')
  @Post(':id/camas/:numero/liberar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Da el alta médica y libera la cama' })
  liberar(
    @Param('id', ParseIntPipe) id: number,
    @Param('numero', ParseIntPipe) numero: number,
  ): Promise<Habitacion> {
    return this.habitacionesService.liberarCama(id, numero);
  }
}

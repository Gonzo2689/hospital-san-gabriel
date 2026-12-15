import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioToken } from '../common/decorators/usuario-actual.decorator.js';
import { CitasService } from './citas.service.js';
import { CreateCitaDto, UpdateCitaDto } from './dto/create-cita.dto.js';
import { Cita } from './entities/cita.entity.js';

@ApiTags('Citas médicas')
@ApiBearerAuth()
@Controller('citas')
export class CitasController {
  constructor(private readonly citasService: CitasService) {}

  // GET /citas - Admin: todas | Paciente: solo las suyas
  @Get()
  findAll(@UsuarioActual() usuario: UsuarioToken): Promise<Cita[]> {
    return this.citasService.findAll(usuario);
  }

  // GET /citas/ocupadas?doctorId=1&fecha=2026-12-14 - Horas no disponibles
  @Get('ocupadas')
  @ApiOperation({ summary: 'Horas ocupadas de un médico en una fecha' })
  ocupadas(
    @Query('doctorId', ParseIntPipe) doctorId: number,
    @Query('fecha') fecha: string,
  ): Promise<string[]> {
    return this.citasService.horasOcupadas(doctorId, fecha);
  }

  // POST /citas - Agenda una cita (409 si el horario ya está ocupado)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateCitaDto, @UsuarioActual() usuario: UsuarioToken): Promise<Cita> {
    return this.citasService.create(dto, usuario);
  }

  // PATCH /citas/:id - Reprograma la hora o cambia el estado (solo administrador)
  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCitaDto): Promise<Cita> {
    return this.citasService.update(id, dto);
  }
}

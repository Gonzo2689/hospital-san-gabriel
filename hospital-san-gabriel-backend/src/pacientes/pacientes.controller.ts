import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { PacientesService } from './pacientes.service.js';
import { CreatePacienteDto } from './dto/create-paciente.dto.js';
import { UpdatePacienteDto } from './dto/update-paciente.dto.js';
import { Paciente } from './entities/paciente.entity.js';

@ApiTags('Pacientes (CRUD con eliminación lógica)')
@ApiBearerAuth()
@Roles('admin')
@Controller('pacientes')
export class PacientesController {
  constructor(private readonly pacientesService: PacientesService) {}

  // GET /pacientes - Lee todo
  @Get()
  findAll(): Promise<Paciente[]> {
    return this.pacientesService.findAll();
  }

  // GET /pacientes/:id - Lee un paciente
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Paciente> {
    return this.pacientesService.findOne(id);
  }

  // POST /pacientes - Inserta un paciente
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePacienteDto): Promise<Paciente> {
    return this.pacientesService.create(dto);
  }

  // PATCH /pacientes/:id - Actualiza un paciente
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePacienteDto,
  ): Promise<Paciente> {
    return this.pacientesService.update(id, dto);
  }

  // DELETE /pacientes/:id - Baja lógica (no borra el registro)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Eliminación lógica: marca al paciente con estado "Baja Lógica"' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<object> {
    return this.pacientesService.remove(id);
  }

  // PATCH /pacientes/:id/restaurar - Reactiva un paciente dado de baja
  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Restaura un paciente dado de baja lógica' })
  restaurar(@Param('id', ParseIntPipe) id: number): Promise<Paciente> {
    return this.pacientesService.restaurar(id);
  }
}

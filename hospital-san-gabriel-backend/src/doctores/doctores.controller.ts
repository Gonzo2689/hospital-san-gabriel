import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { DoctoresService } from './doctores.service.js';
import { CreateDoctorDto } from './dto/create-doctor.dto.js';
import { UpdateDoctorDto } from './dto/update-doctor.dto.js';
import { Doctor } from './entities/doctor.entity.js';

@ApiTags('Personal médico')
@ApiBearerAuth()
@Controller('doctores')
export class DoctoresController {
  constructor(private readonly doctoresService: DoctoresService) {}

  // GET /doctores - Lo ven administradores y pacientes (directorio médico)
  @Get()
  findAll(): Promise<Doctor[]> {
    return this.doctoresService.findAll();
  }

  @Roles('admin')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateDoctorDto): Promise<Doctor> {
    return this.doctoresService.create(dto);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDoctorDto): Promise<Doctor> {
    return this.doctoresService.update(id, dto);
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateDoctorDto } from './dto/create-doctor.dto.js';
import { UpdateDoctorDto } from './dto/update-doctor.dto.js';
import { Doctor } from './entities/doctor.entity.js';

@Injectable()
export class DoctoresService {
  constructor(@InjectRepository(Doctor) private repo: Repository<Doctor>) {}

  findAll(): Promise<Doctor[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<Doctor> {
    const doctor = await this.repo.findOneBy({ id });
    if (!doctor) throw new NotFoundException(`Doctor con ID ${id} no existe`);
    return doctor;
  }

  create(dto: CreateDoctorDto): Promise<Doctor> {
    return this.repo.save(
      this.repo.create({
        ...dto,
        nombre: dto.nombre.trim(),
        especialidad: dto.especialidad.trim(),
        email: dto.email.trim().toLowerCase(),
        estado: dto.estado ?? 'Disponible',
      }),
    );
  }

  async update(id: number, dto: UpdateDoctorDto): Promise<Doctor> {
    const doctor = await this.findOne(id);
    Object.assign(doctor, dto);
    return this.repo.save(doctor);
  }
}

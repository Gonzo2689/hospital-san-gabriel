import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePacienteDto } from './dto/create-paciente.dto.js';
import { UpdatePacienteDto } from './dto/update-paciente.dto.js';
import { EstadoPaciente, Paciente } from './entities/paciente.entity.js';

const normalizaCi = (ci: string) => ci.trim().toUpperCase().replace(/\s+/g, ' ');

@Injectable()
export class PacientesService {
  constructor(@InjectRepository(Paciente) private repo: Repository<Paciente>) {}

  // Lee todos (incluye los dados de baja lógica; el frontend los filtra)
  findAll(): Promise<Paciente[]> {
    return this.repo.find({ order: { creadoEn: 'DESC', id: 'DESC' } });
  }

  async findOne(id: number): Promise<Paciente> {
    const paciente = await this.repo.findOneBy({ id });
    if (!paciente) throw new NotFoundException(`Paciente con ID ${id} no existe`);
    return paciente;
  }

  private async verificaCiLibre(ci: string, ignorarId?: number) {
    const existente = await this.repo.findOneBy({ ci });
    if (existente && existente.id !== ignorarId) {
      throw new ConflictException(`Ya existe un paciente registrado con el CI ${ci}`);
    }
  }

  async create(dto: CreatePacienteDto): Promise<Paciente> {
    const ci = normalizaCi(dto.ci);
    await this.verificaCiLibre(ci);
    const estado = (dto.estado ?? 'Activo') as EstadoPaciente;
    const paciente = this.repo.create({
      ...dto,
      ci,
      nombre: dto.nombre.trim(),
      email: dto.email.trim().toLowerCase(),
      estado,
      eliminado: estado === 'Baja Lógica',
    });
    return this.repo.save(paciente);
  }

  async update(id: number, dto: UpdatePacienteDto): Promise<Paciente> {
    const paciente = await this.findOne(id);
    if (dto.ci !== undefined) {
      dto.ci = normalizaCi(dto.ci);
      await this.verificaCiLibre(dto.ci, id);
    }
    if (dto.nombre !== undefined) dto.nombre = dto.nombre.trim();
    if (dto.email !== undefined) dto.email = dto.email.trim().toLowerCase();
    Object.assign(paciente, dto);
    if (dto.estado !== undefined) {
      paciente.eliminado = dto.estado === 'Baja Lógica';
    }
    return this.repo.save(paciente);
  }

  // Eliminación LÓGICA: el registro se conserva con estado "Baja Lógica"
  async remove(id: number): Promise<object> {
    const paciente = await this.findOne(id);
    paciente.eliminado = true;
    paciente.estado = 'Baja Lógica';
    await this.repo.save(paciente);
    return { mensaje: 'Baja lógica aplicada al paciente' };
  }

  async restaurar(id: number): Promise<Paciente> {
    const paciente = await this.findOne(id);
    paciente.eliminado = false;
    paciente.estado = 'Activo';
    return this.repo.save(paciente);
  }
}

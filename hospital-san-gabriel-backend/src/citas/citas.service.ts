import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { hoyLaPaz } from '../common/cliente.util.js';
import type { UsuarioToken } from '../common/decorators/usuario-actual.decorator.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { CreateCitaDto, UpdateCitaDto } from './dto/create-cita.dto.js';
import { Cita } from './entities/cita.entity.js';

const normalizaCi = (ci: string) => ci.trim().toUpperCase().replace(/\s+/g, ' ');
const sinEspacios = (ci: string) => ci.replace(/\s+/g, '').toUpperCase();

@Injectable()
export class CitasService {
  constructor(
    @InjectRepository(Cita) private citasRepo: Repository<Cita>,
    @InjectRepository(Doctor) private doctoresRepo: Repository<Doctor>,
  ) {}

  /** El administrador ve todas; el paciente solo las suyas (por su CI). */
  async findAll(usuario: UsuarioToken): Promise<Cita[]> {
    const citas = await this.citasRepo.find({ order: { fecha: 'ASC', hora: 'ASC', id: 'ASC' } });
    if (usuario.rol === 'admin') return citas;
    const miCi = sinEspacios(usuario.ci);
    return citas.filter(c => sinEspacios(c.pacienteCi) === miCi);
  }

  /** Horas ya ocupadas de un médico en una fecha (visible para todos los usuarios). */
  async horasOcupadas(doctorId: number, fecha: string): Promise<string[]> {
    const citas = await this.citasRepo.find({ where: { doctor: { id: doctorId }, fecha } });
    return citas.filter(c => c.estado !== 'Cancelada').map(c => c.hora);
  }

  private async verificaHorarioLibre(doctorId: number, fecha: string, hora: string, ignorarId?: number) {
    const choques = await this.citasRepo.find({
      where: { doctor: { id: doctorId }, fecha, hora, ...(ignorarId ? { id: Not(ignorarId) } : {}) },
    });
    if (choques.some(c => c.estado !== 'Cancelada')) {
      throw new ConflictException(
        `Horario ocupado: el médico ya tiene una cita el ${fecha} a las ${hora}. Elige otra hora.`,
      );
    }
  }

  async create(dto: CreateCitaDto, usuario: UsuarioToken): Promise<Cita> {
    const doctor = await this.doctoresRepo.findOneBy({ id: dto.doctorId });
    if (!doctor) throw new NotFoundException(`Doctor con ID ${dto.doctorId} no existe`);
    if (dto.fecha < hoyLaPaz()) {
      throw new BadRequestException('No se puede agendar una cita en una fecha pasada.');
    }

    let pacienteNombre = dto.pacienteNombre?.trim();
    let pacienteCi = dto.pacienteCi ? normalizaCi(dto.pacienteCi) : undefined;
    if (usuario.rol === 'user') {
      // El paciente solo puede reservar para sí mismo
      pacienteNombre = usuario.nombre;
      pacienteCi = usuario.ci;
    } else if (!pacienteNombre || !pacienteCi) {
      throw new BadRequestException('Ingresa el nombre y el CI del paciente.');
    }

    await this.verificaHorarioLibre(doctor.id, dto.fecha, dto.hora);

    const cita = this.citasRepo.create({
      doctor,
      pacienteNombre,
      pacienteCi,
      fecha: dto.fecha,
      hora: dto.hora,
      motivo: dto.motivo?.trim() || 'Consulta externa general',
      estado: usuario.rol === 'admin' ? 'Confirmada' : 'Pendiente',
    });
    return this.citasRepo.save(cita);
  }

  async update(id: number, dto: UpdateCitaDto): Promise<Cita> {
    const cita = await this.citasRepo.findOneBy({ id });
    if (!cita) throw new NotFoundException(`Cita con ID ${id} no existe`);

    const nuevaHora = dto.hora ?? cita.hora;
    const nuevoEstado = dto.estado ?? cita.estado;
    if (nuevoEstado !== 'Cancelada') {
      await this.verificaHorarioLibre(cita.doctor.id, cita.fecha, nuevaHora, cita.id);
    }
    cita.hora = nuevaHora;
    cita.estado = nuevoEstado;
    return this.citasRepo.save(cita);
  }
}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AsignarCamaDto, CreateHabitacionDto } from './dto/habitacion.dto.js';
import { Cama } from './entities/cama.entity.js';
import { Habitacion } from './entities/habitacion.entity.js';

@Injectable()
export class HabitacionesService {
  constructor(
    @InjectRepository(Habitacion) private habRepo: Repository<Habitacion>,
    @InjectRepository(Cama) private camaRepo: Repository<Cama>,
  ) {}

  async findAll(): Promise<Habitacion[]> {
    const lista = await this.habRepo.find({ relations: { camas: true }, order: { id: 'ASC' } });
    lista.forEach(h => h.camas.sort((a, b) => a.numero - b.numero));
    return lista;
  }

  async findOne(id: number): Promise<Habitacion> {
    const hab = await this.habRepo.findOne({ where: { id }, relations: { camas: true } });
    if (!hab) throw new NotFoundException(`Habitación con ID ${id} no existe`);
    hab.camas.sort((a, b) => a.numero - b.numero);
    return hab;
  }

  async create(dto: CreateHabitacionDto): Promise<Habitacion> {
    const numero = dto.numero.trim();
    if (await this.habRepo.findOneBy({ numero })) {
      throw new ConflictException(`Ya existe la habitación "${numero}"`);
    }
    const camas = Array.from({ length: dto.totalCamas }, (_, i) =>
      this.camaRepo.create({ numero: i + 1, pacienteNombre: null, ingresadoEn: null }),
    );
    const hab = this.habRepo.create({ ...dto, numero, camas });
    const guardada = await this.habRepo.save(hab);
    return this.findOne(guardada.id);
  }

  async alternarMantenimiento(id: number): Promise<Habitacion> {
    const hab = await this.findOne(id);
    if (!hab.mantenimiento && hab.camas.some(c => c.pacienteNombre)) {
      throw new ConflictException(
        'Da de alta a los pacientes antes de poner la sala en mantenimiento.',
      );
    }
    hab.mantenimiento = !hab.mantenimiento;
    await this.habRepo.save({ id: hab.id, mantenimiento: hab.mantenimiento });
    return hab;
  }

  private async buscarCama(habitacionId: number, numero: number) {
    const hab = await this.findOne(habitacionId);
    const cama = hab.camas.find(c => c.numero === numero);
    if (!cama) throw new NotFoundException(`La cama ${numero} no existe en ${hab.numero}`);
    return { hab, cama };
  }

  async asignarCama(habitacionId: number, numero: number, dto: AsignarCamaDto): Promise<Habitacion> {
    const { hab, cama } = await this.buscarCama(habitacionId, numero);
    if (hab.mantenimiento) throw new ConflictException(`${hab.numero} está en mantenimiento.`);
    if (cama.pacienteNombre) throw new ConflictException(`La cama ${numero} ya está ocupada.`);
    cama.pacienteNombre = dto.pacienteNombre.trim();
    cama.ingresadoEn = new Date();
    await this.camaRepo.save(cama);
    return this.findOne(habitacionId);
  }

  async liberarCama(habitacionId: number, numero: number): Promise<Habitacion> {
    const { cama } = await this.buscarCama(habitacionId, numero);
    cama.pacienteNombre = null;
    cama.ingresadoEn = null;
    await this.camaRepo.save(cama);
    return this.findOne(habitacionId);
  }
}

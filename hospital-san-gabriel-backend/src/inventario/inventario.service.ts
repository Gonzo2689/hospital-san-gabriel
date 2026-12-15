import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AjustarStockDto, CreateInsumoDto } from './dto/insumo.dto.js';
import { Insumo } from './entities/insumo.entity.js';

@Injectable()
export class InventarioService {
  constructor(@InjectRepository(Insumo) private repo: Repository<Insumo>) {}

  findAll(): Promise<Insumo[]> {
    return this.repo.find({ order: { id: 'DESC' } });
  }

  create(dto: CreateInsumoDto): Promise<Insumo> {
    return this.repo.save(
      this.repo.create({ ...dto, nombre: dto.nombre.trim(), unidad: dto.unidad?.trim() || 'unidades' }),
    );
  }

  async ajustar(id: number, dto: AjustarStockDto): Promise<Insumo> {
    const insumo = await this.repo.findOneBy({ id });
    if (!insumo) throw new NotFoundException(`Insumo con ID ${id} no existe`);
    insumo.stock = Math.max(0, insumo.stock + dto.delta);
    return this.repo.save(insumo);
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccesoLog, EventoAcceso } from './entities/acceso-log.entity.js';

@Injectable()
export class LogsService {
  constructor(@InjectRepository(AccesoLog) private repo: Repository<AccesoLog>) {}

  registrar(datos: {
    usuario: string;
    rol: string;
    ip: string;
    navegador: string;
    evento: EventoAcceso;
  }) {
    return this.repo.save(this.repo.create(datos));
  }

  listar(limite = 200) {
    return this.repo.find({ order: { fecha: 'DESC', id: 'DESC' }, take: limite });
  }
}

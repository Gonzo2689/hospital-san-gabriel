import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hoyLaPaz, sumaDias } from '../common/cliente.util.js';
import { Cita } from '../citas/entities/cita.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { Cama } from '../habitaciones/entities/cama.entity.js';
import { Habitacion } from '../habitaciones/entities/habitacion.entity.js';
import { Insumo } from '../inventario/entities/insumo.entity.js';
import { Paciente } from '../pacientes/entities/paciente.entity.js';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Estadísticas reales calculadas desde la base de datos (alimentan los gráficos). */
@Injectable()
export class EstadisticasService {
  constructor(
    @InjectRepository(Cita) private citas: Repository<Cita>,
    @InjectRepository(Paciente) private pacientes: Repository<Paciente>,
    @InjectRepository(Doctor) private doctores: Repository<Doctor>,
    @InjectRepository(Habitacion) private habitaciones: Repository<Habitacion>,
    @InjectRepository(Cama) private camas: Repository<Cama>,
    @InjectRepository(Insumo) private insumos: Repository<Insumo>,
  ) {}

  async resumen() {
    const hoy = hoyLaPaz();
    const todasCitas = (await this.citas.find()).filter(c => c.estado !== 'Cancelada');
    const pacientes = await this.pacientes.find();
    const insumos = await this.insumos.find();

    // Ventana de 7 días: 3 antes de hoy, hoy y 3 después
    const citasPorDia = Array.from({ length: 7 }, (_, i) => {
      const fecha = sumaDias(hoy, i - 3);
      const dia = DIAS[new Date(`${fecha}T12:00:00Z`).getUTCDay()];
      return { fecha, dia, total: todasCitas.filter(c => c.fecha === fecha).length, esHoy: fecha === hoy };
    });

    const porEspecialidad = new Map<string, number>();
    todasCitas.forEach(c => {
      const e = c.doctor.especialidad;
      porEspecialidad.set(e, (porEspecialidad.get(e) ?? 0) + 1);
    });

    const salasActivas = await this.habitaciones.find({ where: { mantenimiento: false } });
    const camasActivas = await this.camas.find({ relations: { habitacion: true } });
    const idsActivas = new Set(salasActivas.map(h => h.id));
    const camasUtiles = camasActivas.filter(c => idsActivas.has(c.habitacion.id));
    const ocupadas = camasUtiles.filter(c => c.pacienteNombre).length;

    return {
      hoy,
      totales: {
        pacientesVigentes: pacientes.filter(p => !p.eliminado).length,
        pacientesBaja: pacientes.filter(p => p.eliminado).length,
        citas: todasCitas.length,
        citasPendientes: todasCitas.filter(c => c.estado === 'Pendiente').length,
        doctores: await this.doctores.count(),
        insumosCriticos: insumos.filter(i => i.stock <= i.stockMinimo).length,
      },
      camas: {
        total: camasUtiles.length,
        ocupadas,
        libres: camasUtiles.length - ocupadas,
        ocupacionPct: camasUtiles.length ? Math.round((ocupadas / camasUtiles.length) * 100) : 0,
      },
      citasPorDia,
      citasPorEspecialidad: [...porEspecialidad.entries()]
        .map(([especialidad, total]) => ({ especialidad, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6),
      pacientesPorEstado: ['Activo', 'En tratamiento', 'Alta', 'Baja Lógica'].map(estado => ({
        estado,
        total: pacientes.filter(p => p.estado === estado).length,
      })),
    };
  }
}

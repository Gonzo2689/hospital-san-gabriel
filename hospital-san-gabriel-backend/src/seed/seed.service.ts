import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { hoyLaPaz, sumaDias } from '../common/cliente.util.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
import { Paciente } from '../pacientes/entities/paciente.entity.js';
import { Doctor } from '../doctores/entities/doctor.entity.js';
import { Cita } from '../citas/entities/cita.entity.js';
import { Habitacion } from '../habitaciones/entities/habitacion.entity.js';
import { Cama } from '../habitaciones/entities/cama.entity.js';
import { Insumo } from '../inventario/entities/insumo.entity.js';

/** Carga datos iniciales de demostración si las tablas están vacías. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private config: ConfigService,
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    @InjectRepository(Paciente) private pacientes: Repository<Paciente>,
    @InjectRepository(Doctor) private doctores: Repository<Doctor>,
    @InjectRepository(Cita) private citas: Repository<Cita>,
    @InjectRepository(Habitacion) private habitaciones: Repository<Habitacion>,
    @InjectRepository(Cama) private camas: Repository<Cama>,
    @InjectRepository(Insumo) private insumos: Repository<Insumo>,
  ) {}

  async onApplicationBootstrap() {
    if (this.config.get('SEMBRAR_DATOS') === 'false') return;
    await this.sembrarUsuarios();
    await this.sembrarPacientes();
    await this.sembrarDoctoresYCitas();
    await this.sembrarHabitaciones();
    await this.sembrarInventario();
  }

  private async sembrarUsuarios() {
    if ((await this.usuarios.count()) > 0) return;
    const adminPass = this.config.get('ADMIN_PASSWORD') ?? 'SanGabriel2026!';
    const pacientePass = this.config.get('PACIENTE_PASSWORD') ?? 'Paciente2026!';
    await this.usuarios.save([
      this.usuarios.create({
        nombre: 'Admin San Gabriel',
        ci: '1000001 LP',
        email: 'admin@hospitalsangabriel.bo',
        passwordHash: await bcrypt.hash(adminPass, 10),
        rol: 'admin',
      }),
      this.usuarios.create({
        nombre: 'Valentina Mamani Quispe',
        ci: '6849201 LP',
        email: 'paciente@hospitalsangabriel.bo',
        passwordHash: await bcrypt.hash(pacientePass, 10),
        rol: 'user',
      }),
    ]);
    this.logger.log('Usuarios de demostración creados (admin y paciente).');
  }

  private async sembrarPacientes() {
    if ((await this.pacientes.count()) > 0) return;
    const p = (
      ci: string, nombre: string, email: string, celular: string, edad: number,
      genero: string, grupoSanguineo: string, diagnostico: string, estado: Paciente['estado'],
    ) =>
      this.pacientes.create({
        ci, nombre, email, celular, edad, genero, grupoSanguineo, diagnostico, estado,
        eliminado: estado === 'Baja Lógica',
      });
    await this.pacientes.save([
      p('6849201 LP', 'Valentina Mamani Quispe', 'valentina.mamani@gmail.com', '71245689', 29, 'Femenino', 'O+', 'Control prenatal', 'Activo'),
      p('4829104 LP', 'Diego Fernández Choque', 'diego.fernandez@outlook.com', '70122345', 45, 'Masculino', 'A+', 'Hipertensión arterial', 'En tratamiento'),
      p('8392011 LP', 'Camila Mendoza Condori', 'camila.mendoza@gmail.com', '76533210', 34, 'Femenino', 'B+', 'Cefalea / Migraña', 'Activo'),
      p('3492018 LP', 'Andrés Vargas Apaza', 'andres.vargas@yahoo.es', '72088765', 61, 'Masculino', 'O-', 'Diabetes mellitus tipo 2', 'En tratamiento'),
      p('9102934 LP', 'Lucía Salazar Huanca', 'lucia.salazar@gmail.com', '69910233', 22, 'Femenino', 'AB+', 'Faringitis aguda', 'Alta'),
      p('5192837 CB', 'Mateo Quiroga Torrico', 'mateo.quiroga@gmail.com', '77722011', 52, 'Masculino', 'A-', 'Lumbalgia mecánica', 'Baja Lógica'),
    ]);
  }

  private async sembrarDoctoresYCitas() {
    if ((await this.doctores.count()) === 0) {
      const d = (nombre: string, especialidad: string, turno: string, email: string, celular: string, estado: Doctor['estado']) =>
        this.doctores.create({ nombre, especialidad, turno, email, celular, estado });
      await this.doctores.save([
        d('Mariana López', 'Ginecología y Obstetricia', 'Mañana (07:30 - 13:30)', 'm.lopez@hospitalsangabriel.bo', '70511223', 'Disponible'),
        d('Carlos Méndez', 'Cardiología', 'Mañana (08:00 - 14:00)', 'c.mendez@hospitalsangabriel.bo', '70522334', 'En consulta'),
        d('Sofía Herrera', 'Neurología', 'Tarde (13:30 - 19:30)', 's.herrera@hospitalsangabriel.bo', '70533445', 'Disponible'),
        d('Gabriel Torres', 'Medicina Interna', 'Mañana (08:00 - 14:00)', 'g.torres@hospitalsangabriel.bo', '70544556', 'Disponible'),
        d('Elena Aguilar', 'Pediatría', 'Tarde (14:00 - 20:00)', 'e.aguilar@hospitalsangabriel.bo', '70555667', 'Disponible'),
        d('Roberto Villarroel', 'Traumatología', 'Guardia 24h', 'r.villarroel@hospitalsangabriel.bo', '70566778', 'En consulta'),
      ]);
    }
    if ((await this.citas.count()) > 0) return;
    const docs = await this.doctores.find({ order: { id: 'ASC' } });
    const hoy = hoyLaPaz();
    const manana = sumaDias(hoy, 1);
    const c = (i: number, nombre: string, ci: string, fecha: string, hora: string, motivo: string, estado: Cita['estado']) =>
      this.citas.create({ doctor: docs[i], pacienteNombre: nombre, pacienteCi: ci, fecha, hora, motivo, estado });
    await this.citas.save([
      c(0, 'Valentina Mamani Quispe', '6849201 LP', manana, '08:30', 'Control ecográfico mensual', 'Confirmada'),
      c(1, 'Diego Fernández Choque', '4829104 LP', manana, '09:30', 'Electrocardiograma y presión', 'Pendiente'),
      c(2, 'Camila Mendoza Condori', '8392011 LP', manana, '14:00', 'Evaluación cefalea crónica', 'Confirmada'),
      c(3, 'Andrés Vargas Apaza', '3492018 LP', hoy, '17:00', 'Control glucemia trimestral', 'Confirmada'),
      c(4, 'Lucía Salazar Huanca', '9102934 LP', hoy, '17:30', 'Revisión post-tratamiento', 'Pendiente'),
    ]);
  }

  private async sembrarHabitaciones() {
    if ((await this.habitaciones.count()) > 0) return;
    const ayer = new Date(Date.now() - 24 * 3600 * 1000);
    const sala = (numero: string, area: string, piso: string, totalCamas: number, ocupantes: (string | null)[], mantenimiento = false) =>
      this.habitaciones.create({
        numero, area, piso, totalCamas, mantenimiento,
        camas: Array.from({ length: totalCamas }, (_, i) =>
          this.camas.create({
            numero: i + 1,
            pacienteNombre: ocupantes[i] ?? null,
            ingresadoEn: ocupantes[i] ? ayer : null,
          }),
        ),
      });
    await this.habitaciones.save([
      sala('Sala 101', 'Medicina Interna', 'Piso 1', 2, ['Andrés Vargas Apaza', null]),
      sala('Sala 102', 'Medicina Interna', 'Piso 1', 2, ['Diego Fernández Choque', 'Carlos Ticona Mamani']),
      sala('Sala 103', 'Maternidad y Ginecología', 'Piso 1', 2, [null, null]),
      sala('Sala 104', 'Maternidad y Ginecología', 'Piso 1', 2, ['Valentina Mamani Quispe', null]),
      sala('Sala 201', 'Terapia Intensiva (UCI)', 'Piso 2', 1, ['Jorge Luis Condori']),
      sala('Sala 202', 'Terapia Intensiva (UCI)', 'Piso 2', 1, [null]),
      sala('Sala 203', 'Pediatría General', 'Piso 2', 3, ['Mateo Quispe Flores', null, null]),
      sala('Sala 204', 'Traumatología y Cirugía', 'Piso 2', 2, [null, null], true),
    ]);
  }

  private async sembrarInventario() {
    if ((await this.insumos.count()) > 0) return;
    const i = (nombre: string, categoria: string, stock: number, stockMinimo: number, unidad: string) =>
      this.insumos.create({ nombre, categoria, stock, stockMinimo, unidad });
    await this.insumos.save([
      i('Paracetamol 500mg (Tabletas)', 'Analgésicos', 450, 100, 'unidades'),
      i('Amoxicilina + Ácido Clavulánico', 'Antibióticos', 22, 30, 'cajas'),
      i('Solución Fisiológica 0.9% 1000ml', 'Sueros', 180, 50, 'frascos'),
      i('Insulina NPH Humana', 'Endocrinología', 0, 15, 'frascos'),
      i('Guantes Quirúrgicos Estériles', 'Insumos', 28, 40, 'cajas'),
      i('Jeringas Desechables 5ml', 'Insumos', 310, 100, 'unidades'),
    ]);
  }
}

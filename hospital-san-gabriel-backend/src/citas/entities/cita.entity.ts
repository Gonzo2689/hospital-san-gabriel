import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Doctor } from '../../doctores/entities/doctor.entity.js';

export type EstadoCita = 'Confirmada' | 'Pendiente' | 'Cancelada';

@Entity('citas')
export class Cita {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120 })
  pacienteNombre: string;

  @Column({ length: 20 })
  pacienteCi: string;

  // Lado "muchos": muchas citas pertenecen a un doctor (clave foránea doctorId)
  @ManyToOne(() => Doctor, { nullable: false, eager: true, onDelete: 'CASCADE' })
  doctor: Doctor;

  @Column({ type: 'date' })
  fecha: string; // YYYY-MM-DD

  @Column({ length: 5 })
  hora: string; // HH:mm

  @Column({ type: 'varchar', length: 200, default: 'Consulta externa general' })
  motivo: string;

  @Column({ type: 'varchar', length: 12, default: 'Pendiente' })
  estado: EstadoCita;

  @CreateDateColumn()
  creadoEn: Date;
}

import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import type { Relation } from 'typeorm';
import { Habitacion } from './habitacion.entity.js';

@Entity('camas')
export class Cama {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  numero: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  pacienteNombre: string | null;

  @Column({ type: 'datetime', nullable: true })
  ingresadoEn: Date | null;

  // Lado "muchos": si se borra la habitación, se borran sus camas
  @ManyToOne('Habitacion', (h: Habitacion) => h.camas, { onDelete: 'CASCADE' })
  habitacion: Relation<Habitacion>;
}

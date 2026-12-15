import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import type { Relation } from 'typeorm';
import type { Cama } from './cama.entity.js';

@Entity('habitaciones')
export class Habitacion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 40, unique: true })
  numero: string;

  @Column({ length: 80 })
  area: string;

  @Column({ length: 20 })
  piso: string;

  @Column({ type: 'int' })
  totalCamas: number;

  @Column({ type: 'boolean', default: false })
  mantenimiento: boolean;

  // Lado "uno": una habitación tiene muchas camas
  @OneToMany('Cama', (cama: Cama) => cama.habitacion, { cascade: true })
  camas: Relation<Cama[]>;
}

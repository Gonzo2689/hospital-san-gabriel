import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('doctores')
export class Doctor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120, nullable: false })
  nombre: string;

  @Column({ length: 100 })
  especialidad: string;

  @Column({ length: 60 })
  turno: string;

  @Column({ length: 120 })
  email: string;

  @Column({ length: 8 })
  celular: string;

  @Column({ type: 'varchar', length: 20, default: 'Disponible' })
  estado: 'Disponible' | 'En consulta';
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export type EstadoPaciente = 'Activo' | 'En tratamiento' | 'Alta' | 'Baja Lógica';

@Entity('pacientes')
export class Paciente {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20, unique: true })
  ci: string;

  @Column({ length: 120, nullable: false })
  nombre: string;

  @Column({ length: 120 })
  email: string;

  @Column({ length: 8 })
  celular: string;

  @Column({ type: 'int' })
  edad: number;

  @Column({ length: 20 })
  genero: string;

  @Column({ length: 4 })
  grupoSanguineo: string;

  @Column({ length: 150 })
  diagnostico: string;

  @Column({ type: 'varchar', length: 20, default: 'Activo' })
  estado: EstadoPaciente;

  /** Eliminación lógica: el registro no se borra, solo se marca como eliminado. */
  @Column({ type: 'boolean', default: false })
  eliminado: boolean;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}

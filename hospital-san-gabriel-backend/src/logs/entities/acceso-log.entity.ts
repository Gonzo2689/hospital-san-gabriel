import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type EventoAcceso =
  | 'INGRESO'
  | 'SALIDA'
  | 'INTENTO FALLIDO'
  | 'BLOQUEO 3 INTENTOS'
  | 'CLAVE RESTABLECIDA';

@Entity('logs_acceso')
export class AccesoLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120 })
  usuario: string;

  @Column({ length: 40 })
  rol: string;

  @Column({ length: 60 })
  ip: string;

  @Column({ type: 'varchar', length: 30 })
  evento: EventoAcceso;

  @Column({ length: 100 })
  navegador: string;

  /** Fecha y hora del evento (ingreso, salida, intento fallido...). */
  @CreateDateColumn()
  fecha: Date;
}

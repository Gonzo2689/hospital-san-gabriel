import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120 })
  nombre: string;

  @Column({ length: 20, unique: true })
  ci: string;

  @Column({ length: 120, unique: true })
  email: string;

  /** Hash bcrypt: la contraseña nunca se guarda en texto plano. */
  @Column({ length: 100 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 10, default: 'user' })
  rol: 'admin' | 'user';

  /** Hash bcrypt del código OTP de recuperación. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  codigoRecuperacion: string | null;

  @Column({ type: 'datetime', nullable: true })
  codigoExpira: Date | null;

  @Column({ type: 'int', default: 0 })
  intentosCodigo: number;

  @CreateDateColumn()
  creadoEn: Date;
}

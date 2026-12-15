import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('insumos')
export class Insumo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 120, nullable: false })
  nombre: string;

  @Column({ length: 60 })
  categoria: string;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ type: 'int', default: 10 })
  stockMinimo: number;

  @Column({ length: 30, default: 'unidades' })
  unidad: string;
}

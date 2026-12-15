import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioService } from './inventario.service.js';
import { InventarioController } from './inventario.controller.js';
import { Insumo } from './entities/insumo.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Insumo])],
  controllers: [InventarioController],
  providers: [InventarioService],
})
export class InventarioModule {}

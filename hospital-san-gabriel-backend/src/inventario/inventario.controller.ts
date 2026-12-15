import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { InventarioService } from './inventario.service.js';
import { AjustarStockDto, CreateInsumoDto } from './dto/insumo.dto.js';
import { Insumo } from './entities/insumo.entity.js';

@ApiTags('Farmacia e insumos')
@ApiBearerAuth()
@Roles('admin')
@Controller('inventario')
export class InventarioController {
  constructor(private readonly inventarioService: InventarioService) {}

  @Get()
  findAll(): Promise<Insumo[]> {
    return this.inventarioService.findAll();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateInsumoDto): Promise<Insumo> {
    return this.inventarioService.create(dto);
  }

  // PATCH /inventario/:id/stock  { "delta": -1 }  -> suma o resta unidades
  @Patch(':id/stock')
  @ApiOperation({ summary: 'Suma o resta unidades al stock (delta positivo o negativo)' })
  ajustar(@Param('id', ParseIntPipe) id: number, @Body() dto: AjustarStockDto): Promise<Insumo> {
    return this.inventarioService.ajustar(id, dto);
  }
}

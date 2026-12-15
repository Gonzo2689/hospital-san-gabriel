import { IsInt, IsNotEmpty, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateInsumoDto {
  @IsString({ message: 'El nombre debe ser una cadena' })
  @IsNotEmpty({ message: 'El nombre no puede ir vacío' })
  @Length(2, 120, { message: 'El nombre debe tener entre 2 y 120 caracteres' })
  nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'La categoría no puede ir vacía' })
  @MaxLength(60)
  categoria: string;

  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  stock: number;

  @IsInt({ message: 'El stock mínimo debe ser un número entero' })
  @Min(1, { message: 'El stock mínimo debe ser al menos 1' })
  stockMinimo: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad?: string;
}

export class AjustarStockDto {
  @IsInt({ message: 'El ajuste debe ser un número entero' })
  @Min(-1000)
  @Max(1000)
  delta: number;
}

import { IsIn, IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateHabitacionDto {
  @IsString()
  @IsNotEmpty({ message: 'El número de sala no puede ir vacío' })
  @MaxLength(40)
  numero: string;

  @IsString()
  @IsNotEmpty({ message: 'El área no puede ir vacía' })
  @MaxLength(80)
  area: string;

  @IsString()
  @IsIn(['Piso 1', 'Piso 2', 'Piso 3'], { message: 'Piso no válido' })
  piso: string;

  @IsInt({ message: 'La cantidad de camas debe ser un número entero' })
  @Min(1, { message: 'Debe tener al menos 1 cama' })
  @Max(8, { message: 'Máximo 8 camas por sala' })
  totalCamas: number;
}

export class AsignarCamaDto {
  @IsString()
  @IsNotEmpty({ message: 'Indica el nombre del paciente' })
  @MaxLength(120)
  pacienteNombre: string;
}

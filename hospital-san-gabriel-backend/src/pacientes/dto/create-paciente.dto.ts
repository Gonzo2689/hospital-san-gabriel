import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const GRUPOS_SANGUINEOS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const ESTADOS_PACIENTE = ['Activo', 'En tratamiento', 'Alta', 'Baja Lógica'];

export class CreatePacienteDto {
  @Matches(/^[0-9]{5,10}(\s?[A-Za-z]{2})?$/, { message: 'CI inválido. Ejemplo: 6849201 LP' })
  ci: string;

  @IsString({ message: 'El nombre debe ser una cadena' })
  @IsNotEmpty({ message: 'El nombre no puede ir vacío' })
  @Length(4, 120, { message: 'El nombre debe tener entre 4 y 120 caracteres' })
  nombre: string;

  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @Matches(/^[67][0-9]{7}$/, {
    message: 'Celular boliviano inválido (8 dígitos que inician en 6 o 7)',
  })
  celular: string;

  @IsInt({ message: 'La edad debe ser un número entero' })
  @Min(0, { message: 'La edad no puede ser negativa' })
  @Max(115, { message: 'La edad máxima es 115 años' })
  edad: number;

  @IsString()
  @IsIn(['Femenino', 'Masculino', 'Otro'], { message: 'Género no válido' })
  genero: string;

  @IsIn(GRUPOS_SANGUINEOS, { message: 'Grupo sanguíneo no válido' })
  grupoSanguineo: string;

  @IsString()
  @IsNotEmpty({ message: 'Especifica el diagnóstico o motivo' })
  @MaxLength(150, { message: 'El diagnóstico admite hasta 150 caracteres' })
  diagnostico: string;

  @IsOptional()
  @IsIn(ESTADOS_PACIENTE, { message: 'Estado no válido' })
  estado?: string;
}

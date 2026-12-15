import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class CreateDoctorDto {
  @IsString({ message: 'El nombre debe ser una cadena' })
  @IsNotEmpty({ message: 'El nombre no puede ir vacío' })
  @Length(4, 120, { message: 'El nombre debe tener entre 4 y 120 caracteres' })
  nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'La especialidad no puede ir vacía' })
  @MaxLength(100, { message: 'La especialidad admite hasta 100 caracteres' })
  especialidad: string;

  @IsString()
  @IsNotEmpty({ message: 'El turno no puede ir vacío' })
  @MaxLength(60)
  turno: string;

  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @Matches(/^[67][0-9]{7}$/, {
    message: 'Celular boliviano inválido (8 dígitos que inician en 6 o 7)',
  })
  celular: string;

  @IsOptional()
  @IsIn(['Disponible', 'En consulta'], { message: 'Estado no válido' })
  estado?: 'Disponible' | 'En consulta';
}

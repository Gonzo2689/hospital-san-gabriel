import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export const HORARIOS = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00',
  '10:30', '11:00', '11:30', '14:00', '14:30', '15:00',
  '15:30', '16:00', '16:30', '17:00', '17:30', '18:00',
];

export class CreateCitaDto {
  @IsInt({ message: 'Selecciona un médico válido' })
  doctorId: number;

  /** Solo la usa el administrador; para un paciente se toma de su cuenta. */
  @IsOptional()
  @IsString()
  @Length(4, 120, { message: 'El nombre del paciente debe tener entre 4 y 120 caracteres' })
  pacienteNombre?: string;

  @IsOptional()
  @Matches(/^[0-9]{5,10}(\s?[A-Za-z]{2})?$/, { message: 'CI inválido. Ejemplo: 6849201 LP' })
  pacienteCi?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  fecha: string;

  @IsIn(HORARIOS, { message: 'Horario no válido. Atendemos de 07:30 a 18:00 (cada 30 min, sin 12:00-13:30)' })
  hora: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'El motivo admite hasta 200 caracteres' })
  motivo?: string;
}

export class UpdateCitaDto {
  @IsOptional()
  @IsIn(HORARIOS, { message: 'Horario no válido' })
  hora?: string;

  @IsOptional()
  @IsIn(['Confirmada', 'Pendiente', 'Cancelada'], { message: 'Estado no válido' })
  estado?: 'Confirmada' | 'Pendiente' | 'Cancelada';
}

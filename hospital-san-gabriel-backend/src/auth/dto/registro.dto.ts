import { IsEmail, IsNotEmpty, IsString, Length, Matches } from 'class-validator';
import { PasswordSegura } from '../../common/validators/password-segura.validator.js';

export class RegistroDto {
  @IsString({ message: 'El nombre debe ser una cadena' })
  @IsNotEmpty({ message: 'El nombre no puede ir vacío' })
  @Length(4, 120, { message: 'El nombre debe tener entre 4 y 120 caracteres' })
  nombre: string;

  @Matches(/^[0-9]{5,10}(\s?[A-Za-z]{2})?$/, {
    message: 'CI inválido. Ejemplo: 6849201 LP',
  })
  ci: string;

  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @PasswordSegura()
  password: string;
}

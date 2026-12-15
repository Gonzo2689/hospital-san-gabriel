import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';
import { PasswordSegura } from '../../common/validators/password-segura.validator.js';

export class SolicitarRecuperacionDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;
}

export class RestablecerPasswordDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Ingresa el código recibido' })
  @Length(6, 6, { message: 'El código tiene 6 dígitos' })
  codigo: string;

  @PasswordSegura()
  nuevaPassword: string;
}

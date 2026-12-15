import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @IsString({ message: 'La contraseña debe ser una cadena' })
  @IsNotEmpty({ message: 'La contraseña no puede ir vacía' })
  @MaxLength(100, { message: 'La contraseña es demasiado larga' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Falta el identificador del CAPTCHA' })
  captchaId: string;

  @IsString()
  @IsNotEmpty({ message: 'Escribe el código del CAPTCHA' })
  @MaxLength(10)
  captchaTexto: string;
}

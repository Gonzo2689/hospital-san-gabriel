import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class MensajeChatDto {
  @IsIn(['user', 'assistant'], { message: 'El rol del mensaje debe ser user o assistant' })
  rol: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty({ message: 'El mensaje no puede ir vacío' })
  @MaxLength(1000, { message: 'Cada mensaje admite hasta 1000 caracteres' })
  texto: string;
}

export class ConsultaAsistenteDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Envía al menos un mensaje' })
  @ArrayMaxSize(12, { message: 'Máximo 12 mensajes de historial' })
  @ValidateNested({ each: true })
  @Type(() => MensajeChatDto)
  mensajes: MensajeChatDto[];
}

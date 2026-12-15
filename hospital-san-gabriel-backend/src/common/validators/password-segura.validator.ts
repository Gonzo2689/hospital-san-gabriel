import { registerDecorator, ValidationOptions } from 'class-validator';
import { evaluarPassword } from '../password.util.js';

/** La contraseña debe ser al menos de nivel "Intermedia". */
export function PasswordSegura(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'passwordSegura',
      target: object.constructor,
      propertyName,
      options: {
        message:
          'La contraseña es débil. Usa mínimo 8 caracteres combinando mayúsculas, minúsculas, números y símbolos.',
        ...validationOptions,
      },
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          const nivel = evaluarPassword(value);
          return nivel === 'Intermedia' || nivel === 'Fuerte';
        },
      },
    });
  };
}

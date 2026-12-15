import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Rol } from './roles.decorator.js';

export interface UsuarioToken {
  id: number;
  email: string;
  nombre: string;
  ci: string;
  rol: Rol;
}

/** Devuelve el usuario autenticado (payload del JWT). */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioToken =>
    ctx.switchToHttp().getRequest().usuario,
);

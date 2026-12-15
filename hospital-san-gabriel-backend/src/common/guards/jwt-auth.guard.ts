import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ES_PUBLICA } from '../decorators/public.decorator.js';

/** Guard global: toda ruta exige token JWT salvo que tenga @Publica(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const esPublica = this.reflector.getAllAndOverride<boolean>(ES_PUBLICA, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (esPublica) return true;

    const req = context.switchToHttp().getRequest();
    const [tipo, token] = String(req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Debes iniciar sesión para continuar.');
    }
    try {
      const payload = await this.jwt.verifyAsync(token);
      req.usuario = {
        id: payload.sub,
        email: payload.email,
        nombre: payload.nombre,
        ci: payload.ci,
        rol: payload.rol,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Sesión expirada o token inválido.');
    }
  }
}

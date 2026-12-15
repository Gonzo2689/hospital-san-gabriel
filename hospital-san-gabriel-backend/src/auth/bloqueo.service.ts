import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface Estado {
  intentos: number;
  hasta: number; // timestamp (ms) hasta el cual está bloqueado
}

/**
 * Control de intentos de inicio de sesión:
 * al 3er intento fallido el correo queda bloqueado un tiempo determinado
 * (BLOQUEO_SEGUNDOS, 30 s por defecto) y luego puede volver a intentarlo.
 * Se lleva por correo (exista o no) para no revelar qué cuentas existen.
 * Nota: vive en memoria; con varias réplicas se debería mover a Redis.
 */
@Injectable()
export class BloqueoService {
  readonly MAX_INTENTOS = 3;
  private estados = new Map<string, Estado>();
  private readonly segundosBloqueo: number;

  constructor(config: ConfigService) {
    this.segundosBloqueo = Number(config.get('BLOQUEO_SEGUNDOS') ?? 30);
  }

  segundosRestantes(email: string): number {
    const e = this.estados.get(email);
    if (!e) return 0;
    const resta = Math.ceil((e.hasta - Date.now()) / 1000);
    if (resta <= 0) {
      if (e.hasta > 0) this.estados.delete(email); // el bloqueo ya venció
      return 0;
    }
    return resta;
  }

  registrarFallo(email: string): { intentos: number; bloqueado: boolean; segundos: number } {
    const e = this.estados.get(email) ?? { intentos: 0, hasta: 0 };
    e.intentos += 1;
    if (e.intentos >= this.MAX_INTENTOS) {
      e.hasta = Date.now() + this.segundosBloqueo * 1000;
      this.estados.set(email, e);
      return { intentos: e.intentos, bloqueado: true, segundos: this.segundosBloqueo };
    }
    this.estados.set(email, e);
    return { intentos: e.intentos, bloqueado: false, segundos: 0 };
  }

  reiniciar(email: string) {
    this.estados.delete(email);
  }
}

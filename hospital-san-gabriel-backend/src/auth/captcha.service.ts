import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import svgCaptcha from 'svg-captcha';

interface Reto {
  texto: string;
  expira: number;
}

/**
 * CAPTCHA con imagen SVG: las letras se dibujan como trazados (no como texto),
 * así un bot no puede leerlas del código fuente de la imagen.
 * Cada reto es de un solo uso y expira a los 2 minutos.
 */
@Injectable()
export class CaptchaService {
  private retos = new Map<string, Reto>();
  private readonly TTL_MS = 2 * 60 * 1000;

  generar(): { captchaId: string; imagen: string } {
    this.limpiar();
    const { text, data } = svgCaptcha.create({
      size: 5,
      ignoreChars: '0oO1iIlL', // evita caracteres confusos
      noise: 3,
      color: true,
      background: '#f1f5f9',
      width: 190,
      height: 60,
      fontSize: 50,
    });
    const captchaId = randomUUID();
    this.retos.set(captchaId, { texto: text.toUpperCase(), expira: Date.now() + this.TTL_MS });
    return {
      captchaId,
      imagen: `data:image/svg+xml;base64,${Buffer.from(data).toString('base64')}`,
    };
  }

  /** Valida y consume el reto (no se puede reutilizar). No distingue mayúsculas/minúsculas. */
  validar(captchaId: string, respuesta: string): boolean {
    const reto = this.retos.get(captchaId);
    this.retos.delete(captchaId);
    if (!reto || reto.expira < Date.now()) return false;
    return reto.texto === String(respuesta).trim().toUpperCase();
  }

  private limpiar() {
    const ahora = Date.now();
    for (const [id, reto] of this.retos) {
      if (reto.expira < ahora) this.retos.delete(id);
    }
  }
}

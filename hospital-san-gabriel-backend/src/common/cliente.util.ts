import type { Request } from 'express';

export interface DatosCliente {
  ip: string;
  navegador: string;
}

function detectarNavegador(ua: string): string {
  let navegador = 'Navegador desconocido';
  if (/Edg\//.test(ua)) navegador = 'Edge';
  else if (/OPR\//.test(ua)) navegador = 'Opera';
  else if (/Firefox\//.test(ua)) navegador = 'Firefox';
  else if (/Chrome\//.test(ua)) navegador = 'Chrome';
  else if (/Safari\//.test(ua)) navegador = 'Safari';

  let so = '';
  if (/Windows/.test(ua)) so = 'Windows';
  else if (/Android/.test(ua)) so = 'Android';
  else if (/iPhone|iPad/.test(ua)) so = 'iOS';
  else if (/Mac OS X/.test(ua)) so = 'macOS';
  else if (/Linux/.test(ua)) so = 'Linux';

  return so ? `${navegador} / ${so}` : navegador;
}

/** Extrae IP y navegador de la petición HTTP para el log de acceso. */
export function obtenerCliente(req: Request): DatosCliente {
  const reenviada = req.headers['x-forwarded-for'];
  const cruda =
    (Array.isArray(reenviada) ? reenviada[0] : reenviada?.split(',')[0]) ||
    req.ip ||
    req.socket?.remoteAddress ||
    'desconocida';
  const ip = cruda.trim().replace(/^::ffff:/, '');
  const ua = String(req.headers['user-agent'] ?? '');
  return { ip: ip === '::1' ? '127.0.0.1' : ip, navegador: detectarNavegador(ua) };
}

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria de La Paz, Bolivia. */
export function hoyLaPaz(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });
}

/** Suma (o resta) días a una fecha ISO YYYY-MM-DD. */
export function sumaDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

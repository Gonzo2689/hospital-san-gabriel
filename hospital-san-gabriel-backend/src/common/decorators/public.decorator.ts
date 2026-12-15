import { SetMetadata } from '@nestjs/common';

export const ES_PUBLICA = 'esPublica';
/** Marca una ruta como pública (no requiere token JWT). */
export const Publica = () => SetMetadata(ES_PUBLICA, true);

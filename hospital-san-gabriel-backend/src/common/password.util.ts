export type NivelPassword = 'Vacía' | 'Débil' | 'Intermedia' | 'Fuerte';

/**
 * Evalúa la robustez de una contraseña (misma regla que usa el frontend):
 *  - Débil: menos de 6 caracteres o cumple 1 criterio o menos
 *  - Intermedia: cumple 2 o 3 criterios
 *  - Fuerte: cumple los 4 criterios (8+ caracteres, mayúsculas y minúsculas, números, símbolos)
 */
export function evaluarPassword(pwd: string): NivelPassword {
  if (!pwd) return 'Vacía';
  let puntos = 0;
  if (pwd.length >= 8) puntos++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) puntos++;
  if (/[0-9]/.test(pwd)) puntos++;
  if (/[^A-Za-z0-9]/.test(pwd)) puntos++;

  if (puntos <= 1 || pwd.length < 6) return 'Débil';
  if (puntos <= 3) return 'Intermedia';
  return 'Fuerte';
}

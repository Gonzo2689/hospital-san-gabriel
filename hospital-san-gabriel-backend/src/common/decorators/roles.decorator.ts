import { SetMetadata } from '@nestjs/common';

export type Rol = 'admin' | 'user';
export const ROLES = 'roles';
/** Restringe una ruta a uno o más roles. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES, roles);

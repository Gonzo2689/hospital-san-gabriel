import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Publica } from '../common/decorators/public.decorator.js';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioToken } from '../common/decorators/usuario-actual.decorator.js';
import { obtenerCliente } from '../common/cliente.util.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegistroDto } from './dto/registro.dto.js';
import { RestablecerPasswordDto, SolicitarRecuperacionDto } from './dto/recuperar.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // GET /auth/captcha - Genera un reto CAPTCHA (imagen SVG)
  @Publica()
  @Get('captcha')
  @ApiOperation({ summary: 'Genera un CAPTCHA (imagen SVG en base64 + identificador)' })
  captcha() {
    return this.authService.obtenerCaptcha();
  }

  // POST /auth/login - Inicia sesión (CAPTCHA + bloqueo a los 3 intentos fallidos)
  @Publica()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión. Bloquea el correo tras 3 intentos fallidos.' })
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, obtenerCliente(req));
  }

  // POST /auth/registro - Crea una cuenta (contraseña Intermedia o Fuerte, cifrada con bcrypt)
  @Publica()
  @Post('registro')
  @ApiOperation({ summary: 'Registrar usuario (contraseña intermedia o fuerte, guardada cifrada)' })
  registro(@Body() dto: RegistroDto, @Req() req: Request) {
    return this.authService.registrar(dto, obtenerCliente(req));
  }

  // POST /auth/recuperar - Solicita el código de recuperación
  @Publica()
  @Post('recuperar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Olvidé mi contraseña: genera un código OTP de 6 dígitos' })
  recuperar(@Body() dto: SolicitarRecuperacionDto) {
    return this.authService.solicitarRecuperacion(dto);
  }

  // POST /auth/restablecer - Cambia la contraseña con el código recibido
  @Publica()
  @Post('restablecer')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restablecer la contraseña con el código OTP' })
  restablecer(@Body() dto: RestablecerPasswordDto, @Req() req: Request) {
    return this.authService.restablecerPassword(dto, obtenerCliente(req));
  }

  // POST /auth/logout - Registra la salida en el log de acceso
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cerrar sesión (registra la salida en el log)' })
  logout(@UsuarioActual() usuario: UsuarioToken, @Req() req: Request) {
    return this.authService.logout(usuario, obtenerCliente(req));
  }

  // GET /auth/perfil - Datos del usuario autenticado
  @ApiBearerAuth()
  @Get('perfil')
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  perfil(@UsuarioActual() usuario: UsuarioToken) {
    return this.authService.perfil(usuario);
  }
}

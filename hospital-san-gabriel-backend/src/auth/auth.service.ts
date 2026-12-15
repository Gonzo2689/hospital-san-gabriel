import {
  ConflictException,
  HttpException,
  Injectable,
  Logger,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { LogsService } from '../logs/logs.service.js';
import { CaptchaService } from './captcha.service.js';
import { BloqueoService } from './bloqueo.service.js';
import type { Usuario } from '../usuarios/entities/usuario.entity.js';
import type { DatosCliente } from '../common/cliente.util.js';
import type { UsuarioToken } from '../common/decorators/usuario-actual.decorator.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegistroDto } from './dto/registro.dto.js';
import type {
  RestablecerPasswordDto,
  SolicitarRecuperacionDto,
} from './dto/recuperar.dto.js';

// Hash de relleno para que el tiempo de respuesta sea parecido exista o no el usuario
const HASH_FALSO = bcrypt.hashSync('relleno-tiempo-constante', 10);
const MINUTOS_CODIGO = 10;
const MAX_INTENTOS_CODIGO = 5;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private usuarios: UsuariosService,
    private jwt: JwtService,
    private captcha: CaptchaService,
    private bloqueo: BloqueoService,
    private logs: LogsService,
    private config: ConfigService,
    private mail: MailService,  
  ) {}

  private etiquetaRol(rol: string) {
    return rol === 'admin' ? 'Administrador' : 'Paciente / Usuario';
  }

  private async emitirToken(usuario: Usuario) {
    const token = await this.jwt.signAsync({
      sub: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      ci: usuario.ci,
      rol: usuario.rol,
    });
    return { token, usuario: this.perfil(usuario) };
  }

  perfil(u: Pick<Usuario, 'id' | 'nombre' | 'email' | 'ci' | 'rol'>) {
    return { id: u.id, nombre: u.nombre, email: u.email, ci: u.ci, rol: u.rol };
  }

  obtenerCaptcha() {
    return this.captcha.generar();
  }

  async login(dto: LoginDto, cliente: DatosCliente) {
    const email = dto.email.trim().toLowerCase();

    const segundos = this.bloqueo.segundosRestantes(email);
    if (segundos > 0) {
      throw new HttpException(
        {
          statusCode: 423,
          codigo: 'CUENTA_BLOQUEADA',
          message: `Cuenta bloqueada temporalmente por intentos fallidos. Intenta de nuevo en ${segundos} segundos.`,
          segundosRestantes: segundos,
        },
        423,
      );
    }

    if (!this.captcha.validar(dto.captchaId, dto.captchaTexto)) {
      throw new BadRequestException({
        statusCode: 400,
        codigo: 'CAPTCHA_INVALIDO',
        message: 'El código CAPTCHA es incorrecto o expiró. Inténtalo con el nuevo código.',
      });
    }

    const usuario = await this.usuarios.buscarPorEmail(email);
    const coincide = await bcrypt.compare(dto.password, usuario?.passwordHash ?? HASH_FALSO);

    if (!usuario || !coincide) {
      const fallo = this.bloqueo.registrarFallo(email);
      if (fallo.bloqueado) {
        await this.logs.registrar({
          usuario: email,
          rol: 'No autenticado',
          evento: 'BLOQUEO 3 INTENTOS',
          ...cliente,
        });
        throw new HttpException(
          {
            statusCode: 423,
            codigo: 'CUENTA_BLOQUEADA',
            message: `Cuenta bloqueada por 3 intentos fallidos. Podrás reintentar en ${fallo.segundos} segundos.`,
            segundosRestantes: fallo.segundos,
          },
          423,
        );
      }
      await this.logs.registrar({
        usuario: email,
        rol: 'No autenticado',
        evento: 'INTENTO FALLIDO',
        ...cliente,
      });
      throw new UnauthorizedException({
        statusCode: 401,
        codigo: 'CREDENCIALES_INVALIDAS',
        message: `Credenciales inválidas. Intento ${fallo.intentos} de ${this.bloqueo.MAX_INTENTOS} antes del bloqueo temporal.`,
        intentosRestantes: this.bloqueo.MAX_INTENTOS - fallo.intentos,
      });
    }

    this.bloqueo.reiniciar(email);
    await this.logs.registrar({
      usuario: usuario.email,
      rol: this.etiquetaRol(usuario.rol),
      evento: 'INGRESO',
      ...cliente,
    });
    return this.emitirToken(usuario);
  }

  async registrar(dto: RegistroDto, cliente: DatosCliente) {
    const email = dto.email.trim().toLowerCase();
    const ci = dto.ci.trim().toUpperCase().replace(/\s+/g, ' ');

    if (await this.usuarios.buscarPorEmail(email)) {
      throw new ConflictException('Ya existe una cuenta con ese correo electrónico.');
    }
    if (await this.usuarios.buscarPorCi(ci)) {
      throw new ConflictException('Ya existe una cuenta registrada con ese carnet de identidad.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10); // contraseña cifrada
    // Por seguridad el rol NUNCA viene del cliente: todo registro público es "user".
    const usuario = await this.usuarios.crear({
      nombre: dto.nombre.trim(),
      ci,
      email,
      passwordHash,
      rol: 'user',
    });
    await this.logs.registrar({
      usuario: usuario.email,
      rol: this.etiquetaRol(usuario.rol),
      evento: 'INGRESO',
      ...cliente,
    });
    return this.emitirToken(usuario);
  }

  async logout(usuario: UsuarioToken, cliente: DatosCliente) {
    await this.logs.registrar({
      usuario: usuario.email,
      rol: this.etiquetaRol(usuario.rol),
      evento: 'SALIDA',
      ...cliente,
    });
    return { mensaje: 'Sesión cerrada correctamente' };
  }

  /** Paso 1 de recuperación: genera un código OTP de 6 dígitos con vencimiento. */
  async solicitarRecuperacion(dto: SolicitarRecuperacionDto) {
    const respuesta: { mensaje: string; codigoDemo?: string } = {
      mensaje:
        'Si el correo está registrado, enviaremos un código de recuperación de 6 dígitos (válido por 10 minutos).',
    };
    const usuario = await this.usuarios.buscarPorEmail(dto.email);
    if (!usuario) return respuesta;

    const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
    usuario.codigoRecuperacion = await bcrypt.hash(codigo, 8);
    usuario.codigoExpira = new Date(Date.now() + MINUTOS_CODIGO * 60 * 1000);
    usuario.intentosCodigo = 0;
    await this.usuarios.guardar(usuario);

    if (this.mail.configurado) {
      // No se espera al SMTP, así la respuesta tarda igual exista o no el correo
      this.mail
        .enviarCodigoRecuperacion(usuario.email, usuario.nombre, codigo, MINUTOS_CODIGO)
        .then(() => this.logger.log(`Código de recuperación enviado a ${usuario.email}`))
        .catch(err => this.logger.error(`No se pudo enviar el correo a ${usuario.email}: ${err.message}`));
    } else {
      this.logger.warn(`[SMTP sin configurar] Código para ${usuario.email}: ${codigo}`);
      if (this.config.get('MOSTRAR_CODIGO_RECUPERACION') === 'true') {
        respuesta.codigoDemo = codigo;
      }
    }
    return respuesta;
  }

  /** Paso 2: valida el código y guarda la nueva contraseña cifrada. */
  async restablecerPassword(dto: RestablecerPasswordDto, cliente: DatosCliente) {
    const invalido = new BadRequestException('El código es inválido o ya expiró.');
    const usuario = await this.usuarios.buscarPorEmail(dto.email);
    if (!usuario?.codigoRecuperacion || !usuario.codigoExpira) throw invalido;

    if (usuario.codigoExpira.getTime() < Date.now() || usuario.intentosCodigo >= MAX_INTENTOS_CODIGO) {
      usuario.codigoRecuperacion = null;
      usuario.codigoExpira = null;
      await this.usuarios.guardar(usuario);
      throw invalido;
    }

    const coincide = await bcrypt.compare(dto.codigo, usuario.codigoRecuperacion);
    if (!coincide) {
      usuario.intentosCodigo += 1;
      await this.usuarios.guardar(usuario);
      throw invalido;
    }

    usuario.passwordHash = await bcrypt.hash(dto.nuevaPassword, 10);
    usuario.codigoRecuperacion = null;
    usuario.codigoExpira = null;
    usuario.intentosCodigo = 0;
    await this.usuarios.guardar(usuario);
    this.bloqueo.reiniciar(usuario.email);
    await this.logs.registrar({
      usuario: usuario.email,
      rol: this.etiquetaRol(usuario.rol),
      evento: 'CLAVE RESTABLECIDA',
      ...cliente,
    });
    return { mensaje: 'Contraseña restablecida correctamente. Ya puedes iniciar sesión.' };
  }
}

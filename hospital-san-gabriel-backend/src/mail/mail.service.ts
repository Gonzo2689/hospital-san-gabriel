import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

const escapar = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private from: string;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASS');
    const port = Number(config.get<string>('SMTP_PORT') ?? 465);
    this.from = config.get<string>('SMTP_FROM') || `Hospital San Gabriel <${user}>`;

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: config.get<string>('SMTP_SECURE') ? config.get<string>('SMTP_SECURE') === 'true' : port === 465,
        auth: { user, pass },
        connectionTimeout: 10_000,
        socketTimeout: 15_000,
      });
      this.logger.log(`Correo SMTP configurado (${host}:${port}).`);
    } else {
      this.logger.warn('Correo SMTP NO configurado: los códigos solo se verán en la consola.');
    }
  }

  get configurado(): boolean {
    return this.transporter !== null;
  }

  async enviarCodigoRecuperacion(para: string, nombre: string, codigo: string, minutos: number) {
    if (!this.transporter) throw new Error('SMTP no configurado');
    await this.transporter.sendMail({
      from: this.from,
      to: para,
      subject: 'Código para recuperar tu contraseña - Hospital San Gabriel',
      text:
        `Hola ${nombre},\n\nTu código de recuperación es: ${codigo}\n\n` +
        `Vence en ${minutos} minutos. Si no lo solicitaste, ignora este mensaje.\n\n` +
        'Hospital San Gabriel · La Paz, Bolivia',
      html: `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
  <div style="background:#0f766e;color:#fff;padding:18px 22px">
    <div style="font-size:18px;font-weight:700">Hospital San Gabriel</div>
    <div style="font-size:12px;opacity:.85">La Paz · Bolivia</div>
  </div>
  <div style="padding:22px;color:#0f172a;font-size:14px;line-height:1.55">
    <p>Hola <b>${escapar(nombre)}</b>,</p>
    <p>Usa este código para restablecer tu contraseña:</p>
    <p style="text-align:center;margin:22px 0">
      <span style="display:inline-block;font-size:32px;letter-spacing:8px;font-weight:700;background:#f0fdfa;border:1px solid #99f6e4;color:#0f766e;padding:12px 22px;border-radius:12px">${escapar(codigo)}</span>
    </p>
    <p style="color:#475569">El código vence en <b>${minutos} minutos</b>. Si no lo solicitaste, ignora este mensaje.</p>
  </div>
</div>`,
    });
  }
}
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta campos que no están en el DTO
      transform: true, // convierte tipos (string -> number, etc.)
    }),
  );

  // CORS: puertos del frontend (Vite 5173) y otros orígenes configurados por entorno
  const origenes = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map(o => o.trim());
  app.enableCors({
    origin: origenes,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // Documentación Swagger en http://localhost:3001/api/docs
  const config = new DocumentBuilder()
    .setTitle('API Hospital San Gabriel')
    .setDescription(
      'Sistema de Gestión Hospitalaria (La Paz, Bolivia). Autenticación JWT con CAPTCHA, ' +
        'bloqueo por 3 intentos fallidos, logs de acceso, CRUD con eliminación lógica y reportes PDF.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config), {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(process.env.PORT ?? 3001, '0.0.0.0');
}
await bootstrap();

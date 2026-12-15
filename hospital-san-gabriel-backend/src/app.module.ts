import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { LogsModule } from './logs/logs.module.js';
import { PacientesModule } from './pacientes/pacientes.module.js';
import { DoctoresModule } from './doctores/doctores.module.js';
import { CitasModule } from './citas/citas.module.js';
import { HabitacionesModule } from './habitaciones/habitaciones.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { SeedModule } from './seed/seed.module.js';
import { EstadisticasModule } from './estadisticas/estadisticas.module.js';
import { AsistenteModule } from './asistente/asistente.module.js';
import { SaludController } from './salud/salud.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // lee el archivo .env
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql' as const,
        host: config.get<string>('DB_HOST') ?? 'localhost',
        port: Number(config.get<string>('DB_PORT') ?? 3306),
        database: config.get<string>('DB_NAME') ?? 'hospital_san_gabriel',
        username: config.get<string>('DB_USER') ?? 'root',
        password: config.get<string>('DB_PASSWORD') ?? '',
        charset: 'utf8mb4',
        extra: {
          allowPublicKeyRetrieval: true,
        },
        autoLoadEntities: true, // lee las entidades definidas en forFeature()
        synchronize: config.get<string>('DB_SYNC') !== 'false', // ¡Solo usar en desarrollo!
      }),
    }),
    AuthModule,
    UsuariosModule,
    LogsModule,
    PacientesModule,
    DoctoresModule,
    CitasModule,
    HabitacionesModule,
    InventarioModule,
    ReportesModule,
    EstadisticasModule,
    AsistenteModule,
    SeedModule,
  ],
  controllers: [SaludController],
})
export class AppModule {}

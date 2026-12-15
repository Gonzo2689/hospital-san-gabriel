# Hospital San Gabriel — Sistema de Gestión Hospitalaria (Frontend)

Interfaz web clínica y administrativa responsive desarrollada para el **Hospital San Gabriel (La Paz, Bolivia)** con **React + TypeScript + Vite**.

> **Nota académica:** Este entregable corresponde exclusivamente al **Frontend** de la materia *Desarrollo Web Backend*, diseñado para demostrar visualmente todos los flujos de usuario, seguridad, auditoría, reportes PDF, gráficos estadísticos y el asistente inteligente que se conectarán con la API en **NestJS**.

## Funcionalidades Implementadas en el Frontend
1. **Objetivo definido:** Gestión integral de pacientes, citas, especialidades, camas y farmacia del Hospital San Gabriel (Villa Copacabana / La Paz).
2. **Menú de navegación por roles:** Menú adaptativo para Administrador (Dirección/Recepción) y Paciente/Usuario.
3. **CRUD con Eliminación Lógica:** Gestión de pacientes con baja lógica (estado `Inactivo / Baja Lógica` y opción de restauración o filtrado de registros dados de baja) y validaciones de Carnet de Identidad (SEGIP Bolivia) y teléfono de 8 dígitos.
4. **Seguridad y Autenticación Visual (Puntos 9, 10, 11, 12):**
   - Formulario de inicio de sesión real con validación de credenciales.
   - **CAPTCHA interactivo** de verificación humana.
   - **Bloqueo por 3 intentos fallidos** con temporizador de cuenta regresiva en pantalla.
   - **Registro de nuevos usuarios** con medidor dinámico de fortaleza de contraseña (**Débil**, **Intermedia**, **Fuerte**).
   - **Flujo de recuperación de contraseña** ("¿Olvidaste tu contraseña?") mediante envío de código de verificación.
5. **Logs de Acceso y Auditoría (Punto 13):** Registro automático en pantalla de ingresos y salidas con usuario, IP simulada, navegador detectado, evento, fecha y hora.
6. **Reportes Clínicos en PDF (Punto 7):** Vista previa oficial con membrete del Hospital San Gabriel lista para imprimir o guardar como PDF desde el navegador.
7. **Gráficos Estadísticos (Punto 8):** Gráficos interactivos de atenciones semanales y distribución por estado/especialidad.
8. **Agente Inteligente "GabrielBot" (Punto 20):** Asistente virtual flotante con ícono SVG personalizado para consultas médicas, horarios, especialidades y ayuda del sistema.
9. **Arquitectura & DevOps Ready (Puntos 14-19):** Diseño 100% responsive para dispositivos móviles, más vista de estado de API (Swagger/Scalar), GitHub, Cloud Hosting, Docker y Kubernetes.

## Instalación y ejecución
```bash
npm install
npm run dev
```

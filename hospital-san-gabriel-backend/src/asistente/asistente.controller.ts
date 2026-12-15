import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsuarioActual } from '../common/decorators/usuario-actual.decorator.js';
import type { UsuarioToken } from '../common/decorators/usuario-actual.decorator.js';
import { ConsultaAsistenteDto } from './asistente.dto.js';
import { AsistenteService } from './asistente.service.js';

@ApiTags('Asistente de IA')
@ApiBearerAuth()
@Controller('asistente')
export class AsistenteController {
  constructor(private readonly asistenteService: AsistenteService) {}

  // POST /asistente - Conversa con GabrielBot (Claude) usando datos reales del hospital
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Chat con GabrielBot (IA). Requiere ANTHROPIC_API_KEY en el servidor.' })
  consultar(@Body() dto: ConsultaAsistenteDto, @UsuarioActual() usuario: UsuarioToken) {
    return this.asistenteService.consultar(dto.mensajes, usuario);
  }
}

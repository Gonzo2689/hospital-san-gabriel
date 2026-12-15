import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { PacientesService } from '../pacientes/pacientes.service.js';

const TEAL = '#0f766e';
const GRIS = '#475569';

@Injectable()
export class ReportesService {
  constructor(private readonly pacientes: PacientesService) {}

  /** Genera el reporte clínico de pacientes en PDF (con membrete del hospital). */
  async pacientesPdf(): Promise<Buffer> {
    const todos = await this.pacientes.findAll();
    const vigentes = todos.filter(p => !p.eliminado);
    const conteo = (estado: string) => todos.filter(p => p.estado === estado).length;

    const doc = new PDFDocument({ size: 'A4', margin: 40, info: { Title: 'Reporte de pacientes - Hospital San Gabriel' } });
    const trozos: Buffer[] = [];
    doc.on('data', (t: Buffer) => trozos.push(t));
    const terminado = new Promise<Buffer>(resolve => doc.on('end', () => resolve(Buffer.concat(trozos))));

    const ancho = doc.page.width - 80;

    // Membrete
    doc.rect(0, 0, doc.page.width, 92).fill(TEAL);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text('Hospital San Gabriel', 40, 26);
    doc.font('Helvetica').fontSize(10).text('Av. Tito Yupanqui N° 2201 · Villa Copacabana · La Paz, Bolivia', 40, 52);
    doc.text('Reporte oficial del Sistema de Gestión Hospitalaria', 40, 67);

    const ahora = new Date().toLocaleString('es-BO', { timeZone: 'America/La_Paz' });
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(15).text('Reporte de pacientes registrados', 40, 112);
    doc.font('Helvetica').fontSize(9).fillColor(GRIS).text(`Emitido: ${ahora} (hora de La Paz)`, 40, 133);

    // Resumen
    const resumen: [string, number][] = [
      ['Vigentes', vigentes.length],
      ['Activos', conteo('Activo')],
      ['En tratamiento', conteo('En tratamiento')],
      ['Alta', conteo('Alta')],
      ['Baja lógica', conteo('Baja Lógica')],
    ];
    const cajaAncho = (ancho - 4 * 8) / 5;
    resumen.forEach(([etiqueta, valor], i) => {
      const x = 40 + i * (cajaAncho + 8);
      doc.roundedRect(x, 156, cajaAncho, 46, 6).fillAndStroke('#f0fdfa', '#99f6e4');
      doc.fillColor(TEAL).font('Helvetica-Bold').fontSize(17).text(String(valor), x, 163, { width: cajaAncho, align: 'center' });
      doc.fillColor(GRIS).font('Helvetica').fontSize(8).text(etiqueta, x, 186, { width: cajaAncho, align: 'center' });
    });

    // Tabla
    const columnas = [
      { titulo: 'CI', x: 40, w: 78 },
      { titulo: 'Paciente', x: 118, w: 150 },
      { titulo: 'Edad', x: 268, w: 36 },
      { titulo: 'Diagnóstico', x: 304, w: 140 },
      { titulo: 'Estado', x: 444, w: 111 },
    ];
    const cabecera = (y: number) => {
      doc.rect(40, y, ancho, 22).fill(TEAL);
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
      columnas.forEach(c => doc.text(c.titulo, c.x + 6, y + 7, { width: c.w - 8 }));
      return y + 22;
    };

    let y = cabecera(222);
    vigentes.forEach((p, i) => {
      if (y > doc.page.height - 70) {
        doc.addPage();
        y = cabecera(40);
      }
      if (i % 2 === 0) doc.rect(40, y, ancho, 24).fill('#f8fafc');
      doc.fillColor('#0f172a').font('Helvetica').fontSize(8.5);
      const celdas = [p.ci, p.nombre, String(p.edad), p.diagnostico, p.estado];
      columnas.forEach((c, k) =>
        doc.text(celdas[k], c.x + 6, y + 8, { width: c.w - 8, height: 12, ellipsis: true, lineBreak: false }),
      );
      y += 24;
    });

    if (vigentes.length === 0) {
      doc.fillColor(GRIS).font('Helvetica-Oblique').fontSize(10).text('No hay pacientes vigentes registrados.', 40, y + 14);
    }

    doc.end();
    return terminado;
  }
}

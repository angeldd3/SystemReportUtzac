import { Injectable } from '@angular/core';
import type { jsPDF } from 'jspdf';

import { FailureReport, ReportStatus } from '../models/failure-report.model';
import {
  BitacoraRow,
  DIAS,
  EstadoDia,
  InspeccionSemanal,
  MedioSolicitud,
} from '../models/soporte.model';

// ============================================
// REPORT-PDF.SERVICE.TS
//
// Genera en el navegador los PDF con el mismo diseño
// de los formatos impresos de la Universidad:
//
//   downloadReport(report)      → REPORTE DE FALLA (FAF)
//   downloadList(reports)       → Varios reportes en el
//                                 mismo formato FAF
//   downloadBitacora(entries)   → SOPORTE TÉCNICO
//                                 (bitácora del laboratorista)
//   downloadInspeccion(insp)    → Inspección semanal del
//                                 Departamento de Soporte Técnico
//
// jsPDF se carga bajo demanda para no aumentar el
// tamaño inicial de la aplicación.
// ============================================

const NEGRO: [number, number, number] = [0, 0, 0];
const GRIS: [number, number, number] = [90, 90, 90];
const BANDA_FAF: [number, number, number] = [77, 69, 69];      // recuadro "REPORTE DE FALLA"
const ENCABEZADO_INSP: [number, number, number] = [96, 96, 96]; // encabezado tabla inspección

export interface ListPdfOptions {
  titulo?: string;        // se conserva por compatibilidad
  filtro?: string;        // descripción del filtro aplicado
  responsable?: string;   // usuario que genera el PDF
  nombreArchivo?: string; // sin extensión
}

const LOGO_URL = 'assets/img/logo-utzac.jpg';

export interface BitacoraPdfOptions {
  laboratorista?: string;
  nombreArchivo?: string;
}

@Injectable({ providedIn: 'root' })
export class ReportPdfService {

  // Logotipo de la UTZAC en base64 (se carga una sola vez).
  private logoDataUrl: string | null = null;

  private async loadLogo(): Promise<string | null> {
    if (this.logoDataUrl) return this.logoDataUrl;
    try {
      const blob = await (await fetch(LOGO_URL)).blob();
      this.logoDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.warn('No se pudo cargar el logotipo de la UTZAC:', error);
    }
    return this.logoDataUrl;
  }

  private drawLogo(doc: jsPDF, x: number, y: number, size: number) {
    if (this.logoDataUrl) {
      doc.addImage(this.logoDataUrl, 'JPEG', x, y, size, size);
    }
  }

  // ════════════════════════════════════════════════════════════
  // REPORTE DE FALLA (individual)
  // ════════════════════════════════════════════════════════════
  async downloadReport(report: FailureReport): Promise<void> {
    const { doc, autoTable } = await this.createDoc('landscape');

    let y = this.drawFafHeader(doc, report.folio);

    autoTable(doc, {
      startY: y,
      ...this.fafTableStyle(),
      head: [this.fafHead()],
      body: [this.fafRow(report)],
      bodyStyles: { minCellHeight: 46 },
    });

    y = (doc as any).lastAutoTable.finalY + 8;
    this.drawFafSignatures(doc, autoTable, y, report);

    this.drawFooters(doc);
    doc.save(`${report.folio || 'reporte'}.pdf`);
  }

  // ════════════════════════════════════════════════════════════
  // Varios reportes en formato FAF
  // ════════════════════════════════════════════════════════════
  async downloadList(reports: FailureReport[], options: ListPdfOptions = {}): Promise<void> {
    const { doc, autoTable } = await this.createDoc('landscape');
    const pageWidth = doc.internal.pageSize.getWidth();

    const y = this.drawFafHeader(doc);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text(
      [
        `Filtro: ${options.filtro || 'Todos'}`,
        `Reportes: ${reports.length}`,
        options.responsable ? `Generado por: ${options.responsable}` : '',
      ].filter(Boolean).join('     '),
      pageWidth / 2,
      y - 6,
      { align: 'center' }
    );

    autoTable(doc, {
      startY: y,
      ...this.fafTableStyle(true),
      head: [['FOLIO', ...this.fafHead(), 'ESTADO']],
      body: reports.length
        ? reports.map(r => [r.folio, ...this.fafRow(r), this.statusLabel(r.estado)])
        : [[{ content: 'No hay reportes con el filtro seleccionado.', colSpan: 11, styles: { halign: 'center' } }]],
      bodyStyles: { minCellHeight: 30 },
      // Repite el encabezado institucional en cada hoja
      didDrawPage: (data: any) => {
        if (data.pageNumber > 1) this.drawFafHeader(doc);
      },
      margin: { top: y, left: 30, right: 30, bottom: 40 },
    });

    this.drawFooters(doc);
    const fecha = new Date().toISOString().slice(0, 10);
    doc.save(`${options.nombreArchivo || 'reportes'}_${fecha}.pdf`);
  }

  // ── Partes del formato FAF ──────────────────────────────────────

  private drawFafHeader(doc: jsPDF, folio?: string): number {
    const w = doc.internal.pageSize.getWidth();
    const cx = w / 2;

    this.drawLogo(doc, 30, 22, 82);

    doc.setTextColor(...NEGRO);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('UNIVERSIDAD TECNOLÓGICA DEL ESTADO DE ZACATECAS', cx, 40, { align: 'center' });
    doc.setFontSize(11);
    doc.text('DIRECCIÓN DE ADMINISTRACIÓN Y FINANZAS', cx, 55, { align: 'center' });
    doc.setFontSize(8.5);
    doc.text('DEPTO. DE RECURSOS MATERIALES Y SERVICIOS GENERALES', cx, 68, { align: 'center' });

    // Recuadro oscuro "REPORTE DE FALLA"
    const bandW = 230;
    doc.setFillColor(...BANDA_FAF);
    doc.rect(cx - bandW / 2, 80, bandW, 28, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text('REPORTE DE FALLA', cx, 98, { align: 'center' });

    if (folio) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...GRIS);
      doc.text(`Folio: ${folio}`, w - 30, 40, { align: 'right' });
    }

    doc.setTextColor(...NEGRO);
    return 128;
  }

  private fafHead(): string[] {
    return [
      'FECHA',
      'EDIFICIO',
      'INSTALACIONES',
      'MOBILIARIO',
      'EQUIPO',
      'ESPECIFICACIONES',
      'DESCRIPCIÓN DE LA FALLA',
      'DIAGNÓSTICO PRESTADOR DE SERVICIOS',
      'MATERIAL REQUERIDO',
    ];
  }

  // Las columnas INSTALACIONES / MOBILIARIO / EQUIPO se
  // llenan como en el formato impreso: en INSTALACIONES va
  // el área (departamento) y en la columna del tipo de
  // activo reportado se escribe qué es (por ejemplo,
  // "Computadora de escritorio" en EQUIPO).
  private fafRow(r: FailureReport): string[] {
    const activo = (tipo: string) =>
      r.tipo_activo === tipo ? (r.descripcion_activo?.trim() || 'X') : '';
    const area = r.departamento?.nombre?.toUpperCase() || '';

    return [
      this.shortDate(r.fecha_hora),
      this.buildingName(r),
      [area, activo('Instalaciones')].filter(Boolean).join('\n'),
      activo('Mobiliario'),
      activo('Equipo'),
      r.especificaciones_equipo || '',
      r.descripcion_falla || '',
      r.diagnostico_tecnico || '',
      r.material_requerido || '',
    ];
  }

  private fafTableStyle(withExtra = false): any {
    // Anchos (pt) para hoja carta horizontal con márgenes de 30
    const widths = withExtra
      ? [74, 42, 60, 64, 54, 54, 80, 90, 74, 66, 74]
      : [58, 74, 78, 70, 74, 88, 100, 100, 90];

    const columnStyles: Record<number, any> = {};
    widths.forEach((w, i) => (columnStyles[i] = { cellWidth: w }));

    return {
      theme: 'grid',
      margin: { left: 30, right: 30 },
      styles: {
        font: 'helvetica',
        fontSize: withExtra ? 7.5 : 9,
        textColor: NEGRO,
        lineColor: NEGRO,
        lineWidth: 0.7,
        cellPadding: 4,
        valign: 'middle',
        halign: 'center',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: NEGRO,
        fontStyle: 'bold',
        fontSize: withExtra ? 7 : 8,
        minCellHeight: 30,
      },
      columnStyles,
    };
  }

  private drawFafSignatures(doc: jsPDF, autoTable: any, y: number, r: FailureReport) {
    const recibe = r.validacion_usuario
      ? `${r.reportante?.username || ''}\nConformidad validada el ${this.longDate(r.fecha_validacion)}`
      : '';

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      margin: { left: 30, right: 30 },
      styles: {
        font: 'helvetica',
        fontSize: 10,
        textColor: NEGRO,
        lineColor: NEGRO,
        lineWidth: 0.7,
        cellPadding: { top: 3, bottom: 6, left: 6, right: 6 },
        halign: 'center',
        valign: 'bottom',
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: NEGRO,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: 2,
        lineWidth: { top: 0.7, left: 0.7, right: 0.7, bottom: 0 },
      },
      head: [['Nombre de Quien reporta', 'Nombre de Quien Ejecuta', 'Nombre  de Quien recibe de Conformidad']],
      body: [[
        r.reportante?.username || '',
        r.tecnico_asignado?.username || '',
        recibe,
      ]],
      bodyStyles: { minCellHeight: 34, lineWidth: { top: 0, left: 0.7, right: 0.7, bottom: 0.7 } },
      columnStyles: { 0: { cellWidth: 244 }, 1: { cellWidth: 244 }, 2: { cellWidth: 244 } },
    });
  }

  // ════════════════════════════════════════════════════════════
  // SOPORTE TÉCNICO (bitácora)
  // ════════════════════════════════════════════════════════════
  async downloadBitacora(entries: BitacoraRow[], options: BitacoraPdfOptions = {}): Promise<void> {
    const { doc, autoTable } = await this.createDoc('landscape');
    const ROWS_PER_PAGE = 10;
    const pageHeight = doc.internal.pageSize.getHeight();

    // Igual que el formato impreso: 10 renglones por hoja,
    // los sobrantes quedan en blanco.
    const pages = Math.max(1, Math.ceil(entries.length / ROWS_PER_PAGE));

    for (let p = 0; p < pages; p++) {
      if (p > 0) doc.addPage();
      this.drawBitacoraHeader(doc);

      const chunk = entries.slice(p * ROWS_PER_PAGE, (p + 1) * ROWS_PER_PAGE);
      const rows: any[][] = chunk.map(e => [
        String(e.numero),
        this.shortDate(e.fecha, true),
        e.solicitante || '',
        e.departamento || '',
        e.servicio || '',
        e.medio,
        e.conforme ? 'Conforme' : '',
      ]);
      while (rows.length < ROWS_PER_PAGE) rows.push(['', '', '', '', '', '', '']);

      autoTable(doc, {
        startY: 96,
        theme: 'grid',
        margin: { left: 42, right: 42 },
        head: [[
          'No.',
          'FECHA',
          'PERSONA QUE SOLICITA EL SERVICIO',
          'DIRECCION O\nDEPARTAMENTO',
          'SERVICIO REALIZADO',
          'TIPO DE SOLICITUD',
          'FIRMA DE\nCONFORMIDAD',
        ]],
        body: rows,
        styles: {
          font: 'helvetica',
          fontSize: 9,
          textColor: NEGRO,
          lineColor: NEGRO,
          lineWidth: 0.7,
          cellPadding: 4,
          valign: 'middle',
          minCellHeight: 40,
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: NEGRO,
          fontStyle: 'normal',
          fontSize: 8,
          minCellHeight: 26,
          valign: 'middle',
        },
        columnStyles: {
          0: { cellWidth: 30, halign: 'center' },
          1: { cellWidth: 58, halign: 'center' },
          2: { cellWidth: 150 },
          3: { cellWidth: 100 },
          4: { cellWidth: 150 },
          5: { cellWidth: 110 },
          6: { cellWidth: 110, halign: 'center', fontStyle: 'italic', textColor: GRIS },
        },
        // La columna TIPO DE SOLICITUD se dibuja con sus tres
        // opciones y se rellena la bolita de la elegida.
        didParseCell: (data: any) => {
          if (data.section === 'body' && data.column.index === 5) {
            data.cell.text = [];
          }
        },
        didDrawCell: (data: any) => {
          if (data.section === 'body' && data.column.index === 5) {
            const value = data.row.raw[5] as MedioSolicitud | '';
            this.drawMedioOptions(doc, data.cell.x + 6, data.cell.y + 9, value);
          }
        },
      });

      // NOMBRE DEL LABORATORISTA, al pie de la hoja
      const cx = doc.internal.pageSize.getWidth() / 2;
      const lineY = pageHeight - 34;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...NEGRO);
      doc.text('NOMBRE DEL LABORATORISTA:', cx - 40, lineY, { align: 'right' });
      doc.setDrawColor(...NEGRO);
      doc.setLineWidth(0.6);
      doc.line(cx - 34, lineY + 2, cx + 220, lineY + 2);
      if (options.laboratorista) {
        doc.setFontSize(10);
        doc.text(options.laboratorista, cx - 28, lineY - 2);
      }
    }

    this.drawFooters(doc);
    const fecha = new Date().toISOString().slice(0, 10);
    doc.save(`${options.nombreArchivo || 'bitacora_soporte'}_${fecha}.pdf`);
  }

  private drawBitacoraHeader(doc: jsPDF) {
    const cx = doc.internal.pageSize.getWidth() / 2;
    this.drawLogo(doc, 44, 16, 68);
    doc.setTextColor(...NEGRO);
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.text('UNIVERSIDAD TECNOLÓGICA DEL ESTADO DE ZACATECAS', cx, 52, { align: 'center' });
    doc.setFontSize(12);
    doc.text('SOPORTE TÉCNICO', cx, 80, { align: 'center' });
  }

  private drawMedioOptions(doc: jsPDF, x: number, y: number, value: MedioSolicitud | '') {
    const opciones: { key: MedioSolicitud; label: string }[] = [
      { key: 'Reporte_Falla', label: 'REPORTE DE FALLA' },
      { key: 'Telefonico', label: 'TELEFÓNICO' },
      { key: 'Verbal', label: 'VERBAL' },
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...NEGRO);
    doc.setLineWidth(0.5);
    doc.setDrawColor(...NEGRO);
    doc.setFillColor(...NEGRO);

    opciones.forEach((o, i) => {
      const cy = y + i * 11;
      // Bolita rellena = opción seleccionada
      doc.circle(x + 3, cy, 3, value === o.key ? 'FD' : 'S');
      doc.text(o.label, x + 9, cy + 2);
    });
  }

  // ════════════════════════════════════════════════════════════
  // INSPECCIÓN SEMANAL
  // ════════════════════════════════════════════════════════════
  async downloadInspeccion(insp: InspeccionSemanal): Promise<void> {
    const { doc, autoTable } = await this.createDoc('landscape');
    const w = doc.internal.pageSize.getWidth();

    // Encabezado
    this.drawLogo(doc, 100, 20, 60);
    doc.setTextColor(...NEGRO);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(16);
    doc.text('Universidad Tecnológica del Estado de Zacatecas', w / 2, 48, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Departamento de Soporte Técnico', w / 2, 68, { align: 'center' });

    // FECHA DE INSPECCIÓN  | día | mes | año
    const [anio, mes, dia] = (insp.fecha_inspeccion || '').split('-');
    const x0 = 40;
    doc.setLineWidth(0.7);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.rect(x0, 92, 120, 18);
    doc.text('FECHA DE INSPECCIÓN', x0 + 6, 103);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    [dia, mes, anio].forEach((value, i) => {
      const cx = x0 + 120 + i * 80;
      doc.rect(cx, 92, 80, 18);
      if (value) doc.text(value, cx + 40, 105, { align: 'center' });
    });
    doc.setFontSize(6);
    doc.setTextColor(...GRIS);
    ['DÍA', 'MES', 'AÑO'].forEach((l, i) => doc.text(l, x0 + 120 + i * 80 + 3, 98));
    doc.setTextColor(...NEGRO);

    // REALIZADO POR / CARGO / FIRMA
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.rect(x0, 120, 120, 26);
    doc.text('REALIZADO POR / CARGO /', x0 + 60, 131, { align: 'center' });
    doc.text('FIRMA', x0 + 60, 139, { align: 'center' });
    doc.rect(x0 + 140, 120, 500, 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const quien = [insp.realizado_por_nombre || insp.realizado_por?.username, insp.cargo].filter(Boolean).join(' / ');
    if (quien) doc.text(quien, x0 + 148, 135);

    // Tabla de actividades
    const rows = [...(insp.detalle || [])].sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0));

    autoTable(doc, {
      startY: 158,
      theme: 'grid',
      margin: { left: 40, right: 40 },
      head: [
        [
          { content: 'No.', rowSpan: 2, styles: { halign: 'center' } },
          { content: 'Actividad', rowSpan: 2 },
          { content: 'Días', colSpan: 5, styles: { halign: 'center', fontSize: 10 } },
          { content: 'OBSERVACIONES / CORRECCIÓN', rowSpan: 2, styles: { halign: 'center' } },
        ],
        DIAS.map(d => ({ content: d.label, styles: { halign: 'center' } })),
      ],
      body: rows.map(r => [
        String(r.numero ?? ''),
        r.actividad,
        ...DIAS.map(d => r[d.key] ?? ''),
        r.observaciones || '',
      ]),
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: NEGRO,
        lineColor: NEGRO,
        lineWidth: 0.7,
        cellPadding: 3,
        valign: 'middle',
        minCellHeight: 20,
      },
      headStyles: {
        fillColor: ENCABEZADO_INSP,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      columnStyles: {
        0: { cellWidth: 28, halign: 'center', fontSize: 7 },
        1: { cellWidth: 220 },
        2: { cellWidth: 60 },
        3: { cellWidth: 60 },
        4: { cellWidth: 62 },
        5: { cellWidth: 52 },
        6: { cellWidth: 56 },
        7: { cellWidth: 174, fontSize: 8 },
      },
      // Las casillas de los días se dibujan: ✓ (OK), ✗ (Falla), N/A
      didParseCell: (data: any) => {
        if (data.section === 'body' && data.column.index >= 2 && data.column.index <= 6) {
          data.cell.styles.halign = 'center';
          const value = data.cell.raw as EstadoDia | '';
          data.cell.text = value === 'No_aplica' ? ['N/A'] : [];
          if (value === 'No_aplica') data.cell.styles.fontSize = 7;
        }
      },
      didDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index >= 2 && data.column.index <= 6) {
          const value = data.cell.raw as EstadoDia | '';
          const cx = data.cell.x + data.cell.width / 2;
          const cy = data.cell.y + data.cell.height / 2;
          doc.setLineWidth(1.4);
          if (value === 'OK') {
            doc.setDrawColor(0, 128, 0);
            doc.line(cx - 5, cy, cx - 1.5, cy + 4);
            doc.line(cx - 1.5, cy + 4, cx + 6, cy - 5);
          } else if (value === 'Falla') {
            doc.setDrawColor(192, 0, 0);
            doc.line(cx - 4.5, cy - 4.5, cx + 4.5, cy + 4.5);
            doc.line(cx - 4.5, cy + 4.5, cx + 4.5, cy - 4.5);
          }
          doc.setDrawColor(...NEGRO);
          doc.setLineWidth(0.7);
        }
      },
    });

    // Simbología
    const finalY = (doc as any).lastAutoTable.finalY;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GRIS);
    doc.text('Simbología:  palomita = funciona correctamente     X = falla     N/A = no aplica', 40, finalY + 14);

    this.drawFooters(doc);
    doc.save(`inspeccion_semanal_${insp.fecha_inspeccion || 'sin_fecha'}.pdf`);
  }

  // ════════════════════════════════════════════════════════════
  // Helpers
  // ════════════════════════════════════════════════════════════

  private async createDoc(orientation: 'portrait' | 'landscape') {
    const [{ jsPDF }, autoTableModule] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    await this.loadLogo();
    const doc = new jsPDF({ orientation, unit: 'pt', format: 'letter' });
    return { doc, autoTable: autoTableModule.autoTable };
  }

  // Pie discreto con la fecha de generación y número de hoja.
  private drawFooters(doc: jsPDF): void {
    const total = doc.getNumberOfPages();
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    const generado = `Generado el ${this.longDate(new Date().toISOString())} · Sistema de Reportes UTZAC`;

    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(generado, 30, h - 14);
      doc.text(`Hoja ${i} de ${total}`, w - 30, h - 14, { align: 'right' });
    }
  }

  // En los documentos el edificio va con su nombre.
  private buildingName(r: FailureReport): string {
    return r.edificio?.nombre || r.edificio?.clave || '';
  }

  // dd/mm/aa como en el formato impreso (o dd/mm/aaaa).
  // Las fechas sin hora (YYYY-MM-DD) se leen tal cual,
  // sin conversión de zona horaria.
  private shortDate(value?: string | null, fullYear = false): string {
    if (!value) return '';
    let d: Date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, day] = value.split('-').map(Number);
      d = new Date(y, m - 1, day);
    } else {
      d = new Date(value);
    }
    if (isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = fullYear ? String(d.getFullYear()) : String(d.getFullYear()).slice(-2);
    return `${dd}/${mm}/${yy}`;
  }

  private longDate(iso?: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  statusLabel(estado: ReportStatus): string {
    switch (estado) {
      case 'Pendiente_Asignacion': return 'Pendiente de asignación';
      case 'En_Proceso': return 'En proceso';
      case 'Pendiente': return 'Pendiente';
      case 'Resuelto': return 'Resuelto';
      default: return estado;
    }
  }
}

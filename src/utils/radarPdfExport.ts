import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  computeRadarKpis,
  getProspectUrgency,
  LeadStatus,
  RadarFuente,
  RadarPlaza,
  RadarProspect,
  RadarUrgency,
} from './radarData';

export interface RadarPdfFilters {
  plaza: 'Todas' | RadarPlaza;
  fuente: 'Todas' | RadarFuente;
  estado: 'Todos' | LeadStatus;
  search: string;
  onlyImpugnable?: boolean;
}

export interface RadarPdfExportOptions {
  prospects: RadarProspect[];
  notesMap: Record<string, string>;
  filters: RadarPdfFilters;
  dataSourceLabel?: string;
  generatedAt?: Date;
}

export interface RadarPdfRow {
  empresaRfc: string;
  plazaFecha: string;
  fuenteUrgencia: string;
  estado: LeadStatus;
  detalleNotas: string;
  contacto: string;
  urgency: RadarUrgency;
}

/**
 * Normalizes characters outside WinAnsi/Latin-1 so standard jsPDF fonts render
 * Spanish legal text cleanly without garbled glyphs.
 */
export function sanitizePdfText(value: string): string {
  return value
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
}

export function buildRadarPdfFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `radar_fiscal_lg_${yyyy}-${mm}-${dd}.pdf`;
}

export function buildActiveFiltersSummary(filters: RadarPdfFilters): string {
  const parts: string[] = [];
  if (filters.onlyImpugnable) parts.push('Solo Impugnables (No firmes)');
  if (filters.plaza !== 'Todas') parts.push(`Plaza: ${filters.plaza}`);
  if (filters.fuente !== 'Todas') parts.push(`Fuente: ${filters.fuente}`);
  if (filters.estado !== 'Todos') parts.push(`Estado: ${filters.estado}`);
  const cleanSearch = filters.search.trim();
  if (cleanSearch.length > 0) parts.push(`Búsqueda: "${cleanSearch}"`);

  if (parts.length === 0) {
    return 'Filtros aplicados: Ninguno (listado completo)';
  }
  return `Filtros aplicados: ${parts.join('  |  ')}`;
}

function getUrgencyLabel(urgency: RadarUrgency): string {
  if (urgency === 'Alta') return 'Urgencia Alta';
  if (urgency === 'Media') return 'Urgencia Media';
  return 'Preventivo';
}

export function buildRadarPdfRows(
  prospects: RadarProspect[],
  notesMap: Record<string, string>
): RadarPdfRow[] {
  return prospects.map((p) => {
    const urgency = getProspectUrgency(p);
    const note = (notesMap[p.id] ?? '').trim();
    const etapa = (p.etapa_procesal ?? '').trim();
    const detailLines: string[] = [];
    if (etapa.length > 0) {
      detailLines.push(`Etapa procesal: ${sanitizePdfText(etapa)}`);
    }
    detailLines.push(sanitizePdfText(p.detalle));
    if (note.length > 0) {
      detailLines.push(`Nota privada: ${sanitizePdfText(note)}`);
    }

    const contactLines: string[] = [];
    if (p.telefono.trim()) contactLines.push(`Tel: ${sanitizePdfText(p.telefono)}`);
    if (p.correo.trim()) contactLines.push(sanitizePdfText(p.correo));

    return {
      empresaRfc: `${sanitizePdfText(p.razonSocial)}\nRFC: ${sanitizePdfText(p.rfc)}`,
      plazaFecha: `${sanitizePdfText(p.plaza)}\nDetectado: ${sanitizePdfText(p.fechaDeteccion)}`,
      fuenteUrgencia: `${sanitizePdfText(p.fuente)}\n${getUrgencyLabel(urgency)}`,
      estado: p.estado,
      detalleNotas: detailLines.join('\n'),
      contacto: contactLines.length > 0 ? contactLines.join('\n') : 'Sin datos de contacto',
      urgency,
    };
  });
}

export function createRadarPdfDocument(options: RadarPdfExportOptions): jsPDF {
  const {
    prospects,
    notesMap,
    filters,
    dataSourceLabel,
    generatedAt = new Date(),
  } = options;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // Executive navy top header banner (#0F172A) + matte gold rule (#C5A059)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(197, 160, 89);
  doc.rect(0, 24, pageWidth, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LG Consultoría Jurídica & Administrativa', marginX, 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text('Reporte de Prospectos · Radar Fiscal Tabasco & Quintana Roo', marginX, 17);

  const formattedDate = generatedAt.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const formattedTime = generatedAt.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.setFontSize(8.5);
  doc.text(`Emitido: ${formattedDate} ${formattedTime}`, pageWidth - marginX, 10.5, {
    align: 'right',
  });
  if (dataSourceLabel) {
    doc.setTextColor(197, 160, 89);
    doc.text(sanitizePdfText(dataSourceLabel).slice(0, 68), pageWidth - marginX, 17, {
      align: 'right',
    });
  }

  // Metadata + KPI bar
  const kpis = computeRadarKpis(prospects);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const filterSummary = sanitizePdfText(buildActiveFiltersSummary(filters));
  const summaryLines = doc.splitTextToSize(filterSummary, pageWidth - marginX * 2);
  doc.text(summaryLines, marginX, 31.5);

  const kpiY = 31.5 + summaryLines.length * 4.2 + 1.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Resumen del reporte:  ${kpis.total} prospectos filtrados   |   Urgencia Alta: ${kpis.highUrgency}   |   Contactados: ${kpis.contacted}`,
    marginX,
    kpiY
  );

  const rows = buildRadarPdfRows(prospects, notesMap);

  autoTable(doc, {
    startY: kpiY + 4,
    margin: { left: marginX, right: marginX, bottom: 16 },
    head: [
      [
        'Empresa / RFC',
        'Plaza y Fecha',
        'Fuente / Urgencia',
        'Estatus',
        'Detalle y Notas Privadas',
        'Contacto',
      ],
    ],
    body: rows.map((r) => [
      r.empresaRfc,
      r.plazaFecha,
      r.fuenteUrgencia,
      r.estado,
      r.detalleNotas,
      r.contacto,
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 7.8,
      cellPadding: 2.6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 56, fontStyle: 'bold' },
      1: { cellWidth: 35 },
      2: { cellWidth: 36 },
      3: { cellWidth: 22, fontStyle: 'bold' },
      4: { cellWidth: 72 },
      5: { cellWidth: 48 },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 2) {
        const rowMeta = rows[hookData.row.index];
        if (rowMeta?.urgency === 'Alta') {
          hookData.cell.styles.textColor = [185, 28, 28];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (rowMeta?.urgency === 'Media') {
          hookData.cell.styles.textColor = [146, 64, 14];
          hookData.cell.styles.fontStyle = 'bold';
        } else {
          hookData.cell.styles.textColor = [6, 95, 70];
        }
      }
    },
  });

  // Page numbers & confidentiality footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    doc.setPage(pageNum);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 11.5, pageWidth - marginX, pageHeight - 11.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Uso interno confidencial · LG Consultoría Jurídica & Administrativa (Villahermosa, Tab. & Cancún, Q. Roo)',
      marginX,
      pageHeight - 7
    );
    doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - marginX, pageHeight - 7, {
      align: 'right',
    });
  }

  return doc;
}

export function exportRadarProspectsToPdf(options: RadarPdfExportOptions): {
  filename: string;
  count: number;
} {
  const filename = buildRadarPdfFilename(options.generatedAt);
  const doc = createRadarPdfDocument(options);
  doc.save(filename);
  return {
    filename,
    count: options.prospects.length,
  };
}

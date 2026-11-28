export type Status69B =
  | 'Presunto'
  | 'Definitivo'
  | 'Desvirtuado'
  | 'Sentencia Favorable';

export interface Record69B {
  rfc: string;
  razonSocial: string;
  estatus: Status69B;
  numeroOficio: string;
  fechaPublicacion: string;
  entidad?: string;
}

export const DEMO_69B_RECORDS: Record69B[] = [
  {
    rfc: 'CSE180412AB9',
    razonSocial: 'COMERCIALIZADORA Y SERVICIOS ENERGETICOS DEL SURESTE SA DE CV',
    estatus: 'Definitivo',
    numeroOficio: '500-05-2025-18422',
    fechaPublicacion: '2025-11-14',
    entidad: 'Tabasco',
  },
  {
    rfc: 'IMP200903KL4',
    razonSocial: 'IMPULSORA DE LOGISTICA Y SUMINISTROS PETROLEROS TABASCO S DE RL',
    estatus: 'Presunto',
    numeroOficio: '500-05-2026-04119',
    fechaPublicacion: '2026-09-28',
    entidad: 'Tabasco',
  },
  {
    rfc: 'DHM190615QW2',
    razonSocial: 'DESARROLLOS HOTELEROS Y MANTENIMIENTO CARIBE SA DE CV',
    estatus: 'Definitivo',
    numeroOficio: '500-05-2025-29011',
    fechaPublicacion: '2025-12-05',
    entidad: 'Quintana Roo',
  },
  {
    rfc: 'SCT210220MN8',
    razonSocial: 'SOLUCIONES CORPORATIVAS Y TURISTICAS PENINSULARES SA DE CV',
    estatus: 'Presunto',
    numeroOficio: '500-05-2026-09834',
    fechaPublicacion: '2026-10-15',
    entidad: 'Quintana Roo',
  },
  {
    rfc: 'ING160811RT5',
    razonSocial: 'INGENIERIA Y OBRA CIVIL DEL GRIJALVA SA DE CV',
    estatus: 'Desvirtuado',
    numeroOficio: '500-05-2024-11204',
    fechaPublicacion: '2024-08-19',
    entidad: 'Tabasco',
  },
  {
    rfc: 'OPM170328VB1',
    razonSocial: 'OPERADORA MARINA Y PROVEEDURIA MAYA SA DE CV',
    estatus: 'Sentencia Favorable',
    numeroOficio: '500-05-2024-22910',
    fechaPublicacion: '2024-11-04',
    entidad: 'Quintana Roo',
  },
  {
    rfc: 'ADM191105PL7',
    razonSocial: 'ADMINISTRACION DE CAPITAL HUMANO Y NOMINA GOLFO SA DE CV',
    estatus: 'Definitivo',
    numeroOficio: '500-05-2026-01580',
    fechaPublicacion: '2026-03-11',
    entidad: 'Tabasco',
  },
  {
    rfc: 'PRO220519ZX3',
    razonSocial: 'PROVEEDORA INTEGRAL DE INSUMOS HOTELEROS RIVIERA SA DE CV',
    estatus: 'Presunto',
    numeroOficio: '500-05-2026-11402',
    fechaPublicacion: '2026-11-06',
    entidad: 'Quintana Roo',
  },
];

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function normalizeStatus69B(raw: string): Status69B {
  const clean = normalizeText(raw);
  if (clean.includes('DEFINITIV')) return 'Definitivo';
  if (clean.includes('DESVIRTUAD')) return 'Desvirtuado';
  if (clean.includes('SENTENCIA') || clean.includes('FAVORABLE')) {
    return 'Sentencia Favorable';
  }
  return 'Presunto';
}

/**
 * Parser CSV RFC-4180 ligero que maneja comillas escapadas, comas internas y encabezados oficiales del SAT.
 */
export function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parsea el archivo CSV oficial descargado del portal del SAT (Listado Completo 69-B)
 * o cualquier CSV con columnas RFC, Razón Social, Situación, Oficio y Fecha.
 */
export function parseSAT69BCSV(csvText: string): Record69B[] {
  const rawLines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (rawLines.length === 0) return [];

  // El CSV oficial del SAT suele incluir 1 o 2 líneas informativas antes de la fila de encabezados ("No.,RFC,Nombre del Contribuyente,...")
  let headerRowIndex = -1;
  let headers: string[] = [];

  for (let i = 0; i < Math.min(rawLines.length, 10); i += 1) {
    const cols = parseCSVLine(rawLines[i]).map(normalizeText);
    const hasRfc = cols.some((c) => c === 'RFC' || c.includes('RFC'));
    const hasName = cols.some(
      (c) =>
        c.includes('NOMBRE') ||
        c.includes('RAZON') ||
        c.includes('CONTRIBUYENTE')
    );
    if (hasRfc && hasName) {
      headerRowIndex = i;
      headers = cols;
      break;
    }
  }

  // Fallback si no se encontró fila de encabezados estándar
  if (headerRowIndex === -1) {
    headerRowIndex = 0;
    headers = parseCSVLine(rawLines[0]).map(normalizeText);
  }

  const findCol = (predicates: Array<(h: string) => boolean>, fallbackIndex: number): number => {
    for (const pred of predicates) {
      const idx = headers.findIndex(pred);
      if (idx !== -1) return idx;
    }
    return fallbackIndex;
  };

  const rfcCol = findCol([(h) => h === 'RFC', (h) => h.includes('RFC')], 1);
  const nameCol = findCol(
    [(h) => h.includes('CONTRIBUYENTE'), (h) => h.includes('RAZON'), (h) => h.includes('NOMBRE')],
    2
  );
  const statusCol = findCol(
    [(h) => h.includes('SITUACION'), (h) => h.includes('ESTATUS'), (h) => h.includes('ESTADO')],
    3
  );
  const oficioCol = findCol(
    [
      (h) => h.includes('OFICIO') && h.includes('DEFINITIV'),
      (h) => h.includes('OFICIO') && h.includes('PRESUNCION'),
      (h) => h.includes('OFICIO'),
    ],
    4
  );
  const dateCol = findCol(
    [
      (h) => h.includes('PUBLICACION') && h.includes('DOF'),
      (h) => h.includes('PUBLICACION') && h.includes('SAT'),
      (h) => h.includes('FECHA'),
    ],
    5
  );

  const records: Record69B[] = [];
  for (let i = headerRowIndex + 1; i < rawLines.length; i += 1) {
    const cols = parseCSVLine(rawLines[i]);
    const rfc = normalizeText(cols[rfcCol] ?? '').replace(/\s+/g, '');
    const razonSocial = (cols[nameCol] ?? '').trim();

    if (!rfc || rfc.length < 10 || !razonSocial) continue;

    const estatus = normalizeStatus69B(cols[statusCol] ?? 'Presunto');

    // En el CSV oficial del SAT existen varias columnas de oficio/fecha según estatus;
    // buscamos la primera celda no vacía de oficio/fecha si la columna primaria está vacía.
    let numeroOficio = (cols[oficioCol] ?? '').trim();
    if (!numeroOficio) {
      const altOficioIdx = headers.findIndex((h, idx) => h.includes('OFICIO') && (cols[idx] ?? '').trim().length > 3);
      if (altOficioIdx !== -1) numeroOficio = cols[altOficioIdx].trim();
    }

    let fechaPublicacion = (cols[dateCol] ?? '').trim();
    if (!fechaPublicacion) {
      const altDateIdx = headers.findIndex(
        (h, idx) => (h.includes('PUBLICACION') || h.includes('FECHA')) && (cols[idx] ?? '').trim().length >= 8
      );
      if (altDateIdx !== -1) fechaPublicacion = cols[altDateIdx].trim();
    }

    records.push({
      rfc,
      razonSocial,
      estatus,
      numeroOficio: numeroOficio || 'No especificado en archivo',
      fechaPublicacion: fechaPublicacion || 'Sin fecha registrada',
    });
  }

  return records;
}

export function search69BRecords(records: Record69B[], query: string): Record69B[] {
  const cleanQuery = normalizeText(query);
  if (cleanQuery.length < 2) return [];
  const compactQuery = cleanQuery.replace(/\s+/g, '');

  return records.filter((rec) => {
    const rfcNorm = normalizeText(rec.rfc);
    const nameNorm = normalizeText(rec.razonSocial);
    return rfcNorm.includes(compactQuery) || nameNorm.includes(cleanQuery);
  });
}

export function isHighRisk69BStatus(estatus: Status69B): boolean {
  return estatus === 'Presunto' || estatus === 'Definitivo';
}

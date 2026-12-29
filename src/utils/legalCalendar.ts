import {
  CONFIGURABLE_VACATION_PERIODS,
  VacationPeriod,
  buildWhatsAppUrl,
  WHATSAPP_NUMBER,
} from '../config/firmConfig';

export type AuthorityId =
  | 'sat'
  | 'imss_infonavit'
  | 'finanzas_tabasco'
  | 'satq_qroo'
  | 'juzgado_mercantil'
  | 'cofepris_sanitaria';

export interface AuthorityOption {
  id: AuthorityId;
  name: string;
  shortName: string;
  scope: string;
}

export interface LegalActOption {
  id: string;
  authorityIds: AuthorityId[];
  name: string;
  primaryDays: number;
  primaryDefenseLabel: string;
  secondaryDays?: number;
  secondaryDefenseLabel?: string;
  suggestedDefenses: string[];
  legalBasis: string;
  surteEfectosNote: string;
}

export type UrgencyLevel = 'critico' | 'urgente' | 'preventivo';

export interface DeadlineCalculationResult {
  authority: AuthorityOption;
  act: LegalActOption;
  notificationDate: string; // YYYY-MM-DD
  surteEfectosDate: string; // YYYY-MM-DD
  termStartDate: string;    // YYYY-MM-DD
  deadlineDate: string;     // YYYY-MM-DD
  secondaryDeadlineDate?: string; // YYYY-MM-DD
  remainingBusinessDays: number;
  secondaryRemainingBusinessDays?: number;
  isExpired: boolean;
  urgency: UrgencyLevel;
  urgencyLabel: string;
  skippedNonWorkingCount: number;
  skippedHolidaysSample: string[];
  whatsappMessage: string;
  whatsappUrl: string;
}

export const AUTHORITIES: AuthorityOption[] = [
  {
    id: 'sat',
    name: 'SAT (Federal - Fiscal)',
    shortName: 'SAT',
    scope: 'Jurisdicción Federal Fiscal',
  },
  {
    id: 'imss_infonavit',
    name: 'IMSS / INFONAVIT (Seguridad Social)',
    shortName: 'IMSS / INFONAVIT',
    scope: 'Organismos Fiscales Autónomos',
  },
  {
    id: 'finanzas_tabasco',
    name: 'Secretaría de Finanzas de Tabasco (Estatal)',
    shortName: 'Finanzas Tabasco',
    scope: 'Jurisdicción Estatal · Tabasco',
  },
  {
    id: 'satq_qroo',
    name: 'SATQ - Servicio de Administración Tributaria de Quintana Roo (Estatal)',
    shortName: 'SATQ Quintana Roo',
    scope: 'Jurisdicción Estatal · Q. Roo',
  },
  {
    id: 'juzgado_mercantil',
    name: 'Juzgado Mercantil / Civil (Tabasco y Quintana Roo)',
    shortName: 'Juzgado Mercantil / Civil',
    scope: 'Jurisdicción Judicial Mercantil y Civil',
  },
  {
    id: 'cofepris_sanitaria',
    name: 'COFEPRIS / Autoridad Sanitaria (Defensa Sanitaria)',
    shortName: 'COFEPRIS / Sanitaria',
    scope: 'Jurisdicción Administrativa y Sanitaria',
  },
];

export const LEGAL_ACTS: LegalActOption[] = [
  {
    id: 'credito_fiscal',
    authorityIds: ['sat', 'imss_infonavit', 'finanzas_tabasco', 'satq_qroo'],
    name: 'Crédito Fiscal / Liquidación / Multa',
    primaryDays: 30,
    primaryDefenseLabel: 'Recurso de Revocación o Juicio de Nulidad ante TFJA / Tribunal Estatal',
    suggestedDefenses: [
      'Recurso de Revocación Administrativo (Buzón Tributario / Autoridad emisora)',
      'Juicio Contencioso Administrativo (Nulidad ante TFJA o Tribunal Estatal)',
      'Solicitud de suspensión del PAE y garantía del interés fiscal',
    ],
    legalBasis: 'Art. 121 y 135 CFF · Art. 13 LFPCA',
    surteEfectosNote:
      'Regla general Art. 135 CFF: la notificación surte efectos al día hábil siguiente de practicada y el cómputo de 30 días hábiles inicia al día hábil posterior.',
  },
  {
    id: 'lista_69b_presunto',
    authorityIds: ['sat'],
    name: 'Publicación como Presunto en Lista 69-B CFF',
    primaryDays: 15,
    primaryDefenseLabel: 'Escrito de pruebas y alegatos para desvirtuar presunción 69-B',
    suggestedDefenses: [
      'Aportación de expediente de materialidad (contratos, entregables, activos y personal)',
      'Solicitud de prórroga única por 5 días hábiles adicionales antes del vencimiento',
      'Preparación de defensa preventiva para clientes (EDOS) y amparo contra afectación de CSD',
    ],
    legalBasis: 'Art. 69-B, segundo párrafo y Art. 135 CFF',
    surteEfectosNote:
      'Conforme al Art. 69-B y 135 CFF, el plazo fatal de 15 días hábiles corre a partir del día hábil siguiente a aquel en que surte efectos la última notificación (Buzón Tributario, portal SAT o DOF).',
  },
  {
    id: 'embargo_cuentas_pae',
    authorityIds: ['sat', 'imss_infonavit', 'finanzas_tabasco', 'satq_qroo'],
    name: 'Embargo de cuentas bancarias / PAE / Inmovilización',
    primaryDays: 15,
    primaryDefenseLabel: 'Juicio de Amparo Indirecto (con suspensión provisional para liberar cuentas)',
    secondaryDays: 30,
    secondaryDefenseLabel: 'Recurso de Revocación o Juicio Contencioso Administrativo',
    suggestedDefenses: [
      'Amparo Indirecto urgente con solicitud de suspensión provisional y definitiva contra inmovilización',
      'Recurso de Revocación contra actos del Procedimiento Administrativo de Ejecución (PAE)',
      'Ofrecimiento de garantía alterna para destrabar operación bancaria',
    ],
    legalBasis: 'Art. 17 Ley de Amparo · Art. 121, 135 y 156-Bis CFF',
    surteEfectosNote:
      'La notificación o conocimiento del acto surte efectos al día hábil siguiente (Art. 135 CFF / Art. 18 Ley de Amparo). El plazo más apremiante es el de 15 días hábiles para Amparo Indirecto; se muestra además el de 30 días para Revocación.',
  },
  {
    id: 'juicio_ejecutivo_mercantil',
    authorityIds: ['juzgado_mercantil'],
    name: 'Demanda en Juicio Ejecutivo Mercantil / Pagaré',
    primaryDays: 8,
    primaryDefenseLabel: 'Contestación de demanda, oposición de excepciones y ofrecimiento de pruebas',
    suggestedDefenses: [
      'Contestación de demanda y oposición de excepciones (Art. 8° LGTOC y 1403 Código de Comercio)',
      'Impugnación de intereses usurarios y objeción de firma o alteración del título',
      'Estrategia de negociación o reestructura judicial con control de embargo',
    ],
    legalBasis: 'Art. 1396, 1399 y 1075 Código de Comercio',
    surteEfectosNote:
      'Conforme al Art. 1075 del Código de Comercio, la notificación personal/emplazamiento surte efectos al día hábil siguiente y el término fatal de 8 días hábiles comienza al día hábil posterior.',
  },
  {
    id: 'juicio_ordinario_mercantil_civil',
    authorityIds: ['juzgado_mercantil'],
    name: 'Demanda en Juicio Ordinario Mercantil o Civil',
    primaryDays: 15,
    primaryDefenseLabel: 'Contestación de demanda, excepciones procesales y reconvención',
    suggestedDefenses: [
      'Contestación integral de demanda y planteamiento de reconvención en su caso',
      'Excepciones de incompetencia, prescripción, falta de legitimación o improcedencia de la vía',
      'Preparación de pruebas periciales contables o contractuales',
    ],
    legalBasis: 'Art. 1378 y 1075 Código de Comercio · CPC Tabasco / Q. Roo',
    surteEfectosNote:
      'El emplazamiento surte efectos al día hábil siguiente (Art. 1075 Código de Comercio), iniciando el cómputo de 15 días hábiles al día hábil posterior. En materia civil estatal puede variar a 9 días hábiles según código local.',
  },
  {
    id: 'sancion_sanitaria_cofepris',
    authorityIds: ['cofepris_sanitaria'],
    name: 'Multa, Suspensión o Clausura Sanitaria (COFEPRIS / Estatal)',
    primaryDays: 15,
    primaryDefenseLabel: 'Recurso de Inconformidad o Juicio de Amparo Indirecto (con suspensión)',
    secondaryDays: 30,
    secondaryDefenseLabel: 'Juicio Contencioso Administrativo ante TFJA (resolución definitiva)',
    suggestedDefenses: [
      'Impugnación de acta de verificación sanitaria por vicios de fundamentación o competencia',
      'Recurso de Inconformidad (Art. 438 Ley General de Salud) o Amparo Indirecto con suspensión de clausura',
      'Acreditación de cumplimiento sanitario y solicitud de levantamiento de medida de seguridad',
    ],
    legalBasis: 'Art. 438 y 439 Ley General de Salud · Art. 17 Ley de Amparo · Art. 13 LFPCA',
    surteEfectosNote:
      'El plazo más apremiante para inconformidad administrativa o amparo indirecto contra suspensión o clausura es de 15 días hábiles. Contra la resolución definitiva de multa también puede valorarse el Juicio de Nulidad (30 días hábiles ante TFJA).',
  },
  {
    id: 'acta_verificacion_sanitaria',
    authorityIds: ['cofepris_sanitaria'],
    name: 'Acta de Verificación Sanitaria / Emplazamiento (Observaciones)',
    primaryDays: 5,
    primaryDefenseLabel: 'Escrito de manifestaciones, pruebas y subsanación de observaciones',
    suggestedDefenses: [
      'Desahogo puntual de observaciones del acta de verificación dentro de los 5 días hábiles',
      'Exhibición de aviso de funcionamiento, licencias sanitarias, bitácoras y evidencia fotográfica',
      'Objeción formal de excesos u omisiones del verificador para prevenir clausura o multa',
    ],
    legalBasis: 'Art. 432 Ley General de Salud',
    surteEfectosNote:
      'Conforme al Art. 432 de la Ley General de Salud, el establecimiento cuenta con 5 días hábiles siguientes a la notificación para manifestar lo que a su derecho convenga y ofrecer pruebas.',
  },
];

export function getActsForAuthority(authorityId: AuthorityId): LegalActOption[] {
  return LEGAL_ACTS.filter((act) => act.authorityIds.includes(authorityId));
}

export function parseISODate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) {
    throw new Error(`Fecha inválida: ${iso}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Fecha inexistente en calendario: ${iso}`);
  }
  return date;
}

export function formatISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatSpanishDate(iso: string): string {
  const d = parseISODate(iso);
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const weekdays = [
    'domingo',
    'lunes',
    'martes',
    'miércoles',
    'jueves',
    'viernes',
    'sábado',
  ];
  const raw = `${weekdays[d.getUTCDay()]} ${d.getUTCDate()} de ${months[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatShortSpanishDate(iso: string): string {
  const d = parseISODate(iso);
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${String(d.getUTCDate()).padStart(2, '0')} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function getNthMondayOfMonth(year: number, monthIndex0: number, nth: number): string {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1));
  const dow = firstDay.getUTCDay(); // 0=Sun, 1=Mon
  const offsetToFirstMonday = (1 - dow + 7) % 7;
  const dayOfMonth = 1 + offsetToFirstMonday + (nth - 1) * 7;
  return formatISODate(new Date(Date.UTC(year, monthIndex0, dayOfMonth)));
}

/**
 * Días inhábiles oficiales del Art. 12 CFF y Art. 74 LFT para un año calendario dado.
 */
export function getOfficialHolidaysForYear(year: number): Map<string, string> {
  const holidays = new Map<string, string>();
  holidays.set(`${year}-01-01`, '1 de enero (Año Nuevo · Art. 12 CFF)');
  holidays.set(
    getNthMondayOfMonth(year, 1, 1),
    'Primer lunes de febrero (Constitución · Art. 74 LFT / Art. 12 CFF)'
  );
  holidays.set(
    getNthMondayOfMonth(year, 2, 3),
    'Tercer lunes de marzo (Natalicio de Benito Juárez · Art. 74 LFT / Art. 12 CFF)'
  );
  holidays.set(`${year}-05-01`, '1 de mayo (Día del Trabajo · Art. 12 CFF)');
  holidays.set(`${year}-09-16`, '16 de septiembre (Independencia · Art. 12 CFF)');

  // 1 de octubre cada 6 años (transmisión del Poder Ejecutivo Federal: 2024, 2030, ...)
  if ((year - 2024) % 6 === 0 && year >= 2024) {
    holidays.set(`${year}-10-01`, '1 de octubre (Transmisión del Poder Ejecutivo Federal · Art. 74 LFT)');
  }

  holidays.set(
    getNthMondayOfMonth(year, 10, 3),
    'Tercer lunes de noviembre (Revolución Mexicana · Art. 74 LFT / Art. 12 CFF)'
  );
  holidays.set(`${year}-12-25`, '25 de diciembre (Navidad · Art. 12 CFF)');
  return holidays;
}

export function getNonWorkingReason(
  isoDate: string,
  vacationPeriods: VacationPeriod[] = CONFIGURABLE_VACATION_PERIODS
): string | null {
  const d = parseISODate(isoDate);
  const dow = d.getUTCDay();
  if (dow === 0) return 'Domingo';
  if (dow === 6) return 'Sábado';

  const yearHolidays = getOfficialHolidaysForYear(d.getUTCFullYear());
  const official = yearHolidays.get(isoDate);
  if (official) return official;

  for (const period of vacationPeriods) {
    if (isoDate >= period.start && isoDate <= period.end) {
      return period.label;
    }
  }
  return null;
}

export function isBusinessDay(
  isoDate: string,
  vacationPeriods: VacationPeriod[] = CONFIGURABLE_VACATION_PERIODS
): boolean {
  return getNonWorkingReason(isoDate, vacationPeriods) === null;
}

function addCalendarDays(isoDate: string, days: number): string {
  const d = parseISODate(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return formatISODate(d);
}

/**
 * Avanza N días hábiles estrictamente posteriores a una fecha base.
 */
export function addBusinessDays(
  startIso: string,
  businessDays: number,
  vacationPeriods: VacationPeriod[] = CONFIGURABLE_VACATION_PERIODS
): { date: string; skippedHolidays: string[]; skippedTotal: number } {
  let current = startIso;
  let remaining = businessDays;
  let skippedTotal = 0;
  const skippedHolidays: string[] = [];

  while (remaining > 0) {
    current = addCalendarDays(current, 1);
    const reason = getNonWorkingReason(current, vacationPeriods);
    if (reason === null) {
      remaining -= 1;
    } else {
      skippedTotal += 1;
      if (reason !== 'Sábado' && reason !== 'Domingo') {
        skippedHolidays.push(`${formatShortSpanishDate(current)}: ${reason}`);
      }
    }
  }

  return { date: current, skippedHolidays, skippedTotal };
}

/**
 * Cuenta los días hábiles restantes desde `todayIso` (excluyendo hoy si ya concluyó o contando días hábiles
 * disponibles hasta e incluyendo `deadlineIso`).
 * Si `todayIso > deadlineIso`, retorna 0.
 * Si `todayIso === deadlineIso` y es día hábil, retorna 1 (último día hábil para presentar).
 */
export function countRemainingBusinessDays(
  todayIso: string,
  deadlineIso: string,
  vacationPeriods: VacationPeriod[] = CONFIGURABLE_VACATION_PERIODS
): number {
  if (todayIso > deadlineIso) return 0;
  let current = todayIso;
  let count = 0;
  while (current <= deadlineIso) {
    if (isBusinessDay(current, vacationPeriods)) {
      count += 1;
    }
    current = addCalendarDays(current, 1);
  }
  return count;
}

export function classifyUrgency(remainingBusinessDays: number): {
  urgency: UrgencyLevel;
  label: string;
} {
  if (remainingBusinessDays <= 5) {
    return { urgency: 'critico', label: 'Crítico' };
  }
  if (remainingBusinessDays <= 12) {
    return { urgency: 'urgente', label: 'Urgente' };
  }
  return { urgency: 'preventivo', label: 'Preventivo' };
}

/**
 * Motor completo de cálculo de plazos fatales en México:
 * 1. Notificación en `notificationDate`.
 * 2. Surte efectos al día hábil siguiente (Art. 135 CFF / Art. 1075 CCom).
 * 3. El día 1 del plazo corre al día hábil siguiente a aquel en que surte efectos.
 * 4. La fecha límite fatal es el día hábil número `primaryDays` del cómputo.
 */
export function calculateLegalDeadline(params: {
  authorityId: AuthorityId;
  actId: string;
  notificationDate: string;
  todayDate?: string;
  vacationPeriods?: VacationPeriod[];
  whatsappNumber?: string;
}): DeadlineCalculationResult {
  const {
    authorityId,
    actId,
    notificationDate,
    todayDate = getTodayISODate(),
    vacationPeriods = CONFIGURABLE_VACATION_PERIODS,
    whatsappNumber = WHATSAPP_NUMBER,
  } = params;

  const authority = AUTHORITIES.find((a) => a.id === authorityId) ?? AUTHORITIES[0];
  const act = LEGAL_ACTS.find((a) => a.id === actId) ?? getActsForAuthority(authority.id)[0];

  // Validate date format upfront
  parseISODate(notificationDate);
  parseISODate(todayDate);

  // Paso 1: Día hábil siguiente en que surte efectos la notificación (Art. 135 CFF)
  const surteStep = addBusinessDays(notificationDate, 1, vacationPeriods);
  const surteEfectosDate = surteStep.date;

  // Paso 2: Día 1 del plazo (día hábil siguiente al que surtió efectos)
  const dayOneStep = addBusinessDays(surteEfectosDate, 1, vacationPeriods);
  const termStartDate = dayOneStep.date;

  // Paso 3: Avanzar (primaryDays - 1) días hábiles adicionales desde el Día 1
  const endStep = addBusinessDays(termStartDate, act.primaryDays - 1, vacationPeriods);
  const deadlineDate = endStep.date;

  let secondaryDeadlineDate: string | undefined;
  let secondaryRemainingBusinessDays: number | undefined;
  if (act.secondaryDays) {
    const secStep = addBusinessDays(termStartDate, act.secondaryDays - 1, vacationPeriods);
    secondaryDeadlineDate = secStep.date;
    secondaryRemainingBusinessDays = countRemainingBusinessDays(
      todayDate,
      secondaryDeadlineDate,
      vacationPeriods
    );
  }

  const remainingBusinessDays = countRemainingBusinessDays(
    todayDate,
    deadlineDate,
    vacationPeriods
  );
  const isExpired = todayDate > deadlineDate;
  const { urgency, label: urgencyLabel } = classifyUrgency(remainingBusinessDays);

  const allSkippedHolidays = Array.from(
    new Set([
      ...surteStep.skippedHolidays,
      ...dayOneStep.skippedHolidays,
      ...endStep.skippedHolidays,
    ])
  );

  const skippedNonWorkingCount =
    surteStep.skippedTotal + dayOneStep.skippedTotal + endStep.skippedTotal;

  const daysText = isExpired
    ? 'el plazo venció (0 días hábiles)'
    : `me quedan ${remainingBusinessDays} días hábiles (vence el ${formatShortSpanishDate(deadlineDate)})`;

  const whatsappMessage = `Hola, calculé mi plazo en su app. Recibí un ${act.name} de ${authority.name} el ${formatShortSpanishDate(notificationDate)} y ${daysText}. Solicito asesoría urgente.`;

  return {
    authority,
    act,
    notificationDate,
    surteEfectosDate,
    termStartDate,
    deadlineDate,
    secondaryDeadlineDate,
    remainingBusinessDays,
    secondaryRemainingBusinessDays,
    isExpired,
    urgency,
    urgencyLabel,
    skippedNonWorkingCount,
    skippedHolidaysSample: allSkippedHolidays,
    whatsappMessage,
    whatsappUrl: buildWhatsAppUrl(whatsappMessage, whatsappNumber),
  };
}

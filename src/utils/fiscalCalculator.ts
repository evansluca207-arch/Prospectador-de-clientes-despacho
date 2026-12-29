import { buildWhatsAppUrl } from '../config/firmConfig';

export type TaxRegimeId = 'resico_pf' | 'pfae' | 'resico_pm' | 'pm_general';
export type IvaRateOption = '16' | '8' | '0';
export type IepsPresetId = '8' | '26.5' | '30' | '53' | 'custom';
export type ClientType = 'pf_publico' | 'pm_empresa';
export type OperationType =
  | 'servicios_arrendamiento'
  | 'enajenacion_comercio'
  | 'autotransporte';
export type AmountInputMode = 'subtotal' | 'net_bank';

export interface TaxRegimeConfig {
  id: TaxRegimeId;
  name: string;
  shortName: string;
  isPersonaFisica: boolean;
  allowsIsrDeductions: boolean;
  incomeLabel: string;
  expensesLabel: string;
  legalBasis: string;
  briefExplanation: string;
  limitsAndRisks: string;
}

export const TAX_REGIMES: TaxRegimeConfig[] = [
  {
    id: 'resico_pf',
    name: 'RESICO Persona Física',
    shortName: 'RESICO PF',
    isPersonaFisica: true,
    allowsIsrDeductions: false,
    incomeLabel: 'Ingresos mensuales efectivamente cobrados (MXN)',
    expensesLabel: 'Gastos deducibles (No aplican para ISR en RESICO PF)',
    legalBasis: 'Art. 113-E al 113-J de la LISR y Art. 1-A de la LIVA',
    briefExplanation:
      'Aplica una tasa directa y reducida (1.0% a 2.5%) sobre los ingresos efectivamente cobrados en el mes, sin restar deducciones para el cálculo de ISR.',
    limitsAndRisks:
      'Límite anual de $3,500,000 MXN. Riesgo principal: expulsión automática del régimen (con recálculo retroactivo en Régimen General) si omites declaraciones, no tienes e.firma/Buzón Tributario activo o eres socio/accionista de una Persona Moral.',
  },
  {
    id: 'pfae',
    name: 'Persona Física con Actividad Empresarial y Profesional',
    shortName: 'PFAE',
    isPersonaFisica: true,
    allowsIsrDeductions: true,
    incomeLabel: 'Ingresos mensuales cobrados (MXN)',
    expensesLabel: 'Gastos deducibles mensuales con CFDI (MXN)',
    legalBasis: 'Título IV, Cap. II, Sec. I (Art. 100 al 110 y Art. 152) LISR y Art. 1-A LIVA',
    briefExplanation:
      'Calcula el ISR mensual sobre la utilidad fiscal (ingresos menos deducciones autorizadas estrictamente indispensables) aplicando la tarifa progresiva vigente del 1.92% hasta el 35%.',
    limitsAndRisks:
      'Sin tope de ingresos. Riesgo principal: rechazo de deducciones por falta de materialidad, pagos en efectivo mayores a $2,000 MXN o CFDI emitidos por proveedores en la Lista 69-B (EFOS).',
  },
  {
    id: 'resico_pm',
    name: 'RESICO Persona Moral',
    shortName: 'RESICO PM',
    isPersonaFisica: false,
    allowsIsrDeductions: true,
    incomeLabel: 'Ingresos mensuales efectivamente cobrados (MXN)',
    expensesLabel: 'Deducciones mensuales efectivamente pagadas (MXN)',
    legalBasis: 'Título VII, Cap. XII (Art. 206 al 215) LISR',
    briefExplanation:
      'Tributa a una tasa fija del 30% sobre base de flujo de efectivo: ingresos efectivamente cobrados menos deducciones efectivamente pagadas en el periodo.',
    limitsAndRisks:
      'Exclusivo para personas morales constituidas únicamente por personas físicas con ingresos anuales menores a $35,000,000 MXN. Riesgo principal: salida obligatoria al Régimen General al rebasar el tope o incorporar socios personas morales.',
  },
  {
    id: 'pm_general',
    name: 'Persona Moral Régimen General',
    shortName: 'PM Régimen General',
    isPersonaFisica: false,
    allowsIsrDeductions: true,
    incomeLabel: 'Ingresos mensuales facturados / acumulables (MXN)',
    expensesLabel: 'Deducciones autorizadas mensuales (MXN)',
    legalBasis: 'Título II (Art. 9 y Art. 14) LISR',
    briefExplanation:
      'Aplica la tasa corporativa fija del 30% sobre la utilidad fiscal (ingresos acumulables facturados menos deducciones autorizadas). En pagos provisionales mensuales se emplea coeficiente de utilidad; aquí se estima sobre utilidad real del mes.',
    limitsAndRisks:
      'Obligaciones estrictas de contabilidad electrónica, CUFIN y materialidad de operaciones. Riesgo principal: discrepancias entre CFDI emitidos, declaraciones provisionales y estados de cuenta bancarios.',
  },
];

export interface OperationTypeConfig {
  id: OperationType;
  label: string;
  shortLabel: string;
  description: string;
}

export const OPERATION_TYPES: OperationTypeConfig[] = [
  {
    id: 'servicios_arrendamiento',
    label: 'Servicios Profesionales / Honorarios o Arrendamiento',
    shortLabel: 'Servicios / Arrendamiento',
    description:
      'Aplica retención de 2/3 partes del IVA trasladado (Art. 1-A LIVA) y retención de ISR según régimen (1.25% RESICO PF o 10% PFAE).',
  },
  {
    id: 'enajenacion_comercio',
    label: 'Enajenación de Bienes / Comercio',
    shortLabel: 'Enajenación / Comercio',
    description:
      'Sin retención de IVA. En RESICO PF sigue aplicando 1.25% de retención de ISR (Art. 113-J LISR); en PFAE no aplica retención de ISR.',
  },
  {
    id: 'autotransporte',
    label: 'Autotransporte Terrestre de Bienes',
    shortLabel: 'Autotransporte (4% IVA)',
    description:
      'Aplica retención del 4% de IVA sobre el subtotal (Art. 1-A, Fracc. II, inc. c LIVA) y 1.25% de ISR si tributas en RESICO PF.',
  },
];

export interface IvaOptionConfig {
  id: IvaRateOption;
  rate: number;
  label: string;
  shortLabel: string;
  note?: string;
}

export const IVA_OPTIONS: IvaOptionConfig[] = [
  {
    id: '16',
    rate: 0.16,
    label: '16% Tasa General',
    shortLabel: '16% General',
  },
  {
    id: '8',
    rate: 0.08,
    label: '8% Región Fronteriza Sur',
    shortLabel: '8% Frontera Sur',
    note: 'Estímulo fiscal aplicable previo aviso al SAT en municipios fronterizos del sur: Othón P. Blanco (Chetumal) en Quintana Roo; Balancán y Tenosique en Tabasco (además de municipios limítrofes de Campeche y Chiapas). No aplica en Cancún ni Villahermosa.',
  },
  {
    id: '0',
    rate: 0,
    label: '0% / Exento',
    shortLabel: '0% / Exento',
    note: 'Aplicable únicamente a actos o actividades gravados a tasa 0% (Art. 2-A LIVA) o exentos expresamente previstos en la Ley del IVA (ej. servicios médicos, exportación de servicios).',
  },
];

export interface IepsPresetConfig {
  id: IepsPresetId;
  rate: number | null;
  label: string;
  detail: string;
}

export const IEPS_PRESETS: IepsPresetConfig[] = [
  {
    id: '8',
    rate: 8,
    label: '8% — Alimentos no básicos (alta densidad calórica)',
    detail:
      'Botanas, confitería, chocolates y productos con ≥ 275 kcal por cada 100g (Art. 2, Fracc. I, inc. J LIEPS).',
  },
  {
    id: '26.5',
    rate: 26.5,
    label: '26.5% — Bebidas alcohólicas y cerveza (hasta 14° G.L.)',
    detail:
      'Cerveza y bebidas con contenido alcohólico hasta 14° G.L. (Art. 2, Fracc. I, inc. A LIEPS).',
  },
  {
    id: '30',
    rate: 30,
    label: '30% — Bebidas alcohólicas (14° a 20° G.L.)',
    detail: 'Bebidas con graduación alcohólica superior a 14° y hasta 20° G.L.',
  },
  {
    id: '53',
    rate: 53,
    label: '53% — Bebidas alcohólicas (más de 20° G.L.)',
    detail: 'Destilados y bebidas con graduación alcohólica superior a 20° G.L.',
  },
  {
    id: 'custom',
    rate: null,
    label: 'Tasa personalizada (%)',
    detail: 'Introduce manualmente la tasa de IEPS aplicable a tu producto o servicio.',
  },
];

interface ResicoBracket {
  maxIncome: number;
  ratePercent: number;
}

/**
 * Tabla mensual Art. 113-E LISR (RESICO Persona Física).
 */
export const RESICO_PF_BRACKETS: ResicoBracket[] = [
  { maxIncome: 25000, ratePercent: 1.0 },
  { maxIncome: 50000, ratePercent: 1.1 },
  { maxIncome: 83333.33, ratePercent: 1.5 },
  { maxIncome: 208333.33, ratePercent: 2.0 },
  { maxIncome: 3500000, ratePercent: 2.5 },
];

interface PfaeTariffRow {
  lowerLimit: number;
  upperLimit: number;
  fixedQuota: number;
  ratePercent: number;
}

/**
 * Tarifa mensual vigente 2026 de ISR para Personas Físicas con Actividad Empresarial y Profesional
 * (Anexo 8 RMF 2026 / Art. 106 y Art. 152 LISR).
 */
export const PFAE_MONTHLY_TARIFF: PfaeTariffRow[] = [
  { lowerLimit: 0.01, upperLimit: 844.59, fixedQuota: 0, ratePercent: 1.92 },
  { lowerLimit: 844.6, upperLimit: 7168.51, fixedQuota: 16.22, ratePercent: 6.4 },
  { lowerLimit: 7168.52, upperLimit: 12598.02, fixedQuota: 420.95, ratePercent: 10.88 },
  { lowerLimit: 12598.03, upperLimit: 14644.64, fixedQuota: 1011.68, ratePercent: 16.0 },
  { lowerLimit: 14644.65, upperLimit: 17533.64, fixedQuota: 1339.14, ratePercent: 17.92 },
  { lowerLimit: 17533.65, upperLimit: 35362.83, fixedQuota: 1856.84, ratePercent: 21.36 },
  { lowerLimit: 35362.84, upperLimit: 55736.68, fixedQuota: 5665.16, ratePercent: 23.52 },
  { lowerLimit: 55736.69, upperLimit: 106410.5, fixedQuota: 10457.09, ratePercent: 30.0 },
  { lowerLimit: 106410.51, upperLimit: 141880.66, fixedQuota: 25659.23, ratePercent: 32.0 },
  { lowerLimit: 141880.67, upperLimit: 425641.99, fixedQuota: 37009.69, ratePercent: 34.0 },
  { lowerLimit: 425642.0, upperLimit: Infinity, fixedQuota: 133488.54, ratePercent: 35.0 },
];

export const SAT_SURCHARGE_MONTHLY_RATE_PERCENT = 2.07; // Art. 11 LIF 2026 / Art. 21 CFF (mora)
export const SAT_SURCHARGE_MAX_MONTHS = 60; // Art. 21 CFF (5 años)
export const SAT_FINE_MIN_PERCENT = 55;
export const SAT_FINE_MAX_PERCENT = 75;

export interface TaxCalculationInput {
  regimeId: TaxRegimeId;
  monthlyIncome: number;
  monthlyExpenses: number;
  ivaOption: IvaRateOption;
  applyIeps: boolean;
  iepsRatePercent: number;
  clientType?: ClientType;
  operationType?: OperationType;
  amountInputMode?: AmountInputMode;
}

export interface CfdiWithholdingBreakdown {
  /** True cuando aplican retenciones (Persona Física facturando a Persona Moral) */
  active: boolean;
  /** True cuando debe mostrarse la tarjeta CFDI (retenciones activas o modo cálculo inverso) */
  showCard: boolean;
  /** True cuando el usuario ingresó Total Neto a Recibir en Banco y se despejó el Subtotal */
  isReverseCalculated: boolean;
  netFactor: number;
  operationType: OperationType;
  subtotal: number;
  ivaTrasladado: number;
  iepsAmount: number;
  isrRetentionRatePercent: number;
  isrRetentionLabel: string;
  isrRetainedAmount: number;
  ivaRetentionRatePercent: number;
  ivaRetentionLabel: string;
  ivaRetainedAmount: number;
  netBankTotal: number;
  legalBasisNote: string;
}

export type SatBalanceStatus = 'a_cargo' | 'saldo_a_favor' | 'cero';

export interface TaxCalculationResult {
  regime: TaxRegimeConfig;
  clientType: ClientType;
  operationType: OperationType;
  amountInputMode: AmountInputMode;
  enteredAmount: number;
  /** Subtotal base facturado (si es modo inverso, es el Subtotal despejado del Total Neto) */
  monthlyIncome: number;
  appliedExpenses: number;
  taxableBase: number;
  /** ISR causado antes de restar retenciones */
  isrAmount: number;
  /** ISR retenido por Persona Moral en CFDI */
  isrRetained: number;
  /** ISR neto a pagar al SAT después de retenciones */
  isrPayable: number;
  /** Saldo a favor de ISR cuando las retenciones superan el ISR causado */
  isrCreditBalance: number;
  marginalOrNominalRatePercent: number;
  effectiveIsrRatePercent: number;
  ivaRatePercent: number;
  ivaTrasladado: number;
  ivaAcreditable: number;
  /** IVA retenido por Persona Moral en CFDI */
  ivaRetained: number;
  /** IVA neto a pagar al SAT después de IVA acreditable y retenciones */
  ivaPayable: number;
  /** Saldo a favor de IVA */
  ivaCreditBalance: number;
  iepsEnabled: boolean;
  iepsRatePercent: number;
  iepsAmount: number;
  /** Total neto estimado a pagar al SAT (ISR neto + IVA neto + IEPS) */
  totalEstimatedTax: number;
  /** Total de saldos a favor (ISR + IVA) generados por deducciones o retenciones */
  totalCreditBalance: number;
  satBalanceStatus: SatBalanceStatus;
  effectiveTotalRatePercent: number;
  cfdi: CfdiWithholdingBreakdown;
  resicoCapWarning: string | null;
  whatsappMessage: string;
  whatsappUrl: string;
}

export interface SatContingencyInput {
  omittedTax: number;
  monthsLate: number;
}

export interface SatContingencyResult {
  omittedTax: number;
  monthsLate: number;
  effectiveMonthsForSurcharges: number;
  cappedAtFiveYears: boolean;
  monthlySurchargeRatePercent: number;
  accumulatedSurchargeRatePercent: number;
  surchargesAmount: number;
  fineMinAmount: number;
  fineMaxAmount: number;
  totalMinContingency: number;
  totalMaxContingency: number;
  whatsappMessage: string;
  whatsappUrl: string;
}

export interface MercantileInterestInput {
  principal: number;
  monthlyRatePercent: number;
  monthsLate: number;
}

export type UsuryRiskLevel = 'moderado' | 'atencion' | 'usura_probable';

export interface MercantileInterestResult {
  principal: number;
  monthlyRatePercent: number;
  annualizedRatePercent: number;
  monthsLate: number;
  accruedInterest: number;
  totalPayable: number;
  interestToPrincipalRatioPercent: number;
  usuryRiskLevel: UsuryRiskLevel;
  usuryRiskLabel: string;
  usuryNote: string;
  whatsappMessage: string;
  whatsappUrl: string;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMXN(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatPlainAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatPercent(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function parsePositiveNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function getTaxRegimeById(id: TaxRegimeId): TaxRegimeConfig {
  return TAX_REGIMES.find((r) => r.id === id) ?? TAX_REGIMES[0];
}

export function getIvaOptionById(id: IvaRateOption): IvaOptionConfig {
  return IVA_OPTIONS.find((o) => o.id === id) ?? IVA_OPTIONS[0];
}

export function calculateResicoPfIsr(monthlyIncome: number): {
  isr: number;
  ratePercent: number;
  capWarning: string | null;
} {
  if (monthlyIncome <= 0) {
    return { isr: 0, ratePercent: 1.0, capWarning: null };
  }

  let matchedRate = 2.5;
  for (const bracket of RESICO_PF_BRACKETS) {
    if (monthlyIncome <= bracket.maxIncome) {
      matchedRate = bracket.ratePercent;
      break;
    }
  }

  let capWarning: string | null = null;
  if (monthlyIncome > 3500000) {
    capWarning =
      'El ingreso mensual supera el tope anual de $3,500,000 MXN para RESICO Persona Física. Estarías obligado a migrar al Régimen de Actividad Empresarial (PFAE).';
  } else if (monthlyIncome * 12 > 3500000) {
    capWarning =
      'Atención: si mantienes este nivel de ingresos todo el año, superarías el límite anual de $3,500,000 MXN de RESICO Persona Física (promedio máximo ~$291,666.67/mes).';
  }

  return {
    isr: round2(monthlyIncome * (matchedRate / 100)),
    ratePercent: matchedRate,
    capWarning,
  };
}

export function calculatePfaeMonthlyIsr(taxableUtility: number): {
  isr: number;
  marginalRatePercent: number;
} {
  if (taxableUtility <= 0) {
    return { isr: 0, marginalRatePercent: 0 };
  }

  const row =
    PFAE_MONTHLY_TARIFF.find(
      (bracket) => taxableUtility >= bracket.lowerLimit && taxableUtility <= bracket.upperLimit
    ) ?? PFAE_MONTHLY_TARIFF[PFAE_MONTHLY_TARIFF.length - 1];

  const excess = Math.max(0, taxableUtility - row.lowerLimit);
  const isr = round2(row.fixedQuota + excess * (row.ratePercent / 100));

  return {
    isr,
    marginalRatePercent: row.ratePercent,
  };
}

/**
 * Calcula las tasas efectivas de retención (en decimal) y etiquetas aplicables a un CFDI.
 */
function resolveWithholdingRates(params: {
  regime: TaxRegimeConfig;
  clientType: ClientType;
  operationType: OperationType;
  ivaOption: IvaRateOption;
  ivaRateDecimal: number;
}): {
  active: boolean;
  isrRetentionDecimal: number;
  isrRetentionRatePercent: number;
  isrRetentionLabel: string;
  ivaRetentionDecimal: number;
  ivaRetentionRatePercent: number;
  ivaRetentionLabel: string;
} {
  const { regime, clientType, operationType, ivaOption, ivaRateDecimal } = params;
  const active = regime.isPersonaFisica && clientType === 'pm_empresa';

  if (!active) {
    return {
      active: false,
      isrRetentionDecimal: 0,
      isrRetentionRatePercent: 0,
      isrRetentionLabel: '0%',
      ivaRetentionDecimal: 0,
      ivaRetentionRatePercent: 0,
      ivaRetentionLabel: '0%',
    };
  }

  let isrRetentionRatePercent = 0;
  let isrRetentionLabel = '0%';
  if (regime.id === 'resico_pf') {
    isrRetentionRatePercent = 1.25;
    isrRetentionLabel = '1.25%';
  } else if (regime.id === 'pfae' && operationType === 'servicios_arrendamiento') {
    isrRetentionRatePercent = 10;
    isrRetentionLabel = '10%';
  }

  let ivaRetentionDecimal = 0;
  let ivaRetentionRatePercent = 0;
  let ivaRetentionLabel = '0%';

  if (ivaOption !== '0' && ivaRateDecimal > 0) {
    if (operationType === 'servicios_arrendamiento') {
      ivaRetentionDecimal = (ivaRateDecimal * 2) / 3;
      if (ivaOption === '16') {
        ivaRetentionRatePercent = 10.6667;
        ivaRetentionLabel = '10.6667% (2/3 IVA)';
      } else if (ivaOption === '8') {
        ivaRetentionRatePercent = 5.3333;
        ivaRetentionLabel = '5.3333% (2/3 IVA)';
      }
    } else if (operationType === 'autotransporte') {
      ivaRetentionDecimal = 0.04;
      ivaRetentionRatePercent = 4;
      ivaRetentionLabel = '4%';
    }
  }

  return {
    active: true,
    isrRetentionDecimal: isrRetentionRatePercent / 100,
    isrRetentionRatePercent,
    isrRetentionLabel,
    ivaRetentionDecimal,
    ivaRetentionRatePercent,
    ivaRetentionLabel,
  };
}

/**
 * Dado un Total Neto a Recibir en Banco, despeja el Subtotal (S = N / Factor)
 * y ajusta hasta ±$0.02 si es necesario para que la suma de renglones redondeados
 * a 2 decimales cuadre exactamente con el Total Neto ingresado.
 */
export function resolveReverseSubtotal(params: {
  desiredNetBank: number;
  ivaRateDecimal: number;
  iepsRateDecimal: number;
  isrRetentionDecimal: number;
  ivaRetentionDecimal: number;
  isTwoThirdsIvaRetention: boolean;
}): { subtotal: number; netFactor: number } {
  const {
    desiredNetBank,
    ivaRateDecimal,
    iepsRateDecimal,
    isrRetentionDecimal,
    ivaRetentionDecimal,
    isTwoThirdsIvaRetention,
  } = params;

  const netFactor =
    1 + ivaRateDecimal + iepsRateDecimal - isrRetentionDecimal - ivaRetentionDecimal;

  if (desiredNetBank <= 0 || netFactor <= 0) {
    return { subtotal: 0, netFactor };
  }

  const target = round2(desiredNetBank);
  const baseSubtotal = round2(target / netFactor);

  const computeNetFromSubtotal = (candidate: number): number => {
    const iva = round2(candidate * ivaRateDecimal);
    const ieps = round2(candidate * iepsRateDecimal);
    const retIsr = round2(candidate * isrRetentionDecimal);
    const retIva = isTwoThirdsIvaRetention
      ? round2((iva * 2) / 3)
      : round2(candidate * ivaRetentionDecimal);
    return round2(candidate + iva + ieps - retIsr - retIva);
  };

  let bestSubtotal = baseSubtotal;
  let bestDiff = Math.abs(computeNetFromSubtotal(baseSubtotal) - target);

  for (const delta of [0.01, -0.01, 0.02, -0.02]) {
    const candidate = round2(Math.max(0, baseSubtotal + delta));
    const diff = Math.abs(computeNetFromSubtotal(candidate) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSubtotal = candidate;
      if (diff === 0) break;
    }
  }

  return { subtotal: bestSubtotal, netFactor };
}

/**
 * Calcula las retenciones de ISR e IVA aplicables cuando una Persona Física
 * (RESICO PF o Actividad Empresarial y Profesional) factura a una Persona Moral.
 */
export function calculateCfdiWithholdings(params: {
  regime: TaxRegimeConfig;
  clientType: ClientType;
  operationType: OperationType;
  subtotal: number;
  ivaOption: IvaRateOption;
  ivaRateDecimal: number;
  ivaTrasladado: number;
  iepsAmount: number;
  iepsRateDecimal: number;
  isReverseCalculated: boolean;
}): CfdiWithholdingBreakdown {
  const {
    regime,
    clientType,
    operationType,
    subtotal,
    ivaOption,
    ivaRateDecimal,
    ivaTrasladado,
    iepsAmount,
    iepsRateDecimal,
    isReverseCalculated,
  } = params;

  const rates = resolveWithholdingRates({
    regime,
    clientType,
    operationType,
    ivaOption,
    ivaRateDecimal,
  });

  const netFactor =
    1 + ivaRateDecimal + iepsRateDecimal - rates.isrRetentionDecimal - rates.ivaRetentionDecimal;

  if (!rates.active || subtotal <= 0) {
    return {
      active: rates.active,
      showCard: rates.active || isReverseCalculated,
      isReverseCalculated,
      netFactor,
      operationType,
      subtotal,
      ivaTrasladado,
      iepsAmount,
      isrRetentionRatePercent: 0,
      isrRetentionLabel: '0%',
      isrRetainedAmount: 0,
      ivaRetentionRatePercent: 0,
      ivaRetentionLabel: '0%',
      ivaRetainedAmount: 0,
      netBankTotal: round2(subtotal + ivaTrasladado + iepsAmount),
      legalBasisNote: '',
    };
  }

  const isrRetainedAmount = round2(subtotal * rates.isrRetentionDecimal);
  const ivaRetainedAmount =
    ivaOption !== '0' && ivaTrasladado > 0
      ? operationType === 'servicios_arrendamiento'
        ? round2((ivaTrasladado * 2) / 3)
        : round2(subtotal * rates.ivaRetentionDecimal)
      : 0;

  const netBankTotal = round2(
    subtotal + ivaTrasladado + iepsAmount - isrRetainedAmount - ivaRetainedAmount
  );

  const isrArticle =
    regime.id === 'resico_pf'
      ? 'Art. 113-J LISR (1.25%)'
      : 'Art. 106 LISR (10% en servicios/arrendamiento)';
  const legalBasisNote = `Retenciones en CFDI a Persona Moral conforme al ${isrArticle} y Art. 1-A de la LIVA. Advertencia: emitir CFDI con retenciones omitidas o mal calculadas provoca rechazos de pago en cuentas por pagar de la empresa cliente y diferencias o requerimientos ante el SAT.`;

  return {
    active: true,
    showCard: true,
    isReverseCalculated,
    netFactor,
    operationType,
    subtotal,
    ivaTrasladado,
    iepsAmount,
    isrRetentionRatePercent: rates.isrRetentionRatePercent,
    isrRetentionLabel: rates.isrRetentionLabel,
    isrRetainedAmount,
    ivaRetentionRatePercent: rates.ivaRetentionRatePercent,
    ivaRetentionLabel: rates.ivaRetentionLabel,
    ivaRetainedAmount,
    netBankTotal,
    legalBasisNote,
  };
}

export function calculateTaxEstimation(input: TaxCalculationInput): TaxCalculationResult {
  const regime = getTaxRegimeById(input.regimeId);
  const ivaConfig = getIvaOptionById(input.ivaOption);
  const clientType: ClientType = regime.isPersonaFisica
    ? input.clientType ?? 'pf_publico'
    : 'pf_publico';
  const operationType: OperationType = input.operationType ?? 'servicios_arrendamiento';
  const amountInputMode: AmountInputMode = input.amountInputMode ?? 'subtotal';

  const enteredAmount = Math.max(
    0,
    Number.isFinite(input.monthlyIncome) ? input.monthlyIncome : 0
  );
  const rawExpenses = Math.max(
    0,
    Number.isFinite(input.monthlyExpenses) ? input.monthlyExpenses : 0
  );
  const appliedExpenses = regime.allowsIsrDeductions ? rawExpenses : 0;

  const safeIepsRate =
    input.applyIeps && Number.isFinite(input.iepsRatePercent) && input.iepsRatePercent > 0
      ? Math.min(input.iepsRatePercent, 500)
      : 0;
  const iepsRateDecimal = input.applyIeps ? safeIepsRate / 100 : 0;

  const rates = resolveWithholdingRates({
    regime,
    clientType,
    operationType,
    ivaOption: input.ivaOption,
    ivaRateDecimal: ivaConfig.rate,
  });

  const isReverseCalculated = amountInputMode === 'net_bank';
  const monthlyIncome = isReverseCalculated
    ? resolveReverseSubtotal({
        desiredNetBank: enteredAmount,
        ivaRateDecimal: ivaConfig.rate,
        iepsRateDecimal,
        isrRetentionDecimal: rates.isrRetentionDecimal,
        ivaRetentionDecimal: rates.ivaRetentionDecimal,
        isTwoThirdsIvaRetention:
          rates.active &&
          input.ivaOption !== '0' &&
          operationType === 'servicios_arrendamiento',
      }).subtotal
    : enteredAmount;

  let taxableBase = 0;
  let isrAmount = 0;
  let marginalOrNominalRatePercent = 0;
  let resicoCapWarning: string | null = null;

  if (regime.id === 'resico_pf') {
    taxableBase = monthlyIncome;
    const resico = calculateResicoPfIsr(monthlyIncome);
    isrAmount = resico.isr;
    marginalOrNominalRatePercent = resico.ratePercent;
    resicoCapWarning = resico.capWarning;
  } else if (regime.id === 'pfae') {
    taxableBase = round2(Math.max(0, monthlyIncome - appliedExpenses));
    const pfae = calculatePfaeMonthlyIsr(taxableBase);
    isrAmount = pfae.isr;
    marginalOrNominalRatePercent = pfae.marginalRatePercent;
  } else {
    // RESICO Persona Moral (flujo de efectivo) y Persona Moral Régimen General (utilidad fiscal): 30%
    taxableBase = round2(Math.max(0, monthlyIncome - appliedExpenses));
    marginalOrNominalRatePercent = 30;
    isrAmount = round2(taxableBase * 0.3);
  }

  const ivaTrasladado = round2(monthlyIncome * ivaConfig.rate);
  const ivaAcreditable = regime.allowsIsrDeductions ? round2(appliedExpenses * ivaConfig.rate) : 0;
  const iepsAmount = input.applyIeps ? round2(monthlyIncome * iepsRateDecimal) : 0;

  const cfdi = calculateCfdiWithholdings({
    regime,
    clientType,
    operationType,
    subtotal: monthlyIncome,
    ivaOption: input.ivaOption,
    ivaRateDecimal: ivaConfig.rate,
    ivaTrasladado,
    iepsAmount,
    iepsRateDecimal,
    isReverseCalculated,
  });

  const isrRetained = cfdi.isrRetainedAmount;
  const ivaRetained = cfdi.ivaRetainedAmount;

  const isrNetDiff = round2(isrAmount - isrRetained);
  const isrPayable = Math.max(0, isrNetDiff);
  const isrCreditBalance = Math.max(0, round2(-isrNetDiff));

  const ivaNetDiff = round2(ivaTrasladado - ivaAcreditable - ivaRetained);
  const ivaPayable = Math.max(0, ivaNetDiff);
  const ivaCreditBalance = Math.max(0, round2(-ivaNetDiff));

  const totalEstimatedTax = round2(isrPayable + ivaPayable + iepsAmount);
  const totalCreditBalance = round2(isrCreditBalance + ivaCreditBalance);

  let satBalanceStatus: SatBalanceStatus = 'a_cargo';
  if (totalEstimatedTax === 0 && totalCreditBalance > 0) {
    satBalanceStatus = 'saldo_a_favor';
  } else if (totalEstimatedTax === 0) {
    satBalanceStatus = 'cero';
  }

  const effectiveIsrRatePercent =
    monthlyIncome > 0 ? round2((isrAmount / monthlyIncome) * 100) : 0;
  const effectiveTotalRatePercent =
    monthlyIncome > 0 ? round2((totalEstimatedTax / monthlyIncome) * 100) : 0;

  const whatsappMessage = `Hola, usé su calculadora fiscal para ${regime.name} con ingresos de $${formatPlainAmount(
    monthlyIncome
  )}. Quiero revisar una estrategia de planeación fiscal.`;

  return {
    regime,
    clientType,
    operationType,
    amountInputMode,
    enteredAmount,
    monthlyIncome,
    appliedExpenses,
    taxableBase,
    isrAmount,
    isrRetained,
    isrPayable,
    isrCreditBalance,
    marginalOrNominalRatePercent,
    effectiveIsrRatePercent,
    ivaRatePercent: round2(ivaConfig.rate * 100),
    ivaTrasladado,
    ivaAcreditable,
    ivaRetained,
    ivaPayable,
    ivaCreditBalance,
    iepsEnabled: input.applyIeps,
    iepsRatePercent: safeIepsRate,
    iepsAmount,
    totalEstimatedTax,
    totalCreditBalance,
    satBalanceStatus,
    effectiveTotalRatePercent,
    cfdi,
    resicoCapWarning,
    whatsappMessage,
    whatsappUrl: buildWhatsAppUrl(whatsappMessage),
  };
}

export function calculateSatContingency(input: SatContingencyInput): SatContingencyResult {
  const omittedTax = Math.max(0, Number.isFinite(input.omittedTax) ? input.omittedTax : 0);
  const monthsLate = Math.max(
    0,
    Math.floor(Number.isFinite(input.monthsLate) ? input.monthsLate : 0)
  );
  const cappedAtFiveYears = monthsLate > SAT_SURCHARGE_MAX_MONTHS;
  const effectiveMonthsForSurcharges = Math.min(monthsLate, SAT_SURCHARGE_MAX_MONTHS);

  const accumulatedSurchargeRatePercent = round2(
    effectiveMonthsForSurcharges * SAT_SURCHARGE_MONTHLY_RATE_PERCENT
  );
  const surchargesAmount = round2(omittedTax * (accumulatedSurchargeRatePercent / 100));
  const fineMinAmount = round2(omittedTax * (SAT_FINE_MIN_PERCENT / 100));
  const fineMaxAmount = round2(omittedTax * (SAT_FINE_MAX_PERCENT / 100));

  const totalMinContingency = round2(omittedTax + surchargesAmount + fineMinAmount);
  const totalMaxContingency = round2(omittedTax + surchargesAmount + fineMaxAmount);

  const whatsappMessage = `Hola, estimé una contingencia fiscal de $${formatPlainAmount(
    omittedTax
  )} con ${monthsLate} ${
    monthsLate === 1 ? 'mes' : 'meses'
  } de atraso. Necesito asesoría para reducir multas o defenderme.`;

  return {
    omittedTax,
    monthsLate,
    effectiveMonthsForSurcharges,
    cappedAtFiveYears,
    monthlySurchargeRatePercent: SAT_SURCHARGE_MONTHLY_RATE_PERCENT,
    accumulatedSurchargeRatePercent,
    surchargesAmount,
    fineMinAmount,
    fineMaxAmount,
    totalMinContingency,
    totalMaxContingency,
    whatsappMessage,
    whatsappUrl: buildWhatsAppUrl(whatsappMessage),
  };
}

export function calculateMercantileInterest(
  input: MercantileInterestInput
): MercantileInterestResult {
  const principal = Math.max(0, Number.isFinite(input.principal) ? input.principal : 0);
  const monthlyRatePercent = Math.max(
    0,
    Number.isFinite(input.monthlyRatePercent) ? input.monthlyRatePercent : 0
  );
  const monthsLate = Math.max(0, Number.isFinite(input.monthsLate) ? input.monthsLate : 0);

  const annualizedRatePercent = round2(monthlyRatePercent * 12);
  const accruedInterest = round2(principal * (monthlyRatePercent / 100) * monthsLate);
  const totalPayable = round2(principal + accruedInterest);
  const interestToPrincipalRatioPercent =
    principal > 0 ? round2((accruedInterest / principal) * 100) : 0;

  let usuryRiskLevel: UsuryRiskLevel = 'moderado';
  let usuryRiskLabel = 'Dentro de parámetros comerciales habituales';
  let usuryNote =
    'Conforme a criterios de la SCJN y el Art. 21.3 de la Convención Americana sobre Derechos Humanos, la tasa pactada aparenta ubicarse dentro de márgenes referenciales ordinarios, aunque el juez evalúa el caso concreto frente al CAT/TIIE vigente.';

  if (annualizedRatePercent > 60) {
    usuryRiskLevel = 'usura_probable';
    usuryRiskLabel = 'Alto riesgo de reducción judicial por usura';
    usuryNote =
      'Una tasa anualizada superior al 60% suele ser calificada como notoriamente excesiva (usura) por tribunales mercantiles mexicanos (Jurisprudencia 1a./J. 46/2014 de la SCJN), facultando al juez a reducirla de oficio incluso sin que el deudor lo solicite.';
  } else if (annualizedRatePercent > 36) {
    usuryRiskLevel = 'atencion';
    usuryRiskLabel = 'Zona de escrutinio judicial por posible usura';
    usuryNote =
      'Con tasas anualizadas entre 36% y 60%, los juzgados mercantiles en México contrastan la tasa contra el Costo Anual Total (CAT) más alto de Banxico para créditos similares y pueden moderar los intereses si advierten desproporción.';
  }

  const whatsappMessage = `Hola, calculé un adeudo mercantil de $${formatPlainAmount(
    totalPayable
  )}. Necesito asesoría para cobro o defensa.`;

  return {
    principal,
    monthlyRatePercent,
    annualizedRatePercent,
    monthsLate,
    accruedInterest,
    totalPayable,
    interestToPrincipalRatioPercent,
    usuryRiskLevel,
    usuryRiskLabel,
    usuryNote,
    whatsappMessage,
    whatsappUrl: buildWhatsAppUrl(whatsappMessage),
  };
}

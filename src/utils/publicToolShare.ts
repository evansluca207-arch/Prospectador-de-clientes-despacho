import { buildWhatsAppUrl, FIRM_INFO, WHATSAPP_NUMBER } from '../config/firmConfig';

export const PUBLIC_APP_URL = 'https://lg-consultoria-juridica-fiscal.vercel.app';

export const SHARE_TOOL_TITLE = `${FIRM_INFO.brandName} — Herramientas Fiscales y Defensa Sanitaria`;

export const SHARE_TOOL_TEXT =
  `Te comparto esta herramienta gratuita y 100% anónima de ${FIRM_INFO.brandName} para calcular plazos fatales SAT/IMSS/COFEPRIS, retenciones y autodiagnóstico de Defensa Sanitaria sin subir datos de clientes:`;

export interface ShareToolPayload {
  title: string;
  text: string;
  url: string;
}

export function getShareToolPayload(): ShareToolPayload {
  return {
    title: SHARE_TOOL_TITLE,
    text: SHARE_TOOL_TEXT,
    url: PUBLIC_APP_URL,
  };
}

export function buildToolShareWhatsAppUrl(): string {
  const message = `${SHARE_TOOL_TEXT} ${PUBLIC_APP_URL}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export interface DeadlineStrategyContext {
  authorityName: string;
  actName: string;
  primaryDays: number;
  deadlineFormatted: string;
  remainingBusinessDays: number;
  isExpired: boolean;
}

export function buildDeadlineStrategyWhatsAppMessage(
  context: DeadlineStrategyContext
): string {
  const remainingText = context.isExpired
    ? 'Plazo vencido (0 días hábiles restantes)'
    : context.remainingBusinessDays === 1
      ? '1 día hábil restante (vence hoy)'
      : `${context.remainingBusinessDays} días hábiles restantes`;

  return (
    `Hola, calculé un plazo en la herramienta anónima de ${FIRM_INFO.brandName}. ` +
    `Resultado: Autoridad: ${context.authorityName} | ` +
    `Tipo de plazo: ${context.actName} (${context.primaryDays} días hábiles) | ` +
    `Fecha límite: ${context.deadlineFormatted} | ` +
    `Días restantes: ${remainingText}. ` +
    `Deseo consultar estrategia de defensa.`
  );
}

export function buildDeadlineStrategyWhatsAppUrl(
  context: DeadlineStrategyContext,
  phoneNumber: string = WHATSAPP_NUMBER
): string {
  return buildWhatsAppUrl(buildDeadlineStrategyWhatsAppMessage(context), phoneNumber);
}

export interface SanitaryRiskStrategyContext {
  establishmentName: string;
  riskLabel: string;
  compliancePercent: number;
  redFlagsCount: number;
  closureAlert: boolean;
}

export function buildSanitaryRiskWhatsAppMessage(
  context: SanitaryRiskStrategyContext
): string {
  const closureNote = context.closureAlert
    ? ' Con riesgo prioritario de suspensión/clausura.'
    : '';
  return (
    `Hola, realicé el autodiagnóstico anónimo de Defensa Sanitaria en ${FIRM_INFO.brandName}. ` +
    `Giro: ${context.establishmentName} | Resultado: ${context.riskLabel} (${context.compliancePercent}% de cumplimiento, ${context.redFlagsCount} puntos por atender).${closureNote} ` +
    `Deseo orientación preventiva o de blindaje ante COFEPRIS / Autoridad Sanitaria.`
  );
}

export function buildSanitaryRiskWhatsAppUrl(
  context: SanitaryRiskStrategyContext,
  phoneNumber: string = WHATSAPP_NUMBER
): string {
  return buildWhatsAppUrl(buildSanitaryRiskWhatsAppMessage(context), phoneNumber);
}

export interface SanitaryFinesStrategyContext {
  infractionsCount: number;
  totalMinUma: number;
  totalMaxUma: number;
  totalMinMxnFormatted: string;
  totalMaxMxnFormatted: string;
  isRecidivist: boolean;
}

export function buildSanitaryFinesWhatsAppMessage(
  context: SanitaryFinesStrategyContext
): string {
  const recNote = context.isRecidivist ? ' (escenario reincidente x2)' : '';
  return (
    `Hola, estimé una contingencia sanitaria en UMAs en ${FIRM_INFO.brandName}. ` +
    `Supuestos seleccionados: ${context.infractionsCount}${recNote} | ` +
    `Rango estimado: ${context.totalMinUma} a ${context.totalMaxUma} UMAs (${context.totalMinMxnFormatted} – ${context.totalMaxMxnFormatted}). ` +
    `Deseo revisar estrategia de prevención o defensa ante COFEPRIS.`
  );
}

export function buildSanitaryFinesWhatsAppUrl(
  context: SanitaryFinesStrategyContext,
  phoneNumber: string = WHATSAPP_NUMBER
): string {
  return buildWhatsAppUrl(buildSanitaryFinesWhatsAppMessage(context), phoneNumber);
}

export function buildSanitaryCrisisWhatsAppMessage(
  scenario: 'verificacion' | 'clausura'
): string {
  const label =
    scenario === 'verificacion'
      ? 'Verificación sanitaria en curso'
      : 'Suspensión o clausura sanitaria ya aplicada';
  return (
    `Hola, solicito apoyo urgente de Defensa Sanitaria con ${FIRM_INFO.brandName}. ` +
    `Escenario: ${label}. Deseo orientación inmediata sobre acta, plazos y estrategia legal.`
  );
}

export function buildSanitaryCrisisWhatsAppUrl(
  scenario: 'verificacion' | 'clausura',
  phoneNumber: string = WHATSAPP_NUMBER
): string {
  return buildWhatsAppUrl(buildSanitaryCrisisWhatsAppMessage(scenario), phoneNumber);
}

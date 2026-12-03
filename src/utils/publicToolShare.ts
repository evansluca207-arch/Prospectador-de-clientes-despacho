import { buildWhatsAppUrl, FIRM_INFO, WHATSAPP_NUMBER } from '../config/firmConfig';

export const PUBLIC_APP_URL = 'https://lg-consultoria-juridica-fiscal.vercel.app';

export const SHARE_TOOL_TITLE = `${FIRM_INFO.brandName} — Herramientas Fiscales y Legales Gratuitas`;

export const SHARE_TOOL_TEXT =
  `Te comparto esta herramienta gratuita y 100% anónima de ${FIRM_INFO.brandName} para calcular plazos fatales SAT/IMSS, retenciones y revisar proveedores 69-B sin subir datos de clientes:`;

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

export type HighRisk69BStatus = 'Presunto' | 'Definitivo';

export function build69BStrategyWhatsAppMessage(status: HighRisk69BStatus): string {
  return (
    `Hola, consulté el Verificador 69-B anónimo de ${FIRM_INFO.brandName} y el resultado arrojó estatus: ${status} (Art. 69-B CFF). ` +
    `Deseo consultar estrategia legal y de blindaje fiscal.`
  );
}

export function build69BStrategyWhatsAppUrl(
  status: HighRisk69BStatus,
  phoneNumber: string = WHATSAPP_NUMBER
): string {
  return buildWhatsAppUrl(build69BStrategyWhatsAppMessage(status), phoneNumber);
}

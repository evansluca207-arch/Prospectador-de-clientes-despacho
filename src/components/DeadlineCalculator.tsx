import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  AUTHORITIES,
  AuthorityId,
  calculateLegalDeadline,
  formatShortSpanishDate,
  formatSpanishDate,
  getActsForAuthority,
  getTodayISODate,
} from '../utils/legalCalendar';
import { runLegalSearchWithGemini } from '../services/geminiClient';
import { buildDeadlineStrategyWhatsAppUrl } from '../utils/publicToolShare';
import { ShareToolButton } from './ShareToolButton';

interface SearchGroundingResult {
  text: string;
  sources: Array<{ title: string; uri: string }>;
}

function getDateDaysAgo(daysAgo: number): string {
  const now = new Date();
  now.setDate(now.getDate() - daysAgo);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DeadlineCalculator: React.FC = () => {
  const [authorityId, setAuthorityId] = useState<AuthorityId>('sat');
  const [actId, setActId] = useState<string>('credito_fiscal');
  const [notificationDate, setNotificationDate] = useState<string>(() => getDateDaysAgo(7));
  const [dateError, setDateError] = useState<string>('');

  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState<string | null>(null);
  const [groundingResult, setGroundingResult] = useState<SearchGroundingResult | null>(null);

  const availableActs = useMemo(() => getActsForAuthority(authorityId), [authorityId]);

  const handleAuthorityChange = (nextAuth: AuthorityId) => {
    setAuthorityId(nextAuth);
    const acts = getActsForAuthority(nextAuth);
    if (!acts.some((a) => a.id === actId) && acts.length > 0) {
      setActId(acts[0].id);
    }
    setGroundingResult(null);
    setGroundingError(null);
  };

  const handleDateChange = (value: string) => {
    setNotificationDate(value);
    if (!value) {
      setDateError('Selecciona la fecha exacta en que se practicó la notificación.');
    } else {
      setDateError('');
    }
  };

  const calculation = useMemo(() => {
    if (!notificationDate || dateError) return null;
    try {
      return calculateLegalDeadline({
        authorityId,
        actId,
        notificationDate,
        todayDate: getTodayISODate(),
      });
    } catch {
      return null;
    }
  }, [authorityId, actId, notificationDate, dateError]);

  const handleVerifyLiveCriteria = async () => {
    if (!calculation) return;
    setGroundingLoading(true);
    setGroundingError(null);
    try {
      const data = await runLegalSearchWithGemini({
        query: `Días inhábiles oficiales vigentes 2026 RMF SAT TFJA y plazo legal para ${calculation.act.name} ante ${calculation.authority.name} (${calculation.act.legalBasis})`,
      });
      setGroundingResult({ text: data.text, sources: data.sources ?? [] });
    } catch (err) {
      setGroundingError(
        err instanceof Error
          ? err.message
          : 'Error al verificar criterios vigentes.'
      );
    } finally {
      setGroundingLoading(false);
    }
  };

  const urgencyStyles = calculation
    ? calculation.urgency === 'critico'
      ? {
          band: 'bg-red-50/75 dark:bg-red-950/30 border-red-200/80 dark:border-red-900/50',
          text: 'text-red-800 dark:text-red-300',
          counter: 'text-red-700 dark:text-red-400',
          icon: ShieldAlert,
          description: 'Menos de 5 días hábiles · Acción legal inmediata',
        }
      : calculation.urgency === 'urgente'
      ? {
          band: 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-900/50',
          text: 'text-amber-900 dark:text-amber-300',
          counter: 'text-amber-700 dark:text-amber-400',
          icon: AlertTriangle,
          description: 'De 6 a 12 días hábiles · Integrar expediente esta semana',
        }
      : {
          band: 'bg-emerald-50/75 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-900/50',
          text: 'text-emerald-900 dark:text-emerald-300',
          counter: 'text-emerald-700 dark:text-emerald-400',
          icon: CheckCircle2,
          description: 'Más de 12 días hábiles · Margen óptimo de defensa',
        }
    : null;

  return (
    <section aria-labelledby="calc-heading" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
        <div>
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#856526] dark:text-[#D8B978]">
            01 · Defensa Contenciosa · Diagnóstico Anónimo
          </p>
          <h2
            id="calc-heading"
            className="mt-2 font-serif text-[1.75rem] sm:text-[2.15rem] font-medium text-[#111827] dark:text-[#F3F0E8] tracking-[-0.02em] leading-[1.15]"
          >
            Calculadora de Plazos Fatales en México
          </h2>
        </div>
        <div className="flex flex-col sm:items-end gap-3 max-w-md">
          <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed sm:text-right">
            Cómputo real de días hábiles descontando sábados, domingos, inhábiles del Art. 12 CFF / LFT y periodos vacacionales.
          </p>
          <ShareToolButton toolId="plazos" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Formulario de parámetros */}
        <div className="lg:col-span-5 editorial-sheet p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <label
                htmlFor="authority-select"
                className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
              >
                1. Jurisdicción o Autoridad Emisora
              </label>
              <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                Selecciona la autoridad federal, estatal o juzgado que notificó el acto.
              </p>
              <select
                id="authority-select"
                value={authorityId}
                onChange={(e) => handleAuthorityChange(e.target.value as AuthorityId)}
                className="mt-2.5 w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 py-2.5 text-[14.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
              >
                {AUTHORITIES.map((auth) => (
                  <option key={auth.id} value={auth.id}>
                    {auth.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="act-select"
                className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
              >
                2. Acto de Molestia o Demanda Recibida
              </label>
              <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                Opciones filtradas automáticamente conforme a la jurisdicción elegida.
              </p>
              <select
                id="act-select"
                value={actId}
                onChange={(e) => {
                  setActId(e.target.value);
                  setGroundingResult(null);
                }}
                className="mt-2.5 w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 py-2.5 text-[14.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
              >
                {availableActs.map((act) => (
                  <option key={act.id} value={act.id}>
                    {act.name} ({act.primaryDays} días hábiles)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="notification-date"
                className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
              >
                3. Fecha de Notificación o Emplazamiento
              </label>
              <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                Fecha en que abriste el Buzón Tributario, recibiste constancia o fuiste emplazado.
              </p>
              <div className="mt-2.5">
                <input
                  id="notification-date"
                  type="date"
                  value={notificationDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 py-2.5 text-[14.5px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
                />
              </div>
              {dateError && (
                <p role="alert" className="mt-2 text-[13px] text-red-700 dark:text-red-400 font-medium">
                  {dateError}
                </p>
              )}

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF]">Atajos:</span>
                {[
                  { label: 'Hoy', days: 0 },
                  { label: 'Hace 5 días', days: 5 },
                  { label: 'Hace 15 días', days: 15 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleDateChange(getDateDaysAgo(preset.days))}
                    className="min-h-[34px] px-3 py-1 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[13px] font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059] hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B] text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed space-y-1">
            <p className="font-semibold text-[#111827] dark:text-[#F3F0E8]">Privacidad garantizada</p>
            <p>
              El cálculo se ejecuta localmente en tu dispositivo sin registro, sin subir oficios y sin almacenar datos fiscales.
            </p>
          </div>
        </div>

        {/* Panel de resultado */}
        <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 flex flex-col justify-between">
          {!calculation || !urgencyStyles ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <Calendar className="w-8 h-8 text-[#856526]/70 dark:text-[#D8B978]/70" aria-hidden="true" />
              <h3 className="mt-4 font-serif text-xl font-medium text-[#111827] dark:text-[#F3F0E8]">
                Selecciona una fecha de notificación
              </h3>
              <p className="mt-2 text-[14.5px] text-[#5B6270] dark:text-[#9CA3AF] max-w-sm leading-relaxed">
                Indica cuándo recibiste el acto o demanda para calcular la fecha límite fatal exacta y los medios de defensa sugeridos.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Banda semafórica limpia */}
              <div className={`rounded-md border p-5 sm:p-6 ${urgencyStyles.band}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div className={`flex flex-wrap items-center gap-2 font-semibold ${urgencyStyles.text}`}>
                    <urgencyStyles.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Semáforo {calculation.urgencyLabel}</span>
                    <span aria-hidden="true" className="opacity-60">·</span>
                    <span className="font-normal">{urgencyStyles.description}</span>
                  </div>
                  <span className="font-mono text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1]">
                    {calculation.act.legalBasis}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-[#111827]/10 dark:border-white/10">
                  <div>
                    <p className="text-[13px] font-medium text-[#4B5563] dark:text-[#CBD5E1]">
                      Días hábiles restantes
                    </p>
                    <p
                      data-testid="remaining-business-days"
                      className={`mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-mono tabular-nums text-4xl sm:text-[2.75rem] font-semibold leading-none tracking-normal ${urgencyStyles.counter}`}
                    >
                      <span>{calculation.isExpired ? '0' : calculation.remainingBusinessDays}</span>
                      <span className="text-[14px] font-sans font-medium text-[#374151] dark:text-[#CBD5E1] tracking-normal">
                        {calculation.isExpired
                          ? 'Plazo vencido'
                          : calculation.remainingBusinessDays === 1
                          ? 'día hábil (vence hoy)'
                          : 'días hábiles'}
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-[13px] font-medium text-[#4B5563] dark:text-[#CBD5E1]">
                      Fecha límite fatal ({calculation.act.primaryDays} días hábiles)
                    </p>
                    <p
                      data-testid="deadline-date"
                      className="mt-1.5 font-serif text-[1.2rem] sm:text-[1.32rem] font-semibold text-[#111827] dark:text-white leading-snug tracking-[-0.015em]"
                    >
                      {formatSpanishDate(calculation.deadlineDate)}
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#4B5563] dark:text-[#CBD5E1]">
                      {calculation.act.primaryDefenseLabel}
                    </p>
                  </div>
                </div>

                {calculation.secondaryDeadlineDate && calculation.act.secondaryDays && (
                  <div className="mt-4 pt-3.5 border-t border-[#111827]/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Vía alternativa ({calculation.act.secondaryDays} días hábiles · {calculation.act.secondaryDefenseLabel}):
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-white">
                      {formatShortSpanishDate(calculation.secondaryDeadlineDate)} ({calculation.secondaryRemainingBusinessDays} días hábiles)
                    </span>
                  </div>
                )}
              </div>

              {/* Línea cronológica técnica */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-5 border-y border-[#E4DFD4] dark:border-[#1E293B]">
                <div>
                  <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Notificación</p>
                  <p className="mt-1 font-mono tabular-nums text-[15px] font-medium text-[#111827] dark:text-[#F3F0E8]">
                    {formatShortSpanishDate(calculation.notificationDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Surte efectos</p>
                  <p className="mt-1 font-mono tabular-nums text-[15px] font-medium text-[#111827] dark:text-[#F3F0E8]">
                    {formatShortSpanishDate(calculation.surteEfectosDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Día 1 del cómputo</p>
                  <p className="mt-1 font-mono tabular-nums text-[15px] font-medium text-[#111827] dark:text-[#F3F0E8]">
                    {formatShortSpanishDate(calculation.termStartDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Inhábiles descontados</p>
                  <p className="mt-1 font-mono tabular-nums text-[15px] font-medium text-[#111827] dark:text-[#F3F0E8]">
                    {calculation.skippedNonWorkingCount} días
                  </p>
                </div>
              </div>

              {/* Nota técnica sin caja anidada */}
              <div className="rounded-md bg-[#F6F4EF]/85 dark:bg-[#0B111E]/75 px-5 py-4 text-[13.5px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#111827] dark:text-[#F3F0E8]">
                  <Clock className="w-4 h-4 text-[#856526] dark:text-[#D8B978]" aria-hidden="true" />
                  <span>Nota técnica de cómputo</span>
                </div>
                <p>{calculation.act.surteEfectosNote}</p>
                {calculation.skippedHolidaysSample.length > 0 && (
                  <p className="text-[#5B6270] dark:text-[#9CA3AF]">
                    Días inhábiles oficiales o vacacionales incluidos en el rango:{' '}
                    <span className="text-[#111827] dark:text-[#E5E7EB]">
                      {calculation.skippedHolidaysSample.slice(0, 3).join(' · ')}
                      {calculation.skippedHolidaysSample.length > 3
                        ? ` (+${calculation.skippedHolidaysSample.length - 3} más)`
                        : ''}
                    </span>
                  </p>
                )}
              </div>

              {/* Medios de defensa sugeridos */}
              <div>
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#111827] dark:text-[#F3F0E8] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#856526] dark:text-[#D8B978]" aria-hidden="true" />
                  Medios de defensa sugeridos
                </h3>
                <ul className="mt-3 space-y-2.5 text-[14.5px] text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                  {calculation.act.suggestedDefenses.map((defense) => (
                    <li key={defense} className="flex items-start gap-3">
                      <span className="mt-2.5 w-1.5 h-[1.5px] bg-[#856526] dark:bg-[#C5A059] shrink-0" aria-hidden="true" />
                      <span>{defense}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA Principal WhatsApp + Verificación Search Grounding */}
              <div className="pt-2 space-y-3.5">
                <a
                  href={buildDeadlineStrategyWhatsAppUrl({
                    authorityName: calculation.authority.name,
                    actName: calculation.act.name,
                    primaryDays: calculation.act.primaryDays,
                    deadlineFormatted: formatShortSpanishDate(calculation.deadlineDate),
                    remainingBusinessDays: calculation.remainingBusinessDays,
                    isExpired: calculation.isExpired,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="deadline-whatsapp-cta"
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-md bg-[#111827] text-[#F9F7F2] dark:bg-[#C5A059] dark:text-[#090E19] px-5 py-3 text-[14.5px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19]" aria-hidden="true" />
                  <span>Consultar estrategia por WhatsApp</span>
                </a>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleVerifyLiveCriteria()}
                    disabled={groundingLoading}
                    className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[13px] font-medium text-[#111827] dark:text-[#E5E7EB] hover:border-[#C5A059] transition-colors disabled:opacity-60"
                  >
                    {groundingLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-[#856526] dark:text-[#D8B978]" aria-hidden="true" />
                    )}
                    <span>Verificar días inhábiles RMF / criterios vigentes</span>
                  </button>
                  <span className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">
                    Consulta directa en fuentes DOF / SAT / TFJA
                  </span>
                </div>

                {groundingError && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 p-3.5 text-[13.5px] text-red-800 dark:text-red-300"
                  >
                    {groundingError}
                  </div>
                )}

                {groundingResult && (
                  <div className="rounded-md border border-[#E4DFD4] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] p-5 space-y-3">
                    <div className="flex items-center justify-between text-[13.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                      <span>Actualización verificada en fuentes públicas</span>
                      <button
                        type="button"
                        onClick={() => setGroundingResult(null)}
                        className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white font-normal"
                      >
                        Ocultar
                      </button>
                    </div>
                    <p className="text-[13.5px] text-[#374151] dark:text-[#D1D5DB] whitespace-pre-line leading-relaxed">
                      {groundingResult.text}
                    </p>
                    {groundingResult.sources.length > 0 && (
                      <div className="pt-3 border-t border-[#E4DFD4] dark:border-[#1E293B] space-y-1.5">
                        <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Fuentes consultadas:</p>
                        <ul className="space-y-1.5">
                          {groundingResult.sources.slice(0, 4).map((src) => (
                            <li key={src.uri}>
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[13px] text-[#111827] dark:text-[#F3F0E8] underline decoration-[#C5A059] underline-offset-2 hover:text-[#856526] dark:hover:text-[#D8B978]"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate max-w-md">{src.title}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

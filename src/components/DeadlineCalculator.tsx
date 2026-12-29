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
          surface: 'bg-red-50/70 border-red-200 dark:bg-red-950/35 dark:border-red-900/60',
          text: 'text-red-700 dark:text-red-300',
          counter: 'text-red-700 dark:text-red-400',
          icon: ShieldAlert,
          barColor: 'bg-red-600',
          description: 'Menos de 5 días hábiles · Acción legal inmediata',
        }
      : calculation.urgency === 'urgente'
      ? {
          surface: 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/35 dark:border-amber-900/60',
          text: 'text-amber-800 dark:text-amber-300',
          counter: 'text-amber-700 dark:text-amber-400',
          icon: AlertTriangle,
          barColor: 'bg-amber-500',
          description: 'De 6 a 12 días hábiles · Integrar expediente esta semana',
        }
      : {
          surface: 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/35 dark:border-emerald-900/60',
          text: 'text-emerald-800 dark:text-emerald-300',
          counter: 'text-emerald-700 dark:text-emerald-400',
          icon: CheckCircle2,
          barColor: 'bg-emerald-600',
          description: 'Más de 12 días hábiles · Margen óptimo de defensa',
        }
    : null;

  return (
    <section aria-labelledby="calc-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">
            01. Defensa Contenciosa · Diagnóstico Anónimo
          </p>
          <h2
            id="calc-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
          >
            Calculadora de Plazos Fatales en México
          </h2>
        </div>
        <div className="flex flex-col sm:items-end gap-2.5 max-w-md">
          <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
            Cómputo real de días hábiles descontando sábados, domingos, inhábiles del Art. 12 CFF / LFT y periodos vacacionales.
          </p>
          <ShareToolButton toolId="plazos" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Formulario de parámetros */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <label
                htmlFor="authority-select"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                1. Jurisdicción o Autoridad Emisora
              </label>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Selecciona la autoridad federal, estatal o juzgado que notificó el acto.
              </p>
              <select
                id="authority-select"
                value={authorityId}
                onChange={(e) => handleAuthorityChange(e.target.value as AuthorityId)}
                className="mt-2.5 w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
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
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                2. Acto de Molestia o Demanda Recibida
              </label>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Opciones filtradas automáticamente conforme a la jurisdicción elegida.
              </p>
              <select
                id="act-select"
                value={actId}
                onChange={(e) => {
                  setActId(e.target.value);
                  setGroundingResult(null);
                }}
                className="mt-2.5 w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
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
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                3. Fecha de Notificación o Emplazamiento
              </label>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Fecha en que abriste el Buzón Tributario, recibiste constancia o fuiste emplazado.
              </p>
              <div className="mt-2.5 relative">
                <input
                  id="notification-date"
                  type="date"
                  value={notificationDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                />
              </div>
              {dateError && (
                <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400 font-medium">
                  {dateError}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Atajos:</span>
                {[
                  { label: 'Hoy', days: 0 },
                  { label: 'Hace 5 días', days: 5 },
                  { label: 'Hace 15 días', days: 15 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleDateChange(getDateDaysAgo(preset.days))}
                    className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-medium text-slate-700 dark:text-slate-200">Privacidad garantizada</p>
            <p>
              El cálculo se ejecuta localmente en tu dispositivo sin registro, sin subir oficios y sin almacenar datos fiscales.
            </p>
          </div>
        </div>

        {/* Panel de resultado */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          {!calculation || !urgencyStyles ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <Calendar className="w-8 h-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                Selecciona una fecha de notificación
              </h3>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                Indica cuándo recibiste el acto o demanda para calcular la fecha límite fatal exacta y los medios de defensa sugeridos.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Cabecera semafórica sin pills */}
              <div className={`rounded-lg border p-4 sm:p-5 ${urgencyStyles.surface}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className={`flex items-center gap-2 font-semibold ${urgencyStyles.text}`}>
                    <urgencyStyles.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Semáforo {calculation.urgencyLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-normal">{urgencyStyles.description}</span>
                  </div>
                  <span className="font-mono text-slate-600 dark:text-slate-300">{calculation.act.legalBasis}</span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-900/10 dark:border-white/10">
                  <div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Días hábiles restantes
                    </p>
                    <p
                      data-testid="remaining-business-days"
                      className={`mt-1 font-mono tabular-nums text-4xl font-semibold tracking-tight ${urgencyStyles.counter}`}
                    >
                      {calculation.isExpired ? '0' : calculation.remainingBusinessDays}{' '}
                      <span className="ml-1 text-sm font-sans font-medium text-slate-700 dark:text-slate-300">
                        {calculation.isExpired
                          ? 'Plazo vencido'
                          : calculation.remainingBusinessDays === 1
                          ? 'día hábil (vence hoy)'
                          : 'días hábiles'}
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Fecha límite fatal ({calculation.act.primaryDays} días hábiles)
                    </p>
                    <p
                      data-testid="deadline-date"
                      className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-white"
                    >
                      {formatSpanishDate(calculation.deadlineDate)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {calculation.act.primaryDefenseLabel}
                    </p>
                  </div>
                </div>

                {calculation.secondaryDeadlineDate && calculation.act.secondaryDays && (
                  <div className="mt-4 pt-3 border-t border-slate-900/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Vía alternativa ({calculation.act.secondaryDays} días hábiles · {calculation.act.secondaryDefenseLabel}):
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatShortSpanishDate(calculation.secondaryDeadlineDate)} ({calculation.secondaryRemainingBusinessDays} días hábiles)
                    </span>
                  </div>
                )}
              </div>

              {/* Línea cronológica técnica */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Notificación</p>
                  <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatShortSpanishDate(calculation.notificationDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Surte efectos</p>
                  <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatShortSpanishDate(calculation.surteEfectosDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Día 1 del cómputo</p>
                  <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatShortSpanishDate(calculation.termStartDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Inhábiles descontados</p>
                  <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {calculation.skippedNonWorkingCount} días
                  </p>
                </div>
              </div>

              {/* Nota técnica Art. 135 CFF */}
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                  <Clock className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                  <span>Nota técnica de cómputo</span>
                </div>
                <p>{calculation.act.surteEfectosNote}</p>
                {calculation.skippedHolidaysSample.length > 0 && (
                  <p className="text-slate-500 dark:text-slate-400">
                    Días inhábiles oficiales o vacacionales incluidos en el rango:{' '}
                    <span className="text-slate-700 dark:text-slate-200">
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
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Scale className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                  Medios de defensa sugeridos
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {calculation.act.suggestedDefenses.map((defense) => (
                    <li key={defense} className="flex items-start gap-2.5">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C5A059] shrink-0" aria-hidden="true" />
                      <span>{defense}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* CTA Principal WhatsApp + Verificación Search Grounding */}
              <div className="pt-2 space-y-3">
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
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0F172A] text-white dark:bg-[#C5A059] dark:text-[#0F172A] px-5 py-3 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
                  <span>Consultar estrategia por WhatsApp</span>
                </a>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleVerifyLiveCriteria()}
                    disabled={groundingLoading}
                    className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-60"
                  >
                    {groundingLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                    )}
                    <span>Verificar días inhábiles RMF / criterios vigentes (Google Search)</span>
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Consulta directa en fuentes públicas DOF / SAT / TFJA
                  </span>
                </div>

                {groundingError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300"
                  >
                    {groundingError}
                  </div>
                )}

                {groundingResult && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <span>Actualización verificada con Google Search</span>
                      <button
                        type="button"
                        onClick={() => setGroundingResult(null)}
                        className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-normal"
                      >
                        Ocultar
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {groundingResult.text}
                    </p>
                    {groundingResult.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Fuentes consultadas:</p>
                        <ul className="space-y-1">
                          {groundingResult.sources.slice(0, 4).map((src) => (
                            <li key={src.uri}>
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-[#0F172A] dark:text-slate-100 underline decoration-[#C5A059] underline-offset-2 hover:text-[#9A7A3A] dark:hover:text-[#D9BA78]"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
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

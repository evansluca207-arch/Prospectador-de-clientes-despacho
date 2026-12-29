import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Megaphone,
  MessageCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { buildSanitaryRiskWhatsAppUrl } from '../../utils/publicToolShare';
import {
  ChecklistAnswer,
  evaluateSanitaryRisk,
  SANITARY_ESTABLISHMENTS,
  SanitaryEstablishmentId,
} from '../../utils/sanitaryDefense';

const ANSWER_OPTIONS: Array<{
  value: ChecklistAnswer;
  label: string;
}> = [
  { value: 'si', label: 'Sí' },
  { value: 'duda', label: 'En duda' },
  { value: 'no', label: 'No' },
];

export const SanitaryDiagnosticTab: React.FC = () => {
  const [selectedId, setSelectedId] = useState<SanitaryEstablishmentId>('estetica');
  const [answers, setAnswers] = useState<Record<string, ChecklistAnswer | undefined>>({});

  const establishment = useMemo(
    () =>
      SANITARY_ESTABLISHMENTS.find((item) => item.id === selectedId) ??
      SANITARY_ESTABLISHMENTS[0],
    [selectedId]
  );

  const evaluation = useMemo(
    () => evaluateSanitaryRisk(selectedId, answers),
    [selectedId, answers]
  );

  const handleSelectEstablishment = (nextId: SanitaryEstablishmentId) => {
    setSelectedId(nextId);
  };

  const handleAnswer = (questionId: string, value: ChecklistAnswer) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleResetCurrent = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      for (const item of establishment.checklist) {
        delete next[item.id];
      }
      return next;
    });
  };

  const whatsappUrl = buildSanitaryRiskWhatsAppUrl({
    establishmentName: establishment.name,
    riskLabel: evaluation.label,
    compliancePercent: evaluation.compliancePercent,
    redFlagsCount: evaluation.redFlags.length,
    closureAlert: evaluation.closureAlert,
  });

  const statusStyles =
    evaluation.level === 'pendiente'
      ? {
          card: 'bg-slate-50 border-slate-200 dark:bg-[#0B1220] dark:border-slate-700',
          title: 'text-slate-900 dark:text-slate-100',
          metric: 'text-slate-600 dark:text-slate-300',
          bar: 'bg-slate-400 dark:bg-slate-500',
          Icon: ClipboardCheck,
        }
      : evaluation.level === 'alto'
        ? {
            card: 'bg-red-50/80 border-red-200 dark:bg-red-950/35 dark:border-red-900/60',
            title: 'text-red-800 dark:text-red-300',
            metric: 'text-red-700 dark:text-red-400',
            bar: 'bg-red-600 dark:bg-red-500',
            Icon: ShieldAlert,
          }
        : evaluation.level === 'medio'
          ? {
              card: 'bg-amber-50/80 border-amber-200 dark:bg-amber-950/35 dark:border-amber-900/60',
              title: 'text-amber-900 dark:text-amber-300',
              metric: 'text-amber-700 dark:text-amber-400',
              bar: 'bg-amber-500',
              Icon: AlertTriangle,
            }
          : {
              card: 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/60',
              title: 'text-emerald-900 dark:text-emerald-300',
              metric: 'text-emerald-700 dark:text-emerald-400',
              bar: 'bg-emerald-600 dark:bg-emerald-500',
              Icon: ShieldCheck,
            };

  const StatusIcon = statusStyles.Icon;

  return (
    <div className="space-y-6">
      {/* Selector de giro + Matriz de obligaciones */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label
              htmlFor="sanitary-establishment-select"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              1. Selecciona el giro de tu establecimiento de salud
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Consulta al instante sus trámites obligatorios y realiza el autodiagnóstico preventivo.
            </p>
            <select
              id="sanitary-establishment-select"
              value={selectedId}
              onChange={(e) => handleSelectEstablishment(e.target.value as SanitaryEstablishmentId)}
              className="mt-2.5 w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            >
              {SANITARY_ESTABLISHMENTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            {establishment.description}
          </div>
        </div>

        {/* Matriz de Obligaciones por Giro (#3) */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Autorización base</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {establishment.authorization.type}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {establishment.authorization.detail}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
              <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Responsable Sanitario</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {establishment.responsableSanitario.label}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {establishment.responsableSanitario.detail}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
              <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Publicidad y Redes</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {establishment.publicidad.requirement}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {establishment.publicidad.riskNote}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Residuos (RPBI)</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-0.5">
              {establishment.rpbi}
            </p>
          </div>
        </div>

        {/* NOMs principales aplicables */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            NOMs más verificadas:
          </span>
          {establishment.noms.map((nom) => (
            <span
              key={nom.code}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] text-slate-700 dark:text-slate-200"
            >
              <strong className="font-semibold text-[#0F172A] dark:text-[#D9BA78]">
                {nom.code}
              </strong>
              <span className="font-sans text-slate-500 dark:text-slate-400">· {nom.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Autodiagnóstico Express con Semáforo (#1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
                <span>2. Autodiagnóstico Express ({establishment.shortName})</span>
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Marca cómo opera hoy tu establecimiento. Ninguna respuesta se envía ni almacena en servidores.
              </p>
            </div>
            {evaluation.answeredCount > 0 && (
              <button
                type="button"
                onClick={handleResetCurrent}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {establishment.checklist.map((item, idx) => {
              const current = answers[item.id];
              return (
                <div
                  key={item.id}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                      <span className="font-mono text-xs text-[#9A7A3A] dark:text-[#D9BA78] mr-1.5">
                        0{idx + 1}.
                      </span>
                      {item.question}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.hint}
                    </p>
                    {item.closureRisk && (
                      <p className="text-[11px] font-medium text-red-700 dark:text-red-400">
                        Punto crítico de verificación (posible suspensión o clausura).
                      </p>
                    )}
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={item.question}
                    className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0"
                  >
                    {ANSWER_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      let activeClass =
                        'bg-[#0F172A] text-white dark:bg-[#C5A059] dark:text-[#0F172A]';
                      if (opt.value === 'si') {
                        activeClass = 'bg-emerald-700 text-white dark:bg-emerald-600';
                      } else if (opt.value === 'duda') {
                        activeClass = 'bg-amber-600 text-white';
                      } else if (opt.value === 'no') {
                        activeClass = 'bg-red-700 text-white dark:bg-red-600';
                      }
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleAnswer(item.id, opt.value)}
                          className={`min-h-[34px] px-2.5 sm:px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? activeClass
                              : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel derecho: Semáforo de Riesgo en tiempo real */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className={`rounded-lg border p-5 space-y-3 ${statusStyles.card}`}>
            <div className="flex items-start gap-2.5">
              <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${statusStyles.metric}`} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  data-testid="sanitary-risk-label"
                  className={`text-sm font-semibold leading-snug ${statusStyles.title}`}
                >
                  {evaluation.label}
                </p>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {evaluation.summary}
                </p>
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Índice preventivo ({evaluation.answeredCount}/{evaluation.totalQuestions} respondidas)
                </span>
                <span className={`font-mono tabular-nums text-2xl font-semibold ${statusStyles.metric}`}>
                  {evaluation.compliancePercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/80 dark:bg-slate-900 overflow-hidden border border-slate-200/70 dark:border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${statusStyles.bar}`}
                  style={{ width: `${evaluation.compliancePercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Focos rojos prioritarios ({evaluation.redFlags.length})
            </h4>

            {evaluation.redFlags.length === 0 ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-3.5 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>
                  {evaluation.answeredCount === 0
                    ? 'Responde el checklist para identificar posibles riesgos antes de una inspección.'
                    : 'Sin focos rojos detectados en los puntos evaluados.'}
                </span>
              </div>
            ) : (
              <ul className="space-y-2">
                {evaluation.redFlags.slice(0, 4).map((flag) => (
                  <li
                    key={flag.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] px-3.5 py-2.5 text-xs flex items-start justify-between gap-3"
                  >
                    <span className="text-slate-800 dark:text-slate-200 font-medium leading-snug">
                      {flag.riskSummary}
                    </span>
                    {flag.closureRisk && (
                      <span className="text-[11px] font-semibold text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
                        Crítico
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="sanitary-diagnostic-whatsapp"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
            <span>Solicitar blindaje sanitario por WhatsApp</span>
          </a>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Consulta confidencial y anónima: el mensaje solo comparte el giro y el semáforo calculado, sin nombre de clínica ni datos personales.
          </p>
        </aside>
      </div>
    </div>
  );
};

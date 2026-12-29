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
          card: 'bg-[#F6F4EF]/85 border-[#E4DFD4] dark:bg-[#0B111E] dark:border-[#263147]',
          title: 'text-[#111827] dark:text-[#F3F0E8]',
          metric: 'text-[#5B6270] dark:text-[#CBD5E1]',
          bar: 'bg-[#8B93A1] dark:bg-[#64748B]',
          Icon: ClipboardCheck,
        }
      : evaluation.level === 'alto'
        ? {
            card: 'bg-red-50/75 border-red-200/80 dark:bg-red-950/30 dark:border-red-900/50',
            title: 'text-red-900 dark:text-red-300',
            metric: 'text-red-700 dark:text-red-400',
            bar: 'bg-red-600 dark:bg-red-500',
            Icon: ShieldAlert,
          }
        : evaluation.level === 'medio'
          ? {
              card: 'bg-amber-50/80 border-amber-200/80 dark:bg-amber-950/25 dark:border-amber-900/50',
              title: 'text-amber-900 dark:text-amber-300',
              metric: 'text-amber-700 dark:text-amber-400',
              bar: 'bg-amber-500',
              Icon: AlertTriangle,
            }
          : {
              card: 'bg-emerald-50/75 border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-900/50',
              title: 'text-emerald-900 dark:text-emerald-300',
              metric: 'text-emerald-700 dark:text-emerald-400',
              bar: 'bg-emerald-600 dark:bg-emerald-500',
              Icon: ShieldCheck,
            };

  const StatusIcon = statusStyles.Icon;

  return (
    <div className="space-y-8">
      {/* Selector de giro + Matriz de obligaciones con filetes editoriales */}
      <div className="editorial-sheet p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="flex-1 max-w-xl">
            <label
              htmlFor="sanitary-establishment-select"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              1. Selecciona el giro de tu establecimiento de salud
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Consulta al instante sus trámites obligatorios y realiza el autodiagnóstico preventivo.
            </p>
            <select
              id="sanitary-establishment-select"
              value={selectedId}
              onChange={(e) => handleSelectEstablishment(e.target.value as SanitaryEstablishmentId)}
              className="mt-2.5 w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 py-2.5 text-[14.5px] font-medium text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
            >
              {SANITARY_ESTABLISHMENTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] max-w-sm leading-relaxed">
            {establishment.description}
          </p>
        </div>

        {/* Matriz de Obligaciones por Giro: sin cajas anidadas, dividida por filetes */}
        <div className="pt-6 border-t border-[#E4DFD4] dark:border-[#1E293B] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          <div className="space-y-2 lg:pr-5 lg:border-r lg:border-[#ECE7DC] dark:lg:border-[#1E293B]">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#856526] dark:text-[#D8B978]">
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Autorización base</span>
            </div>
            <p className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F0E8] leading-snug">
              {establishment.authorization.type}
            </p>
            <p className="text-[13.5px] text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              {establishment.authorization.detail}
            </p>
          </div>

          <div className="space-y-2 lg:pr-5 lg:border-r lg:border-[#ECE7DC] dark:lg:border-[#1E293B]">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#856526] dark:text-[#D8B978]">
              <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Responsable Sanitario</span>
            </div>
            <p className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F0E8] leading-snug">
              {establishment.responsableSanitario.label}
            </p>
            <p className="text-[13.5px] text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              {establishment.responsableSanitario.detail}
            </p>
          </div>

          <div className="space-y-2 lg:pr-5 lg:border-r lg:border-[#ECE7DC] dark:lg:border-[#1E293B]">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#856526] dark:text-[#D8B978]">
              <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Publicidad y Redes</span>
            </div>
            <p className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F0E8] leading-snug">
              {establishment.publicidad.requirement}
            </p>
            <p className="text-[13.5px] text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              {establishment.publicidad.riskNote}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[#856526] dark:text-[#D8B978]">
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Residuos (RPBI)</span>
            </div>
            <p className="text-[13.5px] text-[#374151] dark:text-[#CBD5E1] leading-relaxed pt-0.5">
              {establishment.rpbi}
            </p>
          </div>
        </div>

        {/* NOMs principales en línea editorial sin píldoras */}
        <div className="pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B] flex flex-wrap items-baseline gap-x-5 gap-y-2 text-[13px] text-[#4B5563] dark:text-[#9CA3AF]">
          <span className="font-semibold text-[#111827] dark:text-[#F3F0E8]">
            NOMs más verificadas:
          </span>
          {establishment.noms.map((nom) => (
            <span key={nom.code} className="inline-flex items-baseline gap-1.5">
              <strong className="font-mono text-[12.5px] font-semibold text-[#111827] dark:text-[#D8B978]">
                {nom.code}
              </strong>
              <span>{nom.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Autodiagnóstico Express con Semáforo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#ECE7DC] dark:border-[#1E293B]">
            <div>
              <h3 className="font-serif text-[1.35rem] font-medium text-[#111827] dark:text-[#F3F0E8] flex items-center gap-2.5 leading-snug">
                <ClipboardCheck className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0" aria-hidden="true" />
                <span>2. Autodiagnóstico Express ({establishment.shortName})</span>
              </h3>
              <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                Marca cómo opera hoy tu establecimiento. Ninguna respuesta se envía ni almacena en servidores.
              </p>
            </div>
            {evaluation.answeredCount > 0 && (
              <button
                type="button"
                onClick={handleResetCurrent}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5B6270] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white shrink-0 pt-1"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-[#ECE7DC] dark:divide-[#1E293B]">
            {establishment.checklist.map((item, idx) => {
              const current = answers[item.id];
              return (
                <div
                  key={item.id}
                  className="py-5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[15px] font-medium text-[#111827] dark:text-[#F3F0E8] leading-snug">
                      <span className="font-mono text-[12.5px] text-[#856526] dark:text-[#D8B978] mr-2">
                        0{idx + 1}.
                      </span>
                      {item.question}
                    </p>
                    <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                      {item.hint}
                    </p>
                    {item.closureRisk && (
                      <p className="text-[12.5px] font-medium text-red-700 dark:text-red-400">
                        Punto crítico de verificación (posible suspensión o clausura).
                      </p>
                    )}
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={item.question}
                    className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-md bg-[#ECE8DF] dark:bg-[#090E19] border border-[#DFD9CC] dark:border-[#1E293B] shrink-0"
                  >
                    {ANSWER_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      let activeClass =
                        'bg-[#111827] text-white dark:bg-[#C5A059] dark:text-[#090E19]';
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
                          className={`min-h-[36px] px-3 rounded text-[13px] font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? activeClass
                              : 'text-[#4B5563] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#162033]'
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
        <aside className="lg:col-span-5 lg:sticky lg:top-24 editorial-sheet p-6 sm:p-8 space-y-6">
          <div className={`rounded-md border p-5 sm:p-6 space-y-4 ${statusStyles.card}`}>
            <div className="flex items-start gap-3">
              <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${statusStyles.metric}`} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  data-testid="sanitary-risk-label"
                  className={`font-serif text-[1.15rem] font-semibold leading-snug ${statusStyles.title}`}
                >
                  {evaluation.label}
                </p>
                <p className="mt-1.5 text-[13.5px] text-[#374151] dark:text-[#CBD5E1] leading-relaxed">
                  {evaluation.summary}
                </p>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                  Índice preventivo ({evaluation.answeredCount}/{evaluation.totalQuestions} respondidas)
                </span>
                <span className={`font-mono tabular-nums text-[1.75rem] font-semibold leading-none ${statusStyles.metric}`}>
                  {evaluation.compliancePercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/80 dark:bg-[#090E19] overflow-hidden border border-[#DFD9CC] dark:border-[#263147]">
                <div
                  className={`h-full transition-all duration-300 ${statusStyles.bar}`}
                  style={{ width: `${evaluation.compliancePercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#5B6270] dark:text-[#9CA3AF]">
              Focos rojos prioritarios ({evaluation.redFlags.length})
            </h4>

            {evaluation.redFlags.length === 0 ? (
              <div className="py-3 border-y border-[#ECE7DC] dark:border-[#1E293B] text-[13.5px] text-[#4B5563] dark:text-[#CBD5E1] flex items-start gap-2.5 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {evaluation.answeredCount === 0
                    ? 'Responde el checklist para identificar posibles riesgos antes de una inspección.'
                    : 'Sin focos rojos detectados en los puntos evaluados.'}
                </span>
              </div>
            ) : (
              <ul className="divide-y divide-[#ECE7DC] dark:divide-[#1E293B] border-y border-[#ECE7DC] dark:border-[#1E293B]">
                {evaluation.redFlags.slice(0, 4).map((flag) => (
                  <li
                    key={flag.id}
                    className="py-3 text-[13.5px] flex items-start justify-between gap-3"
                  >
                    <span className="text-[#111827] dark:text-[#E5E7EB] font-medium leading-snug">
                      {flag.riskSummary}
                    </span>
                    {flag.closureRisk && (
                      <span className="text-[12px] font-semibold text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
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
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19] text-[14.5px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19]" aria-hidden="true" />
            <span>Solicitar blindaje sanitario por WhatsApp</span>
          </a>

          <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
            Consulta confidencial y anónima: el mensaje solo comparte el giro y el semáforo calculado, sin nombre de clínica ni datos personales.
          </p>
        </aside>
      </div>
    </div>
  );
};

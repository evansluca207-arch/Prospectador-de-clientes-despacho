import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  MessageCircle,
  ShieldAlert,
  Siren,
} from 'lucide-react';
import { buildSanitaryCrisisWhatsAppUrl } from '../../utils/publicToolShare';
import { CRISIS_PROTOCOL_STEPS, CrisisScenarioId } from '../../utils/sanitaryDefense';

interface SanitaryCrisisTabProps {
  onNavigateToDeadlines?: () => void;
}

export const SanitaryCrisisTab: React.FC<SanitaryCrisisTabProps> = ({
  onNavigateToDeadlines,
}) => {
  const [scenario, setScenario] = useState<CrisisScenarioId>('verificacion');

  const steps = CRISIS_PROTOCOL_STEPS[scenario];
  const whatsappUrl = buildSanitaryCrisisWhatsAppUrl(scenario);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Siren className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
              <span>Protocolo de respuesta inmediata</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elige la situación que enfrentas en este momento para seguir los pasos legales clave y proteger tu acta o expediente.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Escenario de crisis sanitaria"
            className="grid grid-cols-1 sm:grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scenario === 'verificacion'}
              onClick={() => setScenario('verificacion')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                scenario === 'verificacion'
                  ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white dark:ring-1 dark:ring-[#C5A059]/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Me están verificando hoy
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scenario === 'clausura'}
              onClick={() => setScenario('clausura')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                scenario === 'clausura'
                  ? 'bg-red-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Ya me suspendieron o clausuraron
            </button>
          </div>
        </div>

        {/* Lista estructurada de pasos */}
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {steps.map((step, index) => (
            <li
              key={step.id}
              className={`rounded-lg border p-4 sm:p-5 space-y-2 ${
                index === 0 && scenario === 'clausura'
                  ? 'border-red-200 bg-red-50/70 dark:border-red-900/60 dark:bg-red-950/35'
                  : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-[#0B1220]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                    index === 0 && scenario === 'clausura'
                      ? 'bg-white dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-700 text-[#9A7A3A] dark:text-[#D9BA78]'
                  }`}
                >
                  {step.badge}
                </span>
                {index === 0 && scenario === 'clausura' && (
                  <ShieldAlert className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
                )}
              </div>

              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {step.title}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {step.detail}
              </p>

              {step.warning && (
                <div className="pt-1 flex items-start gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step.warning}</span>
                </div>
              )}
            </li>
          ))}
        </ol>

        {/* Acciones inmediatas */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="sanitary-crisis-whatsapp"
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
            <span>
              {scenario === 'verificacion'
                ? 'Asesoría urgente durante verificación'
                : 'Impugnar suspensión o clausura por WhatsApp'}
            </span>
          </a>

          {onNavigateToDeadlines && (
            <button
              type="button"
              onClick={onNavigateToDeadlines}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <CalendarClock className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78]" aria-hidden="true" />
              <span>Calcular plazo COFEPRIS (5 / 15 / 30 días)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

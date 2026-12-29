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
      <div className="editorial-sheet p-6 sm:p-8 space-y-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
          <div className="space-y-1">
            <h3 className="font-serif text-[1.45rem] font-medium text-[#111827] dark:text-[#F3F0E8] flex items-center gap-2.5 leading-snug">
              <Siren className="w-4 h-4 text-[#856526] dark:text-[#D8B978]" aria-hidden="true" />
              <span>Protocolo de respuesta inmediata</span>
            </h3>
            <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Elige la situación que enfrentas en este momento para seguir los pasos legales clave y proteger tu acta o expediente.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Escenario de crisis sanitaria"
            className="grid grid-cols-1 sm:grid-cols-2 p-1 rounded-md bg-[#ECE8DF] dark:bg-[#090E19] border border-[#DFD9CC] dark:border-[#1E293B] gap-1 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scenario === 'verificacion'}
              onClick={() => setScenario('verificacion')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded text-[13px] font-medium transition-colors whitespace-nowrap ${
                scenario === 'verificacion'
                  ? 'bg-[#111827] text-[#F9F7F2] dark:bg-[#1E293B] dark:text-[#F3F0E8] dark:ring-1 dark:ring-[#C5A059]/45'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              Me están verificando hoy
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scenario === 'clausura'}
              onClick={() => setScenario('clausura')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded text-[13px] font-medium transition-colors whitespace-nowrap ${
                scenario === 'clausura'
                  ? 'bg-red-700 text-white'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              Ya me suspendieron o clausuraron
            </button>
          </div>
        </div>

        {/* Lista editorial numerada con filetes horizontales, sin cajas ni píldoras */}
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
          {steps.map((step, index) => {
            const isCriticalFirst = index === 0 && scenario === 'clausura';
            return (
              <li
                key={step.id}
                className={`pt-5 border-t space-y-2 ${
                  isCriticalFirst
                    ? 'border-red-500/80 dark:border-red-500/70'
                    : 'border-[#E4DFD4] dark:border-[#1E293B]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[12px] font-semibold uppercase tracking-[0.04em] ${
                      isCriticalFirst
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-[#856526] dark:text-[#D8B978]'
                    }`}
                  >
                    {step.badge}
                  </span>
                  {isCriticalFirst && (
                    <ShieldAlert className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
                  )}
                </div>

                <h4 className="font-serif text-[1.15rem] font-semibold text-[#111827] dark:text-[#F3F0E8] leading-snug">
                  {step.title}
                </h4>
                <p className="text-[14px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed">
                  {step.detail}
                </p>

                {step.warning && (
                  <div className="pt-1 flex items-start gap-2 text-[13px] font-medium text-amber-900 dark:text-amber-300 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{step.warning}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {/* Acciones inmediatas */}
        <div className="pt-5 border-t border-[#E4DFD4] dark:border-[#1E293B] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="sanitary-crisis-whatsapp"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19] text-[14.5px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19]" aria-hidden="true" />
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
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[14px] font-medium text-[#111827] dark:text-[#E5E7EB] hover:border-[#C5A059] transition-colors"
            >
              <CalendarClock className="w-4 h-4 text-[#856526] dark:text-[#D8B978]" aria-hidden="true" />
              <span>Calcular plazo COFEPRIS (5 / 15 / 30 días)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

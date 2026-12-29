import React, { useState } from 'react';
import { AlertOctagon, Calculator, Landmark, Percent } from 'lucide-react';
import { MercantileInterestTab } from './fiscal/MercantileInterestTab';
import { SatContingencyTab } from './fiscal/SatContingencyTab';
import { TaxRegimeTab } from './fiscal/TaxRegimeTab';
import { ShareToolButton } from './ShareToolButton';

type SubTabId = 'impuestos' | 'contingencia' | 'intereses';

const SUB_TABS: Array<{
  id: SubTabId;
  label: string;
  shortSubtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'impuestos',
    label: 'Impuestos y Regímenes',
    shortSubtitle: 'ISR, IVA e IEPS',
    icon: Calculator,
  },
  {
    id: 'contingencia',
    label: 'Recargos y Multas SAT',
    shortSubtitle: 'Contingencia fiscal',
    icon: AlertOctagon,
  },
  {
    id: 'intereses',
    label: 'Intereses Moratorios',
    shortSubtitle: 'Mercantil / Civil',
    icon: Percent,
  },
];

export const FiscalFinancialCalculator: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('impuestos');

  return (
    <section aria-labelledby="fiscal-calc-heading" className="space-y-6">
      {/* Cabecera editorial consistente con Módulos 1 y 2 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">
            03. Planeación Fiscal y Financiera · 100% Anónimo
          </p>
          <h2
            id="fiscal-calc-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
          >
            Calculadora Fiscal y Financiera MX
          </h2>
        </div>
        <div className="flex flex-col sm:items-end gap-2.5 max-w-md">
          <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
            Estima tus impuestos mensuales por régimen fiscal, proyecta recargos y multas del SAT o calcula intereses moratorios mercantiles sin registro ni captura de datos personales.
          </p>
          <ShareToolButton toolId="calculadoras-fiscales" />
        </div>
      </div>

      {/* Barra de pestañas internas limpias */}
      <div
        role="tablist"
        aria-label="Herramientas de la Calculadora Fiscal y Financiera MX"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
      >
        {SUB_TABS.map((tab) => {
          const isActive = activeSubTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`fiscal-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`fiscal-panel-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id)}
              className={`min-h-[48px] px-4 py-2.5 rounded-lg flex items-center justify-center sm:justify-start gap-2.5 text-left transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white shadow-sm dark:ring-1 dark:ring-[#C5A059]/50'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#C5A059] dark:text-[#D9BA78]' : 'text-slate-500 dark:text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 min-w-0">
                <span className="text-xs sm:text-sm font-semibold truncate">{tab.label}</span>
                <span
                  className={`hidden xl:inline text-[11px] truncate ${
                    isActive ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  · {tab.shortSubtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel activo */}
      <div
        id={`fiscal-panel-${activeSubTab}`}
        role="tabpanel"
        aria-labelledby={`fiscal-tab-${activeSubTab}`}
      >
        {activeSubTab === 'impuestos' && <TaxRegimeTab />}
        {activeSubTab === 'contingencia' && <SatContingencyTab />}
        {activeSubTab === 'intereses' && <MercantileInterestTab />}
      </div>

      {/* Deslinde de responsabilidad legal visible debajo de los resultados */}
      <div
        data-testid="fiscal-legal-disclaimer"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] px-5 py-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-3"
      >
        <Landmark className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-slate-900 dark:text-slate-100">
            Deslinde de responsabilidad legal:
          </strong>{' '}
          Los cálculos presentados en esta calculadora son estimaciones estrictamente orientativas elaboradas con tasas y tarifas generales vigentes en México. No constituyen una determinación fiscal oficial, no consideran retenciones específicas, coeficientes de utilidad particulares ni actualizaciones por INPC, y en ningún caso sustituyen la determinación contable ni la asesoría personalizada de un abogado fiscalista.
        </p>
      </div>
    </section>
  );
};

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
    <section aria-labelledby="fiscal-calc-heading" className="space-y-8">
      {/* Cabecera editorial consistente con Módulos 1 y 2 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
        <div>
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#856526] dark:text-[#D8B978]">
            03 · Planeación Fiscal y Financiera · 100% Anónimo
          </p>
          <h2
            id="fiscal-calc-heading"
            className="mt-2 font-serif text-[1.75rem] sm:text-[2.15rem] font-medium text-[#111827] dark:text-[#F3F0E8] tracking-[-0.02em] leading-[1.15]"
          >
            Calculadora Fiscal y Financiera MX
          </h2>
        </div>
        <div className="flex flex-col sm:items-end gap-3 max-w-md">
          <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed sm:text-right">
            Estima tus impuestos mensuales por régimen fiscal, proyecta recargos y multas del SAT o calcula intereses moratorios mercantiles sin registro ni captura de datos personales.
          </p>
          <ShareToolButton toolId="calculadoras-fiscales" />
        </div>
      </div>

      {/* Barra de pestañas internas limpias */}
      <div
        role="tablist"
        aria-label="Herramientas de la Calculadora Fiscal y Financiera MX"
        className="grid grid-cols-1 sm:grid-cols-3 gap-1 p-1 bg-[#ECE8DF] dark:bg-[#0F1726] rounded-md border border-[#DFD9CC] dark:border-[#1E293B]"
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
              className={`min-h-[46px] px-4 py-2.5 rounded flex items-center justify-center sm:justify-start gap-2.5 text-left transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#111827] text-[#F9F7F2] dark:bg-[#1E293B] dark:text-[#F3F0E8] dark:ring-1 dark:ring-[#C5A059]/45'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-white/60 dark:hover:bg-[#162033] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#C5A059] dark:text-[#D8B978]' : 'text-[#856526]/80 dark:text-[#9CA3AF]'
                }`}
                aria-hidden="true"
              />
              <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 min-w-0">
                <span className="text-[13.5px] font-medium truncate">{tab.label}</span>
                <span
                  className={`hidden xl:inline text-[12px] truncate ${
                    isActive ? 'text-[#CBD5E1]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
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
        className="pt-5 border-t border-[#E4DFD4] dark:border-[#1E293B] text-[13px] text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed flex items-start gap-3"
      >
        <Landmark className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-[#111827] dark:text-[#F3F0E8]">
            Deslinde de responsabilidad legal:
          </strong>{' '}
          Los cálculos presentados en esta calculadora son estimaciones estrictamente orientativas elaboradas con tasas y tarifas generales vigentes en México. No constituyen una determinación fiscal oficial, no consideran retenciones específicas, coeficientes de utilidad particulares ni actualizaciones por INPC, y en ningún caso sustituyen la determinación contable ni la asesoría personalizada de un abogado fiscalista.
        </p>
      </div>
    </section>
  );
};

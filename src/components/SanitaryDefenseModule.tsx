import React, { useState } from 'react';
import { Calculator, ClipboardCheck, Siren } from 'lucide-react';
import { ShareToolButton } from './ShareToolButton';
import { SanitaryCrisisTab } from './sanitary/SanitaryCrisisTab';
import { SanitaryDiagnosticTab } from './sanitary/SanitaryDiagnosticTab';
import { SanitaryFinesTab } from './sanitary/SanitaryFinesTab';

type SanitaryTabId = 'diagnostico' | 'multas' | 'crisis';

interface SanitaryDefenseModuleProps {
  onNavigateToDeadlines?: () => void;
}

const SANITARY_TABS: Array<{
  id: SanitaryTabId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'diagnostico',
    label: 'Autodiagnóstico y Obligaciones',
    shortLabel: 'Diagnóstico',
    icon: ClipboardCheck,
  },
  {
    id: 'multas',
    label: 'Estimador de Multas (UMAs)',
    shortLabel: 'Multas UMAs',
    icon: Calculator,
  },
  {
    id: 'crisis',
    label: 'Protocolo de Crisis',
    shortLabel: 'Crisis',
    icon: Siren,
  },
];

export const SanitaryDefenseModule: React.FC<SanitaryDefenseModuleProps> = ({
  onNavigateToDeadlines,
}) => {
  const [subTab, setSubTab] = useState<SanitaryTabId>('diagnostico');

  return (
    <section aria-labelledby="sanitary-defense-heading" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
        <div>
          <p className="text-xs font-medium tracking-[0.06em] uppercase text-[#856526] dark:text-[#D8B978]">
            02 · Defensa Sanitaria · Sector Salud 100% Anónimo
          </p>
          <h2
            id="sanitary-defense-heading"
            className="mt-2 font-serif text-[1.75rem] sm:text-[2.15rem] font-medium text-[#111827] dark:text-[#F3F0E8] tracking-[-0.02em] leading-[1.15]"
          >
            Blindaje y Defensa Sanitaria (COFEPRIS)
          </h2>
        </div>

        <div className="flex flex-col sm:items-end gap-3">
          <p className="text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed max-w-md sm:text-right">
            Herramientas preventivas y de crisis para clínicas, médicos, psicólogos, nutriólogos, farmacias, laboratorios y medicina estética en Tabasco y Quintana Roo.
          </p>
          <ShareToolButton toolId="defensa-sanitaria" />
        </div>
      </div>

      {/* Control segmentado limpio entre las 3 herramientas sanitarias */}
      <div
        role="tablist"
        aria-label="Herramientas de Defensa Sanitaria"
        className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 rounded-md bg-[#ECE8DF] dark:bg-[#0F1726] border border-[#DFD9CC] dark:border-[#1E293B] gap-1"
      >
        {SANITARY_TABS.map((tab) => {
          const active = subTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`sanitary-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] px-2.5 sm:px-4 py-2 rounded text-[12.5px] sm:text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#111827] text-[#F9F7F2] dark:bg-[#1E293B] dark:text-[#F3F0E8] dark:ring-1 dark:ring-[#C5A059]/45'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#C5A059] dark:text-[#D8B978]' : 'text-[#856526]/80 dark:text-[#9CA3AF]'}`} aria-hidden="true" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'diagnostico' && <SanitaryDiagnosticTab />}
      {subTab === 'multas' && <SanitaryFinesTab />}
      {subTab === 'crisis' && (
        <SanitaryCrisisTab onNavigateToDeadlines={onNavigateToDeadlines} />
      )}
    </section>
  );
};

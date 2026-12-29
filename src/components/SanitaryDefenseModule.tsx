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
    <section aria-labelledby="sanitary-defense-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">
            02. Defensa Sanitaria · Sector Salud 100% Anónimo
          </p>
          <h2
            id="sanitary-defense-heading"
            className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight"
          >
            Blindaje y Defensa Sanitaria (COFEPRIS)
          </h2>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm sm:text-right">
            Herramientas preventivas y de crisis para clínicas, médicos, psicólogos, nutriólogos, farmacias, laboratorios y medicina estética en Tabasco y Quintana Roo.
          </p>
          <ShareToolButton toolId="defensa-sanitaria" />
        </div>
      </div>

      {/* Control segmentado limpio entre las 3 herramientas sanitarias */}
      <div
        role="tablist"
        aria-label="Herramientas de Defensa Sanitaria"
        className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1"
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
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] px-2 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white dark:ring-1 dark:ring-[#C5A059]/50'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 text-[#C5A059]" aria-hidden="true" />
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

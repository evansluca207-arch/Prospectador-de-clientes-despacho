import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, MessageCircle, ShieldAlert } from 'lucide-react';
import { buildSanitaryFinesWhatsAppUrl } from '../../utils/publicToolShare';
import {
  calculateSanitaryFines,
  DEFAULT_UMA_2026,
  DEFAULT_UMA_YEAR,
  formatMxnCurrency,
  formatUmaNumber,
  SANITARY_FINE_INFRACTIONS,
} from '../../utils/sanitaryDefense';

export const SanitaryFinesTab: React.FC = () => {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'publicidad_sin_permiso',
    'rpbi_manejo_irregular',
  ]);
  const [umaInput, setUmaInput] = useState<string>(String(DEFAULT_UMA_2026));
  const [isRecidivist, setIsRecidivist] = useState<boolean>(false);

  const parsedUma = Number(umaInput);
  const estimate = useMemo(
    () => calculateSanitaryFines(selectedIds, parsedUma, isRecidivist),
    [selectedIds, parsedUma, isRecidivist]
  );

  const toggleInfraction = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const whatsappUrl = buildSanitaryFinesWhatsAppUrl({
    infractionsCount: estimate.items.length,
    totalMinUma: estimate.totalMinUma,
    totalMaxUma: estimate.totalMaxUma,
    totalMinMxnFormatted: formatMxnCurrency(estimate.totalMinMxn),
    totalMaxMxnFormatted: formatMxnCurrency(estimate.totalMaxMxn),
    isRecidivist,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Selector de supuestos sancionables LGS como libro de tarifas con filetes */}
      <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
          <div>
            <h3 className="font-serif text-[1.35rem] font-medium text-[#111827] dark:text-[#F3F0E8] leading-snug">
              Supuestos de sanción (Ley General de Salud)
            </h3>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Selecciona una o varias irregularidades observadas para proyectar la exposición económica en UMAs y pesos.
            </p>
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <label
              htmlFor="sanitary-uma-input"
              className="block text-[12.5px] font-semibold text-[#374151] dark:text-[#CBD5E1] mb-1.5"
            >
              UMA diaria {DEFAULT_UMA_YEAR} (MXN)
            </label>
            <input
              id="sanitary-uma-input"
              type="number"
              min="50"
              step="0.01"
              value={umaInput}
              onChange={(e) => setUmaInput(e.target.value)}
              className="w-full min-h-[42px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3 py-2 font-mono tabular-nums text-[14.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
            />
          </div>
        </div>

        <div className="divide-y divide-[#ECE7DC] dark:divide-[#1E293B] border-b border-[#ECE7DC] dark:border-[#1E293B]">
          {SANITARY_FINE_INFRACTIONS.map((inf) => {
            const checked = selectedIds.includes(inf.id);
            const severityColor =
              inf.severity === 'Crítica'
                ? 'text-red-700 dark:text-red-400'
                : inf.severity === 'Alta'
                  ? 'text-amber-800 dark:text-amber-400'
                  : 'text-[#5B6270] dark:text-[#9CA3AF]';

            return (
              <button
                key={inf.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleInfraction(inf.id)}
                className={`w-full text-left py-4 px-3 -mx-3 rounded-md transition-colors flex items-start gap-3.5 ${
                  checked
                    ? 'bg-[#F8F3E8]/90 dark:bg-[#162033]/85'
                    : 'hover:bg-[#FAF9F6] dark:hover:bg-[#131B2C]/60'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    checked
                      ? 'bg-[#111827] border-[#111827] text-[#C5A059] dark:bg-[#C5A059] dark:border-[#C5A059] dark:text-[#090E19]'
                      : 'border-[#C9C1B2] dark:border-[#3A465C] bg-white dark:bg-[#0B111E]'
                  }`}
                >
                  {checked && <Check className="w-3.5 h-3.5" />}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8] leading-snug">
                      {inf.title}
                    </span>
                    <span className={`font-mono tabular-nums text-[12.5px] font-semibold shrink-0 ${severityColor}`}>
                      {formatUmaNumber(inf.minUma)}–{formatUmaNumber(inf.maxUma)} UMA
                    </span>
                  </div>
                  <p className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                    {inf.article} · {inf.example}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Toggle de reincidencia */}
        <label className="flex items-center justify-between gap-4 pt-1 cursor-pointer">
          <div>
            <p className="text-[14px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
              Escenario de reincidencia (duplica multa)
            </p>
            <p className="mt-0.5 text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Cometer la misma infracción dentro del plazo legal de reincidencia puede elevar el rango al doble (x2).
            </p>
          </div>
          <input
            type="checkbox"
            checked={isRecidivist}
            onChange={(e) => setIsRecidivist(e.target.checked)}
            className="w-4 h-4 rounded border-[#C9C1B2] dark:border-[#3A465C] accent-[#111827] dark:accent-[#C5A059] shrink-0"
          />
        </label>
      </div>

      {/* Resultado acumulado en UMAs y MXN */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24 editorial-sheet p-6 sm:p-8 space-y-5">
        <div className="rounded-md bg-[#0E1525] dark:bg-[#080C15] border border-[#1E293B] p-6 text-white space-y-5">
          <div className="flex items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[#D8B978] font-medium uppercase tracking-[0.04em]">
              Exposición máxima orientativa
            </span>
            <span className="font-mono tabular-nums text-[#CBD5E1]">
              UMA: ${estimate.umaValue.toFixed(2)}
            </span>
          </div>

          <div className="space-y-1.5">
            <p
              data-testid="sanitary-fines-max-mxn"
              className="font-mono tabular-nums text-3xl sm:text-[2.15rem] font-semibold tracking-tight text-white leading-none"
            >
              {formatMxnCurrency(estimate.totalMaxMxn)}
            </p>
            <p className="text-[13.5px] text-[#CBD5E1]">
              Rango mínimo estimado:{' '}
              <span className="font-mono tabular-nums text-[#D8B978] font-medium">
                {formatMxnCurrency(estimate.totalMinMxn)}
              </span>
            </p>
          </div>

          <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4 text-[13px]">
            <div>
              <p className="text-[#9CA3AF]">Rango en UMAs</p>
              <p className="mt-1 font-mono tabular-nums font-semibold text-white">
                {formatUmaNumber(estimate.totalMinUma)}–{formatUmaNumber(estimate.totalMaxUma)}
              </p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">Multiplicador</p>
              <p className="mt-1 font-mono font-semibold text-[#D8B978]">
                {estimate.multiplier}x {isRecidivist ? '(Reincidencia)' : '(Base)'}
              </p>
            </div>
          </div>
        </div>

        {estimate.hasClosureRisk && (
          <div className="rounded-md border border-red-200/80 dark:border-red-900/50 bg-red-50/75 dark:bg-red-950/30 p-4 flex items-start gap-2.5 text-[13.5px] text-red-900 dark:text-red-300 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Riesgo adicional de clausura o suspensión:</strong> además de la multa económica, los supuestos marcados permiten aplicar medidas de seguridad inmediata (Art. 404 y 417 LGS).
            </p>
          </div>
        )}

        <div className="py-3.5 border-y border-[#ECE7DC] dark:border-[#1E293B] flex items-start gap-2.5 text-[13px] text-[#4B5563] dark:text-[#CBD5E1] leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Referencia orientativa basada en los rangos de los Arts. 419–422 de la Ley General de Salud y UMA diaria oficial INEGI {DEFAULT_UMA_YEAR} (${DEFAULT_UMA_2026.toFixed(2)} MXN). La autoridad individualiza cada multa conforme al Art. 418 LGS.
          </p>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19] text-[14.5px] font-semibold hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19]" aria-hidden="true" />
          <span>Evaluar defensa o reducción de multa</span>
        </a>
      </aside>
    </div>
  );
};

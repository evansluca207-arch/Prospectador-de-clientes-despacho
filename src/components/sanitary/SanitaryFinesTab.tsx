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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Selector de supuestos sancionables LGS */}
      <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Supuestos de sanción (Ley General de Salud)
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Selecciona una o varias irregularidades observadas para proyectar la exposición económica en UMAs y pesos.
            </p>
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <label
              htmlFor="sanitary-uma-input"
              className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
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
              className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-1.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {SANITARY_FINE_INFRACTIONS.map((inf) => {
            const checked = selectedIds.includes(inf.id);
            const severityColor =
              inf.severity === 'Crítica'
                ? 'text-red-700 dark:text-red-400'
                : inf.severity === 'Alta'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-400';

            return (
              <button
                key={inf.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleInfraction(inf.id)}
                className={`w-full text-left rounded-lg border p-3.5 sm:p-4 transition-colors flex items-start gap-3 ${
                  checked
                    ? 'border-[#C5A059] bg-amber-50/40 dark:bg-[#1E293B]/90 dark:border-[#C5A059]/70'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    checked
                      ? 'bg-[#0F172A] border-[#0F172A] text-[#C5A059] dark:bg-[#C5A059] dark:border-[#C5A059] dark:text-[#0F172A]'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                  }`}
                >
                  {checked && <Check className="w-3.5 h-3.5" />}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {inf.title}
                    </span>
                    <span className={`font-mono text-xs font-semibold shrink-0 ${severityColor}`}>
                      {formatUmaNumber(inf.minUma)}–{formatUmaNumber(inf.maxUma)} UMA
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {inf.article} · {inf.example}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Toggle de reincidencia */}
        <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] px-4 py-3 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Escenario de reincidencia (duplica multa)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Cometer la misma infracción dentro del plazo legal de reincidencia puede elevar el rango al doble (x2).
            </p>
          </div>
          <input
            type="checkbox"
            checked={isRecidivist}
            onChange={(e) => setIsRecidivist(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-[#0F172A] dark:accent-[#C5A059] shrink-0"
          />
        </label>
      </div>

      {/* Resultado acumulado en UMAs y MXN */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="rounded-xl bg-[#0F172A] dark:bg-[#0B1220] border border-slate-800 dark:border-slate-700 p-5 text-white space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#D9BA78] font-medium">
              Exposición máxima orientativa (LGS)
            </span>
            <span className="font-mono text-slate-300">
              UMA: ${estimate.umaValue.toFixed(2)}
            </span>
          </div>

          <div className="space-y-1">
            <p
              data-testid="sanitary-fines-max-mxn"
              className="font-mono tabular-nums text-3xl font-semibold tracking-tight text-white"
            >
              {formatMxnCurrency(estimate.totalMaxMxn)}
            </p>
            <p className="text-xs text-slate-300">
              Rango mínimo estimado:{' '}
              <span className="font-mono tabular-nums text-[#D9BA78] font-medium">
                {formatMxnCurrency(estimate.totalMinMxn)}
              </span>
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Rango en UMAs</p>
              <p className="mt-0.5 font-mono tabular-nums font-semibold text-white">
                {formatUmaNumber(estimate.totalMinUma)}–{formatUmaNumber(estimate.totalMaxUma)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Multiplicador</p>
              <p className="mt-0.5 font-mono font-semibold text-[#D9BA78]">
                {estimate.multiplier}x {isRecidivist ? '(Reincidencia)' : '(Base)'}
              </p>
            </div>
          </div>
        </div>

        {estimate.hasClosureRisk && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/35 p-4 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-300">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Riesgo adicional de clausura o suspensión:</strong> además de la multa económica, los supuestos marcados permiten a la autoridad aplicar medidas de seguridad inmediata (Art. 404 y 417 LGS).
            </p>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1220] p-4 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <AlertTriangle className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            Referencia orientativa basada en los rangos de los Arts. 419–422 de la Ley General de Salud y UMA diaria oficial INEGI {DEFAULT_UMA_YEAR} (${DEFAULT_UMA_2026.toFixed(2)} MXN). La autoridad individualiza cada multa conforme al Art. 418 LGS.
          </p>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A] text-sm font-semibold hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A]" aria-hidden="true" />
          <span>Evaluar defensa o reducción de multa</span>
        </a>
      </aside>
    </div>
  );
};

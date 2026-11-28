import React, { useMemo, useState } from 'react';
import { AlertTriangle, MessageCircle, ShieldCheck } from 'lucide-react';
import {
  calculateSatContingency,
  formatMXN,
  formatPercent,
  parsePositiveNumber,
  SAT_FINE_MAX_PERCENT,
  SAT_FINE_MIN_PERCENT,
  SAT_SURCHARGE_MAX_MONTHS,
  SAT_SURCHARGE_MONTHLY_RATE_PERCENT,
} from '../../utils/fiscalCalculator';

export const SatContingencyTab: React.FC = () => {
  const [omittedTaxInput, setOmittedTaxInput] = useState<string>('100000');
  const [monthsLateInput, setMonthsLateInput] = useState<string>('10');

  const omittedTax = parsePositiveNumber(omittedTaxInput);
  const monthsLate = Math.floor(parsePositiveNumber(monthsLateInput));
  const hasValidAmount = omittedTax > 0;

  const result = useMemo(
    () =>
      calculateSatContingency({
        omittedTax,
        monthsLate,
      }),
    [omittedTax, monthsLate]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Columna izquierda: Entradas */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <label
              htmlFor="sat-omitted-tax-input"
              className="block text-sm font-semibold text-slate-900"
            >
              1. Monto del impuesto omitido o determinado (MXN)
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Contribución histórica pendiente de pago (ISR, IVA, retenciones o cuotas).
            </p>
            <div className="mt-2.5 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-mono text-slate-400"
              >
                $
              </span>
              <input
                id="sat-omitted-tax-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="1000"
                placeholder="Ej. 100000"
                value={omittedTaxInput}
                onChange={(e) => setOmittedTaxInput(e.target.value)}
                className="w-full min-h-[46px] rounded-lg border border-slate-300 bg-white pl-8 pr-14 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400"
              >
                MXN
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="sat-months-late-input"
              className="block text-sm font-semibold text-slate-900"
            >
              2. Meses de atraso acumulados
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Tasa de referencia mensual de recargos por mora: {SAT_SURCHARGE_MONTHLY_RATE_PERCENT}% (Art. 21 CFF).
            </p>
            <div className="mt-2.5 relative">
              <input
                id="sat-months-late-input"
                type="number"
                inputMode="numeric"
                min="0"
                max="120"
                step="1"
                placeholder="Ej. 10"
                value={monthsLateInput}
                onChange={(e) => setMonthsLateInput(e.target.value)}
                className="w-full min-h-[46px] rounded-lg border border-slate-300 bg-white px-3.5 pr-16 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400"
              >
                meses
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Escenarios:</span>
              {[
                { label: '3 meses', value: '3' },
                { label: '12 meses', value: '12' },
                { label: '24 meses', value: '24' },
                { label: '36 meses', value: '36' },
              ].map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setMonthsLateInput(preset.value)}
                  className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed space-y-1">
          <p className="font-semibold text-slate-700">Nota sobre actualización por INPC</p>
          <p>
            En liquidaciones reales del SAT, el impuesto histórico primero se actualiza por inflación (INPC) antes de calcular recargos y multas, lo que puede elevar el monto final.
          </p>
        </div>
      </div>

      {/* Columna derecha: Resultado de contingencia */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidAmount ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              Ingresa el monto del impuesto omitido
            </h3>
            <p className="text-sm text-slate-500 max-w-md">
              Indica el importe principal y los meses de atraso para proyectar los recargos y el rango estándar de multas del SAT.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cabecera de contingencia con alerta semafórica */}
            <div className="rounded-lg border border-amber-200 bg-amber-50/75 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>Exposición contingente estimada ante revisión del SAT</span>
                </div>
                <span className="font-mono text-slate-600">Art. 21 y Art. 76 CFF</span>
              </div>

              <div className="mt-4 pt-4 border-t border-amber-900/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-600">
                    Total contingente estimado (Impuesto + Recargos + Multa)
                  </p>
                  <p
                    data-testid="sat-contingency-range"
                    className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight"
                  >
                    {formatMXN(result.totalMinContingency)}{' '}
                    <span className="text-base font-normal text-slate-500">a</span>{' '}
                    {formatMXN(result.totalMaxContingency)}
                  </p>
                </div>
              </div>
            </div>

            {result.cappedAtFiveYears && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed">
                Conforme al Art. 21 del CFF, los recargos por mora se causan hasta por un máximo de{' '}
                <strong className="text-slate-900">{SAT_SURCHARGE_MAX_MONTHS} meses (5 años)</strong>; el cálculo de recargos se topó a ese límite legal.
              </div>
            )}

            {/* Desglose cuantitativo equilibrado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
                <p className="text-xs font-medium text-slate-500">Impuesto histórico omitido</p>
                <p className="font-mono tabular-nums text-xl font-semibold text-slate-900">
                  {formatMXN(result.omittedTax)}
                </p>
                <p className="text-xs text-slate-500">Base principal orientativa</p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
                <p className="text-xs font-medium text-slate-500">Recargos acumulados</p>
                <p
                  data-testid="sat-surcharges-amount"
                  className="font-mono tabular-nums text-xl font-semibold text-amber-800"
                >
                  {formatMXN(result.surchargesAmount)}
                </p>
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  {formatPercent(result.accumulatedSurchargeRatePercent)} ({result.effectiveMonthsForSurcharges} meses × {SAT_SURCHARGE_MONTHLY_RATE_PERCENT}%)
                </p>
              </div>

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Rango de multa fiscal estándar ({SAT_FINE_MIN_PERCENT}% a {SAT_FINE_MAX_PERCENT}%)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Multa de fondo por omisión de contribuciones (Art. 76 CFF)
                  </p>
                </div>
                <p
                  data-testid="sat-fine-range"
                  className="font-mono tabular-nums text-xl font-semibold text-red-700 whitespace-nowrap"
                >
                  {formatMXN(result.fineMinAmount)} – {formatMXN(result.fineMaxAmount)}
                </p>
              </div>
            </div>

            {/* Nota de valor: Reducción de multas Art. 74 CFF y medios de defensa */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-[#9A7A3A] shrink-0" aria-hidden="true" />
                <span>Estrategias legales para reducir o eliminar multas</span>
              </div>
              <p>
                Una contingencia determinada por el SAT no necesariamente debe pagarse íntegra. Existen beneficios legales como la{' '}
                <strong className="text-slate-900">reducción de multas hasta en un 100% (Art. 74 del CFF)</strong>, el{' '}
                <strong className="text-slate-900">cumplimiento espontáneo sin multa (Art. 73 del CFF)</strong> antes de que medie requerimiento, así como acuerdos conclusivos ante PRODECON y medios de defensa (Recurso de Revocación o Juicio de Nulidad ante TFJA) que pueden disminuir drásticamente el impacto patrimonial.
              </p>
            </div>

            {/* CTA WhatsApp */}
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="sat-whatsapp-cta"
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] shrink-0" aria-hidden="true" />
              <span>Solicitar defensa o reducción de multas por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

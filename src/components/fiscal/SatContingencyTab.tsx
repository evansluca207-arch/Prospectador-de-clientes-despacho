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
      <div className="lg:col-span-5 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <label
              htmlFor="sat-omitted-tax-input"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              1. Monto del impuesto omitido o determinado (MXN)
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Contribución histórica pendiente de pago (ISR, IVA, retenciones o cuotas).
            </p>
            <div className="mt-2.5 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14.5px] font-mono text-[#6B7280] dark:text-[#64748B]"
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
                className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] pl-8 pr-14 py-2.5 text-[15px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[12px] font-mono text-[#6B7280] dark:text-[#64748B]"
              >
                MXN
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="sat-months-late-input"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              2. Meses de atraso acumulados
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Tasa de referencia mensual de recargos por mora: {SAT_SURCHARGE_MONTHLY_RATE_PERCENT}% (Art. 11 LIF 2026 / Art. 21 CFF).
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
                className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 pr-16 py-2.5 text-[15px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[12.5px] font-mono text-[#6B7280] dark:text-[#64748B]"
              >
                meses
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF]">Escenarios:</span>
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
                  className="min-h-[34px] px-3 py-1 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[13px] font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059] hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B] text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed space-y-1">
          <p className="font-semibold text-[#111827] dark:text-[#F3F0E8]">Nota sobre actualización por INPC</p>
          <p>
            En liquidaciones reales del SAT, el impuesto histórico primero se actualiza por inflación (INPC) antes de calcular recargos y multas, lo que puede elevar el monto final.
          </p>
        </div>
      </div>

      {/* Columna derecha: Resultado de contingencia */}
      <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidAmount ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F3F0E8]">
              Ingresa el monto del impuesto omitido
            </h3>
            <p className="text-[14.5px] text-[#5B6270] dark:text-[#9CA3AF] max-w-md leading-relaxed">
              Indica el importe principal y los meses de atraso para proyectar los recargos y el rango estándar de multas del SAT.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cabecera de contingencia con alerta semafórica */}
            <div className="rounded-md border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/75 dark:bg-amber-950/25 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  <span>Exposición contingente estimada ante revisión del SAT</span>
                </div>
                <span className="font-mono text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1]">Art. 21 y Art. 76 CFF</span>
              </div>

              <div className="mt-5 pt-5 border-t border-amber-900/10 dark:border-amber-400/20">
                <p className="text-[13px] text-[#4B5563] dark:text-[#CBD5E1]">
                  Total contingente estimado (Impuesto + Recargos + Multa)
                </p>
                <p
                  data-testid="sat-contingency-range"
                  className="mt-1.5 font-mono tabular-nums text-2xl sm:text-[2rem] font-semibold text-[#111827] dark:text-white tracking-tight leading-tight"
                >
                  {formatMXN(result.totalMinContingency)}{' '}
                  <span className="text-[16px] font-sans font-normal text-[#5B6270] dark:text-[#9CA3AF]">a</span>{' '}
                  {formatMXN(result.totalMaxContingency)}
                </p>
              </div>
            </div>

            {result.cappedAtFiveYears && (
              <div className="rounded-md bg-[#F6F4EF]/85 dark:bg-[#0B111E]/75 px-4 py-3.5 text-[13.5px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed">
                Conforme al Art. 21 del CFF, los recargos por mora se causan hasta por un máximo de{' '}
                <strong className="text-[#111827] dark:text-white">{SAT_SURCHARGE_MAX_MONTHS} meses (5 años)</strong>; el cálculo de recargos se topó a ese límite legal.
              </div>
            )}

            {/* Desglose cuantitativo con filetes */}
            <div className="divide-y divide-[#ECE7DC] dark:divide-[#1E293B] border-y border-[#E4DFD4] dark:border-[#1E293B]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5">
                <div className="space-y-1">
                  <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Impuesto histórico omitido</p>
                  <p className="font-mono tabular-nums text-[1.4rem] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                    {formatMXN(result.omittedTax)}
                  </p>
                  <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Base principal orientativa</p>
                </div>

                <div className="space-y-1">
                  <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Recargos acumulados</p>
                  <p
                    data-testid="sat-surcharges-amount"
                    className="font-mono tabular-nums text-[1.4rem] font-semibold text-amber-800 dark:text-amber-300"
                  >
                    {formatMXN(result.surchargesAmount)}
                  </p>
                  <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] font-mono tabular-nums">
                    {formatPercent(result.accumulatedSurchargeRatePercent)} ({result.effectiveMonthsForSurcharges} meses × {SAT_SURCHARGE_MONTHLY_RATE_PERCENT}%)
                  </p>
                </div>
              </div>

              <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                    Rango de multa fiscal estándar ({SAT_FINE_MIN_PERCENT}% a {SAT_FINE_MAX_PERCENT}%)
                  </p>
                  <p className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF] mt-0.5">
                    Multa de fondo por omisión de contribuciones (Art. 76 CFF)
                  </p>
                </div>
                <p
                  data-testid="sat-fine-range"
                  className="font-mono tabular-nums text-[1.35rem] font-semibold text-red-700 dark:text-red-400 whitespace-nowrap"
                >
                  {formatMXN(result.fineMinAmount)} – {formatMXN(result.fineMaxAmount)}
                </p>
              </div>
            </div>

            {/* Nota de valor: Reducción de multas Art. 74 CFF */}
            <div className="rounded-md bg-[#F6F4EF]/85 dark:bg-[#0B111E]/75 p-5 space-y-2 text-[13.5px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed">
              <div className="flex items-center gap-2 font-semibold text-[#111827] dark:text-[#F3F0E8]">
                <ShieldCheck className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0" aria-hidden="true" />
                <span>Estrategias legales para reducir o eliminar multas</span>
              </div>
              <p>
                Una contingencia determinada por el SAT no necesariamente debe pagarse íntegra. Existen beneficios legales como la{' '}
                <strong className="text-[#111827] dark:text-white">reducción de multas hasta en un 100% (Art. 74 del CFF)</strong>, el{' '}
                <strong className="text-[#111827] dark:text-white">cumplimiento espontáneo sin multa (Art. 73 del CFF)</strong> antes de que medie requerimiento, así como acuerdos conclusivos ante PRODECON y medios de defensa (Recurso de Revocación o Juicio de Nulidad ante TFJA) que pueden disminuir drásticamente el impacto patrimonial.
              </p>
            </div>

            {/* CTA WhatsApp */}
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="sat-whatsapp-cta"
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] px-5 py-3 text-[14.5px] font-semibold text-[#F9F7F2] dark:text-[#090E19] hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19] shrink-0" aria-hidden="true" />
              <span>Solicitar defensa o reducción de multas por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

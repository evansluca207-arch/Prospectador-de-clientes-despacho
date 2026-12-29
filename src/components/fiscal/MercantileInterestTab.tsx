import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, MessageCircle, Scale, ShieldAlert } from 'lucide-react';
import {
  calculateMercantileInterest,
  formatMXN,
  formatPercent,
  parsePositiveNumber,
} from '../../utils/fiscalCalculator';

export const MercantileInterestTab: React.FC = () => {
  const [principalInput, setPrincipalInput] = useState<string>('250000');
  const [monthlyRateInput, setMonthlyRateInput] = useState<string>('4.5');
  const [monthsLateInput, setMonthsLateInput] = useState<string>('12');

  const principal = parsePositiveNumber(principalInput);
  const monthlyRatePercent = parsePositiveNumber(monthlyRateInput);
  const monthsLate = parsePositiveNumber(monthsLateInput);
  const hasValidPrincipal = principal > 0;

  const result = useMemo(
    () =>
      calculateMercantileInterest({
        principal,
        monthlyRatePercent,
        monthsLate,
      }),
    [principal, monthlyRatePercent, monthsLate]
  );

  const usuryBanner =
    result.usuryRiskLevel === 'usura_probable'
      ? {
          surface: 'border-red-200/80 bg-red-50/75 dark:border-red-900/50 dark:bg-red-950/30',
          titleColor: 'text-red-900 dark:text-red-300',
          icon: ShieldAlert,
        }
      : result.usuryRiskLevel === 'atencion'
      ? {
          surface: 'border-amber-200/80 bg-amber-50/75 dark:border-amber-900/50 dark:bg-amber-950/25',
          titleColor: 'text-amber-900 dark:text-amber-300',
          icon: AlertTriangle,
        }
      : {
          surface: 'border-emerald-200/80 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/25',
          titleColor: 'text-emerald-900 dark:text-emerald-300',
          icon: CheckCircle2,
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Columna izquierda: Entradas */}
      <div className="lg:col-span-5 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <label
              htmlFor="mercantile-principal-input"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              1. Capital adeudado (MXN)
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Suerte principal documentada en pagaré, factura mercantil, contrato o crédito comercial.
            </p>
            <div className="mt-2.5 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14.5px] font-mono text-[#6B7280] dark:text-[#64748B]"
              >
                $
              </span>
              <input
                id="mercantile-principal-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="1000"
                placeholder="Ej. 250000"
                value={principalInput}
                onChange={(e) => setPrincipalInput(e.target.value)}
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
              htmlFor="mercantile-rate-input"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              2. Tasa de interés moratorio mensual (%)
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Si el título no pacta tasa moratoria, el interés legal mercantil es del 6% anual (0.5% mensual, Art. 362 Código de Comercio).
            </p>
            <div className="mt-2.5 relative">
              <input
                id="mercantile-rate-input"
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                step="0.25"
                placeholder="Ej. 4.5"
                value={monthlyRateInput}
                onChange={(e) => setMonthlyRateInput(e.target.value)}
                className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 pr-20 py-2.5 text-[15px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[12px] font-mono text-[#6B7280] dark:text-[#64748B]"
              >
                % / mes
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF]">Tasas comunes:</span>
              {[
                { label: '0.5% Legal', value: '0.5' },
                { label: '3% Pagaré', value: '3' },
                { label: '5% Comercial', value: '5' },
                { label: '8% Alta', value: '8' },
              ].map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setMonthlyRateInput(preset.value)}
                  className="min-h-[34px] px-3 py-1 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[13px] font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059] hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="mercantile-months-input"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              3. Meses de retraso
            </label>
            <div className="mt-2 relative">
              <input
                id="mercantile-months-input"
                type="number"
                inputMode="decimal"
                min="0"
                max="240"
                step="1"
                placeholder="Ej. 12"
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
          </div>
        </div>

        <div className="pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B] text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
          Cálculo bajo interés moratorio simple mensual (sin capitalización de intereses o anatocismo).
        </div>
      </div>

      {/* Columna derecha: Resultado mercantil y criterio de usura */}
      <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidPrincipal ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F3F0E8]">
              Ingresa el capital adeudado para calcular el monto exigible
            </h3>
            <p className="text-[14.5px] text-[#5B6270] dark:text-[#9CA3AF] max-w-md leading-relaxed">
              Captura el capital del pagaré, factura o crédito mercantil junto con la tasa moratoria mensual y los meses vencidos.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tarjeta principal de total exigible */}
            <div className="rounded-md bg-[#0E1525] dark:bg-[#080C15] border border-[#1E293B] text-white p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#CBD5E1]">
                <span className="font-medium text-[#D8B978]">
                  Liquidación orientativa · Materia Mercantil y Civil
                </span>
                <span className="font-mono tabular-nums">
                  Tasa anualizada: {formatPercent(result.annualizedRatePercent)}
                </span>
              </div>

              <div className="mt-5 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-[13px] text-[#CBD5E1]">Total exigible estimado (Capital + Intereses)</p>
                  <p
                    data-testid="mercantile-total-payable"
                    className="mt-1.5 font-mono tabular-nums text-3xl sm:text-[2.4rem] font-semibold tracking-tight leading-none text-white"
                  >
                    {formatMXN(result.totalPayable)}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-[13px] text-[#CBD5E1]">Interés moratorio acumulado</p>
                  <p
                    data-testid="mercantile-accrued-interest"
                    className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#D8B978]"
                  >
                    {formatMXN(result.accruedInterest)}
                  </p>
                </div>
              </div>
            </div>

            {/* Desglose en 3 columnas con filetes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[#E4DFD4] dark:border-[#1E293B]">
              <div className="space-y-1">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Suerte principal</p>
                <p className="font-mono tabular-nums text-[1.35rem] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                  {formatMXN(result.principal)}
                </p>
                <p className="text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">Capital original adeudado</p>
              </div>

              <div className="space-y-1">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Interés acumulado</p>
                <p className="font-mono tabular-nums text-[1.35rem] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                  {formatMXN(result.accruedInterest)}
                </p>
                <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] font-mono tabular-nums">
                  {formatPercent(result.interestToPrincipalRatioPercent)} sobre el capital
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Tasa anual equivalente</p>
                <p className="font-mono tabular-nums text-[1.35rem] font-semibold text-[#856526] dark:text-[#D8B978]">
                  {formatPercent(result.annualizedRatePercent)}
                </p>
                <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] font-mono tabular-nums">
                  {formatPercent(result.monthlyRatePercent)} mensual × 12
                </p>
              </div>
            </div>

            {/* Nota sobre límite de usura en criterios judiciales mexicanos */}
            <div className={`rounded-md border p-5 space-y-2 text-[13.5px] leading-relaxed ${usuryBanner.surface}`}>
              <div className={`flex items-center gap-2 font-semibold ${usuryBanner.titleColor}`}>
                <usuryBanner.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Límite de usura (SCJN): {result.usuryRiskLabel}</span>
              </div>
              <p className="text-[#374151] dark:text-[#E5E7EB]">{result.usuryNote}</p>
              <p className="text-[#4B5563] dark:text-[#CBD5E1] flex items-start gap-2 pt-1">
                <Scale className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Aplicable tanto para estructurar una demanda de cobro ejecutivo mercantil como para defenderse de intereses excesivos.
                </span>
              </p>
            </div>

            {/* CTA WhatsApp */}
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="mercantile-whatsapp-cta"
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] px-5 py-3 text-[14.5px] font-semibold text-[#F9F7F2] dark:text-[#090E19] hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19] shrink-0" aria-hidden="true" />
              <span>Solicitar asesoría para cobro o defensa por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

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
          surface: 'border-red-200 bg-red-50/75 dark:border-red-900/60 dark:bg-red-950/35',
          titleColor: 'text-red-800 dark:text-red-300',
          icon: ShieldAlert,
        }
      : result.usuryRiskLevel === 'atencion'
      ? {
          surface: 'border-amber-200 bg-amber-50/75 dark:border-amber-900/60 dark:bg-amber-950/35',
          titleColor: 'text-amber-900 dark:text-amber-300',
          icon: AlertTriangle,
        }
      : {
          surface: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30',
          titleColor: 'text-emerald-900 dark:text-emerald-300',
          icon: CheckCircle2,
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Columna izquierda: Entradas */}
      <div className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <label
              htmlFor="mercantile-principal-input"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              1. Capital adeudado (MXN)
            </label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Suerte principal documentada en pagaré, factura mercantil, contrato o crédito comercial.
            </p>
            <div className="mt-2.5 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-mono text-slate-400 dark:text-slate-500"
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
                className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] pl-8 pr-14 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
              >
                MXN
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="mercantile-rate-input"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              2. Tasa de interés moratorio mensual (%)
            </label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
                className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 pr-20 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
              >
                % / mes
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Tasas comunes:</span>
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
                  className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="mercantile-months-input"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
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
                className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 pr-16 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
              >
                meses
              </span>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Cálculo bajo interés moratorio simple mensual (sin capitalización de intereses o anatocismo).
        </div>
      </div>

      {/* Columna derecha: Resultado mercantil y criterio de usura */}
      <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidPrincipal ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Ingresa el capital adeudado para calcular el monto exigible
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
              Captura el capital del pagaré, factura o crédito mercantil junto con la tasa moratoria mensual y los meses vencidos.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tarjeta principal de total exigible */}
            <div className="rounded-lg bg-[#0F172A] dark:bg-[#0B1220] dark:border dark:border-[#C5A059]/30 text-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-medium text-[#D9BA78]">
                  Liquidación orientativa · Materia Mercantil y Civil
                </span>
                <span className="font-mono tabular-nums">
                  Tasa anualizada: {formatPercent(result.annualizedRatePercent)}
                </span>
              </div>

              <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-300">Total exigible estimado (Capital + Intereses)</p>
                  <p
                    data-testid="mercantile-total-payable"
                    className="mt-1 font-mono tabular-nums text-3xl sm:text-4xl font-semibold tracking-tight text-white"
                  >
                    {formatMXN(result.totalPayable)}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs text-slate-300">Interés moratorio acumulado</p>
                  <p
                    data-testid="mercantile-accrued-interest"
                    className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#D9BA78]"
                  >
                    {formatMXN(result.accruedInterest)}
                  </p>
                </div>
              </div>
            </div>

            {/* Desglose en 3 columnas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Suerte principal</p>
                <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {formatMXN(result.principal)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Capital original adeudado</p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Interés acumulado</p>
                <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {formatMXN(result.accruedInterest)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                  {formatPercent(result.interestToPrincipalRatioPercent)} sobre el capital
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tasa anual equivalente</p>
                <p className="font-mono tabular-nums text-lg font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
                  {formatPercent(result.annualizedRatePercent)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                  {formatPercent(result.monthlyRatePercent)} mensual × 12
                </p>
              </div>
            </div>

            {/* Nota sobre límite de usura en criterios judiciales mexicanos */}
            <div className={`rounded-lg border p-4 sm:p-5 space-y-2 text-xs leading-relaxed ${usuryBanner.surface}`}>
              <div className={`flex items-center gap-2 text-sm font-semibold ${usuryBanner.titleColor}`}>
                <usuryBanner.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Límite de usura (SCJN): {result.usuryRiskLabel}</span>
              </div>
              <p className="text-slate-700 dark:text-slate-200">{result.usuryNote}</p>
              <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5 pt-1">
                <Scale className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0" aria-hidden="true" />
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
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] px-5 py-3 text-sm font-semibold text-white dark:text-[#0F172A] hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A] shrink-0" aria-hidden="true" />
              <span>Solicitar asesoría para cobro o defensa por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

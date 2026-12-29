import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileText,
  Info,
  MessageCircle,
  User,
} from 'lucide-react';
import {
  AmountInputMode,
  calculateTaxEstimation,
  ClientType,
  formatMXN,
  formatPercent,
  getIvaOptionById,
  getTaxRegimeById,
  IEPS_PRESETS,
  IepsPresetId,
  IVA_OPTIONS,
  IvaRateOption,
  OPERATION_TYPES,
  OperationType,
  parsePositiveNumber,
  TAX_REGIMES,
  TaxRegimeId,
} from '../../utils/fiscalCalculator';

export const TaxRegimeTab: React.FC = () => {
  const [regimeId, setRegimeId] = useState<TaxRegimeId>('resico_pf');
  const [clientType, setClientType] = useState<ClientType>('pf_publico');
  const [operationType, setOperationType] = useState<OperationType>('servicios_arrendamiento');
  const [amountInputMode, setAmountInputMode] = useState<AmountInputMode>('subtotal');
  const [incomeInput, setIncomeInput] = useState<string>('120000');
  const [expensesInput, setExpensesInput] = useState<string>('45000');
  const [ivaOption, setIvaOption] = useState<IvaRateOption>('16');
  const [applyIeps, setApplyIeps] = useState<boolean>(false);
  const [iepsPreset, setIepsPreset] = useState<IepsPresetId>('8');
  const [customIepsInput, setCustomIepsInput] = useState<string>('10');
  const [legalExplanationOpen, setLegalExplanationOpen] = useState<boolean>(false);

  const selectedRegime = useMemo(() => getTaxRegimeById(regimeId), [regimeId]);
  const selectedIva = useMemo(() => getIvaOptionById(ivaOption), [ivaOption]);
  const selectedOperation = useMemo(
    () => OPERATION_TYPES.find((op) => op.id === operationType) ?? OPERATION_TYPES[0],
    [operationType]
  );
  const selectedIepsPreset = useMemo(
    () => IEPS_PRESETS.find((p) => p.id === iepsPreset) ?? IEPS_PRESETS[0],
    [iepsPreset]
  );

  const monthlyIncome = parsePositiveNumber(incomeInput);
  const monthlyExpenses = parsePositiveNumber(expensesInput);
  const iepsRatePercent =
    iepsPreset === 'custom'
      ? parsePositiveNumber(customIepsInput)
      : selectedIepsPreset.rate ?? 0;

  const hasValidIncome = monthlyIncome > 0;

  const result = useMemo(
    () =>
      calculateTaxEstimation({
        regimeId,
        monthlyIncome,
        monthlyExpenses,
        ivaOption,
        applyIeps,
        iepsRatePercent,
        clientType,
        operationType,
        amountInputMode,
      }),
    [
      regimeId,
      monthlyIncome,
      monthlyExpenses,
      ivaOption,
      applyIeps,
      iepsRatePercent,
      clientType,
      operationType,
      amountInputMode,
    ]
  );

  const incomePresets = [
    { label: '$25,000', value: '25000' },
    { label: '$80,000', value: '80000' },
    { label: '$250,000', value: '250000' },
  ];

  const satStatusLabel =
    result.satBalanceStatus === 'saldo_a_favor'
      ? 'Saldo a Favor / $0.00 a pagar al SAT'
      : result.satBalanceStatus === 'cero'
      ? '$0.00 a pagar al SAT'
      : 'Impuesto a Cargo estimado ante el SAT';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Columna izquierda: Parámetros */}
      <div className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* 1. Selector de Régimen Fiscal */}
          <div>
            <label
              htmlFor="fiscal-regime-select"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              1. Régimen Fiscal del Contribuyente
            </label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Selecciona cómo tributas actualmente ante el SAT para aplicar la tarifa o tasa vigente.
            </p>
            <select
              id="fiscal-regime-select"
              value={regimeId}
              onChange={(e) => setRegimeId(e.target.value as TaxRegimeId)}
              className="mt-2.5 w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
            >
              {TAX_REGIMES.map((regime) => (
                <option key={regime.id} value={regime.id}>
                  {regime.name}
                </option>
              ))}
            </select>
          </div>

          {/* 1B. Selector de Tipo de Cliente (solo Persona Física: RESICO PF o PFAE) */}
          {selectedRegime.isPersonaFisica && (
            <div className="space-y-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4">
              <div>
                <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                  ¿A quién le facturas?
                </span>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Facturar a una Persona Moral activa retenciones obligatorias de ISR e IVA en el CFDI.
                </p>
                <div
                  role="radiogroup"
                  aria-label="¿A quién le facturas?"
                  className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={clientType === 'pf_publico'}
                    onClick={() => setClientType('pf_publico')}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                      clientType === 'pf_publico'
                        ? 'border-[#0F172A] dark:border-[#C5A059] bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Persona Física / Público</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={clientType === 'pm_empresa'}
                    onClick={() => setClientType('pm_empresa')}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                      clientType === 'pm_empresa'
                        ? 'border-[#0F172A] dark:border-[#C5A059] bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1220] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Building2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        clientType === 'pm_empresa' ? 'text-[#C5A059] dark:text-[#0F172A]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">Persona Moral (Empresa)</span>
                  </button>
                </div>
              </div>

              {/* Selector de Tipo de Operación (solo si factura a Persona Moral) */}
              {clientType === 'pm_empresa' && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                  <label
                    htmlFor="fiscal-operation-select"
                    className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Tipo de operación facturada a la empresa
                  </label>
                  <select
                    id="fiscal-operation-select"
                    value={operationType}
                    onChange={(e) => setOperationType(e.target.value as OperationType)}
                    className="mt-2 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                  >
                    {OPERATION_TYPES.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedOperation.description}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 2. Selector de Modo de Captura + Campo de monto */}
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                El monto que ingreso es:
              </span>
              <div
                role="radiogroup"
                aria-label="El monto que ingreso es"
                className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={amountInputMode === 'subtotal'}
                  onClick={() => setAmountInputMode('subtotal')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    amountInputMode === 'subtotal'
                      ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white shadow-xs dark:ring-1 dark:ring-[#C5A059]/50'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Importe Base (Subtotal)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={amountInputMode === 'net_bank'}
                  onClick={() => setAmountInputMode('net_bank')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    amountInputMode === 'net_bank'
                      ? 'bg-[#0F172A] dark:bg-[#1E293B] text-white shadow-xs dark:ring-1 dark:ring-[#C5A059]/50'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Total Neto a Recibir en Banco
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="fiscal-income-input"
                className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                2.{' '}
                {amountInputMode === 'net_bank'
                  ? 'Monto libre que deseas recibir en banco (MXN)'
                  : 'Ingresos / Subtotal base (MXN)'}
              </label>
              <div className="mt-2 relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-mono text-slate-400 dark:text-slate-500"
                >
                  $
                </span>
                <input
                  id="fiscal-income-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  placeholder={amountInputMode === 'net_bank' ? 'Ej. 50000' : 'Ej. 120000'}
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                  className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] pl-8 pr-14 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
                >
                  MXN
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Montos rápidos:</span>
                {incomePresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setIncomeInput(preset.value)}
                    className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Gastos deducibles mensuales */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="fiscal-expenses-input"
                className={`block text-sm font-semibold ${
                  selectedRegime.allowsIsrDeductions ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                3. Gastos deducibles mensuales (MXN)
              </label>
              {!selectedRegime.allowsIsrDeductions && (
                <span className="text-xs font-medium text-[#9A7A3A] dark:text-[#D9BA78]">
                  No aplica en RESICO PF
                </span>
              )}
            </div>
            <div className="mt-2 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-mono text-slate-400 dark:text-slate-500"
              >
                $
              </span>
              <input
                id="fiscal-expenses-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="100"
                disabled={!selectedRegime.allowsIsrDeductions}
                placeholder={
                  selectedRegime.allowsIsrDeductions ? 'Ej. 45000' : 'Deshabilitado para ISR'
                }
                value={selectedRegime.allowsIsrDeductions ? expensesInput : ''}
                onChange={(e) => setExpensesInput(e.target.value)}
                className="w-full min-h-[46px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] pl-8 pr-14 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
              >
                MXN
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {selectedRegime.allowsIsrDeductions
                ? 'Deducciones autorizadas con CFDI y método de pago bancarizado; también acreditan el IVA del periodo.'
                : 'En RESICO Persona Física el ISR se calcula directamente sobre ingresos brutos cobrados (sin restar deducciones). Conserva tus CFDI de gastos para acreditar IVA.'}
            </p>
          </div>

          {/* 4. Selector de IVA */}
          <div>
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              4. Tasa de IVA aplicable
            </span>
            <div
              role="radiogroup"
              aria-label="Tasa de IVA aplicable"
              className="mt-2.5 grid grid-cols-3 gap-2"
            >
              {IVA_OPTIONS.map((opt) => {
                const active = ivaOption === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setIvaOption(opt.id)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0F172A] dark:border-[#C5A059] bg-[#0F172A] dark:bg-[#C5A059] text-white dark:text-[#0F172A]'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
            {selectedIva.note && (
              <div className="mt-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectedIva.note}</span>
              </div>
            )}
          </div>

          {/* 5. Switch opcional IEPS */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="ieps-switch"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  ¿Aplica IEPS?
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Impuesto Especial sobre Producción y Servicios (alimentos, bebidas, combustibles).
                </p>
              </div>
              <button
                id="ieps-switch"
                type="button"
                role="switch"
                aria-checked={applyIeps}
                onClick={() => setApplyIeps((prev) => !prev)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                  applyIeps ? 'bg-[#0F172A] dark:bg-[#C5A059]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span className="sr-only">Activar cálculo de IEPS</span>
                <span
                  aria-hidden="true"
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    applyIeps ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {applyIeps && (
              <div className="space-y-3 pt-1">
                <div>
                  <label
                    htmlFor="ieps-rate-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Categoría o tasa de IEPS
                  </label>
                  <select
                    id="ieps-rate-select"
                    value={iepsPreset}
                    onChange={(e) => setIepsPreset(e.target.value as IepsPresetId)}
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                  >
                    {IEPS_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {selectedIepsPreset.detail}
                  </p>
                </div>

                {iepsPreset === 'custom' && (
                  <div>
                    <label
                      htmlFor="ieps-custom-rate"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Tasa IEPS personalizada (%)
                    </label>
                    <div className="mt-1.5 relative">
                      <input
                        id="ieps-custom-rate"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="500"
                        step="0.5"
                        value={customIepsInput}
                        onChange={(e) => setCustomIepsInput(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1220] px-3.5 pr-10 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-[#0F172A] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-mono text-slate-400 dark:text-slate-500"
                      >
                        %
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Columna derecha: Panel de resultados */}
      <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidIncome ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Ingresa tus ingresos mensuales para estimar impuestos
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
              Captura un monto mayor a cero en pesos mexicanos (MXN) para ver el desglose estimado de ISR, IVA, IEPS, retenciones CFDI y tasa efectiva.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Total estimado a pagar al SAT */}
            <div className="rounded-lg bg-[#0F172A] dark:bg-[#0B1220] dark:border dark:border-[#C5A059]/30 text-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-medium text-[#D9BA78]">
                  {result.regime.name}
                  {result.cfdi.active ? ' · Factura a Persona Moral' : ''}
                </span>
                <span className="font-mono tabular-nums">
                  Base ISR: {formatMXN(result.taxableBase)}
                </span>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-white/10">
                <div>
                  <p
                    data-testid="tax-sat-status-label"
                    className="text-xs text-slate-300 flex items-center gap-1.5"
                  >
                    {result.satBalanceStatus === 'saldo_a_favor' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    )}
                    <span>{satStatusLabel}</span>
                  </p>
                  <p
                    data-testid="tax-total-estimated"
                    className="mt-1 font-mono tabular-nums text-3xl sm:text-4xl font-semibold tracking-tight text-white"
                  >
                    {formatMXN(result.totalEstimatedTax)}
                  </p>
                  {result.totalCreditBalance > 0 && (
                    <p
                      data-testid="tax-credit-balance-note"
                      className="mt-1.5 text-xs text-emerald-300 font-mono tabular-nums"
                    >
                      Saldo a favor acumulado: {formatMXN(result.totalCreditBalance)} (ISR{' '}
                      {formatMXN(result.isrCreditBalance)} · IVA {formatMXN(result.ivaCreditBalance)})
                    </p>
                  )}
                </div>

                <div className="sm:text-right">
                  <p className="text-xs text-slate-300">
                    {result.cfdi.active ? 'Pago neto SAT s/ ingresos' : 'Carga fiscal efectiva'}
                  </p>
                  <p
                    data-testid="tax-effective-rate"
                    className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#D9BA78]"
                  >
                    {formatPercent(result.effectiveTotalRatePercent)}
                  </p>
                </div>
              </div>
            </div>

            {/* PANEL: Desglose de Factura (CFDI) y Retenciones (visible en factura a Persona Moral o en modo cálculo inverso) */}
            {result.cfdi.showCard && (
              <div
                data-testid="cfdi-withholding-card"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-white dark:bg-[#0B1220] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <FileText className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0" aria-hidden="true" />
                    <span>
                      {result.cfdi.active
                        ? 'Desglose de Factura (CFDI) y Retenciones'
                        : 'Desglose de Factura (CFDI)'}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {result.cfdi.isReverseCalculated
                      ? `Cálculo inverso · Factor ${result.cfdi.netFactor.toFixed(6)}`
                      : selectedOperation.shortLabel}
                  </span>
                </div>

                <div className="px-5 py-4 divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm">
                  <div
                    data-testid="cfdi-subtotal-row"
                    className={
                      result.cfdi.isReverseCalculated
                        ? 'py-2.5 -mx-2 px-2 rounded-md bg-[#C5A059]/12 dark:bg-[#C5A059]/15 border border-[#C5A059]/35 flex flex-wrap items-center justify-between gap-2'
                        : 'py-2 flex items-center justify-between gap-4'
                    }
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span
                        className={
                          result.cfdi.isReverseCalculated
                            ? 'font-semibold text-[#0F172A] dark:text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        (+) Subtotal a facturar
                      </span>
                      {result.cfdi.isReverseCalculated && (
                        <span
                          data-testid="cfdi-reverse-subtotal-label"
                          className="text-xs font-semibold text-[#9A7A3A] dark:text-[#D9BA78]"
                        >
                          · Monto a poner en tu factura
                        </span>
                      )}
                    </div>
                    <span
                      data-testid="cfdi-subtotal-amount"
                      className={`font-mono tabular-nums ${
                        result.cfdi.isReverseCalculated
                          ? 'text-base font-bold text-[#0F172A] dark:text-white'
                          : 'font-medium text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatMXN(result.cfdi.subtotal)}
                    </span>
                  </div>

                  <div className="py-2 flex items-center justify-between gap-4">
                    <span className="text-slate-600 dark:text-slate-300">
                      (+) IVA Trasladado ({result.ivaRatePercent}%)
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatMXN(result.cfdi.ivaTrasladado)}
                    </span>
                  </div>

                  {result.iepsEnabled && (
                    <div className="py-2 flex items-center justify-between gap-4">
                      <span className="text-slate-600 dark:text-slate-300">
                        (+) IEPS ({formatPercent(result.iepsRatePercent, 1)})
                      </span>
                      <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {formatMXN(result.cfdi.iepsAmount)}
                      </span>
                    </div>
                  )}

                  {result.cfdi.active && (
                    <>
                      <div className="py-2 flex items-center justify-between gap-4">
                        <span className="text-slate-700 dark:text-slate-200">
                          (-) Retención de ISR{' '}
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            ({result.cfdi.isrRetentionLabel})
                          </span>
                        </span>
                        <span
                          data-testid="cfdi-isr-retained"
                          className={`font-mono tabular-nums font-medium ${
                            result.cfdi.isrRetainedAmount > 0 ? 'text-amber-800 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {result.cfdi.isrRetainedAmount > 0
                            ? `-${formatMXN(result.cfdi.isrRetainedAmount)}`
                            : formatMXN(0)}
                        </span>
                      </div>

                      <div className="py-2 flex items-center justify-between gap-4">
                        <span className="text-slate-700 dark:text-slate-200">
                          (-) Retención de IVA{' '}
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            ({result.cfdi.ivaRetentionLabel})
                          </span>
                        </span>
                        <span
                          data-testid="cfdi-iva-retained"
                          className={`font-mono tabular-nums font-medium ${
                            result.cfdi.ivaRetainedAmount > 0 ? 'text-amber-800 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {result.cfdi.ivaRetainedAmount > 0
                            ? `-${formatMXN(result.cfdi.ivaRetainedAmount)}`
                            : formatMXN(0)}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="pt-3 mt-1 flex items-center justify-between gap-4">
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      (=) Total Neto a Recibir en Banco
                    </span>
                    <span
                      data-testid="cfdi-net-bank-total"
                      className="font-mono tabular-nums text-lg font-bold text-[#0F172A] dark:text-[#D9BA78]"
                    >
                      {formatMXN(result.cfdi.netBankTotal)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Alerta límite RESICO PF si aplica */}
            {result.resicoCapWarning && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/35 p-4 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2.5 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{result.resicoCapWarning}</span>
              </div>
            )}

            {/* Tarjetas de desglose mensual ante el SAT */}
            <div
              className={`grid grid-cols-1 ${
                result.iepsEnabled ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              } gap-4`}
            >
              {/* ISR */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {result.cfdi.active ? 'ISR neto a pagar SAT' : 'ISR estimado'}
                </p>
                <p
                  data-testid="tax-isr-amount"
                  className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100"
                >
                  {formatMXN(result.isrPayable)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {result.isrRetained > 0 ? (
                    result.isrCreditBalance > 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        Saldo a favor: {formatMXN(result.isrCreditBalance)} (Causado{' '}
                        {formatMXN(result.isrAmount)} − Retenido {formatMXN(result.isrRetained)})
                      </span>
                    ) : (
                      <span>
                        Causado {formatMXN(result.isrAmount)} − Retenido{' '}
                        {formatMXN(result.isrRetained)}
                      </span>
                    )
                  ) : result.regime.id === 'pfae' ? (
                    <span className="font-mono tabular-nums">
                      Tasa marginal {formatPercent(result.marginalOrNominalRatePercent)} · Efectiva{' '}
                      {formatPercent(result.effectiveIsrRatePercent)}
                    </span>
                  ) : (
                    <span className="font-mono tabular-nums">
                      Tasa {formatPercent(result.marginalOrNominalRatePercent)} · Efectiva{' '}
                      {formatPercent(result.effectiveIsrRatePercent)}
                    </span>
                  )}
                </p>
              </div>

              {/* IVA */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {result.regime.allowsIsrDeductions || result.ivaRetained > 0
                    ? 'IVA neto a pagar SAT'
                    : 'IVA trasladado'}{' '}
                  ({result.ivaRatePercent}%)
                </p>
                <p
                  data-testid="tax-iva-amount"
                  className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100"
                >
                  {formatMXN(result.ivaPayable)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {result.ivaRatePercent === 0 ? (
                    'Operación gravada al 0% o exenta.'
                  ) : result.ivaCreditBalance > 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Saldo a favor: {formatMXN(result.ivaCreditBalance)}
                      {result.ivaRetained > 0
                        ? ` (Incluye −${formatMXN(result.ivaRetained)} retenido)`
                        : ''}
                    </span>
                  ) : result.ivaRetained > 0 ? (
                    <span>
                      Trasladado {formatMXN(result.ivaTrasladado)}
                      {result.ivaAcreditable > 0
                        ? ` − Acreditable ${formatMXN(result.ivaAcreditable)}`
                        : ''}{' '}
                      − Retenido {formatMXN(result.ivaRetained)}
                    </span>
                  ) : result.regime.allowsIsrDeductions ? (
                    <span>
                      Trasladado {formatMXN(result.ivaTrasladado)} − Acreditable{' '}
                      {formatMXN(result.ivaAcreditable)}
                    </span>
                  ) : (
                    'Antes de restar IVA acreditable de tus gastos facturados.'
                  )}
                </p>
              </div>

              {/* IEPS condicional */}
              {result.iepsEnabled && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    IEPS ({formatPercent(result.iepsRatePercent, 1)})
                  </p>
                  <p
                    data-testid="tax-ieps-amount"
                    className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {formatMXN(result.iepsAmount)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">Aplicado sobre base gravable mensual.</p>
                </div>
              )}

              {/* Tasa efectiva aplicada */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tasa efectiva ISR</p>
                <p className="font-mono tabular-nums text-xl font-semibold text-[#9A7A3A] dark:text-[#D9BA78]">
                  {formatPercent(result.effectiveIsrRatePercent)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                  Pago neto SAT: {formatPercent(result.effectiveTotalRatePercent)} s/ ingresos
                </p>
              </div>
            </div>

            {/* Caja desplegable: Explicación Legal Breve */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] overflow-hidden">
              <button
                type="button"
                aria-expanded={legalExplanationOpen}
                aria-controls="fiscal-legal-explanation"
                onClick={() => setLegalExplanationOpen((prev) => !prev)}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <BookOpen className="w-4 h-4 text-[#9A7A3A] dark:text-[#D9BA78] shrink-0" aria-hidden="true" />
                  <span>Explicación Legal Breve ({result.regime.shortName})</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                    legalExplanationOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {legalExplanationOpen && (
                <div
                  id="fiscal-legal-explanation"
                  className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-2.5"
                >
                  <p>
                    <strong className="text-slate-900 dark:text-white">Funcionamiento: </strong>
                    {result.regime.briefExplanation}
                  </p>
                  <p>
                    <strong className="text-slate-900 dark:text-white">Fundamento general: </strong>
                    {result.regime.legalBasis}.
                  </p>
                  {selectedRegime.isPersonaFisica && (
                    <p>
                      <strong className="text-slate-900 dark:text-white">Retenciones al facturar a Persona Moral: </strong>
                      {result.cfdi.active
                        ? result.cfdi.legalBasisNote
                        : 'Cuando una Persona Física factura a una Persona Moral aplican retenciones obligatorias de ISR (Art. 113-J LISR: 1.25% en RESICO PF; Art. 106 LISR: 10% en servicios profesionales/arrendamiento de PFAE) y de IVA (Art. 1-A LIVA: 2/3 del IVA en servicios/arrendamiento o 4% en autotransporte). Las retenciones mal calculadas en el CFDI provocan rechazos de pago o diferencias ante el SAT.'}
                    </p>
                  )}
                  <p>
                    <strong className="text-slate-900 dark:text-white">Límites y riesgos clave: </strong>
                    {result.regime.limitsAndRisks}
                  </p>
                </div>
              )}
            </div>

            {/* Botón principal de WhatsApp */}
            <a
              href={result.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="tax-whatsapp-cta"
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0F172A] dark:bg-[#C5A059] px-5 py-3 text-sm font-semibold text-white dark:text-[#0F172A] hover:bg-slate-800 dark:hover:bg-[#D5B26B] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#0F172A] shrink-0" aria-hidden="true" />
              <span>Revisar planeación fiscal por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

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
      <div className="lg:col-span-5 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* 1. Selector de Régimen Fiscal */}
          <div>
            <label
              htmlFor="fiscal-regime-select"
              className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
            >
              1. Régimen Fiscal del Contribuyente
            </label>
            <p className="mt-1 text-[13.5px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              Selecciona cómo tributas actualmente ante el SAT para aplicar la tarifa o tasa vigente.
            </p>
            <select
              id="fiscal-regime-select"
              value={regimeId}
              onChange={(e) => setRegimeId(e.target.value as TaxRegimeId)}
              className="mt-2.5 w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 py-2.5 text-[14.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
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
            <div className="space-y-4 pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B]">
              <div>
                <span className="block text-[14px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                  ¿A quién le facturas?
                </span>
                <p className="mt-1 text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                  Facturar a una Persona Moral activa retenciones obligatorias de ISR e IVA en el CFDI.
                </p>
                <div
                  role="radiogroup"
                  aria-label="¿A quién le facturas?"
                  className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={clientType === 'pf_publico'}
                    onClick={() => setClientType('pf_publico')}
                    className={`min-h-[44px] px-3 py-2 rounded-md border text-[13px] font-medium flex items-center justify-center gap-2 transition-colors ${
                      clientType === 'pf_publico'
                        ? 'border-[#111827] dark:border-[#C5A059] bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19]'
                        : 'border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059]'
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
                    className={`min-h-[44px] px-3 py-2 rounded-md border text-[13px] font-medium flex items-center justify-center gap-2 transition-colors ${
                      clientType === 'pm_empresa'
                        ? 'border-[#111827] dark:border-[#C5A059] bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19]'
                        : 'border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059]'
                    }`}
                  >
                    <Building2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        clientType === 'pm_empresa' ? 'text-[#C5A059] dark:text-[#090E19]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">Persona Moral (Empresa)</span>
                  </button>
                </div>
              </div>

              {/* Selector de Tipo de Operación (solo si factura a Persona Moral) */}
              {clientType === 'pm_empresa' && (
                <div className="pt-3 border-t border-[#ECE7DC] dark:border-[#1E293B]">
                  <label
                    htmlFor="fiscal-operation-select"
                    className="block text-[13.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
                  >
                    Tipo de operación facturada a la empresa
                  </label>
                  <select
                    id="fiscal-operation-select"
                    value={operationType}
                    onChange={(e) => setOperationType(e.target.value as OperationType)}
                    className="mt-2 w-full min-h-[46px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3 py-2 text-[13.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
                  >
                    {OPERATION_TYPES.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                    {selectedOperation.description}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 2. Selector de Modo de Captura + Campo de monto */}
          <div className="space-y-3.5 pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B]">
            <div>
              <span className="block text-[13px] font-semibold text-[#374151] dark:text-[#CBD5E1]">
                El monto que ingreso es:
              </span>
              <div
                role="radiogroup"
                aria-label="El monto que ingreso es"
                className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1 p-1 bg-[#ECE8DF] dark:bg-[#090E19] rounded-md border border-[#DFD9CC] dark:border-[#1E293B]"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={amountInputMode === 'subtotal'}
                  onClick={() => setAmountInputMode('subtotal')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    amountInputMode === 'subtotal'
                      ? 'bg-[#111827] text-[#F9F7F2] dark:bg-[#1E293B] dark:text-[#F3F0E8] dark:ring-1 dark:ring-[#C5A059]/45'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  Importe Base (Subtotal)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={amountInputMode === 'net_bank'}
                  onClick={() => setAmountInputMode('net_bank')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    amountInputMode === 'net_bank'
                      ? 'bg-[#111827] text-[#F9F7F2] dark:bg-[#1E293B] dark:text-[#F3F0E8] dark:ring-1 dark:ring-[#C5A059]/45'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  Total Neto a Recibir en Banco
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="fiscal-income-input"
                className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]"
              >
                2.{' '}
                {amountInputMode === 'net_bank'
                  ? 'Monto libre que deseas recibir en banco (MXN)'
                  : 'Ingresos / Subtotal base (MXN)'}
              </label>
              <div className="mt-2 relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14.5px] font-mono text-[#6B7280] dark:text-[#64748B]"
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
                  className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] pl-8 pr-14 py-2.5 text-[15px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[12px] font-mono text-[#6B7280] dark:text-[#64748B]"
                >
                  MXN
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-[13px] text-[#5B6270] dark:text-[#9CA3AF]">Montos rápidos:</span>
                {incomePresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setIncomeInput(preset.value)}
                    className="min-h-[34px] px-3 py-1 rounded-md border border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[13px] font-mono tabular-nums font-medium text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059] hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap"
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
                className={`block text-[14.5px] font-semibold ${
                  selectedRegime.allowsIsrDeductions ? 'text-[#111827] dark:text-[#F3F0E8]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                3. Gastos deducibles mensuales (MXN)
              </label>
              {!selectedRegime.allowsIsrDeductions && (
                <span className="text-[12.5px] font-medium text-[#856526] dark:text-[#D8B978]">
                  No aplica en RESICO PF
                </span>
              )}
            </div>
            <div className="mt-2 relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14.5px] font-mono text-[#6B7280] dark:text-[#64748B]"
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
                className="w-full min-h-[48px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] pl-8 pr-14 py-2.5 text-[15px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 disabled:bg-[#EFECE4] dark:disabled:bg-[#131B2C]/60 disabled:text-[#8A8F99] dark:disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[12px] font-mono text-[#6B7280] dark:text-[#64748B]"
              >
                MXN
              </span>
            </div>
            <p className="mt-2 text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
              {selectedRegime.allowsIsrDeductions
                ? 'Deducciones autorizadas con CFDI y método de pago bancarizado; también acreditan el IVA del periodo.'
                : 'En RESICO Persona Física el ISR se calcula directamente sobre ingresos brutos cobrados (sin restar deducciones). Conserva tus CFDI de gastos para acreditar IVA.'}
            </p>
          </div>

          {/* 4. Selector de IVA */}
          <div>
            <span className="block text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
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
                    className={`min-h-[44px] px-2.5 py-2 rounded-md border text-[13px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#111827] dark:border-[#C5A059] bg-[#111827] dark:bg-[#C5A059] text-[#F9F7F2] dark:text-[#090E19]'
                        : 'border-[#DFD9CC] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] text-[#374151] dark:text-[#CBD5E1] hover:border-[#C5A059]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
            {selectedIva.note && (
              <div className="mt-3 rounded-md bg-[#F6F4EF]/85 dark:bg-[#0B111E]/75 px-3.5 py-3 text-[13px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectedIva.note}</span>
              </div>
            )}
          </div>

          {/* 5. Switch opcional IEPS */}
          <div className="pt-5 border-t border-[#ECE7DC] dark:border-[#1E293B] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="ieps-switch"
                  className="text-[14.5px] font-semibold text-[#111827] dark:text-[#F3F0E8] cursor-pointer"
                >
                  ¿Aplica IEPS?
                </label>
                <p className="mt-0.5 text-[13px] text-[#5B6270] dark:text-[#9CA3AF]">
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
                  applyIeps ? 'bg-[#111827] dark:bg-[#C5A059]' : 'bg-[#D4CCC0] dark:bg-[#334155]'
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
                    className="block text-[13px] font-semibold text-[#374151] dark:text-[#CBD5E1]"
                  >
                    Categoría o tasa de IEPS
                  </label>
                  <select
                    id="ieps-rate-select"
                    value={iepsPreset}
                    onChange={(e) => setIepsPreset(e.target.value as IepsPresetId)}
                    className="mt-1.5 w-full min-h-[46px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3 py-2 text-[13.5px] text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
                  >
                    {IEPS_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[13px] text-[#5B6270] dark:text-[#9CA3AF] leading-relaxed">
                    {selectedIepsPreset.detail}
                  </p>
                </div>

                {iepsPreset === 'custom' && (
                  <div>
                    <label
                      htmlFor="ieps-custom-rate"
                      className="block text-[13px] font-semibold text-[#374151] dark:text-[#CBD5E1]"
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
                        className="w-full min-h-[46px] rounded-md border border-[#D4CCC0] dark:border-[#2A3447] bg-[#FAF9F6] dark:bg-[#0B111E] px-3.5 pr-10 py-2 text-[14.5px] font-mono tabular-nums text-[#111827] dark:text-[#F3F0E8] focus:border-[#111827] dark:focus:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/30 transition-colors"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[13px] font-mono text-[#6B7280] dark:text-[#64748B]"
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
      <div className="lg:col-span-7 editorial-sheet p-6 sm:p-8 flex flex-col justify-between gap-6">
        {!hasValidIncome ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-2">
            <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F3F0E8]">
              Ingresa tus ingresos mensuales para estimar impuestos
            </h3>
            <p className="text-[14.5px] text-[#5B6270] dark:text-[#9CA3AF] max-w-md leading-relaxed">
              Captura un monto mayor a cero en pesos mexicanos (MXN) para ver el desglose estimado de ISR, IVA, IEPS, retenciones CFDI y tasa efectiva.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Total estimado a pagar al SAT */}
            <div className="rounded-md bg-[#0E1525] dark:bg-[#080C15] border border-[#1E293B] text-white p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#CBD5E1]">
                <span className="font-medium text-[#D8B978]">
                  {result.regime.name}
                  {result.cfdi.active ? ' · Factura a Persona Moral' : ''}
                </span>
                <span className="font-mono tabular-nums">
                  Base ISR: {formatMXN(result.taxableBase)}
                </span>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-5 border-t border-white/10">
                <div>
                  <p
                    data-testid="tax-sat-status-label"
                    className="text-[13px] text-[#CBD5E1] flex items-center gap-1.5"
                  >
                    {result.satBalanceStatus === 'saldo_a_favor' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    )}
                    <span>{satStatusLabel}</span>
                  </p>
                  <p
                    data-testid="tax-total-estimated"
                    className="mt-1.5 font-mono tabular-nums text-3xl sm:text-[2.4rem] font-semibold tracking-tight leading-none text-white"
                  >
                    {formatMXN(result.totalEstimatedTax)}
                  </p>
                  {result.totalCreditBalance > 0 && (
                    <p
                      data-testid="tax-credit-balance-note"
                      className="mt-2 text-[13px] text-emerald-300 font-mono tabular-nums"
                    >
                      Saldo a favor acumulado: {formatMXN(result.totalCreditBalance)} (ISR{' '}
                      {formatMXN(result.isrCreditBalance)} · IVA {formatMXN(result.ivaCreditBalance)})
                    </p>
                  )}
                </div>

                <div className="sm:text-right">
                  <p className="text-[13px] text-[#CBD5E1]">
                    {result.cfdi.active ? 'Pago neto SAT s/ ingresos' : 'Carga fiscal efectiva'}
                  </p>
                  <p
                    data-testid="tax-effective-rate"
                    className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#D8B978]"
                  >
                    {formatPercent(result.effectiveTotalRatePercent)}
                  </p>
                </div>
              </div>
            </div>

            {/* PANEL: Desglose de Factura (CFDI) y Retenciones como libro editorial */}
            {result.cfdi.showCard && (
              <div
                data-testid="cfdi-withholding-card"
                className="pt-2 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E4DFD4] dark:border-[#1E293B]">
                  <div className="flex items-center gap-2 font-serif text-[1.1rem] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                    <FileText className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0" aria-hidden="true" />
                    <span>
                      {result.cfdi.active
                        ? 'Desglose de Factura (CFDI) y Retenciones'
                        : 'Desglose de Factura (CFDI)'}
                    </span>
                  </div>
                  <span className="text-[12.5px] font-mono text-[#5B6270] dark:text-[#9CA3AF]">
                    {result.cfdi.isReverseCalculated
                      ? `Cálculo inverso · Factor ${result.cfdi.netFactor.toFixed(6)}`
                      : selectedOperation.shortLabel}
                  </span>
                </div>

                <div className="divide-y divide-[#ECE7DC] dark:divide-[#1E293B] text-[14px]">
                  <div
                    data-testid="cfdi-subtotal-row"
                    className={
                      result.cfdi.isReverseCalculated
                        ? 'py-3 -mx-3 px-3 rounded-md bg-[#F8F3E8] dark:bg-[#162033] flex flex-wrap items-center justify-between gap-2'
                        : 'py-2.5 flex items-center justify-between gap-4'
                    }
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span
                        className={
                          result.cfdi.isReverseCalculated
                            ? 'font-semibold text-[#111827] dark:text-white'
                            : 'text-[#3F4652] dark:text-[#CBD5E1]'
                        }
                      >
                        (+) Subtotal a facturar
                      </span>
                      {result.cfdi.isReverseCalculated && (
                        <span
                          data-testid="cfdi-reverse-subtotal-label"
                          className="text-[12.5px] font-semibold text-[#856526] dark:text-[#D8B978]"
                        >
                          · Monto a poner en tu factura
                        </span>
                      )}
                    </div>
                    <span
                      data-testid="cfdi-subtotal-amount"
                      className={`font-mono tabular-nums ${
                        result.cfdi.isReverseCalculated
                          ? 'text-[1.05rem] font-semibold text-[#111827] dark:text-white'
                          : 'font-medium text-[#111827] dark:text-[#F3F0E8]'
                      }`}
                    >
                      {formatMXN(result.cfdi.subtotal)}
                    </span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-[#3F4652] dark:text-[#CBD5E1]">
                      (+) IVA Trasladado ({result.ivaRatePercent}%)
                    </span>
                    <span className="font-mono tabular-nums font-medium text-[#111827] dark:text-[#F3F0E8]">
                      {formatMXN(result.cfdi.ivaTrasladado)}
                    </span>
                  </div>

                  {result.iepsEnabled && (
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#3F4652] dark:text-[#CBD5E1]">
                        (+) IEPS ({formatPercent(result.iepsRatePercent, 1)})
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#111827] dark:text-[#F3F0E8]">
                        {formatMXN(result.cfdi.iepsAmount)}
                      </span>
                    </div>
                  )}

                  {result.cfdi.active && (
                    <>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#374151] dark:text-[#E5E7EB]">
                          (-) Retención de ISR{' '}
                          <span className="font-mono text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">
                            ({result.cfdi.isrRetentionLabel})
                          </span>
                        </span>
                        <span
                          data-testid="cfdi-isr-retained"
                          className={`font-mono tabular-nums font-medium ${
                            result.cfdi.isrRetainedAmount > 0 ? 'text-amber-800 dark:text-amber-300' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {result.cfdi.isrRetainedAmount > 0
                            ? `-${formatMXN(result.cfdi.isrRetainedAmount)}`
                            : formatMXN(0)}
                        </span>
                      </div>

                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#374151] dark:text-[#E5E7EB]">
                          (-) Retención de IVA{' '}
                          <span className="font-mono text-[12.5px] text-[#5B6270] dark:text-[#9CA3AF]">
                            ({result.cfdi.ivaRetentionLabel})
                          </span>
                        </span>
                        <span
                          data-testid="cfdi-iva-retained"
                          className={`font-mono tabular-nums font-medium ${
                            result.cfdi.ivaRetainedAmount > 0 ? 'text-amber-800 dark:text-amber-300' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {result.cfdi.ivaRetainedAmount > 0
                            ? `-${formatMXN(result.cfdi.ivaRetainedAmount)}`
                            : formatMXN(0)}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="pt-3.5 mt-1 flex items-center justify-between gap-4">
                    <span className="font-semibold text-[#111827] dark:text-white">
                      (=) Total Neto a Recibir en Banco
                    </span>
                    <span
                      data-testid="cfdi-net-bank-total"
                      className="font-mono tabular-nums text-[1.2rem] font-semibold text-[#111827] dark:text-[#D8B978]"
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
                className="rounded-md border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/25 p-4 text-[13.5px] text-amber-900 dark:text-amber-300 flex items-start gap-2.5 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{result.resicoCapWarning}</span>
              </div>
            )}

            {/* Desglose mensual ante el SAT con filetes editoriales */}
            <div
              className={`grid grid-cols-1 ${
                result.iepsEnabled ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              } gap-6 py-5 border-y border-[#E4DFD4] dark:border-[#1E293B]`}
            >
              {/* ISR */}
              <div className="space-y-1.5">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">
                  {result.cfdi.active ? 'ISR neto a pagar SAT' : 'ISR estimado'}
                </p>
                <p
                  data-testid="tax-isr-amount"
                  className="font-mono tabular-nums text-[1.4rem] font-semibold text-[#111827] dark:text-[#F3F0E8]"
                >
                  {formatMXN(result.isrPayable)}
                </p>
                <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] leading-relaxed">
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
              <div className="space-y-1.5">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">
                  {result.regime.allowsIsrDeductions || result.ivaRetained > 0
                    ? 'IVA neto a pagar SAT'
                    : 'IVA trasladado'}{' '}
                  ({result.ivaRatePercent}%)
                </p>
                <p
                  data-testid="tax-iva-amount"
                  className="font-mono tabular-nums text-[1.4rem] font-semibold text-[#111827] dark:text-[#F3F0E8]"
                >
                  {formatMXN(result.ivaPayable)}
                </p>
                <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] leading-relaxed">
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
                <div className="space-y-1.5">
                  <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">
                    IEPS ({formatPercent(result.iepsRatePercent, 1)})
                  </p>
                  <p
                    data-testid="tax-ieps-amount"
                    className="font-mono tabular-nums text-[1.4rem] font-semibold text-[#111827] dark:text-[#F3F0E8]"
                  >
                    {formatMXN(result.iepsAmount)}
                  </p>
                  <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1]">Aplicado sobre base gravable mensual.</p>
                </div>
              )}

              {/* Tasa efectiva aplicada */}
              <div className="space-y-1.5">
                <p className="text-[12.5px] font-medium text-[#5B6270] dark:text-[#9CA3AF]">Tasa efectiva ISR</p>
                <p className="font-mono tabular-nums text-[1.4rem] font-semibold text-[#856526] dark:text-[#D8B978]">
                  {formatPercent(result.effectiveIsrRatePercent)}
                </p>
                <p className="text-[12.5px] text-[#4B5563] dark:text-[#CBD5E1] font-mono tabular-nums">
                  Pago neto SAT: {formatPercent(result.effectiveTotalRatePercent)} s/ ingresos
                </p>
              </div>
            </div>

            {/* Desplegable: Explicación Legal Breve */}
            <div className="border-b border-[#E4DFD4] dark:border-[#1E293B]">
              <button
                type="button"
                aria-expanded={legalExplanationOpen}
                aria-controls="fiscal-legal-explanation"
                onClick={() => setLegalExplanationOpen((prev) => !prev)}
                className="w-full min-h-[48px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#856526] dark:hover:text-[#D8B978] transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#111827] dark:text-[#F3F0E8]">
                  <BookOpen className="w-4 h-4 text-[#856526] dark:text-[#D8B978] shrink-0" aria-hidden="true" />
                  <span>Explicación Legal Breve ({result.regime.shortName})</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#5B6270] dark:text-[#9CA3AF] transition-transform duration-200 ${
                    legalExplanationOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {legalExplanationOpen && (
                <div
                  id="fiscal-legal-explanation"
                  className="pb-5 pt-2 text-[13.5px] text-[#3F4652] dark:text-[#CBD5E1] leading-relaxed space-y-3"
                >
                  <p>
                    <strong className="text-[#111827] dark:text-white">Funcionamiento: </strong>
                    {result.regime.briefExplanation}
                  </p>
                  <p>
                    <strong className="text-[#111827] dark:text-white">Fundamento general: </strong>
                    {result.regime.legalBasis}.
                  </p>
                  {selectedRegime.isPersonaFisica && (
                    <p>
                      <strong className="text-[#111827] dark:text-white">Retenciones al facturar a Persona Moral: </strong>
                      {result.cfdi.active
                        ? result.cfdi.legalBasisNote
                        : 'Cuando una Persona Física factura a una Persona Moral aplican retenciones obligatorias de ISR (Art. 113-J LISR: 1.25% en RESICO PF; Art. 106 LISR: 10% en servicios profesionales/arrendamiento de PFAE) y de IVA (Art. 1-A LIVA: 2/3 del IVA en servicios/arrendamiento o 4% en autotransporte). Las retenciones mal calculadas en el CFDI provocan rechazos de pago o diferencias ante el SAT.'}
                    </p>
                  )}
                  <p>
                    <strong className="text-[#111827] dark:text-white">Límites y riesgos clave: </strong>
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
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-md bg-[#111827] dark:bg-[#C5A059] px-5 py-3 text-[14.5px] font-semibold text-[#F9F7F2] dark:text-[#090E19] hover:bg-[#1E293B] dark:hover:bg-[#D8B978] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C5A059] dark:text-[#090E19] shrink-0" aria-hidden="true" />
              <span>Revisar planeación fiscal por WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMercantileInterest,
  calculatePfaeMonthlyIsr,
  calculateResicoPfIsr,
  calculateSatContingency,
  calculateTaxEstimation,
} from './fiscalCalculator';

test('RESICO Persona Física applies all 5 statutory brackets without deductions', () => {
  assert.equal(calculateResicoPfIsr(20000).ratePercent, 1.0);
  assert.equal(calculateResicoPfIsr(20000).isr, 200);

  assert.equal(calculateResicoPfIsr(50000).ratePercent, 1.1);
  assert.equal(calculateResicoPfIsr(50000).isr, 550);

  assert.equal(calculateResicoPfIsr(80000).ratePercent, 1.5);
  assert.equal(calculateResicoPfIsr(80000).isr, 1200);

  assert.equal(calculateResicoPfIsr(120000).ratePercent, 2.0);
  assert.equal(calculateResicoPfIsr(120000).isr, 2400);

  const highResico = calculateResicoPfIsr(400000);
  assert.equal(highResico.ratePercent, 2.5);
  assert.equal(highResico.isr, 10000);
  assert.ok(highResico.capWarning && highResico.capWarning.includes('3,500,000'));
});

test('RESICO PF ignores expenses for ISR, supports 8% Frontera Sur IVA and IEPS', () => {
  const result = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 100000,
    monthlyExpenses: 40000,
    ivaOption: '8',
    applyIeps: true,
    iepsRatePercent: 26.5,
  });

  assert.equal(result.appliedExpenses, 0);
  assert.equal(result.isrAmount, 2000); // 2.0% of 100,000
  assert.equal(result.ivaRatePercent, 8);
  assert.equal(result.ivaPayable, 8000);
  assert.equal(result.iepsAmount, 26500);
  assert.equal(result.totalEstimatedTax, 36500);
  assert.equal(result.cfdi.active, false);
  assert.ok(result.whatsappUrl.startsWith('https://wa.me/529842623261?text='));
  assert.ok(result.whatsappMessage.includes('RESICO Persona Física'));
  assert.ok(result.whatsappMessage.includes('$100,000.00'));
});

test('RESICO PF invoicing Persona Moral: Servicios (1.25% ISR + 2/3 IVA) creates ISR credit at 1.0% bracket', () => {
  const result = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 20000,
    monthlyExpenses: 0,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
  });

  assert.equal(result.cfdi.active, true);
  assert.equal(result.cfdi.isrRetentionRatePercent, 1.25);
  assert.equal(result.cfdi.isrRetainedAmount, 250);
  assert.equal(result.cfdi.ivaRetentionRatePercent, 10.6667);
  assert.equal(result.cfdi.ivaRetainedAmount, 2133.33); // 2/3 of 3200
  assert.equal(result.cfdi.netBankTotal, 20816.67); // 20000 + 3200 - 250 - 2133.33

  // SAT impact: ISR caused 200 (1.0%) - 250 retained = 0 payable, 50 saldo a favor
  assert.equal(result.isrAmount, 200);
  assert.equal(result.isrPayable, 0);
  assert.equal(result.isrCreditBalance, 50);
  // IVA: 3200 - 2133.33 = 1066.67 payable
  assert.equal(result.ivaPayable, 1066.67);
  assert.equal(result.totalEstimatedTax, 1066.67);
});

test('RESICO PF invoicing Persona Moral: Frontera Sur 8%, Enajenación, and Autotransporte 4%', () => {
  const borderServices = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 100000,
    monthlyExpenses: 0,
    ivaOption: '8',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
  });
  assert.equal(borderServices.cfdi.isrRetainedAmount, 1250);
  assert.equal(borderServices.cfdi.ivaRetentionRatePercent, 5.3333);
  assert.equal(borderServices.cfdi.ivaRetainedAmount, 5333.33); // 2/3 of 8000
  assert.equal(borderServices.cfdi.netBankTotal, 101416.67);
  assert.equal(borderServices.isrPayable, 750); // 2000 - 1250
  assert.equal(borderServices.ivaPayable, 2666.67); // 8000 - 5333.33

  const goodsSale = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 100000,
    monthlyExpenses: 0,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'enajenacion_comercio',
  });
  // Art. 113-J LISR: 1.25% ISR still applies on goods sale, IVA retention is $0
  assert.equal(goodsSale.cfdi.isrRetainedAmount, 1250);
  assert.equal(goodsSale.cfdi.ivaRetainedAmount, 0);
  assert.equal(goodsSale.cfdi.netBankTotal, 114750);

  const freight = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 100000,
    monthlyExpenses: 0,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'autotransporte',
  });
  assert.equal(freight.cfdi.isrRetainedAmount, 1250);
  assert.equal(freight.cfdi.ivaRetentionRatePercent, 4);
  assert.equal(freight.cfdi.ivaRetainedAmount, 4000);
  assert.equal(freight.cfdi.netBankTotal, 110750);
  assert.equal(freight.ivaPayable, 12000); // 16000 - 4000
});

test('PFAE invoicing Persona Moral: 10% ISR + 2/3 IVA for Servicios, 0% ISR for Comercio/Autotransporte', () => {
  const services = calculateTaxEstimation({
    regimeId: 'pfae',
    monthlyIncome: 100000,
    monthlyExpenses: 70000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
  });
  // CFDI: 100,000 + 16,000 - 10,000 (10% ISR) - 10,666.67 (2/3 IVA) = 95,333.33
  assert.equal(services.cfdi.isrRetentionRatePercent, 10);
  assert.equal(services.cfdi.isrRetainedAmount, 10000);
  assert.equal(services.cfdi.ivaRetainedAmount, 10666.67);
  assert.equal(services.cfdi.netBankTotal, 95333.33);
  // Utility 30,000 -> ISR caused 4,740.38 < 10,000 retained -> ISR payable 0, credit balance > 0
  // IVA: 16,000 - 11,200 acreditable - 10,666.67 retained = -5,866.67 -> IVA payable 0, credit 5,866.67
  assert.equal(services.isrPayable, 0);
  assert.ok(services.isrCreditBalance > 5000);
  assert.equal(services.ivaPayable, 0);
  assert.equal(services.ivaCreditBalance, 5866.67);
  assert.equal(services.totalEstimatedTax, 0);
  assert.equal(services.satBalanceStatus, 'saldo_a_favor');

  const goods = calculateTaxEstimation({
    regimeId: 'pfae',
    monthlyIncome: 100000,
    monthlyExpenses: 50000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'enajenacion_comercio',
  });
  assert.equal(goods.cfdi.isrRetainedAmount, 0);
  assert.equal(goods.cfdi.ivaRetainedAmount, 0);

  const freight = calculateTaxEstimation({
    regimeId: 'pfae',
    monthlyIncome: 100000,
    monthlyExpenses: 50000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'autotransporte',
  });
  assert.equal(freight.cfdi.isrRetainedAmount, 0);
  assert.equal(freight.cfdi.ivaRetentionRatePercent, 4);
  assert.equal(freight.cfdi.ivaRetainedAmount, 4000);
  assert.equal(freight.ivaPayable, 4000); // 16000 - 8000 acreditable - 4000 retained
});

test('PFAE applies progressive LISR monthly tariff (Anexo 8 RMF 2026) on net utility and accredits IVA', () => {
  const pfaeDirect = calculatePfaeMonthlyIsr(90000);
  assert.equal(pfaeDirect.marginalRatePercent, 30);
  assert.equal(pfaeDirect.isr, 20736.08);

  const result = calculateTaxEstimation({
    regimeId: 'pfae',
    monthlyIncome: 150000,
    monthlyExpenses: 60000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
  });

  assert.equal(result.taxableBase, 90000);
  assert.equal(result.isrAmount, 20736.08);
  assert.equal(result.ivaTrasladado, 24000);
  assert.equal(result.ivaAcreditable, 9600);
  assert.equal(result.ivaPayable, 14400);
  assert.equal(result.totalEstimatedTax, 35136.08);
});

test('RESICO PM and PM Régimen General never activate Persona Física withholdings', () => {
  const resicoPm = calculateTaxEstimation({
    regimeId: 'resico_pm',
    monthlyIncome: 250000,
    monthlyExpenses: 100000,
    ivaOption: '0',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
  });
  assert.equal(resicoPm.cfdi.active, false);
  assert.equal(resicoPm.isrRetained, 0);
  assert.equal(resicoPm.ivaRetained, 0);
  assert.equal(resicoPm.isrAmount, 45000);
  assert.equal(resicoPm.totalEstimatedTax, 45000);

  const pmLoss = calculateTaxEstimation({
    regimeId: 'pm_general',
    monthlyIncome: 80000,
    monthlyExpenses: 120000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
  });
  assert.equal(pmLoss.taxableBase, 0);
  assert.equal(pmLoss.isrAmount, 0);
  assert.equal(pmLoss.ivaPayable, 0);
  assert.equal(pmLoss.ivaCreditBalance, 6400);
});

test('SAT contingency estimator calculates 2.07% monthly surcharges (LIF 2026), 55-75% fines, and 60-month cap', () => {
  const normal = calculateSatContingency({ omittedTax: 100000, monthsLate: 10 });
  assert.equal(normal.accumulatedSurchargeRatePercent, 20.7);
  assert.equal(normal.surchargesAmount, 20700);
  assert.equal(normal.fineMinAmount, 55000);
  assert.equal(normal.fineMaxAmount, 75000);
  assert.equal(normal.totalMinContingency, 175700);
  assert.equal(normal.totalMaxContingency, 195700);
  assert.equal(normal.cappedAtFiveYears, false);
  assert.ok(
    normal.whatsappMessage.includes('contingencia fiscal de $100,000.00 con 10 meses de atraso')
  );

  const capped = calculateSatContingency({ omittedTax: 50000, monthsLate: 72 });
  assert.equal(capped.cappedAtFiveYears, true);
  assert.equal(capped.effectiveMonthsForSurcharges, 60);
  assert.equal(capped.accumulatedSurchargeRatePercent, 124.2);
});

test('Mercantile moratory interest calculates total payable and flags usury thresholds', () => {
  const moderate = calculateMercantileInterest({
    principal: 100000,
    monthlyRatePercent: 2.5,
    monthsLate: 6,
  });
  assert.equal(moderate.accruedInterest, 15000);
  assert.equal(moderate.totalPayable, 115000);
  assert.equal(moderate.annualizedRatePercent, 30);
  assert.equal(moderate.usuryRiskLevel, 'moderado');

  const scrutiny = calculateMercantileInterest({
    principal: 250000,
    monthlyRatePercent: 4.5,
    monthsLate: 12,
  });
  assert.equal(scrutiny.accruedInterest, 135000);
  assert.equal(scrutiny.totalPayable, 385000);
  assert.equal(scrutiny.annualizedRatePercent, 54);
  assert.equal(scrutiny.usuryRiskLevel, 'atencion');

  const usury = calculateMercantileInterest({
    principal: 50000,
    monthlyRatePercent: 8,
    monthsLate: 10,
  });
  assert.equal(usury.annualizedRatePercent, 96);
  assert.equal(usury.usuryRiskLevel, 'usura_probable');
});

test('Reverse mode (Total Neto -> Subtotal) matches exact net bank total for RESICO PF + PM + 16% IVA', () => {
  // Factor = 1 + 0.16 - 0.0125 - 0.1066667 = 1.04083333...
  // Desired net = 10,000 -> Subtotal ~ 9,607.69
  const result = calculateTaxEstimation({
    regimeId: 'resico_pf',
    monthlyIncome: 10000,
    monthlyExpenses: 0,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
    amountInputMode: 'net_bank',
  });

  assert.equal(result.amountInputMode, 'net_bank');
  assert.equal(result.enteredAmount, 10000);
  assert.equal(result.cfdi.isReverseCalculated, true);
  assert.equal(result.cfdi.showCard, true);
  assert.equal(result.cfdi.subtotal, 9607.69);
  assert.equal(result.cfdi.netBankTotal, 10000);
  // Monthly ISR base must use resolved subtotal (9,607.69), NOT entered net (10,000)
  assert.equal(result.taxableBase, 9607.69);
  assert.equal(result.isrAmount, 96.08); // 1.0% of 9,607.69
});

test('Reverse mode (Total Neto -> Subtotal) matches exact net bank total for PFAE + PM + 16% IVA and PM General', () => {
  // PFAE + Servicios + PM + IVA 16%: Factor = 1 + 0.16 - 0.10 - 0.1066667 = 0.95333333...
  // Desired net = 50,000 -> Subtotal = 52,447.56 -> exact netBankTotal = 50,000.00
  const pfaeReverse = calculateTaxEstimation({
    regimeId: 'pfae',
    monthlyIncome: 50000,
    monthlyExpenses: 10000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    clientType: 'pm_empresa',
    operationType: 'servicios_arrendamiento',
    amountInputMode: 'net_bank',
  });

  assert.equal(pfaeReverse.cfdi.subtotal, 52447.56);
  assert.equal(pfaeReverse.cfdi.netBankTotal, 50000);
  assert.equal(pfaeReverse.taxableBase, 42447.56); // 52,447.56 - 10,000 expenses

  // Persona Moral Régimen General (no withholdings, IVA 16%): Factor = 1.16
  // Desired net = 58,000 -> Subtotal = 50,000.00
  const pmReverse = calculateTaxEstimation({
    regimeId: 'pm_general',
    monthlyIncome: 58000,
    monthlyExpenses: 20000,
    ivaOption: '16',
    applyIeps: false,
    iepsRatePercent: 0,
    amountInputMode: 'net_bank',
  });

  assert.equal(pmReverse.cfdi.active, false);
  assert.equal(pmReverse.cfdi.showCard, true);
  assert.equal(pmReverse.cfdi.subtotal, 50000);
  assert.equal(pmReverse.cfdi.netBankTotal, 58000);
  assert.equal(pmReverse.taxableBase, 30000);
  assert.equal(pmReverse.isrAmount, 9000);
});


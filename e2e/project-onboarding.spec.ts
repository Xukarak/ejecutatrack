import { test, expect } from '@playwright/test';
import {
  registerNewDirector,
  createContract,
  createBudgetItem,
  readKpiValue,
  todayISO,
  addDaysISO,
} from './support/setup';

/**
 * Flujo E2E de inicio de proyecto (TEST_STRATEGY.md §1-D):
 * registro -> contrato con valor inicial -> 3 ítems de presupuesto -> el VTP coincide
 * con el valor inicial del contrato (los 3 ítems se diseñan para sumar exactamente ese valor).
 */
test.describe('Flujo 1 — Inicio de proyecto', () => {
  test('registro, contrato y presupuesto cuadran contra el valor inicial', async ({ page }) => {
    await registerNewDirector(page, 'onboarding');

    const runId = Date.now();
    const initialValue = 45_000_000;
    const contractId = await createContract(page, {
      name: `Contrato E2E Onboarding ${runId}`,
      code: `E2E-ONB-${runId}`,
      client: 'Cliente de Prueba E2E',
      initialValue,
      startDate: todayISO(),
      endDate: addDaysISO(180),
    });

    // 3 ítems cuyo total (cantidad × valor unitario) suma exactamente el valor inicial.
    await createBudgetItem(page, contractId, {
      chapter: 'Preliminares',
      code: 'PRE-01',
      description: 'Localización y replanteo',
      unit: 'm2',
      quantity: 100,
      unitPrice: 50_000, // 5.000.000
    });
    await createBudgetItem(page, contractId, {
      chapter: 'Cimentación',
      code: 'CIM-01',
      description: 'Excavación mecánica',
      unit: 'm3',
      quantity: 200,
      unitPrice: 100_000, // 20.000.000
    });
    await createBudgetItem(page, contractId, {
      chapter: 'Estructura',
      code: 'EST-01',
      description: 'Concreto estructural',
      unit: 'm3',
      quantity: 100,
      unitPrice: 200_000, // 20.000.000
    });

    const vtp = await readKpiValue(page, 'Presupuesto actual (VTP)');
    const valorInicial = await readKpiValue(page, 'Valor inicial contratado');
    expect(vtp).toBe(valorInicial);
  });
});

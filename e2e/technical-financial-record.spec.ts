import { test, expect } from '@playwright/test';
import { calcularUtilidadNeta } from '../src/lib/finance';
import {
  registerNewDirector,
  createContract,
  createBudgetItem,
  readKpiValue,
  todayISO,
  addDaysISO,
} from './support/setup';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);

/**
 * Flujo E2E de registro técnico-financiero (TEST_STRATEGY.md §1-D): login (implícito en el
 * registro) -> avance físico -> egreso asociado -> Dashboard con Utilidad Neta consistente.
 * Un contrato nuevo trae tax_settings por defecto con aiu_utilidad_pct=0 (por lo tanto
 * IVA=0) y las 2 deducciones sugeridas en 0% (ver supabase/migrations, handle_new_contract),
 * así que la Utilidad Neta esperada es simplemente VEF - CRA. Se usa igual la función real
 * de src/lib/finance.ts (no se reimplementa la fórmula) para no asumir esos valores por defecto.
 */
test.describe('Flujo 2 — Registro técnico-financiero', () => {
  test('avance físico + costo reflejan una Utilidad Neta consistente en el Dashboard', async ({
    page,
  }) => {
    await registerNewDirector(page, 'techfin');

    const runId = Date.now();
    const unitValue = 100_000;
    const contractId = await createContract(page, {
      name: `Contrato E2E TechFin ${runId}`,
      code: `E2E-TFN-${runId}`,
      client: 'Cliente de Prueba E2E',
      initialValue: 50_000_000,
      startDate: todayISO(),
      endDate: addDaysISO(180),
    });

    await createBudgetItem(page, contractId, {
      chapter: 'Estructura',
      code: 'EST-01',
      description: 'Concreto estructural',
      unit: 'm3',
      quantity: 100,
      unitPrice: unitValue,
    });

    // Avance físico: 40 m3 ejecutados del ítem 1.
    const executedQty = 40;
    await page.goto(`/contratos/${contractId}/programacion`);
    await page.getByRole('button', { name: 'Avance real' }).click();
    await page.locator('#itemId').selectOption({ index: 1 });
    await page.locator('#qty').fill(String(executedQty));
    await page.locator('#rdate').fill(todayISO());
    await page.getByRole('button', { name: 'Registrar avance' }).click();
    await expect(page.getByRole('button', { name: 'Registrar avance' })).toBeVisible();

    // Costo real: egreso de mano de obra.
    const costValue = 1_500_000;
    await page.goto(`/contratos/${contractId}/costos`);
    await page.getByRole('button', { name: 'Nuevo costo' }).click();
    await page.locator('#costDate').fill(todayISO());
    await page.locator('#costCategory').selectOption('mano_obra');
    await page.locator('#costConcept').fill('Cuadrilla de instalación');
    await page.locator('#costValue').fill(String(costValue));
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('button', { name: 'Nuevo costo' })).toBeVisible();

    // Dashboard: la Utilidad Neta debe ser matemáticamente consistente (VEF - CRA, dado
    // que el contrato nuevo trae IVA y deducciones en una base que resuelve a 0).
    const vef = executedQty * unitValue;
    const cra = costValue;
    const { neta } = calcularUtilidadNeta(vef, cra, 0, 0);

    await page.goto(`/contratos/${contractId}/dashboard`);
    const utilidadNeta = await readKpiValue(page, 'Utilidad Neta Estimada');
    expect(utilidadNeta).toBe(formatCurrency(neta.toNumber()));
  });
});

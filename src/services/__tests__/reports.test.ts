import { describe, it, expect } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getReportData } from '@/services/reports';

/**
 * getReportData dispara 8 fetches en paralelo (Promise.all) y algunos de ellos (progress,
 * paymentCuts) hacen 2 consultas internas secuenciales a distintas tablas. El mock FIFO
 * compartido (src/test/mock-supabase.ts) asume una sola cola de resultados y no garantiza
 * el orden de resolución entre llamadas concurrentes, así que aquí se usa un mock que
 * responde según la tabla consultada — determinista sin importar el orden de resolución.
 */
function createTableMockClient(fixtures: Record<string, unknown[] | unknown>) {
  const from = (table: string) => {
    const rows = fixtures[table];
    const asArray = Array.isArray(rows) ? rows : rows ? [rows] : [];
    const single = Array.isArray(rows) ? (rows[0] ?? null) : (rows ?? null);
    const builder: Record<string, unknown> = {};
    const pass = () => builder;
    builder.select = pass;
    builder.eq = pass;
    builder.order = pass;
    builder.in = pass;
    builder.maybeSingle = () => Promise.resolve({ data: single, error: null });
    builder.single = () => Promise.resolve({ data: single, error: null });
    builder.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve({ data: asArray, error: null }).then(resolve, reject);
    return builder;
  };
  return { from } as unknown as SupabaseClient;
}

describe('services/reports — getReportData', () => {
  it('agrega los 8 fetches paralelos en un ReportData completo', async () => {
    const client = createTableMockClient({
      contracts: { id: 'c1', name: 'Contrato X', code: 'CTX-01' },
      contract_items: [{ id: 'i1', contract_id: 'c1' }],
      cost_records: [{ id: 'co1', contract_id: 'c1', value: 1000 }],
      tax_settings: { contract_id: 'c1', iva_pct: 19 },
      contract_deductions: [{ id: 'd1', name: 'Retención en la fuente' }],
      progress_reports: [{ id: 'p1', item_id: 'i1', quantity: 5 }],
      subcontractors: [{ id: 's1', contract_id: 'c1' }],
      payment_cuts: [{ id: 'cut1', subcontractor_id: 's1' }],
    });

    const report = await getReportData('c1', client);

    expect(report.contract).toMatchObject({ id: 'c1', name: 'Contrato X' });
    expect(report.items).toEqual([{ id: 'i1', contract_id: 'c1' }]);
    expect(report.costs).toEqual([{ id: 'co1', contract_id: 'c1', value: 1000 }]);
    expect(report.taxSettings).toMatchObject({ iva_pct: 19 });
    expect(report.deductions).toEqual([{ id: 'd1', name: 'Retención en la fuente' }]);
    expect(report.reports).toEqual([{ id: 'p1', item_id: 'i1', quantity: 5 }]);
    expect(report.subcontractors).toEqual([{ id: 's1', contract_id: 'c1' }]);
    expect(report.paymentCuts).toEqual([{ id: 'cut1', subcontractor_id: 's1' }]);
    expect(new Date(report.generatedAt).toString()).not.toBe('Invalid Date');
  });

  it('contrato vacío: reporta colecciones vacías sin errores', async () => {
    const client = createTableMockClient({
      contracts: { id: 'c1', name: 'Contrato Nuevo' },
      contract_items: [],
      cost_records: [],
      tax_settings: null,
      contract_deductions: [],
      progress_reports: [],
      subcontractors: [],
      payment_cuts: [],
    });

    const report = await getReportData('c1', client);

    expect(report.items).toEqual([]);
    expect(report.costs).toEqual([]);
    expect(report.taxSettings).toBeNull();
    expect(report.reports).toEqual([]);
    expect(report.subcontractors).toEqual([]);
    expect(report.paymentCuts).toEqual([]);
  });

  it('lanza error si el contrato no existe', async () => {
    const client = createTableMockClient({
      contracts: null,
      contract_items: [],
      cost_records: [],
      tax_settings: null,
      contract_deductions: [],
      progress_reports: [],
      subcontractors: [],
      payment_cuts: [],
    });

    await expect(getReportData('c1', client)).rejects.toThrow('El contrato solicitado no existe.');
  });
});

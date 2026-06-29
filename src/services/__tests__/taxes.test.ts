import { describe, it, expect } from 'vitest';
import { updateTaxSettings, saveContractDeductions } from '@/services/taxes';
import { createMockClient } from '@/test/mock-supabase';

describe('services/taxes', () => {
  it('updateTaxSettings guarda y devuelve la configuración', async () => {
    const m = createMockClient({
      results: [{ data: { contract_id: 'c1', iva_pct: 19 }, error: null }],
    });
    const result = await updateTaxSettings(
      {
        contract_id: 'c1',
        iva_pct: 19,
        aiu_administracion_pct: 5,
        aiu_imprevistos_pct: 3,
        aiu_utilidad_pct: 5,
      },
      m.client,
    );
    expect(result).toMatchObject({ iva_pct: 19 });
    expect(m.ops).toContain('update');
  });

  it('saveContractDeductions con lista vacía solo borra y devuelve []', async () => {
    const m = createMockClient({ results: [{ error: null }] });
    const result = await saveContractDeductions('c1', [], m.client);
    expect(result).toEqual([]);
    expect(m.ops).toContain('delete');
    expect(m.ops).not.toContain('insert');
  });

  it('saveContractDeductions reemplaza la lista (borra y luego inserta)', async () => {
    const rows = [{ id: 'd1', name: 'Estampilla', percentage: 1, base: 'valor_ejecutado' }];
    const m = createMockClient({
      results: [{ error: null }, { data: rows, error: null }],
    });
    const result = await saveContractDeductions(
      'c1',
      [{ name: 'Estampilla', percentage: 1, base: 'valor_ejecutado' }],
      m.client,
    );
    expect(result).toEqual(rows);
    expect(m.ops).toEqual(['delete', 'insert']);
  });
});

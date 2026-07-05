import { describe, it, expect } from 'vitest';
import { deleteItem, createItems } from '@/services/items';
import { createMockClient } from '@/test/mock-supabase';

describe('services/items — createItems (Hito 8, importación masiva)', () => {
  it('inserta un array en un solo insert, inyectando contract_id en cada fila', async () => {
    const m = createMockClient({
      results: [{ data: [{ id: 'i1' }, { id: 'i2' }, { id: 'i3' }], error: null }],
    });
    const rows = [
      { chapter: 'A', code: 'C1', description: 'D1', unit: 'm2', quantity: 1, unit_value: 100 },
      { chapter: 'A', code: 'C2', description: 'D2', unit: 'm2', quantity: 2, unit_value: 200 },
      { chapter: 'A', code: 'C3', description: 'D3', unit: 'm2', quantity: 3, unit_value: 300 },
    ];

    const result = await createItems('c1', rows, m.client);

    expect(result).toEqual([{ id: 'i1' }, { id: 'i2' }, { id: 'i3' }]);
    expect(m.ops).toContain('insert');
    expect(m.inserts).toHaveLength(1); // un solo insert con el array completo
    const inserted = m.inserts[0] as Array<{ contract_id: string }>;
    expect(inserted).toHaveLength(3);
    expect(inserted.every((r) => r.contract_id === 'c1')).toBe(true);
  });

  it('createItems([]) no llama a Supabase y devuelve []', async () => {
    const m = createMockClient();
    const result = await createItems('c1', [], m.client);
    expect(result).toEqual([]);
    expect(m.ops).not.toContain('insert');
  });
});

describe('services/items — deleteItem (guard PRD §4)', () => {
  it('elimina el ítem si no tiene avances ni costos vinculados', async () => {
    const m = createMockClient({
      results: [
        { count: 0, error: null }, // progress_reports
        { count: 0, error: null }, // cost_records
        { error: null }, // delete
      ],
    });
    await expect(deleteItem('c1', 'i1', m.client)).resolves.toBeUndefined();
    expect(m.ops).toContain('delete');
  });

  it('bloquea el borrado si el ítem tiene reportes de avance', async () => {
    const m = createMockClient({ results: [{ count: 2, error: null }] });
    await expect(deleteItem('c1', 'i1', m.client)).rejects.toThrow(/reportes de avance/);
    expect(m.ops).not.toContain('delete');
  });

  it('bloquea el borrado si el ítem tiene costos vinculados', async () => {
    const m = createMockClient({
      results: [
        { count: 0, error: null }, // sin avances
        { count: 1, error: null }, // con costos
      ],
    });
    await expect(deleteItem('c1', 'i1', m.client)).rejects.toThrow(/costos reales/);
    expect(m.ops).not.toContain('delete');
  });
});

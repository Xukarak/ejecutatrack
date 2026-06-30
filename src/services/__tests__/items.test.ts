import { describe, it, expect } from 'vitest';
import { deleteItem } from '@/services/items';
import { createMockClient } from '@/test/mock-supabase';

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

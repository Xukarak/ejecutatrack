import { describe, it, expect } from 'vitest';
import { getProgressReports, createProgressReport } from '@/services/progress';
import { createMockClient } from '@/test/mock-supabase';

describe('services/progress', () => {
  it('getProgressReports devuelve [] si el contrato no tiene ítems', async () => {
    const m = createMockClient({ results: [{ data: [], error: null }] });
    const result = await getProgressReports('c1', m.client);
    expect(result).toEqual([]);
  });

  it('getProgressReports devuelve los reportes de los ítems del contrato', async () => {
    const m = createMockClient({
      results: [
        { data: [{ id: 'i1' }, { id: 'i2' }], error: null }, // ítems
        { data: [{ id: 'r1', quantity: 10 }], error: null }, // reportes
      ],
    });
    const result = await getProgressReports('c1', m.client);
    expect(result).toEqual([{ id: 'r1', quantity: 10 }]);
  });

  it('createProgressReport asigna reported_by del usuario autenticado si no se envía', async () => {
    const m = createMockClient({
      authUser: { id: 'user-7' },
      results: [{ data: { id: 'r9' }, error: null }],
    });
    await createProgressReport({ item_id: 'i1', report_date: '2026-06-29', quantity: 5 }, m.client);
    expect((m.inserts[0] as { reported_by: string }).reported_by).toBe('user-7');
  });

  it('createProgressReport lanza error si Supabase falla', async () => {
    const m = createMockClient({ results: [{ data: null, error: { message: 'boom' } }] });
    await expect(
      createProgressReport({ item_id: 'i1', report_date: '2026-06-29', quantity: 5 }, m.client),
    ).rejects.toThrow('boom');
  });
});

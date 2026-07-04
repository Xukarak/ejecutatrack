import { describe, it, expect } from 'vitest';
import {
  getSubcontractors,
  createSubcontractor,
  deleteSubcontractor,
  getPaymentCuts,
  createPaymentCut,
  updatePaymentCutStatus,
  deletePaymentCut,
} from '@/services/subcontractors';
import { createMockClient } from '@/test/mock-supabase';

describe('services/subcontractors', () => {
  it('getSubcontractors devuelve la lista del contrato', async () => {
    const m = createMockClient({ results: [{ data: [{ id: 's1' }], error: null }] });
    const list = await getSubcontractors('c1', m.client);
    expect(list).toEqual([{ id: 's1' }]);
  });

  it('createSubcontractor inyecta el contract_id', async () => {
    const m = createMockClient({ results: [{ data: { id: 's1' }, error: null }] });
    await createSubcontractor('c1', { name: 'Maestro X', document_id: '123' }, m.client);
    expect((m.inserts[0] as { contract_id: string }).contract_id).toBe('c1');
  });

  it('getPaymentCuts devuelve [] si el contrato no tiene subcontratistas', async () => {
    const m = createMockClient({ results: [{ data: [], error: null }] });
    const cuts = await getPaymentCuts('c1', m.client);
    expect(cuts).toEqual([]);
  });

  it('getPaymentCuts resuelve los cortes vía subcontratistas del contrato', async () => {
    const m = createMockClient({
      results: [
        { data: [{ id: 's1' }, { id: 's2' }], error: null }, // subcontratistas
        { data: [{ id: 'cut1' }], error: null }, // cortes
      ],
    });
    const cuts = await getPaymentCuts('c1', m.client);
    expect(cuts).toEqual([{ id: 'cut1' }]);
  });

  it('createPaymentCut siempre nace en estado pendiente', async () => {
    const m = createMockClient({ results: [{ data: { id: 'cut1' }, error: null }] });
    await createPaymentCut(
      {
        subcontractor_id: 's1',
        item_id: 'i1',
        cut_date: '2026-07-01',
        quantity_claimed: 10,
        value_to_pay: 100000,
        social_security_verified: false,
      },
      m.client,
    );
    expect((m.inserts[0] as { status: string }).status).toBe('pendiente');
  });

  it('updatePaymentCutStatus bloquea aprobar sin seguridad social verificada', async () => {
    const m = createMockClient();
    await expect(
      updatePaymentCutStatus({ id: 'cut1', social_security_verified: false }, 'aprobado', m.client),
    ).rejects.toThrow(/seguridad social/);
    expect(m.ops).not.toContain('update');
  });

  it('updatePaymentCutStatus bloquea marcar pagado sin seguridad social verificada', async () => {
    const m = createMockClient();
    await expect(
      updatePaymentCutStatus({ id: 'cut1', social_security_verified: false }, 'pagado', m.client),
    ).rejects.toThrow(/seguridad social/);
  });

  it('updatePaymentCutStatus permite aprobar con seguridad social verificada', async () => {
    const m = createMockClient({
      results: [{ data: { id: 'cut1', status: 'aprobado' }, error: null }],
    });
    const result = await updatePaymentCutStatus(
      { id: 'cut1', social_security_verified: true },
      'aprobado',
      m.client,
    );
    expect(result).toMatchObject({ status: 'aprobado' });
    expect(m.ops).toContain('update');
  });

  it('updatePaymentCutStatus permite rechazar sin necesidad de seguridad social', async () => {
    const m = createMockClient({
      results: [{ data: { id: 'cut1', status: 'rechazado' }, error: null }],
    });
    const result = await updatePaymentCutStatus(
      { id: 'cut1', social_security_verified: false },
      'rechazado',
      m.client,
    );
    expect(result).toMatchObject({ status: 'rechazado' });
  });

  it('deleteSubcontractor bloquea el borrado si tiene cortes registrados', async () => {
    const m = createMockClient({ results: [{ count: 2, error: null }] });
    await expect(deleteSubcontractor('s1', m.client)).rejects.toThrow(/cortes de cobro/);
    expect(m.ops).not.toContain('delete');
  });

  it('deleteSubcontractor elimina si no tiene cortes', async () => {
    const m = createMockClient({ results: [{ count: 0, error: null }, { error: null }] });
    await expect(deleteSubcontractor('s1', m.client)).resolves.toBeUndefined();
    expect(m.ops).toContain('delete');
  });

  it('deletePaymentCut bloquea eliminar un corte pagado (registro contable)', async () => {
    const m = createMockClient();
    await expect(deletePaymentCut({ id: 'cut1', status: 'pagado' }, m.client)).rejects.toThrow(
      /registro contable/,
    );
    expect(m.ops).not.toContain('delete');
  });

  it('deletePaymentCut elimina cortes en otros estados', async () => {
    const m = createMockClient({ results: [{ error: null }] });
    await expect(
      deletePaymentCut({ id: 'cut1', status: 'pendiente' }, m.client),
    ).resolves.toBeUndefined();
    expect(m.ops).toContain('delete');
  });
});

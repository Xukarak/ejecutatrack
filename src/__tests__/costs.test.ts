import { describe, it, expect } from 'vitest';
import {
  getCostRecords,
  createCostRecord,
  updateCostRecord,
  deleteCostRecord,
} from '@/services/costs';
import { createMockClient } from '@/test/mock-supabase';
import { CostRecord } from '@/types/schema';

const sampleCost: Omit<CostRecord, 'id' | 'contract_id' | 'created_at'> = {
  date: '2026-06-30',
  category: 'materiales',
  concept: 'Compra de asfalto',
  value: 1250000,
  provider: 'Asfaltos S.A.',
  item_id: null,
  support_url: null,
  observations: null,
};

describe('Servicio de Costos Reales / Egresos (Hito 4)', () => {
  describe('createCostRecord', () => {
    it('Debe registrar un costo exitosamente si el valor es positivo', async () => {
      const m = createMockClient({
        results: [{ data: { id: 'cost-1', contract_id: 'c-123', ...sampleCost }, error: null }],
      });

      const result = await createCostRecord('c-123', sampleCost, m.client);

      expect(result).toMatchObject({ id: 'cost-1', contract_id: 'c-123', value: 1250000 });
      expect(m.inserts[0]).toMatchObject({ contract_id: 'c-123', value: 1250000 });
    });

    it('Debe fallar con error descriptivo si el valor es menor o igual a cero', async () => {
      const m = createMockClient({});
      const invalidCost = { ...sampleCost, value: 0 };

      await expect(createCostRecord('c-123', invalidCost, m.client)).rejects.toThrow(
        'El valor del egreso debe ser mayor que cero.',
      );
    });
  });

  describe('getCostRecords', () => {
    it('Debe retornar listado completo de costos de un contrato', async () => {
      const mockList = [
        { id: 'cost-1', contract_id: 'c-123', value: 50000, date: '2026-06-30' },
        { id: 'cost-2', contract_id: 'c-123', value: 80000, date: '2026-06-29' },
      ];
      const m = createMockClient({
        results: [{ data: mockList, error: null }],
      });

      const list = await getCostRecords('c-123', m.client);

      expect(list).toHaveLength(2);
      expect(list[0]).toMatchObject({ id: 'cost-1', value: 50000 });
    });

    it('Debe aplicar filtros opcionales de categoría y fechas', async () => {
      const m = createMockClient({
        results: [{ data: [], error: null }],
      });

      await getCostRecords('c-123', m.client, {
        category: 'materiales',
        startDate: '2026-06-01',
        endDate: '2026-06-30',
      });

      // El mock almacena las consultas encadenadas de supabase.
      // Validamos que se invocaron los filtros correspondientes.
      expect(m.eqs).toContainEqual({ col: 'category', val: 'materiales' });
      expect(m.gtes).toContainEqual({ col: 'date', val: '2026-06-01' });
      expect(m.ltes).toContainEqual({ col: 'date', val: '2026-06-30' });
    });
  });

  describe('updateCostRecord', () => {
    it('Debe actualizar datos y validar el valor positivo si se modifica', async () => {
      const m = createMockClient({
        results: [{ data: { id: 'cost-1', value: 9999 }, error: null }],
      });

      const result = await updateCostRecord('c-123', 'cost-1', { value: 9999 }, m.client);

      expect(result.value).toBe(9999);
      expect(m.ops).toContain('update');
    });

    it('Debe fallar al actualizar si el valor es menor o igual a cero', async () => {
      const m = createMockClient({});

      await expect(updateCostRecord('c-123', 'cost-1', { value: -100 }, m.client)).rejects.toThrow(
        'El valor del egreso debe ser mayor que cero.',
      );
    });
  });

  describe('deleteCostRecord', () => {
    it('Debe invocar el método delete correctamente', async () => {
      const m = createMockClient({
        results: [{ error: null }],
      });

      await deleteCostRecord('c-123', 'cost-1', m.client);

      expect(m.ops).toContain('delete');
    });
  });
});

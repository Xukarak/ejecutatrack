import { describe, it, expect } from 'vitest';

interface MockItem {
  id: string;
  quantity: number;
  unit_value: number;
}

interface MockScheduleEntry {
  item_id: string;
  yearMonth: string;
  planned_quantity: number;
}

// Función de lógica pura de avance programado acumulado para la Curva S (FORMULAS §4)
function calculateScurve(
  items: MockItem[],
  months: string[],
  schedule: MockScheduleEntry[],
): { yearMonth: string; accumulated: number; percentage: number }[] {
  const totalBudget = items.reduce((acc, curr) => acc + curr.quantity * curr.unit_value, 0);
  if (totalBudget === 0) return [];

  let accumulated = 0;
  const result = [];

  for (const month of months) {
    let monthlyValue = 0;
    for (const item of items) {
      const entry = schedule.find((s) => s.item_id === item.id && s.yearMonth === month);
      if (entry) {
        monthlyValue += entry.planned_quantity * item.unit_value;
      }
    }
    accumulated += monthlyValue;
    const percentage = (accumulated / totalBudget) * 100;
    result.push({
      yearMonth: month,
      accumulated,
      percentage: Math.min(percentage, 100),
    });
  }

  return result;
}

describe('Pruebas de Cronograma y Curva S Planeada (Hito 3 - SPEC-03)', () => {
  const mockItems: MockItem[] = [
    { id: '1', quantity: 100, unit_value: 50000 }, // 5.000.000 (VTP total = 15M)
    { id: '2', quantity: 200, unit_value: 30000 }, // 6.000.000
    { id: '3', quantity: 50, unit_value: 80000 }, // 4.000.000
  ];

  const mockMonths = ['2026-06', '2026-07', '2026-08'];

  it('Debe calcular avance acumulado de Curva S mes a mes correctamente', () => {
    const mockSchedule: MockScheduleEntry[] = [
      // Mes 1: 2026-06
      { item_id: '1', yearMonth: '2026-06', planned_quantity: 40 }, // 2.000.000
      { item_id: '2', yearMonth: '2026-06', planned_quantity: 50 }, // 1.500.000
      // Mes 2: 2026-07
      { item_id: '1', yearMonth: '2026-07', planned_quantity: 40 }, // 2.000.000
      { item_id: '2', yearMonth: '2026-07', planned_quantity: 100 }, // 3.000.000
      { item_id: '3', yearMonth: '2026-07', planned_quantity: 20 }, // 1.600.000
      // Mes 3: 2026-08
      { item_id: '1', yearMonth: '2026-08', planned_quantity: 20 }, // 1.000.000
      { item_id: '2', yearMonth: '2026-08', planned_quantity: 50 }, // 1.500.000
      { item_id: '3', yearMonth: '2026-08', planned_quantity: 30 }, // 2.400.000
    ];

    const result = calculateScurve(mockItems, mockMonths, mockSchedule);

    expect(result).toHaveLength(3);

    // Mes 1: acumulado = 3.500.000, pct = 3.5M / 15M = 23.33%
    expect(result[0].accumulated).toBe(3500000);
    expect(result[0].percentage).toBeCloseTo(23.333, 2);

    // Mes 2: acumulado = 3.5M + 6.6M = 10.100.000, pct = 10.1M / 15M = 67.33%
    expect(result[1].accumulated).toBe(10100000);
    expect(result[1].percentage).toBeCloseTo(67.333, 2);

    // Mes 3: acumulado = 10.1M + 4.9M = 15.000.000, pct = 100%
    expect(result[2].accumulated).toBe(15000000);
    expect(result[2].percentage).toBe(100);
  });

  it('Debe retornar arreglo vacío y no arrojar división por cero si el presupuesto es 0', () => {
    const result = calculateScurve([], mockMonths, []);
    expect(result).toHaveLength(0);
  });
});

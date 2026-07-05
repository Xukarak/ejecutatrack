import { describe, it, expect } from 'vitest';
import { generateMonthlyPeriods, agruparCantidadPorMes } from '@/lib/periods';

describe('generateMonthlyPeriods — Hito 8', () => {
  it('genera un período por cada mes calendario entre las fechas dadas', () => {
    const months = generateMonthlyPeriods('2026-01-15', '2026-03-10');
    expect(months).toHaveLength(3);
    expect(months[0]).toEqual({
      yearMonth: '2026-01',
      start: '2026-01-01',
      end: '2026-01-31',
      label: 'Ene 2026',
    });
    expect(months[1].yearMonth).toBe('2026-02');
    expect(months[2]).toEqual({
      yearMonth: '2026-03',
      start: '2026-03-01',
      end: '2026-03-31',
      label: 'Mar 2026',
    });
  });

  it('un solo mes si start y end caen en el mismo mes', () => {
    const months = generateMonthlyPeriods('2026-06-01', '2026-06-28');
    expect(months).toHaveLength(1);
    expect(months[0].yearMonth).toBe('2026-06');
  });

  it('cruza correctamente el fin de año', () => {
    const months = generateMonthlyPeriods('2026-11-01', '2027-02-01');
    expect(months.map((m) => m.yearMonth)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(months[2].label).toBe('Ene 2027');
  });

  it('calcula el último día del mes correctamente (incluye febrero)', () => {
    const months = generateMonthlyPeriods('2028-02-01', '2028-02-28');
    // 2028 es bisiesto
    expect(months[0].end).toBe('2028-02-29');
  });

  it('devuelve [] si falta alguna fecha', () => {
    expect(generateMonthlyPeriods('', '2026-06-30')).toEqual([]);
    expect(generateMonthlyPeriods('2026-06-01', '')).toEqual([]);
  });
});

describe('agruparCantidadPorMes — Hito 8', () => {
  const months = generateMonthlyPeriods('2026-06-01', '2026-08-31');

  it('agrupa cantidades por ítem y por mes', () => {
    const reports = [
      { item_id: 'i1', report_date: '2026-06-10', quantity: 10 },
      { item_id: 'i1', report_date: '2026-06-20', quantity: 5 },
      { item_id: 'i1', report_date: '2026-07-01', quantity: 20 },
      { item_id: 'i2', report_date: '2026-08-15', quantity: 8 },
    ];

    const result = agruparCantidadPorMes(reports, months);

    expect(result.i1['2026-06']).toBe(15);
    expect(result.i1['2026-07']).toBe(20);
    expect(result.i1['2026-08']).toBeUndefined();
    expect(result.i2['2026-08']).toBe(8);
  });

  it('ignora reportes fuera del rango de meses (no lanza error)', () => {
    const reports = [
      { item_id: 'i1', report_date: '2026-05-31', quantity: 100 }, // antes del rango
      { item_id: 'i1', report_date: '2026-09-01', quantity: 50 }, // después del rango
    ];

    const result = agruparCantidadPorMes(reports, months);
    expect(result.i1).toBeUndefined();
  });

  it('incluye reportes en los límites exactos de period_start/period_end', () => {
    const reports = [
      { item_id: 'i1', report_date: '2026-06-01', quantity: 1 }, // exacto inicio
      { item_id: 'i1', report_date: '2026-06-30', quantity: 2 }, // exacto fin
    ];

    const result = agruparCantidadPorMes(reports, months);
    expect(result.i1['2026-06']).toBe(3);
  });

  it('devuelve {} si no hay reportes', () => {
    expect(agruparCantidadPorMes([], months)).toEqual({});
  });
});

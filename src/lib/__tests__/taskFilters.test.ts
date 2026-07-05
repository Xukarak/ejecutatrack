import { describe, it, expect } from 'vitest';
import {
  getWeekStart,
  filterTasksByPeriod,
  deriveAvailableMonths,
  deriveAvailableWeeks,
} from '@/lib/taskFilters';

describe('getWeekStart — semana lunes-domingo', () => {
  it('un lunes devuelve el mismo día', () => {
    expect(getWeekStart('2026-07-06')).toBe('2026-07-06'); // lunes
  });

  it('un domingo devuelve el lunes anterior', () => {
    expect(getWeekStart('2026-07-12')).toBe('2026-07-06'); // domingo de esa semana
  });

  it('un miércoles devuelve el lunes de esa semana', () => {
    expect(getWeekStart('2026-07-08')).toBe('2026-07-06');
  });
});

describe('filterTasksByPeriod', () => {
  const tasks = [
    { contract_id: 'c1', due_date: '2026-07-06' }, // lunes
    { contract_id: 'c1', due_date: '2026-07-20' },
    { contract_id: 'c2', due_date: '2026-07-08' },
    { contract_id: 'c1', due_date: null },
  ];

  it('sin filtros devuelve todas las tareas', () => {
    expect(filterTasksByPeriod(tasks, {})).toHaveLength(4);
  });

  it('filtra por proyecto', () => {
    const result = filterTasksByPeriod(tasks, { contractId: 'c2' });
    expect(result).toHaveLength(1);
    expect(result[0].contract_id).toBe('c2');
  });

  it('filtra por mes', () => {
    const result = filterTasksByPeriod(tasks, { month: '2026-07' });
    expect(result).toHaveLength(3); // las 3 con due_date en julio (null se excluye)
  });

  it('filtra por semana (lunes-domingo)', () => {
    const result = filterTasksByPeriod(tasks, { week: '2026-07-06' });
    expect(result).toHaveLength(2); // c1 (lunes) y c2 (miércoles misma semana)
  });

  it('proyecto es combinable con mes', () => {
    const result = filterTasksByPeriod(tasks, { contractId: 'c1', month: '2026-07' });
    expect(result).toHaveLength(2);
  });

  it('tareas sin due_date se excluyen de filtros por mes o semana', () => {
    expect(filterTasksByPeriod(tasks, { month: '2026-08' })).toHaveLength(0);
    expect(filterTasksByPeriod(tasks, { week: '2026-08-03' })).toHaveLength(0);
  });
});

describe('deriveAvailableMonths / deriveAvailableWeeks', () => {
  it('deriva meses únicos y ordenados', () => {
    expect(deriveAvailableMonths(['2026-07-06', '2026-07-20', '2026-06-01', null])).toEqual([
      '2026-06',
      '2026-07',
    ]);
  });

  it('deriva semanas únicas (lunes) y ordenadas', () => {
    expect(deriveAvailableWeeks(['2026-07-08', '2026-07-06', undefined])).toEqual(['2026-07-06']);
  });
});

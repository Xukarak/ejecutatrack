import { describe, it, expect } from 'vitest';
import { curvaAcumulada, type CurvaItem, type CurvaEntrada } from '@/lib/finance';

// Prueba sobre el CÓDIGO REAL (finance.curvaAcumulada), no una copia.
// Ejemplo basado en docs/specs/FINANCIAL_FORMULAS.md (VTP = 15.000.000).
describe('finance.curvaAcumulada — Curva S planeada (Hito 3)', () => {
  const items: CurvaItem[] = [
    { id: '1', cantidadContratada: 100, valorUnitario: 50000 }, // 5.000.000
    { id: '2', cantidadContratada: 200, valorUnitario: 30000 }, // 6.000.000
    { id: '3', cantidadContratada: 50, valorUnitario: 80000 }, // 4.000.000
  ];
  const periodos = ['2026-06', '2026-07', '2026-08'];

  it('acumula valor y porcentaje mes a mes', () => {
    const entradas: CurvaEntrada[] = [
      { itemId: '1', periodo: '2026-06', cantidad: 40 }, // 2.000.000
      { itemId: '2', periodo: '2026-06', cantidad: 50 }, // 1.500.000
      { itemId: '1', periodo: '2026-07', cantidad: 40 }, // 2.000.000
      { itemId: '2', periodo: '2026-07', cantidad: 100 }, // 3.000.000
      { itemId: '3', periodo: '2026-07', cantidad: 20 }, // 1.600.000
      { itemId: '1', periodo: '2026-08', cantidad: 20 }, // 1.000.000
      { itemId: '2', periodo: '2026-08', cantidad: 50 }, // 1.500.000
      { itemId: '3', periodo: '2026-08', cantidad: 30 }, // 2.400.000
    ];

    const r = curvaAcumulada(items, periodos, entradas);
    expect(r).toHaveLength(3);

    expect(r[0].acumulado.toNumber()).toBe(3500000);
    expect(r[0].porcentaje.toFixed(2)).toBe('23.33');

    expect(r[1].acumulado.toNumber()).toBe(10100000);
    expect(r[1].porcentaje.toFixed(2)).toBe('67.33');

    expect(r[2].acumulado.toNumber()).toBe(15000000);
    expect(r[2].porcentaje.toFixed(2)).toBe('100.00');
  });

  it('topa cada punto en 100% aunque se sobre-programe', () => {
    const entradas: CurvaEntrada[] = [{ itemId: '1', periodo: '2026-06', cantidad: 1000 }];
    const r = curvaAcumulada(items, periodos, entradas);
    expect(r[0].porcentaje.toNumber()).toBe(100);
  });

  it('devuelve [] si el presupuesto total es 0 (sin división por cero)', () => {
    expect(curvaAcumulada([], periodos, [])).toHaveLength(0);
  });
});

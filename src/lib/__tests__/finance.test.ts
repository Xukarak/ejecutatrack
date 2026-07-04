import { describe, it, expect } from 'vitest';
import { Decimal } from 'decimal.js';
import {
  valorTotalItem,
  valorTotalPresupuesto,
  pesoPorcentual,
  avancePorcentaje,
  avancePonderado,
  desviacionCronograma,
  suma,
  excedeCantidadEjecutada,
  type ItemPresupuesto,
} from '@/lib/finance';

// Ejemplo validado de docs/specs/FINANCIAL_FORMULAS.md §8
const items: ItemPresupuesto[] = [
  { cantidad: 100, valorUnitario: 50000 }, // 5.000.000
  { cantidad: 200, valorUnitario: 30000 }, // 6.000.000
  { cantidad: 50, valorUnitario: 80000 }, // 4.000.000
];

describe('finance — presupuesto y avance (sin punto flotante)', () => {
  it('valorTotalItem calcula cantidad × valor unitario', () => {
    expect(valorTotalItem(100, 50000).toFixed(2)).toBe('5000000.00');
  });

  it('valorTotalPresupuesto suma todos los ítems', () => {
    expect(valorTotalPresupuesto(items).toFixed(2)).toBe('15000000.00');
  });

  it('pesoPorcentual coincide con el ejemplo documentado', () => {
    const vtp = valorTotalPresupuesto(items);
    expect(pesoPorcentual(5000000, vtp).toFixed(4)).toBe('33.3333');
    expect(pesoPorcentual(6000000, vtp).toFixed(4)).toBe('40.0000');
    expect(pesoPorcentual(4000000, vtp).toFixed(4)).toBe('26.6667');
  });

  it('la suma de pesos porcentuales es 100% (±0.01)', () => {
    const vtp = valorTotalPresupuesto(items);
    const suma = items
      .map((it) => pesoPorcentual(valorTotalItem(it.cantidad, it.valorUnitario), vtp))
      .reduce((acc, p) => acc.plus(p), new Decimal(0));
    expect(Number(suma.toFixed(2))).toBeCloseTo(100, 2);
  });

  it('evita división por cero (presupuesto 0 → peso 0)', () => {
    expect(pesoPorcentual(1000, 0).toString()).toBe('0');
  });

  it('avancePorcentaje calcula ejecutado/contratado y maneja casos límite', () => {
    expect(avancePorcentaje(60, 100).toFixed(2)).toBe('60.00');
    expect(avancePorcentaje(5, 0).toString()).toBe('0'); // sin división por cero
    expect(avancePorcentaje(120, 100).toFixed(2)).toBe('120.00'); // excedente permitido
  });
});

describe('finance — avance ponderado y desviación (Hito 3)', () => {
  // Mismo presupuesto del ejemplo (VTP = 15.000.000)
  const itemsAvance = [
    { cantidad: 60, contratada: 100, valorUnitario: 50000 }, // VE 3.000.000
    { cantidad: 100, contratada: 200, valorUnitario: 30000 }, // VE 3.000.000
    { cantidad: 20, contratada: 50, valorUnitario: 80000 }, // VE 1.600.000
  ];

  it('avancePonderado = VEF / VTP × 100', () => {
    // VEF = 7.600.000 ; VTP = 15.000.000 → 50.6667%
    expect(avancePonderado(itemsAvance).toFixed(4)).toBe('50.6667');
  });

  it('avancePonderado devuelve 0 si el presupuesto es 0', () => {
    expect(avancePonderado([]).toString()).toBe('0');
  });

  it('desviacionCronograma = real − programado (negativo = atraso)', () => {
    expect(desviacionCronograma(50.6667, 57.3333).toFixed(4)).toBe('-6.6666');
  });

  it('suma acumula valores con precisión (Costo Real Acumulado)', () => {
    expect(suma([0.1, 0.2]).toNumber()).toBe(0.3); // sin error de coma flotante
    expect(suma([1000000, 2500000, 300000]).toNumber()).toBe(3800000);
    expect(suma([]).toNumber()).toBe(0);
  });
});

describe('excedeCantidadEjecutada — alerta de sobre-cobro (Hito 6)', () => {
  it('no excede si lo cobrado + lo nuevo es menor o igual al ejecutado', () => {
    expect(excedeCantidadEjecutada(100, [40, 30], 30)).toBe(false); // 100 vs 100
    expect(excedeCantidadEjecutada(100, [40, 30], 20)).toBe(false); // 90 vs 100
  });

  it('excede si lo cobrado + lo nuevo supera el ejecutado', () => {
    expect(excedeCantidadEjecutada(100, [40, 30], 31)).toBe(true); // 101 vs 100
  });

  it('funciona sin cortes previos confirmados', () => {
    expect(excedeCantidadEjecutada(50, [], 60)).toBe(true);
    expect(excedeCantidadEjecutada(50, [], 40)).toBe(false);
  });

  it('cantidadNueva es opcional (verificar el acumulado ya confirmado)', () => {
    expect(excedeCantidadEjecutada(100, [60, 60])).toBe(true); // 120 vs 100, sin cantidad nueva
  });
});

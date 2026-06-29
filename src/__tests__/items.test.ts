import { describe, it, expect } from 'vitest';
import {
  valorTotalItem,
  valorTotalPresupuesto,
  pesoPorcentual,
  ItemPresupuesto,
} from '@/lib/finance';

describe('Pruebas de Presupuesto y Pesos Porcentuales (Hito 2 - SPEC-02)', () => {
  describe('valorTotalItem', () => {
    it('Debe calcular el valor total multiplicando cantidad por precio unitario', () => {
      expect(valorTotalItem(10, 15000).toNumber()).toBe(150000);
      expect(valorTotalItem('120.5', '3500').toNumber()).toBe(421750);
    });

    it('Debe retornar 0 si cantidad o precio unitario es 0', () => {
      expect(valorTotalItem(0, 50000).toNumber()).toBe(0);
      expect(valorTotalItem(120, 0).toNumber()).toBe(0);
    });
  });

  describe('valorTotalPresupuesto', () => {
    it('Debe sumar los subtotales de todos los ítems', () => {
      const items: ItemPresupuesto[] = [
        { cantidad: 100, valorUnitario: 50000 }, // 5.000.000
        { cantidad: 200, valorUnitario: 30000 }, // 6.000.000
        { cantidad: 50, valorUnitario: 80000 }, // 4.000.000
      ];
      expect(valorTotalPresupuesto(items).toNumber()).toBe(15000000);
    });

    it('Debe retornar 0 si no hay ítems en el presupuesto', () => {
      expect(valorTotalPresupuesto([]).toNumber()).toBe(0);
    });
  });

  describe('pesoPorcentual (Cuadre de Tolerancia)', () => {
    it('Debe calcular el porcentaje ponderado exacto del presupuesto', () => {
      const totalPresupuesto = 15000000;
      const peso1 = pesoPorcentual(5000000, totalPresupuesto);
      const peso2 = pesoPorcentual(6000000, totalPresupuesto);
      const peso3 = pesoPorcentual(4000000, totalPresupuesto);

      expect(peso1.toNumber()).toBe(33.333333333333336);
      expect(peso2.toNumber()).toBe(40);
      expect(peso3.toNumber()).toBe(26.666666666666668);

      // La suma exacta debe dar 100%
      const suma = peso1.plus(peso2).plus(peso3);
      expect(suma.toNumber()).toBe(100);
    });

    it('Debe retornar 0% y no fallar (división por cero) si el total es 0', () => {
      expect(pesoPorcentual(1000000, 0).toNumber()).toBe(0);
    });
  });
});

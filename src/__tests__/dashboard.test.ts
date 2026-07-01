import { describe, it, expect } from 'vitest';
import {
  calcularUAIU,
  calcularIVA,
  calcularDeducciones,
  calcularUtilidadNeta,
  DeduccionConfig,
} from '@/lib/finance';
import { Decimal } from 'decimal.js';

describe('Pruebas de Dashboard Técnico-Financiero (Hito 5 - SPEC-05)', () => {
  // Datos del ejemplo numérico validado en docs/specs/FINANCIAL_FORMULAS.md §8
  const VEF = 7600000;
  const CRA = 5200000;
  const aiuUtilidadPct = 5;
  const ivaPct = 19;

  const mockDeducciones: DeduccionConfig[] = [
    { name: 'Retención en la fuente', percentage: 2.5, base: 'valor_ejecutado' },
    { name: 'Retención de ICA', percentage: 0.7, base: 'valor_ejecutado' },
    { name: 'Estampilla Pro-Cultura', percentage: 1.0, base: 'valor_ejecutado' },
    { name: 'Estampilla Pro-Desarrollo', percentage: 2.0, base: 'valor_ejecutado' },
  ];

  it('Debe calcular UAIU del AIU sobre el VEF', () => {
    // 5% de 7.600.000 = 380.000
    const uaiu = calcularUAIU(VEF, aiuUtilidadPct);
    expect(uaiu.toNumber()).toBe(380000);
  });

  it('Debe calcular IVA sobre la Utilidad del AIU (UAIU)', () => {
    // 19% de 380.000 = 72.200
    const uaiu = 380000;
    const iva = calcularIVA(uaiu, ivaPct);
    expect(iva.toNumber()).toBe(72200);
  });

  it('Debe calcular la sumatoria de Deducciones Variables de la Lista', () => {
    // Retención fuente (2.5% de 7.6M) = 190.000
    // Retención ICA (0.7% de 7.6M) = 53.200
    // Estampilla Pro-Cultura (1% de 7.6M) = 76.000
    // Estampilla Pro-Desarrollo (2% de 7.6M) = 152.000
    // Total lista = 471.200
    const uaiu = 380000;
    const res = calcularDeducciones(VEF, uaiu, mockDeducciones);

    expect(res.total.toNumber()).toBe(471200);
    expect(res.detalle).toHaveLength(4);
    expect(res.detalle[0]).toMatchObject({
      name: 'Retención en la fuente',
      monto: new Decimal(190000),
    });
  });

  it('Debe calcular Utilidad Bruta, Neta y Margen de Rentabilidad', () => {
    // VEF = 7.600.000, CRA = 5.200.000 -> Utilidad Bruta = 2.400.000
    // IVA = 72.200, Deducciones Lista = 471.200 -> Total Deducciones = 543.400
    // Utilidad Neta = 2.400.000 - 543.400 = 1.856.600
    // Margen (%) = 1.856.600 / 7.600.000 * 100 = 24.4289%
    const iva = 72200;
    const totalDeducciones = 471200;

    const res = calcularUtilidadNeta(VEF, CRA, iva, totalDeducciones);

    expect(res.bruta.toNumber()).toBe(2400000);
    expect(res.neta.toNumber()).toBe(1856600);
    expect(res.margen.toNumber()).toBeCloseTo(24.43, 2);
  });

  it('Debe retornar 0% de margen y no fallar (división por cero) si VEF es 0', () => {
    const res = calcularUtilidadNeta(0, 500000, 0, 0);
    expect(res.bruta.toNumber()).toBe(-500000);
    expect(res.neta.toNumber()).toBe(-500000);
    expect(res.margen.toNumber()).toBe(0);
  });
});

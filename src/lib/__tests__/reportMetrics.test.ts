import { describe, expect, it } from 'vitest';
import {
  computeContractMetrics,
  computeCostsByCategory,
  computeCostsTotal,
} from '@/lib/reportMetrics';
import type {
  ContractDeduction,
  ContractItem,
  CostRecord,
  ProgressReport,
  TaxSettings,
} from '@/types/schema';

describe('reportMetrics — métricas compartidas Dashboard/Reportes', () => {
  const items: ContractItem[] = [
    {
      id: 'i1',
      contract_id: 'c1',
      chapter: 'Actividades preliminares',
      code: 'EXC',
      description: 'Excavación manual',
      unit: 'm3',
      quantity: 100,
      unit_value: 50000,
    },
    {
      id: 'i2',
      contract_id: 'c1',
      chapter: 'Concretos',
      code: 'CON',
      description: 'Concreto simple',
      unit: 'm3',
      quantity: 200,
      unit_value: 30000,
    },
    {
      id: 'i3',
      contract_id: 'c1',
      chapter: 'Acabados',
      code: 'ACA',
      description: 'Acabado',
      unit: 'm2',
      quantity: 50,
      unit_value: 80000,
    },
  ];

  const reports: ProgressReport[] = [
    { id: 'p1', item_id: 'i1', report_date: '2026-07-01', quantity: 60 },
    { id: 'p2', item_id: 'i2', report_date: '2026-07-01', quantity: 100 },
    { id: 'p3', item_id: 'i3', report_date: '2026-07-01', quantity: 20 },
  ];

  const costs: CostRecord[] = [
    {
      id: 'co1',
      contract_id: 'c1',
      date: '2026-07-01',
      category: 'mano_obra',
      concept: 'Cuadrilla',
      value: 4200000,
    },
    {
      id: 'co2',
      contract_id: 'c1',
      date: '2026-07-02',
      category: 'materiales',
      concept: 'Agregados',
      value: 1000000,
    },
  ];

  const taxSettings: TaxSettings = {
    contract_id: 'c1',
    iva_pct: 19,
    aiu_administracion_pct: 10,
    aiu_imprevistos_pct: 5,
    aiu_utilidad_pct: 5,
  };

  const deductions: ContractDeduction[] = [
    {
      id: 'd1',
      contract_id: 'c1',
      name: 'Retención en la fuente',
      percentage: 2.5,
      base: 'valor_ejecutado',
    },
    {
      id: 'd2',
      contract_id: 'c1',
      name: 'Retención de ICA',
      percentage: 0.7,
      base: 'valor_ejecutado',
    },
    {
      id: 'd3',
      contract_id: 'c1',
      name: 'Estampilla Pro-Cultura',
      percentage: 1,
      base: 'valor_ejecutado',
    },
    {
      id: 'd4',
      contract_id: 'c1',
      name: 'Estampilla Pro-Desarrollo',
      percentage: 2,
      base: 'valor_ejecutado',
    },
  ];

  it('calcula exactamente las métricas que comparten Dashboard y Reportes', () => {
    const metrics = computeContractMetrics(items, reports, costs, taxSettings, deductions);

    expect(metrics.vtp).toBe(15000000);
    expect(metrics.vef).toBe(7600000);
    expect(metrics.cra).toBe(5200000);
    expect(metrics.uaiu).toBe(380000);
    expect(metrics.iva).toBe(72200);
    expect(metrics.totalDeducciones).toBe(471200);
    expect(metrics.utilidadBruta).toBe(2400000);
    expect(metrics.utilidadNeta).toBe(1856600);
    expect(metrics.margen).toBeCloseTo(24.43, 2);
    expect(metrics.deduccionesDetalle).toHaveLength(4);
  });

  it('maneja contrato vacío sin división por cero', () => {
    const metrics = computeContractMetrics([], [], [], null, []);

    expect(metrics.vtp).toBe(0);
    expect(metrics.vef).toBe(0);
    expect(metrics.cra).toBe(0);
    expect(metrics.uaiu).toBe(0);
    expect(metrics.iva).toBe(0);
    expect(metrics.utilidadNeta).toBe(0);
    expect(metrics.margen).toBe(0);
    expect(metrics.deduccionesDetalle).toEqual([]);
  });

  it('totaliza costos por categoría con precisión decimal', () => {
    const byCategory = computeCostsByCategory([
      ...costs,
      { ...costs[0], id: 'co3', value: 0.1 },
      { ...costs[0], id: 'co4', value: 0.2 },
    ]);

    expect(byCategory).toEqual([
      { category: 'materiales', value: 1000000 },
      { category: 'mano_obra', value: 4200000.3 },
    ]);
    expect(computeCostsTotal(byCategory)).toBe(5200000.3);
  });
});

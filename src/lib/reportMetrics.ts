import { Decimal } from 'decimal.js';
import {
  calcularUAIU,
  calcularIVA,
  calcularDeducciones,
  calcularUtilidadNeta,
  calcularKPIsBase,
  suma,
  DeduccionCalculada,
} from '@/lib/finance';
import {
  ContractItem,
  CostRecord,
  TaxSettings,
  ContractDeduction,
  ProgressReport,
  CostCategory,
} from '@/types/schema';

/**
 * Wiring de agregación compartido entre el Dashboard Técnico-Financiero (Hito 5) y el
 * módulo de Reportes (Hito 7): ambos deben mostrar exactamente los mismos números, por lo
 * que consumen esta misma función en vez de recalcular por separado (docs/specs/reports.spec.md §4).
 */

export interface ContractMetrics {
  vtp: number;
  vef: number;
  cra: number;
  uaiu: number;
  iva: number;
  ivaPct: number;
  totalDeducciones: number;
  utilidadBruta: number;
  utilidadNeta: number;
  margen: number;
  deduccionesDetalle: DeduccionCalculada[];
}

export function computeContractMetrics(
  items: ContractItem[],
  reports: ProgressReport[],
  costs: CostRecord[],
  taxSettings: TaxSettings | null,
  deductions: ContractDeduction[],
): ContractMetrics {
  // Cantidad ejecutada acumulada por ítem (a partir de los reportes de avance)
  const accumulatedByItem: Record<string, number> = {};
  for (const r of reports) {
    accumulatedByItem[r.item_id] = (accumulatedByItem[r.item_id] || 0) + r.quantity;
  }

  const {
    vtp: vtpDec,
    vef: vefDec,
    cra: craDec,
  } = calcularKPIsBase(
    items.map((i) => ({ id: i.id, cantidadContratada: i.quantity, valorUnitario: i.unit_value })),
    accumulatedByItem,
    costs.map((c) => c.value),
  );
  const vtp = vtpDec.toNumber();
  const vef = vefDec.toNumber();
  const cra = craDec.toNumber();

  // AIU & IVA
  const uaiuPct = taxSettings?.aiu_utilidad_pct ?? 0;
  const ivaPct = taxSettings?.iva_pct ?? 0;

  const uaiu = calcularUAIU(vef, uaiuPct).toNumber();
  const iva = calcularIVA(uaiu, ivaPct).toNumber();

  // Deducciones variables
  const formattedDeductions = deductions.map((d) => ({
    name: d.name,
    percentage: d.percentage,
    base: d.base,
  }));
  const dedCalc = calcularDeducciones(vef, uaiu, formattedDeductions);
  const totalDeducciones = dedCalc.total.toNumber();

  // Utilidad & Margen
  const utilRes = calcularUtilidadNeta(vef, cra, iva, totalDeducciones);

  return {
    vtp,
    vef,
    cra,
    uaiu,
    iva,
    ivaPct, // porcentaje realmente usado en el cálculo (fuente única para mostrar en UI)
    totalDeducciones,
    utilidadBruta: utilRes.bruta.toNumber(),
    utilidadNeta: utilRes.neta.toNumber(),
    margen: utilRes.margen.toNumber(),
    deduccionesDetalle: dedCalc.detalle,
  };
}

export interface CategoryTotal {
  category: CostCategory;
  value: number;
}

const COST_CATEGORY_KEYS: CostCategory[] = [
  'materiales',
  'mano_obra',
  'equipos',
  'transporte',
  'seguridad_social',
  'administrativos',
  'otros',
];

/** Totaliza costos por categoría (precisión decimal), omitiendo categorías en 0. */
export function computeCostsByCategory(costs: CostRecord[]): CategoryTotal[] {
  const totals: Record<CostCategory, Decimal> = Object.fromEntries(
    COST_CATEGORY_KEYS.map((k) => [k, new Decimal(0)]),
  ) as Record<CostCategory, Decimal>;

  for (const c of costs) {
    const key = totals[c.category] !== undefined ? c.category : 'otros';
    totals[key] = totals[key].plus(c.value);
  }

  return COST_CATEGORY_KEYS.map((category) => ({
    category,
    value: totals[category].toNumber(),
  })).filter((c) => c.value > 0);
}

/** Total general de costos (para el centro del donut / reporte), con precisión decimal. */
export function computeCostsTotal(costsByCategory: CategoryTotal[]): number {
  return suma(costsByCategory.map((c) => c.value)).toNumber();
}

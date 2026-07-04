import { Decimal } from 'decimal.js';

/**
 * Utilidades de cálculo financiero de EjecutaTrack.
 *
 * REGLA OBLIGATORIA (ver ARCHITECTURE.md §1.1 y docs/specs/FINANCIAL_FORMULAS.md §0):
 * ningún cálculo financiero usa el `number` nativo de JavaScript. Todo opera con
 * `Decimal` (decimal.js) y solo se redondea al presentar. Estas funciones reciben
 * valores como `Decimal.Value` (string | number | Decimal) y devuelven `Decimal`.
 */

export interface ItemPresupuesto {
  cantidad: Decimal.Value;
  valorUnitario: Decimal.Value;
}

/** Valor Total del Ítem = Cantidad × Valor Unitario (FORMULAS §2). */
export function valorTotalItem(cantidad: Decimal.Value, valorUnitario: Decimal.Value): Decimal {
  return new Decimal(cantidad).times(valorUnitario);
}

/** Valor Total del Presupuesto = Σ Valores Totales de los ítems (FORMULAS §2). */
export function valorTotalPresupuesto(items: ItemPresupuesto[]): Decimal {
  return items.reduce(
    (acc, item) => acc.plus(valorTotalItem(item.cantidad, item.valorUnitario)),
    new Decimal(0),
  );
}

/**
 * Peso Porcentual del Ítem = Valor Ítem / Valor Total Presupuesto × 100 (FORMULAS §2).
 * Devuelve 0 si el presupuesto total es 0 (sin división por cero).
 */
export function pesoPorcentual(valorItem: Decimal.Value, totalPresupuesto: Decimal.Value): Decimal {
  const total = new Decimal(totalPresupuesto);
  if (total.isZero()) return new Decimal(0);
  return new Decimal(valorItem).div(total).times(100);
}

/**
 * Avance de la Actividad (%) = Cantidad Ejecutada / Cantidad Contratada × 100 (FORMULAS §3).
 * Devuelve 0 si la cantidad contratada es 0. Puede superar 100% (excedente físico).
 */
export function avancePorcentaje(
  cantidadEjecutada: Decimal.Value,
  cantidadContratada: Decimal.Value,
): Decimal {
  const contratada = new Decimal(cantidadContratada);
  if (contratada.isZero()) return new Decimal(0);
  return new Decimal(cantidadEjecutada).div(contratada).times(100);
}

/**
 * Avance ponderado general (%) = (Σ cantidad×Vu) / (Σ contratada×Vu) × 100  (FORMULAS §3).
 * Sirve tanto para el avance físico real (cantidad = ejecutada acumulada) como para el
 * avance programado a la fecha (cantidad = programada acumulada). Es equivalente a
 * Σ (avance_ítem% × peso_ítem). Devuelve 0 si el presupuesto es 0.
 */
export interface ItemAvance {
  cantidad: Decimal.Value; // ejecutada o programada
  contratada: Decimal.Value;
  valorUnitario: Decimal.Value;
}

export function avancePonderado(items: ItemAvance[]): Decimal {
  let valor = new Decimal(0);
  let vtp = new Decimal(0);
  for (const it of items) {
    valor = valor.plus(new Decimal(it.cantidad).times(it.valorUnitario));
    vtp = vtp.plus(new Decimal(it.contratada).times(it.valorUnitario));
  }
  if (vtp.isZero()) return new Decimal(0);
  return valor.div(vtp).times(100);
}

/** Desviación de Cronograma (%) = Avance Físico General − Avance Programado a la Fecha (FORMULAS §4). */
export function desviacionCronograma(
  avanceReal: Decimal.Value,
  avanceProgramado: Decimal.Value,
): Decimal {
  return new Decimal(avanceReal).minus(avanceProgramado);
}

/**
 * Curva acumulada (Curva S) por periodos. Para cada periodo suma el valor planeado/ejecutado
 * y lo acumula como % del presupuesto total contratado. Topa cada punto en 100%.
 * Devuelve [] si el presupuesto total es 0 (sin división por cero).
 */
export interface CurvaItem {
  id: string;
  cantidadContratada: Decimal.Value;
  valorUnitario: Decimal.Value;
}
export interface CurvaEntrada {
  itemId: string;
  periodo: string;
  cantidad: Decimal.Value;
}
export interface PuntoCurva {
  periodo: string;
  acumulado: Decimal;
  porcentaje: Decimal;
}

export function curvaAcumulada(
  items: CurvaItem[],
  periodos: string[],
  entradas: CurvaEntrada[],
): PuntoCurva[] {
  const vtp = items.reduce(
    (acc, it) => acc.plus(new Decimal(it.cantidadContratada).times(it.valorUnitario)),
    new Decimal(0),
  );
  if (vtp.isZero()) return [];

  let acumulado = new Decimal(0);
  const result: PuntoCurva[] = [];
  for (const periodo of periodos) {
    let mensual = new Decimal(0);
    for (const it of items) {
      const e = entradas.find((x) => x.itemId === it.id && x.periodo === periodo);
      if (e) mensual = mensual.plus(new Decimal(e.cantidad).times(it.valorUnitario));
    }
    acumulado = acumulado.plus(mensual);
    const porcentaje = Decimal.min(acumulado.div(vtp).times(100), 100);
    result.push({ periodo, acumulado, porcentaje });
  }
  return result;
}

/** Suma de valores monetarios con precisión decimal (ej. Costo Real Acumulado). */
export function suma(valores: Decimal.Value[]): Decimal {
  return valores.reduce((acc: Decimal, v) => acc.plus(v), new Decimal(0));
}

/** Utilidad del AIU (UAIU) = VEF × (aiu_utilidad_pct / 100) (FORMULAS §5). */
export function calcularUAIU(vef: Decimal.Value, aiuUtilidadPct: Decimal.Value): Decimal {
  return new Decimal(vef).times(new Decimal(aiuUtilidadPct).div(100));
}

/** IVA = UAIU × (iva_pct / 100) (FORMULAS §5). */
export function calcularIVA(uaiu: Decimal.Value, ivaPct: Decimal.Value): Decimal {
  return new Decimal(uaiu).times(new Decimal(ivaPct).div(100));
}

export interface DeduccionConfig {
  name: string;
  percentage: Decimal.Value;
  base: 'valor_ejecutado' | 'utilidad';
}

export interface DeduccionCalculada {
  name: string;
  monto: Decimal;
}

/**
 * Calcula el listado de deducciones variables estimadas y el total acumulado (FORMULAS §6).
 * base_d = VEF si d.base = 'valor_ejecutado', o UAIU si d.base = 'utilidad'.
 */
export function calcularDeducciones(
  vef: Decimal.Value,
  uaiu: Decimal.Value,
  deducciones: DeduccionConfig[],
): { detalle: DeduccionCalculada[]; total: Decimal } {
  let total = new Decimal(0);
  const detalle = deducciones.map((d) => {
    const base = d.base === 'valor_ejecutado' ? new Decimal(vef) : new Decimal(uaiu);
    const monto = base.times(new Decimal(d.percentage).div(100));
    total = total.plus(monto);
    return { name: d.name, monto };
  });
  return { detalle, total };
}

export interface UtilidadResultado {
  bruta: Decimal;
  neta: Decimal;
  margen: Decimal;
}

/**
 * Calcula la rentabilidad y utilidad estimada (FORMULAS §7).
 * Utilidad Bruta = VEF - CRA
 * Deducciones Estimadas = totalDeducciones + IVA
 * Utilidad Neta = Utilidad Bruta - Deducciones Estimadas
 * Margen (%) = Utilidad Neta / VEF * 100 (0 si VEF = 0)
 */
export function calcularUtilidadNeta(
  vef: Decimal.Value,
  cra: Decimal.Value,
  iva: Decimal.Value,
  totalDeducciones: Decimal.Value,
): UtilidadResultado {
  const bruta = new Decimal(vef).minus(new Decimal(cra));
  const deduccionesEstimadas = new Decimal(totalDeducciones).plus(new Decimal(iva));
  const neta = bruta.minus(deduccionesEstimadas);

  const vefDec = new Decimal(vef);
  const margen = vefDec.isZero() ? new Decimal(0) : neta.div(vefDec).times(100);

  return { bruta, neta, margen };
}

export interface ItemEjecucion {
  id: string;
  cantidadContratada: Decimal.Value;
  valorUnitario: Decimal.Value;
}

export interface KPIsBase {
  vtp: Decimal;
  vef: Decimal;
  cra: Decimal;
}

/**
 * Deriva los 3 KPIs base del Dashboard Técnico-Financiero con precisión decimal
 * (ARCHITECTURE.md §1.1 / FINANCIAL_FORMULAS.md §2,3,7):
 * - VTP: Valor Total del Presupuesto (Σ cantidad contratada × Vu).
 * - VEF: Valor Ejecutado Físico (Σ cantidad ejecutada acumulada × Vu).
 * - CRA: Costo Real Acumulado (Σ egresos registrados).
 */
export function calcularKPIsBase(
  items: ItemEjecucion[],
  cantidadEjecutadaPorItem: Record<string, Decimal.Value>,
  costos: Decimal.Value[],
): KPIsBase {
  const vtp = valorTotalPresupuesto(
    items.map((i) => ({ cantidad: i.cantidadContratada, valorUnitario: i.valorUnitario })),
  );
  const vef = suma(
    items.map((i) => valorTotalItem(cantidadEjecutadaPorItem[i.id] ?? 0, i.valorUnitario)),
  );
  const cra = suma(costos);
  return { vtp, vef, cra };
}

/**
 * Determina si un corte de cobro de subcontratista sobrepasa el avance físico real
 * (PRD §9 / docs/specs/subcontractors.spec.md Historia 3): suma las cantidades ya
 * cobradas (cortes en estado aprobado/pagado) de ese subcontratista para el ítem, más
 * la cantidad nueva que se está registrando, y compara contra la cantidad ejecutada
 * real acumulada (progress_reports) de dicho ítem.
 */
export function excedeCantidadEjecutada(
  cantidadEjecutadaReal: Decimal.Value,
  cantidadesConfirmadas: Decimal.Value[],
  cantidadNueva: Decimal.Value = 0,
): boolean {
  const totalCobrado = suma(cantidadesConfirmadas).plus(cantidadNueva);
  return totalCobrado.greaterThan(new Decimal(cantidadEjecutadaReal));
}

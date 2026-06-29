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

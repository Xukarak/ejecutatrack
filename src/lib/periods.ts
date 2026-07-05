/**
 * Utilidades de partición temporal en meses de EjecutaTrack (Hito 8 — ver
 * docs/specs/schedule.spec.md Historia 4). No son cálculos financieros (por eso no viven en
 * finance.ts): generan/agrupan por mes calendario a partir de fechas ISO ('YYYY-MM-DD').
 */

export interface PeriodMonth {
  yearMonth: string; // 'YYYY-MM'
  start: string; // 'YYYY-MM-DD' (primer día del mes)
  end: string; // 'YYYY-MM-DD' (último día del mes)
  label: string; // 'Jun 2026'
}

const MONTH_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/**
 * Genera la lista de meses calendario entre startDate y endDate (ambos inclusive, por mes).
 * Usado tanto por la grilla de Programación Planeada como por el avance mensualizado (Hito 8),
 * para que ambas vistas sean comparables columna a columna.
 */
export function generateMonthlyPeriods(startDate: string, endDate: string): PeriodMonth[] {
  if (!startDate || !endDate) return [];

  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');
  const list: PeriodMonth[] = [];

  const current = new Date(start.getFullYear(), start.getMonth(), 1);
  const targetEnd = new Date(end.getFullYear(), end.getMonth(), 1);

  while (current <= targetEnd) {
    const y = current.getFullYear();
    const m = current.getMonth();

    const yearMonthStr = `${y}-${String(m + 1).padStart(2, '0')}`;
    const lastDay = new Date(y, m + 1, 0).getDate();
    const startStr = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const endStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    list.push({
      yearMonth: yearMonthStr,
      start: startStr,
      end: endStr,
      label: `${MONTH_NAMES[m]} ${y}`,
    });

    current.setMonth(current.getMonth() + 1);
  }

  return list;
}

export interface ReportForGrouping {
  item_id: string;
  report_date: string;
  quantity: number;
}

/**
 * Agrupa cantidades ejecutadas (progress_reports) por ítem y por mes, según el PeriodMonth cuyo
 * rango [start, end] contiene report_date (comparación de strings ISO, mismo criterio que ya usa
 * ComparacionTab.tsx para "programado a la fecha"). Un reporte fuera de todos los meses (ej. antes
 * del inicio o después del fin del contrato) se ignora aquí — pero sigue sumando al acumulado
 * histórico total, que se calcula aparte y no depende de esta función.
 */
export function agruparCantidadPorMes(
  reports: ReportForGrouping[],
  months: PeriodMonth[],
): Record<string, Record<string, number>> {
  const result: Record<string, Record<string, number>> = {};

  for (const r of reports) {
    const period = months.find((p) => r.report_date >= p.start && r.report_date <= p.end);
    if (!period) continue;

    if (!result[r.item_id]) result[r.item_id] = {};
    result[r.item_id][period.yearMonth] = (result[r.item_id][period.yearMonth] || 0) + r.quantity;
  }

  return result;
}

/**
 * Filtrado puro del Tablero de Tareas (Hito 9 — docs/specs/tasks.spec.md Historia 3).
 * Semana = lunes a domingo (ver criterio de aceptación §6).
 */

/** Devuelve la fecha (ISO 'YYYY-MM-DD') del lunes de la semana que contiene dateISO. */
export function getWeekStart(dateISO: string): string {
  const d = new Date(dateISO + 'T00:00:00');
  const day = d.getDay(); // 0 = domingo, 1 = lunes, ..., 6 = sábado
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

export interface TaskFilter {
  contractId?: string;
  month?: string; // 'YYYY-MM' — mutuamente excluyente con week
  week?: string; // 'YYYY-MM-DD' del lunes — mutuamente excluyente con month
}

export interface FilterableTask {
  contract_id: string;
  due_date?: string | null;
}

/** Proyecto es combinable con mes o semana; mes y semana son mutuamente excluyentes entre sí. */
export function filterTasksByPeriod<T extends FilterableTask>(tasks: T[], filter: TaskFilter): T[] {
  return tasks.filter((t) => {
    if (filter.contractId && t.contract_id !== filter.contractId) return false;
    if (filter.month) {
      if (!t.due_date || !t.due_date.startsWith(filter.month)) return false;
    } else if (filter.week) {
      if (!t.due_date || getWeekStart(t.due_date) !== filter.week) return false;
    }
    return true;
  });
}

/** Meses ('YYYY-MM') presentes en las fechas límite dadas, ordenados ascendente, sin repetir. */
export function deriveAvailableMonths(dueDates: (string | null | undefined)[]): string[] {
  const set = new Set<string>();
  for (const d of dueDates) if (d) set.add(d.slice(0, 7));
  return Array.from(set).sort();
}

/** Semanas (lunes ISO) presentes en las fechas límite dadas, ordenadas ascendente, sin repetir. */
export function deriveAvailableWeeks(dueDates: (string | null | undefined)[]): string[] {
  const set = new Set<string>();
  for (const d of dueDates) if (d) set.add(getWeekStart(d));
  return Array.from(set).sort();
}

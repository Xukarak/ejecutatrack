/**
 * Validación pura de filas de presupuesto importadas desde Excel (Hito 8 — ver
 * docs/specs/items.spec.md Historia 4). Mismas reglas que el alta manual de ítems
 * (src/app/(dashboard)/contratos/[id]/presupuesto/page.tsx): campos de texto no vacíos, unidad
 * dentro del conjunto válido, cantidad y valor unitario positivos. No depende de xlsx — recibe
 * filas ya parseadas a objetos planos.
 */

export const VALID_UNITS = ['m', 'm2', 'm3', 'kg', 'un', 'gbl'] as const;

export interface RawImportRow {
  Capitulo?: unknown;
  Codigo?: unknown;
  Descripcion?: unknown;
  Unidad?: unknown;
  Cantidad?: unknown;
  'Valor Unitario'?: unknown;
}

export interface ValidImportRow {
  chapter: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  unit_value: number;
}

export interface InvalidImportRow {
  rowNumber: number; // fila 1 = encabezado, así que la primera fila de datos es 2
  errors: string[];
  raw: RawImportRow;
}

export interface ImportValidationResult {
  valid: ValidImportRow[];
  invalid: InvalidImportRow[];
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  const parsed = parseFloat(asText(value));
  return isNaN(parsed) ? NaN : parsed;
}

export function validateImportRows(rows: RawImportRow[]): ImportValidationResult {
  const valid: ValidImportRow[] = [];
  const invalid: InvalidImportRow[] = [];

  rows.forEach((raw, index) => {
    const errors: string[] = [];

    const chapter = asText(raw.Capitulo);
    const code = asText(raw.Codigo);
    const description = asText(raw.Descripcion);
    const unit = asText(raw.Unidad);
    const quantity = asNumber(raw.Cantidad);
    const unitValue = asNumber(raw['Valor Unitario']);

    if (!chapter) errors.push('Capítulo vacío.');
    if (!code) errors.push('Código vacío.');
    if (!description) errors.push('Descripción vacía.');
    if (!VALID_UNITS.includes(unit as (typeof VALID_UNITS)[number])) {
      errors.push(
        `Unidad "${unit || '(vacía)'}" inválida. Valores permitidos: ${VALID_UNITS.join(', ')}.`,
      );
    }
    if (isNaN(quantity) || quantity <= 0) errors.push('Cantidad debe ser un número mayor a 0.');
    if (isNaN(unitValue) || unitValue <= 0) {
      errors.push('Valor Unitario debe ser un número mayor a 0.');
    }

    if (errors.length > 0) {
      invalid.push({ rowNumber: index + 2, errors, raw });
      return;
    }

    valid.push({ chapter, code, description, unit, quantity, unit_value: unitValue });
  });

  return { valid, invalid };
}

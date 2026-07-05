import { describe, it, expect } from 'vitest';
import { validateImportRows, type RawImportRow } from '@/lib/importValidation';

describe('validateImportRows — Hito 8', () => {
  const validRow: RawImportRow = {
    Capitulo: 'Preliminares',
    Codigo: 'PRE-01',
    Descripcion: 'Localización y replanteo',
    Unidad: 'm2',
    Cantidad: 100,
    'Valor Unitario': 50000,
  };

  it('una fila 100% válida aparece en valid, invalid queda vacío', () => {
    const result = validateImportRows([validRow]);
    expect(result.invalid).toEqual([]);
    expect(result.valid).toEqual([
      {
        chapter: 'Preliminares',
        code: 'PRE-01',
        description: 'Localización y replanteo',
        unit: 'm2',
        quantity: 100,
        unit_value: 50000,
      },
    ]);
  });

  it('rechaza Cantidad igual a 0 o negativa', () => {
    const zero = validateImportRows([{ ...validRow, Cantidad: 0 }]);
    expect(zero.valid).toEqual([]);
    expect(zero.invalid[0].errors).toContain('Cantidad debe ser un número mayor a 0.');

    const negative = validateImportRows([{ ...validRow, Cantidad: -5 }]);
    expect(negative.invalid[0].errors).toContain('Cantidad debe ser un número mayor a 0.');
  });

  it('rechaza Valor Unitario igual a 0 o no numérico', () => {
    const result = validateImportRows([{ ...validRow, 'Valor Unitario': 'no-es-numero' }]);
    expect(result.invalid[0].errors).toContain('Valor Unitario debe ser un número mayor a 0.');
  });

  it('rechaza una Unidad fuera del conjunto válido', () => {
    const result = validateImportRows([{ ...validRow, Unidad: 'toneladas' }]);
    expect(result.invalid[0].errors[0]).toMatch(/Unidad "toneladas" inválida/);
  });

  it('rechaza Descripcion vacía o solo espacios', () => {
    const empty = validateImportRows([{ ...validRow, Descripcion: '' }]);
    expect(empty.invalid[0].errors).toContain('Descripción vacía.');

    const spaces = validateImportRows([{ ...validRow, Descripcion: '   ' }]);
    expect(spaces.invalid[0].errors).toContain('Descripción vacía.');
  });

  it('acumula todos los errores de una fila, no aborta en el primero', () => {
    const result = validateImportRows([
      { Capitulo: '', Codigo: '', Descripcion: '', Unidad: 'x', Cantidad: -1, 'Valor Unitario': 0 },
    ]);
    expect(result.invalid[0].errors.length).toBeGreaterThanOrEqual(5);
  });

  it('separa correctamente una mezcla de filas válidas e inválidas, con rowNumber correcto', () => {
    const result = validateImportRows([validRow, { ...validRow, Cantidad: 0 }, validRow]);
    expect(result.valid).toHaveLength(2);
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].rowNumber).toBe(3); // índice 1 + 2 (fila 1 = encabezado)
  });

  it('array vacío devuelve valid:[] e invalid:[]', () => {
    expect(validateImportRows([])).toEqual({ valid: [], invalid: [] });
  });
});

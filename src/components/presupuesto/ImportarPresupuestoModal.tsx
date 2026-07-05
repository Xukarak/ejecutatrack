'use client';

import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { createItems } from '@/services/items';
import {
  validateImportRows,
  type RawImportRow,
  type ImportValidationResult,
} from '@/lib/importValidation';

const UNIT_LABELS: Record<string, string> = {
  m: 'm (Metro)',
  m2: 'm² (Metro cuadrado)',
  m3: 'm³ (Metro cúbico)',
  kg: 'kg (Kilogramo)',
  un: 'un (Unidad)',
  gbl: 'gbl (Global)',
};

const TEMPLATE_HEADERS = [
  'Capitulo',
  'Codigo',
  'Descripcion',
  'Unidad',
  'Cantidad',
  'Valor Unitario',
];
const TEMPLATE_EXAMPLE = ['Preliminares', 'PRE-01', 'Localización y replanteo', 'm2', 100, 50000];

export default function ImportarPresupuestoModal({
  contractId,
  onClose,
  onImported,
}: {
  contractId: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const supabase = useSupabaseBrowser();

  const [validation, setValidation] = useState<ImportValidationResult | null>(null);
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ imported: number; skipped: number } | null>(null);

  const handleDownloadTemplate = async () => {
    const { utils, write } = await import('xlsx');
    const ws = utils.aoa_to_sheet([TEMPLATE_HEADERS, TEMPLATE_EXAMPLE]);
    const wsUnidades = utils.aoa_to_sheet([
      ['Unidades válidas'],
      ...Object.values(UNIT_LABELS).map((label) => [label]),
    ]);

    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Presupuesto');
    utils.book_append_sheet(wb, wsUnidades, 'Unidades válidas');

    const buf = write(wb, { type: 'array', bookType: 'xlsx' });
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla-presupuesto.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite volver a subir el mismo archivo si se corrige y reintenta
    if (!file) return;

    setReading(true);
    setError(null);
    setValidation(null);
    setSummary(null);

    try {
      const buf = await file.arrayBuffer();
      const { read, utils } = await import('xlsx');
      const workbook = read(buf, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = utils.sheet_to_json(sheet, { defval: '' }) as RawImportRow[];

      if (rows.length === 0) {
        setError('El archivo no tiene filas de datos (solo encabezado o está vacío).');
        return;
      }
      setValidation(validateImportRows(rows));
    } catch {
      setError('No se pudo leer el archivo. Verifica que sea un .xlsx válido.');
    } finally {
      setReading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!validation || validation.valid.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      await createItems(contractId, validation.valid, supabase);
      setSummary({ imported: validation.valid.length, skipped: validation.invalid.length });
      setValidation(null);
      onImported();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al importar los ítems.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-surface p-6 shadow-2xl">
        <h3 className="mb-2 text-lg font-semibold text-foreground">
          Importar presupuesto desde Excel
        </h3>
        <p className="mb-6 text-xs text-muted">
          Descarga la plantilla, complétala con tus ítems y súbela para crearlos todos de una vez.
        </p>

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-input px-3 py-2 text-xs font-semibold text-muted transition-all hover:bg-surface-hover hover:text-foreground"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Descargar plantilla
          </button>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {reading ? 'Leyendo…' : 'Seleccionar archivo .xlsx'}
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={handleFileChange}
              disabled={reading || importing}
            />
          </label>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/20 bg-status-suspendido-bg p-3 text-xs text-status-suspendido-text">
            {error}
          </div>
        )}

        {summary && (
          <div className="mb-4 rounded-lg border border-primary/20 bg-status-ejecucion-bg p-3 text-xs text-status-ejecucion-text">
            {summary.imported} ítem{summary.imported === 1 ? '' : 's'} importado
            {summary.imported === 1 ? '' : 's'} exitosamente.
            {summary.skipped > 0 &&
              ` ${summary.skipped} fila${summary.skipped === 1 ? '' : 's'} se omitió(eron) por tener errores.`}
          </div>
        )}

        {validation && (
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold text-muted">
              {validation.valid.length} fila{validation.valid.length === 1 ? '' : 's'} válida
              {validation.valid.length === 1 ? '' : 's'} · {validation.invalid.length} con error
              {validation.invalid.length === 1 ? '' : 'es'}
            </p>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs text-muted">
                <thead className="sticky top-0 border-b border-border bg-surface-hover uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2">Fila</th>
                    <th className="px-3 py-2">Código</th>
                    <th className="px-3 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {validation.valid.map((row, i) => (
                    <tr key={`valid-${i}`}>
                      <td className="px-3 py-2">{i + 2}</td>
                      <td className="px-3 py-2 font-semibold text-foreground">{row.code}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full bg-status-ejecucion-bg px-2 py-0.5 text-[10px] font-semibold text-status-ejecucion-text">
                          Válida
                        </span>
                      </td>
                    </tr>
                  ))}
                  {validation.invalid.map((row) => (
                    <tr key={`invalid-${row.rowNumber}`}>
                      <td className="px-3 py-2">{row.rowNumber}</td>
                      <td className="px-3 py-2 font-semibold text-foreground">
                        {String(row.raw.Codigo ?? '—')}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className="rounded-full bg-status-suspendido-bg px-2 py-0.5 text-[10px] font-semibold text-status-suspendido-text"
                          title={row.errors.join(' ')}
                        >
                          {row.errors[0]}
                          {row.errors.length > 1 ? ` (+${row.errors.length - 1})` : ''}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="rounded-lg border border-border bg-surface-hover px-4 py-2 text-sm font-semibold text-muted"
          >
            {summary ? 'Cerrar' : 'Cancelar'}
          </button>
          {validation && (
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing || validation.valid.length === 0}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing ? 'Importando…' : `Importar ${validation.valid.length} ítems válidos`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

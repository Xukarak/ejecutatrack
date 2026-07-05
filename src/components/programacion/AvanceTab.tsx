'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractMembers } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getProgressReports, createProgressReport } from '@/services/progress';
import { getCurrentUser } from '@/services/auth';
import { avancePorcentaje, avancePonderado } from '@/lib/finance';
import { agruparCantidadPorMes, type PeriodMonth } from '@/lib/periods';
import { ContractItem, ProgressReport } from '@/types/schema';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function AvanceTab({
  contractId,
  monthsInterval,
}: {
  contractId: string;
  monthsInterval: PeriodMonth[];
}) {
  const supabase = useSupabaseBrowser();

  const [items, setItems] = useState<ContractItem[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Formulario de reporte
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reportDate, setReportDate] = useState(todayISO());

  const loadData = useCallback(async () => {
    try {
      const [itemsList, reportsList, members, user] = await Promise.all([
        getItems(contractId, supabase),
        getProgressReports(contractId, supabase),
        getContractMembers(contractId, supabase),
        getCurrentUser(supabase),
      ]);
      setItems(itemsList);
      setReports(reportsList);
      if (user) {
        const membership = members.find((m) => m.user_id === user.id);
        setCanEdit(membership?.role === 'director' || membership?.role === 'residente');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar el avance físico.');
    } finally {
      setLoading(false);
    }
  }, [contractId, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Acumulado ejecutado por ítem
  const acumuladoByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of reports) {
      map[r.item_id] = (map[r.item_id] || 0) + r.quantity;
    }
    return map;
  }, [reports]);

  // Ejecución mensual por ítem (Hito 8) — mismos meses que la pestaña "Planeado"
  const porMesByItem = useMemo(
    () => agruparCantidadPorMes(reports, monthsInterval),
    [reports, monthsInterval],
  );

  // Avance físico general ponderado
  const avanceGeneral = avancePonderado(
    items.map((i) => ({
      cantidad: acumuladoByItem[i.id] || 0,
      contratada: i.quantity,
      valorUnitario: i.unit_value,
    })),
  );

  const handleAddReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const qty = parseFloat(quantity);
    if (!itemId) {
      setError('Selecciona el ítem de obra sobre el que reportas avance.');
      setSaving(false);
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('La cantidad ejecutada debe ser un número positivo.');
      setSaving(false);
      return;
    }

    try {
      await createProgressReport(
        { item_id: itemId, report_date: reportDate, quantity: qty },
        supabase,
      );
      setSuccess('Avance registrado exitosamente.');
      setQuantity('');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al registrar el avance.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-72 animate-pulse rounded-xl border border-border bg-surface" />;
  }

  return (
    <div className="flex flex-col gap-6">
      {success && (
        <div className="rounded-lg border border-primary/20 bg-status-ejecucion-bg p-4 text-sm text-status-ejecucion-text">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {/* KPI avance general */}
      <div className="rounded-xl border border-border bg-surface p-5 shadow-lg">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-subtle">
          Avance físico general (ponderado)
        </span>
        <span className="mt-1 block text-2xl font-bold text-primary">
          {avanceGeneral.toFixed(2)}%
        </span>
      </div>

      {/* Formulario de reporte */}
      {canEdit && items.length > 0 && (
        <form
          onSubmit={handleAddReport}
          className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-lg md:flex-row md:items-end"
        >
          <div className="flex-1">
            <label htmlFor="itemId" className="mb-1.5 block text-xs font-medium text-muted">
              Ítem de obra *
            </label>
            <select
              id="itemId"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              disabled={saving}
            >
              <option value="">Selecciona…</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.code} — {i.description}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full md:w-32">
            <label htmlFor="qty" className="mb-1.5 block text-xs font-medium text-muted">
              Cantidad *
            </label>
            <input
              id="qty"
              type="number"
              step="0.001"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={saving}
            />
          </div>
          <div className="w-full md:w-44">
            <label htmlFor="rdate" className="mb-1.5 block text-xs font-medium text-muted">
              Fecha *
            </label>
            <input
              id="rdate"
              type="date"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              disabled={saving}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-10 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover disabled:opacity-50"
          >
            {saving ? 'Guardando…' : 'Registrar avance'}
          </button>
        </form>
      )}

      {/* Tabla de avance por ítem */}
      <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
        <h2 className="mb-6 border-b border-border pb-3 text-base font-semibold">
          Avance acumulado por ítem
        </h2>
        {items.length === 0 ? (
          <div className="py-8 text-center text-sm text-subtle">
            Primero registra ítems en el presupuesto del contrato.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-muted">
              <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3 text-right">Contratada</th>
                  <th className="px-4 py-3 text-right">Ejecutada</th>
                  <th className="px-4 py-3 text-right">Avance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const acum = acumuladoByItem[item.id] || 0;
                  const pct = avancePorcentaje(acum, item.quantity);
                  const exceeded = acum > item.quantity;
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-surface-hover">
                      <td className="px-4 py-3 font-semibold text-foreground">{item.code}</td>
                      <td
                        className="max-w-xs truncate px-4 py-3 text-muted"
                        title={item.description}
                      >
                        {item.description}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.quantity.toLocaleString('es-CO')} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-foreground">
                        {acum.toLocaleString('es-CO')}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          exceeded ? 'text-status-suspendido-text' : 'text-primary'
                        }`}
                      >
                        {pct.toFixed(2)}%
                        {exceeded && (
                          <span className="ml-1 text-[10px] uppercase">· mayor cant.</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ejecución mensual por ítem (Hito 8) — mismos meses que la pestaña "Planeado" */}
      <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
        <h2 className="mb-6 border-b border-border pb-3 text-base font-semibold">
          Ejecución mensual por ítem
        </h2>
        {monthsInterval.length === 0 ? (
          <div className="py-8 text-center text-sm text-subtle">
            Aún no hay períodos definidos (revisa las fechas de inicio/fin del contrato).
          </div>
        ) : items.length === 0 ? (
          <div className="py-8 text-center text-sm text-subtle">
            Primero registra ítems en el presupuesto del contrato.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm text-muted">
              <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Descripción</th>
                  {monthsInterval.map((period) => (
                    <th key={period.yearMonth} className="whitespace-nowrap px-4 py-3 text-center">
                      {period.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-4 py-3 font-semibold text-foreground">{item.code}</td>
                    <td className="max-w-xs truncate px-4 py-3" title={item.description}>
                      {item.description}
                    </td>
                    {monthsInterval.map((period) => {
                      const qty = porMesByItem[item.id]?.[period.yearMonth];
                      return (
                        <td key={period.yearMonth} className="px-4 py-3 text-center">
                          {qty ? qty.toLocaleString('es-CO') : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-border bg-surface-hover font-semibold text-foreground">
                <tr>
                  <td className="px-4 py-3" colSpan={2}>
                    Total mes
                  </td>
                  {monthsInterval.map((period) => {
                    const total = items.reduce(
                      (acc, item) => acc + (porMesByItem[item.id]?.[period.yearMonth] || 0),
                      0,
                    );
                    return (
                      <td key={period.yearMonth} className="px-4 py-3 text-center">
                        {total ? total.toLocaleString('es-CO') : '—'}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

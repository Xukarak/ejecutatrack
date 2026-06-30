'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractMembers } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getProgressReports, createProgressReport } from '@/services/progress';
import { getCurrentUser } from '@/services/auth';
import { avancePorcentaje, avancePonderado } from '@/lib/finance';
import { ContractItem, ProgressReport } from '@/types/schema';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function AvanceTab({ contractId }: { contractId: string }) {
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
    return <div className="h-72 animate-pulse rounded-xl border border-neutral-800 bg-surface" />;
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
      <div className="rounded-xl border border-neutral-850 bg-surface p-5 shadow-lg">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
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
          className="flex flex-col gap-4 rounded-xl border border-neutral-800 bg-surface p-6 shadow-lg md:flex-row md:items-end"
        >
          <div className="flex-1">
            <label htmlFor="itemId" className="mb-1.5 block text-xs font-medium text-neutral-300">
              Ítem de obra *
            </label>
            <select
              id="itemId"
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-primary"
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
            <label htmlFor="qty" className="mb-1.5 block text-xs font-medium text-neutral-300">
              Cantidad *
            </label>
            <input
              id="qty"
              type="number"
              step="0.001"
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-primary"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={saving}
            />
          </div>
          <div className="w-full md:w-44">
            <label htmlFor="rdate" className="mb-1.5 block text-xs font-medium text-neutral-300">
              Fecha *
            </label>
            <input
              id="rdate"
              type="date"
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white outline-none focus:border-primary"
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
      <div className="rounded-xl border border-neutral-800 bg-surface p-6 shadow-lg">
        <h2 className="mb-6 border-b border-neutral-800 pb-3 text-base font-semibold">
          Avance acumulado por ítem
        </h2>
        {items.length === 0 ? (
          <div className="py-8 text-center text-sm text-neutral-500">
            Primero registra ítems en el presupuesto del contrato.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-neutral-400">
              <thead className="border-b border-neutral-800 bg-neutral-900/60 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3 text-right">Contratada</th>
                  <th className="px-4 py-3 text-right">Ejecutada</th>
                  <th className="px-4 py-3 text-right">Avance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {items.map((item) => {
                  const acum = acumuladoByItem[item.id] || 0;
                  const pct = avancePorcentaje(acum, item.quantity);
                  const exceeded = acum > item.quantity;
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-neutral-900/10">
                      <td className="px-4 py-3 font-semibold text-white">{item.code}</td>
                      <td
                        className="max-w-xs truncate px-4 py-3 text-neutral-300"
                        title={item.description}
                      >
                        {item.description}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.quantity.toLocaleString('es-CO')} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-white">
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
    </div>
  );
}

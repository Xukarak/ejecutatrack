'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getItems } from '@/services/items';
import { getScheduleEntries } from '@/services/schedule';
import { getProgressReports } from '@/services/progress';
import { avancePonderado, desviacionCronograma } from '@/lib/finance';
import { ContractItem, ScheduleEntry, ProgressReport } from '@/types/schema';

const todayISO = () => new Date().toISOString().slice(0, 10);

function Bar({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-neutral-400">{label}</span>
        <span className="font-semibold text-white">{pct.toFixed(2)}%</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-800">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function ComparacionTab({ contractId }: { contractId: string }) {
  const supabase = useSupabaseBrowser();

  const [items, setItems] = useState<ContractItem[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [itemsList, scheduleList, reportsList] = await Promise.all([
        getItems(contractId, supabase),
        getScheduleEntries(contractId, supabase),
        getProgressReports(contractId, supabase),
      ]);
      setItems(itemsList);
      setSchedule(scheduleList);
      setReports(reportsList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar la comparación.');
    } finally {
      setLoading(false);
    }
  }, [contractId, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  if (loading) {
    return <div className="h-48 animate-pulse rounded-xl border border-neutral-800 bg-surface" />;
  }
  if (error) {
    return (
      <div className="rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
        {error}
      </div>
    );
  }

  const today = todayISO();

  // Programado a la fecha por ítem (solo periodos ya vencidos)
  const programadoByItem: Record<string, number> = {};
  for (const s of schedule) {
    if (s.period_end <= today) {
      programadoByItem[s.item_id] = (programadoByItem[s.item_id] || 0) + s.planned_quantity;
    }
  }
  // Ejecutado acumulado por ítem
  const ejecutadoByItem: Record<string, number> = {};
  for (const r of reports) {
    ejecutadoByItem[r.item_id] = (ejecutadoByItem[r.item_id] || 0) + r.quantity;
  }

  const avanceProgramado = avancePonderado(
    items.map((i) => ({
      cantidad: programadoByItem[i.id] || 0,
      contratada: i.quantity,
      valorUnitario: i.unit_value,
    })),
  );
  const avanceReal = avancePonderado(
    items.map((i) => ({
      cantidad: ejecutadoByItem[i.id] || 0,
      contratada: i.quantity,
      valorUnitario: i.unit_value,
    })),
  );
  const desviacion = desviacionCronograma(avanceReal, avanceProgramado);
  const atrasado = desviacion.isNegative();

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-neutral-800 bg-surface p-6 shadow-lg">
        <h2 className="mb-6 border-b border-neutral-800 pb-3 text-base font-semibold">
          Planeado vs. Real (a la fecha)
        </h2>
        <div className="flex flex-col gap-5">
          <Bar
            label="Avance programado a la fecha"
            pct={avanceProgramado.toNumber()}
            color="bg-blue-500"
          />
          <Bar label="Avance físico real" pct={avanceReal.toNumber()} color="bg-primary" />
        </div>
      </div>

      <div
        className={`rounded-xl border p-6 shadow-lg ${
          atrasado
            ? 'border-red-500/30 bg-status-suspendido-bg'
            : 'border-primary/20 bg-status-ejecucion-bg'
        }`}
      >
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
          Desviación de cronograma
        </span>
        <span
          className={`mt-1 block text-2xl font-bold ${
            atrasado ? 'text-status-suspendido-text' : 'text-status-ejecucion-text'
          }`}
        >
          {desviacion.toFixed(2)}% · {atrasado ? 'Atraso' : 'En tiempo / Adelanto'}
        </span>
        <p className="mt-2 text-xs text-neutral-400">
          Diferencia entre el avance físico real y el avance programado a la fecha de hoy.
        </p>
      </div>
    </div>
  );
}

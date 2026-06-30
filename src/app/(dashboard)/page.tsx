import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import { getContracts } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getProgressReports } from '@/services/progress';
import { avancePonderado } from '@/lib/finance';
import type { Contract } from '@/types/schema';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case 'ejecucion':
      return 'bg-status-ejecucion-bg text-status-ejecucion-text';
    case 'planificacion':
      return 'bg-status-planificacion-bg text-status-planificacion-text';
    case 'suspendido':
      return 'bg-status-suspendido-bg text-status-suspendido-text';
    case 'liquidado':
      return 'bg-status-liquidado-bg text-status-liquidado-text';
    default:
      return 'bg-surface-hover text-muted';
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case 'ejecucion':
      return 'En Ejecución';
    case 'planificacion':
      return 'En Planificación';
    case 'suspendido':
      return 'Suspendido';
    case 'liquidado':
      return 'Liquidado';
    default:
      return status;
  }
}

export default async function DashboardPage() {
  const supabase = await createClient();
  let contracts: Contract[] = [];
  let error: string | null = null;

  try {
    contracts = await getContracts(supabase);
  } catch (err: unknown) {
    error = err instanceof Error ? err.message : 'Error al cargar contratos.';
  }

  // Avance físico general ponderado por contrato (real, desde los reportes de avance)
  const avanceById: Record<string, number> = {};
  await Promise.all(
    contracts.map(async (c) => {
      try {
        const [items, reports] = await Promise.all([
          getItems(c.id, supabase),
          getProgressReports(c.id, supabase),
        ]);
        const acc: Record<string, number> = {};
        for (const r of reports) acc[r.item_id] = (acc[r.item_id] || 0) + r.quantity;
        avanceById[c.id] = avancePonderado(
          items.map((i) => ({
            cantidad: acc[i.id] || 0,
            contratada: i.quantity,
            valorUnitario: i.unit_value,
          })),
        ).toNumber();
      } catch {
        avanceById[c.id] = 0;
      }
    }),
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-6 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard de Contratos</h1>
          <p className="mt-1 text-sm text-muted">Monitoreo técnico y financiero de tus proyectos</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {contracts.length === 0 && !error ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/30 p-12 text-center">
          <h3 className="mb-1 text-lg font-medium text-foreground">No hay contratos activos</h3>
          <p className="mb-6 max-w-sm text-sm text-muted">
            Para comenzar el control técnico y financiero, registra tu primer contrato de obra.
          </p>
          <Link
            href="/contratos/nuevo"
            className="rounded-lg border border-border bg-surface-hover px-4 py-2.5 text-sm font-semibold text-muted transition-all hover:bg-surface-hover"
          >
            Crear tu primer contrato
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {contracts.map((c) => {
            const avance = avanceById[c.id] ?? 0;
            return (
              <Link
                key={c.id}
                href={`/contratos/${c.id}/configuracion`}
                className="group flex flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-lg transition-all duration-200 hover:border-border hover:bg-surface-hover"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                      {c.name}
                    </h3>
                    <span className="mt-1 block truncate text-xs text-muted">{c.client}</span>
                  </div>
                  <span
                    className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusBadgeClass(
                      c.status,
                    )}`}
                  >
                    {getStatusLabel(c.status)}
                  </span>
                </div>

                <div className="mt-2">
                  <span className="block text-xs text-subtle">Valor del Contrato</span>
                  <span className="block text-xl font-bold tracking-tight text-foreground md:text-2xl">
                    {formatCurrency(c.initial_value)}
                  </span>
                </div>

                <div className="mt-2 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">Avance Físico</span>
                    <span className="font-semibold text-primary">{avance.toFixed(2)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full bg-primary/70 transition-all duration-300"
                      style={{ width: `${Math.min(avance, 100)}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

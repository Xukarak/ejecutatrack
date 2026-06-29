import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import { getContracts } from '@/services/contracts';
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
      return 'bg-neutral-800 text-neutral-400';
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

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col px-6 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard de Contratos</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Monitoreo técnico y financiero de tus proyectos
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {contracts.length === 0 && !error ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-neutral-800 bg-surface/30 p-12 text-center">
          <h3 className="mb-1 text-lg font-medium text-white">No hay contratos activos</h3>
          <p className="mb-6 max-w-sm text-sm text-neutral-400">
            Para comenzar el control técnico y financiero, registra tu primer contrato de obra.
          </p>
          <Link
            href="/contratos/nuevo"
            className="rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm font-semibold text-neutral-200 transition-all hover:bg-neutral-700"
          >
            Crear tu primer contrato
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
          {contracts.map((c) => (
            <Link
              key={c.id}
              href={`/contratos/${c.id}/configuracion`}
              className="group flex flex-col gap-4 rounded-xl border border-neutral-800 bg-surface p-6 shadow-lg transition-all duration-200 hover:border-neutral-700 hover:bg-surface-hover"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-semibold text-white transition-colors group-hover:text-primary">
                    {c.name}
                  </h3>
                  <span className="mt-1 block truncate text-xs text-neutral-400">{c.client}</span>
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
                <span className="block text-xs text-neutral-500">Valor del Contrato</span>
                <span className="block text-xl font-bold tracking-tight text-white md:text-2xl">
                  {formatCurrency(c.initial_value)}
                </span>
              </div>

              <div className="mt-2 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Avance Físico</span>
                  <span className="font-semibold text-primary">0.00%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-primary/70 transition-all duration-300"
                    style={{ width: '0%' }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import Link from 'next/link';
import { AlertTriangle, Briefcase, Percent, TrendingUp, Wallet } from 'lucide-react';
import { Decimal } from 'decimal.js';
import { createClient } from '@/utils/supabase/server';
import { getContracts } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getProgressReports } from '@/services/progress';
import { getScheduleEntries } from '@/services/schedule';
import { avancePonderado, suma } from '@/lib/finance';
import { Badge, Chip, Kpi, PageIntro, type BadgeTone } from '@/components/ui/primitives';
import TaskBoard from '@/components/tasks/TaskBoard';
import type { Contract } from '@/types/schema';

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

const STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  ejecucion: { label: 'En Ejecución', tone: 'ok' },
  planificacion: { label: 'En Planificación', tone: 'neutral' },
  suspendido: { label: 'Suspendido', tone: 'danger' },
  liquidado: { label: 'Liquidado', tone: 'info' },
};

interface ContractCardData {
  contract: Contract;
  real: number;
  planned: number;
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

  const today = new Date().toISOString().slice(0, 10);

  // Avance real y programado a la fecha por contrato (ponderados, precisión decimal)
  const cards: ContractCardData[] = await Promise.all(
    contracts.map(async (c) => {
      try {
        const [items, reports, schedule] = await Promise.all([
          getItems(c.id, supabase),
          getProgressReports(c.id, supabase),
          getScheduleEntries(c.id, supabase),
        ]);

        const executed: Record<string, number> = {};
        for (const r of reports) executed[r.item_id] = (executed[r.item_id] || 0) + r.quantity;

        const planned: Record<string, number> = {};
        for (const s of schedule) {
          if (s.period_end <= today) {
            planned[s.item_id] = (planned[s.item_id] || 0) + s.planned_quantity;
          }
        }

        const base = items.map((i) => ({
          contratada: i.quantity,
          valorUnitario: i.unit_value,
        }));

        const real = avancePonderado(
          base.map((b, idx) => ({ ...b, cantidad: executed[items[idx].id] || 0 })),
        ).toNumber();
        const plan = avancePonderado(
          base.map((b, idx) => ({ ...b, cantidad: planned[items[idx].id] || 0 })),
        ).toNumber();

        return { contract: c, real, planned: plan };
      } catch {
        return { contract: c, real: 0, planned: 0 };
      }
    }),
  );

  // KPIs de portafolio
  const portfolioValue = suma(contracts.map((c) => c.initial_value)).toNumber();
  const totalValueDec = new Decimal(portfolioValue);
  const weightedAvance = totalValueDec.isZero()
    ? new Decimal(0)
    : cards
        .reduce(
          (acc, k) => acc.plus(new Decimal(k.real).times(k.contract.initial_value)),
          new Decimal(0),
        )
        .div(totalValueDec);
  const delayed = cards.filter((k) => k.planned > 0 && k.real - k.planned < 0).length;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
      <PageIntro
        chip="Portafolio"
        title="Mis contratos"
        description="Estado, avance real vs. planeado y valor de cada contrato en una sola lectura."
        meta={
          <>
            <Chip>
              {contracts.length} contrato{contracts.length === 1 ? '' : 's'}
            </Chip>
            {delayed > 0 && <Chip tone="warn">{delayed} con atraso frente al plan</Chip>}
          </>
        }
      />

      {error && (
        <div className="rounded-lg border border-status-suspendido-text/30 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {contracts.length > 0 && (
        <section className="grid gap-3 md:grid-cols-3">
          <Kpi
            icon={Briefcase}
            label="Contratos"
            value={String(contracts.length)}
            helper="Registrados en tu portafolio"
          />
          <Kpi
            icon={Wallet}
            label="Valor del portafolio"
            value={formatCurrency(portfolioValue)}
            helper="Suma de valores contractuales"
          />
          <Kpi
            icon={TrendingUp}
            label="Avance promedio"
            value={`${weightedAvance.toFixed(2)}%`}
            helper="Ponderado por valor contractual"
            tone={delayed > 0 ? 'warning' : 'default'}
          />
        </section>
      )}

      {contracts.length === 0 && !error ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface/30 p-12 text-center">
          <h3 className="mb-1 text-lg font-medium text-foreground">No hay contratos activos</h3>
          <p className="mb-6 max-w-sm text-sm text-muted">
            Para comenzar el control técnico y financiero, registra tu primer contrato de obra.
          </p>
          <Link
            href="/contratos/nuevo"
            className="rounded-lg border border-border bg-surface-hover px-4 py-2.5 text-sm font-semibold text-muted transition-all hover:text-foreground"
          >
            Crear tu primer contrato
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ contract: c, real, planned }) => {
            const meta = STATUS_META[c.status] ?? { label: c.status, tone: 'neutral' as BadgeTone };
            const deviation = real - planned;
            const hasPlan = planned > 0;
            return (
              <Link
                key={c.id}
                href={`/contratos/${c.id}/configuracion`}
                className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-foreground">{c.name}</h3>
                    <p className="mt-1 truncate text-xs text-muted">
                      {c.client} · {c.code}
                    </p>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                <div>
                  <p className="text-xs text-subtle">Valor contractual</p>
                  <p className="mt-1 text-xl font-bold tabular-nums tracking-tight text-foreground">
                    {formatCurrency(c.initial_value)}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-muted">Avance real</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {real.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(real, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-muted">Planeado a la fecha</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {planned.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className="h-full rounded-full bg-status-liquidado-text"
                        style={{ width: `${Math.min(planned, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <Percent className="h-3.5 w-3.5" />
                    Desviación: {deviation.toFixed(1)} pts
                  </span>
                  {!hasPlan ? (
                    <Badge tone="neutral">Sin programación</Badge>
                  ) : deviation < 0 ? (
                    <Badge tone="warn">
                      <AlertTriangle className="mr-1 h-3 w-3" />
                      Atraso
                    </Badge>
                  ) : (
                    <Badge tone="ok">En tiempo</Badge>
                  )}
                </div>
              </Link>
            );
          })}
        </section>
      )}

      <TaskBoard contracts={contracts.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}

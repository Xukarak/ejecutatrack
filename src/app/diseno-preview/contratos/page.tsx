import { AlertTriangle, Briefcase, Percent, Plus, Search, TrendingUp, Wallet } from 'lucide-react';
import { Badge, Chip, Kpi, PageIntro, PreviewShell, PrimaryButton, type BadgeTone } from '../ui';

const contracts = [
  {
    name: 'Adecuaciones Alcaldia de Curumani',
    client: 'Alcaldia Municipal de Curumani',
    code: 'LP-001-2026',
    value: '$ 1.284 M',
    status: 'En ejecucion',
    tone: 'ok' as BadgeTone,
    real: 62,
    planned: 68,
  },
  {
    name: 'Placa huella vereda El Pedregal',
    client: 'Gobernacion del Cesar',
    code: 'CD-014-2026',
    value: '$ 486 M',
    status: 'En planificacion',
    tone: 'neutral' as BadgeTone,
    real: 0,
    planned: 0,
  },
  {
    name: 'Mantenimiento via Sabanas - La Loma',
    client: 'Invias',
    code: 'LP-118-2025',
    value: '$ 2.940 M',
    status: 'Suspendido',
    tone: 'danger' as BadgeTone,
    real: 44,
    planned: 71,
  },
];

export default function ContratosPreviewPage() {
  return (
    <PreviewShell
      active="Mis contratos"
      headerTitle="Portafolio de contratos"
      headerSubtitle="3 contratos · 2 entidades contratantes"
      actions={
        <PrimaryButton>
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Nuevo contrato</span>
        </PrimaryButton>
      }
      sideNote="El portafolio resume salud tecnica y financiera por contrato."
    >
      <PageIntro
        chip="Portafolio"
        title="Mis contratos"
        description="Estado, avance real vs. planeado y valor de cada contrato en una sola lectura."
        meta={
          <>
            <Chip>Corte: Junio 2026</Chip>
            <Chip tone="warn">1 contrato con atraso</Chip>
          </>
        }
      />

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Briefcase}
          label="Contratos activos"
          value="3"
          helper="1 en ejecucion, 1 suspendido"
        />
        <Kpi
          icon={Wallet}
          label="Valor del portafolio"
          value="$ 4.710 M"
          helper="Suma de valores contractuales"
        />
        <Kpi
          icon={TrendingUp}
          label="Avance promedio"
          value="53,0%"
          helper="Ponderado por valor contractual"
          tone="warning"
        />
        <Kpi
          icon={AlertTriangle}
          label="Alertas del portafolio"
          value="4"
          helper="Atraso, sobrecosto y soportes"
          tone="danger"
        />
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
          <Search className="h-4 w-4 flex-none text-subtle" />
          <span className="truncate text-sm text-subtle">
            Buscar por nombre, entidad o numero de contrato
          </span>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {contracts.map((c) => (
          <article
            key={c.code}
            className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-foreground">{c.name}</h3>
                <p className="mt-1 truncate text-xs text-muted">
                  {c.client} · {c.code}
                </p>
              </div>
              <Badge tone={c.tone}>{c.status}</Badge>
            </div>

            <div>
              <p className="text-xs text-subtle">Valor contractual</p>
              <p className="mt-1 text-xl font-bold tabular-nums tracking-tight text-foreground">
                {c.value}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted">Avance real</span>
                  <span className="font-semibold tabular-nums text-foreground">{c.real}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${c.real}%` }} />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted">Planeado a la fecha</span>
                  <span className="font-semibold tabular-nums text-foreground">{c.planned}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                  <div
                    className="h-full rounded-full bg-status-liquidado-text"
                    style={{ width: `${c.planned}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted">
                <Percent className="h-3.5 w-3.5" />
                Desviacion: {c.real - c.planned} pts
              </span>
              {c.real - c.planned < -5 ? (
                <Badge tone="warn">Atraso</Badge>
              ) : (
                <Badge tone="ok">En tiempo</Badge>
              )}
            </div>
          </article>
        ))}
      </section>
    </PreviewShell>
  );
}

import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  FolderKanban,
  Gauge,
  HardHat,
  Menu,
  PieChart,
  Settings,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { ComponentType } from 'react';
import ThemeToggle from '@/components/layout/ThemeToggle';

const navItems = [
  { label: 'Mis contratos', icon: FolderKanban, active: false, href: '/diseno-preview/contratos' },
  { label: 'Configuracion', icon: Settings, active: false, href: '/diseno-preview/configuracion' },
  { label: 'Presupuesto', icon: FileText, active: false, href: '/diseno-preview/presupuesto' },
  {
    label: 'Programacion',
    icon: CalendarDays,
    active: false,
    href: '/diseno-preview/programacion',
  },
  { label: 'Costos', icon: Wallet, active: false, href: '/diseno-preview' },
  {
    label: 'Dashboard financiero',
    icon: BarChart3,
    active: true,
    href: '/diseno-preview/dashboard',
  },
  { label: 'Subcontratistas', icon: Users, active: false, href: '/diseno-preview/subcontratistas' },
];

const monthlyBars = [
  { label: 'Ene', planned: 18, real: 14 },
  { label: 'Feb', planned: 28, real: 21 },
  { label: 'Mar', planned: 42, real: 38 },
  { label: 'Abr', planned: 57, real: 52 },
  { label: 'May', planned: 70, real: 66 },
  { label: 'Jun', planned: 82, real: 76 },
];

const costMix = [
  { label: 'Materiales', value: '$ 612 M', pct: '48%', color: 'bg-primary' },
  { label: 'Mano de obra', value: '$ 268 M', pct: '21%', color: 'bg-status-liquidado-text' },
  { label: 'Equipos', value: '$ 204 M', pct: '16%', color: 'bg-status-alerta-text' },
  { label: 'Otros', value: '$ 200 M', pct: '15%', color: 'bg-status-suspendido-text' },
];

const riskRows = [
  {
    area: 'Transporte',
    signal: 'Sobrecosto frente a avance',
    impact: '$ 28.4 M',
    severity: 'Alta',
    action: 'Revisar contratos de acarreo',
  },
  {
    area: 'Pavimento',
    signal: 'Avance real bajo curva planeada',
    impact: '6,0 pts',
    severity: 'Media',
    action: 'Actualizar programacion semanal',
  },
  {
    area: 'Soportes',
    signal: 'Facturas sin validacion',
    impact: '7 registros',
    severity: 'Media',
    action: 'Completar soportes administrativos',
  },
];

function Kpi({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: string;
  helper: string;
  icon: ComponentType<{ className?: string }>;
  tone?: 'default' | 'warning' | 'danger' | 'positive';
}) {
  const toneClass =
    tone === 'danger'
      ? 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text'
      : tone === 'warning'
        ? 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text'
        : tone === 'positive'
          ? 'border-status-ejecucion-text/25 bg-status-ejecucion-bg text-status-ejecucion-text'
          : 'border-primary/20 bg-primary/10 text-primary';

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase text-subtle">{label}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-foreground">
            {value}
          </p>
        </div>
        <div className={`rounded-lg border p-2 ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">{helper}</p>
    </section>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const isHigh = severity === 'Alta';

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
        isHigh
          ? 'border-status-suspendido-text/30 bg-status-suspendido-bg text-status-suspendido-text'
          : 'border-status-alerta-text/30 bg-status-alerta-bg text-status-alerta-text'
      }`}
    >
      {severity}
    </span>
  );
}

export default function DashboardPreviewPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 flex-none border-r border-border bg-sidebar lg:block">
          <div className="flex h-16 items-center border-b border-border px-5">
            <span className="text-lg font-semibold">
              Ejecuta<span className="text-primary">Track</span>
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-3 py-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    item.active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted hover:bg-surface-hover hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="mx-3 mt-4 rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <HardHat className="h-4 w-4 text-primary" />
              Lectura ejecutiva
            </div>
            <p className="mt-2 text-xs leading-5 text-muted">
              El dashboard resume riesgos sin esconder el detalle operativo.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-foreground lg:hidden"
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  Adecuaciones Alcaldia de Curumani
                </p>
                <p className="hidden text-xs text-muted sm:block">
                  Contrato LP-001-2026 · Corte financiero y tecnico
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
                type="button"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Reporte</span>
              </button>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
            <section className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <Gauge className="h-3.5 w-3.5" />
                  Tablero tecnico-financiero
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
                  Dashboard
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  Vista ejecutiva para entender margen, avance, consumo presupuestal y focos de
                  riesgo en una sola lectura.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted">
                  Corte: Junio 2026
                </span>
                <span className="rounded-full border border-status-alerta-text/30 bg-status-alerta-bg px-3 py-1.5 text-xs font-semibold text-status-alerta-text">
                  Riesgo medio
                </span>
              </div>
            </section>

            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <Kpi
                icon={Wallet}
                label="Presupuesto actual"
                value="$ 1.284 M"
                helper="Valor total presupuestado"
              />
              <Kpi
                icon={TrendingDown}
                label="Costo real acumulado"
                value="$ 878 M"
                helper="68,4% consumido"
                tone="warning"
              />
              <Kpi
                icon={TrendingUp}
                label="Avance fisico"
                value="76,0%"
                helper="6,0 pts bajo lo planeado"
                tone="danger"
              />
              <Kpi
                icon={ShieldAlert}
                label="Margen proyectado"
                value="14,8%"
                helper="Aun rentable, con presion"
                tone="positive"
              />
            </section>

            <section className="rounded-lg border border-status-suspendido-text/30 bg-status-suspendido-bg p-4 text-status-suspendido-text">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 flex-none" />
                <div>
                  <p className="text-sm font-semibold">
                    La obra consume presupuesto mas rapido que avance
                  </p>
                  <p className="mt-1 text-sm leading-6 text-status-suspendido-text/80">
                    El costo real va en 68,4%, mientras el avance fisico certificado es 62,1% para
                    el mismo corte. Conviene revisar transporte y equipos.
                  </p>
                </div>
              </div>
            </section>

            <section className="grid gap-4 xl:grid-cols-[1.35fr_0.85fr]">
              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Presupuesto vs costo acumulado
                    </h2>
                    <p className="mt-1 text-xs text-muted">Lectura mensual acumulada</p>
                  </div>
                  <span className="rounded-full border border-border bg-input px-2.5 py-1 text-xs font-semibold text-muted">
                    COP millones
                  </span>
                </div>

                <div className="mt-6 flex h-72 items-end gap-3 border-b border-border pb-4">
                  {monthlyBars.map((month) => (
                    <div
                      key={month.label}
                      className="flex h-full flex-1 flex-col justify-end gap-2"
                    >
                      <div className="flex flex-1 items-end justify-center gap-1.5">
                        <div
                          className="w-4 rounded-t bg-primary/80"
                          style={{ height: `${month.planned}%` }}
                          title={`Planeado ${month.planned}%`}
                        />
                        <div
                          className="w-4 rounded-t bg-status-alerta-text/80"
                          style={{ height: `${month.real}%` }}
                          title={`Real ${month.real}%`}
                        />
                      </div>
                      <p className="text-center text-xs font-semibold text-subtle">{month.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-6 rounded bg-primary" />
                    Presupuesto planeado
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-6 rounded bg-status-alerta-text" />
                    Costo real
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Composicion del costo</h2>
                    <p className="mt-1 text-xs text-muted">Distribucion por categoria</p>
                  </div>
                  <PieChart className="h-5 w-5 text-primary" />
                </div>

                <div className="mt-6 overflow-hidden rounded-full border border-border bg-input">
                  <div className="flex h-4">
                    <div className="bg-primary" style={{ width: '48%' }} />
                    <div className="bg-status-liquidado-text" style={{ width: '21%' }} />
                    <div className="bg-status-alerta-text" style={{ width: '16%' }} />
                    <div className="bg-status-suspendido-text" style={{ width: '15%' }} />
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-3">
                  {costMix.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2.5 w-2.5 flex-none rounded-full ${item.color}`} />
                        <span className="truncate text-sm text-muted">{item.label}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums text-foreground">
                          {item.value}
                        </p>
                        <p className="text-xs text-subtle">{item.pct}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Focos de riesgo</h2>
                  <p className="mt-1 text-xs text-muted">Prioridades para el siguiente comite</p>
                </div>
                <button
                  className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-hover hover:text-foreground"
                  type="button"
                >
                  Gestionar
                </button>
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left text-sm text-muted">
                  <thead className="border-b border-border bg-surface-hover text-xs uppercase text-subtle">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Area</th>
                      <th className="px-4 py-3 font-semibold">Senal</th>
                      <th className="px-4 py-3 text-right font-semibold">Impacto</th>
                      <th className="px-4 py-3 text-right font-semibold">Severidad</th>
                      <th className="px-4 py-3 font-semibold">Accion sugerida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {riskRows.map((row) => (
                      <tr key={row.area} className="hover:bg-surface-hover">
                        <td className="px-4 py-3 font-semibold text-foreground">{row.area}</td>
                        <td className="px-4 py-3">{row.signal}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">
                          {row.impact}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <SeverityBadge severity={row.severity} />
                        </td>
                        <td className="px-4 py-3 text-muted">{row.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-border md:hidden">
                {riskRows.map((row) => (
                  <article key={row.area} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{row.area}</p>
                        <p className="mt-1 text-xs text-muted">{row.signal}</p>
                      </div>
                      <SeverityBadge severity={row.severity} />
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs text-subtle">Accion sugerida</p>
                        <p className="mt-1 text-sm text-muted">{row.action}</p>
                      </div>
                      <p className="text-right text-sm font-bold tabular-nums text-foreground">
                        {row.impact}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
